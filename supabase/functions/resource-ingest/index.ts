import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
import { getTrustedClientIp, hashRateLimitIdentifier } from "../_shared/rate-limit.ts";
import { normalizeDirectDownload, normalizeResourceLeadInput } from "../_shared/resource-ingest.ts";

const ALLOWED_ORIGINS = new Set([
  "https://naiimbsili.com",
  "https://www.naiimbsili.com",
  "http://localhost:5173",
  "http://localhost:4173",
]);

function getCorsHeaders(origin: string | null) {
  const allowedOrigin = origin && ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://naiimbsili.com";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Vary": "Origin",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  };
}

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "10minutemail.com", "guerrillamail.com", "mailinator.com", "tempmail.com",
  "yopmail.com", "getnada.com", "sharklasers.com", "trashmail.com",
  "maildrop.cc", "dispostable.com", "temp-mail.org", "emailondeck.com",
]);

async function validateEmailAddress(value: string) {
  const email = String(value || "").trim().toLowerCase();
  if (!email || email.length > 255) return { valid: false, email, reason: "format" };
  const match = email.match(/^[^\s@]+@([^\s@]+\.[^\s@]{2,})$/);
  if (!match) return { valid: false, email, reason: "format" };

  const domain = match[1];
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return { valid: false, email, reason: "disposable" };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=MX`, {
      headers: { accept: "application/dns-json" },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const dns = await response.json();
    if (!dns?.Answer?.some((record: { type?: number }) => record.type === 15)) {
      return { valid: false, email, reason: "domain" };
    }
  } catch (_error) {
    return { valid: false, email, reason: "domain_unavailable" };
  }

  return { valid: true, email, reason: null };
}

function errorMessage(reason: string | null) {
  if (reason === "disposable") return "Disposable email addresses are not accepted.";
  if (reason === "domain") return "This email domain cannot receive messages.";
  if (reason === "domain_unavailable") return "Email verification is temporarily unavailable. Please try again.";
  return "Please provide a valid email address.";
}


async function readLimitedBody(req: Request, maxBytes: number): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(body);
}

async function checkRateLimitKey(supabaseAdmin: any, key: string, limit: number, windowMinutes: number) {
  const { data, error } = await supabaseAdmin.rpc("check_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_minutes: windowMinutes,
  });
  if (error || typeof data !== "boolean") return { allowed: false, unavailable: true };
  return { allowed: data, unavailable: false };
}

async function checkPublicActionRateLimit(req: Request, action: string) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const secret = Deno.env.get("INGEST_HMAC_SECRET");
  if (!supabaseUrl || !supabaseServiceKey || !secret) return { allowed: false, unavailable: true };

  const rawIp = getTrustedClientIp(req);
  if (!rawIp) return { allowed: false, unavailable: true };
  const hashedIp = await hashRateLimitIdentifier(secret, rawIp);
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return checkRateLimitKey(supabaseAdmin, `rl_public_${action}_ip_${hashedIp}`, 10, 10);
}

async function checkPublicEmailRateLimit(email: string, action: string) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const secret = Deno.env.get("INGEST_HMAC_SECRET");
  if (!supabaseUrl || !supabaseServiceKey || !secret) return { allowed: false, unavailable: true };

  const hashedEmail = await hashRateLimitIdentifier(secret, email);
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return checkRateLimitKey(supabaseAdmin, `rl_public_${action}_email_${hashedEmail}`, 5, 60);
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return new Response(JSON.stringify({ error: "origin_not_allowed" }), {
      headers: { ...getCorsHeaders(null), "Content-Type": "application/json" },
      status: 403,
    });
  }
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders, status: 204 });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method Not Allowed" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 405,
    });
  }

  try {
    const contentLength = Number(req.headers.get("content-length") || "0");
    if (contentLength > 32_768) {
      return new Response(JSON.stringify({ error: "payload_too_large" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 413,
      });
    }
    const rawBody = await readLimitedBody(req, 32_768);
    if (rawBody === null) {
      return new Response(JSON.stringify({ error: "payload_too_large" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 413,
      });
    }
    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return new Response(JSON.stringify({ error: "invalid_json" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      });
    }
    const { action, lead, download } = payload || {};

    // CV downloads are limited by IP and normalized email. Resource submissions
    // have their own IP + email limits below.
    if (action === "cv_download") {
      const rateLimit = await checkPublicActionRateLimit(req, action);
      if (rateLimit.unavailable) {
        return new Response(JSON.stringify({ error: "rate_limit_unavailable" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 503,
        });
      }
      if (!rateLimit.allowed) {
        return new Response(JSON.stringify({ error: "rate_limited" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": "600" }, status: 429,
        });
      }
    }

    if (action === "cv_download") {
      const candidateEmail = typeof payload.email === "string"
        ? payload.email.trim().toLowerCase()
        : "";
      const assetNameInput = payload.asset_name;
      if (assetNameInput !== undefined && assetNameInput !== null && typeof assetNameInput !== "string") {
        return new Response(JSON.stringify({ error: "invalid_request" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400,
        });
      }
      if (typeof assetNameInput === "string" && assetNameInput.length > 255) {
        return new Response(JSON.stringify({ error: "payload_too_large" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 413,
        });
      }
      const validation = await validateEmailAddress(candidateEmail);
      if (!validation.valid) {
        return new Response(JSON.stringify({ error: "invalid_email", message: errorMessage(validation.reason) }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 422,
        });
      }

      const emailRateLimit = await checkPublicEmailRateLimit(validation.email, "cv_download");
      if (emailRateLimit.unavailable) {
        return new Response(JSON.stringify({ error: "rate_limit_unavailable" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 503,
        });
      }
      if (!emailRateLimit.allowed) {
        return new Response(JSON.stringify({ error: "rate_limited" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": "3600" }, status: 429,
        });
      }

      const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
      const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, { auth: { autoRefreshToken: false, persistSession: false } });
      const now = new Date().toISOString();
      const email = validation.email;
      const { data: existingConsent, error: consentLookupError } = await supabaseAdmin
        .from("marketing_leads")
        .select("name, role, company, marketing_consent, consent_at")
        .eq("email", email)
        .maybeSingle();
      if (consentLookupError) throw consentLookupError;
      const consentGranted = payload.marketing_consent === true || Boolean(existingConsent?.marketing_consent);
      const consentAt = payload.marketing_consent === true ? now : (existingConsent?.consent_at || null);
      const { data: lead, error: leadError } = await supabaseAdmin
        .from("marketing_leads")
        .upsert({
          email,
          name: existingConsent?.name || email,
          role: existingConsent?.role || null,
          company: existingConsent?.company || null,
          marketing_consent: consentGranted,
          consent_at: consentAt,
          last_seen_at: now,
          source: "cv_download",
        }, { onConflict: "email" })
        .select("id")
        .single();

      if (leadError) throw leadError;
      const { error: downloadError } = await supabaseAdmin.from("resource_downloads").insert({
        lead_id: lead.id,
        resource_id: "naiim-bsili-cv-v2-3-1",
        resource_slug: "naiim-bsili-cv-v2-3-1",
        resource_type: "cv",
        asset_name: typeof assetNameInput === "string" && assetNameInput.trim()
          ? assetNameInput.trim()
          : "Naiim_Bsili_CV_v2.3.1.pdf",
        source: "web",
        downloaded_at: now,
      });
      if (downloadError) throw downloadError;

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Free files are downloaded without any form. Count the file only: no lead, no IP, no browser.
    if (action === "direct_download") {
      const event = normalizeDirectDownload(download);
      if (!event) {
        return new Response(JSON.stringify({ error: "invalid_request" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400,
        });
      }
      const rateLimit = await checkPublicActionRateLimit(req, action);
      if (!rateLimit.allowed) {
        return new Response(JSON.stringify({ error: rateLimit.unavailable ? "rate_limit_unavailable" : "rate_limited" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }, status: rateLimit.unavailable ? 503 : 429,
        });
      }
      const supabaseAdmin = createClient(
        Deno.env.get("SUPABASE_URL") || "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
        { auth: { autoRefreshToken: false, persistSession: false } },
      );
      const { data: resource, error: resourceError } = await supabaseAdmin
        .from("content_registry")
        .select("id, slug, metadata")
        .eq("slug", event.resourceSlug)
        .eq("content_type", "resource")
        .eq("status", "published")
        .eq("visibility", "public")
        .maybeSingle();
      if (resourceError) throw resourceError;
      if (!resource) {
        return new Response(JSON.stringify({ error: "resource_not_found" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 404,
        });
      }
      const { error: insertError } = await supabaseAdmin.from("resource_downloads").insert({
        lead_id: null,
        resource_id: resource.id,
        resource_slug: resource.slug,
        resource_type: resource.metadata?.resource_type || "resource",
        asset_name: event.assetName,
        source: "web_direct",
        utm_source: event.utmSource,
        utm_medium: event.utmMedium,
        utm_campaign: event.utmCampaign,
        downloaded_at: new Date().toISOString(),
      });
      if (insertError) throw insertError;
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200,
      });
    }

    if (action !== "lead_and_download") {
      return new Response(
        JSON.stringify({
          error: "invalid_request",
          message: "Missing or invalid action",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    const normalizedInput = normalizeResourceLeadInput(lead, download);
    if (!normalizedInput.ok) {
      const status = normalizedInput.error === "missing_profile" || normalizedInput.error === "invalid_phone" ? 422
        : normalizedInput.error === "payload_too_large" ? 413
        : 400;
      return new Response(JSON.stringify({
        error: normalizedInput.error,
        message: normalizedInput.error === "missing_profile"
          ? "First name, last name, and role are required."
          : normalizedInput.error === "invalid_phone"
          ? "Please provide a valid phone number."
          : normalizedInput.error === "payload_too_large"
          ? "Payload field exceeds the allowed length."
          : "Missing or invalid required fields.",
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status,
      });
    }

    const {
      email,
      name,
      role,
      company,
      phone,
      resourceSlug,
      marketingConsent,
      source,
      resourceType,
      assetName,
      downloadSource,
      utmSource,
      utmMedium,
      utmCampaign,
    } = normalizedInput.value;

    const secret = Deno.env.get("INGEST_HMAC_SECRET");
    if (!secret) {
      console.error("CRITICAL: INGEST_HMAC_SECRET environment variable is missing.");
      return new Response(JSON.stringify({ success: false, error: "server_configuration_error" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      });
    }
    const rawIp = getTrustedClientIp(req);
    if (!rawIp) {
      return new Response(JSON.stringify({ error: "rate_limit_unavailable" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 503,
      });
    }
    const hashedIp = await hashRateLimitIdentifier(secret, rawIp);

    // Apply the IP limit before external DNS email validation to prevent
    // untrusted requests from triggering unlimited outbound verification calls.
    const ipRateLimit = await checkPublicActionRateLimit(req, "lead_and_download");
    if (ipRateLimit.unavailable) {
      return new Response(JSON.stringify({ error: "rate_limit_unavailable" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 503,
      });
    }
    if (!ipRateLimit.allowed) {
      return new Response(JSON.stringify({ error: "rate_limited" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": "600" },
        status: 429,
      });
    }

    const emailValidation = await validateEmailAddress(email);
    if (!emailValidation.valid) {
      return new Response(JSON.stringify({ error: "invalid_email", message: errorMessage(emailValidation.reason) }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 422,
      });
    }

    // Initialize Supabase admin client using service_role key
    // This allows bypassing RLS for safe server-side ingestion
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const hashedEmail = await hashRateLimitIdentifier(secret, email);
    const rlKey = `rl_email_${hashedEmail}`;
    const now = new Date().toISOString();

    // Also check email rate limit
    const { data: rlEmailData, error: rlEmailError } = await supabaseAdmin.rpc(
      "check_rate_limit",
      {
        p_key: rlKey,
        p_limit: 5,
        p_window_minutes: 30,
      },
    );

    if (rlEmailError) {
      console.error("Email rate limit check failed:", rlEmailError);
      return new Response(
        JSON.stringify({ success: false, error: "rate_limit_unavailable" }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 503,
        },
      );
    }

    if (typeof rlEmailData !== "boolean") {
      console.error("Unexpected email rate limit result:", rlEmailData);
      return new Response(
        JSON.stringify({ success: false, error: "rate_limit_unavailable" }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 503,
        },
      );
    }

    if (rlEmailData === false) {
      return new Response(
        JSON.stringify({ success: false, error: "rate_limited" }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 429,
        },
      );
    }

    // 1. Verify resource exists
    const { data: resource, error: resourceError } = await supabaseAdmin
      .from("content_registry")
      .select("id, slug, metadata")
      .eq("slug", resourceSlug)
      .eq("content_type", "resource")
      .eq("status", "published")
      .eq("visibility", "public")
      .single();

    if (resourceError || !resource) {
      return new Response(JSON.stringify({ error: "resource_not_found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 404,
      });
    }

    // Preserve an existing opt-in unless the visitor explicitly grants consent.
    const { data: existingConsent, error: consentLookupError } = await supabaseAdmin
      .from("marketing_leads")
      .select("marketing_consent, consent_at, metadata")
      .eq("email", email)
      .maybeSingle();
    if (consentLookupError) throw consentLookupError;

    // 2. Upsert Lead
    let leadId = null;
    const consentGranted = marketingConsent || Boolean(existingConsent?.marketing_consent);
    const consentAt = marketingConsent ? now : (existingConsent?.consent_at || null);
    // Keep what earlier forms stored; only add or refresh the phone number.
    const existingMetadata = existingConsent?.metadata || {};
    const phoneMetadata = phone
      ? { metadata: { ...existingMetadata, fields: { ...(existingMetadata.fields || {}), phone } } }
      : {};
    const { data: upsertedLead, error: leadUpsertError } = await supabaseAdmin
      .from("marketing_leads")
      .upsert(
        {
          email: email,
          name: name,
          role: role,
          company: company,
          marketing_consent: consentGranted,
          consent_at: consentAt,
          last_seen_at: now,
          source,
          ...phoneMetadata,
        },
        { onConflict: "email" },
      )
      .select("id")
      .single();

    if (leadUpsertError) {
      console.error("Lead upsert failed:", leadUpsertError);
      return new Response(JSON.stringify({ error: "internal_error" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      });
    }
    leadId = upsertedLead.id;

    // 3. Insert Download Record
    const { error: downloadError } = await supabaseAdmin
      .from("resource_downloads")
      .insert({
        lead_id: leadId,
        resource_id: resource.id,
        resource_slug: resource.slug,
        resource_type: resourceType,
        asset_name: assetName,
        source: downloadSource,
        utm_source: utmSource,
        utm_medium: utmMedium,
        utm_campaign: utmCampaign,
        user_agent: req.headers.get("user-agent")?.substring(0, 255) || null,
        ip_hash: hashedIp,
        downloaded_at: now,
      });

    if (downloadError) {
      console.error("Download insert failed:", downloadError);
      return new Response(JSON.stringify({ error: "internal_error" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err) {
    console.error("Function error:", err);
    return new Response(JSON.stringify({ error: "internal_error" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});

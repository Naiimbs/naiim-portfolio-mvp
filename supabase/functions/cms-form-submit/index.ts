import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
import { getTrustedClientIp, hashRateLimitIdentifier } from "../_shared/rate-limit.ts";
import { mergeCmsFormLeadFields, normalizeCmsFormPayload } from "../_shared/cms-form.ts";

const ALLOWED_ORIGINS = new Set([
  "https://naiimbsili.com",
  "https://www.naiimbsili.com",
  "https://ivioo.naiimbsili.com",
  "http://localhost:5173",
  "http://localhost:4173",
]);

function cors(origin: string | null) {
  const allowed = origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://naiimbsili.com";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
}

async function readLimitedBody(req: Request, maxBytes: number): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(body);
}

function respond(body: Record<string, unknown>, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

// Event forms are filled by many people behind the same venue Wi-Fi or mobile
// carrier IP, and by the host on their behalf, so they get a higher per-IP cap.
const EVENT_FORM_IDS = new Set(["one-forum-2027-diagnostic", "webinaire-ia-2027"]);
export function rateLimitFor(formId: string): number {
  return EVENT_FORM_IDS.has(formId) ? 40 : 5;
}
// Separate counter so event traffic never uses up the regular contact form's budget.
export function rateLimitKeyPrefix(formId: string): string {
  return EVENT_FORM_IDS.has(formId) ? "rl_cms_event_form_ip_" : "rl_cms_form_ip_";
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const headers = cors(origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return respond({ error: "origin_not_allowed" }, 403, headers);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return respond({ error: "method_not_allowed" }, 405, headers);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const hmacSecret = Deno.env.get("INGEST_HMAC_SECRET") || "";
    if (!supabaseUrl || !serviceKey || !hmacSecret) return respond({ error: "service_unavailable" }, 503, headers);

    const contentLength = Number(req.headers.get("content-length") || "0");
    if (contentLength > 32_768) return respond({ error: "payload_too_large" }, 413, headers);
    const rawBody = await readLimitedBody(req, 32_768);
    if (rawBody === null) return respond({ error: "payload_too_large" }, 413, headers);
    let payload: unknown;
    try { payload = JSON.parse(rawBody); } catch { return respond({ error: "invalid_json" }, 400, headers); }

    const normalized = normalizeCmsFormPayload(payload as Record<string, unknown>);
    if (!normalized.ok) {
      const status = normalized.error === "invalid_payload" ? 400 : 422;
      return respond({ error: normalized.error }, status, headers);
    }

    const rawIp = getTrustedClientIp(req);
    if (!rawIp) return respond({ error: "rate_limit_unavailable" }, 503, headers);
    const ipHash = await hashRateLimitIdentifier(hmacSecret, rawIp);
    const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: allowed, error: limitError } = await admin.rpc("check_rate_limit", {
      p_key: `${rateLimitKeyPrefix(normalized.value.formId)}${ipHash}`,
      p_limit: rateLimitFor(normalized.value.formId),
      p_window_minutes: 10,
    });
    if (limitError || typeof allowed !== "boolean") return respond({ error: "rate_limit_unavailable" }, 503, headers);
    if (!allowed) return respond({ error: "rate_limited" }, 429, { ...headers, "Retry-After": "600" });

    const now = new Date().toISOString();
    const { data: existing, error: lookupError } = await admin
      .from("marketing_leads")
      .select("name, role, company, marketing_consent, consent_at, lead_status, priority, notes, next_action_at, last_contacted_at, source, form_id, project_type, message, metadata")
      .eq("email", normalized.value.email)
      .maybeSingle();
    if (lookupError) return respond({ error: "submission_unavailable" }, 503, headers);
    if (!normalized.value.name && !existing?.name) return respond({ error: "missing_name" }, 422, headers);

    const consent = normalized.value.marketingConsent || Boolean(existing?.marketing_consent);
    const consentAt = normalized.value.marketingConsent ? now : (existing?.consent_at || null);
    const crmFields = mergeCmsFormLeadFields(existing, normalized.value);
    const { error: writeError } = await admin.from("marketing_leads").upsert({
      email: normalized.value.email,
      name: normalized.value.name || existing?.name,
      role: normalized.value.role || existing?.role || null,
      company: normalized.value.company || existing?.company || null,
      marketing_consent: consent,
      consent_at: consentAt,
      last_seen_at: now,
      ...crmFields,
      lead_status: existing?.lead_status || "new",
      priority: existing?.priority || "medium",
      notes: existing?.notes ?? null,
      next_action_at: existing?.next_action_at ?? null,
      last_contacted_at: existing?.last_contacted_at ?? null,
    }, { onConflict: "email" });
    if (writeError) return respond({ error: "submission_unavailable" }, 503, headers);
    return respond({ success: true }, 200, headers);
  } catch {
    return respond({ error: "internal_error" }, 500, headers);
  }
});

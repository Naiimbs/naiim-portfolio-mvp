import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
import { getTrustedClientIp, hashRateLimitIdentifier } from "../_shared/rate-limit.ts";
import { isValidPublicBlogSlug, readLimitedBody } from "../_shared/post-view.ts";

const ALLOWED_ORIGINS = new Set([
  "https://naiimbsili.com",
  "https://www.naiimbsili.com",
  "http://localhost:5173",
  "http://localhost:4173",
]);

function corsHeaders(origin: string | null) {
  const allowedOrigin = origin && ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://naiimbsili.com";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
}

function json(body: Record<string, unknown>, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const cors = corsHeaders(origin);

  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return json({ error: "origin_not_allowed" }, 403, cors);
  }
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405, cors);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const hmacSecret = Deno.env.get("INGEST_HMAC_SECRET") || "";
    if (!supabaseUrl || !serviceKey || !hmacSecret) {
      return json({ error: "service_unavailable" }, 503, cors);
    }

    const rawBody = await readLimitedBody(req.body, 4096);
    if (rawBody === null) {
      return json({ error: "payload_too_large" }, 413, cors);
    }
    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return json({ error: "invalid_json" }, 400, cors);
    }

    const slug = (payload as { slug?: unknown } | null)?.slug;
    if (!isValidPublicBlogSlug(slug)) return json({ error: "invalid_slug" }, 400, cors);

    const rawIp = getTrustedClientIp(req);
    if (!rawIp) return json({ error: "rate_limit_unavailable" }, 503, cors);
    const ipHash = await hashRateLimitIdentifier(hmacSecret, rawIp);
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: withinLimit, error: limitError } = await admin.rpc("check_rate_limit", {
      p_key: `rl_post_view_ip_${ipHash}`,
      p_limit: 30,
      p_window_minutes: 10,
    });
    if (limitError || typeof withinLimit !== "boolean") {
      return json({ error: "rate_limit_unavailable" }, 503, cors);
    }
    if (!withinLimit) {
      return new Response(JSON.stringify({ error: "rate_limited" }), {
        status: 429,
        headers: { ...cors, "Content-Type": "application/json", "Retry-After": "600" },
      });
    }

    const { data: article, error: articleError } = await admin
      .from("content_registry")
      .select("id")
      .eq("slug", slug)
      .eq("content_type", "blog")
      .eq("status", "published")
      .eq("visibility", "public")
      .maybeSingle();

    if (articleError) return json({ error: "article_lookup_failed" }, 503, cors);
    if (!article) return json({ error: "article_not_found" }, 404, cors);

    const { data: views, error: incrementError } = await admin.rpc("increment_post_view", {
      p_slug: slug,
    });
    if (incrementError || typeof views !== "number") {
      return json({ error: "view_counter_unavailable" }, 503, cors);
    }

    return json({ views }, 200, cors);
  } catch {
    return json({ error: "internal_error" }, 500, cors);
  }
});

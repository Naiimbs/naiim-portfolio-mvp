// Demo booking for the i-vioo "which agent?" page.
// GET  -> { slots: ["2026-12-28T09:00:00Z", ...] }   free start times (Google Calendar busy times already removed)
// POST -> { status: "booked" | "taken" | "already_booked" | "no_request" }
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
import { getTrustedClientIp, hashRateLimitIdentifier } from "../_shared/rate-limit.ts";
import { parseDemoBooking } from "../_shared/demo-booking.ts";

const ALLOWED_ORIGINS = new Set(["https://ivioo.naiimbsili.com"]);

function respond(body: Record<string, unknown>, status: number, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Access-Control-Allow-Origin": "https://ivioo.naiimbsili.com",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type",
      "Vary": "Origin",
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return respond({ error: "origin_not_allowed" }, 403);
  if (req.method === "OPTIONS") return respond({}, 200);
  if (req.method !== "GET" && req.method !== "POST") return respond({ error: "method_not_allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL") || "";
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const secret = Deno.env.get("INGEST_HMAC_SECRET") || "";
    const ip = getTrustedClientIp(req);
    if (!url || !key || !secret || !ip) return respond({ error: "service_unavailable" }, 503);
    const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

    const booking = req.method === "POST" ? parseDemoBooking(await req.text()) : null;
    if (req.method === "POST" && !booking) return respond({ error: "invalid_payload" }, 400);

    // Visitors at an event share one address, so the limits leave room for them.
    const { data: allowed, error: limitError } = await admin.rpc("check_rate_limit", {
      p_key: `rl_demo_${req.method.toLowerCase()}_ip_${await hashRateLimitIdentifier(secret, ip)}`,
      p_limit: booking ? 20 : 120,
      p_window_minutes: 10,
    });
    if (limitError || typeof allowed !== "boolean") return respond({ error: "service_unavailable" }, 503);
    if (!allowed) return respond({ error: "rate_limited" }, 429, { "Retry-After": "600" });

    if (!booking) {
      const { data, error } = await admin.rpc("demo_free_slots");
      if (error) return respond({ error: "service_unavailable" }, 503);
      return respond({ slots: (data as { starts_at: string }[]).map((row) => row.starts_at) }, 200);
    }

    const { data: status, error } = await admin.rpc("book_demo_slot", {
      p_start: booking.start,
      p_email: booking.email,
      p_phone: booking.phone,
      p_company: booking.company,
      p_message: booking.message,
      p_lang: booking.lang,
    });
    if (error) return respond({ error: "service_unavailable" }, 503);
    return respond({ status }, status === "booked" ? 200 : 409);
  } catch {
    return respond({ error: "internal_error" }, 500);
  }
});

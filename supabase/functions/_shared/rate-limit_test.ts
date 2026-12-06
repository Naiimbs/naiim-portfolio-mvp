import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { getTrustedClientIp } from "./rate-limit.ts";

Deno.test("uses the Cloudflare ingress client IP and ignores X-Forwarded-For", () => {
  const req = new Request("https://project.supabase.co/functions/v1/test", {
    headers: {
      "cf-connecting-ip": "203.0.113.25",
      "x-forwarded-for": "198.51.100.77, 203.0.113.25",
    },
  });
  assertEquals(getTrustedClientIp(req), "203.0.113.25");
});

Deno.test("does not fall back to caller-controlled X-Forwarded-For", () => {
  const req = new Request("https://project.supabase.co/functions/v1/test", {
    headers: { "x-forwarded-for": "198.51.100.77" },
  });
  assertEquals(getTrustedClientIp(req), null);
});

Deno.test("rejects malformed trusted ingress metadata", () => {
  for (const value of ["", "203.0.113.1, 198.51.100.1", "bad ip", "x".repeat(65)]) {
    const req = new Request("https://project.supabase.co/functions/v1/test", {
      headers: { "cf-connecting-ip": value },
    });
    assertEquals(getTrustedClientIp(req), null);
  }
});

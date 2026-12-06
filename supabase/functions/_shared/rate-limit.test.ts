import { assertEquals, assertNotEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { hashRateLimitIdentifier } from "./rate-limit.ts";

Deno.test("rate-limit identifiers are deterministic and one-way HMAC values", async () => {
  const first = await hashRateLimitIdentifier("test-secret", "203.0.113.10");
  const repeated = await hashRateLimitIdentifier("test-secret", "203.0.113.10");
  const other = await hashRateLimitIdentifier("test-secret", "203.0.113.11");
  const otherSecret = await hashRateLimitIdentifier("different-secret", "203.0.113.10");
  assertEquals(first, repeated);
  assertNotEquals(first, other);
  assertNotEquals(first, otherSecret);
  assertEquals(first.length, 64);
});

import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { isValidPublicBlogSlug, readLimitedBody } from "./post-view.ts";

Deno.test("public blog slug validation accepts normal slugs", () => {
  assertEquals(isValidPublicBlogSlug("designing-ai-workflows-people-can-trust"), true);
  assertEquals(isValidPublicBlogSlug("article2026"), true);
});

Deno.test("public blog slug validation rejects malformed and oversized values", () => {
  for (const value of ["", "../admin", "two words", "UPPERCASE", "a/b", "-starts-with-dash", "ends-with-dash-", "a".repeat(201), null, 42]) {
    assertEquals(isValidPublicBlogSlug(value), false);
  }
});

Deno.test("post-view request body reader accepts payloads within the byte limit", async () => {
  const body = new TextEncoder().encode('{"slug":"hello-world"}');
  assertEquals(await readLimitedBody(new Response(body).body, 64), '{"slug":"hello-world"}');
});

Deno.test("post-view request body reader rejects payloads over the byte limit", async () => {
  const body = new TextEncoder().encode("x".repeat(32));
  assertEquals(await readLimitedBody(new Response(body).body, 16), null);
});

Deno.test("post-view request body reader handles an empty body", async () => {
  assertEquals(await readLimitedBody(null, 16), "");
});

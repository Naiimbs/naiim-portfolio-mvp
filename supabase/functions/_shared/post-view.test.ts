import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { isValidPublicBlogSlug } from "./post-view.ts";

Deno.test("public blog slug validation accepts normal slugs", () => {
  assertEquals(isValidPublicBlogSlug("designing-ai-workflows-people-can-trust"), true);
  assertEquals(isValidPublicBlogSlug("article2026"), true);
});

Deno.test("public blog slug validation rejects malformed and oversized values", () => {
  for (const value of ["", "../admin", "two words", "UPPERCASE", "a/b", "-starts-with-dash", "ends-with-dash-", "a".repeat(201), null, 42]) {
    assertEquals(isValidPublicBlogSlug(value), false);
  }
});

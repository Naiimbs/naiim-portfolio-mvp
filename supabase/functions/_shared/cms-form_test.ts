import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { normalizeCmsFormPayload } from "./cms-form.ts";

Deno.test("normalizes valid CMS form submissions and requires explicit consent", () => {
  const result = normalizeCmsFormPayload({
    formId: "contact",
    values: { email: "  USER@example.com ", firstName: "Naiim", lastName: "Bsili", role: "Builder" },
    marketingConsent: "true",
  });
  assertEquals(result.ok, true);
  if (result.ok) {
    assertEquals(result.value.email, "user@example.com");
    assertEquals(result.value.name, "Naiim Bsili");
    assertEquals(result.value.marketingConsent, false);
  }
});

Deno.test("rejects missing name, invalid email, and oversized field collections", () => {
  assertEquals(normalizeCmsFormPayload({ values: { email: "user@example.com" } }).ok, false);
  assertEquals(normalizeCmsFormPayload({ values: { email: "not-an-email", name: "A" } }).ok, false);
  const values = Object.fromEntries(Array.from({ length: 51 }, (_, i) => [`field${i}`, "x"]));
  assertEquals(normalizeCmsFormPayload({ values }).ok, false);
});

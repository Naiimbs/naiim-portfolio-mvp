import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { normalizeResourceLeadInput } from "./resource-ingest.ts";

const validLead = {
  email: "  PERSON@example.com ",
  name: "  Person Example ",
  first_name: "Person",
  last_name: "Example",
  role: "Designer",
  company: "Studio",
  marketing_consent: true,
  source: "resource_download",
};
const validDownload = { resource_slug: "portfolio-resource" };

Deno.test("normalizes valid resource lead and download metadata", () => {
  const result = normalizeResourceLeadInput(validLead, {
    ...validDownload,
    resource_type: " guide ",
    asset_name: " guide.pdf ",
    source: " web ",
    utm_source: " newsletter ",
    utm_medium: " email ",
    utm_campaign: " launch ",
  });
  assertEquals(result.ok, true);
  if (result.ok) {
    assertEquals(result.value.email, "person@example.com");
    assertEquals(result.value.name, "Person Example");
    assertEquals(result.value.company, "Studio");
    assertEquals(result.value.marketingConsent, true);
    assertEquals(result.value.resourceType, "guide");
    assertEquals(result.value.assetName, "guide.pdf");
    assertEquals(result.value.downloadSource, "web");
    assertEquals(result.value.utmSource, "newsletter");
    assertEquals(result.value.utmMedium, "email");
    assertEquals(result.value.utmCampaign, "launch");
  }
});

Deno.test("rejects non-string required fields without throwing", () => {
  assertEquals(
    normalizeResourceLeadInput({ ...validLead, email: { value: "x" } }, validDownload),
    { ok: false, error: "invalid_request" },
  );
  assertEquals(
    normalizeResourceLeadInput(validLead, { resource_slug: 42 }),
    { ok: false, error: "invalid_request" },
  );
  assertEquals(
    normalizeResourceLeadInput({ ...validLead, first_name: 42 }, validDownload),
    { ok: false, error: "missing_profile" },
  );
});

Deno.test("rejects non-string optional download metadata without throwing", () => {
  for (const key of [
    "resource_type",
    "asset_name",
    "source",
    "utm_source",
    "utm_medium",
    "utm_campaign",
  ]) {
    assertEquals(
      normalizeResourceLeadInput(validLead, { ...validDownload, [key]: { value: "x" } }),
      { ok: false, error: "invalid_request" },
      `Expected ${key} to reject non-string input`,
    );
  }
});

Deno.test("requires first name, last name, and role", () => {
  assertEquals(
    normalizeResourceLeadInput({ ...validLead, role: "" }, validDownload),
    { ok: false, error: "missing_profile" },
  );
});

Deno.test("rejects overlong lead and download fields before downstream requests", () => {
  assertEquals(
    normalizeResourceLeadInput({ ...validLead, email: "a".repeat(256) }, validDownload),
    { ok: false, error: "payload_too_large" },
  );
  assertEquals(
    normalizeResourceLeadInput(validLead, { ...validDownload, asset_name: "a".repeat(256) }),
    { ok: false, error: "payload_too_large" },
  );
  assertEquals(
    normalizeResourceLeadInput(validLead, { ...validDownload, utm_campaign: "a".repeat(101) }),
    { ok: false, error: "payload_too_large" },
  );
});

Deno.test("accepts only literal true as marketing consent", () => {
  const result = normalizeResourceLeadInput(
    { ...validLead, marketing_consent: "true" },
    validDownload,
  );
  assertEquals(result.ok, true);
  if (result.ok) assertEquals(result.value.marketingConsent, false);
});

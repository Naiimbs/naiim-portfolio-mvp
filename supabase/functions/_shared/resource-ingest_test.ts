import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { normalizeDirectDownload, normalizePhone, normalizeResourceLeadInput } from "./resource-ingest.ts";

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

Deno.test("normalizes an optional phone number", () => {
  assertEquals(normalizePhone("+216 22 333 444"), "+21622333444");
  assertEquals(normalizePhone("0033 6 12.34.56.78"), "+33612345678");
  assertEquals(normalizePhone("22-333-444"), "22333444");
  assertEquals(normalizePhone("1234567"), null);
  assertEquals(normalizePhone("call me"), null);

  const withPhone = normalizeResourceLeadInput({ ...validLead, phone: " +216 22 333 444 " }, validDownload);
  assertEquals(withPhone.ok && withPhone.value.phone, "+21622333444");
  const withoutPhone = normalizeResourceLeadInput(validLead, validDownload);
  assertEquals(withoutPhone.ok && withoutPhone.value.phone, null);
});

Deno.test("rejects an invalid phone number", () => {
  assertEquals(normalizeResourceLeadInput({ ...validLead, phone: "abc" }, validDownload), { ok: false, error: "invalid_phone" });
  assertEquals(normalizeResourceLeadInput({ ...validLead, phone: 22333444 }, validDownload), { ok: false, error: "invalid_request" });
  assertEquals(normalizeResourceLeadInput({ ...validLead, phone: "1".repeat(41) }, validDownload), { ok: false, error: "payload_too_large" });
});

Deno.test("accepts an anonymous download and ignores personal fields", () => {
  assertEquals(
    normalizeDirectDownload({ resource_slug: " skills-map ", asset_name: "a.pdf", utm_source: "", email: "x@y.com" }),
    { resourceSlug: "skills-map", assetName: "a.pdf", utmSource: null, utmMedium: null, utmCampaign: null },
  );
});

Deno.test("rejects malformed anonymous downloads", () => {
  assertEquals(normalizeDirectDownload(null), null);
  assertEquals(normalizeDirectDownload({ asset_name: "a.pdf" }), null);
  assertEquals(normalizeDirectDownload({ resource_slug: "x", asset_name: 3 }), null);
  assertEquals(normalizeDirectDownload({ resource_slug: "x", utm_source: "a".repeat(256) }), null);
});

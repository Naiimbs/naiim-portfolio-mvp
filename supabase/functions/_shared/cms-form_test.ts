import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { mergeCmsFormLeadFields, normalizeCmsFormPayload } from "./cms-form.ts";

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
    assertEquals(result.value.formId, "contact");
    assertEquals(result.value.source, "cms_form");
    assertEquals(result.value.metadata.source, "cms_form");
  }
});

Deno.test("allows an omitted name for existing-lead fallback and rejects invalid email or oversized field collections", () => {
  const existingLeadPayload = normalizeCmsFormPayload({ values: { email: "user@example.com" } });
  assertEquals(existingLeadPayload.ok, true);
  if (existingLeadPayload.ok) assertEquals(existingLeadPayload.value.name, null);
  assertEquals(normalizeCmsFormPayload({ values: { email: "not-an-email", name: "A" } }).ok, false);
  const values = Object.fromEntries(Array.from({ length: 51 }, (_, i) => [`field${i}`, "x"]));
  assertEquals(normalizeCmsFormPayload({ values }).ok, false);
});

Deno.test("returns bounded structured fields and normalized sources for CMS form variants", () => {
  const contact = normalizeCmsFormPayload({
    formId: ` ${"f".repeat(130)} `,
    variant: "contact",
    values: {
      email: "user@example.com",
      name: "Test User",
      project_type: ` ${"p".repeat(130)} `,
      message: ` ${"m".repeat(4100)} `,
    },
  });
  assertEquals(contact.ok, true);
  if (contact.ok) {
    assertEquals(contact.value.source, "contact_form");
    assertEquals(contact.value.formId.length, 120);
    assertEquals(contact.value.projectType?.length, 120);
    assertEquals(contact.value.message?.length, 4000);
    assertEquals(contact.value.metadata.source, "contact_form");
  }

  const resource = normalizeCmsFormPayload({
    variant: "resource_download",
    values: { email: "user@example.com", name: "Test User" },
  });
  assertEquals(resource.ok, true);
  if (resource.ok) assertEquals(resource.value.source, "resource_download");
});

Deno.test("preserves Contact attribution and details across later CMS submissions", () => {
  const contact = normalizeCmsFormPayload({
    formId: "portfolio-contact-form",
    variant: "contact",
    values: { email: "user@example.com", name: "Test User", project_type: "Portfolio", message: "Original enquiry" },
  });
  const training = normalizeCmsFormPayload({
    formId: "training-interest-form",
    variant: "training_interest",
    values: { email: "user@example.com", name: "Test User", selected_topics: ["ux-ui"], contact_consent: true },
  });
  assertEquals(contact.ok, true);
  assertEquals(training.ok, true);
  if (!contact.ok || !training.ok) return;

  const merged = mergeCmsFormLeadFields({
    source: contact.value.source,
    form_id: contact.value.formId,
    project_type: contact.value.projectType,
    message: contact.value.message,
    metadata: contact.value.metadata,
  }, training.value);
  assertEquals(merged.source, "contact_form");
  assertEquals(merged.form_id, "portfolio-contact-form");
  assertEquals(merged.project_type, "Portfolio");
  assertEquals(merged.message, "Original enquiry");
  assertEquals((merged.metadata.fields as Record<string, unknown>).selected_topics, ["ux-ui"]);

  const latestContact = mergeCmsFormLeadFields({ source: "resource_download", metadata: {} }, contact.value);
  assertEquals(latestContact.source, "contact_form");
  assertEquals(latestContact.form_id, "portfolio-contact-form");
});

Deno.test("does not persist credential-like fields or nested objects", () => {
  const result = normalizeCmsFormPayload({
    values: {
      email: "user@example.com",
      name: "Test User",
      password: "not-to-store",
      api_token: "not-to-store",
      interests: ["design", "product"],
    },
  });
  assertEquals(result.ok, true);
  if (result.ok) {
    const fields = result.value.metadata.fields as Record<string, unknown>;
    assertEquals("password" in fields, false);
    assertEquals("api_token" in fields, false);
    assertEquals(fields.interests, ["design", "product"]);
  }
  assertEquals(normalizeCmsFormPayload({
    values: { email: "user@example.com", name: "Test User", nested: { key: "value" } },
  }).ok, false);
});

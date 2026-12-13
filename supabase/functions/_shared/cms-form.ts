export type CmsFormPayload = {
  formId?: unknown;
  formTitle?: unknown;
  variant?: unknown;
  values?: unknown;
  marketingConsent?: unknown;
};

export type CmsFormResult =
  | {
      ok: true;
      value: {
        email: string;
        name: string | null;
        role: string | null;
        company: string | null;
        marketingConsent: boolean;
        formId: string;
        projectType: string | null;
        message: string | null;
        source: "contact_form" | "resource_download" | "cms_form";
        metadata: Record<string, unknown>;
      };
    }
  | { ok: false; error: "invalid_payload" | "invalid_email" };

export type ExistingCmsLeadFields = {
  source?: unknown;
  form_id?: unknown;
  project_type?: unknown;
  message?: unknown;
  metadata?: unknown;
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** Merge CRM/source fields without erasing a captured Contact enquiry on later form submissions. */
export function mergeCmsFormLeadFields(
  existing: ExistingCmsLeadFields | null | undefined,
  submission: Extract<CmsFormResult, { ok: true }>['value'],
) {
  const existingMetadata = record(existing?.metadata);
  const existingFields = record(existingMetadata.fields);
  const incomingFields = record(submission.metadata.fields);
  const existingSource = nonEmptyString(existing?.source);
  const existingFormId = nonEmptyString(existing?.form_id) || nonEmptyString(existingMetadata.form_id);
  const existingMessage = nonEmptyString(existing?.message) || nonEmptyString(existingFields.message);
  const existingProjectType = nonEmptyString(existing?.project_type) ||
    nonEmptyString(existingFields.project_type) || nonEmptyString(existingFields.projectType);

  // Generic CMS forms should not downgrade a more specific acquisition source/form ID.
  const preserveAttribution = submission.source === "cms_form" &&
    Boolean(existingSource && existingSource !== "cms_form");
  const source = preserveAttribution ? existingSource! : submission.source;
  const formId = preserveAttribution ? (existingFormId || submission.formId) : submission.formId;

  // A later non-Contact form must not replace the lead's previously captured Contact details.
  const preserveContactDetails = existingSource === "contact_form" && submission.source !== "contact_form";
  const projectType = preserveContactDetails
    ? (existingProjectType || submission.projectType)
    : (submission.projectType || existingProjectType);
  const message = preserveContactDetails
    ? (existingMessage || submission.message)
    : (submission.message || existingMessage);

  const fields = { ...existingFields, ...incomingFields };
  if (preserveContactDetails) {
    if (existingMessage) fields.message = existingMessage;
    if (existingProjectType) {
      fields.project_type = existingProjectType;
      delete fields.projectType;
    }
  }

  return {
    source,
    form_id: formId,
    project_type: projectType || null,
    message: message || null,
    metadata: {
      ...existingMetadata,
      ...submission.metadata,
      source,
      form_id: formId,
      fields,
    },
  };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DISPOSABLE_DOMAINS = new Set([
  "10minutemail.com", "guerrillamail.com", "mailinator.com", "tempmail.com",
  "yopmail.com", "getnada.com", "sharklasers.com", "trashmail.com",
  "maildrop.cc", "dispostable.com", "temp-mail.org", "emailondeck.com",
]);

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function normalizeCmsFormPayload(payload: CmsFormPayload): CmsFormResult {
  if (!payload || typeof payload !== "object" || !payload.values ||
      typeof payload.values !== "object" || Array.isArray(payload.values)) {
    return { ok: false, error: "invalid_payload" };
  }

  const entries = Object.entries(payload.values as Record<string, unknown>);
  if (entries.length > 50 || entries.some(([key, value]) =>
    !key || key.length > 100 ||
    (value !== null && typeof value === "object" &&
      (!Array.isArray(value) || value.some((item) => item !== null && typeof item === "object")))
  )) {
    return { ok: false, error: "invalid_payload" };
  }
  let serialized: string;
  try { serialized = JSON.stringify(payload.values); } catch { return { ok: false, error: "invalid_payload" }; }
  if (serialized.length > 20_000) return { ok: false, error: "invalid_payload" };

  // Do not persist fields that look like credentials or payment secrets.
  const values = Object.fromEntries(entries
    .filter(([key]) => !/(password|passcode|secret|token|authorization|card.?number|cvv|cvc|ssn)/i.test(key))
    .map(([key, value]) => [
      key.slice(0, 100),
      typeof value === "string"
        ? value.trim().slice(0, 4000)
        : Array.isArray(value)
          ? value.filter((item) => ["string", "number", "boolean"].includes(typeof item)).slice(0, 100)
          : value,
    ]));
  const email = text(values.email || values.f_email, 255).toLowerCase();
  if (!EMAIL_PATTERN.test(email) || DISPOSABLE_DOMAINS.has(email.split("@")[1])) {
    return { ok: false, error: "invalid_email" };
  }

  const name = text(values.name || values.full_name || values.f_name || values.fName, 255) ||
    [text(values.firstName, 120), text(values.lastName, 120)].filter(Boolean).join(" ") || null;

  const role = text(values.role || values.job_title, 255) || null;
  const company = text(values.company, 255) || null;
  const variant = text(payload.variant, 80) || "custom";
  const formId = text(payload.formId, 120) || "cms-form";
  const projectType = text(values.project_type, 120) || text(values.projectType, 120) || null;
  const message = text(values.message, 4000) || null;
  const source = variant === "contact"
    ? "contact_form"
    : variant === "resource_download"
      ? "resource_download"
      : "cms_form";

  if (variant === "training_interest") {
    const selectedTopics = Array.isArray(values.selected_topics)
      ? values.selected_topics.filter((item): item is string => typeof item === "string")
      : [];
    const allowedTopics = new Set(["vibe-coding", "ux-ui", "ai-video", "ai-social-content", "claude", "ai-workflows", "other"]);
    if (values.contact_consent !== true || selectedTopics.length === 0 ||
        selectedTopics.some((topic) => !allowedTopics.has(topic))) {
      return { ok: false, error: "invalid_payload" };
    }
    values.lead_tags = [
      "leads-training",
      "leads-formation",
      ...[...new Set(selectedTopics)].map((topic) => `interest-${topic}`),
    ];
  }
  const submittedAt = new Date().toISOString();
  return {
    ok: true,
    value: {
      email,
      name,
      role,
      company,
      marketingConsent: payload.marketingConsent === true,
      formId,
      projectType,
      message,
      source,
      metadata: {
        form_id: formId,
        form_title: text(payload.formTitle, 200) || "CMS Form",
        form_variant: variant,
        fields: values,
        submitted_at: submittedAt,
        source,
      },
    },
  };
}

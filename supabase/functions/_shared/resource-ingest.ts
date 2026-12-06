export type NormalizedResourceLead = {
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  role: string;
  company: string | null;
  resourceSlug: string;
  marketingConsent: boolean;
  source: string;
};

export type ResourceLeadNormalization =
  | { ok: true; value: NormalizedResourceLead }
  | { ok: false; error: "invalid_request" | "missing_profile" | "payload_too_large" };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function trimmedString(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

/** Validate untrusted resource-download lead fields before any network or database work. */
export function normalizeResourceLeadInput(
  lead: unknown,
  download: unknown,
): ResourceLeadNormalization {
  if (!isRecord(lead) || !isRecord(download)) {
    return { ok: false, error: "invalid_request" };
  }

  const rawEmail = trimmedString(lead.email);
  const rawName = trimmedString(lead.name);
  const firstName = trimmedString(lead.first_name);
  const lastName = trimmedString(lead.last_name);
  const role = trimmedString(lead.role);
  const rawCompany = lead.company === undefined || lead.company === null
    ? ""
    : trimmedString(lead.company);
  const resourceSlug = trimmedmedResourceSlug(download.resource_slug);

  if (
    rawEmail === null || rawName === null || resourceSlug === null ||
    !rawEmail || !rawName || !resourceSlug ||
    rawCompany === null
  ) {
    return { ok: false, error: "invalid_request" };
  }

  if (!firstName || !lastName || !role) {
    return { ok: false, error: "missing_profile" };
  }

  if (
    rawEmail.length > 255 || rawName.length > 255 ||
    firstName.length > 120 || lastName.length > 120 ||
    role.length > 255 || rawCompany.length > 255 ||
    resourceSlug.length > 255
  ) {
    return { ok: false, error: "payload_too_large" };
  }

  const source = typeof lead.source === "string"
    ? lead.source.trim().slice(0, 50)
    : "resource_download";

  return {
    ok: true,
    value: {
      email: rawEmail.toLowerCase(),
      name: rawName,
      firstName,
      lastName,
      role,
      company: rawCompany || null,
      resourceSlug,
      marketingConsent: lead.marketing_consent === true,
      source: source || "resource_download",
    },
  };
}

function trimmedmedResourceSlug(value: unknown): string | null {
  return trimmedString(value);
}

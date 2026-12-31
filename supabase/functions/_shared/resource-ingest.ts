export type NormalizedResourceLead = {
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  role: string;
  company: string | null;
  phone: string | null;
  resourceSlug: string;
  marketingConsent: boolean;
  source: string;
  resourceType: string;
  assetName: string | null;
  downloadSource: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
};

export type ResourceLeadNormalization =
  | { ok: true; value: NormalizedResourceLead }
  | { ok: false; error: "invalid_request" | "missing_profile" | "invalid_phone" | "payload_too_large" };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function trimmedString(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

/** Same rule as `normalizePhone` in src/utils/phone.js: 8 to 15 digits, with an optional leading "+". */
export function normalizePhone(value: string): string | null {
  const compact = value.replace(/[\s().\-/]/g, "").replace(/^00/, "+");
  return /^\+?\d{8,15}$/.test(compact) ? compact : null;
}

/** Validate untrusted resource-download lead and download fields before network or database work. */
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
  const resourceSlug = trimmedString(download.resource_slug);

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

  const rawPhone = lead.phone === undefined || lead.phone === null
    ? ""
    : trimmedString(lead.phone);
  if (rawPhone === null) return { ok: false, error: "invalid_request" };
  if (rawPhone.length > 40) return { ok: false, error: "payload_too_large" };
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !phone) return { ok: false, error: "invalid_phone" };

  const optionalDownloadField = (
    key: string,
    maxLength: number,
  ): { ok: true; value: string | null } | { ok: false; error: "invalid_request" | "payload_too_large" } => {
    const raw = download[key];
    if (raw === undefined || raw === null || raw === "") {
      return { ok: true, value: null };
    }
    if (typeof raw !== "string") {
      return { ok: false, error: "invalid_request" };
    }
    const value = raw.trim();
    if (value.length > maxLength) {
      return { ok: false, error: "payload_too_large" };
    }
    return { ok: true, value: value || null };
  };

  const resourceType = optionalDownloadField("resource_type", 50);
  const assetName = optionalDownloadField("asset_name", 255);
  const downloadSource = optionalDownloadField("source", 50);
  const utmSource = optionalDownloadField("utm_source", 100);
  const utmMedium = optionalDownloadField("utm_medium", 100);
  const utmCampaign = optionalDownloadField("utm_campaign", 100);
  const downloadFields = [
    resourceType, assetName, downloadSource, utmSource, utmMedium, utmCampaign,
  ];
  const invalidDownloadField = downloadFields.find((field) => !field.ok);
  if (invalidDownloadField && !invalidDownloadField.ok) {
    return { ok: false, error: invalidDownloadField.error };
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
      phone,
      resourceSlug,
      marketingConsent: lead.marketing_consent === true,
      source: source || "resource_download",
      resourceType: resourceType.ok ? resourceType.value || "resource" : "resource",
      assetName: assetName.ok ? assetName.value : null,
      downloadSource: downloadSource.ok ? downloadSource.value || "web" : "web",
      utmSource: utmSource.ok ? utmSource.value : null,
      utmMedium: utmMedium.ok ? utmMedium.value : null,
      utmCampaign: utmCampaign.ok ? utmCampaign.value : null,
    },
  };
}

/** Validate an anonymous download event. Returns null when the slug is missing or a field is malformed. */
export function normalizeDirectDownload(download: unknown) {
  if (!isRecord(download)) return null;
  const resourceSlug = trimmedString(download.resource_slug);
  if (!resourceSlug || resourceSlug.length > 255) return null;
  const optional = (value: unknown): string | null | undefined => {
    if (value === undefined || value === null) return null;
    const text = trimmedString(value);
    return text === null || text.length > 255 ? undefined : text || null;
  };
  const assetName = optional(download.asset_name);
  const utmSource = optional(download.utm_source);
  const utmMedium = optional(download.utm_medium);
  const utmCampaign = optional(download.utm_campaign);
  if (assetName === undefined || utmSource === undefined || utmMedium === undefined || utmCampaign === undefined) return null;
  return { resourceSlug, assetName, utmSource, utmMedium, utmCampaign };
}

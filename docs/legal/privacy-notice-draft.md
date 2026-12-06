# Privacy notice — implementation draft

> **Not for publication yet.** This draft records data flows visible in the current application code. Complete the items marked **OWNER CONFIRMATION REQUIRED** and review the applicable Tunisian and international privacy requirements. Working French and Arabic translations are available in `privacy-notice-draft.fr.md` and `privacy-notice-draft.ar.md`; all language versions remain drafts until the owner confirms the facts and approves legal review.

## 1. Data controller

Naiim Bsili is the site operator and proposed data controller.

- **Contact email:** OWNER CONFIRMATION REQUIRED
- **Postal/contact address:** OWNER CONFIRMATION REQUIRED
- **Effective date:** OWNER CONFIRMATION REQUIRED

## 2. Information processed

The resource and CV download flows currently process:

- Email address.
- Name, professional role, and company when supplied in the resource form.
- Marketing-consent choice and consent timestamp.
- Resource/CV download event, resource identifier, asset name, and timestamp.
- Campaign attribution values (UTM source, medium, and campaign) for resource downloads.
- Browser user-agent and an HMAC-derived IP identifier for resource-download abuse prevention.

The application also has local/offline fallback code that can store lead and download records in browser local storage. Confirm whether this fallback is reachable in the production build and whether it should remain enabled.

## 3. Purposes

The code uses this information to:

- Provide requested gated resources and record download events.
- Maintain resource-download and CV-download records.
- Protect public endpoints against automated or abusive requests.
- Send marketing communications only where the visitor has actively opted in.

Marketing consent is optional and is not required to download a resource. The resource form now defaults the checkbox to unchecked.

## 4. Email-domain validation

The server checks whether an email domain has MX records by querying Google's public DNS-over-HTTPS resolver. The domain portion of the email address is included in that DNS query. The full email address is not intentionally sent to the resolver.

## 5. Service providers and storage

The application uses Supabase for database, Edge Function, and storage operations.

**OWNER CONFIRMATION REQUIRED:** confirm the Supabase hosting region, applicable subprocessors, backup/retention settings, and whether any additional analytics or monitoring providers are enabled in production. Do not publish a provider list until it has been verified against the deployed environment.

## 6. Retention

**OWNER CONFIRMATION REQUIRED:** define retention periods for marketing leads, download events, security/rate-limit records, backups, and browser-local fallback records. The code reviewed for this draft does not establish a complete deletion or retention schedule.

## 7. Choices and rights

Visitors can leave marketing consent unchecked. The site should provide a working contact route for access, correction, deletion, objection, and withdrawal requests, subject to applicable law.

**OWNER CONFIRMATION REQUIRED:** confirm the request channel, response process, and any applicable legal limitations.

## 8. Security

The application uses server-side processing for lead ingestion, HMAC-derived identifiers for rate-limit keys, and optional marketing consent. Security controls are still being hardened and this draft must not imply that all planned controls are already deployed.

## 9. Cookies and analytics

**OWNER CONFIRMATION REQUIRED:** complete a production audit of cookies, local storage, analytics, session storage, embedded content, and third-party scripts. This section must be finalized from observed production behavior rather than assumptions.

## Publication checklist

- [ ] Confirm controller contact details.
- [ ] Confirm production Supabase region and subprocessors.
- [ ] Define retention and deletion procedures.
- [ ] Audit cookies, analytics, and third-party scripts.
- [ ] Confirm the public contact/request channel.
- [ ] Legal review for Tunisia and any target jurisdictions.
- [ ] Translate and review EN / FR / AR versions.
- [ ] Add the public route and footer link only after approval.

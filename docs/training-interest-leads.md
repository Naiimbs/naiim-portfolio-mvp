# Training Interest Page & Leads

## Scope
- Public landing page: `/trainings`; localized routes: `/ar/trainings` and `/fr/trainings`.
- Languages reuse the site's existing i18next setup: English, French, Arabic. Arabic is RTL through the existing language route handler.
- This is an expression-of-interest form, not a paid booking or confirmed enrollment.

## Page content
- Short professional introduction grounded in experience across digital design, UX/UI, product development, and professional work in Tunisia and Saudi Arabia.
- Seven interest areas: Vibe Coding, UX/UI & Product Thinking, AI video, AI social content, Claude, AI workflows/automation, other topic.
- One form supports multiple topic selections.

## Form fields
- Required: full name, email, at least one topic, consent to be contacted about selected topics.
- Optional: phone, role, current level, preferred learning format, learning goal, other topic, optional consent to receive future training updates.
- Capture page language and UTM source/medium/campaign when available.

## Existing lead storage
- Reuse `submitCmsForm` and the existing `cms-form-submit` Edge Function.
- Existing `marketing_leads.metadata` stores the form metadata and submitted fields; no new leads table is introduced.
- Form ID: `training-interest`; variant: `training_interest`.
- Lead tags stored in `metadata.fields.lead_tags`: `leads-training`, `leads-formation`, plus topic tags such as `interest-vibe-coding`.
- The existing CMS workspace route is `/admin/marketing/leads`; display tags on lead records and include them in CSV export.

## Privacy and safety
- Required contact consent is stored separately from optional marketing consent.
- Do not treat expression of interest as a purchase or confirmed enrollment.
- Existing server-side validation, rate limiting, origin checks, and Supabase service-role write path remain in place.
- No production deployment or Supabase migration is performed by this change.

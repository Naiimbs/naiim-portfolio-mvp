import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const [ingest, modal, cms, clarity, banner, policy, app, layout, marketing] = await Promise.all([
  read('../supabase/functions/resource-ingest/index.ts'),
  read('../src/components/resources/ResourceLeadFormModal.jsx'),
  read('../supabase/functions/cms-mcp/index.ts'),
  read('../src/lib/clarity.js'),
  read('../src/components/common/AnalyticsConsentBanner.jsx'),
  read('../src/pages/PrivacyPolicyPage.jsx'),
  read('../src/App.jsx'),
  read('../src/layouts/MainLayout.jsx'),
  read('../src/services/marketing.js'),
]);

assert.equal(ingest.includes('action === "check_lead"'), false, 'Public lead lookup endpoint must remain removed');
assert.ok(ingest.includes('getTrustedClientIp') && ingest.includes('hashRateLimitIdentifier'), 'Resource ingestion must retain trusted IP and hashed identifiers');
assert.ok(ingest.includes('readLimitedBody'), 'Resource ingestion must retain bounded request-body parsing');
assert.ok(ingest.includes('checkPublicActionRateLimit(req, action)'), 'CV download must retain IP rate limiting');
assert.ok(ingest.includes('checkPublicEmailRateLimit(validation.email, "cv_download")'), 'CV download must retain email rate limiting');

assert.equal(modal.includes('getLeadByEmail'), false, 'Download modal must not enumerate existing leads');
assert.ok(modal.includes('marketingConsent: false'), 'Marketing consent must default to false');
assert.ok(modal.includes('Company (optional)') && modal.includes('formData.company'), 'Company must be optional and user-provided');
assert.ok(modal.includes('phoneRequired') && modal.includes('phoneHelp'), 'Phone must be required only on flagged files, with a reason shown');
assert.ok(ingest.includes('phone_required === true && !phone'), 'The server must enforce the phone rule of flagged files');
assert.ok(policy.includes('phone number') && policy.includes('numéro de téléphone') && policy.includes('رقم الهاتف'), 'Privacy policy must mention the phone number in EN/FR/AR');
assert.equal(marketing.includes('getLeadByEmail'), false, 'Obsolete client-side lead lookup helper must remain removed');

assert.ok(cms.includes('consumeOAuthAuthorizationCode'), 'OAuth authorization codes must be consumed atomically');
assert.ok(cms.includes('codePayload.jti'), 'OAuth token exchange must validate the authorization-code identifier');
assert.ok(clarity.includes("consent !== 'accepted'"), 'Clarity must not initialize without explicit analytics consent');
assert.ok(clarity.includes("analytics_Storage: 'granted'"), 'Clarity consent must be granted only after opt-in');
assert.ok(banner.includes('naiim_analytics_consent') && banner.includes("'accepted'") && banner.includes("'rejected'"), 'Consent choices must be persisted');
assert.ok(banner.includes('open-privacy-preferences'), 'Visitors must be able to reopen privacy preferences');
assert.ok(policy.includes('Privacy Policy') && policy.includes('Politique de confidentialité') && policy.includes('سياسة الخصوصية'), 'Privacy policy must cover EN/FR/AR');
assert.ok(app.includes('path="/privacy"') && app.includes('PrivacyPolicyPage'), 'Privacy policy route must be registered');
assert.ok(layout.includes('<AnalyticsConsentBanner />'), 'Consent banner must be rendered in the public layout');

console.log('Privacy and consent regression checks passed.');

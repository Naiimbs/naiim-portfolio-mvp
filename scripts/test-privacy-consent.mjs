import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const [ingest, resourcePage, cms, clarity, banner, policy, app, layout, marketing] = await Promise.all([
  read('../supabase/functions/resource-ingest/index.ts'),
  read('../src/pages/ResourceDetailPage.jsx'),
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

assert.ok(resourcePage.includes('handleDownload') && !/LeadForm|type="(email|tel)"/.test(resourcePage), 'Free files must download directly, without any form');
assert.equal(ingest.includes('phone_required'), false, 'No free file may require a phone number');
const directDownload = ingest.slice(ingest.indexOf('if (action === "direct_download")'), ingest.indexOf('if (action !== "lead_and_download")'));
assert.ok(directDownload.includes('checkPublicActionRateLimit') && directDownload.includes('lead_id: null'), 'Direct downloads must be rate limited and anonymous');
assert.equal(/ip_hash|user_agent|marketing_leads/.test(directDownload), false, 'Direct downloads must not store who downloaded the file');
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

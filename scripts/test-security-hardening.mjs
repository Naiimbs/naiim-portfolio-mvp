import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const [ingest, modal, cms, clarity, policy] = await Promise.all([
  read('../supabase/functions/resource-ingest/index.ts'),
  read('../src/components/resources/ResourceLeadFormModal.jsx'),
  read('../supabase/functions/cms-mcp/index.ts'),
  read('../src/lib/clarity.js'),
  read('../src/pages/PrivacyPolicyPage.jsx'),
]);

assert.equal(ingest.includes('action === "check_lead"'), false, 'Public lead lookup must be removed');
assert.equal(ingest.includes('.select("id, name, role, company")'), false, 'Public endpoint must not select lead PII');
assert.ok(ingest.includes('enforcePublicActionRateLimit(req, supabaseAdmin, validation.email)'), 'CV tracking must be rate limited');
assert.ok(ingest.includes('p_limit: 10') && ingest.includes('p_limit: 5'), 'Rate limit thresholds must be defined');

assert.ok(modal.includes('marketingConsent: false'), 'Marketing consent must default to false');
assert.equal(modal.includes('getLeadByEmail'), false, 'Download modal must not perform email enumeration');

assert.ok(cms.includes('client.redirect_uris.includes(redirectUri)'), 'OAuth redirect must match registered client metadata');
assert.equal(cms.includes('url.searchParams.get("token")'), false, 'MCP credentials must not be accepted in URLs');
assert.ok(cms.includes('params.redirect_uri !== codePayload.ru'), 'Token exchange must enforce exact redirect URI');
assert.ok(cms.includes('expires_in: 60 * 60'), 'OAuth access tokens must expire after one hour');
assert.ok(cms.includes('PKCE required'), 'OAuth token exchange must require PKCE');

assert.ok(clarity.includes("consent !== 'accepted'"), 'Clarity must be blocked until analytics consent');
assert.ok(policy.includes('Policy') && policy.includes('Politique') && policy.includes('سياسة الخصوصية'), 'Privacy policy must include EN/FR/AR content');

console.log('Security hardening static checks passed.');

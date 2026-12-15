import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const [page, app, i18n] = await Promise.all([
  read('../src/pages/OneForumPage.jsx'),
  read('../src/App.jsx'),
  read('../src/i18n/index.js'),
]);

assert.ok(app.includes('path={`/${lang}/one-forum`}'), 'Localized /fr and /ar one-forum routes must exist');
assert.ok(app.includes('<Route path="/one-forum" element={<Navigate to="/fr/one-forum" replace />} />'), 'Bare /one-forum must redirect to French');
assert.ok(/contact\|one-forum\|/.test(i18n), 'one-forum must be a localizable path for hreflang');
assert.ok(page.includes("formId: ONE_FORUM_FORM_ID") && page.includes("'one-forum-2027-diagnostic'"), 'Leads must carry the forum form id');
assert.ok(page.includes("marketingConsent: false"), 'Marketing consent must stay off');
for (const id of ['name', 'email', 'phone']) {
  assert.ok(new RegExp(`id: '${id}'[^}]*required: true`).test(page), `${id} must be required`);
}
assert.ok(page.includes("robots=\"noindex, follow\""), 'Event page must stay out of search results');
assert.ok(page.includes("=== 'ar' ? 'ar' : 'fr'"), 'Page must default to French and support Arabic');
assert.equal(/prix|price|\bDT\b|TND/i.test(page), false, 'No public prices on the page');
console.log('one-forum page checks passed');

// Country list: every country, focus countries first, named in the page language.
const { buildCountryOptions } = await import('../src/pages/OneForumPage.jsx').catch(() => ({}));
if (buildCountryOptions) {
  for (const locale of ['fr', 'ar']) {
    const options = buildCountryOptions(locale);
    assert.ok(options.length > 240, `${locale}: full country list expected`);
    assert.deepEqual(options.slice(0, 3).map((o) => o.value), ['TN', 'LY', 'DZ'], `${locale}: focus countries first`);
    assert.equal(new Set(options.map((o) => o.value)).size, options.length, `${locale}: no duplicate countries`);
  }
} else {
  assert.ok(page.includes('options: buildCountryOptions(locale)'), 'Country select must use the full list');
}
console.log('one-forum country list checks passed');

// Searchable country field: typing a label stores its code; free text is kept as typed.
const form = await readFile(new URL('../src/components/cms/CmsFormSection.jsx', import.meta.url), 'utf8');
assert.ok(/searchable: true/.test(page), 'Country field must be searchable');
assert.ok(form.includes('<datalist id={listId}>'), 'Searchable select must use a native datalist');
const resolverSource = form.match(/export function resolveSearchableValue[\s\S]*?\n}\n/)[0].replace('export ', '');
const resolveSearchableValue = new Function(`${resolverSource}return resolveSearchableValue;`)();
const sample = [{ value: 'TN', label: 'Tunisie' }, { value: 'LY', label: 'Libye' }];
assert.equal(resolveSearchableValue(sample, ' tunisie '), 'TN');
assert.equal(resolveSearchableValue(sample, 'Libye'), 'LY');
assert.equal(resolveSearchableValue(sample, 'Atlantide'), 'Atlantide');
assert.equal(resolveSearchableValue(sample, ''), '');
console.log('one-forum searchable country checks passed');

// Venue Wi-Fi: the forum form gets its own, higher per-IP rate limit; other forms keep 5 per 10 min.
const fn = await readFile(new URL('../supabase/functions/cms-form-submit/index.ts', import.meta.url), 'utf8');
assert.ok(/const EVENT_FORM_IDS = new Set\(\[[^\]]*"one-forum-2027-diagnostic"/.test(fn), 'Forum form must be an event form');
assert.ok(fn.includes('return EVENT_FORM_IDS.has(formId) ? 40 : 5;'), 'Event forms: 40 per IP per 10 min; others stay at 5');
assert.ok(fn.includes('"rl_cms_event_form_ip_" : "rl_cms_form_ip_"'), 'Event forms must use a separate rate-limit counter');
assert.ok(fn.includes('p_limit: rateLimitFor(normalized.value.formId)') && fn.includes('p_window_minutes: 10'), 'Rate limit must still be enforced');
console.log('one-forum rate-limit checks passed');

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const [form, app, fn] = await Promise.all([
  read('../src/components/cms/CmsFormSection.jsx'),
  read('../src/App.jsx'),
  read('../supabase/functions/cms-form-submit/index.ts'),
]);
const extract = (name) => {
  const source = form.match(new RegExp(`export function ${name}[\\s\\S]*?\\n}\\n`))[0].replace('export ', '');
  return new Function(`${source}return ${name};`)();
};

// Short link for flyers and QR codes.
assert.ok(app.includes('<Route path="/webinaire" element={<Navigate to="/fr/p/webinaire-ia" replace />} />'), '/webinaire must redirect to the French CMS page');

// Required checkboxes (consent) must be ticked; unticking after ticking must not pass.
const isMissingRequired = extract('isMissingRequired');
const consent = { type: 'checkbox', required: true };
assert.equal(isMissingRequired(consent, undefined), true);
assert.equal(isMissingRequired(consent, false), true);
assert.equal(isMissingRequired(consent, true), false);
assert.equal(isMissingRequired({ type: 'checkbox' }, false), false);
assert.equal(isMissingRequired({ type: 'text', required: true }, '  '), true);
assert.equal(isMissingRequired({ type: 'text', required: true }, 'Naiim'), false);

// Success button only accepts safe links (no javascript: URLs from CMS content).
const safeSuccessHref = extract('safeSuccessHref');
assert.equal(safeSuccessHref('https://calendar.google.com/calendar/render?action=TEMPLATE'), 'https://calendar.google.com/calendar/render?action=TEMPLATE');
assert.equal(safeSuccessHref('/fr/one-forum'), '/fr/one-forum');
assert.equal(safeSuccessHref('javascript:alert(1)'), '');
assert.equal(safeSuccessHref(''), '');

// CMS country preset: every country in the page language, focus countries first.
assert.ok(form.includes("field.optionsPreset === 'countries'"), 'Form must support the countries preset');
const { buildCountryOptions } = await import('../src/utils/countries.js');
for (const locale of ['en', 'fr', 'ar']) {
  const options = buildCountryOptions(locale);
  assert.ok(options.length > 220, `${locale}: full country list expected`);
  assert.deepEqual(options.slice(0, 3).map((o) => o.value), ['TN', 'LY', 'DZ']);
}

// Webinar registrations get the event rate limit (shared Wi-Fi at the forum).
assert.ok(fn.includes('"webinaire-ia-2027"'), 'Webinar form must be an event form');
console.log('webinar page checks passed');

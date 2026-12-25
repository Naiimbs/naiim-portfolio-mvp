// Admin screens tell the truth about content, and their main action stays reachable.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

process.env.VITE_SUPABASE_URL = 'https://admin-test.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'test-anon-key';

const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [], entries: [] },
  appType: 'custom',
  logLevel: 'error',
});
const { calculateContentQuality } = await vite.ssrLoadModule('/src/services/contentOperations.js');

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = { title: 'A clear title', slug: 'a-clear-title', metadata: {} };
const missing = (item) =>
  calculateContentQuality(item).blockingErrors.some((error) => error.startsWith('Missing content'));

// An article needs sections or a body.
assert.equal(missing({ ...base, content_type: 'blog' }), true);
assert.equal(missing(base), true);
assert.equal(missing({ ...base, content_type: 'blog', metadata: { body: 'Text' } }), false);
assert.equal(missing({ ...base, content_type: 'blog', metadata: { sections: [{ id: 's1', section_type: 'text' }] } }), false);
// A case study needs its own content, not article sections.
assert.equal(missing({ ...base, content_type: 'case-study', metadata: { caseStudy: { type: 'standard' } } }), false);
assert.equal(missing({ ...base, content_type: 'case-study' }), true);
// Pages, resources, agents and plugins keep their content elsewhere.
for (const type of ['page', 'resource', 'agent', 'plugin']) assert.equal(missing({ ...base, content_type: type }), false, type);

// "Blog" opens on articles and its figures follow the chosen type.
const content = read('src/admin/pages/AdminContent.jsx');
assert.match(content, /DEFAULT_TYPE = 'blog'/);
assert.match(content, /getContentMetrics\(\{ type: typeFilter \}\)/);

// Every long editor pins its save button on phones; wide tables keep their actions in view.
for (const page of ['BlogEditor', 'RegistryEntry', 'Settings', 'ThemeSettings', 'ResourceEditor']) {
  const source = read(`src/admin/pages/Admin${page}.jsx`);
  assert.equal(source.split('admin-save-action').length - 1, 1, page);
}
for (const page of ['Pages', 'Registry']) assert.match(read(`src/admin/pages/Admin${page}.jsx`), /admin-sticky-actions/, page);
const css = read('src/admin/styles/admin.css');
assert.match(css, /\.admin-save-action \{\s*position: fixed/);
assert.match(css, /\.admin-sticky-actions [^{]*\{\s*position: sticky/);

await vite.close();
console.log('Admin UX fixes: OK');

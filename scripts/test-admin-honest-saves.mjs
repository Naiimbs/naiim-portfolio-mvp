// The admin must never report a save, a deletion or data that the database did not confirm.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

process.env.VITE_SUPABASE_URL = 'https://admin-test.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'test-anon-key';

const store = new Map();
globalThis.window = globalThis;
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  },
});
// Supabase's client needs a WebSocket constructor, which Node 20 lacks. No test opens one.
globalThis.WebSocket ??= class {};
console.warn = () => {};

let respond = () => ({ status: 200, body: [] });
globalThis.fetch = async (input, init = {}) => {
  const { status = 200, body = [] } = respond(new URL(String(input?.url || input)), init.method || 'GET');
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Content-Range': '0-0/0' },
  });
};

// Load the services the way the app does (bundled images, JSON, import.meta.env).
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [], entries: [] },
  appType: 'custom',
  logLevel: 'error',
});
const load = (name) => vite.ssrLoadModule(`/src/services/${name}.js`);
const resources = await load('resources');
const registry = await load('contentRegistry');
const operations = await load('contentOperations');
const marketing = await load('marketing');

const dbId = '7ed1fc93-42a8-4897-8a10-b09d14538cab';
const draft = { title: 'Audit kit', slug: 'audit-kit', resource_type: 'skill', sort_order: 20 };
const denied = () => ({ status: 403, body: { code: '42501', message: 'permission denied' } });

respond = (_url, method) => ({ status: 201, body: method === 'POST' ? { id: dbId, ...draft } : [] });
const created = await resources.createResource(draft);
assert.equal(created.error, null);
assert.equal(created.data.id, dbId, 'A new resource must carry the database ID, or its editor opens on "not found"');

respond = denied;
const refused = await resources.createResource(draft);
assert.equal(refused.data, null);
assert.ok(refused.error, 'A refused insert must be reported');
assert.equal(store.size, 0, 'A refused insert must not leave a browser-only copy');

respond = () => ({ status: 409, body: { code: '23505', message: 'duplicate key' } });
assert.match((await resources.createResource(draft)).error.message, /slug/i);

respond = denied;
assert.ok((await resources.deleteResource(dbId)).error, 'A refused deletion must be reported');
respond = () => ({ body: [] });
assert.ok((await registry.deleteContentRegistryEntry(dbId)).error, 'Deleting no row is not a success');
respond = () => ({ body: [{ id: dbId }] });
assert.equal((await registry.deleteContentRegistryEntry(dbId)).error, null);

store.set('cms_deleted_registry_ids', JSON.stringify([dbId]));
respond = () => ({ body: [{ id: dbId, title: 'Still public', slug: 'still-public', content_type: 'blog', status: 'published' }] });
assert.equal((await registry.getAdminContentRegistry()).data.length, 1, 'An entry still in the database must stay visible');
assert.deepEqual((await operations.getContentInventory()).data.map((item) => item.slug), ['still-public'], 'No bundled demo article in the inventory');

respond = () => ({ body: [] });
assert.deepEqual((await marketing.getDonations()).data, [], 'No donation means an empty list, not demo supporters');
respond = denied;
await assert.rejects(marketing.getDonations());
await assert.rejects(marketing.getMarketingLeads(), 'A failed query must not show demo leads');
await assert.rejects(marketing.getResourceDownloads());
assert.ok((await operations.getContentInventory()).error);

// Public blog: sample articles never stand in for an outage or an empty blog.
const down = await operations.getPublishedBlogPosts();
assert.ok(down.error, 'An outage must reach the blog page');
assert.deepEqual(down.data, []);
assert.ok((await operations.getBlogPostBySlug('any-article')).error, 'An outage is not a missing article');
respond = () => ({ body: [] });
const empty = await operations.getPublishedBlogPosts();
assert.equal(empty.error, null);
assert.deepEqual(empty.data, [], 'An empty blog stays empty');

await vite.close();
console.log('Admin honest-saves checks passed');

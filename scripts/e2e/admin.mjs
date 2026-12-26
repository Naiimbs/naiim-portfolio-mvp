// Opens the real admin in a browser: sign in, write an article, edit it, publish it.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';
import { startFakeSupabase } from './fakeSupabase.mjs';

const EMAIL = 'editor@example.com';
const PASSWORD = 'test-password';
const article = (id, title, status) => ({
  id,
  title,
  slug: title.toLowerCase().replaceAll(' ', '-'),
  content_type: 'blog',
  status,
  visibility: 'public',
  featured: false,
  sort_order: 10,
  public_route: `/blog/${title.toLowerCase().replaceAll(' ', '-')}`,
  updated_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  metadata: {
    excerpt: 'A short summary.',
    sections: [{ id: 's1', section_type: 'rich_text', label: 'Body', sort_order: 10, is_visible: true, config: { body: 'Some text.' } }],
  },
});

const supabase = await startFakeSupabase({
  email: EMAIL,
  password: PASSWORD,
  tables: {
    content_registry: [article('a1', 'First article', 'draft'), article('a2', 'Second article', 'ready'), { ...article('a3', 'Empty article', 'draft'), metadata: {} }],
  },
});
const find = (id) => supabase.db.content_registry.find((row) => row.id === id);

process.env.VITE_SUPABASE_URL = supabase.url;
process.env.VITE_SUPABASE_ANON_KEY = 'test-anon-key';
const outDir = mkdtempSync(join(tmpdir(), 'admin-e2e-'));
await build({ logLevel: 'error', build: { outDir, emptyOutDir: true } });
const site = await preview({ logLevel: 'error', build: { outDir }, preview: { port: 0, host: '127.0.0.1', open: false } });
const origin = `http://127.0.0.1:${site.httpServer.address().port}`;

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' },
);

const failures = [];
async function test(name, viewport, run) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
  // Only the test servers may be reached.
  await context.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  try {
    await run(page);
    console.log(`ok   ${name}`);
  } catch (error) {
    failures.push(name);
    console.log(`FAIL ${name}\n     ${error.message.split('\n').slice(0, 6).join('\n     ')}`);
  }
  await context.close();
}

const DESKTOP = { width: 1360, height: 860 };
const PHONE = { width: 390, height: 844 };

async function signIn(page, password = PASSWORD) {
  await page.goto(`${origin}/admin/login`);
  await page.locator('input[type=email]').fill(EMAIL);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
}
async function openArticle(page, id) {
  await signIn(page);
  await page.waitForURL(`${origin}/admin`);
  await page.goto(`${origin}/admin/content/blog/${id}`);
  await page.getByRole('button', { name: 'Save Article' }).waitFor();
}
const headline = (page) => page.getByPlaceholder('e.g. How I Built My AI Copilot');

await test('a visitor is sent to the login page', DESKTOP, async (page) => {
  await page.goto(`${origin}/admin/content`);
  await page.waitForURL(`${origin}/admin/login`);
});

await test('a wrong password is refused', DESKTOP, async (page) => {
  await signIn(page, 'wrong');
  await page.getByText('Invalid login credentials').waitFor();
  assert.equal(new URL(page.url()).pathname, '/admin/login');
});

await test('a new article is saved', DESKTOP, async (page) => {
  await openArticle(page, 'new');
  await headline(page).fill('Written by a test');
  await page.getByRole('button', { name: 'Save Article' }).click();
  await page.waitForURL(/\/admin\/content\/blog\/(?!new)/);
  const saved = supabase.db.content_registry.find((row) => row.title === 'Written by a test');
  assert.equal(saved.slug, 'written-by-a-test');
  assert.equal(saved.content_type, 'blog');
  assert.equal(saved.status, 'draft');
});

await test('an edit is saved from a phone and is still there after a reload', PHONE, async (page) => {
  await openArticle(page, 'a1');
  await headline(page).fill('First article, edited');
  const save = page.getByRole('button', { name: 'Save Article' });
  const box = await save.boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= PHONE.width && box.y + box.height <= PHONE.height, 'Save is on screen');
  await save.click();
  await page.getByText('Article saved successfully!').waitFor();
  assert.equal(find('a1').title, 'First article, edited');
  assert.equal(find('a1').metadata.sections.length, 1);
  await page.reload();
  await headline(page).waitFor();
  assert.equal(await headline(page).inputValue(), 'First article, edited');
});

await test('a slow article never shows an empty form that could be saved over it', PHONE, async (page) => {
  await page.route(/rest\/v1\/content_registry\?.*id=eq\.a2/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await openArticle(page, 'a2');
  assert.equal(await headline(page).inputValue(), 'Second article');
});

await test('Publish in the editor really publishes', DESKTOP, async (page) => {
  await openArticle(page, 'a1');
  await page.getByRole('button', { name: /Publish$/ }).click();
  await page.getByText('Article saved successfully!').waitFor();
  assert.equal(find('a1').status, 'published');
  assert.equal(find('a1').visibility, 'public');
  assert.ok(find('a1').metadata.publishedAt, 'has a publication date');
});

await test('an article with no content is refused, with the reason', DESKTOP, async (page) => {
  await openArticle(page, 'a3');
  await page.getByRole('button', { name: /Publish$/ }).click();
  await page.getByText(/Cannot publish article.*Missing content/).waitFor();
  assert.equal(find('a3').status, 'draft');
});

await test('an article is published from the list', DESKTOP, async (page) => {
  await signIn(page);
  await page.waitForURL(`${origin}/admin`);
  await page.goto(`${origin}/admin/content`);
  const row = page.locator('tr', { hasText: 'Second article' });
  await row.locator('.dropdown-toggle').click();
  await row.locator('.dropdown-item', { hasText: 'Publish' }).click();
  await row.locator('.dropdown-toggle', { hasText: 'Published' }).waitFor();
  assert.equal(find('a2').status, 'published');
});

await browser.close();
await site.close();
await supabase.close();
rmSync(outDir, { recursive: true, force: true });
if (failures.length) {
  console.error(`${failures.length} admin e2e test(s) failed`);
  process.exit(1);
}
console.log('Admin e2e tests passed');
process.exit(0);

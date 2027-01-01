import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'seo-'));
mkdirSync(join(dir, 'dist'));
writeFileSync(join(dir, 'dist/index.html'), readFileSync('index.html'));
writeFileSync(join(dir, 'cms.json'), JSON.stringify({
  pages: [],
  registry: [
    { slug: 'old', content_type: 'blog', title: 'Old post', updated_at: '2026-01-02', metadata: { publishedAt: '2026-01-01', excerpt: 'English only' } },
    { slug: 'new', content_type: 'blog', title: 'New </script> post', updated_at: '2026-03-02', metadata: { publishedAt: '2026-03-01', i18n: { fr: { title: 'Nouvel article' } } } },
    { slug: 'dga', content_type: 'case-study', title: 'DGA Experience', public_route: '/work/dga', metadata: { i18n: { fr: { caseStudy: {} }, ar: { caseStudy: {} } } } },
    { slug: 'kit', content_type: 'resource', title: 'Kit', metadata: {} },
  ],
}));
execFileSync(process.execPath, [resolve('scripts/generate-seo-pages.mjs')], { cwd: dir, env: { ...process.env, SEO_CMS_FIXTURE: join(dir, 'cms.json'), VITE_SITE_URL: 'https://naiimbsili.com' } });
const page = (route) => readFileSync(join(dir, 'dist', route, 'index.html'), 'utf8');

const blog = page('blog');
assert.match(blog, /<title>Blog — Design, AI/);
assert.match(blog, /rel="canonical" href="https:\/\/naiimbsili\.com\/blog"/);
assert.ok(blog.indexOf('href="/blog/new"') > 0 && blog.indexOf('href="/blog/new"') < blog.indexOf('href="/blog/old"'), 'newest first');
assert.match(page('fr/blog'), /href="\/fr\/blog\/new">Nouvel article/);
assert.match(page('fr/blog'), /href="\/blog\/old"/, 'untranslated article links to English');
assert.match(page('resources'), /href="\/resources\/kit"/);
assert.match(page('work'), /href="\/work\/winni"/);

const hreflangs = (html) => [...html.matchAll(/hreflang="([^"]+)"/g)].map((m) => m[1]);
assert.deepEqual(hreflangs(page('blog/old')), ['en', 'x-default']);
assert.deepEqual(hreflangs(page('blog/new')), ['en', 'fr', 'x-default']);

const schemas = [...page('blog/new').matchAll(/<script[^>]* type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const post = schemas.find((item) => item['@type'] === 'BlogPosting');
assert.equal(post.headline, 'New </script> post');
assert.equal(post.datePublished, '2026-03-01T00:00:00.000Z');
assert.ok(!page('resources/kit').includes('BlogPosting'));

// Case studies: own page for each, translated head copy, and only where the CMS has the translation.
assert.match(page('work/my-team-hq'), /<title>My Team HQ/);
assert.match(page('work'), /href="\/work\/my-team-hq"/);
assert.match(page('fr/work/dga'), /<title>DGA UI : un design system gouvernemental/);
assert.match(page('ar/work/dga'), /<title>DGA UI: نظام تصميم/);
assert.ok(!existsSync(join(dir, 'dist/fr/work/saudi-banking')), 'no French page without a CMS translation');

const nginx = readFileSync('nginx.conf', 'utf8');
for (const name of ['blog', 'resources']) {
  for (const path of [`/${name}`, `/${name}/`]) {
    assert.ok(new RegExp(`location = ${path} \\{[^}]*try_files /${name}/index\\.html /index\\.html`).test(nginx), `${path} serves its own page`);
  }
}
assert.match(nginx, /\(\?:work\|blog\|about\|contact\|p\)[^}]*try_files \$uri \$uri\/index\.html \/index\.html;/, 'prerendered pages answer without a redirect');
console.log('SEO pages: OK');

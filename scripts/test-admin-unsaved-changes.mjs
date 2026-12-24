// Unsaved edits in the admin must not be lost by a reload, a link or the Back button.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const origin = 'https://admin.test';
const page = new EventTarget();
let asked = 0;
let answer = false;
const moves = [];
page.location = new URL('/admin/projects/1', origin);
page.history = { state: { idx: 4 }, go: (delta) => moves.push(delta), pushState: () => moves.push('push') };
page.confirm = () => { asked += 1; return answer; };
globalThis.window = page;
globalThis.document = new EventTarget();

const { guardPage, confirmLeave } = await import('../src/lib/leaveGuard.js');

function click(href, { target = '', download = false, ...init } = {}) {
  const link = { href: new URL(href, page.location.href).href, target, hasAttribute: () => download };
  const event = Object.assign(new Event('click', { cancelable: true }), { button: 0, ...init });
  Object.defineProperty(event, 'target', { value: { closest: () => link } });
  document.dispatchEvent(event);
  return event.defaultPrevented;
}
function popTo(path, idx) {
  page.location = new URL(path, origin);
  page.history.state = { idx };
  let reachedRouter = false;
  const router = () => { reachedRouter = true; };
  page.addEventListener('popstate', router);
  page.dispatchEvent(Object.assign(new Event('popstate'), { state: { idx } }));
  page.removeEventListener('popstate', router);
  return reachedRouter;
}
const reloadBlocked = () => !page.dispatchEvent(new Event('beforeunload', { cancelable: true }));
const questions = (run) => { const before = asked; const result = run(); return [result, asked - before]; };

// A clean page never asks.
assert.equal(reloadBlocked(), false);
assert.deepEqual(questions(() => click('/admin/pages')), [false, 0]);
assert.deepEqual(questions(confirmLeave), [true, 0]);

const release = guardPage();
const releaseNested = guardPage();
assert.equal(reloadBlocked(), true);

// "Stay" stops the link; two dirty editors still ask once. "Leave" lets it through.
assert.deepEqual(questions(() => click('/admin/pages')), [true, 1]);
assert.deepEqual(questions(confirmLeave), [false, 1]);
answer = true;
assert.deepEqual(questions(() => click('/admin/pages')), [false, 1]);
answer = false;

// Links that keep the editor open do not ask.
for (const [href, options] of [
  ['#details', {}], ['/admin/pages', { target: '_blank' }], ['/admin/pages', { ctrlKey: true }],
  ['/file.pdf', { download: true }], ['https://example.com/', {}],
]) assert.deepEqual(questions(() => click(href, options)), [false, 0], href);

// Back: "stay" hides the event from the router and returns to the entry of the editor.
assert.deepEqual(questions(() => popTo('/admin/projects', 3)), [false, 1]);
assert.deepEqual(moves, [1]);
assert.deepEqual(questions(() => popTo('/admin/projects/1', 4)), [false, 0]);
answer = true;
assert.deepEqual(questions(() => popTo('/admin/projects', 3)), [true, 1]);
popTo('/admin/projects/1', 4);
answer = false;

// Saving one editor keeps the other protected; saving both ends the questions.
release();
assert.equal(reloadBlocked(), true);
releaseNested();
assert.equal(reloadBlocked(), false);
assert.deepEqual(questions(() => popTo('/admin/projects', 3)), [true, 0]);

// Every editor uses the shared guard.
for (const name of [
  'AdminAgentEditor', 'AdminProjectEditor', 'AdminNavigation', 'AdminThemeSettings', 'AdminMCPConnectionEditor',
  'AdminPageEditor', 'AdminBlogEditor', 'AdminCaseStudyEditor', 'AdminSettings',
]) {
  const source = readFileSync(new URL(`../src/admin/pages/${name}.jsx`, import.meta.url), 'utf8');
  assert.match(source, /\n {2}useUnsavedChanges\(/, name);
}

// The guard must hear Back before the router does, so it loads first.
assert.match(readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8'), /^import '\.\/lib\/leaveGuard';\n/);

console.log('Admin unsaved-changes checks passed.');

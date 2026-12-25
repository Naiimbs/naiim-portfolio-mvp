// The admin menu stays short, and no admin screen or old link gets lost behind it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ADMIN_NAV, FROM_CASE_STUDIES, getActiveNavItem } from '../src/admin/config/adminNav.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const app = read('src/App.jsx');
const adminBlock = app.slice(app.indexOf('<Route path="/admin" element'), app.indexOf('{/* 404 Route */}'));
const routes = [...adminBlock.matchAll(/<Route path="([^"/][^"]*)"/g)].map((match) => `/admin/${match[1]}`);
assert.ok(routes.length > 40);

const visible = ADMIN_NAV.filter((section) => !section.collapsible).flatMap((section) => section.items);
const all = ADMIN_NAV.flatMap((section) => section.items);
assert.equal(visible.length, 12);
assert.equal(all.length, 16);
assert.equal(new Set(all.map((item) => item.to)).size, all.length);

// Each entry opens a real screen and highlights itself.
for (const { to } of all) {
  assert.ok(to === '/admin' || routes.includes(to), to);
  assert.equal(getActiveNavItem(to), to);
}
// Every admin screen, listed or not, belongs to a menu entry.
for (const route of routes) assert.ok(getActiveNavItem(route.replace(':id', '42')), route);

assert.equal(getActiveNavItem('/admin/settings/theme'), '/admin/settings/theme');
assert.equal(getActiveNavItem('/admin/settings/'), '/admin/settings');
assert.equal(getActiveNavItem('/admin/courses'), '/admin/pages');
assert.equal(getActiveNavItem('/admin/resources', '?type=skill'), '/admin/resources');
assert.equal(getActiveNavItem('/admin/registry/42'), '/admin/registry');
assert.equal(getActiveNavItem('/admin/registry/42', FROM_CASE_STUDIES), '/admin/case-studies');
assert.equal(getActiveNavItem('/admin/unknown'), null);

// Old project links land on the case studies list.
for (const path of ['projects', 'projects/:id']) {
  assert.ok(app.includes(`<Route path="${path}" element={<Navigate to="/admin/case-studies" replace />} />`), path);
}

console.log('Admin menu checks passed.');

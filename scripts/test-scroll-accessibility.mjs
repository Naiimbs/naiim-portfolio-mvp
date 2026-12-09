import assert from 'node:assert/strict';
import fs from 'node:fs';

const hook = fs.readFileSync(new URL('../src/motion/useScrollExperience.js', import.meta.url), 'utf8');
const motionCss = fs.readFileSync(new URL('../src/motion/scroll-experience.css', import.meta.url), 'utf8');
const pageRenderer = fs.readFileSync(new URL('../src/components/cms/PageRenderer.jsx', import.meta.url), 'utf8');
const mainLayout = fs.readFileSync(new URL('../src/layouts/MainLayout.jsx', import.meta.url), 'utf8');
const winniCaseStudy = fs.readFileSync(new URL('../src/pages/custom-case-studies/WinniCaseStudy.jsx', import.meta.url), 'utf8');
const assestiniCaseStudy = fs.readFileSync(new URL('../src/pages/custom-case-studies/AssestiniCaseStudy.jsx', import.meta.url), 'utf8');
const servicesCss = fs.readFileSync(new URL('../src/styles/services-page.css', import.meta.url), 'utf8');
const registry = fs.readFileSync(new URL('../src/components/cms/sectionRegistry.jsx', import.meta.url), 'utf8');

assert.match(hook, /prefers-reduced-motion/);
assert.doesNotMatch(hook, /scrollIntoView/mi);
assert.match(hook, /trackWhenReducedMotion/);
assert.match(motionCss, /@media \(prefers-reduced-motion: reduce\)/);
assert.match(pageRenderer, /useScrollStoryStages/);
assert.match(pageRenderer, /data-scroll-story-stage/);
assert.match(mainLayout, /<main id="top">/);
assert.doesNotMatch(pageRenderer, /<main\b/);
assert.doesNotMatch(winniCaseStudy, /<main\b/);
assert.doesNotMatch(assestiniCaseStudy, /<main\b/);
assert.match(servicesCss, /services-page-content\.scroll-story-enabled/);
assert.match(servicesCss, /@media \(prefers-reduced-motion: reduce\)/);
assert.match(registry, /role="tablist"/);
assert.match(registry, /role="tab"/);
assert.match(registry, /aria-selected/);
assert.match(registry, /ArrowRight|ArrowDown/);
assert.match(registry, /scrollIntoView/);

console.log('Scroll/accessibility checks passed: reduced motion, services stages, tabs, keyboard navigation, and focusable controls.');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  getWorkflowArrowIndex,
  getWorkflowId,
  normalizeWorkflowSteps,
  resolveFourIWorkflowSteps,
} from '../src/components/cms/workflowUtils.js';

const registry = fs.readFileSync(new URL('../src/components/cms/sectionRegistry.jsx', import.meta.url), 'utf8');
const schemas = fs.readFileSync(new URL('../src/components/cms/sectionSchemas.js', import.meta.url), 'utf8');
const pageRenderer = fs.readFileSync(new URL('../src/components/cms/PageRenderer.jsx', import.meta.url), 'utf8');
const servicesCss = fs.readFileSync(new URL('../src/styles/services-page.css', import.meta.url), 'utf8');
const workflowCss = fs.readFileSync(new URL('../src/styles/style.css', import.meta.url), 'utf8');

for (const title of ['I Think', 'I Design', 'I Experiment', 'I Build']) {
  assert.match(schemas, new RegExp(`title: '${title.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}'`));
}

const modern = resolveFourIWorkflowSteps([
  { title: 'I Think', description: 'Discover' },
  { title: 'I Design', description: 'Shape' },
  { title: 'I Experiment', description: 'Test' },
  { title: 'I Build', description: 'Deliver' },
], 'home 4I method', 'en');
assert.equal(modern.isFourIMethod, true);
assert.deepEqual(modern.steps.map((step) => step.title), ['I Think', 'I Design', 'I Experiment', 'I Build']);
assert.deepEqual(modern.steps.map((step) => step.description), ['Discover', 'Shape', 'Test', 'Deliver']);

const legacy = resolveFourIWorkflowSteps([
  { title: 'Plan' },
  { title: 'Create' },
  { title: 'Publish' },
  { title: 'Manage' },
], 'Home · How I Build', 'fr');
assert.equal(legacy.isFourIMethod, true);
assert.deepEqual(legacy.steps.map((step) => step.title), ['Je pense', 'Je conçois', "J'expérimente", 'Je construis']);
assert.ok(legacy.steps.every((step) => step.description.length > 0));

const arabicFallback = resolveFourIWorkflowSteps([
  { title: 'I Think' },
  { title: 'I Design', description: '' },
  null,
  { title: 'I Build' },
], 'home 4I', 'ar');
assert.equal(arabicFallback.isFourIMethod, true);
assert.equal(arabicFallback.steps.length, 4);
assert.equal(arabicFallback.steps[0].description.startsWith('أؤطّر'), true);
assert.equal(arabicFallback.steps[1].description.startsWith('أحدّد'), true);

const malformedGeneric = resolveFourIWorkflowSteps([
  null,
  undefined,
  'not an object',
  42,
  {},
  { title: null, description: undefined },
], 'generic process', 'en');
assert.equal(malformedGeneric.isFourIMethod, false);
assert.equal(malformedGeneric.steps.length, 2);
assert.deepEqual(malformedGeneric.steps.map((step) => [step.title, step.description]), [['', ''], ['', '']]);
assert.doesNotThrow(() => malformedGeneric.steps.map((step) => `${step.title}: ${step.description}`));

const firstId = getWorkflowId({ id: 'section-a' }, '4I', ':r0:');
const secondId = getWorkflowId({ id: 'section-a' }, '4I', ':r1:');
assert.notEqual(firstId, secondId, 'two workflow instances must have unique IDs');
assert.match(firstId, /^workflow-section-a-r0$/);
assert.equal(`${firstId}-tab-1` !== `${secondId}-tab-1`, true);

assert.equal(getWorkflowArrowIndex(0, 'ArrowRight', 4, 'ltr'), 1);
assert.equal(getWorkflowArrowIndex(0, 'ArrowLeft', 4, 'ltr'), 3);
assert.equal(getWorkflowArrowIndex(0, 'ArrowLeft', 4, 'rtl'), 1);
assert.equal(getWorkflowArrowIndex(0, 'ArrowRight', 4, 'rtl'), 3);
assert.equal(getWorkflowArrowIndex(2, 'Home', 4, 'rtl'), 0);
assert.equal(getWorkflowArrowIndex(2, 'End', 4, 'ltr'), 3);
assert.equal(getWorkflowArrowIndex(0, 'PageDown', 4, 'ltr'), null);

assert.match(registry, /normalizeWorkflowSteps/);
assert.match(registry, /configuredSteps\.map\(\(step, idx\) =>/);
assert.match(registry, /getWorkflowArrowIndex/);
assert.match(registry, /getWorkflowId/);
assert.match(registry, /id=\{`\$\{workflowId\}-stage-\$\{idx \+ 1\}`\}/);
assert.match(registry, /aria-controls=\{`\$\{workflowId\}-stage-panel`\}/);
assert.match(registry, /aria-labelledby=\{`\$\{workflowId\}-tab-\$\{activeStage \+ 1\}`\}/);
assert.equal((registry.match(/4i-stage-\$\{stageNumber\}/g) || []).length, 1);
assert.doesNotMatch(registry, /workflow-step-visual-orbit/);
assert.match(registry, /data-workflow-stage=\{activeStage\}/);
assert.doesNotMatch(registry, /id="home-4i-tab-/);
assert.doesNotMatch(registry, /id="home-4i-stage-panel"/);
assert.match(workflowCss, /\.workflow-stage-illustration/);
assert.match(workflowCss, /@keyframes workflow-illustration-enter/);
assert.match(workflowCss, /prefers-reduced-motion: reduce/);
assert.match(workflowCss, /\.workflow-stage-illustration,\n  \.workflow-step-visual/);
assert.match(pageRenderer, /page\.slug === 'services'/);
assert.match(pageRenderer, /data-scroll-story-stage/);
assert.match(servicesCss, /services-capabilities-grid-a/);
assert.match(servicesCss, /prefers-reduced-motion/);

console.log('4I runtime checks passed: modern and legacy payloads, malformed generic data, EN/FR/AR fallbacks, unique IDs, RTL/LTR keyboard order, and Services CMS wiring.');

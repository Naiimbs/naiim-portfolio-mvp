import assert from 'node:assert/strict';
import fs from 'node:fs';

const card = fs.readFileSync(new URL('../src/components/work/ProjectCard.jsx', import.meta.url), 'utf8');
const section = fs.readFileSync(new URL('../src/components/work/SelectedWorkSection.jsx', import.meta.url), 'utf8');

assert.match(card, /const libraryImage = heroImage \|\| project\.presentation\?\.heroImage \|\| project\.image \|\| project\.screenshot/);
assert.match(card, /const libraryLogo = displayLogoMark\?\.image \|\| displayLogoMark\?\.src \|\| displayLogoMark\?\.url/);
assert.match(card, /project-image-logo/);
assert.match(card, /project-image-monogram/);
assert.match(card, /heroImageAlt \|\| displayTitle/);
assert.match(section, /<Link to="\/work"/);
assert.match(section, /work\.viewAll/);

console.log('Project card checks passed: media fallback chain, accessible alt fallback, and all-work CTA.');

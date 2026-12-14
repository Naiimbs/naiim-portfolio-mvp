// Turns CMS JSON (page section configs, registry metadata) into plain, crawlable HTML.
//
// The public site renders in the browser, so crawlers that do not run JavaScript
// (GPTBot, ClaudeBot, PerplexityBot, most link previews) only see what is in the
// static HTML. This module walks the CMS content and keeps the human-readable text:
// headings, paragraphs, lists and Markdown bodies. Layout, style, media and link
// fields are skipped. The React app replaces this markup when it mounts.

import { marked } from 'marked';

const HEADING_KEYS = new Set(['title', 'heading', 'headline', 'titleLines', 'question']);
const MARKDOWN_KEYS = new Set(['body', 'content', 'markdown']);
const TEXT_KEYS = new Set([
  'lead', 'leadStrong', 'description', 'subtitle', 'excerpt', 'summary', 'text', 'quote', 'answer',
  'caption', 'purpose', 'when_to_use', 'how_to_use', 'usage_notes', 'problem', 'solution', 'outcome',
  'result', 'role', 'bullets', 'items', 'points', 'highlights', 'note', 'detail', 'details',
]);
const SKIP_KEYS = new Set([
  'i18n', 'style', 'styles', 'customCss', 'custom_css', 'css', 'className', 'customClassName', 'seo',
  'social', 'assets', 'media', 'icon', 'iconText', 'iconClass', 'href', 'url', 'src', 'id', 'slug', 'tags',
  'relationships', 'author', 'prompt', 'variables', 'example_input', 'example_output', 'version', 'license',
  'citation', 'anchorId', 'alignment', 'logoMark', 'image', 'imageAlt', 'heroImage', 'heroImageAlt',
  'featuredImage', 'thumbnail', 'pageId', 'template', 'theme', 'layout', 'speakerScript', 'speakerNotes',
]);

const MAX_CHARS = 40000;

export function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isReadable(value) {
  if (typeof value !== 'string') return false;
  const text = value.trim();
  if (text.length < 3) return false;
  if (/^(https?:|mailto:|tel:|\/|#|data:)/i.test(text)) return false;
  if (/^[\w.-]+\.(png|jpe?g|webp|gif|svg|avif|pdf|zip|mp4|json)$/i.test(text)) return false;
  if (/^[0-9a-f-]{20,}$/i.test(text)) return false;
  return true;
}

/** Overlay a localized variant (obj.i18n[locale]) on the base object. */
function localize(obj, locale) {
  const overlay = obj?.i18n && typeof obj.i18n === 'object' ? obj.i18n[locale] : null;
  return overlay && typeof overlay === 'object' ? { ...obj, ...overlay } : obj;
}

function markdownToHtml(value) {
  // Escape raw HTML first so only Markdown structure becomes markup.
  const html = marked.parse(escapeHtml(value), { async: false, gfm: true });
  // Demote h1 so each prerendered page keeps a single h1.
  return html.replace(/<(\/?)h1>/g, '<$1h2>');
}

/**
 * Collect readable blocks from any CMS JSON value.
 * Returns an array of { kind: 'heading' | 'text' | 'html' | 'list', value }.
 */
export function collectBlocks(value, locale = 'en', key = '', out = []) {
  if (value == null || SKIP_KEYS.has(key)) return out;

  if (Array.isArray(value)) {
    if (value.every((item) => typeof item === 'string')) {
      const readable = value.filter(isReadable);
      if (!readable.length) return out;
      if (key === 'titleLines') out.push({ kind: 'heading', value: readable.join(' ') });
      else if (HEADING_KEYS.has(key) || TEXT_KEYS.has(key)) out.push({ kind: 'list', value: readable });
      return out;
    }
    for (const item of value) collectBlocks(item, locale, key, out);
    return out;
  }

  if (typeof value === 'object') {
    const obj = localize(value, locale);
    for (const [childKey, child] of Object.entries(obj)) collectBlocks(child, locale, childKey, out);
    return out;
  }

  if (!isReadable(value)) return out;
  if (HEADING_KEYS.has(key)) out.push({ kind: 'heading', value: value.trim() });
  else if (MARKDOWN_KEYS.has(key)) out.push({ kind: 'html', value: markdownToHtml(value) });
  else if (TEXT_KEYS.has(key)) out.push({ kind: 'text', value: value.trim() });
  return out;
}

/** Render collected blocks as simple semantic HTML, de-duplicated and size-capped. */
export function blocksToHtml(blocks) {
  const seen = new Set();
  const parts = [];
  let size = 0;
  for (const block of blocks) {
    const fingerprint = `${block.kind}:${Array.isArray(block.value) ? block.value.join('|') : block.value}`;
    if (seen.has(fingerprint)) continue;
    seen.add(fingerprint);
    let html;
    if (block.kind === 'heading') html = `<h2>${escapeHtml(block.value)}</h2>`;
    else if (block.kind === 'text') html = `<p>${escapeHtml(block.value)}</p>`;
    else if (block.kind === 'list') html = `<ul>${block.value.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
    else html = block.value;
    if (size + html.length > MAX_CHARS) break;
    size += html.length;
    parts.push(html);
  }
  return parts.join('\n');
}

/** Readable HTML for a published page snapshot (array of sections). */
export function pageSnapshotToHtml(snapshot, locale = 'en') {
  if (!Array.isArray(snapshot)) return '';
  const visible = snapshot.filter((section) => section && section.is_visible !== false);
  const blocks = [];
  for (const section of visible) collectBlocks(section.config, locale, '', blocks);
  return blocksToHtml(blocks);
}

/** Readable HTML for a content-registry entry (case study, blog post, resource). */
export function registryEntryToHtml(entry, locale = 'en') {
  const meta = entry?.metadata && typeof entry.metadata === 'object' ? entry.metadata : {};
  return blocksToHtml(collectBlocks(meta, locale));
}

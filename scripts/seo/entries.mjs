// Helpers for the prerendered pages of CMS entries (blog, resources, case studies).

import { escapeHtml } from './cms-text.mjs';

const TRANSLATIONS = ['fr', 'ar'];

export function entryRoute(entry) {
  return entry.public_route || `/${entry.content_type === 'blog' ? 'blog' : 'resources'}/${entry.slug}`;
}

/** Languages that have their own prerendered page: English, plus each translation present in the CMS. */
export function entryLocales(entry) {
  const i18n = entry?.metadata?.i18n;
  return ['en', ...TRANSLATIONS.filter((locale) => i18n && typeof i18n === 'object' && i18n[locale])];
}

function publishedAt(entry) {
  const meta = entry.metadata || {};
  return meta.publishedAt || meta.published_at || '';
}

function isoDateTime(value) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString() : undefined;
}

/** A plain list of links, newest first. Entries without the asked translation link to English. */
export function listLinksHtml(entries, locale = 'en') {
  const items = entries
    .filter((entry) => entry?.slug && entry?.title)
    .sort((a, b) => String(publishedAt(b)).localeCompare(String(publishedAt(a))))
    .map((entry) => {
      const meta = entry.metadata || {};
      const translated = locale !== 'en' && entryLocales(entry).includes(locale);
      const copy = translated ? meta.i18n[locale] : {};
      const href = `${translated ? `/${locale}` : ''}${entryRoute(entry)}`;
      const summary = copy.excerpt || copy.short_description || copy.description || meta.excerpt || meta.short_description || meta.description || '';
      const text = typeof summary === 'string' ? summary.trim() : '';
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(copy.title || entry.title)}</a>${text ? `<p>${escapeHtml(text)}</p>` : ''}</li>`;
    });
  return items.length ? `<ul>${items.join('')}</ul>` : '';
}

/** schema.org BlogPosting for articles, so search and AI engines can read author, date and language. */
export function articleJsonLd(entry, { title, description, image, canonical, locale, siteUrl }) {
  if (entry.content_type !== 'blog') return '';
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    image,
    url: canonical,
    mainEntityOfPage: canonical,
    inLanguage: locale,
    datePublished: isoDateTime(publishedAt(entry)),
    dateModified: isoDateTime(entry.updated_at),
    author: { '@type': 'Person', '@id': `${siteUrl}/#person`, name: 'Naïm Bsili', url: `${siteUrl}/about` },
    publisher: { '@id': `${siteUrl}/#person` },
  };
  // data-rh lets the article page replace this block with its own once the app runs.
  // "<" is escaped so CMS text can never close the script tag.
  return `    <script data-rh="true" type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>\n`;
}

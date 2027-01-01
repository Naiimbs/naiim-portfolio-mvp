import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { escapeHtml, pageSnapshotToHtml, registryEntryToHtml } from './seo/cms-text.mjs';
import { articleJsonLd, entryLocales, entryRoute, listLinksHtml } from './seo/entries.mjs';

const DIST_DIR = join(process.cwd(), 'dist');
const SITE_URL = (process.env.VITE_SITE_URL || 'https://naiimbsili.com').replace(/\/$/, '');
const DEFAULT_IMAGE = `${SITE_URL}/naim-portrait.jpg`;
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const STATIC_ROUTES = [
  { route: '/', page: 'home', title: 'Naïm Bsili — Product Engineer & AI Builder', description: 'Portfolio of Naïm Bsili covering product engineering, UX/UI, AI workflows and digital products.' },
  { route: '/about', page: 'about', title: 'About Naïm Bsili — Product Engineer & AI Builder', description: 'Discover Naïm Bsili’s journey, approach and hands-on work across product engineering, UX/UI and AI workflows.' },
  { route: '/work', page: 'work', title: 'Selected Work — Naïm Bsili', description: 'Case studies and digital products designed and built by Naïm Bsili.' },
  { route: '/resources', title: 'Resources, Skills & Systems — Naïm Bsili', description: 'Reusable resources, skills, templates and systems for designing and building better products.' },
  { route: '/blog', title: 'Blog — Design, AI & Digital Craft — Naïm Bsili', description: 'Articles and analyses about product design, AI, workflows and digital craft.' },
  { route: '/p/services', page: 'services', title: 'Services — Naïm Bsili, Product Engineer & AI Builder', description: 'Product discovery, embedded product engineering (FDE), AI-assisted development, low-code delivery and team enablement, shaped around your business context.' },
  { route: '/contact', title: 'Contact — Naïm Bsili, Product Engineer & AI Builder', description: 'Tell me about your product, process or team. Share a short brief and I will reply with a useful next step.' },
  { route: '/p/my-journey', page: 'my-journey', title: 'My Journey — Naïm Bsili', description: 'Naïm Bsili’s journey from mechanical engineering to digital product design and AI.' },
  { route: '/work/winni', title: 'WINNI — Product Case Study — Naïm Bsili', description: 'A product case study about WINNI, a QR and NFC recovery experience for lost items.' },
  { route: '/work/assestini', title: 'Assestini — Operational Intelligence Case Study', description: 'An operational intelligence platform case study focused on connected workflows and actionable data.' },
  { route: '/work/cha9a9a', title: 'Cha9a9a — Front-End Integration Case Study', description: 'A case study about translating a Figma direction into a responsive community platform interface.' },
  { route: '/work/saudi-government', title: 'Saudi Government Services — Case Study', description: 'A digital government services case study focused on clearer journeys and usable service interfaces.' },
  { route: '/work/saudi-banking', title: 'Saudi Banking — Product Case Study', description: 'A Saudi banking case study exploring trust, clarity, and usable digital service experiences.' },
  { route: '/work/saudi-regulatory', title: 'Saudi Regulatory Healthcare — Case Study', description: 'A regulatory healthcare case study focused on evidence, workflows, and decision support.' },
  { route: '/work/my-team-hq', title: 'My Team HQ: running 8 AI agents from a phone — Case Study', description: 'The mobile web app I designed and built to run my team of 8 AI agents from my phone, with one rule: nothing leaves without my approval.' },
  { route: '/work/dga', title: 'DGA UI: a Saudi government design system — Case Study', description: 'Saudi government teams had a design system in Figma. While working with ENVNT, I contributed to turning it into OutSystems and Angular components.' },
  { route: '/work/mhaf-accessibility/', title: 'MHAF Accessibility — Case Study — Naïm Bsili', description: 'A case study about MHAF Accessibility, an independent product connecting proprietary configuration with a visitor tool.' },
];

// Localized head copy for routes that have their own /fr and /ar URLs.
const STATIC_I18N = {
  '/': {
    fr: { title: 'Naïm Bsili — Ingénieur produit & Builder IA', description: 'Du besoin métier au produit qui fonctionne : réflexion produit, UX/UI, développement assisté par l’IA et low-code. Tunisie et Europe.' },
    ar: { title: 'Naïm Bsili — مهندس منتجات وبنّاء حلول بالذكاء الاصطناعي', description: 'من حاجة العمل إلى منتج يعمل: التفكير في المنتج، تصميم UX/UI، التطوير بمساعدة الذكاء الاصطناعي ومنصات low-code.' },
  },
  '/about': {
    fr: { title: 'À propos de Naïm Bsili — Ingénieur produit & Builder IA', description: 'Parcours, approche et réalisations de Naïm Bsili en ingénierie produit, UX/UI et workflows IA.' },
    ar: { title: 'عن Naïm Bsili — مهندس منتجات وبنّاء حلول بالذكاء الاصطناعي', description: 'المسار المهني وطريقة العمل والإنجازات في هندسة المنتجات وتصميم UX/UI ومسارات العمل بالذكاء الاصطناعي.' },
  },
  '/work': {
    fr: { title: 'Réalisations — Naïm Bsili', description: 'Études de cas et produits numériques conçus et réalisés par Naïm Bsili.' },
    ar: { title: 'أعمال مختارة — Naïm Bsili', description: 'دراسات حالة ومنتجات رقمية صمّمها ونفّذها Naïm Bsili.' },
  },
  '/p/services': {
    fr: { title: 'Services — Naïm Bsili, Ingénieur produit & Builder IA', description: 'Cadrage produit, ingénieur produit embarqué (FDE), développement assisté par l’IA, low-code et montée en compétences des équipes.' },
    ar: { title: 'الخدمات — Naïm Bsili، مهندس منتجات وبنّاء حلول بالذكاء الاصطناعي', description: 'استكشاف المنتج، مهندس منتجات مندمج مع الفريق (FDE)، تطوير بمساعدة الذكاء الاصطناعي، low-code وتمكين الفرق.' },
  },
  '/contact': {
    fr: { title: 'Contact — Naïm Bsili', description: 'Parlez-moi de votre produit, de votre processus ou de votre équipe. Envoyez un court brief et je reviens vers vous avec une prochaine étape utile.' },
    ar: { title: 'تواصل — Naïm Bsili', description: 'حدّثني عن منتجك أو مسار عملك أو فريقك. أرسل ملخصاً قصيراً وسأعود إليك بخطوة تالية مفيدة.' },
  },
  '/resources': {
    fr: { title: 'Ressources, skills et systèmes — Naïm Bsili', description: 'Ressources, skills, modèles et systèmes réutilisables pour concevoir et construire de meilleurs produits.' },
    ar: { title: 'موارد ومهارات وأنظمة — Naïm Bsili', description: 'موارد ومهارات وقوالب وأنظمة قابلة لإعادة الاستخدام لتصميم منتجات أفضل وبنائها.' },
  },
  '/blog': {
    fr: { title: 'Blog — Design, IA et produit — Naïm Bsili', description: 'Articles sur le design produit, l’IA, les workflows et la fabrication numérique.' },
    ar: { title: 'المدونة — التصميم والذكاء الاصطناعي والمنتجات — Naïm Bsili', description: 'مقالات حول تصميم المنتجات والذكاء الاصطناعي ومسارات العمل والصناعة الرقمية.' },
  },
  '/work/my-team-hq': {
    fr: { title: 'My Team HQ : piloter 8 agents IA depuis son téléphone — Étude de cas', description: 'L’application web mobile que j’ai conçue et développée pour piloter mes 8 agents IA depuis mon téléphone, avec une règle : rien ne part sans ma validation.' },
    ar: { title: 'My Team HQ: إدارة 8 وكلاء ذكاء اصطناعي من الهاتف — دراسة حالة', description: 'تطبيق ويب للهاتف صمّمته وطوّرته لأدير فريقي من 8 وكلاء ذكاء اصطناعي، بقاعدة واحدة: لا يخرج شيء دون موافقتي.' },
  },
  '/work/dga': {
    fr: { title: 'DGA UI : un design system gouvernemental saoudien — Étude de cas', description: 'Les équipes publiques saoudiennes avaient un design system dans Figma. Avec ENVNT, j’ai contribué à le transformer en composants OutSystems et Angular.' },
    ar: { title: 'DGA UI: نظام تصميم حكومي سعودي — دراسة حالة', description: 'كان لدى الفرق الحكومية السعودية نظام تصميم في Figma. خلال عملي مع ENVNT، ساهمت في تحويله إلى مكوّنات OutSystems ثم Angular.' },
  },
  '/work/saudi-government': {
    fr: { title: 'Services numériques publics en Arabie saoudite — Étude de cas', description: 'Conception UX/UI et écrans OutSystems pour des services numériques publics saoudiens, avec ENVNT / Wevioo. Les noms des clients restent confidentiels.' },
    ar: { title: 'خدمات رقمية حكومية في السعودية — دراسة حالة', description: 'تصميم UX/UI وشاشات OutSystems لخدمات رقمية حكومية في السعودية، مع ENVNT / Wevioo. أسماء العملاء تبقى سرّية.' },
  },
  '/work/saudi-regulatory': {
    fr: { title: 'Services numériques réglementés, santé, Arabie saoudite — Étude de cas', description: 'Conception UX/UI et interfaces OutSystems pour des services numériques réglementés en Arabie saoudite, avec ENVNT / Wevioo. Client non nommé.' },
    ar: { title: 'خدمات رقمية خاضعة للتنظيم في قطاع الصحة بالسعودية — دراسة حالة', description: 'تصميم UX/UI وواجهات OutSystems لخدمات رقمية خاضعة للتنظيم في السعودية، مع ENVNT / Wevioo، دون ذكر اسم العميل.' },
  },
  '/work/saudi-banking': {
    fr: { title: 'Banque en Arabie saoudite : UX/UI et Mendix — Étude de cas', description: 'Des exigences et cas d’usage aux parcours et designs Figma, puis aux écrans Mendix, au sein de l’équipe WEVIOO / ENVNT.' },
    ar: { title: 'القطاع البنكي في السعودية: UX/UI وMendix — دراسة حالة', description: 'من المتطلبات وحالات الاستخدام إلى المسارات وتصاميم Figma، ثم شاشات Mendix، ضمن فريق WEVIOO / ENVNT.' },
  },
  '/work/winni': {
    fr: { title: 'WINNI : retrouver un objet perdu avec un QR — Étude de cas' },
    ar: { title: 'WINNI: استرجاع الأغراض الضائعة عبر QR — دراسة حالة' },
  },
  '/work/assestini': {
    fr: { title: 'Assestini : estimer, planifier et suivre les marges — Étude de cas' },
    ar: { title: 'Assestini: التقدير والتخطيط ومتابعة الهوامش — دراسة حالة' },
  },
  '/work/mhaf-accessibility/': {
    fr: { title: 'MHAF Accessibility : widget, scanner et connecteur — Étude de cas', description: 'Un widget d’accessibilité pour les visiteurs, un scanner qui explique comment corriger ce qu’il trouve, et un connecteur pour interroger Claude sur ses sites.' },
    ar: { title: 'MHAF Accessibility: أداة وفاحص وموصّل — دراسة حالة', description: 'أداة إتاحة يتحكّم فيها الزائر، وفاحص آلي يشرح كيف تُصلح ما يجده، وموصّل لسؤال Claude عن مواقعك.' },
  },
};

const LOCALIZABLE_ROUTE = /^\/(?:$|blog|resources|about|work|contact|p\/services)(?:\/|$)/;

function localizeRoute(route, locale) {
  if (locale === 'en') return route;
  return route === '/' ? `/${locale}/` : `/${locale}${route}`;
}

function absoluteUrl(value) {
  if (!value) return DEFAULT_IMAGE;
  try {
    return new URL(value, `${SITE_URL}/`).toString();
  } catch {
    return DEFAULT_IMAGE;
  }
}

function textFromMarkdown(value = '') {
  return String(value)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_>#-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function trimDescription(value, fallback) {
  const text = textFromMarkdown(value || fallback);
  return text.length > 160 ? `${text.slice(0, 157).trim()}...` : text;
}

function upsertMeta(html, selector, tag) {
  const pattern = new RegExp(`<meta\\b(?=[^>]*${selector})[^>]*\\/?>`, 'gi');
  const withoutExisting = html.replace(pattern, '');
  return withoutExisting.replace('</head>', `    ${tag}\n  </head>`);
}

function removeLinks(html, predicate) {
  return html.replace(/<link[^>]*>/gi, (tag) => (predicate(tag) ? '' : tag));
}

function localeCode(locale) {
  return locale === 'fr' ? 'fr_FR' : locale === 'ar' ? 'ar_AR' : 'en_US';
}

function routeForLocale(route, locale) {
  const cleanRoute = route.replace(/^\/(?:fr|ar)(?=\/)/, '') || '/';
  return locale === 'en' ? cleanRoute : `/${locale}${cleanRoute}`;
}

function resolveImage(meta = {}) {
  const imageAssets = Array.isArray(meta.assets)
    ? meta.assets.filter((asset) => asset?.featured === true || /^image\//i.test(asset?.mime_type || '') || /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(asset?.file_url || asset?.url || ''))
    : [];
  const officialAsset = imageAssets.find((asset) => asset?.featured === true) || imageAssets.find((asset) => /editorial|preview|cover|hero|thumbnail/i.test(asset?.name || ''));
  const candidates = [
    meta.social?.ogImage,
    meta.ogImage,
    meta.featured_image,
    meta.featuredImage,
    meta.heroImage,
    officialAsset?.file_url || officialAsset?.url || officialAsset?.preview_url || officialAsset?.image_url,
    imageAssets.find((asset) => asset?.asset_type === 'screenshot')?.file_url,
    ...imageAssets.map((asset) => asset?.file_url || asset?.url),
  ];
  const image = candidates.find((candidate) => typeof candidate === 'string' && /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(candidate));
  return absoluteUrl(image);
}

async function fetchPublicEntries() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn('[seo] Supabase build variables are missing; no route pages generated.');
    return [];
  }
  const query = new URL('/rest/v1/content_registry', `${SUPABASE_URL.replace(/\/$/, '')}/`);
  query.searchParams.set('select', 'title,slug,content_type,public_route,metadata,updated_at');
  query.searchParams.set('status', 'eq.published');
  query.searchParams.set('visibility', 'eq.public');
  query.searchParams.set('content_type', 'in.(resource,blog,case-study)');
  query.searchParams.set('limit', '500');
  const response = await fetch(query, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  });
  if (!response.ok) throw new Error(`Supabase returned HTTP ${response.status}`);
  return response.json();
}

async function fetchPublishedPages() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return [];
  const query = new URL('/rest/v1/pages', `${SUPABASE_URL.replace(/\/$/, '')}/`);
  query.searchParams.set('select', 'slug,updated_at,published_at,published_snapshot');
  query.searchParams.set('status', 'eq.published');
  const response = await fetch(query, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  });
  if (!response.ok) throw new Error(`Supabase pages returned HTTP ${response.status}`);
  return response.json();
}

function prerenderBody(title, description, contentHtml = '') {
  // Readable fallback for crawlers and no-JS clients; React replaces it on mount.
  return `<div id="root"><main class="seo-prerender" style="max-width:860px;margin:0 auto;padding:2rem 1.25rem;font-family:system-ui,sans-serif;line-height:1.6"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>${contentHtml ? `\n${contentHtml}` : ''}</main></div>`;
}

function buildRouteHtml(template, entry, locale = 'en') {
  const meta = entry.metadata && typeof entry.metadata === 'object' ? entry.metadata : {};
  const seo = meta.seo && typeof meta.seo === 'object' ? meta.seo : {};
  const route = entryRoute(entry);
  const localized = locale !== 'en' && meta.i18n?.[locale] && typeof meta.i18n[locale] === 'object' ? meta.i18n[locale] : {};
  const localizedRoute = locale === 'en' ? route : `/${locale}${route.startsWith('/') ? route : `/${route}`}`;
  const canonical = `${SITE_URL}${localizedRoute}`;
  const title = localized.seo_title || localized.seoTitle || localized.title || seo.title || meta.social?.ogTitle || entry.title || 'Naïm Bsili';
  const description = trimDescription(
    localized.seo_description || localized.seoDescription || localized.excerpt || localized.short_description || localized.description || seo.description || meta.social?.ogDescription || meta.excerpt || meta.short_description || meta.description,
    'Naïm Bsili — Product Designer and AI Product Builder.'
  );
  const ogTitle = localized.og_title || localized.ogTitle || localized.title || meta.social?.ogTitle || title;
  const ogDescription = trimDescription(
    localized.og_description || localized.ogDescription || localized.excerpt || meta.social?.ogDescription || description,
    description,
  );
  const image = resolveImage(meta);
  const type = entry.content_type === 'blog' ? 'article' : 'website';
  // Only point search engines at translations that really exist.
  const alternateLocales = entryLocales(entry);
  let html = template
    .replace(/<html lang="[^"]*" dir="[^"]*">/, `<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)} · Naïm Bsili</title>`)
    .replace('<div id="root"></div>', prerenderBody(localized.title || entry.title || title, description, registryEntryToHtml(entry, locale)));

  html = upsertMeta(html, 'name="description"', `<meta data-rh="true" name="description" content="${escapeHtml(description)}" />`);
  html = upsertMeta(html, 'property="og:type"', `<meta data-rh="true" property="og:type" content="${type}" />`);
  html = upsertMeta(html, 'property="og:title"', `<meta data-rh="true" property="og:title" content="${escapeHtml(ogTitle)}" />`);
  html = upsertMeta(html, 'property="og:description"', `<meta data-rh="true" property="og:description" content="${escapeHtml(ogDescription)}" />`);
  html = upsertMeta(html, 'property="og:image"', `<meta data-rh="true" property="og:image" content="${escapeHtml(image)}" />`);
  html = upsertMeta(html, 'property="og:url"', `<meta data-rh="true" property="og:url" content="${escapeHtml(canonical)}" />`);
  html = upsertMeta(html, 'property="og:locale"', `<meta data-rh="true" property="og:locale" content="${localeCode(locale)}" />`);
  html = upsertMeta(html, 'name="twitter:title"', `<meta data-rh="true" name="twitter:title" content="${escapeHtml(ogTitle)}" />`);
  html = upsertMeta(html, 'name="twitter:description"', `<meta data-rh="true" name="twitter:description" content="${escapeHtml(ogDescription)}" />`);
  html = upsertMeta(html, 'name="twitter:image"', `<meta data-rh="true" name="twitter:image" content="${escapeHtml(image)}" />`);
  html = removeLinks(html, (tag) => /rel=["']canonical["']/i.test(tag) || /rel=["']alternate["']/i.test(tag));
  const alternateLinks = alternateLocales.map((alternateLocale) => (
    `    <link data-rh="true" rel="alternate" hreflang="${alternateLocale}" href="${escapeHtml(`${SITE_URL}${routeForLocale(route, alternateLocale)}`)}" />`
  )).join('\n');
  const alternateOgLocales = alternateLocales
    .filter((alternateLocale) => alternateLocale !== locale)
    .map((alternateLocale) => `    <meta data-rh="true" property="og:locale:alternate" content="${localeCode(alternateLocale)}" />`)
    .join('\n');
  const xDefault = `    <link data-rh="true" rel="alternate" hreflang="x-default" href="${escapeHtml(`${SITE_URL}${routeForLocale(route, 'en')}`)}" />`;
  html = html.replace('</head>', `${alternateOgLocales}\n    <link data-rh="true" rel="canonical" href="${escapeHtml(canonical)}" />\n${alternateLinks}\n${xDefault}\n${articleJsonLd(entry, { title: localized.title || entry.title || title, description, image, canonical, locale, siteUrl: SITE_URL })}  </head>`);
  return html;
}

function buildStaticRouteHtml(template, routeEntry, contentHtml = '', locale = 'en', copy = routeEntry) {
  const localizedRoute = localizeRoute(routeEntry.route, locale);
  const canonical = `${SITE_URL}${localizedRoute}`;
  let html = template
    .replace(/<html lang="[^"]*" dir="[^"]*">/, `<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(copy.title)}</title>`)
    .replace('<div id="root"></div>', prerenderBody(copy.title, copy.description, contentHtml));
  html = upsertMeta(html, 'name="description"', `<meta data-rh="true" name="description" content="${escapeHtml(copy.description)}" />`);
  html = upsertMeta(html, 'property="og:title"', `<meta data-rh="true" property="og:title" content="${escapeHtml(copy.title)}" />`);
  html = upsertMeta(html, 'property="og:description"', `<meta data-rh="true" property="og:description" content="${escapeHtml(copy.description)}" />`);
  html = upsertMeta(html, 'property="og:url"', `<meta data-rh="true" property="og:url" content="${escapeHtml(canonical)}" />`);
  html = upsertMeta(html, 'property="og:locale"', `<meta data-rh="true" property="og:locale" content="${localeCode(locale)}" />`);
  html = upsertMeta(html, 'name="twitter:title"', `<meta data-rh="true" name="twitter:title" content="${escapeHtml(copy.title)}" />`);
  html = upsertMeta(html, 'name="twitter:description"', `<meta data-rh="true" name="twitter:description" content="${escapeHtml(copy.description)}" />`);
  html = removeLinks(html, (tag) => /rel=["']canonical["']/i.test(tag) || /rel=["']alternate["']/i.test(tag));
  const links = [`    <link data-rh="true" rel="canonical" href="${escapeHtml(canonical)}" />`];
  if (routeEntry.locales?.length > 1) {
    for (const alternateLocale of routeEntry.locales) {
      links.push(`    <link data-rh="true" rel="alternate" hreflang="${alternateLocale}" href="${escapeHtml(`${SITE_URL}${localizeRoute(routeEntry.route, alternateLocale)}`)}" />`);
    }
    links.push(`    <link data-rh="true" rel="alternate" hreflang="x-default" href="${escapeHtml(`${SITE_URL}${routeEntry.route}`)}" />`);
  }
  return html.replace('</head>', `${links.join('\n')}\n  </head>`);
}

function normalizeRoute(route = '/') {
  const clean = String(route).replace(/\/+$/, '');
  return clean || '/';
}

function xmlEscape(value = '') {
  return escapeHtml(value).replaceAll('&#39;', '&apos;');
}

function isoDate(value) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : null;
}

function buildSitemap(urls) {
  const seen = new Set();
  const rows = [];
  for (const { route, lastmod, priority } of urls) {
    const loc = `${SITE_URL}${route}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    rows.push([
      '  <url>',
      `    <loc>${xmlEscape(loc)}</loc>`,
      lastmod ? `    <lastmod>${lastmod}</lastmod>` : null,
      priority ? `    <priority>${priority}</priority>` : null,
      '  </url>',
    ].filter(Boolean).join('\n'));
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`;
}

// Links from the catalog pages to every article, resource or case study, for readers without JavaScript.
function listHtmlFor(route, locale, entries, registryI18nByRoute) {
  if (route === '/blog') return listLinksHtml(entries.filter((entry) => entry.content_type === 'blog'), locale);
  if (route === '/resources') return listLinksHtml(entries.filter((entry) => entry.content_type === 'resource'), locale);
  if (route !== '/work') return '';
  const cases = STATIC_ROUTES.filter((item) => item.route.startsWith('/work/')).map((item) => {
    const i18n = registryI18nByRoute.get(normalizeRoute(item.route)) || {};
    return { public_route: item.route, slug: item.route, title: item.title, metadata: { i18n, excerpt: item.description } };
  });
  return listLinksHtml(cases, locale);
}

async function loadCms() {
  // SEO_CMS_FIXTURE lets the generator run offline against a JSON export ({ registry, pages }).
  if (process.env.SEO_CMS_FIXTURE) {
    const fixture = JSON.parse(await readFile(process.env.SEO_CMS_FIXTURE, 'utf8'));
    return { entries: fixture.registry || [], pages: fixture.pages || [] };
  }
  const [entries, pages] = await Promise.all([
    fetchPublicEntries().catch((error) => { console.warn(`[seo] Registry fetch failed: ${error.message}`); return []; }),
    fetchPublishedPages().catch((error) => { console.warn(`[seo] Pages fetch failed: ${error.message}`); return []; }),
  ]);
  return { entries, pages };
}

try {
  const template = await readFile(join(DIST_DIR, 'index.html'), 'utf8');
  const { entries, pages } = await loadCms();
  const pagesBySlug = new Map(pages.map((page) => [page.slug, page]));
  const entriesByRoute = new Map(entries.filter((entry) => entry?.public_route).map((entry) => [normalizeRoute(entry.public_route), entry]));
  const sitemapUrls = [];
  const registryI18nByRoute = new Map([...entriesByRoute].map(([route, entry]) => [route, entry.metadata?.i18n || {}]));

  for (const baseEntry of STATIC_ROUTES) {
    const page = baseEntry.page ? pagesBySlug.get(baseEntry.page) : null;
    const registryEntry = entriesByRoute.get(normalizeRoute(baseEntry.route));
    const registryI18n = registryEntry?.metadata?.i18n && typeof registryEntry.metadata.i18n === 'object' ? registryEntry.metadata.i18n : {};
    // A route gets /fr and /ar copies when it is localizable and has translated copy or content.
    const locales = ['en', ...['fr', 'ar'].filter((locale) => LOCALIZABLE_ROUTE.test(baseEntry.route)
      && (registryI18n[locale] || (STATIC_I18N[baseEntry.route]?.[locale] && !baseEntry.route.startsWith('/work/'))))];
    const routeEntry = { ...baseEntry, locales };
    for (const locale of locales) {
      const localizedRoute = localizeRoute(routeEntry.route, locale);
      const outputPath = localizedRoute === '/' ? join(DIST_DIR, 'index.html') : join(DIST_DIR, localizedRoute, 'index.html');
      if (localizedRoute !== '/') await mkdir(dirname(outputPath), { recursive: true });
      const contentHtml = page
        ? pageSnapshotToHtml(page.published_snapshot, locale)
        : registryEntry ? registryEntryToHtml(registryEntry, locale) : '';
      const listHtml = listHtmlFor(baseEntry.route, locale, entries, registryI18nByRoute);
      const translated = STATIC_I18N[routeEntry.route]?.[locale];
      const registryCopy = registryI18n[locale] || {};
      const copy = locale === 'en' ? routeEntry : {
        title: translated?.title || registryCopy.title || routeEntry.title,
        description: translated?.description || trimDescription(registryCopy.description, routeEntry.description),
      };
      await writeFile(outputPath, buildStaticRouteHtml(template, routeEntry, [contentHtml, listHtml].filter(Boolean).join('\n'), locale, copy));
      sitemapUrls.push({
        route: localizedRoute,
        lastmod: isoDate(page?.published_at || page?.updated_at || registryEntry?.updated_at),
        priority: routeEntry.route === '/' ? '1.0' : routeEntry.route === '/p/services' ? '0.9' : '0.7',
      });
    }
  }

  let cmsRoutes = 0;
  for (const entry of entries) {
    if (!entry?.slug || !entry?.content_type) continue;
    const route = entryRoute(entry);
    if (!/^\/(blog|resources)\/[^/?#]+$/.test(route)) continue;
    const locales = entryLocales(entry);
    for (const locale of locales) {
      const localizedRoute = locale === 'en' ? route : `/${locale}${route}`;
      const outputPath = join(DIST_DIR, localizedRoute, 'index.html');
      await mkdir(dirname(outputPath), { recursive: true });
      await writeFile(outputPath, buildRouteHtml(template, entry, locale));
      sitemapUrls.push({ route: localizedRoute, lastmod: isoDate(entry.updated_at), priority: '0.6' });
      cmsRoutes += 1;
    }
  }

  if (entries.length || pages.length) {
    await writeFile(join(DIST_DIR, 'sitemap.xml'), buildSitemap(sitemapUrls));
    console.log(`[seo] Sitemap written with ${sitemapUrls.length} URL(s).`);
  } else {
    console.warn('[seo] No CMS data; keeping the static public/sitemap.xml.');
  }
  console.log(`[seo] Generated ${STATIC_ROUTES.length} static page(s) and ${cmsRoutes} CMS route page(s).`);
} catch (error) {
  console.warn(`[seo] Route page generation skipped: ${error.message}`);
}

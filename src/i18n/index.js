import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from './locales/en/common.json';
import arCommon from './locales/ar/common.json';
import frCommon from './locales/fr/common.json';
import enTraining from './locales/en/training.json';
import arTraining from './locales/ar/training.json';
import frTraining from './locales/fr/training.json';

const resources = {
  en: { common: enCommon, training: enTraining },
  ar: { common: arCommon, training: arTraining },
  fr: { common: frCommon, training: frTraining },
};

const DIRECTIONS = {
  en: 'ltr',
  ar: 'rtl',
  fr: 'ltr',
};

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'fr', label: 'FR', name: 'Français' },
  { code: 'ar', label: 'ع', name: 'العربية' },
];

const STORAGE_KEY = 'app_lang';
const URL_LANGUAGES = ['ar', 'fr'];

export const getLocaleFromPathname = (pathname = '') => {
  const match = String(pathname).match(/^\/(ar|fr)(?=\/|$)/);
  return match ? match[1] : null;
};

/** Public routes that have their own /fr and /ar URLs (shareable and indexable per language). */
const LOCALIZED_PATH_PATTERN = /^\/(?:$|blog|resources|trainings|about|work|contact|one-forum|p\/services)(?:\/|$)/;

export const stripLocaleFromPathname = (pathname = '/') => String(pathname || '/').replace(/^\/(ar|fr)(?=\/|$)/, '') || '/';

export const isLocalizablePath = (pathname = '/') => LOCALIZED_PATH_PATTERN.test(stripLocaleFromPathname(pathname));

/** Keep shareable public URLs explicit about their content language. */
export const getLocalizedPublicPath = (pathname = '/', lang = 'en') => {
  const basePath = stripLocaleFromPathname(pathname);
  if (!isLocalizablePath(basePath) || !URL_LANGUAGES.includes(lang)) return basePath;
  return basePath === '/' ? `/${lang}/` : `/${lang}${basePath}`;
};

/** Read the visitor's saved language preference (falls back to 'en'). */
export const getSavedLanguage = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && resources[saved]) return saved;
  } catch (_) {
    /* localStorage unavailable (private mode, SSR) — ignore */
  }
  return 'en';
};

export const getDirection = (lang) => DIRECTIONS[lang] || 'ltr';

const BOOTSTRAP_LTR = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css';
const BOOTSTRAP_RTL = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.rtl.min.css';

/** Swap the Bootstrap stylesheet between LTR and RTL builds. */
const applyBootstrapDirection = (dir) => {
  if (typeof document === 'undefined') return;
  const link = document.getElementById('bootstrap-stylesheet');
  if (!link) return;
  const target = dir === 'rtl' ? BOOTSTRAP_RTL : BOOTSTRAP_LTR;
  if (link.getAttribute('href') !== target) link.setAttribute('href', target);
};

export const setAppLanguage = (lang) => {
  const targetLang = resources[lang] ? lang : 'en';
  const dir = getDirection(targetLang);

  document.documentElement.lang = targetLang;
  document.documentElement.dir = dir;
  // Expose on <body> too so CSS can target RTL without relying on <html>.
  document.body?.setAttribute('dir', dir);
  applyBootstrapDirection(dir);

  try {
    localStorage.setItem(STORAGE_KEY, targetLang);
  } catch (_) {
    /* ignore persistence failures */
  }

  i18n.changeLanguage(targetLang);
};

const initialLang = typeof window !== 'undefined' ? getSavedLanguage() : 'en';

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLang,
    fallbackLng: 'en',
    defaultNS: 'common',
    interpolation: {
      escapeValue: false,
    },
  });

// Apply initial HTML attributes (lang + direction) from the saved preference.
if (typeof document !== 'undefined') {
  const initialDir = getDirection(initialLang);
  document.documentElement.lang = initialLang;
  document.documentElement.dir = initialDir;
  document.body?.setAttribute('dir', initialDir);
  applyBootstrapDirection(initialDir);
}

export default i18n;

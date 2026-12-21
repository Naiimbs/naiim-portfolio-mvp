import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import '../../styles/collaboration-popup.css';

/*
 * One-time popup offering the "Profile & collaboration" presentation.
 * - Never on first paint: it waits until the visitor has scrolled a good part
 *   of a page, or has spent some time on the site.
 * - Shown once per visitor (localStorage), easy to close (X, Esc, backdrop, "Not now").
 * - The file follows the browser's language (ar / fr / en, English fallback),
 *   and the visitor can switch language before downloading.
 * - window.dispatchEvent(new Event('open-collab-dossier')) opens it on demand.
 */

const SEEN_KEY = 'naiim_collab_dossier_popup_v1';
const SCROLL_RATIO = 0.4;
const MIN_DELAY_MS = 8000;
const TIME_TRIGGER_MS = 35000;
const RETRY_MS = 4000;
const ARRIVAL_KEY = 'naiim_site_arrival_at';

/** Time on site counts across pages within the same visit (tab session). */
const getArrivalTime = () => {
  try {
    const saved = Number(window.sessionStorage.getItem(ARRIVAL_KEY));
    if (saved > 0) return saved;
    const now = Date.now();
    window.sessionStorage.setItem(ARRIVAL_KEY, String(now));
    return now;
  } catch { return Date.now(); }
};

const DOSSIERS = {
  en: { file: 'Naiim-Bsili-profile-collaboration-EN.pdf', cover: '/images/dossier/cover-en.jpg' },
  fr: { file: 'Naiim-Bsili-presentation-collaboration-FR.pdf', cover: '/images/dossier/cover-fr.jpg' },
  ar: { file: 'Naiim-Bsili-profil-collaboration-AR.pdf', cover: '/images/dossier/cover-ar.jpg' },
};

const COPY = {
  en: {
    eyebrow: 'Profile & collaboration',
    title: 'Thinking of working together?',
    body: 'Download my full presentation: who I am, what I design and build, and the ways we can work together, from missions and consulting to a permanent role.',
    meta: '20 pages · PDF · English',
    download: 'Download the presentation',
    later: 'Not now',
    close: 'Close',
    language: 'Language',
    coverAlt: 'Cover of the Profile & collaboration presentation',
  },
  fr: {
    eyebrow: 'Présentation & collaboration',
    title: 'Envie de travailler ensemble ?',
    body: 'Téléchargez ma présentation complète : mon parcours, ce que je conçois et construis, et les formats pour collaborer, de la mission au conseil jusqu’au CDI.',
    meta: '20 pages · PDF · Français',
    download: 'Télécharger la présentation',
    later: 'Plus tard',
    close: 'Fermer',
    language: 'Langue',
    coverAlt: 'Couverture de la présentation Présentation & collaboration',
  },
  ar: {
    eyebrow: 'الملف المهني والتعاون',
    title: 'هل تفكّر في العمل معًا؟',
    body: 'حمّل ملفّي التعريفي كاملًا: من أنا، ماذا أصمّم وأبني، وصيغ التعاون الممكنة، من الوظيفة الدائمة إلى المهام والاستشارات والشراكات.',
    meta: '20 صفحة · PDF · العربية',
    download: 'تحميل الملف',
    later: 'ليس الآن',
    close: 'إغلاق',
    language: 'اللغة',
    coverAlt: 'غلاف الملف المهني والتعاون',
  },
};

const LANG_LABELS = { en: 'EN', fr: 'FR', ar: 'ع' };

/** First supported language in the browser's preference list, English otherwise. */
export function detectBrowserDossierLanguage(languages) {
  const list = languages
    || (typeof navigator !== 'undefined' ? (navigator.languages?.length ? navigator.languages : [navigator.language]) : []);
  for (const entry of list || []) {
    const code = String(entry || '').slice(0, 2).toLowerCase();
    if (DOSSIERS[code]) return code;
  }
  return 'en';
}

const hasSeen = () => {
  try { return Boolean(window.localStorage.getItem(SEEN_KEY)); } catch { return true; }
};

const markSeen = (value) => {
  try { window.localStorage.setItem(SEEN_KEY, value); } catch { /* storage unavailable */ }
};

const isExcludedPath = (pathname = '') => /^\/(?:ar\/|fr\/)?(?:admin|login|privacy)(?:\/|$)/.test(pathname);

/** Another dialog (CV download, lightbox, booking) is open: wait instead of stacking. */
const anotherDialogIsOpen = () => typeof document !== 'undefined'
  && Boolean(document.querySelector('[role="dialog"][aria-modal="true"]:not(.collab-popup-dialog), dialog[open]'));

export default function CollaborationDossierPopup() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState(() => detectBrowserDossierLanguage());
  const closeButtonRef = useRef(null);
  const lastFocusRef = useRef(null);
  const triggeredRef = useRef(false);

  const show = useCallback(() => {
    lastFocusRef.current = document.activeElement;
    setLang(detectBrowserDossierLanguage());
    setOpen(true);
    markSeen('shown');
  }, []);

  // Automatic trigger: scroll depth or time on site, whichever comes first.
  useEffect(() => {
    if (typeof window === 'undefined' || hasSeen() || isExcludedPath(pathname)) return undefined;
    const pageStartedAt = Date.now();
    const arrivedAt = getArrivalTime();
    let retryTimer;

    const tryOpen = () => {
      if (triggeredRef.current || hasSeen()) return;
      if (anotherDialogIsOpen()) {
        window.clearTimeout(retryTimer);
        retryTimer = window.setTimeout(tryOpen, RETRY_MS);
        return;
      }
      triggeredRef.current = true;
      show();
    };

    const onScroll = () => {
      if (Date.now() - pageStartedAt < MIN_DELAY_MS) return;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      if (window.scrollY / scrollable >= SCROLL_RATIO) tryOpen();
    };

    const remaining = TIME_TRIGGER_MS - (Date.now() - arrivedAt);
    const timer = window.setTimeout(tryOpen, Math.max(remaining, MIN_DELAY_MS));
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(retryTimer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pathname, show]);

  // Manual trigger (e.g. a "Collaboration" link elsewhere on the site).
  useEffect(() => {
    const openOnDemand = () => show();
    window.addEventListener('open-collab-dossier', openOnDemand);
    return () => window.removeEventListener('open-collab-dossier', openOnDemand);
  }, [show]);

  const close = useCallback(() => {
    setOpen(false);
    const previous = lastFocusRef.current;
    if (previous && typeof previous.focus === 'function') previous.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    closeButtonRef.current?.focus();
    const onKey = (event) => { if (event.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  if (!open) return null;

  return (
    <CollaborationDossierDialog
      lang={lang}
      onLanguageChange={setLang}
      onClose={close}
      onDownload={() => { markSeen('downloaded'); window.setTimeout(close, 300); }}
      closeButtonRef={closeButtonRef}
    />
  );
}

/** The dialog itself, kept separate so it can be previewed without the triggers. */
export function CollaborationDossierDialog({ lang, onLanguageChange, onClose, onDownload, closeButtonRef }) {
  const copy = COPY[lang] || COPY.en;
  const dossier = DOSSIERS[lang] || DOSSIERS.en;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  return (
    <div className="collab-popup-backdrop" onClick={onClose} role="presentation">
      <div
        className="collab-popup-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="collab-popup-title"
        aria-describedby="collab-popup-body"
        lang={lang}
        dir={dir}
        onClick={(event) => event.stopPropagation()}
      >
        <button ref={closeButtonRef} type="button" className="collab-popup-close" onClick={onClose} aria-label={copy.close}>
          <i className="bi bi-x-lg" aria-hidden="true"></i>
        </button>

        <div className="collab-popup-cover">
          <img src={dossier.cover} alt={copy.coverAlt} width="210" height="263" loading="lazy" />
        </div>

        <div className="collab-popup-content">
          <div className="collab-popup-eyebrow">{copy.eyebrow}</div>
          <h2 id="collab-popup-title" className="collab-popup-title">{copy.title}</h2>
          <p id="collab-popup-body" className="collab-popup-body">{copy.body}</p>

          <div className="collab-popup-langs" role="group" aria-label={copy.language}>
            {Object.keys(DOSSIERS).map((code) => (
              <button
                key={code}
                type="button"
                lang={code}
                className={`collab-popup-lang${code === lang ? ' is-active' : ''}`}
                aria-pressed={code === lang}
                onClick={() => onLanguageChange(code)}
              >
                {LANG_LABELS[code]}
              </button>
            ))}
            <span className="collab-popup-meta">{copy.meta}</span>
          </div>

          <div className="collab-popup-actions">
            <a
              className="btn btn-primary-custom rounded-pill px-4 fw-bold collab-popup-download"
              href={`/downloads/${dossier.file}`}
              download={dossier.file}
              onClick={onDownload}
            >
              <i className="bi bi-download" aria-hidden="true"></i>{copy.download}
            </a>
            <button type="button" className="btn btn-link collab-popup-later" onClick={onClose}>{copy.later}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

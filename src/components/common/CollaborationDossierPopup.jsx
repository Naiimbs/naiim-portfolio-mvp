import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getLocaleFromPathname } from '../../i18n';
import { captureCvDownload, validateResourceEmail } from '../../services/marketing';
import '../../styles/collaboration-popup.css';

/*
 * One-time popup offering the "Profile & collaboration" presentation.
 * - Never on first paint: it waits until the visitor has scrolled a good part
 *   of a page, or has spent some time on the site.
 * - Shown once per visitor (localStorage), easy to close (X, Esc, backdrop, "Not now").
 * - The file follows the page's language on /ar and /fr URLs, the browser's language
 *   elsewhere (ar / fr / en, English fallback),
 *   and the visitor can switch language before downloading.
 * - Like the CV download, the visitor enters an email first; the download is
 *   registered as a lead (resource-ingest, cv_download action) before the file is served.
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
    intro: 'Enter your email to download it.',
    email: 'Email address',
    emailPlaceholder: 'you@example.com',
    emailPrivacy: 'Your email is used to register the download. It is not displayed publicly.',
    marketingConsent: 'Send me occasional updates about new work and experiments.',
    emailError: 'Please enter a valid email address.',
    disposableEmailError: 'Temporary or disposable email addresses are not accepted.',
    downloadError: 'We could not register the download. Please try again.',
    readyTitle: 'Your presentation is ready',
    readyBody: 'The download should start automatically.',
    downloadAgain: 'Download again',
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
    intro: 'Saisissez votre e-mail pour la télécharger.',
    email: 'Adresse e-mail',
    emailPlaceholder: 'vous@exemple.com',
    emailPrivacy: 'Votre e-mail sert à enregistrer le téléchargement. Il ne sera pas affiché publiquement.',
    marketingConsent: 'Recevoir occasionnellement des nouvelles sur mes projets et expériences.',
    emailError: 'Saisissez une adresse e-mail valide.',
    disposableEmailError: 'Les adresses temporaires ou jetables ne sont pas acceptées.',
    downloadError: 'Impossible d’enregistrer le téléchargement. Réessayez.',
    readyTitle: 'Votre présentation est prête',
    readyBody: 'Le téléchargement devrait commencer automatiquement.',
    downloadAgain: 'Télécharger à nouveau',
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
    intro: 'أدخل بريدك الإلكتروني لتحميله.',
    email: 'البريد الإلكتروني',
    emailPlaceholder: 'you@example.com',
    emailPrivacy: 'يُستخدم بريدك لتسجيل عملية التحميل ولن يظهر بشكل علني.',
    marketingConsent: 'أرغب في تلقي تحديثات من حين لآخر حول الأعمال والتجارب الجديدة.',
    emailError: 'أدخل بريداً إلكترونياً صالحاً.',
    disposableEmailError: 'لا تُقبل عناوين البريد المؤقتة أو القابلة للتخلص.',
    downloadError: 'تعذر تسجيل التحميل. حاول مرة أخرى.',
    readyTitle: 'الملف جاهز',
    readyBody: 'سيبدأ التحميل تلقائياً.',
    downloadAgain: 'تحميل مرة أخرى',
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
    setLang(getLocaleFromPathname(pathname) || detectBrowserDossierLanguage());
    setOpen(true);
    markSeen('shown');
  }, [pathname]);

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
      onDownloaded={() => markSeen('downloaded')}
      closeButtonRef={closeButtonRef}
    />
  );
}

/** The dialog itself, kept separate so it can be previewed without the triggers. */
export function CollaborationDossierDialog({ lang, onLanguageChange, onClose, onDownloaded, closeButtonRef }) {
  const copy = COPY[lang] || COPY.en;
  const dossier = DOSSIERS[lang] || DOSSIERS.en;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const [email, setEmail] = useState('');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloadedFile, setDownloadedFile] = useState('');

  const triggerDownload = (file) => {
    const link = document.createElement('a');
    link.href = `/downloads/${file}`;
    link.download = file;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const changeLanguage = (code) => {
    setError('');
    setDownloadedFile('');
    onLanguageChange(code);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const validation = validateResourceEmail(email);
    if (!validation.valid) {
      setError(validation.reason === 'disposable' ? copy.disposableEmailError : copy.emailError);
      return;
    }
    setLoading(true);
    try {
      await captureCvDownload({ email: validation.email, marketingConsent, assetName: dossier.file });
      setDownloadedFile(dossier.file);
      if (onDownloaded) onDownloaded();
      triggerDownload(dossier.file);
    } catch (err) {
      console.error('[CollaborationDossierPopup] Submit error:', err);
      setError(copy.downloadError);
    } finally {
      setLoading(false);
    }
  };

  const done = downloadedFile === dossier.file;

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
          <h2 id="collab-popup-title" className="collab-popup-title">{done ? copy.readyTitle : copy.title}</h2>
          <p id="collab-popup-body" className="collab-popup-body">{done ? copy.readyBody : copy.body}</p>

          <div className="collab-popup-langs" role="group" aria-label={copy.language}>
            {Object.keys(DOSSIERS).map((code) => (
              <button
                key={code}
                type="button"
                lang={code}
                className={`collab-popup-lang${code === lang ? ' is-active' : ''}`}
                aria-pressed={code === lang}
                onClick={() => changeLanguage(code)}
              >
                {LANG_LABELS[code]}
              </button>
            ))}
            <span className="collab-popup-meta">{copy.meta}</span>
          </div>

          {done ? (
            <div className="collab-popup-actions">
              <button type="button" className="btn btn-primary-custom rounded-pill px-4 fw-bold collab-popup-download" onClick={() => triggerDownload(dossier.file)}>
                <i className="bi bi-download" aria-hidden="true"></i>{copy.downloadAgain}
              </button>
              <button type="button" className="btn btn-link collab-popup-later" onClick={onClose}>{copy.close}</button>
            </div>
          ) : (
            <form className="collab-popup-form" onSubmit={handleSubmit} noValidate>
              {error && <div className="alert alert-danger py-2 px-3 small rounded-3 mb-2" role="alert">{error}</div>}
              <label className="form-label small fw-bold mb-1" htmlFor="collab-popup-email">
                {copy.email} <span className="text-danger" aria-hidden="true">*</span>
              </label>
              <input
                id="collab-popup-email"
                type="email"
                required
                dir="ltr"
                autoComplete="email"
                placeholder={copy.emailPlaceholder}
                className="form-control form-control-sm rounded-3"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <div className="form-text collab-popup-privacy">{copy.emailPrivacy}</div>
              <div className="form-check collab-popup-consent">
                <input type="checkbox" className="form-check-input" id="collab-popup-consent" checked={marketingConsent} onChange={(event) => setMarketingConsent(event.target.checked)} />
                <label className="form-check-label" htmlFor="collab-popup-consent">{copy.marketingConsent}</label>
              </div>
              <div className="collab-popup-actions">
                <button type="submit" disabled={loading} className="btn btn-primary-custom rounded-pill px-4 fw-bold collab-popup-download">
                  {loading
                    ? <span className="spinner-border spinner-border-sm" role="status" aria-label={copy.download}></span>
                    : <><i className="bi bi-download" aria-hidden="true"></i>{copy.download}</>}
                </button>
                <button type="button" className="btn btn-link collab-popup-later" onClick={onClose}>{copy.later}</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

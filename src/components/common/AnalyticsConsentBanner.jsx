import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { initClarity } from '../../lib/clarity';

const CONSENT_KEY = 'naiim_analytics_consent';

const COPY = {
  en: {
    title: 'Your privacy matters',
    body: 'This site uses optional analytics to understand how visitors use it. Analytics is off unless you allow it.',
    accept: 'Allow analytics',
    reject: 'Reject optional analytics',
    privacy: 'Privacy policy',
  },
  fr: {
    title: 'Votre vie privée compte',
    body: 'Ce site utilise des outils d’analyse facultatifs pour comprendre son utilisation. L’analyse reste désactivée sans votre accord.',
    accept: 'Autoriser les statistiques',
    reject: 'Refuser les statistiques',
    privacy: 'Politique de confidentialité',
  },
  ar: {
    title: 'خصوصيتك تهمّنا',
    body: 'يستعمل الموقع أدوات تحليل اختيارية لفهم طريقة استعماله. التحليل معطّل إلى أن توافق عليه.',
    accept: 'أوافق على التحليل',
    reject: 'أرفض التحليل الاختياري',
    privacy: 'سياسة الخصوصية',
  },
};

export default function AnalyticsConsentBanner() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith('fr') ? 'fr' : (i18n.language?.startsWith('ar') ? 'ar' : 'en');
  const copy = COPY[lang];
  const [visible, setVisible] = useState(() => {
    try { return !window.localStorage.getItem(CONSENT_KEY); } catch { return true; }
  });

  useEffect(() => {
    const openPreferences = () => setVisible(true);
    window.addEventListener('open-privacy-preferences', openPreferences);
    return () => window.removeEventListener('open-privacy-preferences', openPreferences);
  }, []);

  const saveChoice = (choice) => {
    try { window.localStorage.setItem(CONSENT_KEY, choice); } catch { /* storage may be unavailable */ }
    if (choice === 'accepted') {
      initClarity();
      setVisible(false);
      return;
    }

    if (typeof window.clarity === 'function') {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
    }
    const wasPreviouslyAccepted = choice === 'rejected' && typeof window.clarity === 'function';
    setVisible(false);
    if (wasPreviouslyAccepted) window.location.reload();
  };

  if (!visible) return null;

  return (
    <aside
      className="position-fixed bottom-0 start-0 end-0 bg-white border-top shadow-lg"
      style={{ zIndex: 1080 }}
      aria-label={copy.title}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <div className="container py-3 d-flex flex-column flex-lg-row align-items-lg-center gap-3">
        <div className="flex-grow-1">
          <strong className="d-block mb-1">{copy.title}</strong>
          <p className="small text-secondary mb-0">{copy.body}</p>
          <Link to="/privacy" className="small">{copy.privacy}</Link>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm btn-primary-custom rounded-pill px-3" onClick={() => saveChoice('accepted')}>
            {copy.accept}
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={() => saveChoice('rejected')}>
            {copy.reject}
          </button>
        </div>
      </div>
    </aside>
  );
}

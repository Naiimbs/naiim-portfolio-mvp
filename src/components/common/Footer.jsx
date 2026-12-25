import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getFooterNavigation, getPublicSiteSettings, DEFAULT_FOOTER_NAV } from '../../services/siteCms';
import BrandMark from './BrandMark';
import { isHiddenPublicRoute } from '../../config/publicVisibility';

export default function Footer() {
  const { t, i18n } = useTranslation();
  const privacyLabel = i18n.language?.startsWith('fr') ? 'Confidentialité' : (i18n.language?.startsWith('ar') ? 'الخصوصية' : 'Privacy');
  const privacySettingsLabel = i18n.language?.startsWith('fr') ? 'Paramètres de confidentialité' : (i18n.language?.startsWith('ar') ? 'إعدادات الخصوصية' : 'Privacy settings');
  const [navItems, setNavItems] = useState(DEFAULT_FOOTER_NAV);
  const [siteSettings, setSiteSettings] = useState(null);
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    let isMounted = true;
    async function fetchNavAndSettings() {
      const [navRes, settingsRes] = await Promise.all([
        getFooterNavigation(),
        getPublicSiteSettings(),
      ]);
      if (isMounted) {
        if (navRes.data && navRes.data.length > 0) {
          setNavItems(navRes.data);
        } else {
          setNavItems(DEFAULT_FOOTER_NAV);
        }
        if (settingsRes.data) {
          setSiteSettings(settingsRes.data);
        }
      }
    }
    fetchNavAndSettings();
    return () => {
      isMounted = false;
    };
  }, []);

  const brandName = i18n.language?.startsWith('ar')
    ? t('about.displayName', 'نعيم بصيلي')
    : (siteSettings?.site_name || t('about.displayName', 'NAÏM BSILI'));
  // The CMS holds a single (English) line: translated pages use their own text.
  const isTranslated = /^(ar|fr)/.test(i18n.language || '');
  const copyrightText = (!isTranslated && siteSettings?.copyright_text) || t('footer.rights');
  const emailAddr = siteSettings?.contact_email ? `mailto:${siteSettings.contact_email}` : 'mailto:hi@naiimbsili.com';
  const linkedinUrl = siteSettings?.linkedin || 'https://tn.linkedin.com/in/bsili-naiim';
  const githubUrl = siteSettings?.github || 'https://github.com/naiimbsili';
  const instagramUrl = siteSettings?.instagram || 'https://www.instagram.com/designer.tunisien/';
  const behanceUrl = siteSettings?.behance || '';
  const dribbbleUrl = siteSettings?.dribbble || '';

  const displayNavItems = (navItems && Array.isArray(navItems) && navItems.length > 0 ? navItems : DEFAULT_FOOTER_NAV)
    .filter(Boolean)
    .filter((item) => !isHiddenPublicRoute(item.href));

  const FOOTER_LABEL_KEYS = {
    '/': 'nav.home',
    '/work': 'nav.work',
    '/agents': 'nav.agents',
    '/agents/': 'nav.agents',
    '/resources': 'nav.resources',
    '/blog': 'nav.blog',
    '/about': 'nav.about',
    '/about/': 'nav.about',
    '/p/my-journey': 'nav.myJourney',
    '#career': 'nav.career',
    '/#career': 'nav.career',
    '#lab': 'nav.lab',
    '/#lab': 'nav.lab',
  };
  const renderFooterLink = (item) => {
    if (!item) return null;
    const href = typeof item.href === 'string' ? item.href.trim() : '#';
    const labelKey = FOOTER_LABEL_KEYS[href];
    const label = labelKey ? t(labelKey) : (item.label || t('nav.home', 'Link'));
    const isExternal = Boolean(item.open_in_new_tab) || href.startsWith('http://') || href.startsWith('https://');

    if (isExternal) {
      return (
        <a
          key={item.id || `ftr-${href}`}
          href={href}
          target={item.open_in_new_tab ? '_blank' : undefined}
          rel={item.open_in_new_tab ? 'noopener noreferrer' : undefined}
        >
          {label}
        </a>
      );
    }

    const isAnchor = href.startsWith('#') || href.startsWith('/#');
    if (isAnchor) {
      const anchorHash = href.startsWith('/#') ? href.substring(1) : href;
      const cleanHash = anchorHash.startsWith('#') ? anchorHash : `#${anchorHash}`;
      if (isHome) {
        return <a key={item.id || `ftr-${cleanHash}`} href={cleanHash}>{label}</a>;
      }
      return <Link key={item.id || `ftr-${cleanHash}`} to={{ pathname: '/', hash: cleanHash }}>{label}</Link>;
    }

    return <Link key={item.id || `ftr-${href}`} to={href}>{label}</Link>;
  };

  return (
    <footer className="footer">
      <div className="container d-flex flex-column flex-lg-row justify-content-between align-items-center gap-3">
        <Link className="brand" to="/">
          <BrandMark className="brand-mark--footer" />
          <span className="brand-wordmark">{brandName}</span>
          <span className="beta-badge">Beta</span>
        </Link>
        <div className="footer-links">
          {displayNavItems.map((item) => renderFooterLink(item))}
          <Link to="/contact">
            {t('nav.letsTalk', "Let's talk")} <i className="bi bi-arrow-up-right ms-1" aria-hidden="true" />
          </Link>
          <button type="button" className="btn btn-link p-0 text-decoration-none" onClick={() => window.dispatchEvent(new Event('open-cv-download'))}>
            {t('nav.downloadCv', 'Download CV')}
          </button>
          <Link to="/privacy">{privacyLabel}</Link>
          <button type="button" className="btn btn-link p-0 text-decoration-none" onClick={() => window.dispatchEvent(new Event('open-privacy-preferences'))}>
            {privacySettingsLabel}
          </button>
        </div>
        <div className="socials">
          {linkedinUrl && (
            <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
              <i className="bi bi-linkedin"></i>
            </a>
          )}
          {githubUrl && (
            <a href={githubUrl} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
              <i className="bi bi-github"></i>
            </a>
          )}
          {instagramUrl && (
            <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <i className="bi bi-instagram"></i>
            </a>
          )}
          {behanceUrl && (
            <a href={behanceUrl} target="_blank" rel="noopener noreferrer" aria-label="Behance">
              <i className="bi bi-behance"></i>
            </a>
          )}
          {dribbbleUrl && (
            <a href={dribbbleUrl} target="_blank" rel="noopener noreferrer" aria-label="Dribbble">
              <i className="bi bi-dribbble"></i>
            </a>
          )}
          <a href="https://www.tiktok.com/@bsilinaiim" target="_blank" rel="noopener noreferrer" aria-label="TikTok">
            <i className="bi bi-tiktok"></i>
          </a>
          {emailAddr && (
            <a href={emailAddr} aria-label="Email">
              <i className="bi bi-envelope"></i>
            </a>
          )}
        </div>
      </div>
      <div className="container copyright">{copyrightText}</div>
    </footer>
  );
}

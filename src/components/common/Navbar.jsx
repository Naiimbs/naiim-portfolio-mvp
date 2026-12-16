import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getHeaderNavigation, getPublicSiteSettings, DEFAULT_HEADER_NAV } from '../../services/siteCms';
import LanguageSwitcher from './LanguageSwitcher';
import BrandMark from './BrandMark';
import { isHiddenPublicRoute } from '../../config/publicVisibility';

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const [navItems, setNavItems] = useState(DEFAULT_HEADER_NAV);
  const [siteSettings, setSiteSettings] = useState(null);
  const [navReady, setNavReady] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState('');
  const navRootRef = useRef(null);
  const navToggleRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    let isMounted = true;
    async function fetchNavAndSettings() {
      try {
        const [navRes, settingsRes] = await Promise.all([
          getHeaderNavigation(),
          getPublicSiteSettings(),
        ]);
        if (isMounted) {
          if (navRes?.data && Array.isArray(navRes.data) && navRes.data.length > 0) {
            setNavItems(navRes.data.filter(Boolean));
          } else {
            setNavItems(DEFAULT_HEADER_NAV);
          }
          if (settingsRes?.data) {
            setSiteSettings(settingsRes.data);
          }
        }
      } catch (err) {
        if (isMounted) {
          setNavItems(DEFAULT_HEADER_NAV);
        }
      } finally {
        if (isMounted) setNavReady(true);
      }
    }
    fetchNavAndSettings();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isNavOpen) {
        setIsNavOpen(false);
        navToggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isNavOpen]);

  useEffect(() => {
    if (!isNavOpen) return undefined;
    const handlePointerDown = (event) => {
      if (!navRootRef.current?.contains(event.target)) setIsNavOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 992) setIsNavOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [isNavOpen]);

  // Handle smooth scroll to hash when navigating between pages
  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace(/^#/, '');
      const timer = setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, location.hash]);

  const closeNav = () => setIsNavOpen(false);
  const openCvDownload = () => {
    closeNav();
    window.dispatchEvent(new Event('open-cv-download'));
  };

  const isHome = location.pathname === '/';

  const brandName = i18n.language?.startsWith('ar')
    ? t('about.displayName', 'نعيم بصيلي')
    : (siteSettings?.site_name || t('about.displayName', 'NAÏM BSILI'));
  const ctaLabel = (!siteSettings?.contact_cta_label || siteSettings.contact_cta_label === "Let's Talk")
    ? t('nav.talk')
    : siteSettings.contact_cta_label;
  const rawCtaHref = typeof siteSettings?.contact_cta_href === 'string' ? siteSettings.contact_cta_href.trim() : '#contact';
  const ctaHref = rawCtaHref || '#contact';

  const checkIsActive = (href) => {
    if (!href || typeof href !== 'string') return false;
    const currentPath = location.pathname;

    // Anchor links
    if (href.startsWith('#') || href.startsWith('/#')) {
      const anchor = href.startsWith('/#') ? href.substring(1) : href;
      const cleanAnchor = anchor.startsWith('#') ? anchor : `#${anchor}`;
      return isHome && activeSectionId === cleanAnchor.slice(1);
    }

    // Work section (including case studies)
    if (href === '/work') {
      return currentPath === '/work' || currentPath.startsWith('/work/') || currentPath.startsWith('/case-studies');
    }

    // Agents section
    if (href === '/agents' || href === '/agents/') {
      return currentPath === '/agents' || currentPath.startsWith('/agents/');
    }

    // Blog section
    if (href === '/blog') {
      return currentPath === '/blog' || currentPath.startsWith('/blog/');
    }

    // About section
    if (href === '/about') {
      return currentPath === '/about';
    }

    // Copilot section
    if (href === '/copilot') {
      return currentPath === '/copilot';
    }

    // Home
    if (href === '/') {
      return currentPath === '/' && !activeSectionId;
    }

    // Generic exact match
    return currentPath === href;
  };

  // Localized label for known default routes; custom CMS items keep their label.
  const NAV_LABEL_KEYS = {
    '/': 'nav.home',
    '/work': 'nav.work',
    '#work': 'nav.work',
    '/#work': 'nav.work',
    '/about': 'nav.about',
    '/about/': 'nav.about',
    '/p/my-journey': 'nav.myJourney',
    '/blog': 'nav.blog',
    '/agents': 'nav.agents',
    '/agents/': 'nav.agents',
    '/resources': 'nav.resources',
    '#copilot': 'nav.copilot',
    '/#copilot': 'nav.copilot',
    '#career': 'nav.career',
    '/#career': 'nav.career',
    '#lab': 'nav.lab',
    '/#lab': 'nav.lab',
  };
  const navLabel = (item) => {
    const href = typeof item.href === 'string' ? item.href.trim() : '';
    const key = NAV_LABEL_KEYS[href];
    if (key) return t(key);
    const labelKey = `nav.${String(item.label || '').toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    const translated = t(labelKey);
    return (translated && translated !== labelKey) ? translated : (item.label || 'Link');
  };

  const renderNavLink = (item) => {
    if (!item) return null;
    const href = typeof item.href === 'string' ? item.href.trim() : '#';
    const label = navLabel(item);
    const isExternal = Boolean(item.open_in_new_tab) || href.startsWith('http://') || href.startsWith('https://');
    const isActive = !isExternal && checkIsActive(href);
    const linkClass = `nav-link ${isActive ? 'active' : ''}`.trim();

    if (isExternal) {
      return (
        <a
          className={linkClass}
          href={href}
          target={item.open_in_new_tab ? '_blank' : undefined}
          rel={item.open_in_new_tab ? 'noopener noreferrer' : undefined}
          onClick={closeNav}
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
        return (
          <a
            className={linkClass}
            href={cleanHash}
            onClick={closeNav}
            aria-current={isActive ? 'location' : undefined}
          >
            {label}
          </a>
        );
      }
      return (
        <Link
          className={linkClass}
          to={{ pathname: '/', hash: cleanHash }}
          onClick={closeNav}
          aria-current={isActive ? 'location' : undefined}
        >
          {label}
        </Link>
      );
    }

    return (
      <Link
        className={linkClass}
        to={href}
        onClick={closeNav}
        aria-current={isActive ? 'page' : undefined}
      >
        {label}
      </Link>
    );
  };

  const displayItems = (navItems && Array.isArray(navItems) && navItems.length > 0 ? navItems : DEFAULT_HEADER_NAV)
    .filter(Boolean)
    .filter((item) => !isHiddenPublicRoute(item.href));

  useEffect(() => {
    if (!isHome) {
      setActiveSectionId('');
      return undefined;
    }

    const targetIds = Array.from(new Set(displayItems.map((item) => {
      const href = typeof item?.href === 'string' ? item.href.trim() : '';
      const hashAt = href.indexOf('#');
      if (hashAt < 0 || (hashAt > 0 && href.slice(0, hashAt) !== '/')) return '';
      return href.slice(hashAt + 1).split('?')[0];
    }).filter(Boolean)));
    let frameId = 0;

    const updateActiveSection = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = 0;
        const readingLine = window.innerHeight * 0.36;
        const candidates = targetIds.map((id) => {
          const element = document.getElementById(id);
          if (!element || !element.getClientRects().length || element.closest('[aria-hidden="true"]')) return null;
          const rect = element.getBoundingClientRect();
          if (rect.bottom <= readingLine || rect.top >= window.innerHeight) return null;
          return { id, top: rect.top };
        }).filter(Boolean);
        const crossed = candidates.filter((candidate) => candidate.top <= readingLine)
          .sort((a, b) => b.top - a.top)[0];
        const nextId = crossed?.id || candidates.sort((a, b) => a.top - b.top)[0]?.id || '';
        setActiveSectionId((current) => current === nextId ? current : nextId);
      });
    };

    const mutationObserver = new MutationObserver(updateActiveSection);
    mutationObserver.observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection, { passive: true });
    updateActiveSection();

    return () => {
      mutationObserver.disconnect();
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [isHome, location.pathname, navItems]);

  const renderCtaButton = () => {
    const isCtaAnchor = ctaHref.startsWith('#') || ctaHref.startsWith('/#');
    if (isCtaAnchor) {
      const anchorHash = ctaHref.startsWith('/#') ? ctaHref.substring(1) : ctaHref;
      const cleanHash = anchorHash.startsWith('#') ? anchorHash : `#${anchorHash}`;
      if (isHome) {
        return (
          <a className="btn btn-dark rounded-pill px-4" href={cleanHash} onClick={closeNav}>
            {ctaLabel} <i className="bi bi-arrow-up-right ms-1"></i>
          </a>
        );
      }
      return (
        <Link className="btn btn-dark rounded-pill px-4" to={{ pathname: '/', hash: cleanHash }} onClick={closeNav}>
          {ctaLabel} <i className="bi bi-arrow-up-right ms-1"></i>
        </Link>
      );
    }

    if (ctaHref.startsWith('/')) {
      return (
        <Link className="btn btn-dark rounded-pill px-4" to={ctaHref} onClick={closeNav}>
          {ctaLabel} <i className="bi bi-arrow-up-right ms-1"></i>
        </Link>
      );
    }

    return (
      <a className="btn btn-dark rounded-pill px-4" href={ctaHref} onClick={closeNav}>
        {ctaLabel} <i className="bi bi-arrow-up-right ms-1"></i>
      </a>
    );
  };

  return (
    <nav ref={navRootRef} className={`navbar navbar-expand-lg fixed-top site-nav ${isScrolled ? 'scrolled' : ''}`} id="siteNav">
      <div className="container">
        <Link className="navbar-brand brand" to="/" onClick={closeNav} aria-label={`${brandName} – ${t('nav.home', 'Home')}`}>
          <BrandMark className="brand-mark--nav" />
          <span className="brand-wordmark" style={{ visibility: navReady ? 'visible' : 'hidden' }}>{brandName}</span>
          <span className="beta-badge" style={{ visibility: navReady ? 'visible' : 'hidden' }}>{t('nav.beta', 'Beta')}</span>
        </Link>

        <button
          ref={navToggleRef}
          className="navbar-toggler border-0 shadow-none"
          type="button"
          onClick={() => setIsNavOpen(!isNavOpen)}
          aria-controls="mainNav"
          aria-expanded={isNavOpen}
          aria-label={t('nav.toggleNavigation', 'Toggle navigation')}
        >
          <i className="bi bi-list fs-2" aria-hidden="true"></i>
        </button>

        <div className={`collapse navbar-collapse ${isNavOpen ? 'show' : ''}`} id="mainNav">
          <ul className="navbar-nav mx-auto gap-lg-2" style={{ visibility: navReady ? 'visible' : 'hidden' }} aria-hidden={!navReady}>
            {displayItems.map((item, idx) => (
              <li key={item.id || `nav-${item.href || idx}`} className="nav-item">
                {renderNavLink(item)}
              </li>
            ))}
          </ul>
          <div className="navbar-actions d-flex align-items-center gap-2 mt-3 mt-lg-0" style={{ visibility: navReady ? 'visible' : 'hidden' }} aria-hidden={!navReady}>
            <LanguageSwitcher className="navbar-language" />
            <button
              type="button"
              className="navbar-cv-button btn btn-outline-dark rounded-pill px-3 d-inline-flex align-items-center"
              onClick={openCvDownload}
              aria-label={t('nav.downloadCv', 'Download CV')}
            >
              <i className="bi bi-file-earmark-person me-1"></i>{t('nav.downloadCv', 'Download CV')}
            </button>
            {renderCtaButton()}
          </div>
        </div>
      </div>
    </nav>
  );
}

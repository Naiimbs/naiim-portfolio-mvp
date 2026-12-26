import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { siteConfig } from '../../config/site';
import { buildDemoUrl } from '../../lib/meetBooking';

const PHONE = '(max-width: 575.98px)';
const FIRST_SCREEN = 320;

/**
 * Floating button on every public page: opens the guided i-vioo page, in the
 * visitor's language, where they find the right AI agent and book a demo.
 * On a phone it appears after a short scroll, so it never covers the first screen's own buttons.
 */
export default function DemoBookingButton() {
  const { t, i18n } = useTranslation();
  const href = buildDemoUrl(siteConfig.demoPageBase, i18n.language);
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    const phone = window.matchMedia(PHONE);
    const update = () => setWaiting(phone.matches && window.scrollY < FIRST_SCREEN);
    update();
    window.addEventListener('scroll', update, { passive: true });
    phone.addEventListener('change', update);
    return () => {
      window.removeEventListener('scroll', update);
      phone.removeEventListener('change', update);
    };
  }, []);

  if (!href) return null;

  return (
    <a className={`demo-float${waiting ? ' is-waiting' : ''}`} href={href} target="_blank" rel="noopener noreferrer">
      <i className="bi bi-calendar-check" aria-hidden="true"></i>
      <span>{t('demoButton.label', 'Book an AI demo')}</span>
    </a>
  );
}

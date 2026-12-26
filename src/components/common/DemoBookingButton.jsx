import React from 'react';
import { useTranslation } from 'react-i18next';
import { siteConfig } from '../../config/site';
import { buildDemoUrl } from '../../lib/meetBooking';

/**
 * Floating button on every public page: opens the guided i-vioo page, in the
 * visitor's language, where they find the right AI agent and book a demo.
 */
export default function DemoBookingButton() {
  const { t, i18n } = useTranslation();
  const href = buildDemoUrl(siteConfig.demoPageBase, i18n.language);
  if (!href) return null;

  return (
    <a className="demo-float" href={href} target="_blank" rel="noopener noreferrer">
      <i className="bi bi-calendar-check" aria-hidden="true"></i>
      <span>{t('demoButton.label', 'Book an AI demo')}</span>
    </a>
  );
}

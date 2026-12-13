import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function ContactSection() {
  const { t } = useTranslation();

  return (
    <section className="contact-section homepage-contact-section" id="contact">
      <div className="container">
        <div className="contact-box" data-scroll-reveal>
          <div className="homepage-contact-copy">
            <div className="eyebrow light">
              <span></span> {t('contact.eyebrow')}
            </div>
            <h2>
              {t('contact.titleLine1')}<br />
              {t('contact.titleLine2')}
            </h2>
            <p>{t('contact.subtitle')}</p>
          </div>
          <Link className="btn btn-warning rounded-pill px-4 homepage-contact-cta" to="/contact">
            {t('contact.cta')} <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
          </Link>
        </div>
      </div>
    </section>
  );
}

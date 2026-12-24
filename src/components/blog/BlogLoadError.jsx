import React from 'react';
import { useTranslation } from 'react-i18next';

/** Shown when the articles cannot be fetched, so an outage never looks like an empty blog. */
export default function BlogLoadError({ onRetry }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="text-center py-5 my-5 bg-white rounded-4 border border-light-subtle p-5">
      <i className="bi bi-cloud-slash display-4 text-muted mb-3 d-block" aria-hidden="true"></i>
      <h2 className="h4 fw-bold mb-2">{t('blog.loadErrorTitle')}</h2>
      <p className="text-secondary mb-4">{t('blog.loadErrorBody')}</p>
      <button type="button" className="btn btn-outline-dark rounded-pill px-4" onClick={onRetry}>
        {t('blog.retry')}
      </button>
    </div>
  );
}

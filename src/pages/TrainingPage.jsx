import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import SEO from '../components/common/SEO';
import { submitCmsForm } from '../services/marketing';
import '../styles/training-page.css';

const TOPIC_IDS = ['vibe-coding', 'ux-ui', 'ai-video', 'ai-social-content', 'claude', 'ai-workflows', 'other'];

export default function TrainingPage() {
  const { t, i18n } = useTranslation('training');
  const [searchParams] = useSearchParams();
  const lang = String(i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [values, setValues] = useState({ name: '', email: '', phone: '', role: '', level: '', format: '', goal: '', other_topic: '', contact_consent: false, marketing_consent: false });
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const topicLabels = useMemo(() => Object.fromEntries(TOPIC_IDS.map((id, index) => [id, t(`topics.items.${index}.title`)])), [t, lang]);
  const update = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const toggleTopic = (id) => setSelectedTopics((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!values.name.trim() || !values.email.trim() || !values.phone.trim() || !values.contact_consent || selectedTopics.length === 0) {
      setError(t('form.validation'));
      return;
    }
    setStatus('submitting');
    try {
      const tags = ['leads-training', 'leads-formation', ...selectedTopics.map((topic) => `interest-${topic}`)];
      await submitCmsForm({
        formId: 'training-interest',
        formTitle: t('seo.title'),
        variant: 'training_interest',
        values: {
          ...values,
          selected_topics: selectedTopics,
          selected_topic_labels: selectedTopics.map((id) => topicLabels[id]),
          lead_tags: tags,
          language: lang,
          source: 'website-training-page',
          utm_source: searchParams.get('utm_source') || '',
          utm_medium: searchParams.get('utm_medium') || '',
          utm_campaign: searchParams.get('utm_campaign') || '',
        },
        marketingConsent: values.marketing_consent === true,
      });
      setStatus('success');
    } catch (submitError) {
      setError(submitError.message || t('form.error'));
      setStatus('error');
    }
  };

  const selectOptions = (key) => t(`form.${key}Options`, { returnObjects: true }) || [];

  if (status === 'success') {
    return (
      <MainLayout>
        <SEO title={t('seo.title')} description={t('seo.description')} canonical="/trainings/" />
        <main className="training-page">
          <section className="training-success container">
            <div className="training-success__icon" aria-hidden="true"><i className="bi bi-check-lg" /></div>
            <p className="training-eyebrow">{t('hero.eyebrow')}</p>
            <h1>{t('form.successTitle')}</h1>
            <p>{t('form.success')}</p>
          </section>
        </main>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <SEO title={t('seo.title')} description={t('seo.description')} canonical="/trainings/" />
      <main className="training-page">
        <section className="training-hero section-pad">
          <div className="container training-container">
            <p className="training-eyebrow">{t('hero.eyebrow')}</p>
            <h1>{t('hero.title')}</h1>
            <p className="training-hero__lead">{t('hero.lead')}</p>
            <p className="training-hero__body">{t('hero.body')}</p>
            <a className="btn btn-primary rounded-pill px-4" href="#training-interest-form">{t('hero.cta')} <i className="bi bi-arrow-down ms-2" /></a>
          </div>
        </section>

        <section className="training-topics section-pad">
          <div className="container training-container">
            <div className="training-section-heading">
              <p className="training-eyebrow">01 / TOPICS</p>
              <h2>{t('topics.title')}</h2>
              <p>{t('topics.description')}</p>
            </div>
            <div className="training-topic-grid">
              {TOPIC_IDS.map((id, index) => (
                <article className="training-topic-card" key={id}>
                  <span className="training-topic-card__number">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{t(`topics.items.${index}.title`)}</h3>
                  <p>{t(`topics.items.${index}.description`)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="training-form-section section-pad" id="training-interest-form">
          <div className="container training-container">
            <div className="training-form-layout">
              <div className="training-form-intro">
                <p className="training-eyebrow">02 / YOUR INTEREST</p>
                <h2>{t('form.title')}</h2>
                <p>{t('form.description')}</p>
                <p className="training-form-privacy">{t('form.privacy')}</p>
              </div>
              <form className="training-form" onSubmit={handleSubmit} noValidate>
                <fieldset className="training-fieldset">
                  <legend>{t('topics.title')} <span>*</span></legend>
                  <div className="training-topic-options">
                    {TOPIC_IDS.map((id, index) => (
                      <label className={`training-topic-option ${selectedTopics.includes(id) ? 'is-selected' : ''}`} key={id}>
                        <input type="checkbox" checked={selectedTopics.includes(id)} onChange={() => toggleTopic(id)} />
                        <span><strong>{t(`topics.items.${index}.title`)}</strong><small>{t(`topics.items.${index}.description`)}</small></span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="training-form-grid">
                  <label className="training-control"><span>{t('form.name')} *</span><input autoComplete="name" value={values.name} onChange={(e) => update('name', e.target.value)} required /></label>
                  <label className="training-control"><span>{t('form.email')} *</span><input type="email" autoComplete="email" value={values.email} onChange={(e) => update('email', e.target.value)} required /></label>
                  <label className="training-control"><span>{t('form.phone')} *</span><input type="tel" autoComplete="tel" value={values.phone} onChange={(e) => update('phone', e.target.value)} required /></label>
                  <label className="training-control"><span>{t('form.role')}</span><select value={values.role} onChange={(e) => update('role', e.target.value)}><option value="">—</option>{selectOptions('role').map((option) => <option key={option} value={option}>{option}</option>)}</select></label>
                  <label className="training-control"><span>{t('form.level')}</span><select value={values.level} onChange={(e) => update('level', e.target.value)}><option value="">—</option>{selectOptions('level').map((option) => <option key={option} value={option}>{option}</option>)}</select></label>
                  <label className="training-control"><span>{t('form.format')}</span><select value={values.format} onChange={(e) => update('format', e.target.value)}><option value="">—</option>{selectOptions('format').map((option) => <option key={option} value={option}>{option}</option>)}</select></label>
                </div>

                <label className="training-control training-control--full"><span>{t('form.goal')}</span><textarea rows="3" value={values.goal} onChange={(e) => update('goal', e.target.value)} /></label>
                {selectedTopics.includes('other') && <label className="training-control training-control--full"><span>{t('form.other')}</span><input value={values.other_topic} onChange={(e) => update('other_topic', e.target.value)} /></label>}

                <div className="training-consents">
                  <label><input type="checkbox" checked={values.contact_consent} onChange={(e) => update('contact_consent', e.target.checked)} /><span>{t('form.contactConsent')} *</span></label>
                  <label><input type="checkbox" checked={values.marketing_consent} onChange={(e) => update('marketing_consent', e.target.checked)} /><span>{t('form.updatesConsent')}</span></label>
                </div>
                {error && <p className="training-form-error" role="alert">{error}</p>}
                <button className="btn btn-primary rounded-pill px-4 training-submit" type="submit" disabled={status === 'submitting'}>
                  {status === 'submitting' ? t('form.submitting') : t('form.submit')}
                </button>
              </form>
            </div>
          </div>
        </section>

        <section className="training-closing section-pad">
          <div className="container training-container">
            <h2>{t('closing.title')}</h2>
            <p>{t('closing.body')}</p>
          </div>
        </section>
      </main>
    </MainLayout>
  );
}

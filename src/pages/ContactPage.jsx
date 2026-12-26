import React from 'react';
import { useTranslation } from 'react-i18next';
import MainLayout from '../layouts/MainLayout';
import SEO from '../components/common/SEO';
import CmsFormSection from '../components/cms/CmsFormSection';
import { siteConfig } from '../config/site';
import { buildMeetBookingUrl } from '../lib/meetBooking';

export default function ContactPage() {
  const { t } = useTranslation();
  const callUrl = buildMeetBookingUrl(siteConfig.meetBooking);

  const formConfig = {
    variant: 'contact',
    formId: 'portfolio-contact-form',
    title: t('contact.formTitle', 'Tell me what you are building.'),
    eyebrow: t('contact.eyebrow', 'LET’S CONNECT'),
    title: t('contact.formTitle', 'Tell me what you are building.'),
    description: t('contact.formDescription', 'Share a little context and I will get back to you with a useful next step.'),
    submitLabel: t('contact.formSubmit', 'Start a conversation'),
    submittingLabel: t('contact.formSubmitting', 'Sending…'),
    successTitle: t('contact.formSuccessTitle', 'Message received.'),
    successMessage: t('contact.formSuccessMessage', 'Thanks. I will read your brief and get back to you with a useful next step.'),
    validationMessage: t('contact.formValidation', 'Please complete your name, email, phone number and message.'),
    emailValidationMessage: t('contact.formEmailValidation', 'Please enter a valid email address.'),
    phoneValidationMessage: t('contact.formPhoneValidation', 'Please enter a valid phone number, for example +216 22 333 444.'),
    submissionMode: 'lead',
    marketingConsent: false,
    showVariantBadge: false,
    fields: [
      { id: 'name', label: t('contact.formName', 'Your name'), type: 'text', placeholder: t('contact.formNamePlaceholder', 'e.g. Jane Doe'), required: true },
      { id: 'email', label: t('contact.formEmail', 'Work email'), type: 'email', placeholder: t('contact.formEmailPlaceholder', 'you@company.com'), required: true },
      { id: 'phone', label: t('contact.formPhone', 'Phone number'), type: 'tel', placeholder: '+216', helpText: t('contact.formPhoneHelp', 'So I can call you back if it is quicker than an email. I never share your number.'), required: true },
      {
        id: 'project_type',
        label: t('contact.formProjectType', 'What can I help with?'),
        type: 'select',
        placeholder: t('contact.formProjectTypePlaceholder', 'Choose a direction'),
        required: false,
        options: [
          { value: 'product_sprint', label: t('contact.formOptionSprint', 'Product discovery sprint') },
          { value: 'product_build', label: t('contact.formOptionBuild', 'Build a product, MVP or AI workflow') },
          { value: 'embedded_lead', label: t('contact.formOptionEmbedded', 'Embedded product engineer or team lead (FDE)') },
          { value: 'digital_transformation', label: t('contact.formOptionTransformation', 'Digital transformation of a process') },
          { value: 'ai_training', label: t('contact.formOptionTraining', 'AI training for my team') },
          { value: 'other', label: t('contact.formOptionOther', 'Something else') },
        ],
      },
      {
        id: 'timeline',
        label: t('contact.formTimeline', 'When would you like to start?'),
        type: 'select',
        placeholder: t('contact.formTimelinePlaceholder', 'Choose a timeline'),
        required: false,
        options: [
          { value: 'asap', label: t('contact.formTimelineNow', 'As soon as possible') },
          { value: '1_3_months', label: t('contact.formTimelineQuarter', 'Within 1–3 months') },
          { value: 'later', label: t('contact.formTimelineLater', 'Later this year') },
          { value: 'exploring', label: t('contact.formTimelineExploring', 'Just exploring') },
        ],
      },
      {
        id: 'budget_status',
        label: t('contact.formBudget', 'Is a budget already defined?'),
        type: 'select',
        placeholder: t('contact.formBudgetPlaceholder', 'Choose an answer'),
        required: false,
        options: [
          { value: 'approved', label: t('contact.formBudgetYes', 'Yes, budget approved') },
          { value: 'in_progress', label: t('contact.formBudgetInProgress', 'Being defined') },
          { value: 'not_yet', label: t('contact.formBudgetNo', 'Not yet') },
        ],
      },
      { id: 'company', label: t('contact.formCompany', 'Company or team'), type: 'text', placeholder: t('contact.formCompanyPlaceholder', 'Optional'), required: false },
      { id: 'message', label: t('contact.formMessage', 'Tell me a little about it'), type: 'textarea', placeholder: t('contact.formMessagePlaceholder', 'What are you trying to build, improve, or explore?'), rows: 6, required: true },
      {
        id: 'marketing_consent',
        label: t('contact.formConsent', 'I am happy to receive occasional updates about new work and resources.'),
        type: 'checkbox',
        required: false,
      },
    ],
  };

  return (
    <MainLayout>
      <SEO
        title={t('contact.formTitle', 'Contact — Naïm Bsili | Product Designer & AI Builder')}
        description={t('contact.formDescription', 'Start a conversation about a digital product, AI workflow, or UX/UI challenge.')}
        canonical="/contact"
      />
      <main className="contact-page">
        <section className="contact-page__intro section-pad pb-0">
          <div className="container">
            <div className="contact-page__eyebrow eyebrow"><span></span>{t('contact.eyebrow', 'LET’S CONNECT')}</div>
            <h1>{t('contact.formTitle', 'Tell me what you are building.')}</h1>
            <p>{t('contact.formDescription', 'Share a little context and I will get back to you with a useful next step.')}</p>
            {callUrl && (
              <p className="contact-page__book">
                {t('contact.bookCallPrompt', 'Prefer to talk directly?')}{' '}
                <a className="btn btn-outline-dark btn-sm" href={callUrl} target="_blank" rel="noopener noreferrer">
                  {t('contact.bookCallButton', 'Book a video call')}
                </a>
              </p>
            )}
          </div>
        </section>
        <CmsFormSection config={formConfig} />
      </main>
    </MainLayout>
  );
}

import React from 'react';
import { useTranslation } from 'react-i18next';
import MainLayout from '../layouts/MainLayout';
import SEO from '../components/common/SEO';
import CmsFormSection from '../components/cms/CmsFormSection';

export default function ContactPage() {
  const { t } = useTranslation();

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
    successMessage: t('contact.formSuccessMessage', 'Thanks. Your message is now in the Marketing Leads workspace.'),
    validationMessage: t('contact.formValidation', 'Please complete your name, email, and message.'),
    emailValidationMessage: t('contact.formEmailValidation', 'Please enter a valid email address.'),
    submissionMode: 'lead',
    marketingConsent: false,
    showVariantBadge: false,
    fields: [
      { id: 'name', label: t('contact.formName', 'Your name'), type: 'text', placeholder: t('contact.formNamePlaceholder', 'e.g. Jane Doe'), required: true },
      { id: 'email', label: t('contact.formEmail', 'Work email'), type: 'email', placeholder: t('contact.formEmailPlaceholder', 'you@company.com'), required: true },
      {
        id: 'project_type',
        label: t('contact.formProjectType', 'What can I help with?'),
        type: 'select',
        placeholder: t('contact.formProjectTypePlaceholder', 'Choose a direction'),
        required: false,
        options: [
          { value: 'digital_product', label: t('contact.formOptionProduct', 'Digital product') },
          { value: 'ai_workflow', label: t('contact.formOptionAi', 'AI workflow') },
          { value: 'ux_ui', label: t('contact.formOptionDesign', 'UX/UI design') },
          { value: 'other', label: t('contact.formOptionOther', 'Something else') },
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
        canonical="/contact/"
      />
      <main className="contact-page">
        <section className="contact-page__intro section-pad pb-0">
          <div className="container">
            <div className="contact-page__eyebrow eyebrow"><span></span>{t('contact.eyebrow', 'LET’S CONNECT')}</div>
            <h1>{t('contact.formTitle', 'Tell me what you are building.')}</h1>
            <p>{t('contact.formDescription', 'Share a little context and I will get back to you with a useful next step.')}</p>
          </div>
        </section>
        <CmsFormSection config={formConfig} />
      </main>
    </MainLayout>
  );
}

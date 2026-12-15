import React from 'react';
import { useLocation } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import SEO from '../components/common/SEO';
import CmsFormSection from '../components/cms/CmsFormSection';
import { getLocaleFromPathname } from '../i18n';

// Event landing page for the ONE Business Forum (Tunis, 8 January 2027).
// Printed QR codes point here: /fr/one-forum (French side) and /ar/one-forum (Arabic side).
export const ONE_FORUM_FORM_ID = 'one-forum-2027-diagnostic';


// Every country, named in the page language; the forum's three focus countries first.
const COUNTRY_CODES = 'AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR IO VG BN BG BF BI KH CM CA CV KY CF TD CL CN CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU KP MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RE RO RU RW WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TC TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ');
const PRIORITY_COUNTRIES = ['TN', 'LY', 'DZ'];

export function buildCountryOptions(locale) {
  let names = null;
  try { names = new Intl.DisplayNames([locale], { type: 'region' }); } catch { names = null; }
  const label = (code) => (names && names.of(code)) || code;
  const rest = COUNTRY_CODES
    .filter((code) => !PRIORITY_COUNTRIES.includes(code))
    .map((code) => ({ value: code, label: label(code) }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
  return [...PRIORITY_COUNTRIES.map((code) => ({ value: code, label: label(code) })), ...rest];
}

const COPY = {
  fr: {
    seoTitle: 'Diagnostic digital & IA — ONE Business Forum',
    seoDescription: 'Réservez un diagnostic digital et IA de 45 minutes, offert aux participants du ONE Business Forum.',
    eyebrow: 'ONE BUSINESS FORUM · 8 JANVIER 2027',
    title: 'Un outil digital qui marche, en quelques semaines.',
    lead: 'Je transforme un problème métier en outil concret, avec l’IA quand elle sert vraiment. Conception, design et développement réunis.',
    offerKicker: 'Étape 1 · 45 minutes',
    offerTitle: 'Diagnostic digital & IA',
    offerText: 'On passe en revue votre activité. Sous 48 h, vous recevez une page avec 3 pistes concrètes, classées par gain et par effort.',
    offerBadge: 'Offert aux participants du forum',
    sprintKicker: 'Étape 2 · 2 à 4 semaines',
    sprintTitle: 'Sprint outil',
    sprintText: 'Un outil qui fonctionne sur un problème précis : assistant client, tableau de bord, automatisation ou site.',
    proofTitle: 'Références',
    proofs: [
      { title: 'Portails publics & bancaires', text: 'Ministères et banque en Arabie saoudite, avec Wevioo × ENVNT.', href: '/fr/work' },
      { title: 'MHAF Meet', text: 'Réunions vidéo et rendez-vous, avec une équipe d’agents IA qui prend la parole.', href: 'https://meet.naiimbsili.com' },
      { title: 'MHAF Accessibility', text: 'Un widget qui rend un site utilisable par tous, en une ligne de code.', href: 'https://mhaf.naiimbsili.com' },
      { title: 'naiimbsili.com', text: 'Plateforme trilingue FR/EN/AR avec CMS, conçue et développée de A à Z.', href: '/fr' },
    ],
    form: {
      title: 'Réserver mon diagnostic',
      description: 'Laissez vos coordonnées, je vous écris sous 24 h pour fixer un créneau.',
      submit: 'Réserver mon diagnostic',
      submitting: 'Envoi…',
      successTitle: 'C’est noté.',
      successMessage: 'Merci. Je vous contacte sous 24 h pour fixer le diagnostic.',
      validation: 'Merci de compléter votre nom, e-mail et téléphone.',
      emailValidation: 'Merci d’indiquer une adresse e-mail valide.',
      name: 'Nom et prénom',
      email: 'E-mail',
      phone: 'Téléphone / WhatsApp',
      phonePlaceholder: '+216 …',
      company: 'Entreprise',
      companyPlaceholder: 'Nom de l’entreprise',
      country: 'Pays',
      countryPlaceholder: 'Tapez pour chercher : Tunisie, Libye…',
      message: 'Qu’est-ce qui vous fait perdre le plus de temps aujourd’hui ?',
      messagePlaceholder: 'Ex. : devis faits à la main, messages WhatsApp sans réponse…',
      privacy: 'Vos coordonnées servent uniquement à vous recontacter pour ce diagnostic.',
      privacyLink: 'Politique de confidentialité',
    },
  },
  ar: {
    seoTitle: 'تشخيص رقمي وذكاء اصطناعي — ONE Business Forum',
    seoDescription: 'احجز تشخيصاً رقمياً لمدة 45 دقيقة، مجاني لمشاركي ONE Business Forum.',
    eyebrow: 'ONE BUSINESS FORUM · 8 جانفي 2027',
    title: 'أداة رقمية تشتغل فعلاً، في بضعة أسابيع.',
    lead: 'أحوّل مشكلة عملية في شركتك إلى أداة ملموسة، وبالذكاء الاصطناعي حين يكون مفيداً. التحليل والتصميم والتطوير في يد واحدة.',
    offerKicker: 'الخطوة 1 · 45 دقيقة',
    offerTitle: 'تشخيص رقمي وذكاء اصطناعي',
    offerText: 'نراجع نشاطك معاً، وخلال 48 ساعة تصلك صفحة فيها 3 فرص عملية مرتّبة حسب الفائدة والجهد.',
    offerBadge: 'مجاني لمشاركي الملتقى',
    sprintKicker: 'الخطوة 2 · من 2 إلى 4 أسابيع',
    sprintTitle: 'إنجاز أداة',
    sprintText: 'أداة تشتغل على مشكلة محددة: مساعد للحرفاء، لوحة متابعة، أتمتة أو موقع.',
    proofTitle: 'مراجع',
    proofs: [
      { title: 'بوابات حكومية وبنكية', text: 'وزارات وبنك في السعودية، مع Wevioo × ENVNT.', href: '/ar/work' },
      { title: 'MHAF Meet', text: 'اجتماعات فيديو وحجز مواعيد، مع فريق وكلاء ذكاء اصطناعي يشارك في النقاش.', href: 'https://meet.naiimbsili.com' },
      { title: 'MHAF Accessibility', text: 'أداة تجعل أي موقع سهل الاستعمال للجميع، بسطر برمجي واحد.', href: 'https://mhaf.naiimbsili.com' },
      { title: 'naiimbsili.com', text: 'منصة بثلاث لغات مع نظام إدارة محتوى، مصمّمة ومطوّرة بالكامل.', href: '/ar' },
    ],
    form: {
      title: 'احجز تشخيصك',
      description: 'اترك معطياتك، وأتواصل معك خلال 24 ساعة لتحديد موعد.',
      submit: 'احجز تشخيصك',
      submitting: 'جارٍ الإرسال…',
      successTitle: 'تم التسجيل.',
      successMessage: 'شكراً. أتواصل معك خلال 24 ساعة لتحديد موعد التشخيص.',
      validation: 'يرجى إدخال الاسم والبريد الإلكتروني والهاتف.',
      emailValidation: 'يرجى إدخال بريد إلكتروني صحيح.',
      name: 'الاسم واللقب',
      email: 'البريد الإلكتروني',
      phone: 'الهاتف / واتساب',
      phonePlaceholder: '+216 …',
      company: 'الشركة',
      companyPlaceholder: 'اسم الشركة',
      country: 'البلد',
      countryPlaceholder: 'اكتب للبحث: تونس، ليبيا…',
      message: 'ما أكثر شيء يأخذ وقتك في العمل اليوم؟',
      messagePlaceholder: 'مثال: عروض أسعار يدوية، رسائل واتساب بلا رد…',
      privacy: 'تُستعمل معطياتك فقط للتواصل معك بخصوص هذا التشخيص.',
      privacyLink: 'سياسة الخصوصية',
    },
  },
};

export function getOneForumLocale(pathname) {
  return getLocaleFromPathname(pathname) === 'ar' ? 'ar' : 'fr';
}

export function buildOneForumFormConfig(locale) {
  const c = (COPY[locale] || COPY.fr).form;
  return {
    variant: 'custom',
    formId: ONE_FORUM_FORM_ID,
    title: c.title,
    description: c.description,
    submitLabel: c.submit,
    submittingLabel: c.submitting,
    successTitle: c.successTitle,
    successMessage: c.successMessage,
    validationMessage: c.validation,
    emailValidationMessage: c.emailValidation,
    submissionMode: 'lead',
    marketingConsent: false,
    showVariantBadge: false,
    fields: [
      { id: 'name', label: c.name, type: 'text', required: true },
      { id: 'email', label: c.email, type: 'email', placeholder: 'nom@entreprise.tn', required: true },
      { id: 'phone', label: c.phone, type: 'tel', placeholder: c.phonePlaceholder, required: true },
      { id: 'company', label: c.company, type: 'text', placeholder: c.companyPlaceholder, required: false },
      {
        id: 'country',
        label: c.country,
        type: 'select',
        searchable: true,
        placeholder: c.countryPlaceholder,
        required: false,
        options: buildCountryOptions(locale),
      },
      { id: 'message', label: c.message, type: 'textarea', placeholder: c.messagePlaceholder, rows: 3, required: false },
    ],
  };
}

export default function OneForumPage() {
  const location = useLocation();
  const locale = getOneForumLocale(location.pathname);
  const copy = COPY[locale];
  const isArabic = locale === 'ar';

  return (
    <MainLayout>
      <SEO
        title={copy.seoTitle}
        description={copy.seoDescription}
        canonical="/one-forum"
        robots="noindex, follow"
      />
      <main className="contact-page one-forum-page" dir={isArabic ? 'rtl' : 'ltr'} lang={locale}>
        <section className="contact-page__intro section-pad pb-0">
          <div className="container">
            <div className="contact-page__eyebrow eyebrow"><span></span>{copy.eyebrow}</div>
            <h1>{copy.title}</h1>
            <p>{copy.lead}</p>
          </div>
        </section>

        <section className="one-forum-page__offers">
          <div className="container">
            <div className="one-forum-page__offer one-forum-page__offer--primary">
              <div className="one-forum-page__kicker">{copy.offerKicker}</div>
              <h2>{copy.offerTitle}</h2>
              <p>{copy.offerText}</p>
              <span className="one-forum-page__badge">{copy.offerBadge}</span>
            </div>
            <div className="one-forum-page__offer">
              <div className="one-forum-page__kicker">{copy.sprintKicker}</div>
              <h2>{copy.sprintTitle}</h2>
              <p>{copy.sprintText}</p>
            </div>
          </div>
        </section>

        <CmsFormSection config={buildOneForumFormConfig(locale)} />
        <p className="one-forum-page__privacy">
          {copy.form.privacy} <a href="/privacy">{copy.form.privacyLink}</a>
        </p>

        <section className="one-forum-page__proofs section-pad pt-4">
          <div className="container">
            <h2>{copy.proofTitle}</h2>
            <div className="one-forum-page__proof-grid">
              {copy.proofs.map((proof) => (
                <a key={proof.title} className="one-forum-page__proof" href={proof.href}
                  {...(proof.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>
                  <strong>{proof.title}</strong>
                  <span>{proof.text}</span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>
    </MainLayout>
  );
}

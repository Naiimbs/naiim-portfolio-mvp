import React from 'react';
import { useTranslation } from 'react-i18next';
import MainLayout from '../layouts/MainLayout';
import SEO from '../components/common/SEO';

const CONTENT = {
  en: {
    title: 'Privacy Policy',
    updated: 'Last updated: 31 December 2026',
    intro: 'This policy explains what information this website collects, why it is used, and the choices available to visitors.',
    sections: [
      ['Information you provide', 'Free resources download directly: no name, email address or phone number is asked for. The site only counts the download, with the file name, the time and the campaign parameters. When you request the CV, the site collects your email address. A phone number is required on the contact form. A hashed network identifier may be used for a short time to prevent abuse.'],
      ['How information is used', 'Information is used to provide requested downloads, record download activity, protect public forms against abuse, and respond to messages. Your phone number is used to contact you about your request or your project. Marketing communications are optional and are sent only when you separately select the marketing-consent checkbox. Downloading a file does not require marketing consent.'],
      ['Analytics', 'Optional Microsoft Clarity analytics are loaded only after you choose to allow analytics. If enabled, Clarity may process interaction and device information to help understand website usability. Advertising storage is not enabled by this site. You can change your choice at any time using Privacy settings in the footer.'],
      ['Service providers and sharing', 'Website data is stored and processed using Supabase infrastructure. Information is not sold. Data may be processed by infrastructure providers only as needed to operate and secure the website.'],
      ['Retention and your choices', 'Information is retained only for the purposes described above and applicable operational or legal requirements. You may request access, correction or deletion of personal information, or withdraw marketing consent, by contacting the address below.'],
      ['Contact', 'For privacy questions or requests, contact hi@naiimbsili.com.'],
    ],
    settings: 'Privacy settings',
  },
  fr: {
    title: 'Politique de confidentialité',
    updated: 'Dernière mise à jour : 31 décembre 2026',
    intro: 'Cette politique explique quelles informations ce site collecte, pourquoi elles sont utilisées et quels choix sont proposés aux visiteurs.',
    sections: [
      ['Informations fournies', 'Les ressources gratuites se téléchargent directement : aucun nom, e-mail ou numéro de téléphone n’est demandé. Le site compte seulement le téléchargement, avec le nom du fichier, la date et les paramètres de campagne. Pour le CV, le site collecte votre adresse e-mail. Un numéro de téléphone est obligatoire dans le formulaire de contact. Un identifiant réseau haché peut être utilisé brièvement pour prévenir les abus.'],
      ['Utilisation des informations', 'Les informations servent à fournir les téléchargements demandés, enregistrer leur activité, protéger les formulaires publics contre les abus et répondre aux messages. Votre numéro de téléphone sert à vous contacter au sujet de votre demande ou de votre projet. Les communications marketing sont facultatives et ne sont activées que si vous cochez séparément la case de consentement. Le téléchargement ne dépend pas de ce consentement.'],
      ['Statistiques', 'Microsoft Clarity, lorsqu’il est configuré, n’est chargé qu’après votre accord aux statistiques. Il peut traiter des informations relatives aux interactions et à l’appareil afin de comprendre l’utilisation du site. Le stockage publicitaire n’est pas activé par ce site. Vous pouvez modifier votre choix via les paramètres de confidentialité dans le pied de page.'],
      ['Prestataires et partage', 'Les données du site sont stockées et traitées à l’aide de l’infrastructure Supabase. Les informations ne sont pas vendues. Elles peuvent être traitées par les prestataires techniques uniquement pour faire fonctionner et sécuriser le site.'],
      ['Conservation et vos choix', 'Les informations sont conservées uniquement pour les finalités décrites et selon les exigences opérationnelles ou légales applicables. Vous pouvez demander l’accès, la rectification ou la suppression de vos données, ou retirer votre consentement marketing, en contactant l’adresse ci-dessous.'],
      ['Contact', 'Pour toute question ou demande relative à la confidentialité : hi@naiimbsili.com.'],
    ],
    settings: 'Paramètres de confidentialité',
  },
  ar: {
    title: 'سياسة الخصوصية',
    updated: 'آخر تحيين: 31 ديسمبر 2026',
    intro: 'توضح هذه السياسة المعلومات التي يجمعها الموقع، وأسباب استعمالها، والخيارات المتاحة للزائر.',
    sections: [
      ['المعلومات التي تقدمها', 'الموارد المجانية تُحمّل مباشرة: لا نطلب اسمًا ولا بريدًا إلكترونيًا ولا رقم هاتف. يكتفي الموقع بعدّ التحميل مع اسم الملف والتاريخ ومعطيات الحملة. عند طلب السيرة الذاتية، يجمع الموقع بريدك الإلكتروني. رقم الهاتف إجباري في نموذج التواصل. وقد يُستعمل معرّف شبكة مُشفّر لمدة قصيرة للحد من إساءة الاستخدام.'],
      ['كيفية استعمال المعلومات', 'تُستعمل المعلومات لتوفير الملفات المطلوبة وتسجيل عمليات التحميل وحماية النماذج من إساءة الاستخدام والرد على الرسائل. يُستعمل رقم هاتفك للاتصال بك بخصوص طلبك أو مشروعك. الموافقة على الرسائل التسويقية اختيارية ومنفصلة، ولا يتم تفعيلها إلا إذا اخترت خانة الموافقة بنفسك. تحميل الملف لا يتطلب الموافقة التسويقية.'],
      ['التحليلات', 'لا يتم تحميل أدوات Microsoft Clarity الاختيارية إلا بعد موافقتك على التحليلات. وعند تفعيلها، قد تعالج معلومات حول التفاعل والجهاز لفهم طريقة استعمال الموقع. لا يفعّل الموقع تخزين بيانات الإعلانات. يمكنك تغيير اختيارك في أي وقت من إعدادات الخصوصية أسفل الموقع.'],
      ['مزودو الخدمات ومشاركة البيانات', 'تُخزّن بيانات الموقع وتُعالج باستعمال البنية التحتية لـ Supabase. لا يتم بيع المعلومات. وقد تعالجها الجهات التقنية المزودة للخدمة بالقدر اللازم لتشغيل الموقع وحمايته.'],
      ['مدة الاحتفاظ وحقوقك', 'يتم الاحتفاظ بالمعلومات للمدة اللازمة للأغراض المذكورة والمتطلبات التشغيلية أو القانونية المعمول بها. يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها، كما يمكنك سحب الموافقة التسويقية، عبر التواصل معنا على العنوان أدناه.'],
      ['التواصل', 'لأي استفسار أو طلب متعلق بالخصوصية: hi@naiimbsili.com.'],
    ],
    settings: 'إعدادات الخصوصية',
  },
};

export default function PrivacyPolicyPage() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith('fr') ? 'fr' : (i18n.language?.startsWith('ar') ? 'ar' : 'en');
  const content = CONTENT[lang];

  return (
    <MainLayout>
      <SEO
        title={content.title}
        description={content.intro}
        canonical="/privacy"
        robots="index, follow"
      />
      <section className="section-padding">
        <div className="container" style={{ maxWidth: '900px' }}>
          <p className="text-uppercase small fw-semibold text-success mb-2">NAÏM BSILI</p>
          <h1 className="display-5 fw-bold mb-2">{content.title}</h1>
          <p className="text-secondary small mb-4">{content.updated}</p>
          <p className="lead mb-5">{content.intro}</p>
          {content.sections.map(([heading, body]) => (
            <section key={heading} className="mb-4">
              <h2 className="h4 fw-bold mb-2">{heading}</h2>
              <p className="text-secondary" style={{ lineHeight: 1.8 }}>{body}</p>
            </section>
          ))}
          <button
            type="button"
            className="btn btn-outline-secondary rounded-pill px-4 mt-2"
            onClick={() => window.dispatchEvent(new Event('open-privacy-preferences'))}
          >
            {content.settings}
          </button>
        </div>
      </section>
    </MainLayout>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import '../../styles/recommendations-redesign.css';

const DEFAULT_RECOMMENDATIONS = [
  {
    id: 'ahmed-darwish',
    name: 'Ahmed Y. Darwish',
    role: 'UI Team Lead',
    company: 'ENVNT',
    relationship: 'Managed Naiim directly',
    date: 'December 7, 2026',
    initials: 'AD',
    featured: false,
    linkedinUrl: '',
    quote: "I had the pleasure to work with Naiim. One of his greatest strengths is that he works as both a UX designer and a UI developer. He can think through a user flow, design the interface, and build it himself. That combination helps him carry the intent behind a design all the way into the experience people actually use.\n\nI also appreciate the judgment Naiim brings to AI tools and vibe coding. He uses them to explore ideas quickly, but he doesn't stop at prototypes. He's applied those skills to building commercial products, bringing the same attention to usability that he brings to his design work.\n\nAs his team lead, I valued how he asked thoughtful questions, listened to feedback, followed through on his commitments, and his exponential development through period we worked together. I'd gladly work with Naiim again and recommend him to any team looking for someone who can both design and build a product."
  },
  {
    id: 'mina-kamal',
    name: 'Mina Kamal',
    role: 'Software Development & Project Management · Digital Transformation · PMP® · ISTQB® CTFL · MBA',
    company: '',
    relationship: 'Managed Naiim directly',
    date: 'December 17, 2026',
    initials: 'MK',
    linkedinUrl: '',
    quote: "I worked with Naiim on a project for stc bank, and he made complex flows simple and intuitive. Naiim communicated clearly, delivered clean designs on time, and made our whole team's job easier. I highly recommend him."
  },
  {
    id: 'omar-salah',
    name: 'Omar Salah',
    role: 'Sr. Manager, Technology · OutSystems Expert & PSM Certified',
    company: 'ENVNT',
    relationship: 'Managed Naiim directly',
    date: 'December 16, 2026',
    initials: 'OS',
    linkedinUrl: '',
    quote: "Naiim is absolutely knowledgeable, smart designer and willing to face new challenges without hesitation.\nHis commitment and dedication helped the team and the project to achieve its goal and target with minimal effort with great impact."
  },
  {
    id: 'nada-hany',
    name: 'Nada Hany',
    role: 'Project Manager · Risk Management',
    company: 'ENVNT',
    relationship: 'Worked on the same team',
    date: 'December 15, 2026',
    initials: 'NH',
    linkedinUrl: '',
    quote: "I had the pleasure of working with Naiim. One of his strengths is working as both a UI and UX engineer. I recommend him."
  },
  {
    id: 'tamer-ahmed',
    name: 'Tamer Ahmed',
    role: 'Solutions Architect',
    company: 'Artificial Intelligence · Cloud · Platform Engineering',
    relationship: 'Managed Naiim directly',
    date: 'December 7, 2026',
    initials: 'TA',
    linkedinUrl: '',
    quote: "It was a real pleasure working with Naiim at ENVNT.\n\nHe has a great eye for UX/UI and a natural ability to turn business needs into user-friendly and engaging experiences.\n\nWhat I appreciated most was his collaborative spirit, flexibility, and willingness to always find the best way forward. He was great to work with, both professionally and personally.\n\nI truly enjoyed our collaboration and wish him all the best in his next chapter!"
  },
  {
    id: 'azmi-bsili',
    name: 'Azmi Bsili',
    role: 'AI Engineer & Senior Fullstack Developer',
    company: 'AI Agents · RAG · LLM Production',
    relationship: 'Worked on the same team',
    date: 'June 9, 2026',
    initials: 'AB',
    linkedinUrl: '',
    quote: "I highly recommend Naiim. Having worked alongside him, I've seen his ability to combine creative thinking, strong UX/UI skills, and hands-on technical execution to turn ideas into meaningful digital products.\n\nWhat makes Naiim stand out is his multidisciplinary mindset. He doesn't approach design as just a visual exercise; he thinks about the problem, understands the users and business needs, explores possible solutions, and gets involved in bringing those solutions to life.\n\nHe has a genuine passion for technology and continuous learning, particularly in AI-powered product development, low-code platforms, and modern ways of building software. He's not afraid to experiment with new tools and approaches, but always keeps usability and the actual value of the product in mind.\n\nBeyond his technical abilities, Naiim brings curiosity, initiative, adaptability, and a strong sense of ownership. He is someone who looks beyond the assigned task, challenges assumptions, and constantly seeks better ways to build and improve things.\n\nI believe his combination of product thinking, design expertise, and engineering mindset makes him a valuable asset to any team looking to create thoughtful, user-centered digital products.",
  }  ,
  {
    id: 'iheb-maatali-riahi',
    name: 'Iheb Maatali Riahi',
    role: 'Senior OutSystems Developer · O11 & ODC Associate Certified · Reactive Web & Mobile Specialist · OutSystems Tech Lead · IT Solutions Architect · Digital Solutions Consultant · Full-Stack Web Developer',
    company: '',
    relationship: 'Worked on the same team',
    date: 'December 12, 2026',
    initials: 'IM',
    featured: true,
    linkedinUrl: '',
    quote: "I had the pleasure of working with Naiim Bsili and can confidently say that he is an outstanding UI/UX Designer.\n\nNaiim combines strong design skills, creativity, and a deep understanding of user needs. His ability to transform ideas into intuitive, user-friendly experiences, along with his attention to detail and collaborative mindset, makes him a valuable asset to any team.\n\nIt was a pleasure working alongside him, and I highly recommend him for any Senior UI/UX Designer opportunity.\n\nWishing him continued success in his career!"
  }
];

const QUOTE_TRANSLATIONS = {
  'mina-kamal': {
    fr: "J’ai travaillé avec Naiim sur un projet pour stc bank, et il a rendu des parcours complexes simples et intuitifs. Naiim communiquait clairement, livrait des maquettes soignées dans les délais et a facilité le travail de toute notre équipe. Je le recommande vivement.",
    ar: "عملت مع نعيم على مشروع لصالح stc bank، وقد جعل المسارات المعقّدة بسيطة وسهلة الفهم. كان نعيم يتواصل بوضوح، ويسلّم تصاميم متقنة في الوقت المحدد، وسهّل عمل الفريق بأكمله. أوصي به بشدة."
  },
  'omar-salah': {
    fr: "Naiim est un designer brillant et très compétent, prêt à relever de nouveaux défis sans hésiter.\nSon engagement et son dévouement ont aidé l’équipe et le projet à atteindre leurs objectifs avec un effort minimal et un impact important.",
    ar: "نعيم مصمم ذكي وواسع المعرفة، ومستعد لمواجهة التحديات الجديدة دون تردد.\nساعد التزامه وتفانيه الفريق والمشروع على تحقيق الأهداف المرجوّة بأقل جهد وبأثر كبير."
  },
  'nada-hany': {
    fr: "J’ai eu le plaisir de travailler avec Naiim. L’une de ses forces est de travailler à la fois comme ingénieur UI et UX. Je le recommande.",
    ar: "سعدت بالعمل مع نعيم، ومن أبرز نقاط قوته أنه يعمل مهندسًا في UI وUX معًا. أوصي به."
  },
  'ahmed-darwish': {
    fr: "J’ai eu le plaisir de travailler avec Naiim. L’une de ses plus grandes forces est sa capacité à combiner les rôles de designer UX et de développeur UI. Il sait réfléchir à un parcours utilisateur, concevoir l’interface et la développer lui-même. Cette combinaison lui permet de préserver l’intention du design jusqu’à l’expérience réellement utilisée.\n\nJ’apprécie également son discernement dans l’utilisation des outils d’IA et du vibe coding. Il les utilise pour explorer rapidement des idées, sans s’arrêter aux prototypes. Il a appliqué ces compétences à la création de produits commerciaux, avec la même attention à l’utilisabilité que dans son travail de design.\n\nEn tant que responsable d’équipe, j’ai apprécié ses questions pertinentes, son écoute des retours, sa fiabilité dans ses engagements et sa progression remarquable durant notre collaboration. Je retravaillerais volontiers avec Naiim et le recommande à toute équipe recherchant quelqu’un capable de concevoir et de construire un produit.",
    ar: "سعدت بالعمل مع نعيم. ومن أبرز نقاط قوته قدرته على الجمع بين تصميم تجربة المستخدم وتطوير واجهات المستخدم. فهو قادر على التفكير في مسار المستخدم، وتصميم الواجهة، ثم تنفيذها بنفسه. وهذا التكامل يساعده على الحفاظ على الهدف من التصميم حتى وصوله إلى التجربة التي يستخدمها الناس فعلياً.\n\nكما أقدّر حسن توظيفه لأدوات الذكاء الاصطناعي وأساليب Vibe Coding. فهو يستخدمها لاستكشاف الأفكار بسرعة، لكنه لا يتوقف عند النماذج الأولية، بل طبّق هذه المهارات في بناء منتجات تجارية، مع الحفاظ على اهتمامه بسهولة الاستخدام.\n\nبصفتي قائد فريقه، قدّرت أسئلته المدروسة، واستماعه للملاحظات، والتزامه بما يتعهد به، والتطور الكبير الذي أحرزه خلال فترة عملنا معاً. يسعدني العمل معه مجدداً، وأوصي به لأي فريق يبحث عن شخص قادر على تصميم المنتج وبنائه."
  },
  'tamer-ahmed': {
    fr: "Ce fut un réel plaisir de travailler avec Naiim chez ENVNT.\n\nIl a un excellent sens de l’UX/UI et une capacité naturelle à transformer les besoins métier en expériences conviviales et engageantes.\n\nCe que j’ai particulièrement apprécié, c’est son esprit collaboratif, sa flexibilité et sa volonté de toujours trouver la meilleure voie à suivre. Travailler avec lui a été très agréable, tant sur le plan professionnel que personnel.\n\nJ’ai sincèrement apprécié notre collaboration et lui souhaite beaucoup de réussite pour la suite !",
    ar: "كان العمل مع نعيم في ENVNT تجربة ممتعة حقاً.\n\nلديه حسّ مميز في UX/UI وقدرة طبيعية على تحويل احتياجات الأعمال إلى تجارب سهلة الاستخدام وجذابة.\n\nأكثر ما قدّرته فيه هو روحه التعاونية، ومرونته، واستعداده الدائم للبحث عن أفضل طريقة للمضي قدماً. كان العمل معه ممتعاً على المستويين المهني والشخصي.\n\nاستمتعت كثيراً بتعاوننا، وأتمنى له كل التوفيق في مرحلته القادمة!"
  },
  'iheb-maatali-riahi': {
    fr: "J’ai eu le plaisir de travailler avec Naiim Bsili et je peux affirmer sans hésitation qu’il est un excellent designer UI/UX.\n\nNaiim associe de solides compétences en design, de la créativité et une compréhension approfondie des besoins des utilisateurs. Sa capacité à transformer des idées en expériences intuitives et faciles à utiliser, ainsi que son souci du détail et son esprit collaboratif, font de lui un atout précieux pour toute équipe.\n\nCe fut un plaisir de travailler à ses côtés et je le recommande vivement pour tout poste de Senior UI/UX Designer.\n\nJe lui souhaite beaucoup de réussite pour la suite de sa carrière !",
    ar: "سعدت بالعمل مع نعيم بصيلي، ويمكنني القول بثقة إنه مصمم UI/UX متميز.\n\nيجمع نعيم بين مهارات التصميم القوية والإبداع والفهم العميق لاحتياجات المستخدمين. وتجعله قدرته على تحويل الأفكار إلى تجارب سهلة الاستخدام وبديهية، إلى جانب اهتمامه بالتفاصيل وروحه التعاونية، إضافة قيّمة لأي فريق.\n\nكان العمل إلى جانبه تجربة ممتعة، وأوصي به بشدة لأي فرصة مهنية في مجال تصميم UI/UX بمستوى Senior.\n\nأتمنى له دوام النجاح والتوفيق في مسيرته المهنية!"
  },
  'azmi-bsili': {
    fr: "Je recommande Naiim sans hésitation. Ayant travaillé à ses côtés, j’ai pu constater sa capacité à associer créativité, solides compétences UX/UI et mise en œuvre technique pour transformer des idées en produits numériques utiles.\n\nCe qui distingue Naiim, c’est son approche pluridisciplinaire. Pour lui, le design ne se limite pas à l’esthétique : il cherche à comprendre le problème, les utilisateurs et les besoins métier, explore différentes solutions et participe concrètement à leur réalisation.\n\nIl est animé par une réelle passion pour la technologie et l’apprentissage continu, notamment dans le développement de produits assisté par l’IA, les plateformes low-code et les nouvelles méthodes de développement logiciel. Il aime expérimenter, tout en gardant l’utilisabilité et la valeur réelle du produit au centre de ses décisions.\n\nAu-delà de ses compétences techniques, Naiim fait preuve de curiosité, d’initiative, d’adaptabilité et d’un grand sens des responsabilités. Il voit au-delà de la tâche confiée, remet les idées en question et cherche constamment à améliorer les choses.\n\nJe suis convaincu que cette combinaison de vision produit, d’expertise en design et de sensibilité technique fait de lui un atout précieux pour toute équipe qui souhaite créer des produits numériques réfléchis et centrés sur l’utilisateur.",
    ar: "أوصي بنعيم دون تردد. فمن خلال العمل إلى جانبه، لمست قدرته على الجمع بين التفكير الإبداعي ومهارات UX/UI القوية والتنفيذ التقني العملي لتحويل الأفكار إلى منتجات رقمية ذات قيمة.\n\nما يميّز نعيم هو تفكيره متعدد التخصصات. فهو لا يتعامل مع التصميم باعتباره مجرد مظهر بصري؛ بل يسعى إلى فهم المشكلة والمستخدمين واحتياجات الأعمال، واستكشاف الحلول الممكنة، والمشاركة الفعلية في تحويلها إلى واقع.\n\nلديه شغف حقيقي بالتكنولوجيا والتعلم المستمر، خاصة في بناء المنتجات المدعومة بالذكاء الاصطناعي، ومنصات Low-Code، والأساليب الحديثة لتطوير البرمجيات. لا يتردد في تجربة الأدوات والأساليب الجديدة، مع إبقاء سهولة الاستخدام والقيمة الفعلية للمنتج في صلب اهتمامه.\n\nوإلى جانب قدراته التقنية، يتميز نعيم بالفضول والمبادرة والمرونة وروح المسؤولية. فهو لا يكتفي بالمهمة المسندة إليه، بل يتحدى الافتراضات ويبحث باستمرار عن طرق أفضل للبناء والتحسين.\n\nأؤمن أن الجمع بين تفكيره في المنتجات وخبرته في التصميم وعقليته الهندسية يجعله إضافة قيّمة لأي فريق يسعى إلى بناء منتجات رقمية مدروسة ومتمحورة حول المستخدم."
  }
};

const COPY = {
  en: {
    eyebrow: 'A few words from the people',
    title: 'Good work leaves a trace.',
    intro: 'A collection of perspectives from people I have worked with, learned from, and built alongside.',
    read: 'Read the full note',
    close: 'Close note',
    verified: 'LinkedIn recommendation',
    proposed: 'Proposed copy · awaiting approval',
    from: 'A message from',
    count: 'recommendations',
    footer: 'More voices will find their place here.',
    featured: 'Featured recommendation',
    sameTeam: 'Worked on the same team',
    managedDirectly: 'Managed Naiim directly',
    previous: 'Previous recommendation',
    next: 'Next recommendation',
    swipeHint: 'Swipe or use the arrows to browse'
  },
  fr: {
    eyebrow: 'Quelques mots de celles et ceux',
    title: 'Le travail laisse une empreinte.',
    intro: 'Des regards de personnes avec qui j’ai travaillé, appris et construit.',
    read: 'Lire le témoignage',
    close: 'Fermer',
    verified: 'Recommandation LinkedIn',
    proposed: 'Texte proposé · en attente de validation',
    from: 'Un message de',
    count: 'recommandations',
    footer: 'D’autres voix trouveront leur place ici.',
    featured: 'Recommandation à la une',
    sameTeam: 'A travaillé dans la même équipe',
    managedDirectly: 'A dirigé directement le travail de Naiim',
    previous: 'Recommandation précédente',
    next: 'Recommandation suivante',
    swipeHint: 'Faites glisser ou utilisez les flèches'
  },
  ar: {
    eyebrow: 'كلمات من أشخاص شاركتهم العمل',
    title: 'الأثر الطيب يبقى.',
    intro: 'آراء أشخاص عملت معهم، وتعلمت منهم، وشاركتهم بناء منتجات وتجارب رقمية.',
    read: 'اقرأ التوصية كاملة',
    close: 'إغلاق',
    verified: 'توصية على LinkedIn',
    proposed: 'صياغة مقترحة · في انتظار الموافقة',
    from: 'رسالة من',
    count: 'توصيات',
    footer: 'وستجد هنا مساحة لأصوات جديدة.',
    featured: 'توصية مميزة',
    sameTeam: 'عملنا ضمن الفريق نفسه',
    managedDirectly: 'كان مسؤولًا عن عملي مباشرةً',
    previous: 'التوصية السابقة',
    next: 'التوصية التالية',
    swipeHint: 'اسحب أو استخدم السهمين للتنقل'
  }
};

function getInitials(name, fallback = 'NB') {
  return String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || fallback;
}

function getLocalizedQuote(item, lang) {
  if (!item) return '';
  if (item.translations?.[lang]) return item.translations[lang];

  const translationEntry = QUOTE_TRANSLATIONS[item.id]
    || DEFAULT_RECOMMENDATIONS.find((recommendation) => (
      String(recommendation.name || '').trim().toLowerCase() === String(item.name || '').trim().toLowerCase()
    )) && QUOTE_TRANSLATIONS[DEFAULT_RECOMMENDATIONS.find((recommendation) => (
      String(recommendation.name || '').trim().toLowerCase() === String(item.name || '').trim().toLowerCase()
    )).id];

  return translationEntry?.[lang] || item.quote || '';
}

export default function HomeRecommendationsSection({ config = {} }) {
  const { i18n } = useTranslation();
  const lang = String(i18n?.language || 'en').slice(0, 2);
  const copy = COPY[lang] || COPY.en;
  const configuredRecommendations = Array.isArray(config.recommendations)
    ? config.recommendations.filter((item) => item && item.isVisible !== false)
    : [];
  const hasIheb = configuredRecommendations.some((item) => item.id === 'iheb-maatali-riahi');
  const recommendations = configuredRecommendations.length
    ? [...configuredRecommendations, ...(hasIheb ? [] : [DEFAULT_RECOMMENDATIONS.find((item) => item.id === 'iheb-maatali-riahi')])]
    : DEFAULT_RECOMMENDATIONS;
  const initialFeaturedIndex = Math.max(0, recommendations.findIndex((item) => item.id === 'iheb-maatali-riahi' || item.featured));
  const [featuredIndex, setFeaturedIndex] = useState(initialFeaturedIndex);
  const [active, setActive] = useState(null);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartX = useRef(null);
  const carouselRef = useRef(null);
  const dialogRef = useRef(null);
  const dialogCloseRef = useRef(null);
  const dialogOpenerRef = useRef(null);
  const safeFeaturedIndex = recommendations.length ? featuredIndex % recommendations.length : 0;
  const featuredRecommendation = recommendations[safeFeaturedIndex];
  const sideCount = Math.min(2, Math.floor((recommendations.length - 1) / 2));
  const leftRecommendations = Array.from({ length: sideCount }, (_, index) => recommendations[(safeFeaturedIndex - sideCount + index + recommendations.length) % recommendations.length]);
  const rightRecommendations = Array.from({ length: Math.min(2, recommendations.length - 1 - sideCount) }, (_, index) => recommendations[(safeFeaturedIndex + index + 1) % recommendations.length]);
  const goToPreviousRecommendation = () => {
    setFeaturedIndex((current) => (current - 1 + recommendations.length) % recommendations.length);
  };
  const goToNextRecommendation = () => {
    setFeaturedIndex((current) => (current + 1) % recommendations.length);
  };

  useEffect(() => {
    if (active || isCarouselPaused || recommendations.length < 2) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (window.matchMedia?.('(max-width: 767.98px)').matches) return undefined;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setFeaturedIndex((current) => (current + 1) % recommendations.length);
      }
    }, 5200);

    return () => window.clearInterval(intervalId);
  }, [active, isCarouselPaused, recommendations.length]);

  useEffect(() => {
    if (!active) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogCloseRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setActive(null);
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      dialogOpenerRef.current?.focus();
    };
  }, [active]);

  const renderRecommendationCard = (item, index, isFeature = false) => {
    const name = item.name || 'A colleague';
    const role = [item.role, item.company].filter(Boolean).join(' · ');
    const quote = String(getLocalizedQuote(item, lang));
    const previewLimit = isFeature ? 420 : 190;
    const preview = quote.length > previewLimit ? `${quote.slice(0, previewLimit).trim()}…` : quote;
    return (
      <article className={`recommendation-card ${isFeature ? 'is-featured recommendation-feature-card' : 'recommendation-side-card'}`} key={item.id || name}>
        <div className="recommendation-card-top">
          <span className="recommendation-index">0{index + 1}</span>
          <span className="recommendation-mark" aria-hidden="true">“</span>
          <span className={`recommendation-source ${item.proposed ? 'is-proposed' : ''}`}>{item.proposed ? copy.proposed : <><i className="bi bi-linkedin" /> LinkedIn</>}</span>
        </div>
        {isFeature && <span className="recommendation-feature-label">{copy.featured}</span>}
        <p className="recommendation-preview">{preview}</p>
        <div className="recommendation-card-bottom">
          <div className="recommendation-person">
            <span className={`recommendation-avatar ${isFeature ? 'is-feature-avatar' : ''}`}>{item.initials || getInitials(name)}</span>
            <span className="recommendation-person-copy">
              <strong>{name}</strong>
              <small>{role}</small>
            </span>
          </div>
          <button
            type="button"
            className="recommendation-open"
            onClick={(event) => {
              dialogOpenerRef.current = event.currentTarget;
              setActive(item);
            }}
            aria-label={`${copy.read}: ${name}`}
            disabled={!isFeature}
          >
            <span>{copy.read}</span><i className="bi bi-arrow-up-right" />
          </button>
        </div>
      </article>
    );
  };

  const localizedQuote = active ? getLocalizedQuote(active, lang) : '';
  const activeRelationship = active?.relationship === 'Worked on the same team'
    ? copy.sameTeam
    : active?.relationship === 'Managed Naiim directly'
      ? copy.managedDirectly
      : active?.relationship;
  const paragraphs = String(localizedQuote).split(/\n\s*\n/).filter(Boolean);

  return (
    <section className="section-pad home-recommendations" id="recommendations" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="container">
        <div className="recommendations-heading">
          <div>
            
            <h2>{copy.title}</h2>
            <p>{copy.intro}</p>
          </div>
          <div className="recommendations-count" aria-label={`${recommendations.length} ${copy.count}`}>
            <strong>{String(recommendations.length).padStart(2, '0')}</strong>
            <span>{copy.count}</span>
          </div>
        </div>

        <div
          ref={carouselRef}
          className={`recommendations-carousel${isDragging ? ' is-dragging' : ''}`}
          aria-roledescription="carousel"
          aria-label={copy.title}
          onMouseEnter={() => setIsCarouselPaused(true)}
          onMouseLeave={() => setIsCarouselPaused(false)}
          onFocusCapture={() => setIsCarouselPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsCarouselPaused(false);
          }}
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            touchStartX.current = event.clientX;
            setIsDragging(true);
            setIsCarouselPaused(true);
            event.currentTarget.setPointerCapture?.(event.pointerId);
            if (carouselRef.current) carouselRef.current.style.setProperty('--drag-rotation', '0deg');
          }}
          onPointerMove={(event) => {
            if (touchStartX.current === null || !carouselRef.current) return;
            const deltaX = event.clientX - touchStartX.current;
            carouselRef.current.style.setProperty('--drag-rotation', `${-deltaX * 0.22}deg`);
          }}
          onPointerUp={(event) => {
            const startX = touchStartX.current;
            const deltaX = startX === null ? 0 : event.clientX - startX;
            if (Math.abs(deltaX) > 42) {
              const isRtl = lang === 'ar';
              const direction = ((deltaX < 0) !== isRtl) ? 'next' : 'previous';
              if (direction === 'next') goToNextRecommendation();
              else goToPreviousRecommendation();
            }
            touchStartX.current = null;
            setIsDragging(false);
            if (carouselRef.current) carouselRef.current.style.setProperty('--drag-rotation', '0deg');
            setIsCarouselPaused(false);
            if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
          }}
          onPointerCancel={() => {
            touchStartX.current = null;
            setIsDragging(false);
            if (carouselRef.current) carouselRef.current.style.setProperty('--drag-rotation', '0deg');
            setIsCarouselPaused(false);
          }}
        >
          <p className="recommendations-swipe-hint"><i className="bi bi-arrow-left-right" aria-hidden="true" />{copy.swipeHint}</p>
          <div
            className="recommendations-orbit-scene"
            style={{ '--orbit-rotation': `${-(safeFeaturedIndex * 360 / recommendations.length)}deg` }}
            aria-live="polite"
          >
            <div className="recommendations-orbit" style={{ '--orbit-count': recommendations.length }}>
              {recommendations.map((item, index) => (
                <div
                  className={`recommendation-orbit-item${index === safeFeaturedIndex ? ' is-front' : ''}`}
                  key={item.id || item.name || index}
                  style={{
                    '--card-angle': `${index * 360 / recommendations.length}deg`,
                    '--card-facing-angle': `${-index * 360 / recommendations.length * 0.45}deg`
                  }}
                  aria-hidden={index !== safeFeaturedIndex}
                >
                  {renderRecommendationCard(item, index, index === safeFeaturedIndex)}
                </div>
              ))}
            </div>
          </div>
          {recommendations.length > 1 && (
            <div className="recommendations-carousel-controls">
              <button type="button" onClick={goToPreviousRecommendation} aria-label={copy.previous}><i className="bi bi-arrow-left" /></button>
              <span className="recommendations-carousel-progress">{String(safeFeaturedIndex + 1).padStart(2, '0')} <span /> {String(recommendations.length).padStart(2, '0')}</span>
              <button type="button" onClick={goToNextRecommendation} aria-label={copy.next}><i className="bi bi-arrow-right" /></button>
            </div>
          )}
        </div>
        <p className="recommendations-footnote"><span />{copy.footer}</p>
      </div>

      {active && (
        <div className="recommendation-dialog-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setActive(null);
        }}>
          <section ref={dialogRef} className="recommendation-dialog" role="dialog" aria-modal="true" aria-labelledby="recommendation-dialog-title">
            <header className="recommendation-dialog-header">
              <div className="recommendation-dialog-person">
                <span className="recommendation-avatar is-large">{active.initials || getInitials(active.name)}</span>
                <span>
                  <strong id="recommendation-dialog-title">{active.name}</strong>
                  <small>{[active.role, active.company].filter(Boolean).join(' · ')}</small>
                </span>
              </div>
              <button ref={dialogCloseRef} type="button" className="recommendation-dialog-close" onClick={() => setActive(null)} aria-label={copy.close}>
                <i className="bi bi-x-lg" />
              </button>
            </header>
            <div className="recommendation-dialog-meta">
              <span><><i className="bi bi-linkedin" /> {copy.verified}</></span>
              {activeRelationship && <span>{activeRelationship}</span>}
              {active.date && <time>{active.date}</time>}
            </div>
            <div className="recommendation-chat">
              <div className="recommendation-chat-label">{copy.from} {active.name}</div>
              <div className="recommendation-message">
                {paragraphs.map((paragraph, index) => <p key={index} style={{ '--message-index': index }}>{paragraph}</p>)}
                <span className="recommendation-message-time">{active.date || ''}</span>
              </div>
            </div>
            <footer className="recommendation-dialog-footer">
              {active.linkedinUrl ? <a href={active.linkedinUrl} target="_blank" rel="noreferrer"><i className="bi bi-linkedin" /> View on LinkedIn <i className="bi bi-arrow-up-right" /></a> : <span>{copy.verified}</span>}
              <button type="button" onClick={() => setActive(null)}>{copy.close}</button>
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}

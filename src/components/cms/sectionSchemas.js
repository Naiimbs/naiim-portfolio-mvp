/**
 * Section Configuration Schemas, Validation & Type Registry for Site-Wide Visual CMS.
 *
 * Centralized Single Source of Truth for Page Builder Section Types.
 */

import { HERO_DEFAULTS } from '../hero/heroDefaults';
import BEAUX_ARTS_STORY from '../../data/beauxArtsStory.json';
import { normalizeLearningModule, validateLearningModule } from '../../utils/learningExperience';

const HOME_BLOCK = (type, label, icon, description) => ({
  type,
  label,
  category: 'HOME',
  icon,
  description,
  // Composite blocks render the real live component; no per-field editor yet.
  hasEditor: false,
  defaultConfig: {},
  validate: () => ({ valid: true, errors: [], advisories: [] }),
});

export const PAGE_SECTION_TYPES = {
  // ---- Composite homepage blocks (render the real live components) ----
  home_hero: {
    type: 'home_hero',
    label: 'Home · Hero',
    category: 'HOME',
    icon: 'bi-stars',
    description: 'Homepage hero — editable headline, lead, CTAs and "currently building" list. The motion/portrait visual stays fixed.',
    hasEditor: true,
    defaultConfig: JSON.parse(JSON.stringify(HERO_DEFAULTS)),
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      const lines = Array.isArray(cfg.titleLines) ? cfg.titleLines.filter((l) => String(l || '').trim()) : [];
      if (lines.length === 0) errors.push('Hero needs at least one title line.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  selected_work: HOME_BLOCK('selected_work', 'Home · Selected Work', 'bi-grid-3x3-gap', 'Homepage "Selected Work" showcase, rendered from the live component.'),
  home_recommendations: {
    type: 'home_recommendations',
    label: 'Home · Recommendations',
    category: 'HOME',
    icon: 'bi-chat-quote',
    description: 'Expandable recommendations with animated reading view. Configure a growing recommendations list.',
    hasEditor: true,
    defaultConfig: { recommendations: [] },
    validate: (cfg = {}) => {
      const errors = [];
      if (cfg.recommendations !== undefined && !Array.isArray(cfg.recommendations)) errors.push('Recommendations must be an array of recommendation objects.');
      return { valid: errors.length === 0, errors, advisories: [] };
    },
  },
  case_studies_strip: HOME_BLOCK('case_studies_strip', 'Home · Case Studies Strip', 'bi-collection', 'Homepage case-studies strip, rendered from the live component.'),
  copilot_career: HOME_BLOCK('copilot_career', 'Home · Career', 'bi-stars', 'Homepage career card; the Naïm Copilot widget is hidden unless showCopilot is explicitly enabled.'),
  lab: HOME_BLOCK('lab', 'Home · Lab', 'bi-beaker', 'Homepage "Lab" section, rendered from the live component.'),
  home_about: HOME_BLOCK('home_about', 'Home · About', 'bi-person-badge', 'Homepage About section, rendered from the live component.'),
  home_contact: HOME_BLOCK('home_contact', 'Home · Contact', 'bi-envelope-heart', 'Homepage contact section, rendered from the live component.'),
  work_catalog: {
    type: 'work_catalog',
    label: 'Work · Catalog',
    category: 'WORK',
    icon: 'bi-collection',
    description: 'The /work catalog of published case studies (Content Registry) with an editable heading.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'SELECTED WORK',
      title: 'Products, systems & digital experiences',
      intro: 'From startup products and AI systems to Saudi digital services and front-end implementation.',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },

  // ---- Editorial About Me Sections (docs/about-me-page-proposal.md) ----
  about_hero: {
    type: 'about_hero',
    label: 'About · Hero',
    category: 'ABOUT',
    icon: 'bi-person-badge',
    description: 'Headline "I DESIGN. I BUILD. I EXPERIMENT.", lead, CTAs, portrait, and currently building indicator.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'INDEPENDENT PRODUCT ENGINEER · AI BUILDER',
      headline: 'I DESIGN. I BUILD. I EXPERIMENT.',
      lead: 'I work independently with businesses and teams to transform ideas, business challenges, and workflows into practical digital products.',
      exploreCta: { label: 'Explore My Work', href: '/work' },
      talkCta: { label: "Let's Talk", href: '/about#contact' },
      buildingNote: 'WINNI Identity Ecosystem · Naïm Copilot · AI Agent Protocols',
      portraitUrl: '',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },
  about_journey: {
    type: 'about_journey',
    label: 'About · My Journey',
    category: 'ABOUT',
    icon: 'bi-clock-history',
    description: 'Signature interactive 5-stage timeline from mechanical engineering to independent product building.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'MY JOURNEY',
      title: 'From Mechanical Engineering to Independent Product Building',
      subtitle: 'A path from industry and visual design to enterprise UX/UI, product engineering, and AI-assisted digital products.',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },
  about_philosophy: {
    type: 'about_philosophy',
    label: 'About · How I Think',
    category: 'ABOUT',
    icon: 'bi-lightbulb',
    description: '3 philosophy principles and the signature statement: "I think. I design. I experiment."',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'HOW I THINK',
      title: 'Principles over trends.',
      intro: 'Tools evolve every month, but how you approach problems remains your true craft. Here is how I think before touching any tool.',
      signatureStatement: '"I think. I design. I experiment."',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },
  about_expertise: {
    type: 'about_expertise',
    label: 'About · What I Do',
    category: 'ABOUT',
    icon: 'bi-grid',
    description: 'Three capability clusters: Product & UX/UI, Low-Code Delivery, AI Product Building & Automation.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'AREAS OF EXPERTISE',
      title: 'What I Bring to Products',
      subtitle: 'Structured capability groups reflecting proven hands-on delivery.',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },
  about_proof: {
    type: 'about_proof',
    label: 'About · Selected Work',
    category: 'ABOUT',
    icon: 'bi-briefcase',
    description: 'Proof, not claims: WINNI, Naïm Copilot, Enterprise Product Design, AI & Automation Lab.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'PROOF, NOT CLAIMS',
      title: 'Selected Work & Artifacts',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },
  about_share: {
    type: 'about_share',
    label: 'About · Beyond the Portfolio',
    category: 'ABOUT',
    icon: 'bi-journal-bookmark',
    description: 'Qualitative focus areas for learning, building, and sharing; no unverified metrics.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'KNOWLEDGE SHARING',
      title: 'Beyond the Portfolio',
      hours: 'Learn',
      learners: 'Build',
      articles: 'Share',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },
  about_building: {
    type: 'about_building',
    label: 'About · Currently Building',
    category: 'ABOUT',
    icon: 'bi-hammer',
    description: 'Spotlight on current active development priorities.',
    hasEditor: true,
    defaultConfig: {
      title: 'WINNI Identity & Autonomous Agent Protocols',
      stage: 'ACTIVE DEVELOPMENT',
      description: 'Refining the physical-to-digital QR/NFC recovery flow and experimenting with autonomous agent orchestration via Model Context Protocol (MCP) to make physical objects interact with intelligent workflows.',
      link: '/#lab',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },
  about_human: {
    type: 'about_human',
    label: 'About · Beyond Work',
    category: 'ABOUT',
    icon: 'bi-heart',
    description: 'The person behind the products: curiosity, languages, certifications, and core beliefs.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'THE PERSON BEHIND',
      title: 'Curiosity as the continuous thread.',
      story: 'Behind every design system and agentic workflow is a deep curiosity about how things work. Whether dismantling a mechanical mechanism, observing how people handle friction in everyday tasks, or writing automation logic, the common thread is transforming ideas into something tangible and useful.',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },
  about_closing: {
    type: 'about_closing',
    label: 'About · Closing CTA',
    category: 'ABOUT',
    icon: 'bi-megaphone',
    description: 'Closing statement "Let\'s Build Something Meaningful" and contact CTAs.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'GET IN TOUCH',
      title: "Let's Build Something Meaningful",
      description: "I'm interested in meaningful product challenges where design, technology, and AI come together. Whether you are building an ambitious system or exploring workflow automation, let's talk.",
      exploreLabel: 'Explore My Work',
      email: 'contact@naiimbsili.com',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },

  hero: {
    type: 'hero',
    label: 'Hero Banner',
    category: 'CONVERSION',
    icon: 'bi-bullseye',
    description: 'Impactful headline, CTA buttons, and split or centered media.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: '',
      title: 'Welcome to Naïm Portfolio',
      description: 'Building intelligent design systems and AI-powered interfaces.',
      imageId: null,
      imageUrl: '',
      imageAlt: '',
      primaryCta: { label: 'Explore Work', href: '/work' },
      secondaryCta: { label: 'Get in Touch', href: '/about' },
      layout: 'split', // 'split' | 'centered' | 'left'
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim()) errors.push('Hero title is required.');
      if ((cfg.imageUrl || cfg.imageId) && !cfg.imageAlt?.trim()) {
        advisories.push('Image is missing descriptive alt text for accessibility.');
      }
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  cta: {
    type: 'cta',
    label: 'Call to Action',
    category: 'CONVERSION',
    icon: 'bi-megaphone',
    description: 'Conversion section with headline, description, and primary button.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'Next Steps',
      title: 'Ready to collaborate on your next product?',
      description: 'Let’s build scalable design systems and AI experiences together.',
      buttonLabel: 'Contact Me',
      buttonHref: 'mailto:contact@example.com',
      alignment: 'centered', // 'centered' | 'left'
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim()) errors.push('CTA headline is required.');
      if (!cfg.buttonHref?.trim()) advisories.push('Button link destination is recommended.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  project_grid: {
    type: 'project_grid',
    label: 'Project Grid',
    category: 'WORK',
    icon: 'bi-briefcase',
    description: 'Grid layout of handpicked portfolio case studies.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'Portfolio',
      title: 'Selected Case Studies',
      description: 'Handpicked products, design systems, and digital experiences.',
      projectIds: [],
      columns: 3, // 2 | 3 | 4
      show_excerpt: true,
      show_tags: true,
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim()) errors.push('Section title is required.');
      if (!cfg.projectIds?.length) advisories.push('No projects explicitly selected; will display all default projects.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  agent_grid: {
    type: 'agent_grid',
    label: 'Agent Grid',
    category: 'WORK',
    icon: 'bi-robot',
    description: 'Grid display of autonomous AI agents.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'Autonomous AI',
      title: 'Custom AI Agents',
      description: 'Specialized agentic workflows built for product engineering.',
      agentIds: [],
      columns: 3, // 2 | 3 | 4
      show_description: true,
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim()) errors.push('Section title is required.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  rich_text: {
    type: 'rich_text',
    label: 'Rich Text',
    category: 'CONTENT',
    icon: 'bi-file-text',
    description: 'Structured narrative heading, eyebrow, and body paragraphs.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: '',
      title: 'About This Section',
      body: 'Write clean, structured narrative content for your portfolio page here.',
      alignment: 'left', // 'left' | 'center' | 'right'
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim() && !cfg.body?.trim()) {
        errors.push('Rich text section requires either a title or body content.');
      }
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  image: {
    type: 'image',
    label: 'Image Block',
    category: 'CONTENT',
    icon: 'bi-image',
    description: 'Single full-width or centered image with caption and alt text.',
    hasEditor: true,
    defaultConfig: {
      src: '',
      alt: '',
      caption: '',
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.src?.trim() && !cfg.imageUrl?.trim()) {
        errors.push('Image URL or source is required.');
      }
      if ((cfg.src || cfg.imageUrl) && !cfg.alt?.trim()) {
        advisories.push('Image is missing descriptive alt text for accessibility.');
      }
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  quote: {
    type: 'quote',
    label: 'Quote / Testimonial',
    category: 'CONTENT',
    icon: 'bi-quote',
    description: 'Pull quote block with author attribution and role.',
    hasEditor: true,
    defaultConfig: {
      quote: 'Good design is as little design as possible.',
      author: 'Dieter Rams',
      role: 'Industrial Designer',
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.quote?.trim()) errors.push('Quote text is required.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  metrics: {
    type: 'metrics',
    label: 'Key Metrics',
    category: 'CONTENT',
    icon: 'bi-bar-chart',
    description: 'Statistics and metric counters row.',
    hasEditor: true,
    defaultConfig: {
      eyebrow: 'Impact',
      title: 'Key Metrics & Outcomes',
      metrics: [
        { value: '10x', label: 'Faster Workflow' },
        { value: '99%', label: 'Design System Adoption' },
        { value: '4+', label: 'Shipped AI Products' },
      ],
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.metrics?.length) advisories.push('At least one metric item is recommended.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  columns: {
    type: 'columns',
    label: 'Multi-Column Grid (4/4/4, 6/6...)',
    category: 'LAYOUT',
    icon: 'bi-layout-three-columns',
    description: 'Multi-column container layout with independent components per column.',
    hasEditor: true,
    defaultConfig: {
      layout: {
        presetId: '4:4:4',
        columns: [4, 4, 4],
        gap: 'md',
        alignItems: 'stretch',
        containerWidth: 'standard',
        responsiveRules: {
          desktop: [4, 4, 4],
          tablet: [6, 6, 12],
          mobile: [12, 12, 12],
        },
      },
      columnSlots: [
        { type: 'rich_text', config: { title: 'Column 1', body: 'Add your content or narrative for column 1 here.', alignment: 'left' } },
        { type: 'rich_text', config: { title: 'Column 2', body: 'Add your content or narrative for column 2 here.', alignment: 'left' } },
        { type: 'rich_text', config: { title: 'Column 3', body: 'Add your content or narrative for column 3 here.', alignment: 'left' } },
      ],
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },
  timeline: {
    type: 'timeline',
    label: 'Experience Timeline',
    category: 'CONTENT',
    icon: 'bi-clock-history',
    description: 'Chronological timeline of milestones.',
    hasEditor: true,
    defaultConfig: {
      title: 'Career Milestones',
      items: [
        { year: '2026', title: 'Lead Product Designer', description: 'Designing AI-native product workflows.' },
      ],
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim()) errors.push('Timeline title is required.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  story_timeline: {
    type: 'story_timeline',
    label: 'Story Presentation · Timeline + Speaker Script',
    category: 'CONTENT',
    icon: 'bi-easel2',
    description: 'Presentation milestones with a synchronized, separate speaker-script view. Every item is editable in the Page Builder.',
    hasEditor: true,
    defaultConfig: { ...BEAUX_ARTS_STORY, channelName: 'beaux-arts-nabeul' },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim()) errors.push('Presentation title is required.');
      if (!Array.isArray(cfg.items) || cfg.items.length === 0) errors.push('Add at least one story milestone.');
      if (Array.isArray(cfg.items) && cfg.items.some((item) => !String(item?.title || '').trim())) {
        advisories.push('Give every milestone a short title.');
      }
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  workflow: {
    type: 'workflow',
    label: 'Workflow Steps',
    category: 'CONTENT',
    icon: 'bi-diagram-3',
    description: 'Structured multi-step process overview.',
    hasEditor: true,
    defaultConfig: {
      title: 'How I Work',
      steps: [
        { title: 'I Think', description: 'Frame the problem through discovery, people, context, assumptions, constraints, opportunities, and priorities.' },
        { title: 'I Design', description: 'Shape product direction, structure, journeys, interactions, and coherent interfaces.' },
        { title: 'I Experiment', description: 'Prototype, test assumptions, explore with AI where useful, learn from feedback, and iterate.' },
        { title: 'I Build', description: 'Implement front-end, low-code, AI-assisted, and connected systems that are tested and ready to deliver.' },
      ],
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim()) errors.push('Workflow title is required.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  gallery: {
    type: 'gallery',
    label: 'Image Gallery',
    category: 'CONTENT',
    icon: 'bi-images',
    description: 'Responsive multi-image showcase grid.',
    hasEditor: true,
    defaultConfig: {
      images: [
        { src: '', alt: '' },
      ],
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      const images = Array.isArray(cfg.images) ? cfg.images : [];
      if (images.length === 0) {
        errors.push('At least one gallery image is required.');
      } else {
        const missingSrc = images.some((img) => !(typeof img === 'string' ? img : img.src)?.trim());
        if (missingSrc) errors.push('All gallery items must have a valid image source URL.');
        const missingAlt = images.some((img) => typeof img === 'object' && !img.alt?.trim());
        if (missingAlt) advisories.push('Some gallery images are missing descriptive alt text.');
      }
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  video: {
    type: 'video',
    label: 'Video Embed',
    category: 'CONTENT',
    icon: 'bi-camera-video',
    description: 'Responsive embedded video player (YouTube, Vimeo, iframe).',
    hasEditor: true,
    defaultConfig: {
      src: '',
      title: 'Video Embed',
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.src?.trim()) errors.push('Video source embed URL is required.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  architecture: {
    type: 'architecture',
    label: 'System Architecture',
    category: 'CONTENT',
    icon: 'bi-diagram-2',
    description: 'Technical architecture diagram with explanatory description.',
    hasEditor: true,
    defaultConfig: {
      title: 'System Architecture',
      diagramUrl: '',
      description: 'High-level component topology and data-flow overview.',
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim()) errors.push('Architecture section title is required.');
      if (!cfg.diagramUrl?.trim()) advisories.push('Diagram image URL is recommended.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  contact: {
    type: 'contact',
    label: 'Contact Channels',
    category: 'CONVERSION',
    icon: 'bi-envelope-at',
    description: 'Direct contact section with email, LinkedIn, and GitHub links.',
    hasEditor: true,
    defaultConfig: {
      title: 'Get in Touch',
      email: 'hello@naiimbsili.com',
      linkedin: 'https://linkedin.com/in/naimbsili',
      github: 'https://github.com/naiimbsili',
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim() && !cfg.email?.trim()) {
        errors.push('Contact section requires either a title or an email address.');
      }
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  project_list: {
    type: 'project_list',
    label: 'Project List',
    category: 'WORK',
    icon: 'bi-list-ul',
    description: 'Compact vertical project index with directional arrows.',
    hasEditor: true,
    defaultConfig: {
      title: 'Featured Projects',
      projects: [],
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (!cfg.title?.trim()) errors.push('Project list title is required.');
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  spacer: {
    type: 'spacer',
    label: 'Vertical Spacer',
    category: 'LAYOUT',
    icon: 'bi-arrows-vertical',
    description: 'Configurable vertical whitespace divider.',
    hasEditor: true,
    defaultConfig: {
      height: 40,
    },
    validate: (cfg = {}) => {
      const errors = [];
      const advisories = [];
      if (typeof cfg.height !== 'number' || cfg.height < 0) {
        errors.push('Spacer height must be a non-negative number.');
      }
      return { valid: errors.length === 0, errors, advisories };
    },
  },
  // UI PRIMITIVES
  heading: {
    type: 'heading',
    label: 'Heading',
    category: 'PRIMITIVES',
    icon: 'bi-type-h1',
    description: 'Semantic typography heading (H1 to H6) with custom alignment.',
    hasEditor: true,
    defaultConfig: {
      level: 2,
      text: 'Section Heading',
      align: 'left',
      variant: 'h2',
    },
    validate: (cfg = {}) => {
      const errors = [];
      if (!cfg.text?.trim()) errors.push('Heading text is required.');
      return { valid: errors.length === 0, errors, advisories: [] };
    },
  },
  button: {
    type: 'button',
    label: 'Button',
    category: 'PRIMITIVES',
    icon: 'bi-cursor-fill',
    description: 'Interactive button with link destination and style variants.',
    hasEditor: true,
    defaultConfig: {
      label: 'Explore More',
      href: '/work',
      variant: 'primary',
      size: 'md',
      pill: true,
      open_in_new_tab: false,
    },
    validate: (cfg = {}) => {
      const errors = [];
      if (!cfg.label?.trim()) errors.push('Button label is required.');
      return { valid: errors.length === 0, errors, advisories: [] };
    },
  },
  divider: {
    type: 'divider',
    label: 'Divider',
    category: 'PRIMITIVES',
    icon: 'bi-hr',
    description: 'Visual content separator with optional label.',
    hasEditor: true,
    defaultConfig: {
      spacing: 4,
      label: '',
      orientation: 'horizontal',
    },
    validate: () => ({ valid: true, errors: [], advisories: [] }),
  },
  tabs: {
    type: 'tabs',
    label: 'Tabs',
    category: 'PRIMITIVES',
    icon: 'bi-segmented-nav',
    description: 'Segmented tabbed container for organized content.',
    hasEditor: true,
    defaultConfig: {
      tabs: [
        { key: 'tab-1', label: 'Overview', content: 'Comprehensive overview and key context.' },
        { key: 'tab-2', label: 'Architecture', content: 'System specifications and technical details.' },
      ],
    },
    validate: (cfg = {}) => {
      const errors = [];
      if (!Array.isArray(cfg.tabs) || cfg.tabs.length === 0) {
        errors.push('At least one tab is required.');
      }
      return { valid: errors.length === 0, errors, advisories: [] };
    },
  },
  accordion: {
    type: 'accordion',
    label: 'Accordion',
    category: 'PRIMITIVES',
    icon: 'bi-chevron-bar-expand',
    description: 'Collapsible accordion disclosures for FAQs or structured guides.',
    hasEditor: true,
    defaultConfig: {
      items: [
        { title: 'What is this design system built on?', content: 'A tokenized responsive design architecture.' },
        { title: 'How are components rendered?', content: 'Strictly through shared PageRenderer and theme tokens.' },
      ],
    },
    validate: (cfg = {}) => {
      const errors = [];
      if (!Array.isArray(cfg.items) || cfg.items.length === 0) {
        errors.push('At least one accordion item is required.');
      }
      return { valid: errors.length === 0, errors, advisories: [] };
    },
  },
  form: {
    type: 'form',
    label: 'Form (UI Primitive)',
    category: 'PRIMITIVES',
    icon: 'bi-ui-checks',
    description: 'Reusable contact, registration, newsletter, and resource-download lead forms.',
    hasEditor: true,
    defaultConfig: {
      variant: 'contact',
      formId: 'contact-form',
      eyebrow: '',
      title: 'Get in Touch',
      description: 'Send a message or inquiry directly.',
      submitLabel: 'Send Message',
      submittingLabel: 'Sending…',
      successTitle: 'Thank you.',
      successMessage: 'Your submission has been received.',
      validationMessage: 'Please complete the required fields.',
      emailValidationMessage: 'Please enter a valid email address.',
      submissionMode: 'lead',
      marketingConsent: false,
      showVariantBadge: false,
      fields: [
        { id: 'f_name', label: 'Your Name', type: 'text', placeholder: 'e.g. Jane Doe', required: true },
        { id: 'f_email', label: 'Email Address', type: 'email', placeholder: 'jane@example.com', required: true },
        { id: 'f_msg', label: 'Your Message', type: 'textarea', placeholder: 'Write your message...', required: false },
      ],
    },
    validate: (cfg = {}) => {
      const errors = [];
      if (!cfg.title?.trim()) errors.push('Form title is required.');
      if (!Array.isArray(cfg.fields) || cfg.fields.length === 0) errors.push('At least one form field is required.');
      const validVariants = ['contact', 'registration', 'newsletter', 'resource_download', 'custom'];
      if (cfg.variant && !validVariants.includes(cfg.variant)) errors.push('Form variant is not supported.');
      return { valid: errors.length === 0, errors, advisories: [] };
    },
  },
  learning_module: {
    type: 'learning_module',
    label: 'Learning Module',
    category: 'LEARNING',
    icon: 'bi-journal-bookmark',
    description: 'Structured lesson content, activities, resources, and optional practice QCM.',
    hasEditor: true,
    defaultConfig: {
      title: '',
      description: '',
      objectives: [],
      contentBlocks: [],
      quiz: { questions: [] },
    },
    validate: (cfg = {}) => validateLearningModule(cfg),
  },
};

/**
 * Backward-compatible schema map.
 */
export const SECTION_SCHEMAS = PAGE_SECTION_TYPES;

/**
 * Returns grouped section types for category-based pickers (e.g. AddSectionModal).
 */
export function getCategorizedSectionTypes({ includeLearning = false } = {}) {
  const categoryMeta = {
    HOME: { category: 'HOME', icon: 'bi-house', items: [] },
    CONVERSION: { category: 'CONVERSION', icon: 'bi-bullseye', items: [] },
    WORK: { category: 'WORK', icon: 'bi-briefcase', items: [] },
    CONTENT: { category: 'CONTENT', icon: 'bi-file-text', items: [] },
    PRIMITIVES: { category: 'PRIMITIVES', icon: 'bi-grid-1x2', items: [] },
    LAYOUT: { category: 'LAYOUT', icon: 'bi-layout-text-window-reverse', items: [] },
    LEARNING: { category: 'LEARNING', icon: 'bi-journal-bookmark', items: [] },
  };

  Object.values(PAGE_SECTION_TYPES).forEach((item) => {
    if (item.category === 'LEARNING' && !includeLearning) return;
    const catKey = item.category || 'CONTENT';
    if (!categoryMeta[catKey]) {
      categoryMeta[catKey] = { category: catKey, icon: 'bi-folder', items: [] };
    }
    categoryMeta[catKey].items.push({
      type: item.type,
      name: item.label,
      description: item.description,
      icon: item.icon,
      editable: Boolean(item.hasEditor),
    });
  });

  return Object.values(categoryMeta).filter((c) => c.items.length > 0);
}

/**
 * Safely normalizes raw JSON config to match the controlled section schema defaults.
 */
export function normalizeSectionConfig(sectionType, rawConfig = {}) {
  const type = String(sectionType || '').toLowerCase().trim();
  const schema = PAGE_SECTION_TYPES[type];
  if (!schema) {
    return rawConfig || {};
  }

  const defaults = schema.defaultConfig;
  const config = { ...defaults, ...(rawConfig || {}) };

  // Type-specific normalization
  if (type === 'hero') {
    config.primaryCta = { ...defaults.primaryCta, ...(config.primaryCta || {}) };
    config.secondaryCta = { ...defaults.secondaryCta, ...(config.secondaryCta || {}) };
    if (typeof config.layout === 'string' && !['split', 'centered', 'left'].includes(config.layout)) {
      config.layout = 'split';
    }
  }

  if (type === 'home_hero') {
    if (!Array.isArray(config.titleLines) || config.titleLines.length === 0) {
      config.titleLines = [...defaults.titleLines];
    }
    if (!Array.isArray(config.buildingItems)) {
      config.buildingItems = defaults.buildingItems.map((it) => ({ ...it }));
    }
    config.primaryCta = { ...defaults.primaryCta, ...(config.primaryCta || {}) };
    config.secondaryCta = { ...defaults.secondaryCta, ...(config.secondaryCta || {}) };
  }

  if (type === 'rich_text' || type === 'text') {
    if (!['left', 'center', 'right'].includes(config.alignment)) {
      config.alignment = 'left';
    }
  }

  if (type === 'heading') {
    config.level = Math.min(6, Math.max(1, parseInt(config.level, 10) || 2));
    if (!['left', 'center', 'right'].includes(config.align)) {
      config.align = 'left';
    }
  }

  if (type === 'button') {
    if (!config.href) config.href = '#';
  }

  if (type === 'tabs') {
    if (!Array.isArray(config.tabs)) config.tabs = defaults.tabs;
  }

  if (type === 'accordion') {
    if (!Array.isArray(config.items)) config.items = defaults.items;
  }

  if (type === 'form') {
    if (!Array.isArray(config.fields)) config.fields = defaults.fields;
    config.fields = config.fields.map((field, index) => ({
      id: field.id || `field-${index + 1}`,
      label: field.label || `Field ${index + 1}`,
      type: field.type || 'text',
      placeholder: field.placeholder || '',
      required: Boolean(field.required),
      options: Array.isArray(field.options) ? field.options : [],
      ...field,
    }));
    if (!['contact', 'registration', 'newsletter', 'resource_download', 'custom'].includes(config.variant)) config.variant = defaults.variant;
    if (!['lead', 'preview'].includes(config.submissionMode)) config.submissionMode = 'lead';
  }

  if (type === 'project_grid') {
    if (!Array.isArray(config.projectIds)) config.projectIds = [];
    config.columns = Number(config.columns) || 3;
  }

  if (type === 'agent_grid') {
    if (!Array.isArray(config.agentIds)) config.agentIds = [];
    config.columns = Number(config.columns) || 3;
  }

  if (type === 'cta') {
    if (!['centered', 'left'].includes(config.alignment)) {
      config.alignment = 'centered';
    }
  }

  if (type === 'image') {
    if (!config.src && config.imageUrl) config.src = config.imageUrl;
    if (!config.imageUrl && config.src) config.imageUrl = config.src;
  }

  if (type === 'gallery') {
    if (!Array.isArray(config.images)) config.images = [];
  }

  if (type === 'metrics') {
    if (!Array.isArray(config.metrics)) config.metrics = [];
  }

  if (type === 'timeline') {
    if (!Array.isArray(config.items)) config.items = [];
  }

  if (type === 'story_timeline') {
    if (!Array.isArray(config.items)) config.items = [];
    config.items = config.items.map((item) => ({
      ...item,
      period: item.period || '',
      title: item.title || '',
      summary: item.summary || '',
      studentTakeaway: item.studentTakeaway || '',
      speech: item.speech || '',
      imageUrl: item.imageUrl || '',
      imageAlt: item.imageAlt || '',
      imageCue: item.imageCue || '',
    }));
  }

  if (type === 'home_recommendations' && !Array.isArray(config.recommendations)) config.recommendations = [];

  if (type === 'workflow') {
    if (!Array.isArray(config.steps)) config.steps = [];
  }

  if (type === 'project_list') {
    if (!Array.isArray(config.projects)) config.projects = [];
  }

  if (type === 'spacer') {
    config.height = Number(config.height) || 40;
  }

  if (type === 'learning_module') {
    Object.assign(config, normalizeLearningModule(config));
  }

  return config;
}

/**
 * Validates a section config using its registered validator.
 */
export function validateSection(sectionType, config = {}) {
  const type = String(sectionType || '').toLowerCase().trim();
  const schema = PAGE_SECTION_TYPES[type];
  if (!schema || typeof schema.validate !== 'function') {
    return { valid: true, errors: [], advisories: [] };
  }
  return schema.validate(config);
}

/**
 * Creates a default section object with unique ID, type, is_visible, and default props.
 */
export function createDefaultSection(type, customProps = {}) {
  const schema = PAGE_SECTION_TYPES[type];
  const defaults = schema?.defaultConfig ? JSON.parse(JSON.stringify(schema.defaultConfig)) : {};
  return {
    id: `sec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    type,
    is_visible: true,
    props: { ...defaults, ...customProps },
  };
}

export const FOUR_I_STAGES = [
  {
    title: 'I Think',
    aliases: ['i think', 'plan'],
    description: 'Frame the problem through discovery, people, context, assumptions, constraints, opportunities, and priorities.',
    translations: {
      fr: { title: 'Je pense', description: 'Je cadre le problème à partir de la découverte, des personnes, du contexte, des hypothèses, des contraintes, des opportunités et des priorités.' },
      ar: { title: 'أفكّر', description: 'أؤطّر المشكلة عبر الاستكشاف وفهم الأشخاص والسياق والافتراضات والقيود والفرص والأولويات.' },
    },
  },
  {
    title: 'I Design',
    aliases: ['i design', 'create'],
    description: 'Shape product direction, structure, journeys, interactions, and coherent interfaces.',
    translations: {
      fr: { title: 'Je conçois', description: 'Je définis la direction du produit, sa structure, ses parcours, ses interactions et des interfaces cohérentes.' },
      ar: { title: 'أصمّم', description: 'أحدّد اتجاه المنتج وبنيته ورحلات المستخدم وتفاعلاته وواجهاته المتماسكة.' },
    },
  },
  {
    title: 'I Experiment',
    aliases: ['i experiment', 'publish'],
    description: 'Prototype, test assumptions, explore with AI where useful, learn from feedback, and iterate.',
    translations: {
      fr: { title: "J'expérimente", description: "Je prototype, je teste les hypothèses, j'explore avec l'IA lorsque cela est utile, j'apprends des retours et j'itère." },
      ar: { title: 'أجرّب', description: 'أصنع نماذج أولية وأختبر الافتراضات وأستكشف بالذكاء الاصطناعي عند الحاجة وأتعلّم من الملاحظات وأكرّر.' },
    },
  },
  {
    title: 'I Build',
    aliases: ['i build', 'manage'],
    description: 'Implement front-end, low-code, AI-assisted, and connected systems that are tested and ready to deliver.',
    translations: {
      fr: { title: 'Je construis', description: "Je mets en œuvre le front-end, le low-code, les systèmes assistés par l'IA et les intégrations, avec des tests et une préparation à la livraison." },
      ar: { title: 'أبني', description: 'أنفّذ الواجهات الأمامية وحلول low-code والأنظمة المدعومة بالذكاء الاصطناعي والتكاملات، مع الاختبار والاستعداد للتسليم.' },
    },
  },
];

const LEGACY_TITLES = new Set(['plan', 'create', 'publish', 'manage']);

export function normalizeWorkflowSteps(steps) {
  if (!Array.isArray(steps)) return [];
  return steps
    .filter((step) => step && typeof step === 'object' && !Array.isArray(step))
    .map((step) => ({
      ...step,
      title: step.title == null ? '' : String(step.title),
      description: step.description == null ? '' : String(step.description),
    }));
}

export function resolveFourIWorkflowSteps(configuredSteps, sectionIdentity, activeLang = 'en') {
  const steps = normalizeWorkflowSteps(configuredSteps);
  const configuredTitles = steps.map((step) => step.title.trim().toLowerCase());
  const identity = String(sectionIdentity || '').toLowerCase();
  const locale = String(activeLang || 'en').split('-')[0].toLowerCase();
  const hasFourITitle = configuredTitles.some((value) => FOUR_I_STAGES.some((stage) => value === stage.aliases[0]));
  const hasLegacyTitle = configuredTitles.some((value) => LEGACY_TITLES.has(value));
  const isFourIMethod = /4i|four steps|i think|i design|i experiment|i build/.test(identity)
    || (identity.includes('home') && (steps.length === 4 || hasFourITitle || hasLegacyTitle));

  if (!isFourIMethod) return { isFourIMethod: false, steps };

  const workflowSteps = FOUR_I_STAGES.map((stage, index) => {
    const matchingStep = steps.find((step) => stage.aliases.includes(step.title.trim().toLowerCase()));
    const positionalStep = steps[index];
    const sourceStep = matchingStep || (!hasLegacyTitle && (hasFourITitle || steps.length === 4) ? positionalStep : null);
    const sourceTitle = sourceStep?.title.trim().toLowerCase() || '';
    const isLegacySource = LEGACY_TITLES.has(sourceTitle);
    const localizedFallback = stage.translations?.[locale] || stage;
    return {
      ...(sourceStep || {}),
      title: isLegacySource || !sourceStep?.title ? localizedFallback.title : sourceStep.title,
      description: isLegacySource || !sourceStep?.description ? localizedFallback.description : sourceStep.description,
    };
  });

  return { isFourIMethod: true, steps: workflowSteps };
}

export function getWorkflowId(section = {}, title = '', reactId = '') {
  const source = section || {};
  const stablePart = String(source.id || source.slug || source.label || title || 'workflow')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'workflow';
  const uniquePart = String(reactId || '').replace(/[^a-zA-Z0-9_-]+/g, '') || 'instance';
  return `workflow-${stablePart}-${uniquePart}`;
}

export function getWorkflowArrowIndex(index, key, length, direction = 'ltr') {
  if (!Number.isInteger(index) || length <= 0) return null;
  const isRtl = String(direction).toLowerCase() === 'rtl';
  const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
  const previousKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
  if (key === nextKey) return (index + 1) % length;
  if (key === previousKey) return (index - 1 + length) % length;
  if (key === 'Home') return 0;
  if (key === 'End') return length - 1;
  return null;
}

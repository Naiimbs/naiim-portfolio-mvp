import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import MotionHero from '../../motion/MotionHero';
import heroCutout from '../../assets/images/naim-hero-img1371.png';
import { HERO_DEFAULTS } from './heroDefaults';

/**
 * Homepage hero.
 *
 * The content remains CMS/i18n-driven while the presentation is scoped to this
 * component. The portrait and motion modes are preserved for existing CMS
 * configurations; the default homepage presentation uses the redesigned hero.
 */
export default function HeroSection({ config = {}, homepage = false }) {
  const { t, i18n } = useTranslation();
  const [heroMode, setHeroMode] = useState('portrait');
  const [activeIntent, setActiveIntent] = useState('projects');

  const cfg = { ...HERO_DEFAULTS, ...(config || {}) };
  const eyebrow = config?.eyebrow || t('hero.eyebrow', HERO_DEFAULTS.eyebrow);
  const localizedTitleLines = t('hero.redesignTitleLines', { returnObjects: true });
  const titleLines = Array.isArray(config?.titleLines) && config.titleLines.length
    ? config.titleLines
    : (Array.isArray(localizedTitleLines) ? localizedTitleLines : HERO_DEFAULTS.titleLines);

  const legacyLead = config?.lead === 'I turn ambiguous ideas into clear product experiences, combining UX strategy, interface design, AI workflows and hands-on building.'
    || config?.lead === 'I turn ambiguous problems into usable digital products at the intersection of '
    || config?.lead === 'I turn ambiguous problems into usable digital products at the intersection of product design, AI, low-code and automation.';
  const hasConfiguredLead = Object.prototype.hasOwnProperty.call(config || {}, 'lead');
  const localizedLead = t('hero.redesignLead', { defaultValue: HERO_DEFAULTS.lead });
  const lead = legacyLead
    ? localizedLead
    : (hasConfiguredLead ? config.lead : localizedLead);
  const intentCopy = {
    projects: {
      label: t('hero.intentProjects', 'Explore projects'),
      lead: t('hero.intentProjectsLead', localizedLead),
      href: '#work'
    },
    ai: {
      label: t('hero.intentAi', 'AI & experiments'),
      lead: t('hero.intentAiLead', localizedLead),
      href: '#lab'
    },
    collaboration: {
      label: t('hero.intentCollaboration', 'Work together'),
      lead: t('hero.intentCollaborationLead', localizedLead),
      href: '/contact'
    }
  };
  const selectedIntent = intentCopy[activeIntent] || intentCopy.projects;

  const primaryCta = {
    ...HERO_DEFAULTS.primaryCta,
    ...(cfg.primaryCta || {}),
    label: homepage
      ? (config?.primaryCta?.label || t('hero.exploreWork', 'Explore projects'))
      : (config?.primaryCta?.label || HERO_DEFAULTS.primaryCta.label || t('hero.exploreWork')),
  };
  const secondaryCta = {
    ...HERO_DEFAULTS.secondaryCta,
    ...(cfg.secondaryCta || {}),
    label: homepage
      ? (config?.secondaryCta?.label || t('hero.talk', 'Let’s talk'))
      : (config?.secondaryCta?.label || HERO_DEFAULTS.secondaryCta.label || t('hero.talkCopilot')),
  };

  const availabilityLabel = config?.availabilityLabel || t('hero.availability');
  const accentFromLine = Number.isInteger(cfg.accentFromLine)
    ? cfg.accentFromLine
    : (cfg.emphasizeLastLine ? titleLines.length - 1 : -1);
  const buildingLabel = config?.buildingLabel || t('hero.currentlyBuilding');
  const buildingItems = Array.isArray(cfg.buildingItems) && cfg.buildingItems.length
    ? cfg.buildingItems
    : HERO_DEFAULTS.buildingItems;
  const localizedProofItems = t('hero.proofItems', { returnObjects: true });
  const proofItems = Array.isArray(config?.proofItems)
    ? config.proofItems
    : (Array.isArray(localizedProofItems) ? localizedProofItems : HERO_DEFAULTS.proofItems);
  const visualLabelLine1 = config?.visualLabelLine1 || t('hero.visualLabelLine1', HERO_DEFAULTS.visualLabelLine1);
  const visualLabelLine2 = config?.visualLabelLine2 || t('hero.visualLabelLine2', HERO_DEFAULTS.visualLabelLine2);
  const chipDesignSystems = config?.chipDesignSystems || t('hero.chipDesignSystems', HERO_DEFAULTS.chipDesignSystems);
  const chipAiWorkflows = config?.chipAiWorkflows || t('hero.chipAiWorkflows', HERO_DEFAULTS.chipAiWorkflows);
  const chipDesignBuild = config?.chipDesignBuild || t('hero.chipDesignBuild', HERO_DEFAULTS.chipDesignBuild);

  const showVisual = cfg.showVisual !== false;
  const showMotion = cfg.showMotion !== false;
  const showPortrait = cfg.showPortrait !== false;
  const modes = [showMotion ? 'motion' : null, showPortrait ? 'portrait' : null].filter(Boolean);
  const activeMode = modes.includes(heroMode) ? heroMode : modes[0] || 'portrait';
  const showToggle = modes.length > 1 && cfg.showModeToggle === true;

  return (
    <section
      className={`hero hero-redesign ${homepage ? 'hero-redesign--home' : ''}`}
      dir={i18n.language?.slice(0, 2) === 'ar' ? 'rtl' : 'ltr'}
      aria-labelledby="hero-title"
    >
      <div className="hero-redesign__ambient" data-scroll-parallax-layer="0.28" aria-hidden="true" />
      <div className="hero-redesign__grid" data-scroll-parallax-layer="0.18" aria-hidden="true" />
      <div className="hero-redesign__wrap">
        <div className="hero-redesign__copy">
          {homepage && availabilityLabel && (
            <div className="hero-redesign__status" data-scroll-reveal style={{ '--scroll-reveal-delay': '30ms' }}>
              <span aria-hidden="true" />
              {availabilityLabel}
            </div>
          )}

          {eyebrow && <p className="hero-redesign__eyebrow" data-scroll-reveal style={{ '--scroll-reveal-delay': '80ms' }}>{eyebrow}</p>}

          <h1 id="hero-title" className="hero-redesign__title" data-scroll-reveal style={{ '--scroll-reveal-delay': '150ms' }}>
            {titleLines.map((line, i) => (
              <span key={i} className={i >= accentFromLine ? 'is-accent' : ''}>
                {line}
              </span>
            ))}
          </h1>

          {lead && (
            <p className="hero-redesign__lead hero-redesign__lead--intent" data-scroll-reveal style={{ '--scroll-reveal-delay': '230ms' }} key={homepage ? activeIntent : 'default'}>
              {homepage ? selectedIntent.lead : lead}
            </p>
          )}

          <div className="hero-redesign__actions" data-scroll-reveal style={{ '--scroll-reveal-delay': '310ms' }}>
            {primaryCta.label && (
              <a
                className="hero-redesign__primary"
                href={primaryCta.href || '#work'}
              >
                {primaryCta.label}
                <i className={`bi ${homepage ? 'bi-arrow-down' : 'bi-arrow-right'}`} aria-hidden="true" />
              </a>
            )}
            {secondaryCta.label && (
              <a
                className="hero-redesign__secondary"
                href={secondaryCta.href || (homepage ? '/contact' : '#copilot')}
              >
                {secondaryCta.label}
                <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </a>
            )}
          </div>

          {homepage && (
            <div className="hero-redesign__intent" data-scroll-reveal style={{ '--scroll-reveal-delay': '350ms' }}>
              <p id="hero-intent-prompt" className="hero-redesign__intent-prompt">
                {t('hero.intentPrompt', 'What brings you here?')}
              </p>
              <div className="hero-redesign__intent-options" role="group" aria-labelledby="hero-intent-prompt">
                {Object.entries(intentCopy).map(([intent, option]) => (
                  <button
                    type="button"
                    key={intent}
                    className={activeIntent === intent ? 'is-active' : ''}
                    aria-pressed={activeIntent === intent}
                    onClick={() => setActiveIntent(intent)}
                  >
                    {option.label} <i className="bi bi-arrow-down-right" aria-hidden="true" />
                  </button>
                ))}
              </div>
              <a className="hero-redesign__intent-continue" href={selectedIntent.href}>
                {selectedIntent.label} <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </a>
            </div>
          )}

          {homepage && (
            <ul className="hero-redesign__proof" data-scroll-reveal style={{ '--scroll-reveal-delay': '390ms' }} aria-label={t('hero.proofLabel', 'Experience highlights')}>
              {(Array.isArray(proofItems) ? proofItems : []).map((item, index) => (
                <li key={index}>
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </li>
              ))}
            </ul>
          )}

          {cfg.showBuilding && buildingLabel && (
            <div className="building-label">{buildingLabel}</div>
          )}
          {cfg.showBuilding && buildingItems.length > 0 && (
            <div className="building-list">
              {buildingItems.map((item, i) => (
                <a key={i} href={item.href || '#'}>
                  {item.iconText && (
                    <span className={`mini-icon ${item.iconClass || ''}`.trim()}>{item.iconText}</span>
                  )}{' '}
                  {item.label} {item.note && <small>{item.note}</small>}
                </a>
              ))}
            </div>
          )}
        </div>

        {showVisual && modes.length > 0 && (
          <div className="hero-redesign__visual-column">
            {showToggle && (
              <div className="hero-redesign__mode-toggle" role="group" aria-label="Hero visual mode">
                {showMotion && (
                  <button
                    type="button"
                    className={activeMode === 'motion' ? 'is-active' : ''}
                    onClick={() => setHeroMode('motion')}
                  >
                    {t('hero.motionSequence', 'Motion Sequence (24s)')}
                  </button>
                )}
                {showPortrait && (
                  <button
                    type="button"
                    className={activeMode === 'portrait' ? 'is-active' : ''}
                    onClick={() => setHeroMode('portrait')}
                  >
                    {t('hero.portraitAudio', 'Portrait & Audio')}
                  </button>
                )}
              </div>
            )}

            {activeMode === 'motion' ? (
              <div className="hero-redesign__motion"><MotionHero /></div>
            ) : (
              <div className="hero-redesign__visual" aria-label="Portrait of Naïm Bsili">
                <div className="hero-redesign__orbit hero-redesign__orbit--outer" data-scroll-parallax-layer="0.7" aria-hidden="true" />
                <div className="hero-redesign__orbit hero-redesign__orbit--inner" data-scroll-parallax-layer="0.42" aria-hidden="true" />
                <div className="hero-redesign__portrait-frame" data-scroll-parallax-layer="0.24">
                  <img src={heroCutout} alt="Naïm Bsili" className="hero-redesign__portrait" />
                  <span className="hero-redesign__visual-label">
                    {visualLabelLine1}<br />
                    {visualLabelLine2}
                  </span>
                </div>
                <div className="hero-redesign__chip hero-redesign__chip--one">
                  <span aria-hidden="true" /> {chipDesignSystems}
                </div>
                <div className="hero-redesign__chip hero-redesign__chip--two">
                  <span aria-hidden="true" /> {chipAiWorkflows}
                </div>
                <div className="hero-redesign__chip hero-redesign__chip--three">
                  <span aria-hidden="true" /> {chipDesignBuild}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

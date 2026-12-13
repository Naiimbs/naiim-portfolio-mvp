import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

/**
 * ProjectCard — Featured project card for catalog presentation.
 * Authoritative source: Content Registry metadata via normalized project object.
 */
export default function ProjectCard({ project, variant = 'catalog', storyIndex = null, storyTotal = null }) {
  const { t, i18n } = useTranslation();
  if (!project) return null;

  const currentLang = i18n.language?.startsWith('fr')
    ? 'fr'
    : (i18n.language?.startsWith('ar') ? 'ar' : 'en');

  const tx = project.i18n?.[currentLang] || project.metadata?.i18n?.[currentLang] || {};

  const {
    title,
    badge,
    kicker,
    description,
    short_description,
    tags,
    heroImage,
    heroImageAlt,
    logoMark,
    public_route,
    slug,
    card,
  } = project;

  const displayTitle = tx.title || title || card?.title || '';
  const displayBadge = tx.badge || badge || card?.badge || '';
  const displayKicker = tx.kicker || kicker || card?.kicker || '';
  const displayDescription = tx.description || tx.short_description || description || short_description || card?.description || '';
  const displayTags = tags || card?.tags || [];
  const localizedRoles = tx.roles ?? tx.role;
  const displayRoles = (Array.isArray(localizedRoles) ? localizedRoles : localizedRoles ? [localizedRoles] : (Array.isArray(project.roles) ? project.roles : []))
    .filter((role) => typeof role === 'string' && role.trim());
  const displayLogoMark = logoMark || card?.logoMark || null;
  const libraryImage = heroImage || project.presentation?.heroImage || project.image || project.screenshot || null;
  const libraryLogo = displayLogoMark?.image || displayLogoMark?.src || displayLogoMark?.url || null;
  const route = public_route || `/work/${slug}`;
  const previewType = getPreviewType({ displayTitle, displayDescription, displayTags, displayRoles });

  return (
      <article className={`project-card${variant === 'story' ? ' project-card--story' : ''}`}>
      <div className={`project-image${libraryImage ? '' : ' project-image--placeholder'}`}>
        {libraryImage ? (
          <img src={libraryImage} alt={heroImageAlt || displayTitle} loading="lazy" decoding="async" />
        ) : libraryLogo ? (
          <img className="project-image-logo" src={libraryLogo} alt={`${displayTitle} logo`} loading="lazy" decoding="async" />
        ) : (
          <span className="project-image-monogram" aria-hidden="true">
            {displayLogoMark?.letter || displayTitle.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
          </span>
        )}
        {variant === 'story' && <InterfacePreview type={previewType} t={t} />}
        {variant === 'story' && Number.isInteger(storyIndex) && Number.isInteger(storyTotal) && (
          <span className="project-story-chapter" aria-hidden="true">
            {String(storyIndex + 1).padStart(2, '0')} <i /> {String(storyTotal).padStart(2, '0')}
          </span>
        )}
        {displayBadge && <span className="project-badge">{displayBadge}</span>}
      </div>
      <div className="project-body">
        <div className="project-title-row">
          <div>
            {displayKicker && <span className="project-kicker">{displayKicker}</span>}
            <h3>{displayTitle}</h3>
          </div>
          {displayLogoMark && (
            <span className={`logo-mark ${displayLogoMark.className || ''}`}>
              {displayLogoMark.letter}
            </span>
          )}
        </div>
        {displayDescription && <p>{displayDescription}</p>}
        {variant === 'story' && displayRoles.length > 0 && (
          <div className="project-role-list">
            <span className="project-role-label">{t('work.roleLabel', 'Roles')}</span>
            <ul>
              {displayRoles.map((role, index) => <li key={`${role}-${index}`}>{role}</li>)}
            </ul>
          </div>
        )}
        {displayTags && displayTags.length > 0 && (
          <div className="tag-row">
            {displayTags.map((tag, index) => (
              <span key={index}>{tag}</span>
            ))}
          </div>
        )}
        <Link className="card-link" to={route}>
          {t('work.readCaseStudy')} <i className="bi bi-arrow-right"></i>
        </Link>
      </div>
    </article>
  );
}

function getPreviewType({ displayTitle, displayDescription, displayTags, displayRoles }) {
  const source = [displayTitle, displayDescription, ...(displayTags || []), ...(displayRoles || [])]
    .join(' ')
    .toLowerCase();
  if (/\b(ai|agent|llm|rag|automation|copilot|assistant|intelligen)/.test(source)) return 'ai';
  if (/\b(system|design|ux|ui|brand|interface|experience|website|web)/.test(source)) return 'design';
  return 'platform';
}

function InterfacePreview({ type, t }) {
  const labels = {
    ai: t('work.interfaceAi', 'AI workflow'),
    design: t('work.interfaceDesign', 'Interface system'),
    platform: t('work.interfacePlatform', 'Product system')
  };
  const typeCopy = {
    ai: { metric: '128', unit: t('work.interfaceRequests', 'requests'), status: t('work.interfaceProcessed', 'Processed') },
    design: { metric: '04', unit: t('work.interfaceStates', 'states'), status: t('work.interfaceReady', 'Ready to ship') },
    platform: { metric: '62%', unit: t('work.interfaceProgress', 'progress'), status: t('work.interfaceActive', 'Active project') }
  }[type];

  return (
    <div className={`project-interface-preview project-interface-preview--${type}`} aria-hidden="true">
      <div className="project-interface-preview__topline">
        <span className="project-interface-preview__signal" />
        <span>{labels[type]}</span>
        <span className="project-interface-preview__dots">•••</span>
      </div>
      <div className="project-interface-preview__body">
        <strong>{typeCopy.metric}</strong>
        <span>{typeCopy.unit}</span>
      </div>
      <div className="project-interface-preview__status">
        <span>{typeCopy.status}</span>
        <i className="bi bi-arrow-up-right" />
      </div>
    </div>
  );
}

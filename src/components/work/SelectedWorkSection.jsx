import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ProjectCard from './ProjectCard';
import { getPublishedPublicContent, normalizeRegistryEntry } from '../../services/contentRegistry';
import { getPublishedProjectRoles } from '../../services/projects';
import { isPublicRouteImplemented } from '../../services/contentRouteResolver';
import { isHiddenPublicSlug } from '../../config/publicVisibility';
import { useScrollStoryGather, useScrollStoryStages } from '../../motion/useScrollExperience';

/**
 * SelectedWorkSection — homepage work section.
 *
 * Data source: Content Registry (published + public), ordered by sort_order.
 * Content Registry is the authoritative source for catalog membership and metadata.
 *
 * States:
 *   loading        — Registry query in progress
 *   error          — Supabase unconfigured or query failed
 *   empty          — Registry returned zero published+public entries
 *   ready          — 1+ entries returned, split into featured/mini
 */
export default function SelectedWorkSection() {
  const { t } = useTranslation();
  const sectionRef = useRef(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [empty, setEmpty] = useState(false);
  const featuredEntries = entries
    .filter((entry) => entry.featured)
    .sort((a, b) => homeRank(a) - homeRank(b));
  const storyRef = useRef(null);
  const storyEnabled = !loading && !error && !empty && featuredEntries.length > 0;
  const activeStoryIndex = useScrollStoryStages(storyRef, storyEnabled);
  const isGathered = useScrollStoryGather(storyRef, storyEnabled);

  useEffect(() => {
    let isMounted = true;

    async function loadRegistry() {
      const res = await getPublishedPublicContent();
      if (!isMounted) return;

      // Unconfigured Supabase — do not fall back to local catalog
      if (res.source === 'unconfigured') {
        setError(new Error('Registry unavailable'));
        setLoading(false);
        return;
      }

      if (res.error) {
        setError(res.error);
        setLoading(false);
        return;
      }

      if (res.data && res.data.length > 0) {
        // Only include items supported by the case study portfolio
        const supported = res.data.filter(
          (entry) => (!entry.content_type || entry.content_type === 'case-study') && isPublicRouteImplemented(entry) && !isHiddenPublicSlug(entry.slug)
        );
        const normalized = supported.map((entry) => normalizeRegistryEntry(entry));
        const featuredSlugs = normalized
          .filter((project) => project.featured || isMhafAccessibility(project))
          .map((project) => project.slug);
        // Roles live in the registry; the retired projects table only covers entries not copied yet.
        const withoutRoles = normalized
          .filter((project) => featuredSlugs.includes(project.slug) && project.roles.length === 0)
          .map((project) => project.slug);
        const rolesResult = await getPublishedProjectRoles(withoutRoles);
        if (!isMounted) return;
        setEntries(normalized.map((project) => ({
          ...project,
          featured: Boolean(project.featured || isMhafAccessibility(project)),
          roles: project.roles.length > 0 ? project.roles : rolesResult.data?.[project.slug] || [],
        })));
        if (normalized.length === 0) {
          setEmpty(true);
        }
      } else {
        setEmpty(true);
      }
      setLoading(false);
    }


    loadRegistry();
    return () => { isMounted = false; };
  }, []);

  // ── Loading ───────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <section ref={sectionRef} className="section-pad pt-5 homepage-work-section" id="work" aria-busy="true">
        <div className="container">
          <div data-scroll-reveal><SectionHeading /></div>
          <div className="visually-hidden" role="status" aria-live="polite">{t('work.loading')}</div>
          <div className="row g-4 homepage-featured-projects" aria-hidden="true">
            {Array.from({ length: 3 }, (_, index) => (
              <div className="col-md-6 col-xl-4" key={index}>
                <div className="work-card-skeleton">
                  <div className="work-card-skeleton-image" />
                  <div className="work-card-skeleton-copy">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ── Error or unconfigured — do not silently fall back to local catalog ────────
  if (error) {
    return (
      <section ref={sectionRef} className="section-pad pt-5 homepage-work-section" id="work">
        <div className="container">
          <div data-scroll-reveal><SectionHeading /></div>
          <p className="text-muted text-center py-4">
            {t('work.unavailable')}
          </p>
        </div>
      </section>
    );
  }

  // ── Empty — Registry has no published+public entries yet ──────────────────────
  if (empty) {
    return (
      <section ref={sectionRef} className="section-pad pt-5 homepage-work-section" id="work">
        <div className="container">
          <div data-scroll-reveal><SectionHeading /></div>
          <p className="text-muted text-center py-4">{t('work.empty')}</p>
        </div>
      </section>
    );
  }

  // ── Registry ready — split by featured flag (authoritatively from Registry) ──
  return (
    <section ref={sectionRef} className="section-pad pt-5 homepage-work-section" id="work">
      <div className="container">
        <div data-scroll-reveal><SectionHeading /></div>

        {/* Featured projects */}
        {featuredEntries.length > 0 && (
          <div
            ref={storyRef}
            className={`homepage-project-story${isGathered ? ' is-gathered' : ''}`}
            role="list"
            aria-label={t('work.homeTitle')}
          >
            <div className="homepage-project-story-runway" aria-hidden="true">
              {featuredEntries.map((project, index) => (
                <div
                  className="homepage-project-story-stage"
                  key={`stage-${project.id || project.slug}`}
                  data-scroll-story-stage
                  data-scroll-story-index={index}
                />
              ))}
              <div
                className="homepage-project-story-stage homepage-project-story-stage--all-work"
                key="stage-all-work"
                data-scroll-story-stage
                data-scroll-story-index={featuredEntries.length}
              />
            </div>
            <div className="homepage-project-story-deck">
              {featuredEntries.map((project, index) => {
                const activeIndex = Math.max(0, activeStoryIndex);
                const distance = index - activeIndex;
                const stackDistance = Math.max(-2, Math.min(2, distance));
                const distanceMagnitude = Math.min(2, Math.abs(distance));
                const center = (featuredEntries.length - 1) / 2;
                const isActive = index === activeIndex;

                return (
                  <div
                    className={`homepage-project-story-card${isActive ? ' is-active' : ''}`}
                    key={project.id || project.slug}
                    role="listitem"
                    style={{
                      '--story-card-spread-width': `${100 / featuredEntries.length}%`,
                      '--story-card-spread-x': `${(index - center) * 100}%`,
                      '--story-card-mobile-x': `${(index - center) * 10}vw`,
                      '--story-card-stack-x': `${stackDistance * 8}vw`,
                      '--story-card-stack-y': `${distanceMagnitude * 16}px`,
                      '--story-card-stack-rotate': `${stackDistance * 2.8}deg`,
                    }}
                  >
                    <ProjectCard
                      project={project}
                      variant="story"
                      storyIndex={index}
                      storyTotal={featuredEntries.length}
                    />
                  </div>
                );
              })}
              <div
                className={`homepage-project-story-card homepage-project-story-card--all-work${activeStoryIndex === featuredEntries.length ? ' is-active' : ''}`}
                role="listitem"
                style={{
                  '--story-card-spread-width': `${100 / (featuredEntries.length + 1)}%`,
                  '--story-card-spread-x': `${((featuredEntries.length - (featuredEntries.length + 1) / 2)) * 100}%`,
                  '--story-card-mobile-x': `${((featuredEntries.length - (featuredEntries.length + 1) / 2)) * 10}vw`,
                  '--story-card-stack-x': `${Math.max(-2, Math.min(2, featuredEntries.length - Math.max(0, activeStoryIndex))) * 8}vw`,
                  '--story-card-stack-y': `${Math.min(2, Math.abs(featuredEntries.length - Math.max(0, activeStoryIndex))) * 16}px`,
                  '--story-card-stack-rotate': `${Math.max(-2, Math.min(2, featuredEntries.length - Math.max(0, activeStoryIndex))) * 2.8}deg`,
                }}
              >
                <Link to="/work" className="project-card project-card--story homepage-work-more-card">
                  <div className="project-image project-image--placeholder homepage-work-more-visual" aria-hidden="true">
                    <span className="homepage-work-more-symbol"><i className="bi bi-arrow-up-right"></i></span>
                    <span className="project-badge">{t('work.viewAll', 'View all work')}</span>
                  </div>
                  <div className="project-body">
                    <span className="project-kicker">{t('work.eyebrow')}</span>
                    <h3>{t('work.exploreAllTitle', 'Explore all work')}</h3>
                    <p>{t('work.viewAllHint', 'See the full collection of projects and case studies.')}</p>
                    <span className="card-link">
                      {t('work.viewAll', 'View all projects')} <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// Homepage pin order: My Team HQ first, then MHAF Accessibility, then the rest by registry sort_order.
const HOME_PINNED = ['my-team-hq'];
function homeRank(project) {
  const slug = String(project?.slug || '').toLowerCase();
  const pinned = HOME_PINNED.indexOf(slug);
  if (pinned !== -1) return pinned;
  return isMhafAccessibility(project) ? HOME_PINNED.length : HOME_PINNED.length + 1;
}

function isMhafAccessibility(project) {
  return ['mhaf-accessibility', 'mhaf-accessibility-saas'].includes(String(project?.slug || '').toLowerCase());
}

// ── Shared section heading ───────────────────────────────────────────────────

function SectionHeading() {
  const { t } = useTranslation();
  return (
    <div className="section-heading section-heading--split d-flex justify-content-between align-items-end mb-4">
      <div>
        <div className="eyebrow">
          <span></span> {t('work.eyebrow')}
        </div>
        <h2>{t('work.homeTitle', 'Projects, brought to life.')}</h2>
        <p>{t('work.homeSubtitle', 'Selected products and digital experiences.')}</p>
      </div>
    </div>
  );
}

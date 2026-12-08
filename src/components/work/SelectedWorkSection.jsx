import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ProjectCard from './ProjectCard';
import { getPublishedPublicContent, normalizeRegistryEntry } from '../../services/contentRegistry';
import { getPublishedProjectRoles } from '../../services/projects';
import { isPublicRouteImplemented } from '../../services/contentRouteResolver';
import { isHiddenPublicSlug } from '../../config/publicVisibility';
import { useScrollStoryStages } from '../../motion/useScrollExperience';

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
  const featuredEntries = entries.filter((entry) => entry.featured);
  useScrollStoryStages(sectionRef, !loading && !error && !empty && featuredEntries.length > 0);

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
        const featuredSlugs = normalized.filter((project) => project.featured).map((project) => project.slug);
        const rolesResult = await getPublishedProjectRoles(featuredSlugs);
        if (!isMounted) return;
        setEntries(normalized.map((project) => ({
          ...project,
          roles: rolesResult.data?.[project.slug] || project.roles || [],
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
          <div className="homepage-project-story" role="list" aria-label={t('work.homeTitle')}>
            {featuredEntries.map((project, index) => (
              <div
                className="homepage-project-story-stage"
                key={project.id || project.slug}
                role="listitem"
                data-scroll-story-stage
                data-scroll-story-index={index}
              >
                <ProjectCard project={project} variant="story" />
              </div>
            ))}
          </div>
        )}

        {/* The homepage stays curated; the full catalogue lives at /work. */}
      </div>
    </section>
  );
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
      <Link to="/work" className="text-link work-all-link">
        {t('work.viewAll')} <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
      </Link>
    </div>
  );
}

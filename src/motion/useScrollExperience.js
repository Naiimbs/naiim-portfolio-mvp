import { useEffect, useState } from 'react';

const REVEAL_SELECTOR = '[data-scroll-reveal]';
const PARALLAX_SELECTOR = '[data-scroll-parallax-layer]';
const STORY_STAGE_SELECTOR = '[data-scroll-story-stage]';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Opt-in scroll motion for the public homepage. Reveals only elements marked
 * with data-scroll-reveal and applies small, viewport-relative offsets to
 * explicitly layered hero decorations. CMS content can opt in using the same
 * attributes; unrelated routes and editor canvases remain untouched.
 */
export function useScrollExperience(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof window === 'undefined') return undefined;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let revealObserver = null;
    let contentObserver = null;
    let frameId = 0;
    let enabled = false;

    const updateParallax = () => {
      frameId = 0;
      if (!enabled || reduceMotion?.matches) return;

      const isSmallViewport = window.matchMedia('(max-width: 767.98px)').matches;
      root.querySelectorAll(PARALLAX_SELECTOR).forEach((element) => {
        if (isSmallViewport) {
          element.style.setProperty('--scroll-parallax-y', '0px');
          return;
        }

        const rect = element.getBoundingClientRect();
        if (rect.bottom < -80 || rect.top > window.innerHeight + 80) {
          element.style.setProperty('--scroll-parallax-y', '0px');
          return;
        }

        const depth = clamp(Number.parseFloat(element.dataset.scrollParallaxLayer) || 0, 0, 1);
        const centerOffset = (rect.top + rect.height / 2 - window.innerHeight / 2) / Math.max(window.innerHeight, 1);
        const y = clamp(centerOffset * depth * 34, -20, 20);
        element.style.setProperty('--scroll-parallax-y', `${y.toFixed(2)}px`);
      });
    };

    const scheduleParallax = () => {
      if (!frameId) frameId = window.requestAnimationFrame(updateParallax);
    };

    const syncRevealTargets = () => {
      if (!enabled || !revealObserver) return;
      root.querySelectorAll(`${REVEAL_SELECTOR}:not(.is-visible)`).forEach((element) => {
        if (element.dataset.scrollRevealObserved === 'true') return;
        element.dataset.scrollRevealObserved = 'true';
        revealObserver.observe(element);
      });
    };

    const disable = (showAll = false) => {
      enabled = false;
      root.classList.remove('scroll-motion-enabled');
      revealObserver?.disconnect();
      contentObserver?.disconnect();
      revealObserver = null;
      contentObserver = null;
      window.removeEventListener('scroll', scheduleParallax);
      window.removeEventListener('resize', scheduleParallax);
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = 0;

      root.querySelectorAll(REVEAL_SELECTOR).forEach((element) => {
        delete element.dataset.scrollRevealObserved;
        if (showAll) element.classList.add('is-visible');
      });
      root.querySelectorAll(PARALLAX_SELECTOR).forEach((element) => {
        element.style.setProperty('--scroll-parallax-y', '0px');
      });
    };

    const enable = () => {
      if (enabled) return;
      enabled = true;
      root.classList.add('scroll-motion-enabled');

      if ('IntersectionObserver' in window) {
        revealObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            revealObserver?.unobserve(entry.target);
          });
        }, { root: null, rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
        syncRevealTargets();
      } else {
        root.querySelectorAll(REVEAL_SELECTOR).forEach((element) => element.classList.add('is-visible'));
      }

      if ('MutationObserver' in window) {
        contentObserver = new MutationObserver(() => {
          syncRevealTargets();
          scheduleParallax();
        });
        contentObserver.observe(root, { childList: true, subtree: true });
      }

      window.addEventListener('scroll', scheduleParallax, { passive: true });
      window.addEventListener('resize', scheduleParallax, { passive: true });
      scheduleParallax();
    };

    const syncMotionPreference = () => {
      if (reduceMotion?.matches) disable(true);
      else enable();
    };

    syncMotionPreference();
    reduceMotion?.addEventListener?.('change', syncMotionPreference);

    return () => {
      reduceMotion?.removeEventListener?.('change', syncMotionPreference);
      disable(false);
    };
  }, [rootRef]);
}

/**
 * Track the stage nearest the viewport centre inside one story root. Targets
 * remain in the DOM and in normal flow; the hook only adds an active class and
 * never intercepts or drives document scrolling.
 */
export function useScrollStoryStages(rootRef, enabled = true, trackWhenReducedMotion = false) {
  const [activeStage, setActiveStage] = useState(-1);

  useEffect(() => {
    const root = rootRef?.current;
    if (!root || !enabled || typeof window === 'undefined') {
      setActiveStage(-1);
      return undefined;
    }

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let stageObserver = null;
    let stageMutationObserver = null;
    let observedStages = new Set();
    let currentStage = -1;

    const stages = () => Array.from(root.querySelectorAll(STORY_STAGE_SELECTOR));

    const clearActiveStage = (updateState = true) => {
      currentStage = -1;
      root.classList.remove('scroll-story-enabled');
      root.removeAttribute('data-scroll-story-active-index');
      stages().forEach((stage) => {
        stage.classList.remove('is-active');
        delete stage.dataset.scrollStoryIntersecting;
      });
      observedStages.forEach((stage) => stageObserver?.unobserve(stage));
      observedStages = new Set();
      if (updateState) setActiveStage(-1);
    };

    const setCurrentStage = (stage) => {
      const allStages = stages();
      const nextIndex = stage
        ? Number.parseInt(stage.dataset.scrollStoryIndex, 10)
        : -1;
      const validIndex = Number.isFinite(nextIndex) ? nextIndex : allStages.indexOf(stage);
      if (validIndex === currentStage) return;

      currentStage = validIndex;
      if (validIndex < 0) {
        root.removeAttribute('data-scroll-story-active-index');
      } else {
        root.dataset.scrollStoryActiveIndex = String(validIndex);
      }
      allStages.forEach((candidate) => candidate.classList.toggle('is-active', candidate === stage));
      setActiveStage(validIndex);
    };

    const updateActiveStage = () => {
      const visibleStages = stages().filter((stage) => stage.dataset.scrollStoryIntersecting === 'true');
      if (visibleStages.length === 0) {
        setCurrentStage(null);
        return;
      }

      const viewportCenter = window.innerHeight / 2;
      const active = visibleStages.reduce((nearest, stage) => {
        const rect = stage.getBoundingClientRect();
        const nearestRect = nearest.getBoundingClientRect();
        return Math.abs(rect.top + rect.height / 2 - viewportCenter)
          < Math.abs(nearestRect.top + nearestRect.height / 2 - viewportCenter)
          ? stage
          : nearest;
      });
      setCurrentStage(active);
    };

    const syncStoryTargets = () => {
      if (!stageObserver || (reduceMotion?.matches && !trackWhenReducedMotion)) return;
      const currentStages = new Set(stages());
      observedStages.forEach((stage) => {
        if (!currentStages.has(stage)) {
          stageObserver.unobserve(stage);
          observedStages.delete(stage);
        }
      });
      currentStages.forEach((stage) => {
        if (observedStages.has(stage)) return;
        observedStages.add(stage);
        stageObserver.observe(stage);
      });
    };

    const disable = (updateState = true) => {
      stageObserver?.disconnect();
      stageMutationObserver?.disconnect();
      stageObserver = null;
      stageMutationObserver = null;
      clearActiveStage(updateState);
    };

    const enable = () => {
      if ((reduceMotion?.matches && !trackWhenReducedMotion) || !('IntersectionObserver' in window)) {
        disable(true);
        return;
      }

      stageObserver?.disconnect();
      stageObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          entry.target.dataset.scrollStoryIntersecting = entry.isIntersecting ? 'true' : 'false';
        });
        updateActiveStage();
      }, { root: null, rootMargin: '-38% 0px -38% 0px', threshold: 0 });
      root.classList.add('scroll-story-enabled');
      syncStoryTargets();

      if ('MutationObserver' in window && !stageMutationObserver) {
        stageMutationObserver = new MutationObserver(syncStoryTargets);
        stageMutationObserver.observe(root, { childList: true, subtree: true });
      }
    };

    const syncMotionPreference = () => {
      if (reduceMotion?.matches && !trackWhenReducedMotion) disable(true);
      else enable();
    };

    syncMotionPreference();
    reduceMotion?.addEventListener?.('change', syncMotionPreference);

    return () => {
      reduceMotion?.removeEventListener?.('change', syncMotionPreference);
      disable(false);
    };
  }, [rootRef, enabled, trackWhenReducedMotion]);

  return activeStage;
}

/**
 * Gather a spread of project cards once its story enters the viewport. The
 * threshold toggles a class only; card geometry and active-stage selection are
 * handled by CSS and useScrollStoryStages respectively.
 */
export function useScrollStoryGather(rootRef, enabled = true) {
  const [isGathered, setIsGathered] = useState(false);

  useEffect(() => {
    const root = rootRef?.current;
    if (!root || !enabled || typeof window === 'undefined') {
      setIsGathered(false);
      return undefined;
    }

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let frameId = 0;

    const updateGatheredState = () => {
      frameId = 0;
      if (reduceMotion?.matches) {
        setIsGathered(false);
        return;
      }

      const rect = root.getBoundingClientRect();
      const next = rect.top < window.innerHeight * 0.25 && rect.bottom > 0;
      setIsGathered((current) => current === next ? current : next);
    };

    const scheduleUpdate = () => {
      if (!frameId) frameId = window.requestAnimationFrame(updateGatheredState);
    };

    const syncMotionPreference = () => {
      if (reduceMotion?.matches) setIsGathered(false);
      scheduleUpdate();
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    reduceMotion?.addEventListener?.('change', syncMotionPreference);
    scheduleUpdate();

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      reduceMotion?.removeEventListener?.('change', syncMotionPreference);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [rootRef, enabled]);

  return isGathered;
}

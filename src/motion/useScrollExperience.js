import { useEffect } from 'react';

const REVEAL_SELECTOR = '[data-scroll-reveal]';
const PARALLAX_SELECTOR = '[data-scroll-parallax-layer]';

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

// Shared GSAP loader: every component that needs scroll-driven motion
// calls loadMotion() instead of importing gsap itself, so the ~150KB of
// gsap/ScrollTrigger/SplitText is fetched (and registered) exactly once,
// however many sections end up needing it, and never as part of any
// page's own first bundle.
let promise: Promise<{
  gsap: typeof import('gsap').default;
  ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger;
  SplitText: typeof import('gsap/SplitText').SplitText;
}> | null = null;

// The intro loader and its hero handover are their own budgeted
// performance windows (Part 3, standing requirement C — no main-thread
// task over 50ms); parsing GSAP is real main-thread work that measured
// well over budget, and every call site below (motion/index.tsx's own
// idle prefetch, WhatIDo's scrub effect, and anything else that ever
// calls whenNear/loadMotion) needs the same gate, not a copy of it each
// — so it lives here, once, underneath loadMotion() itself. Resolves
// immediately if the loader was never pending in the first place (a
// return visit, a direct case-study load with no loader at all), or it
// already finished. While it's running, this waits on two real,
// DOM-observable signals rather than a guessed delay: data-loader
// leaving 'pending', and — set only for a genuine play-through,
// Loader.tsx's handleSkip() never sets it at all — data-handover while
// the hero handover animation is actually still playing.
let loaderClear: Promise<void> | null = null;

function waitForLoaderClear(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  if (!loaderClear) {
    const html = document.documentElement;
    const isClear = () => html.dataset.loader !== 'pending' && html.dataset.handover === undefined;
    loaderClear = isClear()
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          const watcher = new MutationObserver(() => {
            if (isClear()) {
              watcher.disconnect();
              resolve();
            }
          });
          watcher.observe(html, { attributes: true, attributeFilter: ['data-loader', 'data-handover'] });
        });
  }
  return loaderClear;
}

export function loadMotion() {
  if (!promise) {
    promise = waitForLoaderClear()
      .then(() => Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('gsap/SplitText')]))
      .then(([{ default: gsap }, { ScrollTrigger }, { SplitText }]) => {
        gsap.registerPlugin(ScrollTrigger, SplitText);
        return { gsap, ScrollTrigger, SplitText };
      });
  }
  return promise;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Resolves with the loaded GSAP modules once `el` is actually near the
 * viewport, instead of fetching them the moment a component mounts.
 * Resolves immediately if `el` is already in view.
 */
export function whenNear(el: Element, options?: IntersectionObserverInit) {
  return new Promise<Awaited<ReturnType<typeof loadMotion>>>((resolve) => {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        loadMotion().then(resolve);
      }
    }, options);
    io.observe(el);
  });
}

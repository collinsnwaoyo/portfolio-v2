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
// idle prefetch, MyWork's ghost-scrub wiring, and anything else that
// ever calls whenNear/loadMotion) needs the same gate, not a copy of it
// each — so it lives here, once, underneath loadMotion() itself.
// Resolves immediately if the loader was never pending in the first
// place (a return visit, a direct case-study load with no loader at
// all, reduced motion). Otherwise it waits on data-motion-go: a single
// DOM-observable go-ahead Loader.tsx itself sets, once, at the exact
// moment it has decided is safe (Step 7: during the portrait hold, well
// before the handover starts — or immediately on skip, since data-loader
// itself already leaves 'pending' there).
//
// This is deliberately a *signal* the loader fires, not a guessed delay
// gated here — the first call to loadMotion() can come from anywhere
// (MyWork's effect fires on mount, long before the loader reaches its
// hold), so if the gate itself raced to decide "now is safe" it could
// lock in a promise that's waiting on the wrong thing. Whichever
// component calls loadMotion() first, the underlying import() only ever
// actually fires once Loader.tsx flips data-motion-go — that's what
// keeps the parse out of the handover/scroll windows regardless of call
// order.
let loaderClear: Promise<void> | null = null;

function waitForLoaderClear(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  if (!loaderClear) {
    const html = document.documentElement;
    // 'running' (Loader.tsx hands off from the SSR overlay to its own
    // curtain one rAF after mount — Part 3's loader-overlay fix) is
    // deliberately NOT a go-ahead here: it means a genuine play-through
    // is actively mid-sequence, exactly what this gate exists to wait
    // out. Only data-motion-go (the portrait-hold signal) or the loader
    // never having been pending in the first place (skip/return/no-loader
    // — none of which ever pass through 'running' at all) release it.
    const isGo = () => html.dataset.loader === 'done' || html.dataset.loader === undefined || html.dataset.motionGo === '1';
    loaderClear = isGo()
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          const watcher = new MutationObserver(() => {
            if (isGo()) {
              watcher.disconnect();
              resolve();
            }
          });
          watcher.observe(html, { attributes: true, attributeFilter: ['data-loader', 'data-motion-go'] });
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

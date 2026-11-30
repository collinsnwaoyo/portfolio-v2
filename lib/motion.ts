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

export function loadMotion() {
  if (!promise) {
    promise = Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('gsap/SplitText')]).then(
      ([{ default: gsap }, { ScrollTrigger }, { SplitText }]) => {
        gsap.registerPlugin(ScrollTrigger, SplitText);
        return { gsap, ScrollTrigger, SplitText };
      }
    );
  }
  return promise;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Resolves with the loaded GSAP modules once `el` is actually near the
 * viewport, instead of fetching them the moment a component mounts —
 * every section below the fold uses this rather than calling
 * loadMotion() directly, so the homepage's own below-the-fold motion
 * doesn't add GSAP's weight back onto a page load that never scrolls
 * that far (exactly the same reasoning as ScrollTheme's own gate on the
 * second section). Resolves immediately if `el` is already in view.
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

/**
 * Splits [data-anim] elements within `root` into lines (SplitText) and
 * reveals them line by line on scroll — the same treatment ScrollTheme
 * uses for section labels/titles, lifted out so case-study pages (which
 * have no [data-theme] sections for ScrollTheme to find) can use it too.
 * Returns a cleanup function.
 */
export function revealLines(
  root: ParentNode,
  gsap: Awaited<ReturnType<typeof loadMotion>>['gsap'],
  ScrollTrigger: Awaited<ReturnType<typeof loadMotion>>['ScrollTrigger'],
  SplitText: Awaited<ReturnType<typeof loadMotion>>['SplitText'],
  selector = '[data-anim="title"], [data-anim="label"]'
) {
  const splits: InstanceType<typeof SplitText>[] = [];
  const triggers: InstanceType<typeof ScrollTrigger>[] = [];
  const els = Array.from(root.querySelectorAll<HTMLElement>(selector));
  els.forEach((el) => {
    const split = new SplitText(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
    splits.push(split);
    if (el.tagName === 'P') el.setAttribute('role', 'text');
    gsap.set(split.lines, { yPercent: 100 });
    triggers.push(
      ScrollTrigger.create({
        trigger: el,
        start: 'top 85%',
        once: true,
        onEnter: () => {
          gsap.to(split.lines, {
            yPercent: 0,
            duration: 1.0,
            stagger: 0.08,
            ease: 'power3.out',
            onComplete: () => split.revert(),
          });
        },
      })
    );
  });
  return () => {
    triggers.forEach((t) => t.kill());
    splits.forEach((s) => s.revert());
  };
}

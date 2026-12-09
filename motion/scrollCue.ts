// The hero's "View my work" cue fades out and drifts up as the section
// below it fills the viewport, and returns the same way on scroll back
// up — driven directly by scroll position (rAF-throttled, not GSAP),
// reaching opacity 0 once that next section covers 60% of the viewport.
//
// #work's own CSS (components/MyWork/MyWork.module.css) pulls its title
// up into the hero's tail by design, so some of it is already visible
// at rest (scrollY 0) before the user scrolls at all. Measuring coverage
// from zero would start the cue already part-faded on load — this takes
// that resting coverage as a baseline and only fades on progress beyond
// it, so the cue is always opacity 1 right where the page lands.
const FADE_AT_VIEWPORT_COVERAGE = 0.6;
const MAX_DRIFT_PX = 10;

export function wireScrollCue(cueEl: HTMLElement, nextSection: HTMLElement, reducedMotion: boolean): () => void {
  let ticking = false;
  let lastOpacity = -1;
  let baseline: number | null = null;

  function coverage() {
    const viewportHeight = window.innerHeight;
    const rect = nextSection.getBoundingClientRect();
    const visiblePx = Math.min(viewportHeight, rect.bottom) - Math.max(0, rect.top);
    return Math.max(0, Math.min(1, visiblePx / viewportHeight));
  }

  function apply() {
    ticking = false;
    if (baseline === null) baseline = coverage();
    const span = Math.max(0.01, FADE_AT_VIEWPORT_COVERAGE - baseline);
    const progress = Math.max(0, Math.min(1, (coverage() - baseline) / span));
    const opacity = 1 - progress;
    if (Math.abs(opacity - lastOpacity) < 0.01) return;
    lastOpacity = opacity;
    cueEl.style.opacity = String(opacity);
    cueEl.style.transform = reducedMotion ? 'none' : `translateY(${(-MAX_DRIFT_PX * progress).toFixed(2)}px)`;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(apply);
  }

  apply();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
  };
}

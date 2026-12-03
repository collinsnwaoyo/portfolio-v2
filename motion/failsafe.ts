import { LoaderState, DOM_FLAG_SET } from './state';

/**
 * Content must never stay hidden because motion failed to initialise —
 * reproduced live, about 1 in 3 `?intro` loads on a busy page (TV clip,
 * marquee): `motion/engine.ts`'s old `idle()` used a bare
 * `requestIdleCallback` with no `timeout`, which the browser is free to
 * never call at all on a page that's never genuinely idle. GSAP never
 * loaded, so every `motion/index.tsx` reveal (discs, the Case studies
 * title and tiles) stayed hidden at its pre-paint CSS state forever, and
 * ScrollTheme's scroll-driven crossfade never got wired up either.
 *
 * This is the independent safety net, not the fix for that root cause
 * (engine.ts's own `idle()` timeout + eager-start-on-interaction is) —
 * belt and suspenders for *any* reason motion might fail to initialise,
 * known or not, including a GSAP chunk that fails to fetch at all.
 *
 * The escape hatch itself already existed by design: every pre-paint
 * hidden/ghost rule in globals.css is scoped under `html.js` (see that
 * file's own comment — "Fully visible with no JS at all"), so removing
 * that one class is sufficient, on its own, to show every one of them
 * in its final state. The only other piece motion owns that isn't pure
 * CSS is ScrollTheme's body background/theme, which this module has no
 * direct access to (components/ depends on motion/, never the reverse)
 * — registerThemeSync() lets ScrollTheme.tsx hand over its own
 * plain-JS, no-GSAP theme recompute instead.
 */

let triggered = false;
let themeSyncFn: (() => void) | null = null;

/** ScrollTheme.tsx calls this once, at module load, with its own plain-JS theme recompute. */
export function registerThemeSync(fn: () => void) {
  themeSyncFn = fn;
}

function triggerFailSafe(reason: string) {
  if (triggered) return;
  triggered = true;
  if (typeof document !== 'undefined') {
    document.documentElement.classList.remove('js');
  }
  themeSyncFn?.();
  console.warn(
    `[motion] gave up waiting for GSAP (${reason}) — showing every reveal in its final state without animation.`
  );
}

/** motion/engine.ts calls this the moment the GSAP import itself rejects (e.g. a network error), instead of waiting out the watchdog below. */
export function triggerFailSafeNow() {
  triggerFailSafe('GSAP import failed');
}

function isLoaderDoneOrAbsent(): boolean {
  const state = document.documentElement.dataset.loader;
  return state === LoaderState.Done || state === undefined;
}

function armWatchdog() {
  const html = document.documentElement;

  function startTimer() {
    window.setTimeout(() => {
      if (html.dataset.gsapLoaded !== DOM_FLAG_SET) triggerFailSafe('2.5s timeout');
    }, 2500);
  }

  if (isLoaderDoneOrAbsent()) {
    // No loader actually played (a return visit, reduced motion, or a
    // direct case-study load) — the window for ScrollTheme/motion to do
    // their own reveal work the regular way, so the 2.5s budget starts
    // after the page has actually finished loading, not from whenever
    // this module happened to be evaluated.
    if (document.readyState === 'complete') startTimer();
    else window.addEventListener('load', startTimer, { once: true });
    return;
  }

  const watcher = new MutationObserver(() => {
    if (isLoaderDoneOrAbsent()) {
      watcher.disconnect();
      startTimer();
    }
  });
  watcher.observe(html, { attributes: true, attributeFilter: ['data-loader'] });
}

if (typeof window !== 'undefined') {
  armWatchdog();
}

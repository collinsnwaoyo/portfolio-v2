import { LoaderState, DOM_FLAG_SET, HeroLanded } from './state';
import { triggerFailSafeNow } from './failsafe';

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
// task over 50ms); parsing GSAP is real main-thread work, and every call
// site below (motion/index.tsx's own idle prefetch, MyWork's ghost-scrub
// wiring, ScrollTheme's crossfade, and anything else that ever calls
// loadMotion) needs the same gate, not a copy of it each — so it lives
// here, once, underneath loadMotion() itself. Resolves immediately if
// the loader was never pending in the first place (a return visit, a
// direct case-study load with no loader at all, reduced motion).
//
// Gated on the handover actually starting (data-handover), not the
// loader's full end — a stricter version of this gate (wait for
// data-loader='done' outright) was tried and reverted: it measured no
// benefit to the loader's own frame budget (a CPU profile found the
// dominant main-thread cost during the loader is React hydrating the
// whole page tree, landing in the first ~900ms regardless of GSAP's own
// timing — see KNOWN_ISSUES.md #3) while causing a real regression —
// every scroll-reveal, the disc row's entrance, and parallax all depend
// on this promise, so delaying it until ~3.8-4.8s left a visitor who
// scrolls during a genuine (non-skipped) loader play-through with
// nothing revealed at all for that whole window; confirmed via
// disc-reveal-reliability.spec.ts, which deliberately exercises exactly
// that scenario, failing 60/60. data-handover (fired at the loader's own
// ~1900ms mark, after the frame-cycling hold where hydration's cost
// actually concentrates, and before GSAP could realistically collide
// with the handover's own compositor-only animation) is the middle
// ground: clear of the worst of the measured hydration cost, without
// real risk of visibly stalling, without leaving everything that
// depends on this promise unrevealed for several extra seconds.
let loaderClear: Promise<void> | null = null;

function waitForLoaderClear(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  if (!loaderClear) {
    const html = document.documentElement;
    const isGo = () =>
      html.dataset.loader === LoaderState.Done ||
      html.dataset.loader === undefined ||
      html.dataset.handover === DOM_FLAG_SET;
    loaderClear = isGo()
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          const watcher = new MutationObserver(() => {
            if (isGo()) {
              watcher.disconnect();
              resolve();
            }
          });
          watcher.observe(html, { attributes: true, attributeFilter: ['data-loader', 'data-handover'] });
        });
  }
  return loaderClear;
}

// Waits for an idle slice on top of waitForLoaderClear() itself — even
// once the loader is genuinely done, the browser may still be settling
// the handover's own last paint/composite; this is the same
// idle-scheduling motion/index.tsx's own prefetch already did for its
// one call site, moved here so every caller gets it for free, including
// ScrollTheme's crossfade and MyWork's ghost-scrub wiring, which used to
// call loadMotion() directly with no idle wrapping of their own.
//
// Reproduced live: a bare requestIdleCallback with no `timeout` is free
// to never fire at all on a page that's never genuinely idle (a playing
// TV clip, a scrolling marquee) — about 1 in 3 `?intro` loads in
// practice, which then meant GSAP itself never loaded (see
// motion/failsafe.ts for the independent safety net on top of this
// fix). `{ timeout: 300 }` bounds the wait outright, and starting the
// instant the visitor's first scroll/wheel/touch/keydown happens means
// the common case — someone actually using the page — never waits on
// idle scheduling at all.
const EAGER_IDLE_EVENTS = ['scroll', 'wheel', 'touchstart', 'keydown'] as const;

function idle(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      EAGER_IDLE_EVENTS.forEach((ev) => window.removeEventListener(ev, finish));
      resolve();
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(finish, { timeout: 300 });
    } else {
      window.setTimeout(finish, 1);
    }
    EAGER_IDLE_EVENTS.forEach((ev) => window.addEventListener(ev, finish, { once: true, passive: true }));
  });
}

type MotionDebugWindow = Window & {
  __gsapImportStartedAt?: number;
  __gsapImportCount?: number;
  __loadMotionCallCount?: number;
  // The loaded gsap/ScrollTrigger modules themselves, once ready — for
  // tests that need to act on a specific live ScrollTrigger instance
  // (e.g. freezing the case-study page's [data-parallax] scrub before a
  // screenshot, same pattern as __revealDebug in motion/reveal.ts), not
  // for production code to read.
  __motionDebug?: { gsap: unknown; ScrollTrigger: { getAll: () => Array<{ vars: { trigger?: unknown }; kill: () => void }> } };
};

export function loadMotion() {
  // Plain, DOM/window-observable counters and a timestamp — not a
  // network-request URL match (Turbopack names chunks by content hash,
  // e.g. "310vm2bl3xxpt.js", never "gsap"; a test can't tell which
  // request this was from its URL alone). __loadMotionCallCount proves
  // multiple call sites really do call this (MyWork's ghost-scrub
  // wiring, ScrollTheme's crossfade, motion/index.tsx, whenNear);
  // __gsapImportCount proves the import itself only ever actually runs
  // once regardless, since `promise` is memoized below; the timestamp is
  // when that one real import started.
  if (typeof window !== 'undefined') {
    const w = window as MotionDebugWindow;
    w.__loadMotionCallCount = (w.__loadMotionCallCount ?? 0) + 1;
  }
  if (!promise) {
    promise = waitForLoaderClear()
      .then(idle)
      .then(() => {
        if (typeof window !== 'undefined') {
          const w = window as MotionDebugWindow;
          w.__gsapImportStartedAt = performance.now();
          w.__gsapImportCount = (w.__gsapImportCount ?? 0) + 1;
        }
        return Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('gsap/SplitText')]);
      })
      .then(([{ default: gsap }, { ScrollTrigger }, { SplitText }]) => {
        gsap.registerPlugin(ScrollTrigger, SplitText);
        if (typeof document !== 'undefined') document.documentElement.dataset.gsapLoaded = DOM_FLAG_SET;
        if (typeof window !== 'undefined') {
          (window as MotionDebugWindow).__motionDebug = { gsap, ScrollTrigger };
        }
        return { gsap, ScrollTrigger, SplitText };
      })
      .catch((err) => {
        // A network error on the GSAP chunk itself (not just a starved
        // idle callback — see the comment above idle()) gets the exact
        // same recovery, immediately, rather than waiting out
        // failsafe.ts's own 2.5s watchdog. Re-thrown so every existing
        // `.then()` call site's own derived promise still rejects
        // (each has its own `.catch(() => {})` precisely for this, so
        // nothing here becomes an unhandled rejection) — this module's
        // `promise` singleton is left genuinely rejected, not silently
        // swapped for a fake success, since nothing downstream can
        // actually use a GSAP module that was never loaded.
        triggerFailSafeNow();
        throw err;
      });
  }
  return promise;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// The hero portrait's own landing signal (Part 3, Step 9): fired by
// Loader.tsx the instant the window lands on #hero-photo's rect (a
// genuine play-through's hard swap) or immediately on skip — never a
// guessed delay. motion/dither.ts's settle sequence waits on this
// rather than Loader.tsx's own internal timers, so it stays correct
// even if those ever change, and works identically whether the loader
// played, was skipped, or never ran at all (reduced motion, a return
// visit) — in that last case data-loader is never 'pending' in the
// first place, so this resolves immediately with animate:false, the
// same as a skip.
//
// A stored promise, not a one-off addEventListener (Part 3, Step 10
// fix): dither.ts's own start() awaits img.decode() and
// document.fonts.ready before it ever gets here, which routinely takes
// longer than Loader.tsx needs to land — a plain "add a listener and
// wait" would miss an event that already fired. Whichever side calls
// first — Loader.tsx dispatching, or a late subscriber asking —
// creates the same shared promise; the other side's call just resolves
// or reads it, so the order never matters.
let heroPhotoLandedResolve: ((v: { animate: boolean }) => void) | null = null;
let heroPhotoLandedPromise: Promise<{ animate: boolean }> | null = null;

function ensureHeroPhotoLandedPromise(): Promise<{ animate: boolean }> {
  if (!heroPhotoLandedPromise) {
    heroPhotoLandedPromise = new Promise((resolve) => {
      heroPhotoLandedResolve = resolve;
    });
  }
  return heroPhotoLandedPromise;
}

export function dispatchHeroPhotoLanded(animate: boolean) {
  if (typeof window === 'undefined') return;
  ensureHeroPhotoLandedPromise();
  heroPhotoLandedResolve?.({ animate });
  heroPhotoLandedResolve = null;
}

// The loader's own sequence now runs as vanilla JS started by the
// blocking head script (loaderDriver.ts), well before React hydrates
// — it can't call dispatchHeroPhotoLanded() directly (no module
// import reaches it). It sets data-hero-landed on <html> instead, the
// same DOM-attribute-as-source-of-truth pattern data-loader/
// data-handover already use elsewhere in this file. This observer is
// the other half: translating that attribute back into the exact same
// dispatchHeroPhotoLanded() call Loader.tsx used to make directly, so
// motion/dither.ts's waitForHeroPhotoLanding() needs no changes at
// all. Module-level, not routed through any component's effect — the
// signal can fire before React has mounted anything.
if (typeof window !== 'undefined') {
  const html = document.documentElement;
  const relay = () => {
    const landed = html.dataset.heroLanded;
    if (landed === HeroLanded.Animate) dispatchHeroPhotoLanded(true);
    else if (landed === HeroLanded.Instant) dispatchHeroPhotoLanded(false);
  };
  if (html.dataset.heroLanded) relay();
  new MutationObserver(relay).observe(html, { attributes: true, attributeFilter: ['data-hero-landed'] });
}

export function waitForHeroPhotoLanding(): Promise<{ animate: boolean }> {
  if (typeof document === 'undefined') return Promise.resolve({ animate: false });
  const state = document.documentElement.dataset.loader;
  // 'running' is still an actively-playing loader — not a go-ahead, the
  // exact same reasoning as waitForLoaderClear's own isGo() above. Only
  // 'pending' and 'running' genuinely have a landing still to come;
  // everything else (done, skipped, never pending at all) means there
  // is no handover left to wait for.
  if (state !== LoaderState.Pending && state !== LoaderState.Running) {
    return Promise.resolve({ animate: false });
  }
  return ensureHeroPhotoLandedPromise();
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

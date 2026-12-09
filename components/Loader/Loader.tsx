import styles from './Loader.module.css';
import { asset } from '../../lib/paths';
import { loaderFrames } from '../../content/content';
import { loaderDriver } from './loaderDriver';
import { LoaderState, HeroReveal, DOM_FLAG_SET, LOADER_PLAYED_STORAGE_KEY } from '../../motion/state';

// The loader's own visible sequence — frame swaps, window scale steps,
// the curtain, the hero handover FLIP — is no longer a React effect
// (Part 3, architectural follow-up: loader independent of hydration).
// This component now only ever renders static markup, unconditionally
// (no client state gating whether it exists in the DOM — visibility is
// CSS, keyed off data-loader, same as the SSR cobalt overlay in
// app/layout.tsx), plus one trailing <script> that boots
// loaderDriver.ts's own source as plain synchronous JS the instant the
// parser reaches it. That's well before React ever hydrates — the
// loader's first paint and its whole animation can't be blocked by
// React doing its own, separate, necessary work mounting the rest of
// the page underneath it, which is exactly what the frame-gap budget
// in KNOWN_ISSUES.md #3 was dominated by (React hydrating six
// 'use client' sections in one synchronous pass, landing in the first
// ~900ms — entirely orthogonal to the loader's own animation, which
// now simply isn't waiting on it at all).
//
// The whole inner markup is injected via dangerouslySetInnerHTML on the
// outer #loader-root, not as ordinary JSX children — found the hard
// way: with it as normal children, React's hydration pass diffs this
// subtree against what it rendered on the server, and by the time
// hydration actually reaches it (anywhere from tens to hundreds of ms
// later), the vanilla driver has already been toggling frame classes,
// setting inline styles and running WAAPI animations on these same
// nodes for a while — a guaranteed mismatch, which React "fixes" by
// discarding the live DOM and replacing it with a fresh, static
// render, wiping out the running sequence and the Skip button's
// listener entirely (surfaced as Playwright's clicks timing out with
// "element was detached from the DOM, retrying"). A node using
// dangerouslySetInnerHTML has no React children to reconcile in the
// first place, so hydration never touches its contents — exactly the
// "owned by something other than React" escape hatch this needs.
//
// React takes over again only at the handover: motion/engine.ts's own
// module-level observer (not this component) picks up the
// data-hero-landed attribute loaderDriver.ts sets and relays it into
// the exact same dispatchHeroPhotoLanded() API motion/dither.ts already
// depended on, so nothing downstream of the loader needed to change.
//
// No 'use client' — nothing here is client-only. The "Skip intro"
// button's click handling is wired by loaderDriver.ts itself
// (addEventListener, not a React onClick): hydration not being needed
// for Skip to work is the whole point.
const HOP_SCALES = [0.6, 0.65, 0.7, 0.76, 0.82, 0.9, 1];
const FLIP_MS = 300;
const SLIDE_CLASSES = [
  styles.sScreen,
  styles.sScreen,
  styles.sScreen,
  styles.sScreen,
  styles.sScreen,
  styles.sScreen,
  styles.sFace,
];

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// data-src, not src: a first-time visitor's HTML and a returning
// visitor's are byte-for-byte identical (static export, no server-side
// knowledge of localStorage), so these <img> tags exist in the markup
// for every visitor regardless of whether the loader will ever play.
// A real src would have the browser eagerly fetch all five images for
// a returning visitor too, even though data-loader is already 'done'
// and the loader never shows at all — wasted bytes competing with the
// hero image's own LCP request. loaderDriver.ts promotes data-src to
// src itself, synchronously, but only once it has already confirmed
// data-loader === pending — i.e. only when the loader is actually
// about to play, exactly matching what a returning visitor got before
// this component rendered unconditionally (nothing fetched at all).
// Every frame ships as a WebP (the `image` path, also the <img> fallback)
// with an AVIF sibling of the same basename — same data-src lazy-
// promotion approach, extended to the <picture>'s <source> elements via
// data-srcset so a returning visitor's browser never fetches either
// format for a loader that isn't going to play.
function renderPicture(image: string, alt: string): string {
  const avif = image.replace(/\.webp$/, '.avif');
  return (
    `<picture>` +
    `<source data-srcset="${asset(avif)}" type="image/avif" />` +
    `<source data-srcset="${asset(image)}" type="image/webp" />` +
    `<img data-src="${asset(image)}" alt="${escapeHtml(alt)}" />` +
    `</picture>`
  );
}

function renderSlideHtml(index: number): string {
  const frame = loaderFrames[index];
  if (!frame.image) return ''; // a deliberate blank beat
  if (frame.overlayImage) {
    return (
      `<div class="${styles.cd}">` +
      renderPicture(frame.image, frame.alt) +
      `<img class="${styles.disc}" data-src="${asset(frame.overlayImage)}" alt="${escapeHtml(frame.overlayAlt ?? '')}" />` +
      `</div>`
    );
  }
  return renderPicture(frame.image, frame.alt);
}

function buildInnerHtml(driverConfig: object): string {
  const slidesHtml = loaderFrames
    .map(
      (frame, i) =>
        `<div data-slide-index="${i}" class="${styles.slide} ${SLIDE_CLASSES[i] ?? ''}">${renderSlideHtml(i)}</div>`
    )
    .join('');

  return (
    `<div id="loader-curtain" class="${styles.curtain}" aria-hidden="true"></div>` +
    `<div id="loader-win" class="${styles.win}" aria-hidden="true">${slidesHtml}<div id="loader-mask" class="${styles.winMask}"></div></div>` +
    `<div id="loader-meta" class="${styles.meta}" aria-hidden="true"><span>COLLINS NWAOYO</span><span id="loader-count">000</span></div>` +
    `<button type="button" id="loader-skip" class="${styles.skip}">Skip intro</button>` +
    `<script>(${loaderDriver.toString()})(${JSON.stringify(driverConfig)});</script>`
  );
}

export default function Loader() {
  // Only primitives — this gets JSON.stringify'd straight into the
  // inline script. loaderDriver itself never imports motion/state.ts
  // (its source is embedded via .toString(), which only captures a
  // function's own text, never its lexical scope, so nothing it closes
  // over would survive anyway) — every shared constant it needs
  // arrives this way instead.
  const driverConfig = {
    scales: HOP_SCALES,
    flipMs: FLIP_MS,
    onClass: styles.on,
    pendingState: LoaderState.Pending,
    runningState: LoaderState.Running,
    doneState: LoaderState.Done,
    flagSet: DOM_FLAG_SET,
    kickerAttr: HeroReveal.Kicker,
    subAttr: HeroReveal.Sub,
    cueAttr: HeroReveal.Cue,
    storageKey: LOADER_PLAYED_STORAGE_KEY,
  };

  return (
    <div
      id="loader-root"
      className={styles.loader}
      role="dialog"
      aria-label="Loading"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: buildInnerHtml(driverConfig) }}
    />
  );
}

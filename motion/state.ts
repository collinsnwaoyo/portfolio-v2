// The one module every shared, cross-file state value (Part 3,
// regression-safety pass) is exported from — a loader state, a theme
// key, a DOM marker a test or another component matches by string —
// so a renamed or mistyped value fails type-checking at every call
// site instead of silently no-op'ing (a querySelector that matches
// nothing, a lookup that returns undefined, a comparison that's always
// false). Nothing here is behaviour; it's the vocabulary that
// behaviour is written in.

/** html.documentElement.dataset.loader. */
export const LoaderState = {
  Pending: 'pending',
  Running: 'running',
  Done: 'done',
} as const;
export type LoaderState = (typeof LoaderState)[keyof typeof LoaderState];

/** document.body.dataset.pageTheme — which text/ink treatment is live. */
export const PageTheme = {
  Ink: 'ink',
  Paper: 'paper',
} as const;
export type PageTheme = (typeof PageTheme)[keyof typeof PageTheme];

/**
 * Every section's own data-theme attribute (ScrollTheme.tsx's
 * THEME_COLORS is keyed by these same values) — Hero, MyWork,
 * Everything, WhatIDo, ThinkPieces, Contact each set one.
 */
export const ThemeKey = {
  Light: 'light',
  Panel: 'panel',
  Dark: 'dark',
} as const;
export type ThemeKey = (typeof ThemeKey)[keyof typeof ThemeKey];

/** Hero.tsx's data-reveal targets — Loader.tsx's heroIn() queries these by string. */
export const HeroReveal = {
  Kicker: 'kicker',
  Sub: 'sub',
  Cue: 'cue',
} as const;
export type HeroReveal = (typeof HeroReveal)[keyof typeof HeroReveal];

/** MyWork.tsx's data-scrub targets — motion/reveal.ts's scrubGhostReveal takes refs, not selectors, so only MyWork.tsx and tests reference these strings directly. */
export const ScrubTarget = {
  MyworkTitle: 'mywork-title',
  MyworkDesc: 'mywork-desc',
} as const;
export type ScrubTarget = (typeof ScrubTarget)[keyof typeof ScrubTarget];

/**
 * The disc row's own data-anim identifiers — shared between MyWork.tsx
 * (sets them), motion/reveal.ts's wireDiscRow (queries and animates
 * them) and globals.css's pre-paint rule (hides them, guarded by
 * data-revealed — Part 3, Step 10's fix). motion/index.tsx's own
 * generic data-anim scan (title/label/body/card/tile/row) is lower risk
 * — one producer, one consumer, no cross-file pairing bug has actually
 * happened there — so only the disc row's own values are centralised.
 */
export const DiscAnim = {
  Row: 'disc-row',
  Disc: 'disc',
  Outcome: 'disc-outcome',
} as const;
export type DiscAnim = (typeof DiscAnim)[keyof typeof DiscAnim];

/**
 * Plain boolean presence markers (`element.dataset.x === DOM_FLAG_SET`
 * or simply `'x' in element.dataset`) — data-handover, data-revealed,
 * data-float-on, data-gsap-loaded, dither.ts's data-settled. All the same
 * literal value; named so a comparison reads as "the flag is set", not
 * a magic '1'.
 */
export const DOM_FLAG_SET = '1';

/** localStorage key Loader.tsx writes once played, and app/layout.tsx's blocking head script reads back on every later visit. */
export const LOADER_PLAYED_STORAGE_KEY = 'loader-played';

/**
 * html.documentElement.dataset.heroLanded — set by loaderDriver.ts
 * (vanilla, pre-hydration) the instant the hero portrait's handover
 * lands, or on skip. motion/engine.ts's own module-level observer
 * reads this to resolve waitForHeroPhotoLanding() for
 * motion/dither.ts's settle sequence, the same signal
 * dispatchHeroPhotoLanded() used to carry directly from Loader.tsx
 * before the loader became independent of hydration.
 */
export const HeroLanded = {
  Animate: 'animate',
  Instant: 'instant',
} as const;
export type HeroLanded = (typeof HeroLanded)[keyof typeof HeroLanded];

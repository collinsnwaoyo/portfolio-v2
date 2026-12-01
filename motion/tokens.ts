// The one shared set of eases, durations and stagger values for every
// animation in the app (Part 3, Step 2 / requirement C: "no one-off
// values"). Anything that animates imports from here instead of writing
// its own duration or ease string.

export const EASE = {
  // The default "settle" ease for anything entering or moving into rest.
  out: 'power3.out',
  // A snappier, slightly overshooting ease reserved for things that
  // should read as physical/springy (the disc entrance).
  hop: 'back.out(1.6)',
  // For continuous, scroll-scrubbed motion (theme crossfade, parallax):
  // linear in, linear out, nothing that implies a start/end rest state.
  scrub: 'none',
} as const;

export const DURATION = {
  fast: 0.3,
  base: 0.7,
  slow: 1.0,
} as const;

export const STAGGER = {
  tight: 0.05,
  base: 0.08,
  loose: 0.12,
} as const;

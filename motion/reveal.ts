import { loadMotion } from './engine';
import { EASE, DURATION, STAGGER } from './tokens';
import { LoaderState, DOM_FLAG_SET, DiscAnim } from './state';

type Gsap = Awaited<ReturnType<typeof loadMotion>>['gsap'];
type ScrollTrigger = Awaited<ReturnType<typeof loadMotion>>['ScrollTrigger'];
type SplitText = Awaited<ReturnType<typeof loadMotion>>['SplitText'];
type Loaded = { gsap: Gsap; ScrollTrigger: ScrollTrigger; SplitText: SplitText };

/**
 * SplitText's own `mask` option clips each line/char to its box with
 * overflow:hidden — tight enough to cut a tall ascender or descender on
 * some headings. This replaces that with clip-path on the same wrapper,
 * inset *outward* (negative on every side) so the clip box is always a
 * little larger than the glyph's own box, never smaller.
 */
function clipPathMask(maskedEls: HTMLElement[]) {
  const wrappers = new Set<HTMLElement>();
  maskedEls.forEach((el) => {
    const wrapper = el.parentElement;
    if (wrapper) wrappers.add(wrapper);
  });
  wrappers.forEach((wrapper) => {
    wrapper.style.overflow = 'visible';
    wrapper.style.clipPath = 'inset(-0.35em -0.1em -0.25em -0.1em)';
  });
}

/**
 * Every one-shot reveal in this file goes through this one gate instead
 * of calling ScrollTrigger.create/.batch (or an IntersectionObserver)
 * directly. Found while producing Part 3's approval recording: both
 * GSAP's ScrollTrigger and an IntersectionObserver are *edge-triggered*
 * — they fire on a detected transition into view — and a scroll made of
 * a few large, discrete jumps (an automated test, or in principle a very
 * fast flick) can move an element from "below the viewport" to "already
 * scrolled past, above the viewport" without either one ever sampling it
 * in between, so the transition is never observed and the reveal never
 * fires — most of a 14-tile grid failed to reveal at all this way, each
 * one individually wired, no batching needed to reproduce it, and
 * jumping straight to the bottom of the page reproduced the same gap for
 * IntersectionObserver too.
 *
 * This instead keeps a plain list of pending reveals, each caching the
 * absolute document Y at which it should fire (`startY`, a plain
 * number). The check on every scroll tick is just `scrollY >= startY` —
 * no DOM geometry read at all, so it's safe inside ScrollTrigger's own
 * `update` event (fired on its shared ticker, the same one Lenis and
 * every other ScrollTrigger in the app already share — no bespoke
 * `scroll`/`resize` listener). `startY` itself needs one real
 * `getBoundingClientRect()`, but that only ever happens at setup and
 * again on ScrollTrigger's `refresh` event (a real layout change —
 * fonts loading, a resize — not a scroll tick), never inside the
 * per-scroll check itself. A level check, not an edge detector, so
 * however abruptly the scroll happened, the next `update` after it
 * always catches anything now past its line. Already past the line at
 * setup, it fires `onEnter` immediately and synchronously, before any of
 * this machinery is needed at all.
 */
type PendingReveal = { el: HTMLElement; startFraction: number; startY: number; onEnter: () => void };
const pendingReveals: PendingReveal[] = [];
let globalListenersAttached = false;

// A record of every cacheStartY call, keyed by element, kept even after
// the reveal has fired and left pendingReveals — Step 10's own
// diagnostic (motion/reveal.ts owns this, not a one-off test script, so
// the same history is available however a future regression is
// reproduced). Not read by anything in the hot path.
export interface RevealCacheDebugRecord {
  startY: number;
  scrollYAtCache: number;
  docHeightAtCache: number;
  cachedAt: number;
}
const revealCacheDebug = new Map<HTMLElement, RevealCacheDebugRecord>();
if (typeof window !== 'undefined') {
  (window as unknown as { __revealDebug: { pending: PendingReveal[]; cache: Map<HTMLElement, RevealCacheDebugRecord> } }).__revealDebug = {
    pending: pendingReveals,
    cache: revealCacheDebug,
  };
}

function cacheStartY(entry: PendingReveal) {
  // The only getBoundingClientRect() call in this whole mechanism — run
  // once per reveal at setup, and again per reveal whenever something
  // below calls recacheAllStartYs (a real layout change — fonts
  // loading, a resize, the loader finishing — never inside the
  // scroll/update tick).
  entry.startY = entry.el.getBoundingClientRect().top + window.scrollY - window.innerHeight * entry.startFraction;
  revealCacheDebug.set(entry.el, {
    startY: entry.startY,
    scrollYAtCache: window.scrollY,
    docHeightAtCache: document.documentElement.scrollHeight,
    cachedAt: performance.now(),
  });
}

/**
 * Re-measures every still-pending reveal's startY — called on
 * ScrollTrigger's own `refresh` event already, and (Step 10) also after
 * the loader finishes, after fonts are ready, after every image inside
 * a reveal's own section has loaded, and from a ResizeObserver on
 * document.body: layout can keep shifting well after a trigger's own
 * setup measured it once, and nothing before this re-cached it, which
 * is what let a stale startY sit unreachable forever.
 */
function recacheAllStartYs() {
  pendingReveals.forEach(cacheStartY);
  checkPendingReveals();
}

let idleTimer = 0;

function checkPendingReveals() {
  // scrollY is a cheap read (no forced layout) — this is the only thing
  // read on every tick.
  const y = window.scrollY;
  for (let i = pendingReveals.length - 1; i >= 0; i--) {
    if (y >= pendingReveals[i].startY) {
      const entry = pendingReveals[i];
      pendingReveals.splice(i, 1);
      entry.onEnter();
    }
  }
  // Fail-safe (Step 10): a reveal must never be able to stay hidden
  // forever, however stale its cached startY turns out to be. 250ms
  // after scrolling actually stops (this resets on every tick, so it
  // only ever fires once things are genuinely still), anything left
  // pending that's actually sitting in the viewport right now reveals
  // regardless of what its own startY says — a real geometry read, but
  // only once per idle pause, never inside the hot per-tick path above.
  if (pendingReveals.length > 0) {
    clearTimeout(idleTimer);
    idleTimer = window.setTimeout(failSafeRevealVisible, 250);
  }
}

function failSafeRevealVisible() {
  const vh = window.innerHeight;
  for (let i = pendingReveals.length - 1; i >= 0; i--) {
    const entry = pendingReveals[i];
    const rect = entry.el.getBoundingClientRect();
    if (rect.top < vh && rect.bottom > 0) {
      pendingReveals.splice(i, 1);
      entry.onEnter();
    }
  }
}

function ensureGlobalListeners(ScrollTrigger: ScrollTrigger) {
  if (globalListenersAttached) return;
  globalListenersAttached = true;
  // ScrollTrigger has no *global* "a tick happened" event (its own event
  // list is just scrollStart/scrollEnd/refreshInit/refresh/matchMedia/
  // revert) — a trigger's own `onUpdate` is how you ride its per-tick
  // ticker, so this creates one spanning the whole document purely to
  // carry it. It's on the same shared ticker every other ScrollTrigger
  // (and Lenis, if present) already runs on — not a second, competing
  // one — and does no work of its own beyond the cheap scrollY compare.
  ScrollTrigger.create({ trigger: document.documentElement, start: 0, end: 'max', onUpdate: checkPendingReveals });
  ScrollTrigger.addEventListener('refresh', recacheAllStartYs);

  // Step 10: layout can keep shifting well after a reveal's own setup
  // measured its startY once — the loader's own hero/kicker reveal
  // settling, a webfont swap, an image finishing decode after the
  // trigger element itself already had a box to measure, My work's own
  // ghost-scrub heading moving the whole section underneath everything
  // below it. Each of these re-measures every still-pending reveal, not
  // just whichever one happened to be "near" the change.
  if (document.documentElement.dataset.loader === LoaderState.Pending) {
    // 'done' specifically, not merely "not pending": 'running' fires
    // almost immediately (Loader.tsx hands off from the SSR overlay one
    // rAF after mount), long before the hero reveal it drives — the
    // kicker sliding in, My work's title/explainer settling — has
    // actually finished moving things around underneath it. 'done' is
    // the loader's own genuine end.
    const loaderObserver = new MutationObserver(() => {
      if (document.documentElement.dataset.loader === LoaderState.Done) {
        loaderObserver.disconnect();
        recacheAllStartYs();
      }
    });
    loaderObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-loader'] });
  }
  document.fonts?.ready.then(recacheAllStartYs).catch(() => {});
  document.querySelectorAll('img').forEach((img) => {
    if (!img.complete) img.addEventListener('load', recacheAllStartYs, { once: true });
  });
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(recacheAllStartYs).observe(document.body);
  }
}

function revealOnEnter(
  trigger: HTMLElement,
  ScrollTrigger: ScrollTrigger,
  startFraction: number,
  onEnter: () => void
): () => void {
  const line = window.innerHeight * startFraction;
  if (trigger.getBoundingClientRect().top <= line) {
    onEnter();
    return () => {};
  }
  ensureGlobalListeners(ScrollTrigger);
  const entry: PendingReveal = { el: trigger, startFraction, startY: 0, onEnter };
  cacheStartY(entry);
  pendingReveals.push(entry);
  return () => {
    const idx = pendingReveals.indexOf(entry);
    if (idx !== -1) pendingReveals.splice(idx, 1);
  };
}

/**
 * The one split-text reveal utility in the app — replaces the three
 * separate implementations MOTION_AUDIT.md §3.C found (ScrollTheme's own
 * inline version, lib/motion's old revealLines, Contact's bespoke chars
 * version). `el` starts at opacity:0 under html.js (globals.css) — the
 * CSS pre-paint state — so there is no flash of its plain, unsplit text:
 * the very same tick SplitText creates the line/char nodes, this sets
 * them to their own hidden (yPercent:100) position AND lifts the
 * parent's opacity back to 1, so nothing is ever visible except already
 * individually transform-hidden pieces.
 */
export function revealText(el: HTMLElement, { gsap, ScrollTrigger, SplitText }: Loaded, type: 'lines' | 'chars' = 'lines') {
  const split = new SplitText(el, {
    type,
    mask: type,
    [type === 'lines' ? 'linesClass' : 'charsClass']: 'split-' + (type === 'lines' ? 'line' : 'char'),
  });
  const pieces = (type === 'lines' ? split.lines : split.chars) as HTMLElement[];
  if (el.tagName === 'P') el.setAttribute('role', 'text');
  clipPathMask(pieces);
  gsap.set(pieces, { yPercent: 100 });
  el.style.opacity = '1';

  const cancel = revealOnEnter(el, ScrollTrigger, 0.85, () => {
    gsap.to(pieces, {
      yPercent: 0,
      duration: type === 'chars' ? DURATION.base : DURATION.slow,
      stagger: type === 'chars' ? STAGGER.tight : STAGGER.base,
      ease: EASE.out,
      onComplete: () => {
        el.dataset.revealed = DOM_FLAG_SET;
        split.revert();
      },
    });
  });

  return () => {
    cancel();
    split.revert();
  };
}

/**
 * Body text / card groups: fade + rise from their CSS pre-paint state.
 * Grouped by nearest ancestor <section>, one trigger per section — a
 * section's own body/card elements reveal together, staggered, the
 * moment *that section* crosses 85%, and a later section down the page
 * never has to wait for an earlier one's elements to finish first.
 *
 * No `clearProps` on completion: it exists to hand a property back to
 * CSS once a competing rule (a hover/idle state) needs it, but nothing
 * else ever touches a body/card element's own opacity or transform —
 * clearProps here would just remove GSAP's inline end state and let the
 * *unconditional* html.js pre-paint rule (still matching; that class
 * never leaves <html>) silently reapply, pinning it hidden forever. This
 * was a real bug, found producing Part 3's approval recording, and the
 * same reasoning applies to every reveal below except the disc's own
 * entrance, which genuinely does need to hand `transform` back to its
 * hover rule.
 */
export function revealFadeUp(els: HTMLElement[], { gsap, ScrollTrigger }: Loaded) {
  if (els.length === 0) return () => {};
  const groups = new Map<Element, HTMLElement[]>();
  els.forEach((el) => {
    const section = el.closest('section') ?? document.body;
    const group = groups.get(section) ?? [];
    group.push(el);
    groups.set(section, group);
  });

  const cancels: Array<() => void> = [];
  groups.forEach((group) => {
    cancels.push(
      revealOnEnter(group[0], ScrollTrigger, 0.85, () => {
        gsap.to(group, {
          y: 0,
          opacity: 1,
          duration: DURATION.base,
          stagger: { each: STAGGER.loose, grid: 'auto', axis: 'y' },
          ease: EASE.out,
          onComplete: () => {
            group.forEach((el) => {
              el.dataset.revealed = DOM_FLAG_SET;
            });
          },
        });
      })
    );
  });
  return () => cancels.forEach((c) => c());
}

/**
 * Masonry/grid tiles and list rows each reveal independently through
 * revealOnEnter, one trigger per element, rather than ScrollTrigger's own
 * `batch()` grouping. Found while producing Part 3's approval recording:
 * batch() reliably animates whichever elements happen to cross its start
 * line in the exact same scroll tick, but silently drops the rest —
 * most of a 14-tile grid never fired at all, left pinned at their
 * pre-paint clip-path/transform permanently, which is a correctness bug
 * batch()'s own grouping isn't worth risking. Each tile/row still gets
 * the same duration/ease as before; the only thing lost is the cosmetic
 * "several reveal in the same stagger burst" when more than one crosses
 * in one scroll tick — an acceptable trade for every tile/row reliably
 * revealing at all.
 */
function revealEach(
  els: HTMLElement[],
  ScrollTrigger: ScrollTrigger,
  startFraction: number,
  animate: (el: HTMLElement) => void
): () => void {
  const cancels = els.map((el) => revealOnEnter(el, ScrollTrigger, startFraction, () => animate(el)));
  return () => cancels.forEach((c) => c());
}

/**
 * Masonry/grid tiles: clip-path + rise, with their own cover image zoom.
 * `clipPath: 'inset(0% 0% 0% 0%)'` is the *animated* end-state, not a
 * genuine "no clip" — it still clips anything that later moves outside
 * the tile's own (un-transformed) box, which the cover's hover-lift
 * (translateY(-4px), Everything.module.css) and its hover ring do. Found
 * via a hover test on every cover type at 1440px: the ring's top edge
 * came back unpainted every time. onComplete drops the clip-path
 * entirely once the reveal is actually done, so nothing inside the tile
 * can ever be clipped by it again.
 */
export function revealTiles(tiles: HTMLElement[], { gsap, ScrollTrigger }: Loaded) {
  return revealEach(tiles, ScrollTrigger, 0.9, (tile) => {
    gsap.to(tile, {
      y: 0,
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: DURATION.base,
      ease: EASE.out,
      onComplete: () => {
        tile.dataset.revealed = DOM_FLAG_SET;
        tile.style.clipPath = 'none';
      },
    });
    const cover = tile.querySelector<HTMLElement>('[data-anim="tile-cover"]');
    if (cover) {
      gsap.to(cover, {
        scale: 1,
        duration: DURATION.base,
        ease: EASE.out,
        onComplete: () => {
          cover.dataset.revealed = DOM_FLAG_SET;
        },
      });
    }
  });
}

/** List rows: slide in from the left + fade. */
export function revealRows(rows: HTMLElement[], { gsap, ScrollTrigger }: Loaded) {
  return revealEach(rows, ScrollTrigger, 0.85, (row) => {
    gsap.to(row, {
      x: 0,
      opacity: 1,
      duration: DURATION.base,
      ease: EASE.out,
      onComplete: () => {
        row.dataset.revealed = DOM_FLAG_SET;
      },
    });
  });
}

/**
 * A hero/detail image: clip-path reveal, optionally with a scrub
 * parallax child. Same "inset(0) still clips" trap as revealTiles above
 * — dropped to clip-path:none on completion for the same reason.
 */
export function revealImage(el: HTMLElement, { gsap, ScrollTrigger }: Loaded) {
  return revealOnEnter(el, ScrollTrigger, 0.85, () => {
    gsap.to(el, {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: DURATION.slow,
      ease: EASE.out,
      onComplete: () => {
        el.dataset.revealed = DOM_FLAG_SET;
        el.style.clipPath = 'none';
      },
    });
  });
}

export function parallax(el: HTMLElement, { gsap }: Loaded) {
  const tween = gsap.to(el, {
    yPercent: -8,
    ease: EASE.scrub,
    scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
  });
  return () => {
    tween.scrollTrigger?.kill();
    tween.kill();
  };
}

/**
 * The disc row's entrance: discs rise strongly (back.out overshoot) with
 * their outcome labels following just behind, then — only once settled —
 * the idle float is switched on (CSS keeps it paused by default
 * specifically so this can gate it). This is the one bespoke, non-generic
 * entrance in the app (Part 3, Step 4): the discs' own spin is a
 * separate, always-on CSS animation on their inner element, never
 * touched here — this only ever moves the outer wrapper.
 */
export function wireDiscRow(row: HTMLElement, { gsap, ScrollTrigger }: Loaded) {
  const discs = Array.from(row.querySelectorAll<HTMLElement>(`[data-anim="${DiscAnim.Disc}"]`));
  const outcomes = Array.from(row.querySelectorAll<HTMLElement>(`[data-anim="${DiscAnim.Outcome}"]`));
  if (discs.length === 0) return () => {};

  return revealOnEnter(row, ScrollTrigger, 0.8, () => {
    const tl = gsap.timeline({
      onComplete: () => {
        row.dataset.floatOn = DOM_FLAG_SET;
        // Step 10's real, 100%-reproducing bug: clearProps removes the
        // inline opacity/transform GSAP had been holding, and
        // globals.css's [data-anim='disc']/[data-anim='disc-outcome']
        // pre-paint rule is unconditional (html.js never leaves <html>)
        // — the instant the inline override is gone, that rule matches
        // again and snaps every disc straight back to hidden, every
        // single time. data-revealed is what actually stops it: set
        // before clearProps runs, so by the time the inline override
        // is removed, globals.css's own :not([data-revealed]) guard
        // already excludes these elements, and nothing hides them.
        [...discs, ...outcomes].forEach((el) => {
          el.dataset.revealed = DOM_FLAG_SET;
        });
        gsap.set([...discs, ...outcomes], { clearProps: 'opacity,transform' });
      },
    });
    tl.to(discs, {
      y: 0,
      rotate: 0,
      scale: 1,
      opacity: 1,
      duration: DURATION.slow,
      stagger: STAGGER.loose,
      ease: EASE.hop,
    });
    tl.to(outcomes, { opacity: 1, duration: DURATION.fast + 0.1, stagger: STAGGER.loose, delay: 0.15 }, 0);
  });
}

export function countUp(el: HTMLElement, { gsap, ScrollTrigger }: Loaded) {
  const original = el.textContent ?? '';
  const match = original.match(/^(\D*)(\d[\d,]*)([\s\S]*)$/);
  if (!match) return () => {};
  const [, prefix, digits, suffix] = match;
  const target = parseInt(digits.replace(/,/g, ''), 10);
  if (!Number.isFinite(target)) return () => {};
  const counter = { value: 0 };

  return revealOnEnter(el, ScrollTrigger, 0.85, () => {
    el.textContent = `${prefix}0${suffix}`;
    gsap.to(counter, {
      value: target,
      duration: DURATION.slow + 0.2,
      ease: EASE.out,
      onUpdate: () => {
        el.textContent = `${prefix}${Math.round(counter.value).toLocaleString()}${suffix}`;
      },
    });
  });
}

/**
 * The first screen's "ghost" entrance (Part 3, Step 8): My work's title
 * and its explainer paragraph sit below the fold at a rest opacity
 * (translateY(60px) on load — the CSS pre-paint state, see globals.css's
 * [data-scrub="mywork-title"]/[data-scrub="mywork-desc"] rules, which
 * apply unconditionally, not just while html.js — this is their resting
 * ghost state, not just a pre-paint flash guard). Scrubbed, not
 * triggered: from the very top of the page (scrollY 0) to the moment
 * the title's own top reaches 30% of the viewport, they animate up to
 * full opacity/position in lockstep with scroll position — scroll back
 * up and they return to the ghost state, exactly like any other scrub
 * (ScrollTrigger's own scrub option, not a once:true trigger). The
 * explainer runs the same range but starts 10% into it, ending at the
 * same point, so it visibly follows the title in. Everything else in
 * the section (the TV, the discs) is unaffected — motion/index.tsx's
 * own ordinary once:true reveals still own those.
 *
 * Rest opacity was 0.2 originally for both; raised — unlike a once-
 * triggered reveal, this ghost state is visible on screen, readable,
 * for a real stretch of scrolling before the scrub reaches its own end
 * point, not only while off-screen before the user gets there — but
 * raised separately per element, each to its own measured WCAG floor
 * plus one step of margin (globals.css has the numbers): 0.46 for the
 * title (large bold text, only needs 3:1) and 0.66 for the desc
 * (normal-weight text, needs 4.5:1), so the title keeps as much of the
 * ghost effect as correctness allows instead of both sharing the
 * stricter figure.
 */
export function scrubGhostReveal(titleEl: HTMLElement, descEl: HTMLElement | null, { gsap }: Loaded) {
  const endY = Math.max(1, titleEl.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3);

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: document.body,
      start: 0,
      end: endY,
      scrub: 0.6,
    },
  });
  tl.fromTo(titleEl, { opacity: 0.46, y: 60 }, { opacity: 1, y: 0, ease: 'none', duration: 1 }, 0);
  if (descEl) {
    tl.fromTo(descEl, { opacity: 0.66, y: 60 }, { opacity: 1, y: 0, ease: 'none', duration: 0.9 }, 0.1);
  }

  return () => {
    tl.scrollTrigger?.kill();
    tl.kill();
  };
}

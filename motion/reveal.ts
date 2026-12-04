import { loadMotion } from './engine';
import { EASE, DURATION, STAGGER } from './tokens';
import { DOM_FLAG_SET, DiscAnim, LoaderState } from './state';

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
 * of calling ScrollTrigger.create/.batch directly. Found while producing
 * Part 3's approval recording: a scroll made of a few large, discrete
 * jumps (an automated test, or in principle a very fast flick) can move
 * an element from "below the viewport" to "already scrolled past, above
 * the viewport" without an edge-triggered observer ever sampling it in
 * between, so the transition is never observed and the reveal never
 * fires — most of a 14-tile grid failed to reveal at all this way.
 *
 * This is one shared IntersectionObserver (rootMargin "0px 0px -15% 0px"
 * — a target reveals once it's within the top 85% of the viewport), not
 * a cached-position level-check: the browser's own intersection tracking
 * is what decides, continuously, against each target's real, current
 * box, so there is nothing here that can go stale and nothing to
 * re-measure after a layout shift. The jump case above is handled by the
 * same callback that handles everything else: IntersectionObserver's own
 * `entry.boundingClientRect` (already computed by the browser — no
 * extra `getBoundingClientRect()` call) tells us when a target's `bottom`
 * is already above the viewport (`< 0`) on whichever callback is the
 * first one it gets, meaning the jump carried it clean past without ever
 * reporting it as intersecting — that reveals immediately too.
 *
 * One more edge the 85% line alone can't resolve, on its own:
 * IntersectionObserver is edge-triggered — it only calls back when a
 * target's own intersection ratio actually *crosses* a threshold — so a
 * scroll made of one or a few large, discrete jumps (an automated test,
 * or in principle a very fast flick) can carry a small target straight
 * from "nowhere near the viewport" (ratio 0) to "already scrolled past"
 * (ratio *still* 0, just on the opposite side) without the ratio ever
 * having been anything but zero in between. Nothing crossed, so nothing
 * calls back, ever — `entry.boundingClientRect.bottom < 0` inside the
 * callback above only helps on whichever callback the browser actually
 * delivers, and this is exactly the case where it delivers none at all.
 * The pre-rebuild mechanism's own failSafeRevealVisible existed for
 * this (250ms after scrolling stops, anything left pending gets a real,
 * direct geometry read and reveals if it's sitting in the viewport —
 * the full viewport, not just the top 85% of it). Restored here without
 * a cached position or a `getBoundingClientRect` call of this file's
 * own, but as two separate checks, because they answer two different
 * questions:
 *
 * 1. "Did this jump clean over the 85% line without ever generating an
 *    intersection event?" — re-asked, at idle, against revealObserver
 *    itself (the same -15% root everything else here uses) by
 *    unobserving then re-observing: that always forces a fresh,
 *    non-edge-triggered callback reflecting the target's real, current
 *    intersection against *that* root, which is exactly what fixes the
 *    jumped-clean-over case.
 * 2. "Is this sitting on screen at all, just below the 85% line, with
 *    no more scrolling ever coming to carry it across?" — this is the
 *    excluded-bottom-15% case failSafeRevealVisible actually existed
 *    for, and re-observing revealObserver can't answer it: a target
 *    genuinely outside the -15% root correctly, accurately keeps
 *    reporting "not intersecting" there forever, no matter how many
 *    times it's re-observed — that's not a bug in the re-observe, it's
 *    the right answer to the wrong question. Answered instead with a
 *    second, separate IntersectionObserver with no rootMargin at all
 *    ("on screen", full stop), also forced fresh via the same
 *    unobserve-then-observe trick at the same idle moment — never
 *    polled continuously, only ever forced at idle, so there's nothing
 *    kept or cached between checks either.
 *
 * Both observers share the same revealNow/revealCallbacks bookkeeping,
 * so whichever one answers "yes" first wins and the other's own fresh
 * callback (if it fires a moment later) is a harmless no-op.
 */
let revealObserver: IntersectionObserver | null = null;
let idleVisibilityObserver: IntersectionObserver | null = null;
const revealCallbacks = new Map<Element, () => void>();
let scrollIdleTimer = 0;
let scrollFailSafeArmed = false;

function revealNow(target: Element) {
  const onEnter = revealCallbacks.get(target);
  if (!onEnter) return;
  revealCallbacks.delete(target);
  revealObserver?.unobserve(target);
  idleVisibilityObserver?.unobserve(target);
  // Same idea as wireDiscRow's own entranceStartedAt (motion/reveal.ts,
  // further down) — a plain timestamp marking the moment a reveal
  // actually triggers, whichever path did it, so a test can measure
  // "how long until this started" without caring which one fired or
  // waiting out a multi-line/char stagger's own full animated duration.
  if (target instanceof HTMLElement) target.dataset.revealTriggeredAt = String(performance.now());
  onEnter();
}

function ensureIdleVisibilityObserver(): IntersectionObserver {
  if (idleVisibilityObserver) return idleVisibilityObserver;
  idleVisibilityObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!revealCallbacks.has(entry.target)) return;
      if (entry.isIntersecting) revealNow(entry.target);
    });
  });
  return idleVisibilityObserver;
}

/**
 * Debounced 250ms after the last 'scroll' event — re-observes every
 * still-pending target on both observers (see the big comment above).
 */
function scheduleIdleCheck() {
  window.clearTimeout(scrollIdleTimer);
  scrollIdleTimer = window.setTimeout(() => {
    const observer = revealObserver;
    if (!observer) return;
    const visibilityObserver = ensureIdleVisibilityObserver();
    revealCallbacks.forEach((_, target) => {
      observer.unobserve(target);
      observer.observe(target);
      visibilityObserver.unobserve(target);
      visibilityObserver.observe(target);
    });
  }, 250);
}

function armScrollFailSafe() {
  if (scrollFailSafeArmed || typeof window === 'undefined') return;
  scrollFailSafeArmed = true;
  window.addEventListener('scroll', scheduleIdleCheck, { passive: true });
}

// Same pattern as ScrollTheme.tsx's own waitForLoaderToEnd (components/
// can't be imported from here, motion/ is the other way round — so this
// is a second, small copy of the same data-loader check, not a shared
// import). scheduleIdleCheck's own debounce is otherwise armed only by a
// 'scroll' event — on a landing with no scroll at all (a direct visit,
// or a case-study page with everything already on screen), nothing ever
// fires it, so a target already sitting in the excluded bottom 15% band
// on first paint would stay pending forever. Waiting for the loader to
// genuinely end (not just reach handover, the looser gate loadMotion()
// itself waits for) before this fires means it never races the loader's
// own in-progress reveal/hide sequence on a real play-through.
function waitForLoaderToEnd(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  const html = document.documentElement;
  const isDone = () => html.dataset.loader !== LoaderState.Pending && html.dataset.loader !== LoaderState.Running;
  if (isDone()) return Promise.resolve();
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (isDone()) {
        observer.disconnect();
        resolve();
      }
    });
    observer.observe(html, { attributes: true, attributeFilter: ['data-loader'] });
  });
}

/**
 * Called once, right after a route's reveals are first wired
 * (motion/index.tsx's wireUp) — scheduleIdleCheck's own debounce is
 * otherwise only armed by scrolling, so a landing with no scroll at all
 * would never get the scroll-idle fail-safe's benefit on first paint.
 */
export function armLandingIdleCheck() {
  if (typeof window === 'undefined') return;
  waitForLoaderToEnd().then(scheduleIdleCheck);
}

function ensureRevealObserver(): IntersectionObserver {
  if (revealObserver) return revealObserver;
  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!revealCallbacks.has(entry.target)) return;
        const scrolledPast = entry.boundingClientRect.bottom < 0;
        if (!entry.isIntersecting && !scrolledPast) return;
        revealNow(entry.target);
      });
    },
    { rootMargin: '0px 0px -15% 0px' }
  );
  return revealObserver;
}

function revealOnEnter(trigger: HTMLElement, onEnter: () => void): () => void {
  const observer = ensureRevealObserver();
  armScrollFailSafe();
  revealCallbacks.set(trigger, onEnter);
  observer.observe(trigger);
  return () => {
    revealCallbacks.delete(trigger);
    observer.unobserve(trigger);
    idleVisibilityObserver?.unobserve(trigger);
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
export function revealText(el: HTMLElement, { gsap, SplitText }: Loaded, type: 'lines' | 'chars' = 'lines') {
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

  const cancel = revealOnEnter(el, () => {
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
export function revealFadeUp(els: HTMLElement[], { gsap }: Loaded) {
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
      revealOnEnter(group[0], () => {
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
function revealEach(els: HTMLElement[], animate: (el: HTMLElement) => void): () => void {
  const cancels = els.map((el) => revealOnEnter(el, () => animate(el)));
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
export function revealTiles(tiles: HTMLElement[], { gsap }: Loaded) {
  return revealEach(tiles, (tile) => {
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
export function revealRows(rows: HTMLElement[], { gsap }: Loaded) {
  return revealEach(rows, (row) => {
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
export function revealImage(el: HTMLElement, { gsap }: Loaded) {
  return revealOnEnter(el, () => {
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
export function wireDiscRow(row: HTMLElement, { gsap }: Loaded) {
  const discs = Array.from(row.querySelectorAll<HTMLElement>(`[data-anim="${DiscAnim.Disc}"]`));
  const outcomes = Array.from(row.querySelectorAll<HTMLElement>(`[data-anim="${DiscAnim.Outcome}"]`));
  if (discs.length === 0) return () => {};

  let fired = false;
  function trigger() {
    if (fired) return;
    fired = true;
    // A plain, DOM-observable timestamp of the moment the entrance tween
    // actually starts (not a network-request match — same reasoning as
    // engine.ts's own __gsapImportStartedAt) — the only reliable way for
    // a test to measure "how long after the jump did the entrance start"
    // without guessing at GSAP's own tween-progress timing.
    row.dataset.entranceStartedAt = String(performance.now());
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
  }

  // Its own observer, not the shared revealOnEnter gate: a 25%-visible
  // threshold (not a rootMargin line), same number the row always used
  // (0.8 of a viewport in from the bottom worked out close to this in
  // practice) — kept separate because disc entrance timing is the one
  // thing a test measures directly (entranceStartedAt), and a dedicated
  // observer with its own fixed threshold is one less thing that moves
  // if the shared reveal gate's own margin ever changes for everything
  // else. Same `bottom < 0` immediate-reveal case as revealOnEnter: a
  // jump landing past the row entirely still starts the entrance.
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) trigger();
      });
    },
    { threshold: 0.25 }
  );
  observer.observe(row);
  return () => observer.disconnect();
}

export function countUp(el: HTMLElement, { gsap }: Loaded) {
  const original = el.textContent ?? '';
  const match = original.match(/^(\D*)(\d[\d,]*)([\s\S]*)$/);
  if (!match) return () => {};
  const [, prefix, digits, suffix] = match;
  const target = parseInt(digits.replace(/,/g, ''), 10);
  if (!Number.isFinite(target)) return () => {};
  const counter = { value: 0 };

  return revealOnEnter(el, () => {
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

// Armed once, never disarmed — the ghost scrub is mounted once for the
// page's whole life (MyWork.tsx, on mount), so there's exactly one of
// these regardless. Debounced: a resize, a font swap and several image
// loads in quick succession (the TV's own poster, every grid cover)
// should cost one refresh, not one per event.
let ghostResizeArmed = false;
function armGhostResize(ScrollTrigger: ScrollTrigger) {
  if (ghostResizeArmed) return;
  ghostResizeArmed = true;
  if (typeof ResizeObserver === 'undefined') return;
  let timer = 0;
  const observer = new ResizeObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
  });
  observer.observe(document.body);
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
export function scrubGhostReveal(titleEl: HTMLElement, descEl: HTMLElement | null, { gsap, ScrollTrigger }: Loaded) {
  armGhostResize(ScrollTrigger);

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: document.body,
      start: 0,
      // A function, not a number measured once: `invalidateOnRefresh`
      // tells ScrollTrigger to call this again on every refresh rather
      // than reuse whatever it measured at setup, which is what lets
      // the debounced ResizeObserver below (armGhostResize) actually
      // fix anything — a plain cached number would still go stale even
      // with refresh() being called on it.
      end: () => Math.max(1, titleEl.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3),
      scrub: 0.6,
      invalidateOnRefresh: true,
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

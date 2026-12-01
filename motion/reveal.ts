import { loadMotion } from './engine';
import { EASE, DURATION, STAGGER } from './tokens';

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
export function revealText(
  el: HTMLElement,
  { gsap, ScrollTrigger, SplitText }: Loaded,
  type: 'lines' | 'chars' = 'lines'
) {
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

  const trigger = ScrollTrigger.create({
    trigger: el,
    start: 'top 85%',
    once: true,
    onEnter: () => {
      gsap.to(pieces, {
        yPercent: 0,
        duration: type === 'chars' ? DURATION.base : DURATION.slow,
        stagger: type === 'chars' ? STAGGER.tight : STAGGER.base,
        ease: EASE.out,
        onComplete: () => split.revert(),
      });
    },
  });

  return () => {
    trigger.kill();
    split.revert();
  };
}

/**
 * Body text / card groups: fade + rise from their CSS pre-paint state.
 * Grouped by nearest ancestor <section> and given one trigger per
 * section (not one trigger for the whole page) — the original,
 * per-section behaviour: a section's own body/card elements reveal
 * together, staggered, the moment *that section* crosses 85%, and a
 * later section down the page never has to wait for an earlier one's
 * elements to finish animating first.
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

  const triggers: InstanceType<ScrollTrigger>[] = [];
  groups.forEach((group) => {
    triggers.push(
      ScrollTrigger.create({
        trigger: group[0],
        start: 'top 85%',
        once: true,
        onEnter: () => {
          gsap.to(group, {
            y: 0,
            opacity: 1,
            duration: DURATION.base,
            stagger: { each: STAGGER.loose, grid: 'auto', axis: 'y' },
            ease: EASE.out,
            onComplete: () => gsap.set(group, { clearProps: 'transform,opacity' }),
          });
        },
      })
    );
  });
  return () => triggers.forEach((t) => t.kill());
}

/** Masonry/grid tiles: clip-path + rise, with their own cover image zoom. */
export function revealTiles(tiles: HTMLElement[], { gsap, ScrollTrigger }: Loaded) {
  if (tiles.length === 0) return () => {};
  const triggers = ScrollTrigger.batch(tiles, {
    start: 'top 90%',
    onEnter: (batch) => {
      gsap.to(batch, {
        y: 0,
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: DURATION.base,
        stagger: STAGGER.base,
        ease: EASE.out,
        onComplete: () => gsap.set(batch, { clearProps: 'transform,clipPath' }),
      });
      const covers = batch
        .map((tile) => tile.querySelector<HTMLElement>('[data-anim="tile-cover"]'))
        .filter((el): el is HTMLElement => !!el);
      gsap.to(covers, {
        scale: 1,
        duration: DURATION.base,
        stagger: STAGGER.base,
        ease: EASE.out,
        onComplete: () => gsap.set(covers, { clearProps: 'transform' }),
      });
    },
    once: true,
  }) as InstanceType<ScrollTrigger>[];
  return () => triggers.forEach((t) => t.kill());
}

/** List rows: slide in from the left + fade. */
export function revealRows(rows: HTMLElement[], { gsap, ScrollTrigger }: Loaded) {
  if (rows.length === 0) return () => {};
  const triggers = ScrollTrigger.batch(rows, {
    start: 'top 85%',
    onEnter: (batch) =>
      gsap.to(batch, {
        x: 0,
        opacity: 1,
        duration: DURATION.base,
        stagger: STAGGER.base,
        ease: EASE.out,
        onComplete: () => gsap.set(batch, { clearProps: 'transform,opacity' }),
      }),
    once: true,
  }) as InstanceType<ScrollTrigger>[];
  return () => triggers.forEach((t) => t.kill());
}

/** A hero/detail image: clip-path reveal, optionally with a scrub parallax child. */
export function revealImage(el: HTMLElement, { gsap, ScrollTrigger }: Loaded) {
  const trigger = ScrollTrigger.create({
    trigger: el,
    start: 'top 85%',
    once: true,
    onEnter: () => {
      gsap.to(el, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: DURATION.slow,
        ease: EASE.out,
        onComplete: () => gsap.set(el, { clearProps: 'clipPath' }),
      });
    },
  });
  return () => trigger.kill();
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
  const discs = Array.from(row.querySelectorAll<HTMLElement>('[data-anim="disc"]'));
  const outcomes = Array.from(row.querySelectorAll<HTMLElement>('[data-anim="disc-outcome"]'));
  if (discs.length === 0) return () => {};
  const trigger = ScrollTrigger.create({
    trigger: row,
    start: 'top 80%',
    once: true,
    onEnter: () => {
      const tl = gsap.timeline({
        onComplete: () => {
          row.dataset.floatOn = '1';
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
    },
  });
  return () => trigger.kill();
}

export function countUp(el: HTMLElement, { gsap, ScrollTrigger }: Loaded) {
  const original = el.textContent ?? '';
  const match = original.match(/^(\D*)(\d[\d,]*)([\s\S]*)$/);
  if (!match) return () => {};
  const [, prefix, digits, suffix] = match;
  const target = parseInt(digits.replace(/,/g, ''), 10);
  if (!Number.isFinite(target)) return () => {};
  const counter = { value: 0 };
  const trigger = ScrollTrigger.create({
    trigger: el,
    start: 'top 85%',
    once: true,
    onEnter: () => {
      el.textContent = `${prefix}0${suffix}`;
      gsap.to(counter, {
        value: target,
        duration: DURATION.slow + 0.2,
        ease: EASE.out,
        onUpdate: () => {
          el.textContent = `${prefix}${Math.round(counter.value).toLocaleString()}${suffix}`;
        },
      });
    },
  });
  return () => trigger.kill();
}

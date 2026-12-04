'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { loadMotion, prefersReducedMotion } from './engine';
import { revealText, revealFadeUp, revealTiles, revealRows, revealImage, parallax, countUp, wireDiscRow, armLandingIdleCheck } from './reveal';
import { DiscAnim, DOM_FLAG_SET } from './state';

/**
 * The single owner of every page-level entrance animation (Part 3, Step
 * 2 of MOTION_AUDIT.md's rebuild). Mounted once in app/layout.tsx, like
 * ScrollTheme and Loader — pathname-aware, so it re-scans the DOM every
 * time the route changes (including a return to a route it already
 * handled once).
 *
 * This replaces: ScrollTheme's own per-section label/title/body/card
 * reveal (ScrollTheme now only owns scroll + theme), CaseStudyMotion.tsx,
 * and each section component's own GSAP-loading effect (MyWork's disc
 * entrance, Everything's tile entrance, ThinkPieces' row entrance,
 * Contact's char reveal) — one element, one owner: this module owns every
 * entrance; a component's own CSS/JS keeps ownership of hover, idle and
 * spin (MyWork.module.css's disc, Player.module.css's disc strip).
 *
 * Every target here starts hidden under html.js in CSS (globals.css),
 * applied before first paint — this only ever animates FROM that CSS
 * state TO rest via gsap.to, never gsap.set()'ing an initial state onto
 * content that has already painted.
 */
export default function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    const titles = Array.from(document.querySelectorAll<HTMLElement>('[data-anim="title"], [data-anim="label"]'));
    const bodyCards = Array.from(document.querySelectorAll<HTMLElement>('[data-anim="body"], [data-anim="card"]'));
    const tiles = Array.from(document.querySelectorAll<HTMLElement>('[data-anim="tile"]'));
    const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-anim="row"]'));
    const images = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal="image"]'));
    const parallaxEls = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    const counts = Array.from(document.querySelectorAll<HTMLElement>('[data-count]'));
    const discRows = Array.from(document.querySelectorAll<HTMLElement>(`[data-anim="${DiscAnim.Row}"]`));
    const all = [...titles, ...bodyCards, ...tiles, ...rows, ...images, ...parallaxEls, ...counts, ...discRows];

    if (prefersReducedMotion()) {
      // Clean final states, no movement — a direct style write, no GSAP.
      // data-revealed is set here too, not just by the animated reveals
      // in motion/reveal.ts: the pre-paint CSS these elements start
      // under (globals.css) only applies under
      // `prefers-reduced-motion: no-preference` anyway, so it's not
      // strictly needed to keep them visible, but setting it keeps every
      // "has this element's reveal completed" check consistent
      // regardless of which path revealed it.
      [...titles, ...bodyCards, ...images].forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
        el.style.clipPath = 'none';
        el.dataset.revealed = DOM_FLAG_SET;
      });
      tiles.forEach((el) => {
        el.style.transform = 'none';
        el.style.clipPath = 'none';
        el.dataset.revealed = DOM_FLAG_SET;
        const cover = el.querySelector<HTMLElement>('[data-anim="tile-cover"]');
        if (cover) {
          cover.style.setProperty('transform', 'none');
          cover.dataset.revealed = DOM_FLAG_SET;
        }
      });
      rows.forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
        el.dataset.revealed = DOM_FLAG_SET;
      });
      discRows.forEach((row) => {
        row.dataset.floatOn = DOM_FLAG_SET;
        row.querySelectorAll<HTMLElement>(`[data-anim="${DiscAnim.Disc}"], [data-anim="${DiscAnim.Outcome}"]`).forEach((el) => {
          el.style.opacity = '1';
          el.style.transform = 'none';
          el.dataset.revealed = DOM_FLAG_SET;
        });
      });
      return;
    }

    if (all.length === 0) return;

    let cancelled = false;
    const cleanups: Array<() => void> = [];

    function wireUp(mod: Awaited<ReturnType<typeof loadMotion>>) {
      if (cancelled) return;
      titles.forEach((el) => cleanups.push(revealText(el, mod, el.dataset.split === 'chars' ? 'chars' : 'lines')));
      cleanups.push(revealFadeUp(bodyCards, mod));
      cleanups.push(revealTiles(tiles, mod));
      cleanups.push(revealRows(rows, mod));
      images.forEach((el) => cleanups.push(revealImage(el, mod)));
      parallaxEls.forEach((el) => cleanups.push(parallax(el, mod)));
      counts.forEach((el) => cleanups.push(countUp(el, mod)));
      discRows.forEach((row) => cleanups.push(wireDiscRow(row, mod)));
      mod.ScrollTrigger.refresh();
      // A landing with no scroll at all (a direct visit, a case-study
      // page with everything already on screen) never fires the
      // scroll-idle fail-safe's own 'scroll' listener — this is the
      // same idle re-check, run once here instead, so a target already
      // sitting in the excluded bottom 15% band on first paint doesn't
      // stay pending forever just because nobody scrolled.
      armLandingIdleCheck();
    }

    // Fetching + parsing the ~150KB GSAP bundle is real main-thread work
    // (found measuring Part 3's performance budget — a single task well
    // over the 50ms budget at 4x CPU throttle). loadMotion() itself
    // (motion/engine.ts) now owns waiting for the loader's genuine end
    // and its own idle-scheduling internally, for every caller — calling
    // it here is just an early registration of intent, not a trigger;
    // the import only actually starts once that internal gate opens.
    // loadMotion()'s promise is a singleton, so this and the
    // IntersectionObserver's own call below are never a double-fetch —
    // whichever resolves it first, the other just gets the same cached
    // promise.
    if (!cancelled) loadMotion().catch(() => {});

    // One shared gate for the whole page: wireUp() fires the moment any
    // one of this page's reveal targets is within reach, not once per
    // target and not once per component — by then loadMotion() has
    // usually already resolved from the idle prefetch above.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          // A rejected loadMotion() here (GSAP failed to load) already
          // got the full fail-safe recovery from engine.ts itself —
          // nothing left for wireUp to do, and no reveal targets stay
          // hidden either way (motion/failsafe.ts's own escape hatch).
          loadMotion().then(wireUp).catch(() => {});
        }
      },
      { rootMargin: '0px 0px 200px 0px' }
    );
    all.forEach((el) => io.observe(el));

    return () => {
      cancelled = true;
      io.disconnect();
      cleanups.forEach((fn) => fn());
    };
  }, [pathname]);

  return null;
}

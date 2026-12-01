'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import styles from './Loader.module.css';
import { asset } from '../../lib/paths';
import { loaderFrames } from '../../content/content';
import { loadMotion, dispatchHeroPhotoLanded } from '../../motion/engine';
import { LoaderState, HeroReveal, DOM_FLAG_SET, LOADER_PLAYED_STORAGE_KEY } from '../../motion/state';

// Ported exactly from the prototype's version B (Part 3, Step 7), with
// two deliberate departures from the prototype's own demo values: every
// movement here is transform/opacity only — the prototype's window-open
// and curtain are both clip-path, replaced below with a scaled mask and
// a translateY curtain — and the handover is a genuine FLIP computed
// from #hero-photo's real rect, not the prototype's hard-coded
// translate/scale numbers (which only existed because its own decorative
// portrait has no equivalent to measure).
const HOP = 'cubic-bezier(0.9, 0, 0.1, 1)';
const OUT = 'cubic-bezier(0.215, 0.61, 0.355, 1)';
const SCALES = [0.6, 0.7, 0.8, 0.9, 1];
const FLIP_MS = 300;

/**
 * Loads and decodes every frame's image(s) up front, so the timed
 * sequence below only ever shows a frame once it can paint complete —
 * never half-loaded. decode() failures (an unsupported format, a
 * network hiccup) are swallowed rather than left to block the loader
 * forever; the frame just shows whenever the browser gets to it instead.
 */
function preloadFrames(): Promise<void> {
  const srcs = loaderFrames.flatMap((f) => [f.image, f.overlayImage]).filter((s): s is string => !!s);
  return Promise.all(
    srcs.map((src) => {
      const img = new Image();
      img.src = asset(src);
      return img.decode().catch(() => {});
    })
  ).then(() => undefined);
}

export default function Loader() {
  const [active, setActive] = useState(false);
  const winRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const doneRef = useRef(false);

  // useLayoutEffect, not useEffect, on both of these: the window must
  // start opening at 0ms from mount, not 0ms-plus-a-wasted-paint. With
  // useEffect, this mount check and the run()-triggering effect below
  // each wait for a browser paint before firing — active flips true,
  // the browser paints the still-closed window, *then* run() starts.
  // useLayoutEffect runs both synchronously in the same commit, before
  // that first paint ever happens, so the very first frame the browser
  // paints already has the window-open animation under way.
  useLayoutEffect(() => {
    if (document.documentElement.dataset.loader !== LoaderState.Pending) return;
    setActive(true);
  }, []);

  useLayoutEffect(() => {
    if (!active) return;

    const winMaybe = winRef.current;
    const maskMaybe = maskRef.current;
    const curtainMaybe = curtainRef.current;
    const metaMaybe = metaRef.current;
    const countMaybe = countRef.current;
    if (!winMaybe || !maskMaybe || !curtainMaybe || !metaMaybe || !countMaybe) return;
    const win: HTMLDivElement = winMaybe;
    const mask: HTMLDivElement = maskMaybe;
    const curtain: HTMLDivElement = curtainMaybe;
    const meta: HTMLDivElement = metaMaybe;
    const count: HTMLSpanElement = countMaybe;

    const timers: number[] = [];
    const anims: Animation[] = [];
    let raf = 0;
    let handoverRaf1 = 0;
    let handoverRaf2 = 0;

    // The handover's own FLIP rects, measured during the last frame's
    // quiet hold (well before the handover itself starts) and re-measured
    // only on resize — never inside the handover tick. Reading
    // win.getBoundingClientRect() / heroPhoto.getBoundingClientRect() at
    // handover start, alongside six animations starting in the same
    // synchronous tick, forced a layout right when the most work was
    // already happening and stalled a painted frame by ~260ms (measured
    // under both 4x CPU throttle and no throttle at all — see the
    // regression-safety pass that replaced the old inline-measurement
    // version of this callback; KNOWN_ISSUES.md #3 before the fix).
    let cachedWinRect: DOMRect | null = null;
    let cachedTargetRect: DOMRect | null = null;
    function measureHandoverRects() {
      const heroPhoto = document.getElementById('hero-photo');
      if (!heroPhoto) return;
      cachedWinRect = win.getBoundingClientRect();
      cachedTargetRect = heroPhoto.getBoundingClientRect();
    }
    window.addEventListener('resize', measureHandoverRects);

    // Hands off from the SSR cobalt overlay (app/layout.tsx — paints on
    // frame one, before this component has even mounted) to this
    // component's own curtain: one rAF after mount, so the curtain has
    // genuinely painted at least once (never a flash of whatever's
    // underneath), the overlay's own CSS rule hides it on 'running' too,
    // not just 'done'. From here the curtain is the only blue layer —
    // without this handoff the overlay stays up for the whole sequence
    // (it only lifts at 'done', the very end) and everything below,
    // including the handover, plays invisibly underneath it.
    const handoffRaf = requestAnimationFrame(() => {
      document.documentElement.dataset.loader = LoaderState.Running;
    });

    function after(ms: number, fn: () => void) {
      timers.push(window.setTimeout(fn, ms));
    }
    function anim(el: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
      const a = el.animate(keyframes, { fill: 'forwards', ...options });
      anims.push(a);
      return a;
    }
    function show(index: number) {
      slideRefs.current.forEach((el, i) => {
        if (el) el.classList.toggle(styles.on, i === index);
      });
    }
    function counter(total: number) {
      const t0 = performance.now();
      const tick = () => {
        const p = Math.min(1, (performance.now() - t0) / total);
        if (count) count.textContent = String(Math.round(p * 100)).padStart(3, '0');
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      tick();
    }

    function finish() {
      if (doneRef.current) return;
      doneRef.current = true;
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.cancel());
      cancelAnimationFrame(raf);
      cancelAnimationFrame(handoverRaf1);
      cancelAnimationFrame(handoverRaf2);
      window.removeEventListener('resize', measureHandoverRects);
      document.documentElement.dataset.loader = LoaderState.Done;
      delete document.documentElement.dataset.handover;
      delete document.documentElement.dataset.motionGo;
      try {
        localStorage.setItem(LOADER_PLAYED_STORAGE_KEY, DOM_FLAG_SET);
      } catch {
        /* ignore */
      }
      const heroPhoto = document.getElementById('hero-photo');
      if (heroPhoto) heroPhoto.style.opacity = '1';
      document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      setActive(false);
    }

    // Hero's kicker is a translateY(110%)-clipped line reveal; the intro
    // paragraph and the scroll cue are a plain fade (+ a 12px rise for
    // the intro) instead — transform/opacity only throughout. All three
    // delays are relative to the handover's own start (Step 9: "kicker
    // rises at +560ms, intro at +940ms, cue at +1300ms").
    function heroIn() {
      const kicker = document.querySelector<HTMLElement>(`[data-reveal="${HeroReveal.Kicker}"]`);
      const sub = document.querySelector<HTMLElement>(`[data-reveal="${HeroReveal.Sub}"]`);
      const cue = document.querySelector<HTMLElement>(`[data-reveal="${HeroReveal.Cue}"]`);
      if (kicker) {
        kicker.style.opacity = '1';
        kicker.style.transform = 'translateY(110%)';
        anim(kicker, [{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
          duration: 1000,
          delay: 560,
          easing: OUT,
        });
      }
      if (sub) {
        sub.style.opacity = '0';
        sub.style.transform = 'translateY(12px)';
        anim(
          sub,
          [
            { opacity: 0, transform: 'translateY(12px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration: 700, delay: 940, easing: OUT }
        );
      }
      if (cue) {
        cue.style.opacity = '0';
        anim(cue, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 1300, easing: OUT });
      }
    }

    function run() {
      // Explicit, not left to the CSS pre-paint rule: that rule only
      // keys off data-loader='pending' (globals.css), which stops
      // matching the instant Loader.tsx itself flips to 'running' — a
      // few ms into run(). Up to now that didn't matter, since the
      // full-screen curtain was visually covering #hero-photo regardless
      // of its own computed opacity — but Step 9's "no frame where both
      // are visible" is checked directly (computed style, not what a
      // curtain happens to be hiding), so #hero-photo needs to be
      // genuinely hidden here, not just technically covered, until the
      // hard swap flips it back.
      const heroPhoto = document.getElementById('hero-photo');
      if (heroPhoto) heroPhoto.style.opacity = '0';

      counter(2000);
      // The window's own base scale for the whole sequence — its later,
      // separate per-frame scale tweens animate from/to these same
      // values; this is just where it starts, not an animation itself.
      win.style.transform = `scale(${SCALES[0]})`;
      // The "opens from its centre" effect: a mask (plain cobalt
      // background, sized to win's own box) scales away from the centre
      // — transform only, never clip-path, and entirely independent of
      // win's own ongoing scale tween, since it's a separate element.
      anim(mask, [{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 600, easing: HOP });

      // Warms the decode cache in parallel — never gates the schedule
      // below. The frame timestamps are a contract (Step 7: "first frame
      // at 150ms, then one every 300ms", asserted by a test to within
      // 50ms), so they run on their own fixed clock from the moment the
      // loader mounts; nesting them inside preloadFrames().then() would
      // offset every single one of them by however long decode happened
      // to take (measured ~300ms on a dev-server load — enough alone to
      // blow the test's own tolerance). These are small, same-origin
      // assets; in the rare case one is still decoding when its frame's
      // timer fires, the browser just paints it a tick late rather than
      // the whole sequence drifting.
      preloadFrames();

      loaderFrames.forEach((_, i) => {
        after(150 + i * FLIP_MS, () => {
          show(i);
          anim(win, [{ transform: `scale(${SCALES[i - 1] ?? 0.6})` }, { transform: `scale(${SCALES[i]})` }], {
            duration: 420,
            easing: OUT,
          });
        });
      });

      const end = 150 + loaderFrames.length * FLIP_MS + 250; // 1900ms

      // GSAP parses as a single ~150-200ms main-thread task (measured
      // under 4x CPU throttle) — scheduled here, in the last frame's
      // own quiet hold, never mid-sequence (while a frame is actively
      // flipping) and well clear of the handover that starts at `end`.
      // Every loader animation is transform/opacity (compositor-only),
      // so this task — wherever it lands — cannot itself drop a frame
      // of the *visible* animation, which keeps running on the
      // compositor thread regardless of main-thread work.
      //
      // data-motion-go, not a direct loadMotion() call: some other
      // component (MyWork's ghost-scrub wiring, say) may have already
      // called loadMotion() on mount, long before this fires — that
      // call is what registers motion/engine.ts's shared promise, and
      // it's already gated on this exact flag (see its own comment).
      // Flipping the flag is what actually releases it, regardless of
      // which component asked first; calling loadMotion() again here
      // too just covers the case where nothing else has yet.
      after(end - 250, () => {
        if (doneRef.current) return;
        document.documentElement.dataset.motionGo = DOM_FLAG_SET;
        loadMotion();
      });

      // Measured here — inside the same quiet hold as the motion-go
      // signal above, well clear of the handover itself — so the
      // handover tick has nothing left to read from the DOM, only
      // cached numbers (see measureHandoverRects above).
      after(end - 150, measureHandoverRects);

      scheduleHandover(end);
    }

    function scheduleHandover(end: number) {
      after(end, () => {
        // setTimeout fires at an arbitrary point inside a frame, not
        // aligned to the browser's own paint cycle — rAF-align the burst
        // below so it starts exactly when a new frame is actually being
        // produced, and split it across two frames rather than one: the
        // FLIP-critical curtain lift and window transform first, the
        // meta fade and hero text reveals (each already delayed well
        // past this point — 300/560/940/1300ms — so moving their own
        // *setup* one frame later changes nothing anyone can see) second.
        handoverRaf1 = requestAnimationFrame(() => {
          // A real, DOM-observable signal that the handover is actively
          // playing — cleared in finish(), below, once the whole
          // sequence is genuinely over. Skipping the intro never sets
          // this at all.
          document.documentElement.dataset.handover = DOM_FLAG_SET;

          // The curtain lifts like a blue sheet pulled up and off —
          // transform only (translateY), never clip-path.
          anim(curtain, [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], {
            duration: 1100,
            easing: HOP,
          });

          // A genuine FLIP from win's rect to the hero photo's rect, both
          // cached by measureHandoverRects() during the quiet hold above
          // — never read here. A single uniform scale, never scaleX/
          // scaleY separately: win is square (Loader.module.css) and
          // #hero-photo is square (Hero.module.css's --sq), so one ratio
          // covers both axes and nothing stretches mid-flight (Step 9).
          if (cachedWinRect && cachedTargetRect) {
            const s = cachedTargetRect.width / cachedWinRect.width;
            const dx = cachedTargetRect.left + cachedTargetRect.width / 2 - (cachedWinRect.left + cachedWinRect.width / 2);
            const dy = cachedTargetRect.top + cachedTargetRect.height / 2 - (cachedWinRect.top + cachedWinRect.height / 2);
            // win stays fully opaque for the entire flight — no fade, no
            // crossfade with #hero-photo underneath (Step 9: "the hero
            // portrait stays hidden during the flight... no frame where
            // both are visible"). #hero-photo's own opacity is flipped
            // in one hard swap below, exactly when win lands.
            anim(
              win,
              [{ transform: 'translate(0, 0) scale(1)' }, { transform: `translate(${dx}px, ${dy}px) scale(${s})` }],
              { duration: 1100, easing: HOP }
            );
          }

          handoverRaf2 = requestAnimationFrame(() => {
            anim(meta, [{ opacity: 0.9 }, { opacity: 0 }], { duration: 300 });
            heroIn();
          });
        });
      });

      // The window lands exactly on the portrait's rect at end+1100 —
      // swap in the same tick, no crossfade: show the portrait, remove
      // the window/curtain/meta. motion/dither.ts's settle sequence
      // waits on dispatchHeroPhotoLanded, not on this timing directly,
      // so it stays correct even if this schedule ever changes.
      after(end + 1100, () => {
        const heroPhoto = document.getElementById('hero-photo');
        if (heroPhoto) heroPhoto.style.opacity = '1';
        win.style.display = 'none';
        curtain.style.display = 'none';
        meta.style.display = 'none';
        dispatchHeroPhotoLanded(true);
      });

      // finish()'s own force-settle of every [data-reveal] element is a
      // safety net, not the primary path — scheduled after the cue's own
      // fade (the last of the three, ending at end+1900) has genuinely
      // finished, so it never cuts a still-running entrance short.
      after(end + 1950, finish);
    }

    run();

    return () => {
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.cancel());
      cancelAnimationFrame(raf);
      cancelAnimationFrame(handoffRaf);
      cancelAnimationFrame(handoverRaf1);
      cancelAnimationFrame(handoverRaf2);
      window.removeEventListener('resize', measureHandoverRects);
    };
  }, [active]);

  function handleSkip() {
    document.documentElement.dataset.loader = LoaderState.Done;
    delete document.documentElement.dataset.handover;
    delete document.documentElement.dataset.motionGo;
    try {
      localStorage.setItem(LOADER_PLAYED_STORAGE_KEY, DOM_FLAG_SET);
    } catch {
      /* ignore */
    }
    const heroPhoto = document.getElementById('hero-photo');
    if (heroPhoto) heroPhoto.style.opacity = '1';
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
    // No flight to skip past — the portrait shows settled immediately,
    // same as a reduced-motion or return visit (motion/dither.ts).
    dispatchHeroPhotoLanded(false);
    setActive(false);
  }

  if (!active) return null;

  // Each frame's visual *treatment* (plain screenshot, CD case with a
  // disc label on top, TV, portrait) is a fixed, indexed template here —
  // that's a component/design concern, not content — while every actual
  // image src/alt is read from content.ts's loaderFrames by the same
  // index, so changing which case studies appear never touches this file.
  const SLIDE_CLASSES = [styles.sDash, styles.sBlack, styles.sCase, styles.sTv, styles.sFace];

  function renderSlideBody(index: number) {
    const frame = loaderFrames[index];
    if (!frame.image) return null; // a deliberate blank beat
    if (frame.overlayImage) {
      return (
        <div className={styles.cd}>
          <img src={asset(frame.image)} alt={frame.alt} />
          <img className={styles.disc} src={asset(frame.overlayImage)} alt={frame.overlayAlt ?? ''} />
        </div>
      );
    }
    return <img src={asset(frame.image)} alt={frame.alt} />;
  }

  return (
    <div className={styles.loader} role="dialog" aria-label="Loading">
      {/* The cobalt background lives here, as its own element, separate
          from #win — #win is position:fixed and needs to stay that way
          relative to the viewport; nesting it inside a transformed
          ancestor (the curtain, which animates its own transform) would
          make it move with the curtain, which is not what it does. */}
      <div ref={curtainRef} className={styles.curtain} aria-hidden="true" />
      <div ref={winRef} className={styles.win} aria-hidden="true">
        {loaderFrames.map((frame, i) => (
          <div
            key={frame.image ?? `blank-${i}`}
            ref={(el) => {
              slideRefs.current[i] = el;
            }}
            className={`${styles.slide} ${SLIDE_CLASSES[i] ?? ''}`}
          >
            {renderSlideBody(i)}
          </div>
        ))}
        <div ref={maskRef} className={styles.winMask} />
      </div>
      <div ref={metaRef} className={styles.meta} aria-hidden="true">
        <span>COLLINS NWAOYO</span>
        <span ref={countRef}>000</span>
      </div>
      <button type="button" className={styles.skip} onClick={handleSkip}>
        Skip intro
      </button>
    </div>
  );
}

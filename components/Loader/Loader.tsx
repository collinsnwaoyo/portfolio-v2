'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './Loader.module.css';
import { asset } from '../../lib/paths';
import { loaderFrames } from '../../content/content';

const HOP = 'cubic-bezier(0.9, 0, 0.1, 1)';
const OUT = 'cubic-bezier(0.215, 0.61, 0.355, 1)';
const SCALES = [0.6, 0.7, 0.8, 0.9, 1];
const FLIP_MS = 300;
const STORAGE_KEY = 'loader-played';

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
  const countRef = useRef<HTMLSpanElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const doneRef = useRef(false);

  useEffect(() => {
    if (document.documentElement.dataset.loader !== 'pending') return;
    setActive(true);
  }, []);

  useEffect(() => {
    if (!active) return;

    const winMaybe = winRef.current;
    const countMaybe = countRef.current;
    if (!winMaybe || !countMaybe) return;
    const win: HTMLDivElement = winMaybe;
    const count: HTMLSpanElement = countMaybe;

    const timers: number[] = [];
    const anims: Animation[] = [];
    let raf = 0;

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
      document.documentElement.dataset.loader = 'done';
      delete document.documentElement.dataset.handover;
      try {
        localStorage.setItem(STORAGE_KEY, '1');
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

    function heroIn(base: number) {
      const kicker = document.querySelector<HTMLElement>('[data-reveal="kicker"]');
      const sub = document.querySelector<HTMLElement>('[data-reveal="sub"]');
      const myWorkTitle = document.querySelector<HTMLElement>('[data-reveal="mywork-title"]');
      // Each is transform-only too, clipped by its own overflow:hidden
      // wrapper (Hero.module.css .lineClip / MyWork.module.css
      // .titleClip): the line is genuinely hidden off the bottom of its
      // box, not merely faded, so there is no partly-transparent frame to
      // ever fail contrast.
      if (kicker) {
        kicker.style.opacity = '1';
        kicker.style.transform = 'translateY(110%)';
        anim(kicker, [{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
          duration: 700,
          delay: base,
          easing: OUT,
        });
      }
      if (sub) {
        sub.style.opacity = '1';
        sub.style.transform = 'translateY(110%)';
        anim(sub, [{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
          duration: 700,
          delay: base + 120,
          easing: OUT,
        });
      }
      if (myWorkTitle) {
        // The "My work." heading's top half sits in the first screen
        // (Hero's height), so it rises in here, with the hero — never as
        // a scroll reveal, which would otherwise fire on content that's
        // already visible.
        myWorkTitle.style.opacity = '1';
        myWorkTitle.style.transform = 'translateY(110%)';
        anim(myWorkTitle, [{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
          duration: 700,
          delay: base + 180,
          easing: OUT,
        });
      }
    }

    function run() {
      counter(2000);
      win.style.transform = `scale(${SCALES[0]})`;
      const loaderEl = win.parentElement; // the fixed cobalt layer

      // The counter above starts immediately (it's just a number, not
      // image content), but the frame slideshow itself only starts once
      // every frame has actually decoded — so none of it can ever show a
      // half-loaded image, at the cost of a (normally imperceptible,
      // since the assets are small and same-origin) wait if decoding is
      // somehow slow.
      preloadFrames().then(() => {
        if (doneRef.current) return;
        loaderFrames.forEach((_, i) => {
          after(150 + i * FLIP_MS, () => {
            show(i);
            anim(win, [{ transform: `scale(${SCALES[i - 1] ?? 0.6})` }, { transform: `scale(${SCALES[i]})` }], {
              duration: 420,
              easing: OUT,
            });
          });
        });

        const end = 150 + loaderFrames.length * FLIP_MS + 250;
        scheduleHandover(end, loaderEl);
      });
    }

    function scheduleHandover(end: number, loaderEl: HTMLElement | null) {
      after(end, () => {
        // A real, DOM-observable signal (rather than motion/engine.ts
        // guessing a fixed delay) that the hero handover's own animation
        // is actively playing — cleared once it's visually settled,
        // below, or unconditionally in finish()/handleSkip() so it can
        // never get stuck set. Skipping the intro never sets this at
        // all: there's no handover animation there to protect.
        document.documentElement.dataset.handover = '1';
        if (loaderEl) {
          anim(loaderEl, [{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], {
            duration: 1100,
            easing: HOP,
          });
        }

        const heroPhoto = document.getElementById('hero-photo');
        if (heroPhoto) {
          const winRect = win.getBoundingClientRect();
          const targetRect = heroPhoto.getBoundingClientRect();
          const scaleX = targetRect.width / winRect.width;
          const scaleY = targetRect.height / winRect.height;
          const dx = targetRect.left + targetRect.width / 2 - (winRect.left + winRect.width / 2);
          const dy = targetRect.top + targetRect.height / 2 - (winRect.top + winRect.height / 2);
          anim(
            win,
            [
              { transform: 'translate(0, 0) scale(1)', opacity: 1 },
              { transform: `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`, opacity: 0 },
            ],
            { duration: 900, easing: HOP }
          );
          after(500, () => {
            heroPhoto.style.transition = 'opacity 400ms ease';
            heroPhoto.style.opacity = '1';
          });
        }

        heroIn(560);
        // data-handover is cleared by finish(), below, once the whole
        // sequence (including this handover) is genuinely over — not on
        // its own separate timer, so there's exactly one place that
        // decides "is the handover still happening."
      });

      after(end + 1250, finish);
    }

    run();

    return () => {
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.cancel());
      cancelAnimationFrame(raf);
    };
  }, [active]);

  function handleSkip() {
    document.documentElement.dataset.loader = 'done';
    delete document.documentElement.dataset.handover;
    try {
      localStorage.setItem(STORAGE_KEY, '1');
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
      </div>
      <div className={styles.meta} aria-hidden="true">
        <span>COLLINS NWAOYO</span>
        <span ref={countRef}>000</span>
      </div>
      <button type="button" className={styles.skip} onClick={handleSkip}>
        Skip intro
      </button>
    </div>
  );
}

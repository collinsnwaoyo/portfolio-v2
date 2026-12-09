/**
 * Pure, dependency-free DOM driver for the intro loader's visible
 * sequence — frame swaps, window scale steps, the curtain, the hero
 * handover FLIP (Part 3, architectural follow-up: loader independent
 * of hydration). Ported from Loader.tsx's old run()/scheduleHandover()/
 * finish()/handleSkip(), same schedule, same easing, same WAAPI calls —
 * only *how* it starts changes.
 *
 * This function is never imported and called normally. Loader.tsx
 * embeds its *source* — loaderDriver.toString() — into a blocking
 * inline <script> placed right after the loader's own server-rendered
 * markup, so it runs as plain synchronous JS the instant the parser
 * reaches it, well before React's own hydration pass (which only
 * starts once the page's whole JS bundle has loaded and run). That's
 * why this has no imports and closes over nothing outside its own
 * `config` parameter: Function.prototype.toString() only captures a
 * function's own source text, never its lexical scope, so anything it
 * needs from elsewhere (a CSS module's hashed class name,
 * motion/state.ts's shared constants) has to arrive as an argument at
 * the embed site instead.
 *
 * Nothing downstream needed to change for this: motion/engine.ts's
 * data-loader/data-handover MutationObservers, and ScrollTheme.tsx's
 * own loader-end listener, already treat those two DOM attributes as
 * the source of truth regardless of who sets them. The one new signal
 * this driver owns, data-hero-landed, is observed the same way by a
 * new module-level listener in motion/engine.ts.
 */
export function loaderDriver(config: {
  scales: number[];
  flipMs: number;
  onClass: string;
  pendingState: string;
  runningState: string;
  doneState: string;
  flagSet: string;
  kickerAttr: string;
  subAttr: string;
  cueAttr: string;
  storageKey: string;
}) {
  const html = document.documentElement;
  if (html.dataset.loader !== config.pendingState) return;

  const HOP = 'cubic-bezier(0.9, 0, 0.1, 1)';
  const OUT = 'cubic-bezier(0.215, 0.61, 0.355, 1)';
  const SCALES = config.scales;

  const rootMaybe = document.getElementById('loader-root');
  const winMaybe = document.getElementById('loader-win');
  const maskMaybe = document.getElementById('loader-mask');
  const curtainMaybe = document.getElementById('loader-curtain');
  const metaMaybe = document.getElementById('loader-meta');
  const countMaybe = document.getElementById('loader-count');
  const skip = document.getElementById('loader-skip');
  if (!rootMaybe || !winMaybe || !maskMaybe || !curtainMaybe || !metaMaybe || !countMaybe) return;
  const root = rootMaybe;
  const win = winMaybe;
  const mask = maskMaybe;
  const curtain = curtainMaybe;
  const meta = metaMaybe;
  const count = countMaybe;
  const slides = Array.from(win.querySelectorAll<HTMLElement>('[data-slide-index]'));

  // Only promoted to a real fetch once the loader has already been
  // confirmed pending (the early return above) — see Loader.tsx's own
  // comment on renderSlideHtml for why these arrive as data-src rather
  // than src.
  win.querySelectorAll<HTMLImageElement>('img[data-src]').forEach((img) => {
    img.src = img.dataset.src ?? '';
  });
  win.querySelectorAll<HTMLSourceElement>('source[data-srcset]').forEach((source) => {
    source.srcset = source.dataset.srcset ?? '';
  });

  const timers: number[] = [];
  const anims: Animation[] = [];
  let raf = 0;
  let handoverRaf1 = 0;
  let handoverRaf2 = 0;
  let doneAlready = false;

  let cachedWinRect: DOMRect | null = null;
  let cachedTargetRect: DOMRect | null = null;
  function measureHandoverRects() {
    const heroPhoto = document.getElementById('hero-photo');
    if (!heroPhoto) return;
    cachedWinRect = win.getBoundingClientRect();
    cachedTargetRect = heroPhoto.getBoundingClientRect();
  }
  window.addEventListener('resize', measureHandoverRects);

  function after(ms: number, fn: () => void) {
    timers.push(window.setTimeout(fn, ms));
  }
  function anim(el: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
    const a = el.animate(keyframes, { fill: 'forwards', ...options });
    anims.push(a);
    return a;
  }
  function show(index: number) {
    slides.forEach((el, i) => el.classList.toggle(config.onClass, i === index));
  }
  function counter(total: number) {
    const t0 = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / total);
      count.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    tick();
  }

  function cancelAll() {
    timers.forEach(clearTimeout);
    anims.forEach((a) => a.cancel());
    cancelAnimationFrame(raf);
    cancelAnimationFrame(handoverRaf1);
    cancelAnimationFrame(handoverRaf2);
    window.removeEventListener('resize', measureHandoverRects);
  }

  function settleRevealTargets() {
    const heroPhoto = document.getElementById('hero-photo');
    if (heroPhoto) heroPhoto.style.opacity = '1';
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
  }

  function finish() {
    if (doneAlready) return;
    doneAlready = true;
    cancelAll();
    html.dataset.loader = config.doneState;
    delete html.dataset.handover;
    try {
      localStorage.setItem(config.storageKey, config.flagSet);
    } catch {
      /* ignore */
    }
    settleRevealTargets();
  }

  function heroIn() {
    const kicker = document.querySelector<HTMLElement>(`[data-reveal="${config.kickerAttr}"]`);
    const sub = document.querySelector<HTMLElement>(`[data-reveal="${config.subAttr}"]`);
    const cue = document.querySelector<HTMLElement>(`[data-reveal="${config.cueAttr}"]`);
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

  function scheduleHandover(end: number) {
    after(end, () => {
      handoverRaf1 = requestAnimationFrame(() => {
        html.dataset.handover = config.flagSet;

        anim(curtain, [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], {
          duration: 1100,
          easing: HOP,
        });

        if (cachedWinRect && cachedTargetRect) {
          const s = cachedTargetRect.width / cachedWinRect.width;
          const dx = cachedTargetRect.left + cachedTargetRect.width / 2 - (cachedWinRect.left + cachedWinRect.width / 2);
          const dy = cachedTargetRect.top + cachedTargetRect.height / 2 - (cachedWinRect.top + cachedWinRect.height / 2);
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

    after(end + 1100, () => {
      const heroPhoto = document.getElementById('hero-photo');
      if (heroPhoto) heroPhoto.style.opacity = '1';
      win.style.display = 'none';
      curtain.style.display = 'none';
      meta.style.display = 'none';
      html.dataset.heroLanded = 'animate';
    });

    after(end + 1950, finish);
  }

  function run() {
    counter(2000);
    win.style.transform = `scale(${SCALES[0]})`;
    anim(mask, [{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 600, easing: HOP });

    SCALES.forEach((_scale, i) => {
      after(150 + i * config.flipMs, () => {
        show(i);
        anim(win, [{ transform: `scale(${SCALES[i - 1] ?? 0.6})` }, { transform: `scale(${SCALES[i]})` }], {
          duration: 420,
          easing: OUT,
        });
      });
    });

    const end = 150 + SCALES.length * config.flipMs + 250;
    after(end - 150, measureHandoverRects);
    scheduleHandover(end);
  }

  // Hands off from the SSR cobalt overlay to this script's own curtain
  // one rAF after the loader's markup has painted its own initial
  // state — by the time any rAF/setTimeout callback fires, the parser
  // has necessarily finished the rest of the document synchronously
  // (parsing isn't deferred to a macrotask), so #hero-photo and every
  // [data-reveal] target further down are already in the DOM here,
  // same as every later `after()` callback below.
  requestAnimationFrame(() => {
    html.dataset.loader = config.runningState;
    const heroPhoto = document.getElementById('hero-photo');
    if (heroPhoto) heroPhoto.style.opacity = '0';
    run();
  });

  if (skip) {
    skip.addEventListener('click', () => {
      if (doneAlready) return;
      doneAlready = true;
      cancelAll();
      html.dataset.loader = config.doneState;
      delete html.dataset.handover;
      try {
        localStorage.setItem(config.storageKey, config.flagSet);
      } catch {
        /* ignore */
      }
      settleRevealTargets();
      html.dataset.heroLanded = 'instant';
      root.style.display = 'none';
    });
  }
}

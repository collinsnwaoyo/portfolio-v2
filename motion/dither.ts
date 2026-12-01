// The hero portrait's dither settle (Part 3, Step 9), ported from
// docs/prototypes/handover-dither-prototype.html's script — the
// sample/atkinson/draw/settle behaviour, not the file itself: no GSAP
// involved (pure canvas + rAF), self-contained, and the one place that
// owns every pixel of the portrait once it's landed — hover, touch,
// keyboard focus, resize and the settle animation all live here, not
// scattered across the component.

import { DOM_FLAG_SET } from './state';

const INK = '#0E0E0E';
const CELL_CSS_PX = 2;
const HOVER_RADIUS_CSS = 72;
const TOUCH_REVEAL_MS = 1500;

interface DitherState {
  N: number;
  on: Uint8Array;
  order: Float32Array;
}

interface MousePoint {
  x: number;
  y: number;
}

/**
 * Samples `img` onto an N×N offscreen canvas and returns a per-cell
 * grayscale array in [0,1], luma-weighted and lightly contrast-boosted —
 * exactly the prototype's own sample(): (0.299r+0.587g+0.114b)/255, then
 * (l-0.08)*1.25 clamped to [0,1].
 */
function sampleGrayscale(img: HTMLImageElement, cells: number): Float32Array {
  const c = document.createElement('canvas');
  c.width = cells;
  c.height = cells;
  const x = c.getContext('2d')!;
  x.drawImage(img, 0, 0, cells, cells);
  const d = x.getImageData(0, 0, cells, cells).data;
  const o = new Float32Array(cells * cells);
  for (let i = 0; i < cells * cells; i++) {
    const l = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
    o[i] = Math.min(1, Math.max(0, (l - 0.08) * 1.25));
  }
  return o;
}

/**
 * 1-bit Atkinson error-diffusion dither — the prototype's atkinson(),
 * ported unchanged: threshold at 0.5, 1/8 of the error pushed to each of
 * six neighbouring cells. Returns 1 for an inked (dark) cell, 0 for
 * white.
 */
function atkinsonDither(grayscale: Float32Array, N: number): Uint8Array {
  const on = new Uint8Array(N * N);
  const g = grayscale.slice();
  const offsets: Array<[number, number]> = [
    [1, 0],
    [2, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
    [0, 2],
  ];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const o = g[i];
      const n = o < 0.5 ? 0 : 1;
      const e = (o - n) / 8;
      on[i] = n ? 0 : 1;
      for (const [dx, dy] of offsets) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && xx < N && yy < N) g[yy * N + xx] += e;
      }
    }
  }
  return on;
}

/**
 * Computed once per canvas size (on load and on resize), never per
 * frame: the dithered pattern itself, plus each cell's own resolve
 * threshold — row position weighted 0.55, random 0.45, so cells settle
 * top-to-bottom with a soft, noisy edge rather than a hard scan line.
 */
function prepState(img: HTMLImageElement, cssWidth: number, dpr: number): DitherState {
  const canvasWidth = Math.round(cssWidth * dpr);
  const N = Math.max(1, Math.floor(canvasWidth / (CELL_CSS_PX * dpr)));
  const on = atkinsonDither(sampleGrayscale(img, N), N);
  const order = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const y = Math.floor(i / N);
    order[i] = (y / N) * 0.55 + Math.random() * 0.45;
  }
  return { N, on, order };
}

function draw(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  state: DitherState,
  progress: number,
  mouse: MousePoint | null,
  dpr: number
) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const { N, on, order } = state;
  const cs = canvas.width / N;
  const mx = mouse ? mouse.x * dpr : -1e9;
  const my = mouse ? mouse.y * dpr : -1e9;
  const R = HOVER_RADIUS_CSS * dpr;

  if (progress < 1) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  for (let i = 0; i < N * N; i++) {
    if (order[i] > progress) continue;
    const cx = i % N;
    const cy = Math.floor(i / N);
    const x0 = Math.round(cx * cs);
    const y0 = Math.round(cy * cs);
    const x1 = Math.round((cx + 1) * cs);
    const y1 = Math.round((cy + 1) * cs);
    const ddx = (cx + 0.5) * cs - mx;
    const ddy = (cy + 0.5) * cs - my;
    if (ddx * ddx + ddy * ddy < R * R) continue;
    ctx.fillStyle = on[i] ? INK : '#ffffff';
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }

  if (mouse && progress >= 1) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.filter = 'grayscale(1)';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    ctx.arc(mx, my, R, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export interface WireDitherPortraitOptions {
  /** The square, focusable frame — hover/touch/keyboard target. */
  wrapper: HTMLElement;
  img: HTMLImageElement;
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  /**
   * Fires once the portrait has actually landed — either a genuine
   * play-through's hard swap (animate: true) or an instant skip/return
   * visit (animate: false). Resolves to a cleanup-free void; the caller
   * owns when this fires, this module only owns what happens once it
   * does.
   */
  waitForLanding: () => Promise<{ animate: boolean }>;
}

export function wireDitherPortrait(opts: WireDitherPortraitOptions): () => void {
  const { wrapper, img, canvas, reducedMotion } = opts;
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  let state: DitherState | null = null;
  let settled = 0; // 0 = photo, 1 = fully settled dither
  let mouse: MousePoint | null = null;
  let settleRaf = 0;
  let cancelled = false;

  function resize() {
    const r = wrapper.getBoundingClientRect();
    if (r.width <= 0) return;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    state = prepState(img, r.width, dpr);
    redraw();
  }

  function redraw() {
    if (!ctx || !state) return;
    draw(ctx, canvas, img, state, settled, mouse, dpr);
    // Plain DOM signals for tests (and anything else outside this
    // module) to check against, without reaching into rendering
    // internals: the live settle progress on every redraw, and —
    // separately — set once and never unset, that it reached 1,
    // whether that took the full 950ms animation or was instant
    // (reduced motion, skip, a return visit).
    canvas.dataset.progress = String(settled);
    if (settled >= 1) canvas.dataset.settled = DOM_FLAG_SET;
  }

  // Drives both the settle animation and the hover-tracking redraw loop
  // — one rAF loop, never two running at once. Stops entirely once
  // settled and idle (Step 9: "stop the rAF loop entirely while idle").
  function loop(untilSettledThenIdle: boolean) {
    cancelAnimationFrame(settleRaf);
    const keepGoing = () => {
      redraw();
      if (mouse || (untilSettledThenIdle && settled < 1)) {
        settleRaf = requestAnimationFrame(keepGoing);
      }
    };
    keepGoing();
  }

  function runSettle(durationMs: number) {
    cancelAnimationFrame(settleRaf);
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / durationMs);
      settled = p < 1 ? 1 - (1 - p) * (1 - p) : 1;
      redraw();
      if (p < 1 || mouse) settleRaf = requestAnimationFrame(tick);
    };
    settleRaf = requestAnimationFrame(tick);
  }

  let touchTimer = 0;
  function onPointerMove(e: PointerEvent) {
    if (e.pointerType === 'touch') return; // touch uses its own tap-toggle, not a tracked circle
    const r = wrapper.getBoundingClientRect();
    const was = mouse;
    mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (!was && settled >= 1) loop(false);
  }
  function onPointerLeave() {
    mouse = null;
    if (settled >= 1) redraw();
  }
  function onPointerDown(e: PointerEvent) {
    if (e.pointerType !== 'touch') return;
    window.clearTimeout(touchTimer);
    // Full photo for 1.5s, then back to the settled dither — no circle,
    // the whole portrait, matching a tap's "show me" intent rather than
    // the mouse-only hover spotlight.
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
    touchTimer = window.setTimeout(() => {
      if (!cancelled) redraw();
    }, TOUCH_REVEAL_MS);
  }
  function onFocus() {
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
  }
  function onBlur() {
    redraw();
  }

  wrapper.addEventListener('pointermove', onPointerMove);
  wrapper.addEventListener('pointerleave', onPointerLeave);
  wrapper.addEventListener('pointerdown', onPointerDown);
  wrapper.addEventListener('focus', onFocus);
  wrapper.addEventListener('blur', onBlur);

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(wrapper);
  }
  const onWindowResize = () => resize();
  window.addEventListener('resize', onWindowResize);

  async function start() {
    // Subscribed before awaiting decode/fonts below, not after: those
    // routinely take longer than Loader.tsx needs to land on a fast
    // machine, so calling waitForLanding() only once they resolve could
    // ask for a landing signal that already fired and is gone — a
    // one-off event listener would simply miss it (Part 3, Step 10
    // fix). motion/engine.ts's own promise is what actually makes a
    // late subscriber safe either way; this ordering just makes sure
    // the subscription itself happens as early as possible too.
    const landingPromise = reducedMotion ? null : opts.waitForLanding();

    try {
      if (img.decode) await img.decode().catch(() => {});
      if (document.fonts) await document.fonts.ready.catch(() => {});
    } catch {
      /* ignore */
    }
    if (cancelled) return;
    resize();

    if (reducedMotion) {
      settled = 1;
      redraw();
      return;
    }

    const { animate } = await landingPromise!;
    if (cancelled) return;

    if (animate) {
      // A genuine play-through: the loader's own hard swap already
      // marked the exact instant the portrait landed.
      window.setTimeout(() => {
        if (!cancelled) runSettle(950);
      }, 350);
    } else {
      // No loader play-through to land from — a return visit, a
      // reload, or an interrupted skip — but the settle still plays
      // (Step 10: only reduced motion skips the animation entirely).
      // 600ms from here, as close to "the hero is visible" as there is
      // for these paths, since there's no landing event to measure from.
      window.setTimeout(() => {
        if (!cancelled) runSettle(950);
      }, 600);
    }
  }

  start();

  return () => {
    cancelled = true;
    window.clearTimeout(touchTimer);
    cancelAnimationFrame(settleRaf);
    resizeObserver?.disconnect();
    window.removeEventListener('resize', onWindowResize);
    wrapper.removeEventListener('pointermove', onPointerMove);
    wrapper.removeEventListener('pointerleave', onPointerLeave);
    wrapper.removeEventListener('pointerdown', onPointerDown);
    wrapper.removeEventListener('focus', onFocus);
    wrapper.removeEventListener('blur', onBlur);
  };
}

/**
 * The skills band's vertical centre has to land on the portrait's own
 * measured centre, not a fixed % of the hero — re-run on load, after
 * fonts settle (line-metrics can shift the band's own box), and on
 * resize. Ported from the prototype's alignBand().
 */
export function wireBandAlignment(heroEl: HTMLElement, portraitEl: HTMLElement, bandEl: HTMLElement): () => void {
  function align() {
    const h = heroEl.getBoundingClientRect();
    const p = portraitEl.getBoundingClientRect();
    bandEl.style.top = `${p.top - h.top + p.height / 2}px`;
  }
  align();
  window.addEventListener('resize', align);
  document.fonts?.ready.then(align).catch(() => {});
  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(align);
    resizeObserver.observe(portraitEl);
  }
  return () => {
    window.removeEventListener('resize', align);
    resizeObserver?.disconnect();
  };
}

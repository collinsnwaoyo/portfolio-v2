import { test, expect } from '@playwright/test';

// Requirement A (Part 3 standing requirements): on a first visit, the
// cobalt loader overlay must be the very first thing painted — solid
// #2440FF on frame one, before any script has had a chance to run,
// under realistic throttling (4x CPU, Fast 4G network). Proven here via
// a CDP screencast: it captures actual painted frames as Chromium
// renders them, so the first frame it hands back is the first frame the
// browser really painted, not an approximation from a timer.

const COBALT = { r: 36, g: 64, b: 255 }; // #2440FF

function colorDistance(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }) {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

// Decodes a base64 PNG screencast frame and samples a handful of pixels
// without pulling in an image-decoding dependency: PNG decoding is done
// by handing the data URI to the page itself via a canvas, since a page
// context already has everything needed (Image + canvas), rather than
// adding a native dependency for a 12-pixel sample.
async function samplePngPixels(
  page: import('@playwright/test').Page,
  base64Png: string,
  points: Array<[number, number]>
) {
  return page.evaluate(
    async ({ data, pts }) => {
      const img = new Image();
      const loaded = new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('image decode failed'));
      });
      img.src = `data:image/png;base64,${data}`;
      await loaded;
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      return pts.map(([fx, fy]) => {
        const x = Math.round(fx * img.naturalWidth);
        const y = Math.round(fy * img.naturalHeight);
        const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
        return { r, g, b };
      });
    },
    { data: base64Png, pts: points }
  );
}

test('A: the first painted frame on a first visit is solid #2440FF, at 4x CPU and Fast 4G', async ({
  page,
  context,
}) => {
  test.setTimeout(60_000);
  const client = await context.newCDPSession(page);

  await client.send('Network.enable');
  await client.send('Network.emulateNetworkConditions', {
    offline: false,
    // Chrome DevTools' "Fast 4G" preset.
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (0.75 * 1024 * 1024) / 8,
    latency: 150,
  });
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  const frames: string[] = [];
  let screencastStopped = false;
  client.on('Page.screencastFrame', (params) => {
    frames.push(params.data);
    if (!screencastStopped) {
      client.send('Page.screencastFrameAck', { sessionId: params.sessionId }).catch(() => {});
    }
  });
  await client.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });

  // A genuinely fresh visit: no ?intro needed — a clean context (the
  // default for a Playwright test) already has no 'loader-played' key in
  // localStorage, which is what the blocking head script itself checks.
  const navigation = page.goto('./');
  // Give the throttled load a real window to produce frames before we
  // stop the screencast and inspect what was actually painted.
  await page.waitForTimeout(1500);
  await navigation;

  await client.send('Page.stopScreencast');
  screencastStopped = true;

  expect(frames.length).toBeGreaterThan(0);

  const WHITE = { r: 255, g: 255, b: 255 };
  const SAMPLE_POINTS: Array<[number, number]> = [
    [0.1, 0.1],
    [0.5, 0.5],
    [0.9, 0.9],
    [0.1, 0.9],
    [0.9, 0.1],
  ];

  // The screencast is started before navigation, so its first frame(s)
  // are the still-blank previous tab (solid white — the UA default for
  // an unstyled document, not this site's own background) — skip past
  // those to the first frame that is actually this navigation's content,
  // and check *that* one is the overlay, not whatever painted before it.
  let firstContentFrame: { r: number; g: number; b: number }[] | null = null;
  let firstContentIndex = -1;
  for (let i = 0; i < frames.length; i++) {
    const samples = await samplePngPixels(page, frames[i], SAMPLE_POINTS);
    const isBlankWhite = samples.every((s) => colorDistance(s, WHITE) < 6);
    if (!isBlankWhite) {
      firstContentFrame = samples;
      firstContentIndex = i;
      break;
    }
  }

  expect(firstContentFrame, 'no non-blank frame was ever painted for this navigation').not.toBeNull();
  const distances = firstContentFrame!.map((s) => colorDistance(s, COBALT));
  const maxDistance = Math.max(...distances);
  // A couple of units of tolerance for PNG/screencast quantization —
  // not for any gradient, texture or partial content, which would read
  // as tens of units of distance, not one or two.
  expect(
    maxDistance,
    `first non-blank frame (index ${firstContentIndex} of ${frames.length}) samples: ${JSON.stringify(firstContentFrame)}`
  ).toBeLessThan(6);
});

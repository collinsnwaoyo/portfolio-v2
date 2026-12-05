import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Proves the actual causal claim behind scripts/preload-gsap-chunks.mjs:
 * a <link rel="preload" as="script"> for the GSAP chunk(s), injected into
 * every exported page's <head> at build time, makes the browser fetch
 * those bytes at first paint — not just that the tag exists.
 *
 * The chunk filenames are content-hashed and not known in advance, so
 * this reads the same manifest that script writes for its own build
 * (.next/gsap-preload-manifest.json) rather than hard-coding a
 * hash or matching every <link rel=preload as=script> on the page — Next
 * itself emits one of its own, for an unrelated chunk, which would make
 * a selector-only check pass even with this fix reverted.
 *
 * Without the fix this fails for the right reason: loadMotion()'s own
 * gated import() (motion/engine.ts) only fires once the loader's full
 * play-through sequence clears, which on a fresh visit (no ?intro skip,
 * nothing in localStorage — the real first-visit case Request C item 1
 * is about) runs well past the page's load event, so no GSAP chunk
 * request happens before load without a preload hint pulling it forward.
 */
test('GSAP chunk request starts before the load event', async ({ page }) => {
  const manifestPath = join(__dirname, '..', '..', '.next', 'gsap-preload-manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as { urls: string[] };
  expect(manifest.urls.length, 'expected scripts/preload-gsap-chunks.mjs to have discovered at least one GSAP chunk').toBeGreaterThan(0);

  const seenChunkUrls = new Set<string>();
  page.on('request', (req) => {
    const url = req.url();
    if (url.includes('/_next/static/chunks/') && url.endsWith('.js')) {
      seenChunkUrls.add(url);
    }
  });

  await page.goto('./', { waitUntil: 'load' });

  for (const expectedUrl of manifest.urls) {
    const requested = [...seenChunkUrls].some((seen) => seen.endsWith(expectedUrl));
    expect(requested, `expected a request for ${expectedUrl} to have started before the load event`).toBe(true);
  }
});

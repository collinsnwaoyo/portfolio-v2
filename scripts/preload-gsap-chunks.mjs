// Fix for "GSAP arrives too late on slow connections" (first-visit
// watchdog firing before GSAP finishes loading): emits <link rel=preload
// as=script> for the GSAP chunk(s) into every exported HTML file's head,
// so the browser starts fetching them at first paint instead of waiting
// for loadMotion()'s own gated import() (motion/engine.ts) to fire.
//
// Chunk filenames are content-hashed by Turbopack and change every build,
// so they can't be hard-coded. There is also no static manifest mapping
// a dynamic import() call site to its emitted chunk file (checked: none
// of .next/*.json references "gsap"). Instead this script discovers the
// real filenames empirically: it serves the fresh `out/` build, loads the
// homepage in a headless browser with the loader pre-skipped, and watches
// network requests against motion/engine.ts's own
// `window.__gsapImportStartedAt` debug timestamp (already set the instant
// the real import('gsap') calls fire) to identify exactly which chunk
// requests belong to that import, with no guessing by file size or
// content signature (tried and found unreliable — see AGENTS session
// notes: two chunks that merely *contain* gsap-related strings turned out
// to already be eagerly loaded, unrelated to the lazy import).
//
// rel="preload" as="script", not rel="modulepreload": out/index.html's
// own eager chunks are loaded as classic scripts (async, no
// type="module" anywhere in the export), so the bytes this fix preloads
// are ultimately consumed as a classic script by Turbopack's own runtime
// loader, not as a native ES module import. modulepreload's fetch/
// credentials semantics are specced for genuine module consumption and
// aren't guaranteed to satisfy a later classic-script fetch from the
// cache; preload+as=script matches the real consumption exactly.
import { chromium } from '@playwright/test';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from './preview-server.mjs';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = join(__dirname, '..', 'out');
const BASE_PATH = '/portfolio-v2';
// Not shipped (out/ is what gets deployed) — read by
// tests/e2e/gsap-preload.spec.ts so the test checks exactly the
// filenames this script actually discovered and injected this build,
// instead of hard-coding a hash or matching every <link rel=preload
// as=script> on the page (Next.js emits its own, for unrelated chunks).
// Lives under .next/, not test-results/ — Playwright empties
// test-results/ at the start of every run, before this file could ever
// be read back.
const MANIFEST_PATH = join(__dirname, '..', '.next', 'gsap-preload-manifest.json');
const LOADER_PLAYED_STORAGE_KEY = 'loader-played';
const DOM_FLAG_SET = '1';

async function findHtmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await findHtmlFiles(full)));
    else if (entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

async function discoverGsapChunks(baseUrl) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const chunkRequests = [];

  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.pathname.includes('/_next/static/chunks/') && url.pathname.endsWith('.js')) {
      chunkRequests.push({ pathname: url.pathname, startedAt: Date.now() });
    }
  });

  // Skip the loader's full play-through so waitForLoaderClear() (and in
  // turn idle() and the real import() calls) resolves within a second or
  // two of navigation, not after a multi-second animated sequence.
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, value),
    { key: LOADER_PLAYED_STORAGE_KEY, value: DOM_FLAG_SET }
  );

  await page.goto(`${baseUrl}${BASE_PATH}/`, { waitUntil: 'load' });

  await page.waitForFunction(() => typeof window.__gsapImportStartedAt === 'number', { timeout: 15000 });
  const [gsapImportStartedAt, timeOrigin] = await page.evaluate(() => [
    window.__gsapImportStartedAt,
    performance.timeOrigin,
  ]);
  // The import() calls fire synchronously right after this timestamp is
  // set (same .then() callback in loadMotion()) — give the resulting
  // requests a moment to land in the log above before reading it.
  await page.waitForFunction(() => document.documentElement.dataset.gsapLoaded === '1', { timeout: 15000 });

  await browser.close();

  const gsapWallClockStart = timeOrigin + gsapImportStartedAt;
  const chunkFiles = [
    ...new Set(
      chunkRequests
        .filter((r) => r.startedAt >= gsapWallClockStart - 50)
        .map((r) => posix.basename(r.pathname))
    ),
  ];

  if (chunkFiles.length === 0) {
    throw new Error(
      'preload-gsap-chunks: discovered zero GSAP chunk requests — loadMotion() import timing signal was not observed. Refusing to produce a build with no preload hints.'
    );
  }
  return chunkFiles;
}

async function injectPreloadLinks(chunkFiles) {
  // fetchpriority="low", matching Next's own preload for its own deferred
  // chunk (out/index.html already has one at this priority) — a script
  // preload defaults to High, which on a throttled connection competes
  // with the hero image's own fetchPriority="high" preload for
  // bandwidth and connection slots, pushing LCP over budget (confirmed:
  // CI's Lighthouse check caught this at 2702ms against a 2600ms budget
  // before this was added). Low still starts the fetch well ahead of
  // loadMotion()'s own gated import() — that's the whole fix — without
  // taking priority away from the resource that actually decides LCP.
  const linkTags = chunkFiles
    .map((file) => `<link rel="preload" as="script" fetchpriority="low" href="${BASE_PATH}/_next/static/chunks/${file}">`)
    .join('');
  const htmlFiles = await findHtmlFiles(OUT_DIR);
  let patchedCount = 0;
  for (const file of htmlFiles) {
    const html = await readFile(file, 'utf8');
    if (html.includes(linkTags)) continue;
    const patched = html.replace('<head>', `<head>${linkTags}`);
    await writeFile(file, patched, 'utf8');
    patchedCount += 1;
  }
  return patchedCount;
}

async function writeManifest(chunkFiles) {
  const urls = chunkFiles.map((file) => `${BASE_PATH}/_next/static/chunks/${file}`);
  await mkdir(dirname(MANIFEST_PATH), { recursive: true });
  await writeFile(MANIFEST_PATH, JSON.stringify({ urls }, null, 2), 'utf8');
}

async function main() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const chunkFiles = await discoverGsapChunks(`http://localhost:${port}`);
    console.log(`preload-gsap-chunks: discovered ${chunkFiles.join(', ')}`);
    const patchedCount = await injectPreloadLinks(chunkFiles);
    console.log(`preload-gsap-chunks: injected preload links into ${patchedCount} exported HTML file(s).`);
    await writeManifest(chunkFiles);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

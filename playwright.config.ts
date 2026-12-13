import { defineConfig, devices } from '@playwright/test';

const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}/portfolio-v2/`;

const SCREENSHOT_WIDTHS: Record<string, { width: number; height: number }> = {
  375: { width: 375, height: 812 },
  390: { width: 390, height: 844 },
  430: { width: 430, height: 932 },
  768: { width: 768, height: 1024 },
  1440: { width: 1440, height: 900 },
  1920: { width: 1920, height: 1080 },
  2560: { width: 2560, height: 1440 },
};

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
  },
  projects: [
    {
      name: 'desktop-1440',
      testMatch:
        /smoke\.spec\.ts|case-study\.spec\.ts|player\.spec\.ts|pages\.spec\.ts|heading-clipping\.spec\.ts|motion-regression\.spec\.ts|mywork-ghost-scrub\.spec\.ts|theme-loader\.spec\.ts|no-nested-scrollbars\.spec\.ts|mywork-no-overflow\.spec\.ts|case-study-no-overflow\.spec\.ts|reveal-gradual-scroll\.spec\.ts|revealed-stays-revealed\.spec\.ts|clip-playback\.spec\.ts|contact-layout\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile-390',
      testMatch:
        /smoke\.spec\.ts|case-study\.spec\.ts|player\.spec\.ts|pages\.spec\.ts|heading-clipping\.spec\.ts|motion-regression\.spec\.ts|mywork-ghost-scrub\.spec\.ts|theme-loader\.spec\.ts|no-nested-scrollbars\.spec\.ts|revealed-stays-revealed\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
    ...Object.entries(SCREENSHOT_WIDTHS).map(([label, viewport]) => ({
      name: `screens-${label}`,
      testMatch: /screenshots\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport },
    })),
    {
      name: 'motion-snapshots-1440',
      testMatch: /motion-snapshots\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'motion-snapshots-390',
      testMatch: /motion-snapshots\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
    // Timing-sensitive specs (loader, handover, dither, disc reveal,
    // motion-conflicts) measure real elapsed time and real painted
    // frames — run under the same parallel scheduler as everything else,
    // a slow/contended worker can blow a timing budget for reasons that
    // have nothing to do with a real regression (confirmed: 4 failures
    // in a full parallel run all passed cleanly rerun alone). workers: 1
    // makes each of these projects internally serial; check.mjs and
    // check-motion.mjs additionally run them in their own invocation,
    // never concurrently with any other project, so nothing else is
    // competing for the CPU while a budget is being measured either.
    {
      name: 'motion-serial-1440',
      testMatch:
        /loader-sequence\.spec\.ts|loader-handover-dither\.spec\.ts|disc-reveal-reliability\.spec\.ts|dither-settle-progression\.spec\.ts|dither-interaction\.spec\.ts|motion-conflicts\.spec\.ts|unmute-latency\.spec\.ts|grid-hover-ring-edges\.spec\.ts|grid-cover-hover-transform\.spec\.ts|disc-spin\.spec\.ts|nestwell-snapshot\.spec\.ts|motion-failsafe\.spec\.ts|scroll-jump-theme\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      workers: 1,
    },
    {
      name: 'motion-serial-390',
      testMatch: /loader-sequence\.spec\.ts|loader-handover-dither\.spec\.ts|motion-conflicts\.spec\.ts|nestwell-snapshot\.spec\.ts|grid-cover-hover-transform\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
      workers: 1,
    },
    {
      // Real WebKit (not Chromium's mobile viewport emulation) at the two
      // narrowest widths the audit targets — a handful of layout bugs
      // (aspect-ratio/flex min-size interactions especially) only show up
      // in WebKit's own engine, not Chromium told to use a small viewport.
      name: 'webkit-375',
      testMatch: /mobile-audit\.spec\.ts/,
      use: { browserName: 'webkit', viewport: { width: 375, height: 812 } },
    },
    {
      name: 'webkit-390',
      testMatch: /mobile-audit\.spec\.ts/,
      use: { browserName: 'webkit', viewport: { width: 390, height: 844 } },
    },
    {
      // CDP-driven throttled performance proofs (Part 3 standing
      // requirements A/C) — their own project since they need a raw CDP
      // session per test and run meaningfully slower under throttling.
      // Also timing-sensitive (see motion-serial-* above): workers: 1,
      // and run in the same isolated invocation as those two.
      name: 'perf',
      testMatch: /perf-.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      workers: 1,
    },
  ],
  webServer: {
    command: 'node scripts/preview-server.mjs',
    port: PORT,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});

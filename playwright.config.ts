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
        /smoke\.spec\.ts|case-study\.spec\.ts|player\.spec\.ts|pages\.spec\.ts|heading-clipping\.spec\.ts|motion-regression\.spec\.ts|motion-conflicts\.spec\.ts|loader-sequence\.spec\.ts|mywork-ghost-scrub\.spec\.ts|theme-loader\.spec\.ts|no-nested-scrollbars\.spec\.ts|loader-handover-dither\.spec\.ts|disc-reveal-reliability\.spec\.ts|mywork-no-overflow\.spec\.ts|dither-settle-progression\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile-390',
      testMatch:
        /smoke\.spec\.ts|case-study\.spec\.ts|player\.spec\.ts|pages\.spec\.ts|heading-clipping\.spec\.ts|motion-regression\.spec\.ts|motion-conflicts\.spec\.ts|loader-sequence\.spec\.ts|mywork-ghost-scrub\.spec\.ts|theme-loader\.spec\.ts|no-nested-scrollbars\.spec\.ts|loader-handover-dither\.spec\.ts/,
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
    {
      // CDP-driven throttled performance proofs (Part 3 standing
      // requirements A/C) — their own project since they need a raw CDP
      // session per test and run meaningfully slower under throttling.
      name: 'perf',
      testMatch: /perf-.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: 'node scripts/preview-server.mjs',
    port: PORT,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});

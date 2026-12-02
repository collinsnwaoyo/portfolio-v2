import { execSync } from 'node:child_process';

function run(label, command) {
  console.log(`\n▶ ${label}`);
  execSync(command, { stdio: 'inherit' });
}

// Visual snapshot baselines (motion-snapshots.spec.ts, and anything else
// using toHaveScreenshot) are committed as *-win32.png — generated and
// approved on this project's own Windows dev machine. Playwright names
// each baseline with the OS it was captured on, so the same assertion
// on Linux (every GitHub Actions runner) looks for a *-linux.png that
// doesn't exist and fails outright, every time, regardless of any real
// regression — not something CI could ever pass without either a
// second, Linux-specific baseline set (generated in the official
// Playwright Docker image, which only Chromium itself promises pixel
// parity for — not plain Linux vs Windows GPU/font rendering) or
// skipping it there. Decided against maintaining two baseline sets:
// that doubles the already-explicit "never update a baseline without
// the user's specific approval" burden for every visual change, and
// these tests exist to catch regressions in this project's own CSS/
// layout logic, not to verify Windows-vs-Linux Chromium rendering
// parity — the local gate (this script, run by hand, never by CI)
// already covers that fully before anything merges. CI sets process.env.CI
// itself (a standard GitHub Actions convention), so this needs no
// separate flag.
const visualSnapshotProjects = process.env.CI ? [] : ['--project=motion-snapshots-1440', '--project=motion-snapshots-390'];

// nestwell-snapshot.spec.ts lives in the serial gate below (contention,
// not OS) rather than the motion-snapshots-* projects (OS) — it's a
// win32-only visual snapshot too, same reasoning as visualSnapshotProjects
// above, just excluded by test title instead of by project, since the
// serial projects it shares with plenty of non-visual, OS-independent
// tests that do need to keep running on CI.
const serialGateExtraArgs = process.env.CI ? ['--grep-invert', '"snapshot: Nestwell case study"'] : [];

try {
  run('Type-checking', 'npx tsc --noEmit');
  run('Linting', 'npx eslint .');
  run('Building static export', 'npx next build');
  run('Checking for dead href="#" links', 'node scripts/check-no-dead-links.mjs');
  run(
    'Running Playwright (flows, screenshots, accessibility)',
    [
      'npx playwright test',
      '--project=desktop-1440',
      '--project=mobile-390',
      '--project=screens-375',
      '--project=screens-390',
      '--project=screens-430',
      '--project=screens-768',
      '--project=screens-1440',
      '--project=screens-1920',
      '--project=screens-2560',
      ...visualSnapshotProjects,
    ].join(' ')
  );
  // Timing-sensitive specs (loader, handover, dither, disc reveal, perf,
  // motion-conflicts) run in their own invocation, after everything
  // above has finished — never concurrently with another project — so a
  // real timing budget is never blown by CPU contention from an unrelated
  // test. --workers=1 on top of each project's own workers: 1
  // (playwright.config.ts) guarantees that even across the three
  // projects below, only one test ever runs at a time.
  run(
    'Running the timing-sensitive motion gate serially (loader, handover, dither, disc reveal, perf, motion-conflicts)',
    [
      'npx playwright test',
      '--project=motion-serial-1440',
      '--project=motion-serial-390',
      '--project=perf',
      '--workers=1',
      ...serialGateExtraArgs,
    ].join(' ')
  );
  run('Checking Lighthouse budgets', 'node scripts/lighthouse-check.mjs');
  console.log('\nAll checks passed.');
} catch {
  console.error('\nCheck failed.');
  process.exit(1);
}

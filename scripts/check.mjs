import { execSync } from 'node:child_process';

function run(label, command) {
  console.log(`\n▶ ${label}`);
  execSync(command, { stdio: 'inherit' });
}

try {
  run('Type-checking', 'npx tsc --noEmit');
  run('Linting', 'npx eslint .');
  run('Building static export', 'npx next build');
  run('Checking for dead href="#" links', 'node scripts/check-no-dead-links.mjs');
  run(
    'Running Playwright (flows, screenshots, accessibility)',
    'npx playwright test --project=desktop-1440 --project=mobile-390 --project=screens-375 --project=screens-390 --project=screens-430 --project=screens-768 --project=screens-1440 --project=screens-1920 --project=screens-2560 --project=motion-snapshots-1440 --project=motion-snapshots-390'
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
    'npx playwright test --project=motion-serial-1440 --project=motion-serial-390 --project=perf --workers=1'
  );
  run('Checking Lighthouse budgets', 'node scripts/lighthouse-check.mjs');
  console.log('\nAll checks passed.');
} catch {
  console.error('\nCheck failed.');
  process.exit(1);
}

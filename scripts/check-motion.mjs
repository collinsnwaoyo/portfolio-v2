import { execSync } from 'node:child_process';

// Part 3 regression-safety item 3: every spec that exercises motion/'s
// own timing-sensitive behaviour (loader sequence/handover, dither
// settle + interaction, scroll-driven reveals/scrubs, theme-around-the-
// loader, disc visibility) run with --repeat-each=10, to catch a flake
// that only shows up once in ten runs before it reaches a merge.
//
// Split into two groups, same reasoning as scripts/check.mjs: the
// GROUP_SERIAL files measure real elapsed time against a budget, so they
// run in their own invocation (playwright.config.ts's motion-serial-*
// projects, workers: 1, plus a global --workers=1 here) with nothing
// else competing for the CPU — a full-parallel run otherwise produces
// failures from contention, not from an actual regression. GROUP_PARALLEL
// has no such timing budget and runs the ordinary (fast) way.
//
// Deliberately excluded from the x10 multiplier entirely:
// - disc-reveal-reliability.spec.ts: already its own fixed 60-run
//   reliability harness (30 loads x 2 widths) by design — repeating
//   that again x10 would be 600 cold browser contexts, redundant with
//   what the file already proves and far too slow to run routinely.
// - motion-failsafe.spec.ts: same reasoning — its own fixed 30-run
//   `?intro` + wheel-scroll-at-4.5s reliability harness, plus two
//   fail-safe-specific tests with generous (3-5s) timeouts that don't
//   need x10 repetition to be trustworthy the way a tight ms budget
//   does.
// - scroll-jump-theme.spec.ts: same reasoning again — the disc-row half
//   is already its own fixed 10-run reliability harness, and the
//   per-section theme-jump tests already cover all 6 sections once each;
//   x10-ing either on top is redundant with what each already proves.
// - motion-snapshots.spec.ts and nestwell-snapshot.spec.ts (the latter
//   lives in the motion-serial-* projects for isolation, same as
//   everything else here, but not here): visual-diff regression tests,
//   not timing-determinism ones — repeating a screenshot comparison x10
//   finds nothing --repeat-each is for and just multiplies the
//   already-known Nestwell flake (see KNOWN_ISSUES.md).
// - perf-*.spec.ts: CDP-throttled performance budgets, already slow (4x
//   CPU throttle, a real screencast) — run once by the full
//   `npm run check` suite (serially, alongside motion-serial-*), not x10
//   here.
const GROUP_PARALLEL = [
  'tests/e2e/mywork-ghost-scrub.spec.ts',
  'tests/e2e/mywork-no-overflow.spec.ts',
  'tests/e2e/motion-regression.spec.ts',
  'tests/e2e/theme-loader.spec.ts',
  'tests/e2e/no-nested-scrollbars.spec.ts',
  'tests/e2e/reveal-gradual-scroll.spec.ts',
  'tests/e2e/heading-clipping.spec.ts',
];

const GROUP_SERIAL = [
  'tests/e2e/loader-sequence.spec.ts',
  'tests/e2e/loader-handover-dither.spec.ts',
  'tests/e2e/dither-settle-progression.spec.ts',
  'tests/e2e/dither-interaction.spec.ts',
  'tests/e2e/motion-conflicts.spec.ts',
  'tests/e2e/unmute-latency.spec.ts',
  'tests/e2e/grid-hover-ring-edges.spec.ts',
  'tests/e2e/grid-cover-hover-transform.spec.ts',
  'tests/e2e/disc-spin.spec.ts',
];

try {
  execSync(`npx playwright test ${GROUP_PARALLEL.join(' ')} --repeat-each=10`, { stdio: 'inherit' });
  execSync(
    `npx playwright test ${GROUP_SERIAL.join(' ')} --project=motion-serial-1440 --project=motion-serial-390 --repeat-each=10 --workers=1`,
    { stdio: 'inherit' }
  );
  console.log('\ncheck:motion passed.');
} catch {
  console.error('\ncheck:motion failed.');
  process.exit(1);
}

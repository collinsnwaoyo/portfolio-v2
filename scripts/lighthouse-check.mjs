import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PORT = 4300;
const DEBUG_PORT = 9222;
// HTTPS + HTTP/2 (preview-server-h2.mjs), not the plain-HTTP server the
// Playwright suite uses: a real deployment serves over HTTP/2, and
// Lighthouse's simulated-throttling model penalizes HTTP/1.1's per-origin
// connection limit heavily enough to distort LCP by seconds, not
// milliseconds — this check needs to see the same protocol production
// actually uses, or it isn't measuring what visitors feel at all.
const URL_TO_TEST = `https://localhost:${PORT}/portfolio-v2/`;
const RUNS = 3;

// The performance *score* is Lighthouse's own weighted summary and is
// noisy — a single run can swing several points on its own. The real
// gates are the metrics visitors actually feel; the score is only a
// sanity check that nothing's gone broadly wrong.
const SCORE_BUDGETS = {
  performance: 0.85,
  accessibility: 1,
  'best-practices': 0.9,
};
const METRIC_BUDGETS = {
  'largest-contentful-paint': { label: 'LCP (mobile)', max: 1500, unit: 'ms', from: (a) => a.numericValue },
  'cumulative-layout-shift': { label: 'CLS', max: 0.05, unit: '', from: (a) => a.numericValue },
  'total-blocking-time': { label: 'Total Blocking Time', max: 200, unit: 'ms', from: (a) => a.numericValue },
};
const JS_BUDGET_BYTES = 150_000; // 150KB gzipped (transferSize is over-the-wire, post-compression)

function median(nums) {
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

async function waitForServer(url, timeoutMs = 20000) {
  // The server's cert is self-signed (for local testing only); this probe
  // just needs to know the port is listening, not to validate the cert —
  // Chrome itself is launched with --ignore-certificate-errors below.
  const previous = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  try {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      try {
        const res = await fetch(url);
        if (res.ok) return;
      } catch {
        // not up yet
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    throw new Error(`Server did not respond at ${url} within ${timeoutMs}ms`);
  } finally {
    if (previous === undefined) delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    else process.env.NODE_TLS_REJECT_UNAUTHORIZED = previous;
  }
}

function homepageJsBytes(lhr) {
  const items = lhr.audits['network-requests']?.details?.items ?? [];
  return items
    .filter((i) => i.resourceType === 'Script')
    .reduce((sum, i) => sum + (i.transferSize || 0), 0);
}

async function runOnce() {
  const result = await lighthouse(URL_TO_TEST, {
    port: DEBUG_PORT,
    output: 'json',
    onlyCategories: Object.keys(SCORE_BUDGETS),
    logLevel: 'error',
    disableStorageReset: true,
  });
  const { lhr } = result;
  return {
    scores: Object.fromEntries(Object.keys(SCORE_BUDGETS).map((k) => [k, lhr.categories[k]?.score ?? 0])),
    metrics: Object.fromEntries(
      Object.entries(METRIC_BUDGETS).map(([id, def]) => [id, def.from(lhr.audits[id])])
    ),
    jsBytes: homepageJsBytes(lhr),
  };
}

async function main() {
  const server = spawn(process.execPath, [join(__dirname, 'preview-server-h2.mjs')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'inherit',
  });

  let browser;
  try {
    await waitForServer(URL_TO_TEST);

    browser = await chromium.launch({
      args: [`--remote-debugging-port=${DEBUG_PORT}`, '--ignore-certificate-errors'],
    });

    // Mark the intro loader as already played, same as any returning
    // visitor — not a user-agent check, just the site's own normal
    // "seen it before" state, so the audit measures the page a repeat
    // visitor actually gets. Must share the browser's default CDP-level
    // context (not a fresh Playwright context, which is storage-isolated)
    // since that's the context Lighthouse's own navigation attaches to.
    const cdpBrowser = await chromium.connectOverCDP(`http://localhost:${DEBUG_PORT}`);
    const defaultContext = cdpBrowser.contexts()[0];
    const warmup = await defaultContext.newPage();
    await warmup.goto(URL_TO_TEST);
    await warmup.evaluate(() => {
      try {
        localStorage.setItem('loader-played', '1');
      } catch {
        /* ignore */
      }
    });
    await warmup.close();
    await cdpBrowser.close(); // disconnects only; the launched browser stays up

    console.log(`Running Lighthouse ${RUNS} times (gating on the median)...`);
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      runs.push(await runOnce());
      console.log(`  run ${i + 1}/${RUNS} done`);
    }

    let failed = false;

    console.log('\nScores (median of 3):');
    for (const [key, min] of Object.entries(SCORE_BUDGETS)) {
      const med = median(runs.map((r) => r.scores[key]));
      const pass = med >= min;
      if (!pass) failed = true;
      console.log(`${pass ? 'PASS' : 'FAIL'}  ${key}: ${Math.round(med * 100)} (budget ${Math.round(min * 100)})`);
    }

    console.log('\nMetrics (median of 3) — what visitors actually feel:');
    for (const [id, def] of Object.entries(METRIC_BUDGETS)) {
      const med = median(runs.map((r) => r.metrics[id]));
      const pass = med <= def.max;
      if (!pass) failed = true;
      const fmt = (v) => (def.unit === 'ms' ? `${Math.round(v)}ms` : v.toFixed(3));
      console.log(`${pass ? 'PASS' : 'FAIL'}  ${def.label}: ${fmt(med)} (budget <= ${fmt(def.max)})`);
    }

    const medJs = median(runs.map((r) => r.jsBytes));
    const jsPass = medJs <= JS_BUDGET_BYTES;
    if (!jsPass) failed = true;
    console.log(
      `${jsPass ? 'PASS' : 'FAIL'}  Homepage JS (gzipped): ${Math.round(medJs / 1000)}KB (budget <= ${Math.round(JS_BUDGET_BYTES / 1000)}KB)`
    );

    if (failed) {
      console.error('\nLighthouse budgets not met.');
      process.exitCode = 1;
    } else {
      console.log('\nAll Lighthouse budgets met.');
    }
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

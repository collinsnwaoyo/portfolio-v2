// Fails the build if any exported page contains a literal href="#" — a
// link that goes nowhere. Run after `next build` so it scans the actual
// static export, not source JSX (which could construct the attribute
// dynamically).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const OUT_DIR = 'out';
const DEAD_HREF = /href="#"/;

function walk(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      found.push(...walk(full));
    } else if (name.endsWith('.html')) {
      const html = readFileSync(full, 'utf8');
      if (DEAD_HREF.test(html)) found.push(full);
    }
  }
  return found;
}

const offenders = walk(OUT_DIR);
if (offenders.length > 0) {
  console.error(`\nhref="#" found in ${offenders.length} exported page(s):`);
  offenders.forEach((f) => console.error(`  ${f}`));
  process.exit(1);
}
console.log('No dead href="#" links in the export.');

// Enforces docs/copy/VOICE.md's banned list. Two passes: the raw
// content/*.ts source (catches anything in that copy, regardless of
// which prop it ends up in) and the built static export's visible text
// (title, meta description, alt, aria-label) so anything written
// straight into a component also gets caught. Run after `next build`,
// same timing as check-no-dead-links.mjs, so the export exists.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// "journey" is deliberately left out: VOICE.md only bans it "as a
// metaphor", and a UX deliverable literally named "journey mapping" or
// "journey design" (or a mandated opener title that uses the word) is
// not that — telling the two apart needs a human read, the same as the
// "closing mottos" and "no new facts" rules below that this script
// doesn't try to mechanically enforce either.
const BANNED_WORDS = [
  'comprehensive',
  'robust',
  'crucial',
  'holistic',
  'seamless',
  'leverage',
  'elevate',
  'empower',
  'delve',
  'landscape',
  'testament',
  'pivotal',
  'game-changer',
];
const BANNED_WORD_RE = new RegExp(`\\b(${BANNED_WORDS.join('|')})\\b`, 'i');

const EM_DASH_RE = /—/; // —
const SPACED_EN_DASH_RE = /\s–\s/; // " – " (a range like "3–4" is left alone)
// iOS renders these four as colour emoji in running text — every one on
// the site is drawn with components/Icons/ArrowGlyph.tsx's inline SVG
// instead, never typed as a character. Decimal/hex HTML entities for the
// same code points are just as bad once the browser decodes them, so
// this also matches those forms directly in markup/source.
const ARROW_RE = /[↗↓→←]|&#8599;|&#8595;|&#8594;|&#8592;|&#x2197;|&#x2193;|&#x2192;|&#x2190;/i;
const APOS = `['’]`; // a contraction may use a straight or curly apostrophe
const CONTRAST_RES = [
  [/,\s*not\s+\w/i, '"X, not Y"'],
  [new RegExp(`\\bisn${APOS}t just\\b`, 'i'), '"isn\'t just"'],
  [new RegExp(`\\bisn${APOS}t only\\b`, 'i'), '"isn\'t only"'],
  [/\bmore than just\b/i, '"more than just"'],
  [/\bless\s+about\s+\w+(\s+\w+){0,4}\s+than\b/i, '"less about X than Y"'],
  [
    new RegExp(
      `\\b(?:(?:do|does|did|is|are|was|were)\\s+not|(?:don|doesn|didn|isn|aren|wasn|weren)${APOS}t)\\b[^.!?]*[.!?]\\s+It(?:${APOS}s|\\s+(?:is|was|does|did))\\b`,
      'i'
    ),
    '"not X. It was Y"',
  ],
  [/\brather than\b/i, '"rather than"'],
  [/\binstead of\b/i, '"instead of"'],
  [/\bwithout being\b/i, '"without being"'],
  [/;\s*it does not\b/i, '"; it does not"'],
  [/\bstopped being\b/i, '"stopped being"'],
  [/\bwas never the\b/i, '"was never the"'],
];

function findings(text, label) {
  const out = [];
  if (EM_DASH_RE.test(text)) out.push(`${label}: em dash`);
  if (SPACED_EN_DASH_RE.test(text)) out.push(`${label}: en dash used as a dash`);
  if (ARROW_RE.test(text)) out.push(`${label}: arrow character (use ArrowGlyph, never a typed arrow)`);
  const word = text.match(BANNED_WORD_RE);
  if (word) out.push(`${label}: banned word "${word[1]}"`);
  for (const [re, name] of CONTRAST_RES) {
    if (re.test(text)) out.push(`${label}: contrast construction ${name}`);
  }
  return out;
}

function walk(dir, predicate) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) found.push(...walk(full, predicate));
    else if (predicate(name)) found.push(full);
  }
  return found;
}

// Explanatory `//` and `/* */` comments in content/*.ts are notes to
// whoever edits the file, not copy a visitor ever sees — strip them
// before scanning so a dash or word in a comment doesn't fail the gate.
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

const problems = [];

// Pass 1: content/*.ts source (comments stripped), as prose.
for (const file of walk('content', (n) => n.endsWith('.ts'))) {
  const text = stripComments(readFileSync(file, 'utf8'));
  problems.push(...findings(text, file));
}

// Pass 2: the built export's titles, meta descriptions, alt text and
// aria labels.
const HTML_CHECKS = [
  [/<title>([^<]*)<\/title>/g, 'title'],
  [/<meta name="description" content="([^"]*)"/g, 'meta description'],
  [/<meta property="og:description" content="([^"]*)"/g, 'og:description'],
  [/<meta name="twitter:description" content="([^"]*)"/g, 'twitter:description'],
  [/alt="([^"]*)"/g, 'alt text'],
  [/aria-label="([^"]*)"/g, 'aria-label'],
];

for (const file of walk('out', (n) => n.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  for (const [re, label] of HTML_CHECKS) {
    for (const match of html.matchAll(re)) {
      const value = match[1];
      if (!value) continue;
      problems.push(...findings(value, `${file} (${label}: "${value}")`));
    }
  }

  // Pass 3: the arrow rule alone, against the page's whole visible body —
  // not just the attributes Pass 2 names above. An ArrowGlyph SVG's own
  // <path> coordinates never match this (they're numbers, not these four
  // characters), so this only ever catches a real typed arrow character
  // that reached the page.
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/);
  const visibleText = (bodyMatch ? bodyMatch[1] : html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');
  if (ARROW_RE.test(visibleText)) {
    const char = visibleText.match(ARROW_RE)?.[0];
    problems.push(`${file}: arrow character "${char}" in the page body (use ArrowGlyph, never a typed arrow)`);
  }
}

if (problems.length > 0) {
  console.error(`\n${problems.length} copy-lint violation(s):`);
  problems.forEach((p) => console.error(`  ${p}`));
  process.exit(1);
}
console.log('Copy lint clean: no banned dashes, words or contrast constructions found.');

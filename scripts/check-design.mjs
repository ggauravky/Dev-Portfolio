#!/usr/bin/env node
/**
 * Design guard for the current redesign (docs/redesign/01-design-tokens.md).
 * Dependency-free. Not a linter: it searches src/ for banned patterns and for
 * the previous design's colours and fonts. Any hit fails.
 *
 *   npm run check:design
 *
 * Silence a deliberate exception by putting `design-allow` in a comment on that
 * line, with the reason.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = join(ROOT, 'src');

// Files restyled to v2. A phase adds its files here when it finishes; violations in
// these fail the check. Paths are relative to the repo root, with forward slashes.

const RULES = [
  { id: 'gradient', re: /\bbg-gradient-|\b(?:linear|radial|conic)-gradient\(/ },
  { id: 'gradient-text', re: /\bbg-clip-text\b|background-clip:\s*text/ },
  { id: 'glass', re: /\bbackdrop-blur|backdrop-filter:/ },
  { id: 'arbitrary-shadow', re: /\bshadow-\[|\bdrop-shadow-\[/ },
  { id: 'pill', re: /\brounded-full\b|border-radius:\s*(?:9999px|50%|999px)/ },
  { id: 'old-colour', re: /rgb\(var\(--/ },
  { id: 'old-font', re: /\b(?:Fraunces|Geist)\b/ },
  { id: 'slash-label', re: />\s*\/\/\s*[A-Za-z]|['"`]\/\/\s+[A-Za-z]/ },
];

// @keyframes may only animate transform and opacity.
const KEYFRAME_OK = new Set([
  'transform', 'translate', 'scale', 'rotate', 'opacity', 'offset', 'animation-timing-function',
]);

const EXT = /\.(jsx?|tsx?|css)$/;

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (EXT.test(entry.name)) out.push(p);
  }
  return out;
}

function keyframeViolations(text) {
  const hits = [];
  const kf = /@keyframes\s+([\w-]+)\s*\{/g;
  let m;
  while ((m = kf.exec(text))) {
    // Find the matching closing brace of the @keyframes block.
    let depth = 1;
    let i = kf.lastIndex;
    while (i < text.length && depth > 0) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}') depth--;
      i++;
    }
    // A `design-allow` comment on the @keyframes line silences the whole block.
    const NL = String.fromCharCode(10);
    const headerLine = text.slice(text.lastIndexOf(NL, m.index) + 1, text.indexOf(NL, m.index));
    if (headerLine.includes('design-allow')) {
      kf.lastIndex = i;
      continue;
    }
    const body = text.slice(kf.lastIndex, i - 1);
    const props = new Set([...body.matchAll(/([a-z-]+)\s*:/g)].map((x) => x[1]));
    const bad = [...props].filter((p) => !KEYFRAME_OK.has(p));
    if (bad.length) {
      const line = text.slice(0, m.index).split('\n').length;
      hits.push({ id: 'keyframes-non-transform', line, detail: `${m[1]}: ${bad.join(', ')}` });
    }
    kf.lastIndex = i;
  }
  return hits;
}

function check(file) {
  const text = readFileSync(file, 'utf8');
  const hits = [];
  text.split('\n').forEach((line, i) => {
    if (line.includes('design-allow')) return;
    for (const r of RULES) if (r.re.test(line)) hits.push({ id: r.id, line: i + 1 });
  });
  if (file.endsWith('.css')) hits.push(...keyframeViolations(text));
  return hits;
}

const rel = (p) => relative(ROOT, p).split(sep).join('/');
let total = 0;

for (const file of walk(SRC)) {
  for (const h of check(file)) {
    total += 1;
    console.log(`FAIL  ${rel(file)}:${h.line}  ${h.id}${h.detail ? ` (${h.detail})` : ''}`);
  }
}

console.log(`check:design - ${total} hit(s).`);
process.exit(total ? 1 : 0);

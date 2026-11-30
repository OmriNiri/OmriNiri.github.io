#!/usr/bin/env node
// Consistency checks that keep the static HTML and JS config in sync,
// and guard the privacy rules from the brief. Run: `npm run check`.

import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const { SITE, SEARCH_ITEMS } = await import(pathToFileURL(join(root, 'js/config.js')).href).catch(() => ({}));
let failed = 0;
const fail = (msg) => { failed++; console.error('✗ ' + msg); };
const ok = (msg) => console.log('✓ ' + msg);

// js/config.js imports nothing browser-only, but guard anyway.
if (!SITE) fail('could not load js/config.js');
else {
  for (const [k, v] of Object.entries(SITE)) {
    if (k === 'name') continue;
    const needle = k === 'email' ? `mailto:${v}` : v;
    html.includes(needle) ? ok(`index.html contains SITE.${k}`) : fail(`index.html is missing SITE.${k} (${needle})`);
  }
  for (const [, title, , href] of SEARCH_ITEMS) {
    if (href.startsWith('#') && !html.includes(`id="${href.slice(1)}"`)) fail(`search item "${title}" points to missing ${href}`);
  }
  ok('search anchors resolve');
  if (!existsSync(join(root, SITE.cv))) console.warn(`! TODO: ${SITE.cv} does not exist yet`);
}

// Only css/tokens.css may define raw colors.
const files = execFileSync('git', ['ls-files', 'css', 'js'], { cwd: root, encoding: 'utf8' }).trim().split('\n');
for (const f of files) {
  if (f === 'css/tokens.css') continue;
  const src = readFileSync(join(root, f), 'utf8');
  const hit = src.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b(?![-\w])|rgba?\(\s*\d/i);
  if (hit && !/^\s*\/\//.test(hit.input.slice(hit.index - 2, hit.index))) fail(`${f}: hard-coded color "${hit[0]}" — use a token`);
}
ok('no hard-coded colors outside css/tokens.css');

// Privacy: no phone number or street address in tracked files.
try {
  const hits = execFileSync('git', ['grep', '-nE', '\\+41|Hegibach|8032 Z', '--', '.', ':!docs/design-references', ':!scripts/check.mjs'], { cwd: root, encoding: 'utf8' });
  fail('private contact data found:\n' + hits);
} catch {
  ok('no phone number or street address in tracked files');
}

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}

#!/usr/bin/env node
// Builds the public CV PDF from the PRIVATE master CV.
//
//   source:  cv/omriNiriCV.html   (gitignored; full contact details; photo at cv/profile.jpg)
//   output:  assets/cv/omri-niri-cv.pdf   (public, linked from the site)
//
// In the source, mark anything that must not be public with `data-private`
// (on a <span> or <div>), and anything that should appear only in the public
// version with `data-web-only`. The build refuses to render if a phone number
// or street address survives. Run: `npm run cv`.

import { readFileSync, writeFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { headless } from './lib/chrome.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, process.argv[2] ?? 'cv/omriNiriCV.html');
const out = join(root, 'assets/cv/omri-niri-cv.pdf');
const tmp = join(dirname(src), '.web-build.html'); // next to the source so relative images resolve
// Print zoom: the original CV was made with wkhtmltopdf, which shrinks content
// ~0.8× to fit A4. Matching that keeps the CV on one page. Override: CV_SCALE=0.85
const SCALE = Number(process.env.CV_SCALE ?? 0.8);

if (!existsSync(src)) {
  console.error(`✗ ${src} not found (the private master CV lives in cv/, which is gitignored).`);
  process.exit(1);
}

let html = readFileSync(src, 'utf8');

// 1. Strip private elements (non-nested <span|div data-private>…</span|div>).
const before = html.length;
html = html.replace(/<(span|div)\b[^>]*\bdata-private\b[^>]*>[\s\S]*?<\/\1>/g, '');
const removed = before !== html.length;

// 2. Reveal web-only elements.
html = html.replace(/\sdata-web-only\b/g, '');

// 3. Guard: no phone numbers or street addresses may survive.
const text = html.replace(/<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ');
const leaks = [
  [/\+\d{2}[\s\d]{7,}/, 'phone number'],
  [/\bphone\b/i, '"Phone" label'],
  [/\b\w+(strasse|str\.|gasse|weg|platz)\s*\d/i, 'street address'],
  [/\baddress:/i, '"Address" label'],
].filter(([re]) => re.test(text));
if (leaks.length) {
  console.error('✗ Refusing to build — private data still present: ' + leaks.map((l) => l[1]).join(', '));
  process.exit(1);
}
if (!removed) console.warn('! No data-private elements found — double-check the source.');

// 4. Print setup: A4, no margins, keep background colors.
html = html.replace('</head>', `<style>@page{size:A4;margin:0}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{zoom:${SCALE}}</style>\n</head>`);

writeFileSync(tmp, html);
mkdirSync(dirname(out), { recursive: true });
try {
  headless(['--no-pdf-header-footer', '--virtual-time-budget=2000', `--print-to-pdf=${out}`], pathToFileURL(tmp).href);
} finally {
  rmSync(tmp, { force: true });
}
console.log(`✓ ${out.replace(root + '/', '')}`);

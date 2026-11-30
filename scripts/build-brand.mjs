#!/usr/bin/env node
// Regenerates brand images from the design tokens in css/tokens.css:
//   assets/img/favicon.svg         (SVG, tokens substituted)
//   assets/img/apple-touch-icon.png (180×180, full-bleed for iOS)
//   assets/img/og-image.png         (1200×630, from scripts/brand/og.html)
// Run after changing colors: `npm run brand`. Needs Google Chrome / Chromium.

import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = (p) => join(root, 'assets/img', p);

// 1. Read raw hex tokens (only literal hex values; derived color-mix tokens are resolved by Chrome).
const css = readFileSync(join(root, 'css/tokens.css'), 'utf8');
const tokens = Object.fromEntries([...css.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{3,8})\b/gi)].map((m) => [m[1], m[2]]));

// 2. Favicon from template.
const tpl = readFileSync(join(root, 'scripts/brand/favicon.svg.tpl'), 'utf8');
const fill = (s, radius) =>
  s.replace('{{radius}}', radius).replace(/\{\{(--[\w-]+)\}\}/g, (_, k) => {
    if (!tokens[k]) throw new Error(`Token ${k} not found in css/tokens.css`);
    return tokens[k];
  }).trim();
writeFileSync(out('favicon.svg'), fill(tpl, ' rx="14"') + '\n');
console.log('✓ favicon.svg');

// 3. PNGs via headless Chrome.
const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find((p) => p && existsSync(p));
if (!chrome) {
  console.error('✗ Chrome not found. Set CHROME_PATH to render PNGs.');
  process.exit(1);
}
const shot = (url, file, w, h) =>
  execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    '--force-device-scale-factor=1', `--window-size=${w},${h}`, '--virtual-time-budget=3000',
    `--screenshot=${file}`, url,
  ], { stdio: 'ignore' });

const tmp = mkdtempSync(join(tmpdir(), 'brand-'));
const touchHtml = join(tmp, 'touch.html');
writeFileSync(touchHtml, `<html><body style="margin:0">${fill(tpl, '').replace('<svg ', '<svg width="180" height="180" ')}</body></html>`);
shot(pathToFileURL(touchHtml).href, out('apple-touch-icon.png'), 180, 180);
console.log('✓ apple-touch-icon.png');

shot(pathToFileURL(join(root, 'scripts/brand/og.html')).href, out('og-image.png'), 1200, 630);
console.log('✓ og-image.png');

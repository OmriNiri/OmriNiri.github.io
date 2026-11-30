// Locate a local Chrome/Chromium for headless rendering. Override with CHROME_PATH.
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

export function findChrome() {
  const path = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].find((p) => p && existsSync(p));
  if (!path) {
    console.error('✗ Chrome not found. Set CHROME_PATH.');
    process.exit(1);
  }
  return path;
}

/** Run headless Chrome with the given extra flags against a URL. */
export function headless(flags, url) {
  execFileSync(findChrome(), ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', ...flags, url], { stdio: 'ignore' });
}

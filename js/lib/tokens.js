// Read design tokens from CSS custom properties (css/tokens.css) so canvas/JS
// animations never hard-code colors. Re-read on demand; values are resolved
// by the browser, so color-mix() tokens work too.

/** Returns the computed value of a CSS custom property, e.g. token('--accent'). */
export function token(name, el = document.documentElement) {
  return getComputedStyle(el).getPropertyValue(name).trim();
}

/**
 * Resolve any CSS color (hex, rgb(), color-mix()...) to [r, g, b] via a probe element.
 * Useful for canvas, which needs concrete channel values.
 */
export function tokenRgb(name) {
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const rgb = getComputedStyle(probe).color.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? [0, 0, 0];
  probe.remove();
  return rgb;
}

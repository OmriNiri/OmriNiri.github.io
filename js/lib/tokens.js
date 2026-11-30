// Read design tokens from CSS custom properties (css/tokens.css) so canvas/JS
// animations never hard-code colors. Re-read on demand; values are resolved
// by the browser, so color-mix() tokens work too.

/** Returns the computed value of a CSS custom property, e.g. token('--accent'). */
export function token(name, el = document.documentElement) {
  return getComputedStyle(el).getPropertyValue(name).trim();
}

const clamp255 = (v) => Math.max(0, Math.min(255, v));

// Parse a computed color string into [r, g, b] (0-255), or null if unrecognised.
function parseColor(str) {
  const m = /^(rgba?|color)\(\s*([^)]*)\)/i.exec(str.trim());
  if (!m) return null;
  const parts = m[2].split('/')[0].trim().split(/[\s,]+/).filter(Boolean);
  if (m[1].toLowerCase() === 'color') {
    if (parts[0].toLowerCase() !== 'srgb') return null; // other color spaces: not handled
    const c = parts.slice(1, 4).map(Number); // 0..1 floats
    return c.length === 3 && c.every(Number.isFinite) ? c.map((v) => Math.round(clamp255(v * 255))) : null;
  }
  const c = parts.slice(0, 3).map((p) => (p.endsWith('%') ? (parseFloat(p) / 100) * 255 : parseFloat(p)));
  return c.length === 3 && c.every(Number.isFinite) ? c.map((v) => Math.round(clamp255(v))) : null;
}

/**
 * Resolve any CSS color token (hex, rgb(), color-mix()...) to [r, g, b] via a probe element.
 * Returns null when the token is empty/unresolved (e.g. stylesheets not applied yet)
 * so callers can retry instead of drawing with a black fallback.
 */
export function tokenRgb(name) {
  if (!token(name)) return null;
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  probe.style.display = 'none';
  (document.body || document.documentElement).appendChild(probe);
  const rgb = parseColor(getComputedStyle(probe).color);
  probe.remove();
  return rgb;
}

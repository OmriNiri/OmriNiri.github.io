// Shared motion helpers. Every animation goes through these so reduced-motion,
// offscreen pausing and tab-visibility pausing behave the same everywhere.

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Run cb(isVisible, entry) whenever el enters/leaves the viewport. Returns a disconnect fn. */
export function observeVisibility(el, cb, options = { threshold: 0.15 }) {
  if (!('IntersectionObserver' in window)) {
    cb(true);
    return () => {};
  }
  const io = new IntersectionObserver(([entry]) => cb(entry.isIntersecting, entry), options);
  io.observe(el);
  return () => io.disconnect();
}

/**
 * requestAnimationFrame loop that only runs while `el` is on screen, the tab is
 * visible and motion is allowed. frame(time, dt) is called each frame.
 * Returns { start, stop } for manual control.
 */
export function createLoop(el, frame) {
  let raf = 0;
  let last = 0;
  let visible = false;
  const tick = (t) => {
    const dt = last ? Math.min(t - last, 64) : 16;
    last = t;
    frame(t, dt);
    raf = requestAnimationFrame(tick);
  };
  const shouldRun = () => visible && !document.hidden && !reducedMotion.matches;
  const update = () => {
    if (shouldRun() && !raf) {
      last = 0;
      raf = requestAnimationFrame(tick);
    } else if (!shouldRun() && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  observeVisibility(el, (v) => { visible = v; update(); }, { threshold: 0 });
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', update);
  return { start: update, stop: () => { cancelAnimationFrame(raf); raf = 0; } };
}

/**
 * Scroll progress of `el` through the viewport, 0 → 1.
 * 0 = element top at viewport bottom, 1 = element bottom at viewport top.
 */
export function scrollProgress(el) {
  const r = el.getBoundingClientRect();
  const total = r.height + window.innerHeight;
  return Math.min(1, Math.max(0, (window.innerHeight - r.top) / total));
}

/** Call cb() at most once per animation frame on scroll/resize. */
export function onScrollFrame(cb) {
  let queued = false;
  const run = () => { queued = false; cb(); };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  queue();
}

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** Map v from [a, b] to [0, 1], clamped. */
export const range = (v, a, b) => clamp((v - a) / (b - a));

// Apple-style project scroll stories.
// One scroll listener (onScrollFrame) for all stories. Per frame each article
// gets --p (0..1 through its tall track) plus three eased phase vars; every
// visual mapping lives in css/components/story.css.
import { reducedMotion, onScrollFrame, clamp, range } from '../lib/motion.js';

const CONFIG = Object.freeze({
  minWidth: '(min-width: 64em) and (min-height: 42em)', // below this (narrow or short screens): no scroll track

  // ── Pacing knobs ── how much scrolling each phase takes, in SCREENS
  // (1 = one full viewport height of scrolling). Each knob affects only its
  // own phase; the track length is computed from their sum.
  screens: {
    big: 0.7,        // 1. diagram plays big and centered
    transition: 1.2, // 2. diagram glides aside while the text card slides in  ← tune this
    hold: 1.4,       // 3. diagram + text side by side before the next section
  },
  textLag: 0.08,     // text starts this share of the transition after the glide begins
});

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const VARS = ['--p', '--pre', '--move', '--enter'];

export function initStories() {
  const stories = [...document.querySelectorAll('[data-story]')];
  if (!stories.length) return;
  const mq = window.matchMedia(CONFIG.minWidth);
  let enabled = false;
  let headerH = 64;

  const set = (el, name, v) => el.style.setProperty(name, v.toFixed(4));

  // Phase boundaries as fractions of the track, derived from the knobs.
  const { big, transition, hold } = CONFIG.screens;
  const total = big + transition + hold;
  const PH = {
    preEnd: big / total,
    moveStart: big / total,
    moveEnd: (big + transition) / total,
    enterStart: (big + transition * CONFIG.textLag) / total,
    enterEnd: (big + transition) / total,
  };
  // Track = scrolled distance (total screens) + the pinned frame itself.
  const trackLength = `calc(${(total * 100).toFixed(1)}vh + 100vh - var(--header-h))`;

  function frame() {
    if (!enabled) return;
    const vh = window.innerHeight;
    for (const s of stories) {
      const r = s.getBoundingClientRect(); // the single layout read per story
      const track = r.height - (vh - headerH);
      const p = track > 0 ? clamp((headerH - r.top) / track) : 0;
      set(s, '--p', p);
      set(s, '--pre', easeOut(range(p, 0, PH.preEnd)));
      set(s, '--move', easeInOut(range(p, PH.moveStart, PH.moveEnd)));
      set(s, '--enter', range(p, PH.enterStart, PH.enterEnd));
      s.classList.toggle('is-active', p > 0 && p < 1);
      s.classList.toggle('is-past', p >= 1);
    }
  }

  const sync = () => {
    const next = mq.matches && !reducedMotion.matches;
    if (next === enabled) return;
    enabled = next;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    headerH = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 4) * rem;
    stories.forEach((s) => {
      s.classList.toggle('story--scroll', enabled);
      if (enabled) s.style.setProperty('--story-length', trackLength);
      else s.style.removeProperty('--story-length');
      if (!enabled) {
        s.classList.remove('is-active', 'is-past');
        VARS.forEach((v) => s.style.removeProperty(v));
      }
    });
    if (enabled) frame();
  };

  mq.addEventListener('change', sync);
  reducedMotion.addEventListener('change', sync);
  onScrollFrame(frame);
  sync();
}

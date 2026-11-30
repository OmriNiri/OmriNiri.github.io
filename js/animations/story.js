// Apple-style project scroll stories.
// One scroll listener (onScrollFrame) for all stories. Per frame each article
// gets --p (0..1 through its tall track) plus three eased phase vars; every
// visual mapping lives in css/components/story.css.
import { reducedMotion, onScrollFrame, clamp, range } from '../lib/motion.js';

const CONFIG = Object.freeze({
  minWidth: '(min-width: 64em) and (min-height: 42em)', // below this (narrow or short screens): no scroll track
  // Apple-like pacing: a longer track (--story-length in story.css) with the same
  // three beats. Roughly: 0–22% diagram plays big, 22–48% it glides aside while
  // the text arrives, 48–100% both hold so the diagram completes a full loop.
  preEnd: 0.22,                     // stage "grows in" 0 -> preEnd (scale 1.12 -> 1)
  moveStart: 0.22, moveEnd: 0.46,   // stage glides left
  enterStart: 0.24, enterEnd: 0.48, // text card slides in + children stagger
  // p in [enterEnd..1] is the hold phase: both visible, diagram keeps playing.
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

  function frame() {
    if (!enabled) return;
    const vh = window.innerHeight;
    for (const s of stories) {
      const r = s.getBoundingClientRect(); // the single layout read per story
      const track = r.height - (vh - headerH);
      const p = track > 0 ? clamp((headerH - r.top) / track) : 0;
      set(s, '--p', p);
      set(s, '--pre', easeOut(range(p, 0, CONFIG.preEnd)));
      set(s, '--move', easeInOut(range(p, CONFIG.moveStart, CONFIG.moveEnd)));
      set(s, '--enter', range(p, CONFIG.enterStart, CONFIG.enterEnd));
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

// Live scroll text effects: word-by-word heading reveal, scroll-linked sheen,
// section-head parallax and the hero text lift. One scroll listener for all.
import { reducedMotion, onScrollFrame, clamp, range, lerp } from '../lib/motion.js';

const CONFIG = Object.freeze({
  // Word reveal: a heading's top edge moving from `from` to `to` (fraction of
  // viewport height, measured from the top) drives the words 0 -> 1.
  reveal: { from: 0.85, to: 0.45, spread: 0.6 }, // spread: how much of the range words overlap-stagger across
  // Sheen: --sheen is the element's progress through the viewport (0..1).
  sheen: { min: 0, max: 1 },
  // Parallax on .section__head: px of drift from viewport edge to edge.
  parallax: { selector: '.section__head', distance: 36 },
  // Hero text: fades/lifts as the hero scrolls out.
  hero: { selector: '.hero__text', fadeStart: 0.1, fadeEnd: 0.7, lift: 60, minOpacity: 0 },
});

function splitWords(el) {
  const label = el.textContent.replace(/\s+/g, ' ').trim();
  el.setAttribute('aria-label', label);
  const words = [];
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const part of child.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(' '); continue; }
          const span = document.createElement('span');
          span.className = 'w';
          span.setAttribute('aria-hidden', 'true');
          span.textContent = part;
          words.push(span);
          frag.append(span);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child);
      }
    }
  };
  walk(el);
  el.classList.add('is-split');
  return words;
}

export function initTextEffects() {
  if (reducedMotion.matches) return; // plain readable text, no motion at all

  const headings = [...document.querySelectorAll('[data-reveal-words]')].map((el) => ({ el, words: splitWords(el) }));
  const sheens = [...document.querySelectorAll('[data-sheen]')];
  const heads = [...document.querySelectorAll(CONFIG.parallax.selector)];
  const hero = document.querySelector(CONFIG.hero.selector);
  const heroSection = hero && hero.closest('.hero');
  document.documentElement.classList.add('fx');

  onScrollFrame(() => {
    if (reducedMotion.matches) return;
    const vh = window.innerHeight;

    // Reads first, writes after (avoids layout thrash).
    const hr = headings.map((h) => h.el.getBoundingClientRect());
    const sr = sheens.map((el) => el.getBoundingClientRect());
    const pr = heads.map((el) => el.getBoundingClientRect());
    const heroRect = heroSection ? heroSection.getBoundingClientRect() : null;

    headings.forEach(({ words }, i) => {
      const { from, to, spread } = CONFIG.reveal;
      const t = range(hr[i].top / vh, from, to); // 0 = still low on screen, 1 = in place
      const n = words.length;
      words.forEach((w, k) => {
        const start = (k / n) * spread;
        const v = range(t, start, start + (1 - spread));
        w.style.setProperty('--w', v.toFixed(3));
      });
    });

    sheens.forEach((el, i) => {
      const r = sr[i];
      if (r.bottom < 0 || r.top > vh) return;
      const p = clamp((vh - r.top) / (vh + r.height));
      el.style.setProperty('--sheen', lerp(CONFIG.sheen.min, CONFIG.sheen.max, p).toFixed(3));
    });

    heads.forEach((el, i) => {
      const r = pr[i];
      if (r.bottom < -100 || r.top > vh + 100) return;
      const c = (r.top + r.height / 2 - vh / 2) / vh; // -0.5..0.5 around centre
      el.style.setProperty('--par', `${(c * -CONFIG.parallax.distance).toFixed(1)}px`);
    });

    if (hero && heroRect && heroRect.bottom > 0) {
      const gone = clamp(-heroRect.top / heroRect.height);
      const f = range(gone, CONFIG.hero.fadeStart, CONFIG.hero.fadeEnd);
      hero.style.setProperty('--hero-o', lerp(1, CONFIG.hero.minOpacity, f).toFixed(3));
      hero.style.setProperty('--hero-y', `${(-f * CONFIG.hero.lift).toFixed(1)}px`);
    }
  });
}

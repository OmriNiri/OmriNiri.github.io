// Entry point. Progressive enhancement only: the page is complete without JS.
import { reducedMotion } from './lib/motion.js';
import { initSearch } from './features/search.js';
import { initLockDiagram } from './animations/lock-diagram.js';
import { initRagPipeline } from './animations/rag-pipeline.js';
import { initBrain } from './animations/brain.js';
import { initStories } from './animations/story.js';
import { initTextEffects } from './animations/text-effects.js';

document.documentElement.classList.add('js');

function initHeader() {
  const header = document.querySelector('[data-header]');
  if (!header) return;
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

// Generic scroll reveals. CONFIG: direction per selector, stagger between
// siblings that reveal together, and per-child stagger for cascades.
const REVEAL = Object.freeze({
  left: '.timeline__item',    // slide in from the left
  cascade: '.skill-groups',   // children rise one after another (CSS: 80ms per --i)
  stepMs: 90,                 // delay between elements revealed in the same batch
});

function initReveals() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  items.forEach((el) => {
    if (el.matches(REVEAL.left)) el.dataset.reveal = 'left';
    else if (el.matches(REVEAL.cascade)) {
      el.dataset.reveal = 'cascade';
      [...el.children].forEach((c, i) => c.style.setProperty('--i', i));
    }
  });
  const io = new IntersectionObserver(
    (entries) => {
      let n = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        if (el.dataset.reveal !== 'cascade') el.style.transitionDelay = `${n++ * REVEAL.stepMs}ms`;
        el.classList.add('is-visible');
        io.unobserve(el);
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
  );
  items.forEach((el) => io.observe(el));
}

function initYear() {
  const el = document.querySelector('[data-year]');
  if (el) el.textContent = String(new Date().getFullYear());
}

initHeader();
initReveals();
initYear();
initSearch();
initLockDiagram();
initRagPipeline();
initBrain();
initStories();
initTextEffects();

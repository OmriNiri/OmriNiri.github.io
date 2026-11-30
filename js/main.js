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

function initReveals() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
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

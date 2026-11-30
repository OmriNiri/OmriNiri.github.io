// RAG pipeline: question -> gate 1 -> pgvector top-5 -> local LLM -> gate 2 ->
// citation check -> gate 3 -> cited answer, or a refusal. The SVG in index.html is
// the complete static state (scenario "answered"); this module layers the loop on top
// (class toggles, CSS does the motion). Scenarios alternate each cycle.
import { reducedMotion, observeVisibility } from '../lib/motion.js';

const CONFIG = Object.freeze({
  typeMs: 16, // per character, question + log line
  revealMs: 1500, // draw-in time before the loop starts
  threshold: 0.25,
});

// step: ms = dwell, nodes = lit (cumulative within a scenario), link = lit + packet,
// fail = gate shown failing, log = typed log line, ask = type the question.
const SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'answered',
    question: 'Leave to care for a sick partner?',
    steps: Object.freeze([
      { ms: 1300, nodes: ['q'], ask: true, log: 'POST /ask › "Leave to care for a sick partner?"' },
      { ms: 800, nodes: ['g1'], link: 'q-g1', log: 'gate1 › best similarity ≥ 0.35 → pass' },
      { ms: 1000, nodes: ['pg', 'chips'], link: 'g1-pg', log: 'pgvector › cosine search, top 5 of 99 chunks' },
      { ms: 900, nodes: ['llm'], link: 'pg-llm', log: 'llama3.1:8b › passages [1]..[5] + question → JSON' },
      { ms: 600, nodes: ['g2'], link: 'llm-g2', log: 'gate2 › model answered → continue' },
      { ms: 1300, nodes: ['cc', 'match'], link: 'g2-cc', log: 'check › "no more than three days per event" ✓ in Art. 329h' },
      { ms: 600, nodes: ['g3'], link: 'cc-g3', log: 'gate3 › valid citation → answer' },
      { ms: 1400, nodes: ['ans'], link: 'g3-ans', log: 'answer › Art. 329h: no more than three days per event' },
    ]),
  }),
  Object.freeze({
    id: 'g1',
    question: 'How do I bake sourdough bread?',
    steps: Object.freeze([
      { ms: 1300, nodes: ['q'], ask: true, log: 'POST /ask › "How do I bake sourdough bread?"' },
      { ms: 1000, nodes: ['g1'], link: 'q-g1', fail: 'g1', log: 'gate1 › sim < 0.35 (e.g. 0.09) → refuse' },
      { ms: 2800, nodes: ['refuse'], link: 'g1-x', log: 'refuse › low_retrieval_score, no model call' },
    ]),
  }),
]);

export function initRagPipeline(fig = document.getElementById('rag-pipeline')) {
  const log = fig && fig.querySelector('.diagram-log');
  const qText = fig && fig.querySelector('.rp-qtext');
  if (!fig || !log || !qText || !('IntersectionObserver' in window)) return;

  const find = (attr, key) => fig.querySelector(`[data-${attr}="${key}"]`);
  const staticLog = log.textContent;
  const staticQuestion = qText.textContent;
  const staticOn = [...fig.querySelectorAll('.is-on')];

  let inView = false;
  let seen = false; // first time on screen
  let revealed = false; // draw-in finished
  let timer = 0;
  let scnIdx = 0;
  let stepIdx = 0;
  const typers = new Map();

  function type(el, text) {
    clearInterval(typers.get(el));
    let i = 0;
    typers.set(el, setInterval(() => {
      el.textContent = text.slice(0, ++i);
      if (i >= text.length) clearInterval(typers.get(el));
    }, CONFIG.typeMs));
  }
  const stopTyping = () => typers.forEach((t) => clearInterval(t));

  function clearState() {
    fig.querySelectorAll('.is-on, .is-fail, .is-go').forEach((el) => el.classList.remove('is-on', 'is-fail', 'is-go'));
    delete fig.dataset.refuse;
  }

  function enter(scn, step) {
    if (step === scn.steps[0]) {
      clearState();
      qText.textContent = '';
      fig.dataset.refuse = scn.id;
    }
    for (const k of step.nodes) find('node', k).classList.add('is-on');
    if (step.fail) find('node', step.fail).classList.add('is-fail');
    if (step.link) {
      find('link', step.link).classList.add('is-on');
      find('pkt', step.link).classList.add('is-go');
    }
    if (step.ask) type(qText, scn.question);
    type(log, step.log);
  }

  function next() {
    const scn = SCENARIOS[scnIdx];
    const step = scn.steps[stepIdx];
    enter(scn, step);
    if (++stepIdx >= scn.steps.length) {
      stepIdx = 0;
      scnIdx = (scnIdx + 1) % SCENARIOS.length;
    }
    timer = setTimeout(next, step.ms);
  }

  // Run only while live, revealed, on screen and the tab is visible.
  function update() {
    const run = fig.classList.contains('is-live') && revealed && inView && !document.hidden;
    if (run && !timer) {
      timer = setTimeout(next, 0);
    } else if (!run && timer) {
      clearTimeout(timer);
      stopTyping();
      timer = 0;
      // replay the interrupted step on resume
      if (stepIdx === 0) {
        scnIdx = (scnIdx + SCENARIOS.length - 1) % SCENARIOS.length;
        stepIdx = SCENARIOS[scnIdx].steps.length - 1;
      } else {
        stepIdx -= 1;
      }
    }
  }

  function goStatic() {
    clearTimeout(timer);
    stopTyping();
    timer = 0;
    scnIdx = 0;
    stepIdx = 0;
    fig.classList.remove('is-live', 'is-hold', 'is-running');
    clearState();
    staticOn.forEach((el) => el.classList.add('is-on'));
    qText.textContent = staticQuestion;
    log.textContent = staticLog;
  }

  function goLive() {
    if (fig.classList.contains('is-live')) return;
    fig.classList.add('is-live');
    if (!seen) fig.classList.add('is-hold');
    if (revealed) fig.classList.add('is-running');
    clearState();
    qText.textContent = '';
    log.textContent = '';
  }

  function sync() {
    if (reducedMotion.matches) goStatic();
    else goLive();
    update();
  }

  observeVisibility(fig, (visible) => {
    inView = visible;
    if (visible && !seen) {
      seen = true;
      fig.classList.remove('is-hold');
      // let the draw-in finish before the loop starts
      setTimeout(() => {
        revealed = true;
        if (fig.classList.contains('is-live')) fig.classList.add('is-running');
        update();
      }, fig.classList.contains('is-live') ? CONFIG.revealMs : 0);
    }
    update();
  }, { threshold: CONFIG.threshold });

  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', sync);
  sync();
}

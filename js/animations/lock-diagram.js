// Advisory-lock diagram: cron tick -> pods race for a Postgres advisory lock
// -> the winner works across two DBs. The SVG in index.html is the complete
// static state; this module only layers the loop on top (class toggles, CSS does the motion).
const STEPS = [
  ['tick', 1000],
  ['race', 1000],
  ['win', 900],
  ['work', 1200],
  ['release', 900],
];
const LOCK = 'pg_try_advisory_lock(4711)';

import { reducedMotion } from '../lib/motion.js';

export function initLockDiagram(fig = document.getElementById('systems-diagram')) {
  const log = fig && fig.querySelector('.diagram-log');
  if (!fig || !log || !('IntersectionObserver' in window)) return;

  const pods = { a: fig.querySelector('[data-pod="a"]'), b: fig.querySelector('[data-pod="b"]') };
  const lock = fig.querySelector('.node--lock');
  const dbs = fig.querySelectorAll('.node--db');
  const podLinks = { a: fig.querySelector('[data-link="a-lock"]'), b: fig.querySelector('[data-link="b-lock"]') };
  const dbLinks = fig.querySelectorAll('[data-link="db"]');
  const staticLog = log.textContent;

  let inView = false;
  let seen = false; // first time on screen
  let revealed = false; // draw-in finished
  let timer = 0;
  let typer = 0;
  let stepIdx = 0;
  let winner = 'b'; // flipped at the start of each cycle, so pod-a wins first

  function type(text) {
    clearInterval(typer);
    let i = 0;
    typer = setInterval(() => {
      log.textContent = text.slice(0, ++i);
      if (i >= text.length) clearInterval(typer);
    }, 16);
  }

  function setState({ held = false, work = false } = {}) {
    for (const k of ['a', 'b']) {
      pods[k].classList.toggle('is-winner', held && k === winner);
      pods[k].classList.toggle('is-loser', held && k !== winner);
      podLinks[k].classList.toggle('is-on', held && k === winner);
    }
    lock.classList.toggle('is-held', held);
    dbLinks.forEach((l) => l.classList.toggle('is-on', work));
    dbs.forEach((d) => d.classList.toggle('is-on', work));
  }

  function enter(name) {
    fig.dataset.step = name;
    if (name === 'tick') {
      winner = winner === 'a' ? 'b' : 'a';
      setState();
      type('cron › */5 tick → wake pod-a, pod-b');
      return;
    }
    const w = `pod-${winner}`;
    if (name === 'race') {
      type(`pod-a, pod-b › ${LOCK}`);
    } else if (name === 'win') {
      setState({ held: true });
      type(`${w} › ${LOCK} → true`);
    } else if (name === 'work') {
      setState({ held: true, work: true });
      type(`${w} › sync db-1, db-2`);
    } else {
      setState();
      type(`${w} › pg_advisory_unlock(4711)`);
    }
  }

  function next() {
    const [name, ms] = STEPS[stepIdx];
    enter(name);
    stepIdx = (stepIdx + 1) % STEPS.length;
    timer = setTimeout(next, ms);
  }

  // Run only while live, revealed, on screen and the tab is visible.
  function update() {
    const run = fig.classList.contains('is-live') && revealed && inView && !document.hidden;
    if (run && !timer) {
      timer = setTimeout(next, 0);
    } else if (!run && timer) {
      clearTimeout(timer);
      clearInterval(typer);
      timer = 0;
      stepIdx = (stepIdx + STEPS.length - 1) % STEPS.length; // replay interrupted step on resume
    }
  }

  function goStatic() {
    clearTimeout(timer);
    clearInterval(typer);
    timer = 0;
    stepIdx = 0;
    winner = 'b';
    fig.classList.remove('is-live', 'is-hold');
    delete fig.dataset.step;
    pods.a.classList.add('is-winner');
    pods.a.classList.remove('is-loser');
    pods.b.classList.add('is-loser');
    pods.b.classList.remove('is-winner');
    lock.classList.add('is-held');
    fig.querySelectorAll('.is-on').forEach((el) => el.classList.remove('is-on'));
    podLinks.a.classList.add('is-on');
    log.textContent = staticLog;
  }

  function goLive() {
    if (fig.classList.contains('is-live')) return;
    fig.classList.add('is-live');
    if (!seen) fig.classList.add('is-hold');
    setState();
    log.textContent = '';
  }

  function sync() {
    if (reducedMotion.matches) goStatic();
    else goLive();
    update();
  }

  const io = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      if (inView && !seen) {
        seen = true;
        fig.classList.remove('is-hold');
        // let the draw-in finish before the loop starts
        setTimeout(() => {
          revealed = true;
          update();
        }, fig.classList.contains('is-live') ? 1500 : 0);
      }
      update();
    },
    { threshold: 0.25 },
  );
  io.observe(fig);

  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', sync);
  sync();
}

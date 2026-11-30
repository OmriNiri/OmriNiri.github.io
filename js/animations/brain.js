// Hero signature: a particle sphere that morphs into a procedural 3D brain.
// Canvas 2D, no libraries. Colors come from design tokens (css/tokens.css).
import { reducedMotion, createLoop, onScrollFrame, clamp, lerp, range } from '../lib/motion.js';
import { tokenRgb } from '../lib/tokens.js';

const CONFIG = Object.freeze({
  maxDpr: 2,
  countMax: 3000,          // particles on a large canvas
  countMin: 900,           // particles on small canvases
  countPerPx: 0.009,       // particles per CSS px² of canvas (clamped to min/max)
  sizeMin: 1.0,            // particle size range in CSS px (before depth scaling)
  sizeMax: 2.3,
  interiorShare: 0.04,     // fraction of hemisphere points placed inside the volume
  cerebellumShare: 0.11,
  stemShare: 0.05,
  startDelay: 800,         // ms of pure sphere before morphing
  morphDuration: 2600,     // ms for the morph (incl. stagger)
  stagger: 0.45,           // 0..1 share of the duration spent staggering particles
  puff: 0.22,              // outward bulge mid-morph
  sphereSpin: 0.35,        // rad/s while still a sphere
  brainYaw: 0.38,          // resting yaw of the brain (rad); a 3/4 side view
  brainSway: 0.5,          // yaw sway amplitude (rad)
  swaySpeed: 0.35,         // rad/s of the sway phase
  breathe: 0.018,          // breathing scale amplitude
  breatheSpeed: 1.1,       // rad/s
  fov: 3.6,                // camera distance in model units (perspective strength)
  viewScale: 0.46,         // model unit -> share of min(canvas w, h)
  mix: { cream: 0.75, rose: 0.15 }, // color shares; the rest is blue (--on-navy / --accent-on-dark / --focus)
  depthAlpha: [0.34, 0.55, 0.8, 1], // alpha per depth level, back -> front
  depthSize: [0.6, 0.8, 1, 1.25],     // size multiplier per depth level
  sparkEvery: 260,         // ms between synapse twinkles
  sparkDecay: 1.6,         // twinkle fade rate (1/s)
  tiltMax: 12 * Math.PI / 180, // max pointer tilt
  tiltEase: 0.06,          // pointer lerp per frame
  scatter: 1.6,            // outward drift at full scroll-out
  parallax: 70,            // px the canvas rises while scrolling out
});

const MIN_HEIGHT_CHANGE = 120; // px; height-only resizes below this are ignored (mobile toolbars)
const LEVELS = CONFIG.depthAlpha.length;
const STATIC = 1e9; // time value meaning "finished brain, resting pose"
const SPARK = 3 * LEVELS; // extra bucket for twinkling particles

function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------- geometry ---------- */

// Even point on a unit sphere (Fibonacci lattice).
function fib(i, n, out) {
  const y = 1 - (2 * (i + 0.5)) / n;
  const r = Math.sqrt(1 - y * y);
  const a = i * 2.399963229728653;
  out[0] = Math.cos(a) * r; out[1] = y; out[2] = Math.sin(a) * r;
}

// Gyri/sulci: sharp valleys (1-|sin|) layered at two scales, as a radial offset.
function folds(x, y, z) {
  const a = 1 - Math.abs(Math.sin(7 * x + 4 * y * z + 2.5 * y));
  const b = 1 - Math.abs(Math.sin(9 * z + 5 * x - 3 * y));
  const c = Math.sin(15 * y + 6 * x) * Math.sin(13 * z - 4 * x);
  return 0.07 * (a * 0.6 + b * 0.5 - 0.55) + 0.016 * c;
}

let foldShade = 1; // 0.55 (sulcus) .. 1 (gyrus crest) for the last hemisphere point; darkens valleys

// kind 0 = hemisphere, 1 = cerebellum, 2 = brainstem. u is a unit-sphere direction;
// k scales hemisphere points inward (interior points); side is -1/+1 for the hemisphere.
function brainPoint(kind, u, k, side, out) {
  const x = u[0], y = u[1], z = Math.abs(u[2]);
  if (kind === 0) {
    const f = folds(x, y, z);
    foldShade = clamp(0.8 + f * 9, 0.45, 1.1);
    const d = 1 + f * (k > 0.9 ? 1 : 0.4);
    let py = y * 0.74 * d;
    if (y < 0) py *= 0.7 + 0.2 * Math.max(0, x);              // flatter underside
    py += 0.07 * Math.max(0, x) * Math.max(0, y);             // fuller frontal lobe
    const px = x * 1.08 * d * (x < 0 ? 1 + 0.12 * x : 1);     // tapered occipital pole
    out[0] = px * k;
    out[1] = (py - 0.04) * k;
    out[2] = side * (0.05 + z * 0.58 * d * k);
  } else if (kind === 1) { foldShade = 0.85; // cerebellum: small ridged ellipsoid, back-bottom
    const d = 1 + 0.05 * Math.sin(20 * y + 2 * x);
    out[0] = -0.68 + x * 0.34 * d;
    out[1] = -0.5 + y * 0.2 * d;
    out[2] = u[2] * 0.4 * d;
  } else { // brainstem: short tilted cylinder
    foldShade = 0.8;
    const t = (y + 1) / 2;
    const r = 0.15 * (1 - 0.25 * t);
    const ang = Math.atan2(u[2], x);
    out[0] = -0.2 - t * 0.14 + Math.cos(ang) * r;
    out[1] = -0.38 - t * 0.5;
    out[2] = Math.sin(ang) * r;
  }
  out[0] = -out[0]; // face left, toward the hero text
}

/* ---------- init ---------- */

export function initBrain() {
  const host = document.querySelector('[data-brain]');
  if (!host) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  host.appendChild(canvas);

  const hero = host.closest('.hero') || host;
  const MAX = CONFIG.countMax;
  const sphereT = new Float32Array(MAX * 3);
  const brainT = new Float32Array(MAX * 3);
  const rnd = new Float32Array(MAX);      // per-particle random 0..1
  const delay = new Float32Array(MAX);    // morph stagger 0..1
  const size = new Float32Array(MAX);
  const shade = new Float32Array(MAX);    // brain-surface shading (sulci darker/smaller)
  const spark = new Float32Array(MAX);    // twinkle intensity
  const colorOf = new Uint8Array(MAX);    // 0 cream, 1 rose, 2 blue
  const sx = new Float32Array(MAX);       // projected screen x / y / size / bucket
  const sy = new Float32Array(MAX);
  const ss = new Float32Array(MAX);
  const sb = new Uint8Array(MAX);

  // Colors are resolved lazily: if styles have not applied yet (Safari can run module
  // scripts before CSS is ready) a token resolves to null and nothing is drawn or shown.
  const COLOR_TOKENS = ['--on-navy', '--accent-on-dark', '--focus'];
  let fills = null;

  function resolveColors() {
    if (fills) return true;
    const rgb = COLOR_TOKENS.map(tokenRgb);
    if (rgb.some((c) => !c)) return false;
    fills = rgb.map((c) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`);
    canvas.classList.add('is-ready'); // CSS fades the canvas in
    if (reducedMotion.matches) drawStatic();
    return true;
  }

  let n = 0, w = 0, h = 0, dpr = 1, unit = 1;

  function build(count) {
    n = count;
    const rand = mulberry32(7);
    const u = [0, 0, 0], p = [0, 0, 0];
    const nCb = Math.round(n * CONFIG.cerebellumShare);
    const nSt = Math.round(n * CONFIG.stemShare);
    const nHemi = n - nCb - nSt;
    const nIn = Math.round(nHemi * CONFIG.interiorShare);
    // shuffled sphere slot per particle so the morph disperses instead of sliding as bands
    const perm = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    let minX = Infinity, maxX = -Infinity;
    for (let i = 0; i < n; i++) {
      fib(perm[i], n, u);
      sphereT[i * 3] = u[0] * 0.92; sphereT[i * 3 + 1] = u[1] * 0.92; sphereT[i * 3 + 2] = u[2] * 0.92;
      let kind, j, m, k = 1;
      if (i < nHemi) {
        kind = 0; j = i; m = nHemi;
        if (i >= nHemi - nIn) k = 0.35 + rand() * 0.5;
      } else if (i < nHemi + nCb) { kind = 1; j = i - nHemi; m = nCb; }
      else { kind = 2; j = i - nHemi - nCb; m = nSt; }
      const side = j % 2 ? 1 : -1;
      if (kind === 0) fib(Math.min(j >> 1, (m >> 1) - 1), m >> 1, u); else fib(j, m, u);
      brainPoint(kind, u, k, side, p);
      brainT[i * 3] = p[0]; brainT[i * 3 + 1] = p[1]; brainT[i * 3 + 2] = p[2];
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
      rnd[i] = rand();
      shade[i] = foldShade;
      size[i] = CONFIG.sizeMin + (CONFIG.sizeMax - CONFIG.sizeMin) * Math.pow(rand(), 1.6);
      const r = rand();
      colorOf[i] = r < CONFIG.mix.cream ? 0 : r < CONFIG.mix.cream + CONFIG.mix.rose ? 1 : 2;
    }
    for (let i = 0; i < n; i++) { // stagger: half random, half front-to-back wave
      delay[i] = 0.5 * rnd[i] + 0.5 * ((brainT[i * 3] - minX) / (maxX - minX));
    }
  }

  /* ---------- state ---------- */
  let clock = 0, sparkClock = 0;
  let tiltX = 0, tiltY = 0, aimX = 0, aimY = 0; // current / target pointer tilt (-1..1)
  let scrollOut = 0;
  const finePointer = window.matchMedia('(pointer: fine)');

  const onPointer = (e) => {
    if (!finePointer.matches) return;
    aimX = (e.clientX / window.innerWidth) * 2 - 1;
    aimY = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('PointerEvent' in window ? 'pointermove' : 'mousemove', onPointer, { passive: true });

  onScrollFrame(() => {
    if (reducedMotion.matches) { scrollOut = 0; canvas.style.transform = ''; return; }
    const r = hero.getBoundingClientRect();
    scrollOut = range(-r.top, 0, r.height * 0.85);
    canvas.style.transform = `translate3d(0, ${(-scrollOut * CONFIG.parallax).toFixed(1)}px, 0)`;
  });

  /* ---------- render ---------- */
  function render(time, yawTilt, pitchTilt, out) {
    if (!fills && !resolveColors()) return; // never draw before colors are valid
    const spin = time * 0.001;
    const still = time >= STATIC;
    const mt = clamp((time - CONFIG.startDelay) / CONFIG.morphDuration);
    const settle = easeInOutCubic(mt);
    // yaw: continuous spin as a sphere, easing into a gentle sway as a brain
    const sway = CONFIG.brainYaw + (still ? 0 : Math.sin(spin * CONFIG.swaySpeed + 1.2) * CONFIG.brainSway);
    const yaw = lerp(spin * CONFIG.sphereSpin, sway, settle) + yawTilt;
    const cy = Math.cos(yaw), sny = Math.sin(yaw);
    const cp = Math.cos(pitchTilt), sp = Math.sin(pitchTilt);
    const breathe = 1 + Math.sin(spin * CONFIG.breatheSpeed) * CONFIG.breathe * settle;
    const fade = 1 - out;
    const span = 1 - CONFIG.stagger;
    const cx = w / 2, cyy = h / 2;

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const e = easeInOutCubic(clamp((mt - delay[i] * CONFIG.stagger) / span));
      const puff = 1 + Math.sin(e * Math.PI) * CONFIG.puff * (0.5 + rnd[i]);
      const f = puff * breathe * (1 + out * CONFIG.scatter * (0.4 + rnd[i]));
      const x = lerp(sphereT[i3], brainT[i3], e) * f;
      const y = lerp(sphereT[i3 + 1], brainT[i3 + 1], e) * f;
      const z = lerp(sphereT[i3 + 2], brainT[i3 + 2], e) * f;
      // yaw (around Y), then pitch (around X)
      const x1 = x * cy + z * sny, z1 = -x * sny + z * cy;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const persp = CONFIG.fov / (CONFIG.fov - z2);
      sx[i] = cx + x1 * persp * unit;
      sy[i] = cyy - y2 * persp * unit;
      // depth level 0 (back) .. LEVELS-1 (front)
      const lvl = clamp(Math.floor(((z2 + 1.1) / 2.2) * LEVELS), 0, LEVELS - 1);
      ss[i] = size[i] * CONFIG.depthSize[lvl] * persp * lerp(1, shade[i], e);
      sb[i] = spark[i] > 0.3 ? SPARK : colorOf[i] * LEVELS + lvl;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (let b = 0; b <= SPARK; b++) {
      if (b === SPARK) { ctx.fillStyle = fills[1]; ctx.globalAlpha = fade; }
      else {
        ctx.fillStyle = fills[(b / LEVELS) | 0];
        ctx.globalAlpha = Math.min(1, CONFIG.depthAlpha[b % LEVELS] * fade * (b >= LEVELS ? 1.15 : 1));
      }
      for (let i = 0; i < n; i++) {
        if (sb[i] !== b) continue;
        const s = b === SPARK ? ss[i] * (1.4 + spark[i]) : ss[i];
        ctx.fillRect(sx[i] - s / 2, sy[i] - s / 2, s, s);
      }
    }
    ctx.globalAlpha = 1;
  }

  const drawStatic = () => render(STATIC, 0, 0, 0); // finished brain, resting pose

  function resize() {
    const r = host.getBoundingClientRect();
    const nw = Math.max(1, Math.round(r.width)), nh = Math.max(1, Math.round(r.height));
    // iOS address bar show/hide changes only the height by a few dozen px: don't rebuild for that
    if (n && nw === w && Math.abs(nh - h) < MIN_HEIGHT_CHANGE) return;
    w = nw; h = nh;
    dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr);
    canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
    unit = Math.min(w, h) * CONFIG.viewScale;
    const count = Math.round(clamp(w * h * CONFIG.countPerPx, CONFIG.countMin, CONFIG.countMax));
    if (count !== n) build(count);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // resizing the canvas resets the transform
    if (reducedMotion.matches) drawStatic();
  }

  const loop = createLoop(host, (_t, dt) => {
    clock += dt;
    tiltX = lerp(tiltX, aimX, CONFIG.tiltEase);
    tiltY = lerp(tiltY, aimY, CONFIG.tiltEase);
    // synapse twinkle: light a random particle now and then, fade all out
    const decay = CONFIG.sparkDecay * dt * 0.001;
    for (let i = 0; i < n; i++) if (spark[i] > 0) spark[i] = Math.max(0, spark[i] - decay);
    sparkClock += dt;
    if (clock > CONFIG.startDelay + CONFIG.morphDuration && sparkClock > CONFIG.sparkEvery) {
      sparkClock = 0;
      spark[Math.floor(Math.random() * n)] = 1;
    }
    render(clock, tiltX * CONFIG.tiltMax, tiltY * CONFIG.tiltMax, scrollOut);
  });

  new ResizeObserver(resize).observe(host);
  resize();
  // Re-resolve colors once styles are surely applied (load / fonts), if init was too early.
  if (!resolveColors()) {
    const retry = () => { resolveColors(); };
    if (document.readyState === 'complete') queueMicrotask(retry);
    else window.addEventListener('load', retry, { once: true });
    document.fonts?.ready?.then(retry);
  }
  if (reducedMotion.matches) drawStatic(); else loop.start();
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) { loop.stop(); canvas.style.transform = ''; drawStatic(); }
    else loop.start();
  });
}

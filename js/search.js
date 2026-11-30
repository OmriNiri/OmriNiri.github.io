// Command palette: Cmd/Ctrl+K or "/" opens a native <dialog> with fuzzy search.
// The email address is read from the page's own mailto link (single source of truth).
const EMAIL = document.querySelector('a[href^="mailto:"]')?.getAttribute('href').slice(7).split('?')[0] || '';
const I = {
  hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
  box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
  ext: '<path d="M7 17 17 7M8 7h9v9"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  down: '<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>',
};
const ITEMS = [
  ['Sections', 'About', 'Who I am', '#about', 'hash', 'intro me zhaw'],
  ['Sections', 'Selected work', 'Projects and case studies', '#work', 'hash', 'projects portfolio'],
  ['Sections', 'Skills', 'Tools I use every day', '#skills', 'hash', 'stack tech'],
  ['Sections', 'Background', 'Experience timeline', '#background', 'hash', 'cv experience career'],
  ['Sections', 'Contact', 'Get in touch', '#contact', 'hash', 'email reach hire'],
  ['Projects', 'Coordinated jobs across pods & databases', 'Nexxen · PostgreSQL advisory locks', '#project-nexxen', 'box', 'nexxen postgres advisory lock pods cron kafka privacy projects'],
  ['Projects', 'Cited RAG with Evals', 'pgvector · evals · citations', '#project-rag', 'box', 'rag llm ai pgvector ollama evals projects'],
  ['Links & actions', 'GitHub', 'github.com/OmriNiri', 'https://github.com/OmriNiri', 'ext', 'code repos'],
  ['Links & actions', 'LinkedIn', 'Profile', 'https://www.linkedin.com/in/omri-niri-620643231', 'ext', 'social'],
  ['Links & actions', 'Email', EMAIL, 'mailto:' + EMAIL, 'mail', 'contact mail'],
  ['Links & actions', 'Copy email address', EMAIL, 'copy', 'copy', 'clipboard contact'],
  ['Links & actions', 'Download CV (PDF)', 'Résumé', 'assets/cv/omri-niri-cv.pdf', 'down', 'resume cv'],
].map(([group, title, sub, href, icon, kw], i) => ({ group, title, sub, href, icon, hay: `${title} ${kw}`.toLowerCase(), id: 'cp-opt-' + i }));
const CHIPS = ['Projects', 'Nexxen', 'RAG', 'Skills', 'CV', 'Contact'];

const svg = (p) => `<svg class="cp__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${p}</svg>`;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Score: 0 = no match. Substring beats fuzzy; prefix of title beats both.
function score(hay, title, q) {
  const at = hay.indexOf(q);
  if (at >= 0) return 1000 - at + (title.toLowerCase().startsWith(q) ? 500 : 0);
  let pos = -1, run = 0, best = 0;
  for (const ch of q) {
    const next = hay.indexOf(ch, pos + 1);
    if (next < 0) return 0;
    run = next === pos + 1 ? run + 1 : 0;
    best += 1 + run;
    pos = next;
  }
  return best;
}

export function initSearch() {
  const isMac = /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '');
  document.querySelectorAll('[data-shortcut-label]').forEach((el) => { el.textContent = isMac ? '⌘K' : 'Ctrl K'; });
  const triggers = document.querySelectorAll('[data-search-trigger]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let dlg, input, list, empty, shown = [], active = 0, opener = null;

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'cp';
    dlg.setAttribute('aria-label', 'Search site');
    dlg.innerHTML = `<div class="cp__panel">
      <div class="cp__bar">${svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')}
        <input class="cp__input" type="text" role="combobox" aria-expanded="true" aria-controls="cp-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Search sections, projects, links…" aria-label="Search">
        <button class="kbd cp__esc" type="button" aria-label="Close search">Esc</button></div>
      <div class="cp__chips">${CHIPS.map((c) => `<button class="cp__chip" type="button">${c}</button>`).join('')}</div>
      <div class="cp__list" id="cp-list" role="listbox" aria-label="Results"></div>
      <p class="cp__empty" role="status" hidden></p>
      <div class="cp__foot"><span><kbd class="kbd">↑</kbd> <kbd class="kbd">↓</kbd> to move</span><span><kbd class="kbd">↵</kbd> to open</span><span class="cp__foot-end">Esc to close</span></div></div>`;
    document.body.append(dlg);
    input = dlg.querySelector('.cp__input');
    list = dlg.querySelector('.cp__list');
    empty = dlg.querySelector('.cp__empty');
    input.addEventListener('input', render);
    input.addEventListener('keydown', onKey);
    dlg.querySelector('.cp__esc').addEventListener('click', () => dlg.close());
    dlg.querySelector('.cp__chips').addEventListener('click', (e) => {
      const b = e.target.closest('.cp__chip');
      if (!b) return;
      input.value = b.textContent;
      render();
      input.focus();
    });
    list.addEventListener('mousemove', (e) => {
      const o = e.target.closest('[role=option]');
      if (o && +o.dataset.i !== active) setActive(+o.dataset.i);
    });
    list.addEventListener('click', (e) => {
      const o = e.target.closest('[role=option]');
      if (o) activate(shown[+o.dataset.i]);
    });
    // Backdrop click: the dialog element itself is the target only outside the panel.
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => {
      const el = opener && opener.isConnected ? opener : triggers[0];
      opener = null;
      el?.focus?.({ preventScroll: true });
    });
  }

  function render() {
    const q = input.value.trim().toLowerCase();
    const ranked = q
      ? ITEMS.map((it) => [it, score(it.hay, it.title, q)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map((x) => x[0])
      : ITEMS;
    // Group in order of best-ranked member; keyboard order follows visual order.
    const groups = [];
    ranked.forEach((it) => {
      const g = groups.find((x) => x.name === it.group);
      if (g) g.items.push(it); else groups.push({ name: it.group, items: [it] });
    });
    shown = groups.flatMap((g) => g.items);
    let n = 0;
    list.innerHTML = groups.map((g, gi) => `<div role="group" aria-labelledby="cp-g${gi}" class="cp__group"><div class="cp__head" id="cp-g${gi}">${g.name}</div>${g.items.map((it) => `<div class="cp__item" role="option" id="${it.id}" data-i="${n++}" aria-selected="false">${svg(I[it.icon])}<span class="cp__text"><span class="cp__title">${esc(it.title)}</span><span class="cp__sub">${esc(it.sub)}</span></span><span class="cp__hint" aria-hidden="true">↵</span></div>`).join('')}</div>`).join('');
    empty.hidden = shown.length > 0;
    empty.textContent = shown.length ? '' : `No results for “${input.value.trim()}”`;
    setActive(0);
  }

  function setActive(i) {
    if (!shown.length) { input.removeAttribute('aria-activedescendant'); return; }
    active = (i + shown.length) % shown.length;
    list.querySelectorAll('[role=option]').forEach((o) => o.setAttribute('aria-selected', String(+o.dataset.i === active)));
    const cur = shown[active];
    input.setAttribute('aria-activedescendant', cur.id);
    document.getElementById(cur.id)?.scrollIntoView({ block: 'nearest' });
  }

  function onKey(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setActive(active + (e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); setActive(e.key === 'Home' ? 0 : shown.length - 1); }
    else if (e.key === 'Enter' && shown[active]) { e.preventDefault(); activate(shown[active]); }
  }

  function activate(it) {
    if (it.href === 'copy') {
      const t = document.getElementById(it.id)?.querySelector('.cp__title');
      navigator.clipboard?.writeText(EMAIL).then(() => {
        if (!t) return;
        t.textContent = 'Copied';
        setTimeout(() => { t.textContent = it.title; }, 1500);
      }).catch(() => {});
      return;
    }
    if (it.href.startsWith('#')) {
      dlg.close();
      const target = document.querySelector(it.href);
      if (!target) return;
      target.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      history.replaceState(null, '', it.href);
      return;
    }
    dlg.close();
    const a = document.createElement('a');
    a.href = it.href;
    if (it.href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    else if (!it.href.startsWith('mailto:')) a.download = '';
    a.click();
  }

  function open(from) {
    if (!dlg) build();
    if (dlg.open) return;
    opener = from || document.activeElement;
    input.value = '';
    render();
    dlg.showModal();
    input.focus();
  }

  triggers.forEach((t) => t.addEventListener('click', () => open(t)));
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'k' && (isMac ? e.metaKey : e.ctrlKey) && !e.altKey) {
      e.preventDefault();
      if (dlg?.open) dlg.close(); else open();
    } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !dlg?.open) {
      const el = document.activeElement;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      e.preventDefault();
      open();
    }
  });
}

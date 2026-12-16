/* The search box, as on live aghaz.pk: Ctrl K (or "/", or any [data-find] button) opens it; it lists Pages, Features
   and Docs with the live names and lines; the arrows move, Enter opens. Built on first use. Its list
   (assets/finder-index.js, written by pages.py) loads then, as a script, so it works from the folder too. */
(() => {
  const me = document.currentScript;
  const base = me ? me.src.replace(/assets\/finder\.js(?:[?#].*)?$/, '') : '';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let box = null, input, rows, said, all = null, shown = [], at = 0, back = null, loading = null;

  const load = () => loading || (loading = new Promise(done => {
    if (window.AGHAZ_FIND) return done();
    const s = Object.assign(document.createElement('script'), { src: base + 'assets/finder-index.js', async: true });
    s.onload = s.onerror = () => done();
    document.head.append(s);
  }).then(() => {
    all = (window.AGHAZ_FIND || []).map(p => ({ ...p, find: (p.n + ' ' + p.l + ' ' + p.g + ' ' + (p.w || '')).toLowerCase() }));
  }));

  const link = p => p.x ? base + (p.p === '/' ? 'index' : p.p.slice(1)) + '.html' : 'https://aghaz.pk' + p.p;
  const here = p => p.x && new URL(link(p), location.href).pathname === location.pathname;

  const mark = () => {
    const items = rows.querySelectorAll('.fdr__item');
    items.forEach((a, n) => {
      a.setAttribute('aria-selected', String(n === at));
      if (n === at) a.scrollIntoView({ block: 'nearest' });
    });
    if (items[at]) input.setAttribute('aria-activedescendant', items[at].id);
    else input.removeAttribute('aria-activedescendant');
  };

  /* The live order: a name that starts with the words first, then a name holding them, then a line holding them;
     with nothing typed, the five pages the live box shows first. */
  const draw = () => {
    const q = input.value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
    const rank = p => p.n.toLowerCase().startsWith(q) ? 0 : words.every(w => p.n.toLowerCase().includes(w)) ? 1 : 2;
    shown = (all || []).filter(p => words.every(w => p.find.includes(w))).sort((a, b) => rank(a) - rank(b));
    const groups = [...new Set(shown.map(p => p.g))];
    shown.sort((a, b) => groups.indexOf(a.g) - groups.indexOf(b.g));
    if (!q) shown = (all || []).filter(p => p.f);
    at = 0;
    rows.textContent = '';
    said.textContent = '';
    rows.hidden = !shown.length;
    input.setAttribute('aria-expanded', String(shown.length > 0));
    if (!shown.length) {
      input.removeAttribute('aria-activedescendant');
      said.append(Object.assign(document.createElement('p'), { className: 'fdr__none', textContent: all ? 'Nothing found. Try another word.' : 'Loading' }));
      return;
    }
    let group = null;
    shown.forEach((p, n) => {
      if (!group || p.g !== group.dataset.name) {
        const head = Object.assign(document.createElement('div'), { className: 'fdr__group', id: 'fdr-group-' + n, textContent: p.g });
        head.setAttribute('role', 'presentation');
        group = document.createElement('div');
        group.dataset.name = p.g;
        group.setAttribute('role', 'group');
        group.setAttribute('aria-labelledby', head.id);
        group.append(head);
        rows.append(group);
      }
      const a = Object.assign(document.createElement('a'), { className: 'fdr__item', href: link(p), id: 'fdr-row-' + n, tabIndex: -1 });
      a.setAttribute('role', 'option');
      a.style.setProperty('--k', Math.min(n, 10));
      a.append(Object.assign(document.createElement('b'), { textContent: p.n }), Object.assign(document.createElement('span'), { textContent: p.l }));
      a.insertAdjacentHTML('beforeend', '<svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg>');
      a.addEventListener('pointermove', () => { if (at !== n) { at = n; mark(); } });
      a.addEventListener('click', ev => { if (here(p)) { ev.preventDefault(); shut(); } });
      group.append(a);
    });
    mark();
  };

  const build = () => {
    box = document.createElement('dialog');
    box.className = 'fdr';
    box.setAttribute('aria-label', 'Search');
    box.innerHTML = '<div class="fdr__card"><div class="fdr__top"><svg class="ico" aria-hidden="true"><use href="#i-search"/></svg>'
      + '<input type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="fdr-rows" inputmode="search" enterkeyhint="go" placeholder="Search pages and docs" aria-label="Search pages and docs" autocomplete="off" spellcheck="false">'
      + '<button class="fdr__esc" type="button" aria-label="Close"><kbd>Esc</kbd></button></div><div class="fdr__list"><div id="fdr-rows" role="listbox" aria-label="Results" hidden></div><div role="status"></div></div>'
      + '<div class="fdr__foot"><span><kbd>&uarr;</kbd><kbd>&darr;</kbd> Move</span><span><kbd>Enter</kbd> Open</span></div></div>';
    document.body.append(box);
    input = box.querySelector('input');
    rows = box.querySelector('#fdr-rows');
    said = box.querySelector('[role=status]');
    input.addEventListener('input', draw);
    input.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (shown.length) { at = (at + (ev.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; mark(); }
      } else if (ev.key === 'Enter') {
        const a = rows.querySelectorAll('.fdr__item')[at];
        if (a) { ev.preventDefault(); a.click(); }
      }
    });
    box.addEventListener('cancel', ev => { ev.preventDefault(); shut(); });
    box.addEventListener('click', ev => { if (ev.target === box) shut(); });
    box.querySelector('.fdr__esc').addEventListener('click', shut);
  };

  const open = from => {
    if (box && box.open) return;
    if (!box) build();
    back = from || document.activeElement; /* Safari does not focus a clicked button: remember it here */
    box.classList.remove('is-out');
    document.documentElement.classList.add('fdr-on');
    box.showModal();
    input.value = '';
    draw();
    input.focus();
    if (!all) load().then(() => { if (box.open) draw(); });
  };

  function shut() {
    if (!box || !box.open || box.classList.contains('is-out')) return;
    const done = () => {
      box.classList.remove('is-out');
      box.close();
      document.documentElement.classList.remove('fdr-on');
      if (back && document.contains(back)) back.focus({ preventScroll: true });
    };
    if (calm) return done();
    box.classList.add('is-out');
    setTimeout(done, 170);
  }

  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-find]');
    if (b) { ev.preventDefault(); open(b); }
  });
  /* Get the list ready the moment a pointer or the keyboard comes near a search button. */
  ['pointerover', 'focusin'].forEach(t => document.addEventListener(t, ev => {
    if (ev.target.closest && ev.target.closest('[data-find]')) load();
  }, { passive: true }));
  document.addEventListener('keydown', ev => {
    const typing = ev.target.closest && ev.target.closest('input, textarea, select, [contenteditable=""], [contenteditable=true]');
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && ev.key.toLowerCase() === 'k') { ev.preventDefault(); box && box.open ? shut() : open(); }
    else if (ev.key === '/' && !typing && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); open(); }
  });
})();

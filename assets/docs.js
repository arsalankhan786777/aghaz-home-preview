/* Docs and legal pages: "On this page" lights the part you are reading and fills its line; the phone bar names that
   part and opens the articles or the parts as a sheet; Copy link and Copy (code) say "Copied" as live; a wide table
   can be dragged with a mouse. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- copy: the page's address, or a code block (the live words: Copied, or Press Ctrl C) */
  const tell = (b, word) => {
    const w = $('span', b);
    if (!w.dataset.first) w.dataset.first = w.textContent;
    w.textContent = word;
    b.classList.toggle('is-done', word === 'Copied');
    clearTimeout(b.wait);
    b.wait = setTimeout(() => { w.textContent = w.dataset.first; b.classList.remove('is-done'); }, 1600);
  };
  const copy = async (b, text) => {
    try { await navigator.clipboard.writeText(text); tell(b, 'Copied'); } catch { tell(b, 'Press Ctrl C'); }
  };
  $$('[data-link]').forEach(b => b.addEventListener('click', () => copy(b, location.href.split('#')[0])));
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copy(b, $('pre', b.closest('.code')).textContent.trim())));

  /* ---------- the part in view, and how far you have read */
  const toc = $('[data-toc]'), art = $('.doc__main'), bars = $$('.dtoc__bar i, .doc__prog i'), now = $('[data-toc-now]');
  const links = toc ? new Map($$('.dtoc__l a', toc).map(a => [decodeURIComponent(a.hash.slice(1)), a])) : new Map();
  const heads = [...links.keys()].map(id => document.getElementById(id)).filter(Boolean);
  const first = now ? now.textContent : '';
  let cur, raf = 0;
  const light = id => {
    if (id === cur) return;
    cur = id;
    links.forEach((a, k) => (k === id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    const a = links.get(id);
    if (a) {
      toc.style.setProperty('--y', a.offsetTop + 'px');
      toc.style.setProperty('--h', a.offsetHeight + 'px');
      requestAnimationFrame(() => toc.classList.add('is-set'));
    } else if (toc) toc.classList.remove('is-set');
    if (now) now.textContent = a ? a.textContent : first;
  };
  const tick = () => {
    raf = 0;
    const line = innerHeight * .3, end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    let id = null;
    for (const h of heads) { if (h.getBoundingClientRect().top <= line) id = h.id; else break; }
    if (end && heads.length) id = heads[heads.length - 1].id;
    if (toc) light(id);
    if (art && bars.length) {
      const r = art.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .25 - r.top) / Math.max(1, r.height - innerHeight * .5)));
      bars.forEach(b => (b.style.transform = `scaleX(${p.toFixed(4)})`));
    }
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { cur = undefined; ask(); });
  tick();

  /* ---------- the phone sheet: all articles, or the parts of this one */
  let sheet = null, opener = null;
  const shut = go => {
    if (!sheet || !sheet.open || sheet.classList.contains('is-out')) return;
    const done = () => { sheet.classList.remove('is-out'); sheet.close(); if (!go && opener) opener.focus({ preventScroll: true }); };
    if (calm || go) return done();
    sheet.classList.add('is-out');
    setTimeout(done, 210);
  };
  const make = () => {
    sheet = document.createElement('dialog');
    sheet.className = 'dsheet';
    sheet.innerHTML = '<div class="dsheet__card"><div class="dsheet__top"><b></b><button class="dsheet__x" type="button" aria-label="Close"><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></button></div><div class="dsheet__body"></div></div>';
    document.body.append(sheet);
    sheet.addEventListener('cancel', ev => { ev.preventDefault(); shut(); });
    sheet.addEventListener('click', ev => {
      if (ev.target === sheet || ev.target.closest('.dsheet__x')) shut();
      else if (ev.target.closest('a')) shut(true);
    });
  };
  $$('[data-sheet]').forEach(b => b.addEventListener('click', () => {
    const src = document.getElementById(b.dataset.sheet);
    if (!src) return;
    if (!sheet) make();
    opener = b;
    $('b', sheet).textContent = src.getAttribute('aria-label');
    sheet.setAttribute('aria-label', src.getAttribute('aria-label'));
    const body = $('.dsheet__body', sheet), copyOf = src.cloneNode(true);
    copyOf.removeAttribute('id');
    copyOf.removeAttribute('data-toc');
    copyOf.removeAttribute('aria-label');
    body.textContent = '';
    body.append(copyOf);
    sheet.classList.remove('is-out');
    sheet.showModal();
    const lit = $('[aria-current]', body);
    if (lit) lit.scrollIntoView({ block: 'center' });
    $('.dsheet__x', sheet).focus({ preventScroll: true });
  }));

  /* ---------- a wide table: a mouse drags it sideways (fingers and trackpads scroll it as usual) */
  $$('[data-drag]').forEach(el => {
    const can = () => el.scrollWidth > el.clientWidth + 2;
    new ResizeObserver(() => el.classList.toggle('can-drag', can())).observe(el);
    let x0 = 0, s0 = 0, on = false, moved = false;
    el.addEventListener('pointerdown', ev => {
      if (ev.pointerType !== 'mouse' || ev.button !== 0 || !can()) return;
      on = true; moved = false; x0 = ev.clientX; s0 = el.scrollLeft;
    });
    el.addEventListener('pointermove', ev => {
      if (!on) return;
      const dx = ev.clientX - x0;
      if (!moved && Math.abs(dx) > 4) { moved = true; el.classList.add('is-drag'); el.setPointerCapture(ev.pointerId); }
      if (moved) el.scrollLeft = s0 - dx;
    });
    const end = () => { on = false; el.classList.remove('is-drag'); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('click', ev => { if (moved) { ev.preventDefault(); ev.stopPropagation(); moved = false; } }, true);
  });
})();

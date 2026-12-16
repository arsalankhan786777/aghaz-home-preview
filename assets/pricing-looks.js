/* Aghaz Home: the 5 pricing looks (preview pages pricing-1.html ... pricing-5.html).
   Shared: the period switch (every price rolls like an odometer, the sign-up links carry the period, the row of that
   period's saving lights up), the "i" tips and the WhatsApp ways. Each look's own parts: 1 folds its groups, keeps a
   slim bar with the names under the header and picks a package by chip on phones; 2 is the package picker; 3 the
   fit sliders; 5 the rows that open and the sheet with the whole table. Builds on window.AghazMotion (motion.js). */
(() => {
  const sec = document.querySelector('.pl[data-look]');
  if (!sec) return;
  const M = window.AghazMotion || {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const restart = (el, cls) => { el.classList.remove(cls); if (calm.matches) return; void el.offsetWidth; el.classList.add(cls); };
  // a sideways row (phones) brings one of its items fully into view; the page itself never moves
  const bring = (row, el) => {
    if (!row || row.scrollWidth <= row.clientWidth + 1) return;
    const r = el.getBoundingClientRect(), q = row.getBoundingClientRect(), pad = parseFloat(getComputedStyle(row).paddingLeft) || 0;
    if (r.left >= q.left + pad - 1 && r.right <= q.right + 1) return;
    row.scrollTo({ left: row.scrollLeft + r.left - q.left - pad, behavior: calm.matches ? 'auto' : 'smooth' });
  };

  /* ---------- the period: every switch on the page (the sheet of look 5 has its own) moves together ---------- */
  const digitsOf = v => v.replace(/\D/g, '');
  const odo = (v, zero) => { let q = 0; return v.split('').map(ch => (/\d/.test(ch)
    ? `<span class="od" style="--n:${zero ? 0 : ch};--q:${q++}"><span class="od__s">${'0123456789'.split('').map(d => `<span>${d}</span>`).join('')}</span></span>`
    : `<span class="od__c">${ch}</span>`)).join(''); };
  const segs = $$('[data-lperiod]', sec);
  const setPeriod = p => {
    if (sec.dataset.pd === p) return;
    sec.dataset.pd = p;
    segs.forEach(seg => $$('button[data-v]', seg).forEach((b, i) => {
      const on = b.dataset.v === p; b.setAttribute('aria-pressed', String(on)); if (on) seg.style.setProperty('--i', i);
    }));
    const fresh = [];
    $$('[data-odo]', sec).forEach(v => {
      const val = v.dataset[p] || '', ds = $$('.od', v), dg = digitsOf(val);
      if (ds.length === dg.length) ds.forEach((d, i) => d.style.setProperty('--n', dg[i]));
      else { v.innerHTML = odo(val, true); fresh.push([v, dg]); }
    });
    if (fresh.length) { void sec.offsetWidth; fresh.forEach(([v, dg]) => $$('.od', v).forEach((d, i) => d.style.setProperty('--n', dg[i]))); }
    $$('[data-p]', sec).forEach(s => { s.hidden = s.dataset.p !== p; });
    $$('[data-per]', sec).forEach(s => { s.hidden = p === 'm'; });
    $$('a[data-href]', sec).forEach(a => { a.href = a.dataset.href + '&period=' + p; });
  };
  segs.forEach(seg => seg.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) setPeriod(b.dataset.v); }));

  /* ---------- the "i" tips: a small navy card by the button (pointer, keyboard focus or a tap); one at a time ---------- */
  const tip = document.createElement('div');
  tip.className = 'ptip'; tip.setAttribute('aria-hidden', 'true');
  let tipFor = null, tipT = 0, lastPT = 'mouse';
  const place = () => {
    const r = tipFor.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, m = 10;
    const x = Math.min(innerWidth - w - m, Math.max(m, r.left + r.width / 2 - w / 2));
    const hdr = tipFor.closest('dialog') ? 0 : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h')) || 0);
    let y = r.top - h - 8;
    if (y < hdr + m) y = r.bottom + 8;
    tip.style.setProperty('--x', Math.round(x) + 'px'); tip.style.setProperty('--y', Math.round(y) + 'px');
  };
  const showTip = b => {
    clearTimeout(tipT);
    const host = b.closest('dialog') || document.body; // a modal sheet sits above the page: its tips live inside it
    if (tip.parentNode !== host) host.appendChild(tip);
    if (tipFor && tipFor !== b) tipFor.classList.remove('is-on');
    const was = tip.classList.contains('is-on');
    tipFor = b; b.classList.add('is-on');
    tip.textContent = ($('.sr', b) || b).textContent;
    if (was) place();
    else { tip.style.transition = 'none'; place(); void tip.offsetWidth; tip.style.transition = ''; }
    tip.classList.add('is-on');
  };
  const hideTip = now => {
    clearTimeout(tipT);
    const go = () => { if (tipFor) tipFor.classList.remove('is-on'); tipFor = null; tip.classList.remove('is-on'); };
    if (now) go(); else tipT = setTimeout(go, 140);
  };
  sec.addEventListener('pointerdown', e => { lastPT = e.pointerType; }, { passive: true });
  sec.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('[data-tip]'); if (b) showTip(b); });
  sec.addEventListener('pointerout', e => {
    if (e.pointerType !== 'mouse') return;
    const b = e.target.closest('[data-tip]'); if (b && b === tipFor && !b.contains(e.relatedTarget)) hideTip();
  });
  sec.addEventListener('focusin', e => { const b = e.target.closest('[data-tip]'); if (b && b.matches(':focus-visible')) showTip(b); });
  sec.addEventListener('focusout', e => { if (e.target === tipFor) hideTip(true); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-tip]');
    if (!b) { if (tipFor) hideTip(true); return; }
    if (lastPT === 'mouse' && e.detail) { showTip(b); return; } // a mouse already shows it on hover
    if (tipFor === b) hideTip(true); else showTip(b);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && tipFor) { const d = tipFor.closest('dialog'); hideTip(true); if (d) e.preventDefault(); } });
  // anything that moves the button moves on without its tip
  document.addEventListener('scroll', () => { if (tipFor) hideTip(true); }, { capture: true, passive: true });
  addEventListener('resize', () => { if (tipFor) hideTip(true); }, { passive: true });

  /* ---------- the WhatsApp ways open under their row ---------- */
  sec.addEventListener('click', e => {
    const w = e.target.closest('[data-ways]'); if (!w) return;
    const open = w.getAttribute('aria-expanded') !== 'true';
    $$(`[data-ways="${w.dataset.ways}"]`, sec).forEach(x => x.setAttribute('aria-expanded', String(open)));
    $$(`[data-of="${w.dataset.ways}"]`, sec).forEach(r => { r.hidden = !open; });
  });

  /* ---------- 1. sticky compare ---------- */
  const l1 = $('[data-l1]', sec);
  if (l1) {
    $$('.pl-gb', l1).forEach(b => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      b.closest('tbody').classList.toggle('is-shut', !open);
    }));
    const chipRow = $('.l1-chips', l1), chips = $$('button[data-show]', chipRow);
    chips.forEach(b => b.addEventListener('click', () => {
      l1.dataset.show = b.dataset.show;
      chips.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      bring(chipRow, b);
    }));
    // the slim bar shows once the cards have gone under the header, until the table ends
    const thead = $('thead', l1), tbl = $('table', l1);
    let a = Infinity, z = -Infinity, hh = 72, on = false;
    if (M.measures && M.subs) {
      M.measures.push(() => {
        const y = scrollY;
        a = thead.getBoundingClientRect().bottom + y; z = tbl.getBoundingClientRect().bottom + y;
        hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h')) || 72;
      });
      M.subs.push(y => {
        const now = innerWidth >= 900 && y + hh + 40 > a && y + hh + 200 < z;
        if (now !== on) { on = now; l1.classList.toggle('is-mini', on); }
      });
      if (M.remeasure) M.remeasure();
    }
  }

  /* ---------- 2. package explorer ---------- */
  const l2 = $('[data-l2]', sec);
  if (l2) {
    const pks = $$('.l2-pk', l2), heads = $$('.l2-ph', l2), lis = $$('.l2-g li', l2), vs = $$('.l2-v', l2);
    let cur = +l2.dataset.sel || 0;
    pks.forEach((b, i) => { b.tabIndex = i === cur ? 0 : -1; });
    lis.forEach(li => li.classList.toggle('is-off', (li.dataset.no || '')[cur] === '1'));
    const first = pks[cur].parentElement; // phones: the chosen package starts in view in its row
    if (first.scrollWidth > first.clientWidth + 1) first.scrollLeft = pks[cur].getBoundingClientRect().left - first.getBoundingClientRect().left - (parseFloat(getComputedStyle(first).paddingLeft) || 0);
    const sel = (i, focus) => {
      if (focus) pks[i].focus();
      bring(pks[i].parentElement, pks[i]);
      if (i === cur) return;
      const old = cur; cur = i; l2.dataset.sel = i;
      pks.forEach((b, k) => { const on = k === i; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
      heads.forEach(h => { h.hidden = +h.dataset.i !== i; });
      vs.forEach(v => { v.hidden = +v.dataset.c !== i; });
      const lit = [];
      lis.forEach(li => {
        li.classList.remove('is-up', 'is-down');
        li.classList.toggle('is-off', (li.dataset.no || '')[i] === '1');
        const vals = (li.dataset.vals || '').split('|');
        if (vals[old] !== vals[i]) lit.push([li, vals[i] === 'Not included' ? 'is-down' : 'is-up']);
      });
      // what changed from the last package lights up for a moment
      if (lit.length && !calm.matches) { void l2.offsetWidth; lit.forEach(([li, c]) => li.classList.add(c)); }
    };
    pks.forEach((b, i) => {
      b.addEventListener('click', () => sel(i));
      b.addEventListener('keydown', e => {
        const n = pks.length, k = e.key;
        const j = k === 'ArrowDown' || k === 'ArrowRight' ? (i + 1) % n : k === 'ArrowUp' || k === 'ArrowLeft' ? (i - 1 + n) % n
          : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
        if (j < 0) return;
        e.preventDefault(); sel(j, true);
      });
    });
  }

  /* ---------- 3. fit finder: each slider's step names the smallest package that has it; the biggest of the four fits ---------- */
  const l3 = $('[data-l3]', sec);
  if (l3) {
    const ins = $$('input[type="range"]', l3), cards = $$('.l3-c', l3), row = $('.l3-cards', l3);
    const fit = () => {
      let f = 0;
      ins.forEach(inp => { f = Math.max(f, +(inp.dataset.pk.split(',')[+inp.value]) || 0); });
      if (+l3.dataset.fit === f) return;
      l3.dataset.fit = f;
      cards.forEach(c => c.classList.toggle('is-fit', +c.dataset.c === f));
      bring(row, cards[f]);
    };
    ins.forEach(inp => {
      const steps = JSON.parse(inp.dataset.steps), out = $('[data-out]', inp.closest('.l3-s')), rail = inp.parentElement;
      const sync = tick => {
        const v = Math.min(steps.length - 1, Math.max(0, +inp.value || 0)), t = steps[v];
        if (out.textContent !== t) { out.textContent = t; if (tick) restart(out, 'is-tick'); }
        inp.setAttribute('aria-valuetext', t);
        rail.style.setProperty('--v', (v / (steps.length - 1)).toFixed(4));
      };
      inp.addEventListener('input', () => { sync(true); fit(); });
      sync(false); // the browser may have kept a value from before (Back)
    });
    fit();
    const c0 = cards[+l3.dataset.fit]; // phones: the fitting card starts in view in its row
    if (c0 && row.scrollWidth > row.clientWidth + 1) row.scrollLeft = c0.getBoundingClientRect().left - row.getBoundingClientRect().left - (parseFloat(getComputedStyle(row).paddingLeft) || 0);
  }

  /* ---------- 5. receipt rows: one open at a time; the sheet holds the whole table ---------- */
  const l5 = $('[data-l5]', sec);
  if (l5) {
    const pks = $$('.l5-pk', l5);
    const set = (li, open) => {
      li.classList.toggle('is-open', open);
      $('.l5-more', li).setAttribute('aria-expanded', String(open));
      $('.l5-f', li).toggleAttribute('inert', !open);
    };
    const toggle = li => {
      const open = !li.classList.contains('is-open');
      pks.forEach(x => { if (x !== li && x.classList.contains('is-open')) set(x, false); });
      set(li, open);
    };
    pks.forEach(li => {
      $('.l5-more', li).addEventListener('click', () => toggle(li));
      // the whole row opens it too (not its links, buttons or a text selection)
      $('.l5-row', li).addEventListener('click', e => {
        if (e.target.closest('a, button, input')) return;
        const s = getSelection && getSelection(); if (s && String(s).length) return;
        toggle(li);
      });
    });
    const dlg = $('.l5-sheet', l5), opener = $('[data-sheet]', l5);
    if (dlg && opener) {
      if (typeof dlg.showModal !== 'function') opener.closest('.l5-all').hidden = true; // very old browsers: the rows stay
      else {
        opener.addEventListener('click', () => dlg.showModal());
        $('[data-close]', dlg).addEventListener('click', () => dlg.close());
        dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // a tap on the dim page closes it
      }
    }
  }

  /* ---------- the preview opens at #pricing: once the page has settled, the section's title sits under the header
     (unless the visitor has already moved, or Back put an old spot back) ---------- */
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (location.hash === '#pricing' && !(nav && nav.type === 'back_forward')) {
    let moved = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, () => { moved = true; }, { once: true, passive: true }));
    const go = () => {
      if (moved) return;
      const head = $('.pl-head', sec) || sec;
      const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h')) || 72;
      const y = Math.max(0, Math.round(head.getBoundingClientRect().top + scrollY - hh - 18));
      if (Math.abs(scrollY - y) > 2) scrollTo({ top: y, behavior: 'instant' });
    };
    go();
    addEventListener('load', () => { go(); setTimeout(go, 350); }, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
  }
})();

/* Aghaz Home: the 5 pricing looks (preview pages pricing-1.html ... pricing-5.html).
   Shared: the period switch (every price rolls like an odometer, the sign-up links carry the period, the row of that
   period's saving lights up), the "i" tips and the WhatsApp ways. Each look's own parts: 1 folds its groups, keeps a
   slim bar with the names under the header and picks a package by chip on phones; 2 is the package picker; 3 the
   fit sliders; 4 the bar under the header, and on phones the tabs, swipe cards and buy bar; 5 the rows that open and
   the sheet with the whole table. Builds on window.AghazMotion (motion.js). */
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
  // parts a look moves out of the section (look 4's buy bar lives on <body>) still follow the period
  const all = q => [sec, ...$$('[data-pl-part]')].flatMap(r => $$(q, r));
  const setPeriod = p => {
    if (sec.dataset.pd === p) return;
    sec.dataset.pd = p;
    segs.forEach(seg => $$('button[data-v]', seg).forEach((b, i) => {
      const on = b.dataset.v === p; b.setAttribute('aria-pressed', String(on)); if (on) seg.style.setProperty('--i', i);
    }));
    const fresh = [];
    all('[data-odo]').forEach(v => {
      const val = v.dataset[p] || '', ds = $$('.od', v), dg = digitsOf(val);
      if (ds.length === dg.length) ds.forEach((d, i) => d.style.setProperty('--n', dg[i]));
      else { v.innerHTML = odo(val, true); fresh.push([v, dg]); }
    });
    if (fresh.length) { void sec.offsetWidth; fresh.forEach(([v, dg]) => $$('.od', v).forEach((d, i) => d.style.setProperty('--n', dg[i]))); }
    all('[data-p]').forEach(s => { s.hidden = s.dataset.p !== p; });
    all('[data-per]').forEach(s => { s.hidden = p === 'm'; });
    all('a[data-href]').forEach(a => { a.href = a.dataset.href + '&period=' + p; });
  };
  segs.forEach(seg => seg.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) setPeriod(b.dataset.v); }));

  /* ---------- the "i" tips: a small navy card by the button (pointer, keyboard focus or a tap); one at a time ---------- */
  const tip = document.createElement('div');
  tip.className = 'ptip'; tip.setAttribute('aria-hidden', 'true');
  let tipFor = null, tipT = 0, lastPT = 'mouse', pressTip = false, at = null;
  const place = () => {
    const r = tipFor.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, m = 10;
    at = [r.left, r.top];
    const x = Math.min(innerWidth - w - m, Math.max(m, r.left + r.width / 2 - w / 2));
    const hdr = tipFor.closest('dialog') ? 0 : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h')) || 0);
    let y = r.top - h - 8, below = false;
    if (y < hdr + m) { y = r.bottom + 8; below = true; }
    tip.classList.toggle('is-below', below); // its bridge to the button (CSS) sits on the button's side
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
    // onto its own tip (to read it) it stays; anywhere else it goes
    const b = e.target.closest('[data-tip]'); if (b && b === tipFor && !b.contains(e.relatedTarget) && !tip.contains(e.relatedTarget)) hideTip();
  });
  tip.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') clearTimeout(tipT); });
  tip.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && tipFor && !tipFor.contains(e.relatedTarget)) hideTip(); });
  document.addEventListener('pointerdown', e => { pressTip = tip.contains(e.target); }, { capture: true, passive: true });
  sec.addEventListener('focusin', e => { const b = e.target.closest('[data-tip]'); if (b && b.matches(':focus-visible')) showTip(b); });
  sec.addEventListener('focusout', e => { if (e.target === tipFor && !pressTip) hideTip(true); }); // a press inside the tip blurs its button
  document.addEventListener('click', e => {
    if (tip.contains(e.target)) return; // a click on the tip itself (to select its words) keeps it
    const b = e.target.closest && e.target.closest('[data-tip]');
    if (!b) { if (tipFor) hideTip(true); return; }
    if (lastPT === 'mouse' && e.detail) { showTip(b); return; } // a mouse already shows it on hover
    if (tipFor === b) hideTip(true); else showTip(b);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && tipFor) { const d = tipFor.closest('dialog'); hideTip(true); if (d) e.preventDefault(); } });
  // anything that moves the button moves on without its tip (a browser's sub-pixel nudge is not a move)
  document.addEventListener('scroll', () => {
    if (!tipFor) return;
    const r = tipFor.getBoundingClientRect();
    if (!at || Math.abs(r.left - at[0]) > 2 || Math.abs(r.top - at[1]) > 2) hideTip(true);
  }, { capture: true, passive: true });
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

  /* ---------- 4. light stage: wide screens keep a bar with the names, prices and buttons under the header while the
     table is read; phones and tablets pick a package by tab or by swiping its card, see its column (what changed
     lights up) and keep its price and button at the bottom of the screen ---------- */
  const l4 = $('[data-l4]', sec);
  if (l4) {
    const big = matchMedia('(min-width: 1280px)');
    const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h')) || 72;
    const grid = $('.l4-grid', l4), head = $('.l4-h', l4), row = $('.l4-cards', l4), cards = $$('.l4-card', row);
    const bar = $('.l4-tabs', l4), seg = $('.seg', bar), tabs = $$('button[data-show]', bar), buy = $('.l4-buy', l4);
    if (buy) { buy.setAttribute('data-pl-part', ''); document.body.appendChild(buy); } // fixed to the screen, so no moving parent may carry it
    const rows = $$('.l4-r:not(.l4-r--h):not(.l4-r--g)', grid).map(r => [r, $$('.l4-v', r)]);
    let cur = +l4.dataset.show || 0, lock = false, lockT = 0, sq = 0;
    const flash = (a, b) => { // one column shows: the rows whose answer changed light up for a moment
      if (calm.matches || big.matches) return;
      const lit = [];
      rows.forEach(([r, vs]) => {
        r.classList.remove('is-up', 'is-down');
        if (vs[a] && vs[b] && vs[a].textContent !== vs[b].textContent) lit.push([r, $('.no', vs[b]) ? 'is-down' : 'is-up']);
      });
      if (lit.length) { void grid.offsetWidth; lit.forEach(([r, c]) => r.classList.add(c)); }
    };
    const centre = i => cards[i].offsetLeft - (row.clientWidth - cards[i].offsetWidth) / 2;
    const show = (i, from) => {
      if (i !== cur) {
        const old = cur; cur = i;
        l4.dataset.show = i; if (buy) buy.dataset.show = i;
        tabs.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.show === i)));
        seg.style.setProperty('--i', i);
        flash(old, i);
      }
      if (from === 'swipe' || row.scrollWidth <= row.clientWidth + 1) return;
      lock = true; clearTimeout(lockT); lockT = setTimeout(() => { lock = false; }, 900);
      row.scrollTo({ left: centre(i), behavior: calm.matches || from === 'init' ? 'instant' : 'smooth' });
    };
    tabs.forEach(b => b.addEventListener('click', () => show(+b.dataset.show)));
    // keyboard: a card whose button takes focus comes to the middle and becomes the package shown
    row.addEventListener('focusin', e => { const c = e.target.closest('.l4-card'); if (c && !big.matches) show(cards.indexOf(c)); });
    // a swipe through the cards moves the tabs with it
    row.addEventListener('scroll', () => {
      if (lock || sq) return;
      sq = requestAnimationFrame(() => {
        sq = 0;
        const mid = row.scrollLeft + row.clientWidth / 2;
        let best = cur, d = Infinity;
        cards.forEach((c, k) => { const m = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (m < d) { d = m; best = k; } });
        if (best !== cur) show(best, 'swipe');
      });
    }, { passive: true });
    row.addEventListener('scrollend', () => { lock = false; clearTimeout(lockT); });
    show(cur, 'init'); // Growth starts in the middle
    big.addEventListener('change', () => { if (!big.matches) requestAnimationFrame(() => show(cur, 'init')); });
    // the tabs get a soft edge once they stick under the header
    if ('IntersectionObserver' in window) {
      const s = document.createElement('i'); s.className = 'l4-tabs__s'; s.setAttribute('aria-hidden', 'true'); bar.before(s);
      new IntersectionObserver(([en]) => bar.classList.toggle('is-stuck', !en.isIntersecting && en.boundingClientRect.top < innerHeight / 2),
        { rootMargin: `-${Math.round(hdrH()) + 1}px 0px 0px 0px` }).observe(s);
    }
    // wide: the bar shows once the cards' buttons go under the header, until the table ends. Phones and tablets: the
    // buy bar shows once the cards have gone, until the table ends
    let a = Infinity, z = -Infinity, cb = Infinity, hh = 72, mOn = false, bOn = false;
    if (M.measures && M.subs) {
      M.measures.push(() => {
        const y = scrollY; hh = hdrH();
        a = head.getBoundingClientRect().bottom + y;
        z = grid.getBoundingClientRect().bottom + y;
        cb = row.getBoundingClientRect().bottom + y;
      });
      M.subs.push(y => {
        const m = big.matches && y + hh + 30 > a && y + hh + 140 < z;
        if (m !== mOn) { mOn = m; l4.classList.toggle('is-mini', m); }
        const b = !big.matches && y + hh + 60 > cb && y + innerHeight < z + 120;
        if (b !== bOn) { bOn = b; if (buy) buy.classList.toggle('is-on', b); document.documentElement.classList.toggle('l4-buy-on', b); }
      });
      if (M.remeasure) M.remeasure();
    }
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

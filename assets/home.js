/* Aghaz Home: the page's own parts. Header and phone menu, the feature tour (pinned on desktop), demos that play while on
   screen, the Pakistan card stack, Try it, the period switch, the terminal, the footer lists and the phone bar.
   Builds on motion.js (window.AghazMotion). Without JS the page shows everything in its finished state. */
(() => {
  'use strict';
  const M = window.AghazMotion;
  if (!M) return;
  const { $, $$, calm, fine, small, clamp, IO, subs, measures, remeasure, frame } = M;
  const root = document.documentElement;
  const onMQ = (q, f) => (q.addEventListener ? q.addEventListener('change', f) : q.addListener(f));
  const shown = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);

  /* ---------- header: clear over the hero, a white glass pill once the page moves; on phones it steps aside on the
     way down and comes back on the way up ---------- */
  const hdr = $('[data-hdr]'), menu = $('#menu'), mbtn = hdr && $('.hdr__menu', hdr);
  let menuOpen = false, prevY = scrollY, barSync = () => {};
  if (hdr) subs.push(y => {
    const d = y - prevY; prevY = y;
    hdr.classList.toggle('is-stuck', y > 16 && !menuOpen);
    if (!small.matches || menuOpen || hdr.contains(document.activeElement) || y < 140) hdr.classList.remove('is-hidden');
    else if (d > 6) hdr.classList.add('is-hidden');
    else if (d < -6) hdr.classList.remove('is-hidden');
  });

  /* ---------- phone menu: full screen, Escape or a link closes it, focus stays inside while open ---------- */
  if (hdr && menu && mbtn) {
    const use = $('use', mbtn);
    const setMenu = (open, back) => {
      if (open === menuOpen) return;
      menuOpen = open;
      menu.hidden = !open;
      menu.classList.toggle('is-open', open);
      mbtn.setAttribute('aria-expanded', String(open));
      mbtn.setAttribute('aria-label', open ? 'Close' : 'Menu');
      use.setAttribute('href', open ? '#i-x' : '#i-menu');
      root.classList.toggle('is-locked', open);
      frame(true); barSync();
      if (!open && back) mbtn.focus();
    };
    mbtn.addEventListener('click', () => setMenu(!menuOpen));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', e => {
      if (!menuOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); setMenu(false, true); return; }
      if (e.key !== 'Tab') return;
      const f = [...$$('a, button', hdr), ...$$('a, button', menu)].filter(shown);
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
    });
    onMQ(matchMedia('(min-width: 1024px)'), q => { if (q.matches) setMenu(false); });
  }

  /* ---------- feature tour: on a big screen it pins and the 9 panels slide sideways as the page moves down ---------- */
  const tour = $('.tour'), track = tour && $('[data-track]', tour);
  const pinQ = matchMedia('(min-width: 1024px) and (min-height: 660px)');
  let pinned = false, travel = 0;
  if (tour && track) {
    measures.unshift(() => {
      pinned = !calm && pinQ.matches;
      tour.classList.toggle('is-pin', pinned);
      if (pinned) {
        travel = Math.max(0, Math.round(track.offsetWidth - root.clientWidth));
        tour.style.setProperty('--travel', travel + 'px');
      } else { travel = 0; tour.style.removeProperty('--travel'); }
    });
    onMQ(pinQ, remeasure);
    // keyboard: a focused panel is brought to the middle of the screen
    tour.addEventListener('focusin', e => {
      const a = pinned && travel && e.target.closest('.fp'); if (!a) return;
      const top = tour.getBoundingClientRect().top + scrollY, run = tour.offsetHeight - innerHeight;
      const p = clamp((a.offsetLeft + a.offsetWidth / 2 - root.clientWidth / 2) / travel);
      scrollTo({ top: Math.round(top + p * run), behavior: 'smooth' });
    });
  }

  /* ---------- keyboard in a swipe row (the tour and the price cards on smaller screens): a card that takes focus while
     only partly on screen comes fully in (browsers leave a half-shown card where it is) ---------- */
  $$('.tour__row, .plans').forEach(row => row.addEventListener('focusin', e => {
    if (getComputedStyle(row).overflowX === 'visible') return; // the pinned tour moves with the page instead
    const card = e.target.closest('.fp, .plan'); if (!card || !row.contains(card)) return;
    const r = card.getBoundingClientRect(), q = row.getBoundingClientRect();
    if (r.left < q.left - 1 || r.right > q.right + 1) card.scrollIntoView({ block: 'nearest', inline: 'start' });
  }));

  /* ---------- the little demos play while their panel or card is on screen, and rest while away. One starts once the
     page rests (a short pause): a demo costs frames, and while the page moves the scroll comes first ---------- */
  const plays = $$('[data-play]');
  if (calm || !IO) plays.forEach(el => el.classList.add('is-on'));
  else {
    const wait = new Set();
    let restT = 0;
    const go = () => { restT = 0; wait.forEach(el => el.classList.add('is-on')); wait.clear(); };
    const later = () => { clearTimeout(restT); restT = setTimeout(go, 160); };
    addEventListener('scroll', () => { if (wait.size) later(); }, { passive: true });
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.intersectionRatio >= .5) { if (!en.target.classList.contains('is-on')) { wait.add(en.target); later(); } }
      else if (!en.isIntersecting) { wait.delete(en.target); en.target.classList.remove('is-on'); }
    }), { threshold: [0, .5] });
    plays.forEach(el => io.observe(el));
  }

  /* ---------- Pakistan stack: each card sinks back a little as the next one covers it ---------- */
  const cards = $$('[data-stk]');
  if (cards.length > 1 && !calm) {
    const stk = cards[0].parentElement;
    // Chrome and Safari 26+ run the sink as a CSS scroll animation on the compositor (aghaz.css, .stk.is-sda): this
    // only measures its ranges. Other browsers (Firefox) keep the per-frame script below.
    const css = !!(M.sda && CSS.supports('animation-range', 'exit-crossing -1px exit-crossing 0px'));
    let tops = [], hs = [], live = !IO, stale = true;
    const cs = cards.map(() => -1);
    // measured only near the screen: the section skips its layout until then (content-visibility in aghaz.css)
    const measure = () => {
      tops = cards.map(c => parseFloat(getComputedStyle(c).top) || 0); hs = cards.map(c => c.offsetHeight); stale = false;
      if (!css) return;
      // the stack's top on screen when card i+1's top reaches card i's foot (start) and its own sticky spot (end);
      // card offsets come from the heights and the gap, so a stuck card does not change them
      const gap = parseFloat(getComputedStyle(stk).rowGap) || 0;
      let off = 0;
      for (let i = 0; i < cards.length - 1; i++) {
        off += hs[i] + gap;
        cards[i].style.setProperty('--rs', (off - tops[i] - hs[i]) + 'px');
        cards[i].style.setProperty('--re', (off - tops[i + 1]) + 'px');
      }
      stk.classList.add('is-sda');
    };
    measures.push(() => { if (live) measure(); else stale = true; });
    if (IO) new IntersectionObserver(([en]) => { live = en.isIntersecting; if (live) { if (stale) measure(); if (!css) frame(true); } }, { rootMargin: '15% 0px' }).observe(stk);
    if (!css) subs.push(() => {
      if (!live || !hs.length) return;
      const rs = cards.map(c => c.getBoundingClientRect().top);
      for (let i = 0; i < cards.length - 1; i++) {
        const a = tops[i] + hs[i], b = tops[i + 1];
        const c = clamp((a - rs[i + 1]) / Math.max(1, a - b));
        if (Math.abs(c - cs[i]) > .002) { cs[i] = c; cards[i].style.setProperty('--c', c.toFixed(3)); }
      }
    });
  }

  /* ---------- Try it: colour, corners and font change the demo store; one short demo pass, stopped by any touch ---------- */
  const store = $('[data-store]'), tryit = $('[data-tryit]');
  if (store && tryit) {
    const groups = {};
    $$('[data-try]', tryit).forEach(g => { groups[g.dataset.try] = g; });
    let swapT = 0, demoT = 0, demoDone = calm || !IO;
    const set = (key, v) => {
      const g = groups[key]; if (!g) return;
      $$('button', g).forEach((b, i) => { const on = b.dataset.v === v; b.setAttribute('aria-pressed', String(on)); if (on) g.style.setProperty('--i', i); });
      if (store.dataset[key] === v) return;
      store.dataset[key] = v;
      if (key === 'type' && !calm) {
        store.classList.remove('is-swap'); void store.offsetWidth; store.classList.add('is-swap');
        clearTimeout(swapT); swapT = setTimeout(() => store.classList.remove('is-swap'), 600);
      }
    };
    const stop = () => { demoDone = true; clearTimeout(demoT); };
    tryit.addEventListener('click', e => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      stop(); set(b.closest('[data-try]').dataset.try, b.dataset.v);
    });
    ['pointerdown', 'keydown', 'focusin'].forEach(t => tryit.addEventListener(t, stop));
    if (!demoDone) {
      const steps = [['tone', 'brown'], ['corner', 'square'], ['type', 'classic'], ['tone', 'green'], ['corner', 'round'], ['type', 'modern'], ['tone', 'navy']];
      // a step waits while the page scrolls: its colour and corner changes repaint, and the scroll comes first
      let moved = 0;
      addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
      const run = k => {
        if (demoDone) return;
        if (k >= steps.length) { demoDone = true; return; }
        if (performance.now() - moved < 300) { demoT = setTimeout(() => run(k), 300); return; }
        set(...steps[k]); demoT = setTimeout(() => run(k + 1), 1100);
      };
      const io = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        io.disconnect(); demoT = setTimeout(() => run(0), 1500);
      }, { threshold: .6 });
      io.observe(store);
    }
  }

  /* ---------- pricing: the period switch rolls every price like an odometer and moves the sign-up links ---------- */
  const per = $('[data-period]');
  if (per) {
    const odo = v => v.split('').map(ch => (/\d/.test(ch)
      ? `<span class="od" style="--n:${ch}"><span class="od__s">${'0123456789'.split('').map(d => `<span>${d}</span>`).join('')}</span></span>`
      : `<span class="od__c">${ch}</span>`)).join('');
    const bs = $$('button[data-v]', per);
    per.addEventListener('click', e => {
      const b = e.target.closest('button[data-v]'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
      const p = b.dataset.v;
      bs.forEach((x, i) => { const on = x === b; x.setAttribute('aria-pressed', String(on)); if (on) per.style.setProperty('--i', i); });
      $$('[data-plans] .plan').forEach(card => {
        const v = $('[data-odo]', card); if (!v) return;
        const val = v.dataset[p] || '', digits = val.replace(/\D/g, ''), ds = $$('.od', v);
        if (ds.length === digits.length) ds.forEach((d, i) => d.style.setProperty('--n', digits[i]));
        else v.innerHTML = odo(val);
        $$('[data-p]', card).forEach(s => { s.hidden = s.dataset.p !== p; });
        const pm = $('[data-per]', card); if (pm) pm.hidden = p === 'm';
        const cta = $('a[data-href]', card); if (cta) cta.href = cta.dataset.href + '&period=' + p;
      });
    });
  }

  /* ---------- developers: tabs (arrow keys, Home, End) and Copy ---------- */
  const term = $('[data-term]');
  if (term) {
    const tabs = $$('[role="tab"]', term), panes = $$('[role="tabpanel"]', term);
    const btn = $('[data-copybtn]', term), label = $('[data-copy-t]', term);
    let ct = 0;
    const pick = (t, focus) => {
      tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
      panes.forEach(p => { p.hidden = p.id !== t.getAttribute('aria-controls'); });
      if (focus) t.focus();
      clearTimeout(ct); if (label) label.textContent = 'Copy';
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', e => {
        const n = tabs.length, k = e.key;
        const j = k === 'ArrowRight' ? (i + 1) % n : k === 'ArrowLeft' ? (i - 1 + n) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
        if (j < 0) return;
        e.preventDefault(); pick(tabs[j], true);
      });
    });
    if (btn && label) btn.addEventListener('click', async () => {
      const pane = panes.find(p => !p.hidden); if (!pane) return;
      let ok = false;
      try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(pane.dataset.copy); ok = true; } } catch (e) { /* not allowed */ }
      if (!ok) { // select the command so Ctrl+C copies it
        const r = document.createRange(); r.selectNodeContents(pane);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r); return;
      }
      label.textContent = 'Copied';
      clearTimeout(ct); ct = setTimeout(() => { label.textContent = 'Copy'; }, 1600);
    });
  }

  /* ---------- footer: lists open on desktop; accordions with light lines on phones ---------- */
  const fq = matchMedia('(max-width: 767.98px)'), fcols = $$('.fcol');
  if (fcols.length) {
    let phone = null;
    const fset = () => {
      if (fq.matches === phone) return;
      phone = fq.matches;
      fcols.forEach(d => {
        d.open = !phone;
        const s = $('summary', d);
        if (phone) s.removeAttribute('tabindex'); else s.tabIndex = -1;
      });
    };
    fset(); onMQ(fq, fset);
    fcols.forEach(d => $('summary', d).addEventListener('click', e => { if (!phone) e.preventDefault(); }));
  }

  /* ---------- phones: a slim Create store bar once the hero's button has gone; away near the close and footer ---------- */
  const bar = $('[data-ctabar]'), heroCta = $('.hero__cta');
  if (bar && heroCta && IO) {
    let past = false;
    const near = new Set();
    barSync = () => bar.classList.toggle('is-on', past && !near.size && !menuOpen);
    new IntersectionObserver(([en]) => { past = !en.isIntersecting && en.boundingClientRect.top < 0; barSync(); }).observe(heroCta);
    const io = new IntersectionObserver(es => { es.forEach(en => (en.isIntersecting ? near.add(en.target) : near.delete(en.target))); barSync(); });
    [$('.close'), $('[data-foot]')].forEach(el => el && io.observe(el));
  }

  /* ---------- desktop: the dashboard frame leans a little towards the pointer ---------- */
  const tilt = $('[data-tilt]'), stage = $('.hero__stage');
  if (tilt && stage && fine && !calm) {
    let rq = 0, tx = 0, ty = 0;
    const put = () => { rq = 0; tilt.style.setProperty('--tx', tx.toFixed(2) + 'deg'); tilt.style.setProperty('--ty', ty.toFixed(2) + 'deg'); };
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      tx = (clamp((e.clientX - r.left) / r.width) - .5) * 5;
      ty = (clamp((e.clientY - r.top) / r.height) - .5) * -4;
      if (!rq) rq = requestAnimationFrame(put);
    });
    stage.addEventListener('pointerleave', () => { tx = ty = 0; if (!rq) rq = requestAnimationFrame(put); });
  }

  remeasure();
})();

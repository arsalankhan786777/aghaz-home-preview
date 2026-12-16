/* Aghaz Home: the page's own parts. Header and phone menu, the film, demos and WhatsApp chats that play while on screen,
   the Pakistan card stack, Try it, the period switch and its arrows, the terminal, the footer lists and the phone bar.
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

  /* ---------- keyboard in a swipe row (the price cards on smaller screens): a card that takes focus while only partly
     on screen comes fully in (browsers leave a half-shown card where it is) ---------- */
  $$('.plans').forEach(row => row.addEventListener('focusin', e => {
    if (getComputedStyle(row).overflowX === 'visible') return;
    const card = e.target.closest('.plan'); if (!card || !row.contains(card)) return;
    const r = card.getBoundingClientRect(), q = row.getBoundingClientRect();
    if (r.left < q.left - 1 || r.right > q.right + 1) card.scrollIntoView({ block: 'nearest', inline: 'start' });
  }));

  /* ---------- the film: plays muted while at least a quarter of it shows, rests off screen; its button pauses it for
     good (or plays it again). With less motion it waits for the button ---------- */
  const film = $('[data-film]');
  if (film) {
    const v = $('video', film), fb = $('[data-film-play]', film);
    let mine = calm ? 'off' : '', vis = false;
    const fsync = () => {
      if (vis && mine !== 'off') {
        if (v.preload !== 'auto') v.preload = 'auto';
        const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
      } else if (!v.paused) v.pause();
    };
    const look = () => { const on = !v.paused; film.classList.toggle('is-playing', on); fb.setAttribute('aria-label', on ? 'Pause video' : 'Play video'); };
    v.addEventListener('play', look); v.addEventListener('pause', look);
    fb.addEventListener('click', () => { mine = v.paused ? 'on' : 'off'; if (mine === 'on') vis = true; fsync(); });
    if (IO) {
      // it starts loading a little before it comes up the page, so the first play does not hold a frame
      new IntersectionObserver(([en]) => { if (en.isIntersecting && mine !== 'off' && v.preload !== 'auto') v.preload = 'auto'; }, { rootMargin: '60% 0px' }).observe(film);
      new IntersectionObserver(([en]) => { vis = en.intersectionRatio >= .25; fsync(); }, { threshold: [0, .25] }).observe(film);
    }
  }

  /* ---------- WhatsApp chats: message by message, quick, the store "typing…" in the bar first, the newest message
     kept in view like the app, then the talk starts again while it stays on screen. With less motion every message
     simply shows (aghaz.css) ---------- */
  const hooks = new Map();
  if (!calm) $$('[data-chat]').forEach(chat => {
    const host = chat.closest('[data-play]') || chat;
    const list = $('.wa__list', chat), body = $('.wa__body', chat), typ = $('.wa__typing', chat), st = $('.wa__who span', chat);
    const ms = $$('.wm', chat).map(el => ({ el, at: +el.dataset.at || 0, typing: +el.dataset.typing || 0, tap: +el.dataset.tap || 0, tp: $('.tap', el) }));
    const loop = +chat.dataset.loop || 0;
    let ts = [];
    const later = (f, t) => { ts.push(setTimeout(f, t)); };
    const status = t => { if (st && st.textContent !== t) st.textContent = t; };
    const show = foot => { const y = Math.min(0, body.clientHeight - 8 - foot); list.style.setProperty('--sy', y + 'px'); chat.classList.toggle('is-moved', y < 0); };
    const reset = () => {
      ts.forEach(clearTimeout); ts = [];
      chat.classList.add('is-snap'); chat.classList.remove('is-typing', 'is-out', 'is-moved');
      ms.forEach(m => { m.el.classList.remove('is-in', 'is-read'); if (m.tp) m.tp.classList.remove('is-tap'); });
      status('online'); list.style.setProperty('--sy', '0px');
      void list.offsetWidth; chat.classList.remove('is-snap');
    };
    const run = () => {
      reset();
      ms.forEach(m => {
        if (m.typing) later(() => {
          typ.style.setProperty('--ty', m.el.offsetTop + 'px');
          chat.classList.add('is-typing'); status('typing…'); show(m.el.offsetTop + typ.offsetHeight);
        }, m.at - m.typing);
        if (m.tap && m.tp) later(() => m.tp.classList.add('is-tap'), m.tap);
        later(() => {
          chat.classList.remove('is-typing'); status('online');
          m.el.classList.add('is-in'); show(m.el.offsetTop + m.el.offsetHeight);
          if (m.el.classList.contains('wm--out')) later(() => m.el.classList.add('is-read'), 650);
        }, m.at);
      });
      if (loop && ms.length) later(() => { chat.classList.add('is-out'); later(run, 400); }, ms[ms.length - 1].at + loop);
    };
    hooks.set(host, on => (on ? run() : reset()));
  });
  const hook = (el, on) => { const h = hooks.get(el); if (h) h(on); };

  /* ---------- the little demos play while their panel or card is on screen, and rest while away. One starts once the
     page rests (a short pause): a demo costs frames, and while the page moves the scroll comes first ---------- */
  const plays = $$('[data-play]');
  if (calm || !IO) plays.forEach(el => { el.classList.add('is-on'); hook(el, true); });
  else {
    const wait = new Set();
    // at rest = 3 frames in a row with no scroll and at least 60 ms since the last one. A timer alone took a slow
    // phone's long frame for a rest and started demos mid-scroll; a moving page sends a scroll every frame.
    let raf = 0, quiet = 0, lastS = 0;
    const go = () => { wait.forEach(el => { el.classList.add('is-on'); hook(el, true); }); wait.clear(); };
    const tick = () => { raf = 0; if (!wait.size) return; if (++quiet >= 3 && performance.now() - lastS >= 60) go(); else raf = requestAnimationFrame(tick); };
    const later = () => { quiet = 0; lastS = performance.now(); if (!raf) raf = requestAnimationFrame(tick); };
    addEventListener('scroll', () => { if (wait.size) later(); }, { passive: true });
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.intersectionRatio >= .5) { if (!en.target.classList.contains('is-on')) { wait.add(en.target); later(); } }
      else if (!en.isIntersecting) { wait.delete(en.target); if (en.target.classList.contains('is-on')) { en.target.classList.remove('is-on'); hook(en.target, false); } }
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
    const cs = cards.map(() => -1), fs = cards.map(() => -1);
    const FADE = 140; // px: a card's words fade while the next card's top is this close to its foot (aghaz.css, the same)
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
        const f = clamp((rs[i + 1] - a) / FADE);
        if (Math.abs(f - fs[i]) > .002) { fs[i] = f; cards[i].style.setProperty('--f', f.toFixed(3)); }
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

  /* ---------- pricing: hand-drawn arrows from each package down to its column in At a glance. Only where the packages
     sit in one row; they draw themselves once the table comes up ---------- */
  const links = $('[data-links]'), plansEl = $('[data-plans]');
  let drawLinks = () => {};
  if (links && plansEl) {
    const wrap = links.parentElement, glance = $('.glance', wrap);
    const cols = $$('thead [data-col]', wrap), pc = $$('.plan', plansEl);
    // layout positions (offsets, not the screen): the cards and the table may still be mid-reveal
    const at = el => { let x = 0, y = 0; while (el && el !== wrap) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return el === wrap ? [x, y] : null; };
    let near = !IO, sig = '';
    drawLinks = () => {
      const on = near && cols.length === pc.length && getComputedStyle(plansEl).display === 'grid';
      links.classList.toggle('is-on', on);
      if (!on) return;
      const out = [];
      pc.forEach((c, k) => {
        const a = at(c), b = at(cols[k]); if (!a || !b) return;
        const x1 = Math.round(a[0] + c.offsetWidth / 2), y1 = Math.round(a[1] + c.offsetHeight + 16);
        const x2 = Math.round(b[0] + cols[k].offsetWidth / 2), y2 = Math.round(b[1] - 8);
        const h = (y2 - y1) * .55;
        out.push(`<g style="--k:${k}"><path class="lk lk__l" pathLength="1" d="M${x1} ${y1}C${x1} ${y1 + h} ${x2} ${y2 - h} ${x2} ${y2}"/>` +
          `<path class="lk lk__h" d="M${x1 - 6} ${y1 + 8}L${x1} ${y1}L${x1 + 6} ${y1 + 8}M${x2 - 6} ${y2 - 8}L${x2} ${y2}L${x2 + 6} ${y2 - 8}"/></g>`);
      });
      const html = out.join('');
      if (html !== sig) { sig = html; links.innerHTML = html; }
    };
    measures.push(() => drawLinks());
    if (IO && glance) {
      new IntersectionObserver(([en]) => { near = en.isIntersecting; if (near) drawLinks(); }, { rootMargin: '50% 0px' }).observe(glance);
      const io = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        io.disconnect(); near = true; drawLinks(); void links.getBoundingClientRect(); links.classList.add('is-in');
      }, { rootMargin: '0px 0px -12% 0px' });
      io.observe(glance);
    } else links.classList.add('is-in');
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
      drawLinks();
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

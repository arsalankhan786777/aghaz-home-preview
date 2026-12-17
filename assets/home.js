/* Aghaz Home: the page's own parts. Header and phone menu, the film, demos and WhatsApp chats that play while on screen,
   the Pakistan card stack, Try it, the period switch and its arrows, the terminal, the footer lists and the phone bar.
   Builds on motion.js (window.AghazMotion). Without JS the page shows everything in its finished state. */
(() => {
  'use strict';
  const M = window.AghazMotion;
  if (!M) return;
  const { $, $$, calm, fine, clamp, IO, subs, measures, remeasure, frame } = M;
  const root = document.documentElement;
  const HERE = document.currentScript.src;
  const onMQ = (q, f) => (q.addEventListener ? q.addEventListener('change', f) : q.addListener(f));
  const shown = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);

  /* ---------- header: clear over the hero, a white glass pill once the page moves. It stays put on phones too, like an
     app's top bar (stepping aside at every turn of a fast scroll felt jumpy) ---------- */
  const hdr = $('[data-hdr]'), menu = $('#menu'), mbtn = hdr && $('.hdr__menu', hdr);
  let menuOpen = false, barSync = () => {};
  if (hdr) subs.push(y => { hdr.classList.toggle('is-stuck', y > 16 && !menuOpen); });

  /* ---------- phone menu: full screen, Escape or a link closes it, focus stays inside while open ---------- */
  if (hdr && menu && mbtn) {
    const use = $('use', mbtn);
    let mt = 0;
    const setMenu = (open, back) => {
      if (open === menuOpen) return;
      menuOpen = open;
      clearTimeout(mt);
      menu.classList.remove('is-closing');
      if (open || calm || menu.hidden) { menu.hidden = !open; menu.classList.toggle('is-open', open); }
      else { // it fades out, then leaves
        menu.classList.remove('is-open'); menu.classList.add('is-closing');
        mt = setTimeout(() => { menu.hidden = true; menu.classList.remove('is-closing'); }, 260);
      }
      hdr.classList.toggle('is-menu', open); // the menu is navy on every page: logo, search and close turn white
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

  /* ---------- header links: one soft pill marks the page you are on and slides to the link under the pointer or the
     keyboard, then back (Arsalan, image 79: no dot under the current page) ---------- */
  const nav = hdr && $('.hdr__nav', hdr);
  if (nav) {
    const pill = document.createElement('span');
    pill.className = 'hdr__pill'; pill.setAttribute('aria-hidden', 'true');
    nav.prepend(pill); nav.classList.add('has-pill');
    const cur = $('a[aria-current=page]', nav);
    let at = null;
    const place = (a, still) => {
      if (!a || !a.offsetWidth) { pill.classList.remove('is-on'); at = null; return; }
      const jump = still || !at; // from nothing it fades in where it is, never slides in from the left edge
      if (jump) pill.style.transition = 'opacity .25s, background-color .35s, box-shadow .35s';
      pill.style.setProperty('--px', a.offsetLeft + 'px');
      pill.style.setProperty('--pw', a.offsetWidth + 'px');
      if (jump) { void pill.offsetWidth; pill.style.transition = ''; }
      pill.classList.add('is-on'); at = a;
    };
    nav.addEventListener('pointerover', e => { const a = e.target.closest('a'); if (a) place(a); });
    nav.addEventListener('pointerleave', () => place(cur));
    nav.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) place(e.target); });
    nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget)) place(cur); });
    place(cur, true);
    if (window.ResizeObserver) new ResizeObserver(() => place(at || cur, true)).observe(nav);
    if (document.fonts) document.fonts.ready.then(() => place(at || cur, true));
  }

  /* ---------- keyboard in a swipe row (the price cards on smaller screens): a card that takes focus while only partly
     on screen comes fully in (browsers leave a half-shown card where it is) ---------- */
  $$('.plans').forEach(row => row.addEventListener('focusin', e => {
    if (getComputedStyle(row).overflowX === 'visible') return;
    const card = e.target.closest('.plan'); if (!card || !row.contains(card)) return;
    const r = card.getBoundingClientRect(), q = row.getBoundingClientRect();
    if (r.left < q.left - 1 || r.right > q.right + 1) card.scrollIntoView({ block: 'nearest', inline: 'start' });
  }));

  /* ---------- the film: plays muted while at least a quarter of it shows, rests off screen. Play/pause pauses it for
     good (or plays it again). Sound on starts it again from its first frame. The seek line (shown on hover, always on
     touch screens) takes a click, a drag, arrow keys (5 s), Page Up/Down (10 s), Home and End. With less motion the
     film waits for the button ---------- */
  const film = $('[data-film]');
  if (film) {
    const v = $('video', film), fb = $('[data-film-play]', film), vb = $('[data-film-vol]', film);
    const sk = $('[data-film-seek]', film), fill = sk && $('.film__fill', sk), load = sk && $('.film__load', sk), tip = sk && $('.film__tip', sk);
    const nowT = $('[data-film-now]', film), durT = $('[data-film-dur]', film);
    let mine = calm ? 'off' : '', vis = false, hot = false, sw = 0, drag = false, dragT = 0, sec = -1, raf = 0, sq = 0;
    const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
    const dur = () => (isFinite(v.duration) ? v.duration : 0);
    const meta = () => { if (v.preload === 'none') v.preload = 'metadata'; };
    const vlook = () => {
      if (!vb) return;
      const on = !v.muted;
      film.classList.toggle('is-sound', on);
      vb.setAttribute('aria-pressed', String(on)); vb.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    };
    const play = () => {
      if (v.preload !== 'auto') v.preload = 'auto';
      const pr = v.play();
      // a browser that will not play it with sound plays it muted
      if (pr && pr.catch) pr.catch(() => { if (!v.muted) { v.muted = true; vlook(); const p2 = v.play(); if (p2 && p2.catch) p2.catch(() => {}); } });
    };
    const fsync = () => { if (vis && mine !== 'off') play(); else if (!v.paused) v.pause(); };
    const paint = () => {
      if (!sk) return;
      const d = dur(), t = drag ? dragT : v.currentTime, f = d ? clamp(t / d) : 0;
      fill.style.setProperty('--s', f.toFixed(4));
      sk.style.setProperty('--kx', (f * sw).toFixed(1) + 'px');
      const n = Math.floor(t);
      if (n !== sec) {
        sec = n; nowT.textContent = fmt(t);
        sk.setAttribute('aria-valuenow', String(n)); sk.setAttribute('aria-valuetext', fmt(t) + ' of ' + fmt(d));
      }
    };
    // the line runs every frame only while the pointer or the keyboard is on the film; otherwise it moves with the
    // browser's time updates (a few times a second), which is cheaper while the page scrolls
    const loop = () => {
      cancelAnimationFrame(raf); raf = 0;
      if ((hot || drag) && !v.paused) { const step = () => { paint(); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
    };
    const look = () => { const on = !v.paused; film.classList.toggle('is-playing', on); fb.setAttribute('aria-label', on ? 'Pause video' : 'Play video'); loop(); };
    const measure = () => { if (sk) sw = sk.offsetWidth; };
    measures.push(measure);
    v.addEventListener('play', look); v.addEventListener('pause', look);
    v.addEventListener('timeupdate', () => { if (!raf) paint(); });
    v.addEventListener('volumechange', vlook);
    const dsync = () => { const d = dur(); if (durT) durT.textContent = fmt(d); if (sk) sk.setAttribute('aria-valuemax', String(Math.floor(d))); sec = -1; paint(); };
    v.addEventListener('loadedmetadata', dsync); v.addEventListener('durationchange', dsync);
    if (load) v.addEventListener('progress', () => {
      const d = dur(), b = v.buffered;
      if (d && b.length) load.style.setProperty('--s', clamp(b.end(b.length - 1) / d).toFixed(3));
    });
    fb.addEventListener('click', () => { mine = v.paused ? 'on' : 'off'; if (mine === 'on') vis = true; fsync(); });
    if (vb) vb.addEventListener('click', () => {
      if (v.muted) { // sound on: from the start, playing
        v.muted = false; mine = 'on'; vis = true;
        try { v.currentTime = 0; } catch (e) { /* not loaded yet: it starts at 0 anyway */ }
        sec = -1; play();
      } else v.muted = true;
      vlook();
    });
    const warm = on => { hot = on; film.classList.toggle('is-hot', on); if (on) { meta(); measure(); } loop(); };
    film.addEventListener('pointerenter', () => warm(true));
    film.addEventListener('pointerleave', () => warm(false));
    film.addEventListener('focusin', () => warm(true));
    film.addEventListener('focusout', e => { if (!film.contains(e.relatedTarget)) warm(false); });
    // a click on the picture itself plays or pauses it, like a video player
    if (fine) film.addEventListener('click', e => { if (!e.target.closest('.film__ui')) fb.click(); });
    if (sk) {
      const at = e => { const r = sk.getBoundingClientRect(); return clamp((e.clientX - r.left) / Math.max(1, r.width)); };
      const tipAt = f => { tip.textContent = fmt(f * dur()); sk.style.setProperty('--tx', (f * sw).toFixed(1) + 'px'); };
      const seekTo = t => {
        const d = dur(); if (!d) return;
        try { v.currentTime = Math.min(Math.max(0, t), d - .05); } catch (e) { /* not seekable yet */ }
        paint();
      };
      const seekQ = () => { if (!sq) sq = requestAnimationFrame(() => { sq = 0; seekTo(dragT); }); };
      sk.addEventListener('pointermove', e => { const f = at(e); tipAt(f); if (drag) { dragT = f * dur(); paint(); seekQ(); } });
      sk.addEventListener('pointerdown', e => {
        if (e.button) return;
        meta(); measure();
        drag = true; sk.classList.add('is-drag');
        try { sk.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ }
        const f = at(e); dragT = f * dur(); tipAt(f); paint(); seekQ(); loop();
        sk.focus({ preventScroll: true });
        e.preventDefault();
      });
      const end = () => { if (!drag) return; drag = false; sk.classList.remove('is-drag'); seekTo(dragT); loop(); };
      sk.addEventListener('pointerup', end); sk.addEventListener('pointercancel', end); sk.addEventListener('lostpointercapture', end);
      sk.addEventListener('keydown', e => {
        const d = dur(), t = v.currentTime, k = e.key;
        const n = k === 'ArrowRight' || k === 'ArrowUp' ? t + 5 : k === 'ArrowLeft' || k === 'ArrowDown' ? t - 5
          : k === 'PageUp' ? t + 10 : k === 'PageDown' ? t - 10 : k === 'Home' ? 0 : k === 'End' ? d : null;
        if (n === null) return;
        e.preventDefault(); meta(); seekTo(n);
      });
    }
    if (IO) {
      // it starts loading a little before it comes up the page, so the first play does not hold a frame
      new IntersectionObserver(([en]) => { if (en.isIntersecting && mine !== 'off' && v.preload !== 'auto') v.preload = 'auto'; }, { rootMargin: '60% 0px' }).observe(film);
      new IntersectionObserver(([en]) => { vis = en.intersectionRatio >= .25; fsync(); }, { threshold: [0, .25] }).observe(film);
    }
  }

  /* ---------- WhatsApp chats: message by message, quick, the store "typing…" in the bar first, the newest message
     kept in view like the app, then the talk starts again while it stays on screen. The first message never leaves
     (image 83: a chat is never empty); with less motion every message simply shows (aghaz.css) ---------- */
  const hooks = new Map();
  const addHook = (host, f) => { if (!hooks.has(host)) hooks.set(host, []); hooks.get(host).push(f); };
  if (!calm) $$('[data-chat]').forEach(chat => {
    const host = chat.closest('[data-play]') || chat;
    const list = $('.wa__list', chat), body = $('.wa__body', chat), typ = $('.wa__typing', chat), st = $('.wa__who span', chat);
    const ms = $$('.wm', chat).map(el => ({ el, at: +el.dataset.at || 0, typing: +el.dataset.typing || 0, tap: +el.dataset.tap || 0, tp: $('.tap', el) }));
    const loop = +chat.dataset.loop || 0;
    const first = ms[0];
    if (first) first.el.classList.add('is-in', 'is-keep');
    let ts = [];
    const later = (f, t) => { ts.push(setTimeout(f, t)); };
    const status = t => { if (st && st.textContent !== t) st.textContent = t; };
    const show = foot => { const y = Math.min(0, body.clientHeight - 8 - foot); list.style.setProperty('--sy', y + 'px'); chat.classList.toggle('is-moved', y < 0); };
    const home = () => (first ? show(first.el.offsetTop + first.el.offsetHeight) : list.style.setProperty('--sy', '0px'));
    // snap: put back at once (off screen); else the later messages fade and the talk glides back to the first one
    const reset = snap => {
      ts.forEach(clearTimeout); ts = [];
      if (snap) chat.classList.add('is-snap');
      chat.classList.remove('is-typing', 'is-out');
      ms.forEach((m, i) => { if (i) m.el.classList.remove('is-in', 'is-read'); if (m.tp) m.tp.classList.remove('is-tap'); });
      status('online'); home();
      if (snap) { void list.offsetWidth; chat.classList.remove('is-snap'); }
    };
    const run = snap => {
      reset(snap);
      ms.forEach((m, i) => {
        if (m.tap && m.tp) later(() => m.tp.classList.add('is-tap'), m.tap);
        if (!i) return; // the first one is always there
        if (m.typing) later(() => {
          typ.style.setProperty('--ty', m.el.offsetTop + 'px');
          chat.classList.add('is-typing'); status('typing…'); show(m.el.offsetTop + typ.offsetHeight);
        }, m.at - m.typing);
        later(() => {
          chat.classList.remove('is-typing'); status('online');
          m.el.classList.add('is-in'); show(m.el.offsetTop + m.el.offsetHeight);
          if (m.el.classList.contains('wm--out')) later(() => m.el.classList.add('is-read'), 650);
        }, m.at);
      });
      if (loop && ms.length > 1) later(() => { chat.classList.add('is-out'); later(() => run(false), 650); }, ms[ms.length - 1].at + loop);
    };
    addHook(host, on => (on ? run(true) : reset(true)));
  });

  /* ---------- the orders card is a live list (image 83): every few seconds a new order comes in at the top, the others
     glide down one row and their status moves on (New, Confirmed, Shipped, Delivered); the oldest leaves at the foot.
     The product card shows the next product: its photo fades over, its name and price roll in, its colour is picked.
     Both start from their full first screen and stop where they are when their card goes away ---------- */
  const roll = (el, put) => {
    if (!el.animate) { put(); return; }
    const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-45%,0)' }], { duration: 170, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    a.onfinish = () => { put(); el.animate([{ opacity: 0, transform: 'translate3d(0,45%,0)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' }); a.cancel(); };
  };
  if (!calm) $$('.tick[data-feed]').forEach(ul => {
    const host = ul.closest('[data-play]'); if (!host) return;
    let pool = []; try { pool = JSON.parse(ul.dataset.feed); } catch (x) { return; }
    if (!pool.length || ul.children.length < 2) return;
    const ST = [['new', 'New'], ['ok', 'Confirmed'], ['ship', 'Shipped'], ['done', 'Delivered']];
    let no = Math.max(...[...ul.children].map(li => +(($('b', li) || {}).textContent || '').replace(/\D/g, '') || 0)), p = 0, t = 0, busy = false;
    const step = () => {
      if (busy) return; busy = true;
      const rows = [...ul.children], top = rows[0];
      const li = top.cloneNode(true), [who, rs] = pool[p++ % pool.length];
      $('b', li).textContent = '#' + (++no); $('span', li).textContent = who; $('em', li).textContent = rs;
      const pill = $('i', li); pill.className = 'st st--new'; pill.textContent = 'New';
      ul.style.height = ul.offsetHeight + 'px';
      ul.prepend(li);
      ul.style.setProperty('--h', li.offsetHeight + 'px');
      ul.classList.add('is-step'); void ul.offsetWidth;
      ul.classList.add('is-go'); li.classList.add('is-new');
      rows.slice(0, ST.length - 1).forEach((r, k) => { const i = $('i', r), [c, s] = ST[Math.min(k + 1, ST.length - 1)]; setTimeout(() => roll(i, () => { i.className = 'st st--' + c; i.textContent = s; }), 260 + k * 90); });
      setTimeout(() => {
        rows.slice(ST.length - 1).forEach(r => r.remove());
        ul.classList.remove('is-step', 'is-go'); ul.style.height = '';
        busy = false;
      }, 860);
      setTimeout(() => li.classList.remove('is-new'), 2700);
    };
    const tick = () => { step(); t = setTimeout(tick, 2900); };
    addHook(host, on => { clearTimeout(t); if (on) t = setTimeout(tick, 1200); });
  });
  if (!calm) $$('[data-prods]').forEach(box => {
    const host = box.closest('[data-play]'); if (!host) return;
    let names = []; try { names = JSON.parse(box.dataset.prods); } catch (x) { return; }
    const phs = $$('.prod__ph img', box), dots = $$('.prod__dots i', box), nb = $('.prod__t b', box), pb = $('.prod__t span', box);
    if (names.length < 2 || phs.length !== names.length) return;
    let k = 0, t = 0;
    const next = () => {
      const o = k; k = (k + 1) % names.length;
      phs[o].classList.remove('is-on'); phs[k].classList.add('is-on');
      if (dots[o]) dots[o].classList.remove('is-on'); if (dots[k]) dots[k].classList.add('is-on');
      roll(nb, () => { nb.textContent = names[k][0]; });
      setTimeout(() => roll(pb, () => { pb.textContent = names[k][1]; }), 70);
      t = setTimeout(next, 3000);
    };
    addHook(host, on => { clearTimeout(t); if (on) t = setTimeout(next, 1600); });
  });
  const hook = (el, on) => { const hs = hooks.get(el); if (hs) hs.forEach(f => f(on)); };
  // the features looks (feat-looks.js) play their own demos (data-play="own"), one at a time as the look shows it
  window.AghazDemos = { set: (el, on) => { if (!el || el.classList.contains('is-on') === on) return; el.classList.toggle('is-on', on); hook(el, on); } };

  /* ---------- the little demos play while their panel or card is on screen (a quarter of it is enough), and rest
     while away. With a mouse they start at once; on a phone once the page rests (a short pause): there a demo costs
     frames, and while the page moves the scroll comes first ---------- */
  const plays = $$('[data-play]:not([data-play="own"])');
  if (calm || !IO) plays.forEach(el => { el.classList.add('is-on'); hook(el, true); });
  else {
    const wait = new Set();
    const start = el => { wait.delete(el); if (!el.classList.contains('is-on')) { el.classList.add('is-on'); hook(el, true); } };
    // at rest = 3 frames in a row with no scroll and at least 60 ms since the last one. A timer alone took a slow
    // phone's long frame for a rest and started demos mid-scroll; a moving page sends a scroll every frame.
    let raf = 0, quiet = 0, lastS = 0;
    const tick = () => { raf = 0; if (!wait.size) return; if (++quiet >= 3 && performance.now() - lastS >= 60) [...wait].forEach(start); else raf = requestAnimationFrame(tick); };
    const later = () => { quiet = 0; lastS = performance.now(); if (!raf) raf = requestAnimationFrame(tick); };
    addEventListener('scroll', () => { if (wait.size) later(); }, { passive: true });
    const io = new IntersectionObserver(es => es.forEach(en => {
      const el = en.target;
      if (en.intersectionRatio >= .25 || (en.isIntersecting && en.intersectionRect.height >= innerHeight * .4)) {
        if (el.classList.contains('is-on') || wait.has(el)) return;
        if (fine) start(el); else { wait.add(el); later(); }
      } else if (!en.isIntersecting) { wait.delete(el); if (el.classList.contains('is-on')) { el.classList.remove('is-on'); hook(el, false); } }
    }), { threshold: [0, .1, .25, .5] });
    plays.forEach(el => io.observe(el));
  }

  /* ---------- the feature cards: with a mouse, a soft light follows the pointer along their borders (aghaz.css) ---------- */
  $$('.bento').forEach(b => {
    if (calm || !fine) return;
    const cs = $$(':scope > .fc', b);
    let raf = 0, x = 0, y = 0, lit = false;
    const paint = () => { raf = 0; cs.forEach(c => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (x - r.left).toFixed(0) + 'px'); c.style.setProperty('--my', (y - r.top).toFixed(0) + 'px'); }); };
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
    b.addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; ask(); }, { passive: true });
    b.addEventListener('pointerenter', e => { lit = true; x = e.clientX; y = e.clientY; paint(); b.classList.add('is-lit'); });
    b.addEventListener('pointerleave', () => { lit = false; b.classList.remove('is-lit'); });
    addEventListener('scroll', () => { if (lit) ask(); }, { passive: true });
  });

  /* ---------- photos: each one shows a soft copy of itself until it arrives (build.py), and once the page has loaded
     the rest are fetched in page order in quiet moments, so a fast scroll meets them ready (image 83) ---------- */
  addEventListener('load', () => {
    const c = navigator.connection;
    if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
    const go = () => $$('img[loading="lazy"]').forEach(im => { im.loading = 'eager'; });
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200);
  }, { once: true });

  /* ---------- Pakistan stack: each card sinks back a little as the next one covers it ---------- */
  const cards = $$('[data-stk]');
  if (cards.length > 1 && !calm) {
    const stk = cards[0].parentElement;
    // Chrome and Safari 26+ run the sink as a CSS scroll animation on the compositor (aghaz.css, .stk.is-sda): this
    // only measures its ranges. Other browsers (Firefox) keep the per-frame script below.
    const css = !!(M.sda && CSS.supports('animation-range', 'exit-crossing -1px exit-crossing 0px'));
    let tops = [], hs = [], live = !IO, stale = true;
    const cs = cards.map(() => -1);
    // measured when it comes near the screen, and again after any resize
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

  /* ---------- works with: a row can be dragged (mouse or finger) or moved with a laptop's two-finger swipe, and goes
     on by itself after. Its CSS animation keeps running off the main thread; a drag only moves the animation's clock,
     so nothing jumps when it lets go ---------- */
  if (!calm) $$('[data-mq]').forEach(mq => {
    const track = $('.mq__track', mq), list = $('.mq__list', mq);
    if (!track || !list || !track.getAnimations) return;
    const rev = getComputedStyle(track).animationDirection === 'reverse';
    const move = dx => { // dx: px to the right
      const a = track.getAnimations().find(x => x.animationName === 'mq'), w = list.offsetWidth;
      if (!a || !w || !dx) return;
      const D = a.effect.getComputedTiming().duration;
      const t = (a.currentTime || 0) + (rev ? dx : -dx) / w * D; // one run = one list wide
      a.currentTime = ((t % D) + D) % D + 4 * D; // never before its start (that would jump)
    };
    let id = null, x0 = 0, lx = 0, moved = false, coast = 0, hist = [];
    const stop = () => { cancelAnimationFrame(coast); coast = 0; mq.classList.remove('is-coast'); };
    mq.addEventListener('pointerdown', e => {
      if (e.button || id !== null) return;
      stop(); id = e.pointerId; x0 = lx = e.clientX; moved = false; hist = [[e.timeStamp, e.clientX]];
    });
    mq.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      if (!moved) {
        if (Math.abs(e.clientX - x0) < 6) return;
        moved = true; mq.classList.add('is-drag');
        try { mq.setPointerCapture(id); } catch (_) { /* gone */ }
      }
      move(e.clientX - lx); lx = e.clientX;
      hist.push([e.timeStamp, e.clientX]); // the last 100 ms give the speed of the throw
      while (hist.length > 2 && e.timeStamp - hist[0][0] > 100) hist.shift();
    });
    const end = e => {
      if (e.pointerId !== id) return;
      id = null;
      if (!moved) return;
      mq.classList.remove('is-drag');
      const a = hist[0], z = hist[hist.length - 1];
      if (e.timeStamp - z[0] > 80) return; // held still before letting go: no glide
      const v = Math.max(-1.2, Math.min(1.2, (z[1] - a[1]) / Math.max(16, z[0] - a[0]))); // px per ms, capped
      let s = v * 16.7, prev = performance.now(); // it glides on a little, then goes on by itself
      if (Math.abs(s) < .5) return;
      mq.classList.add('is-coast');
      const step = now => {
        const k = Math.min(3, (now - prev) / 16.7); prev = now;
        s *= Math.pow(.92, k); move(s * k);
        if (Math.abs(s) > .3) coast = requestAnimationFrame(step); else stop();
      };
      coast = requestAnimationFrame(step);
    };
    ['pointerup', 'pointercancel'].forEach(t => mq.addEventListener(t, end));
    // the click that ends a drag does not open the pill's page
    mq.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    mq.addEventListener('dragstart', e => e.preventDefault());
    // two fingers sideways on a laptop's pad (or Shift + wheel) move the row; up and down still scroll the page
    mq.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); stop();
      move(-e.deltaX * (e.deltaMode === 1 ? 16 : 1));
    }, { passive: false });
    // the keyboard: a pill that takes focus comes into view. Only the first list has tab stops, so the row moves inside
    // one run (0 .. one list to the left) and never round the loop, which would show the pill's copy instead (18 Dec)
    mq.addEventListener('focusin', e => {
      const p = e.target.closest('.lg'), a = track.getAnimations().find(x => x.animationName === 'mq'), w = list.offsetWidth;
      if (!p || !a || !w) return;
      mq.scrollLeft = 0;
      const r = p.getBoundingClientRect(), q = mq.getBoundingClientRect(), pad = q.width * .08;
      const dx = r.left < q.left + pad ? q.left + pad - r.left : r.right > q.right - pad ? q.right - pad - r.right : 0;
      if (!dx) return;
      const D = a.effect.getComputedTiming().duration, f = ((a.currentTime || 0) % D) / D;
      const T = Math.min(-1, Math.max(1 - w, -(rev ? 1 - f : f) * w + dx)), g = -T / w; // the row's new place, px
      a.currentTime = (rev ? 1 - g : g) * D + 4 * D;
    });
  });

  /* ---------- the 0% rolls down as soon as its card comes up (not once the page rests) and quickly, so a fast scroll
     still sees it ---------- */
  const sales = $('.stk__c--sales');
  if (sales) {
    if (calm || !IO) sales.classList.add('is-count');
    else new IntersectionObserver(([en]) => {
      if (en.intersectionRatio >= .3) sales.classList.add('is-count');
      else if (!en.isIntersecting) sales.classList.remove('is-count');
    }, { threshold: [0, .3] }).observe(sales);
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

  /* ---------- demo store: the page under its header glides by itself (top, New in, the end, back), the phone out of
     step with the browser. It waits off screen and while the pointer is on it; calm: it stays at the top ---------- */
  const glides = $$('[data-glide]'), storeBox = $('[data-store]');
  if (glides.length && storeBox && !calm && IO && 'animate' in Element.prototype) {
    const runs = glides.map((pg, k) => {
      let a = null, on = false, held = false;
      const sync = () => { if (a) { if (on && !held) a.play(); else a.pause(); } };
      const make = () => {
        const view = pg.parentElement, max = Math.max(0, pg.offsetHeight - view.clientHeight);
        const sec = $('.shop__sec', pg), mid = Math.min(max, sec ? Math.max(0, sec.offsetTop - 4) : max / 2);
        const t = a ? a.currentTime : k * 2600;
        if (a) a.cancel();
        const f = (y, offset) => ({ transform: `translate3d(0,${-y}px,0)`, offset, easing: 'cubic-bezier(.65,0,.35,1)' });
        a = pg.animate([f(0, 0), f(0, .15), f(mid, .27), f(mid, .45), f(max, .59), f(max, .75), f(0, .9), f(0, 1)],
          { duration: 18000, iterations: Infinity });
        a.currentTime = t; a.pause(); sync();
      };
      return {
        on(v) { on = v; if (v && !a) make(); else sync(); },
        hold(v) { held = v; sync(); },
        redo() { if (a) make(); }
      };
    });
    new IntersectionObserver(([en]) => runs.forEach(r => r.on(en.isIntersecting)), { threshold: .2 }).observe(storeBox);
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      storeBox.addEventListener('pointerenter', () => runs.forEach(r => r.hold(true)));
      storeBox.addEventListener('pointerleave', () => runs.forEach(r => r.hold(false)));
    }
    let rz = 0;
    addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => runs.forEach(r => r.redo()), 250); }, { passive: true });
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

  /* ---------- developers: the 3 cards and the terminal's tabs open the same pane (arrow keys, Home and End on the
     tabs). Its lines play again each time it opens. While the section shows and nobody has picked one, the terminal
     walks through the panes by itself (the lit card's line fills up; a pointer on it holds the walk). Copy ---------- */
  const term = $('[data-term]');
  if (term) {
    const tabs = $$('[role="tab"]', term), panes = $$('[role="tabpanel"]', term);
    const list = $('[data-dvs]'), cards = list ? $$('[data-dv]', list) : [];
    const tl = $('.term__tabs', term), th = tl && $('.term__th', tl);
    const btn = $('[data-copybtn]', term), label = $('[data-copy-t]', term);
    let ct = 0, cur = Math.max(0, tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'));
    const thumb = () => {
      const t = tabs[cur]; if (!th || !t || !t.offsetWidth) return;
      th.style.setProperty('--tx', t.offsetLeft + 'px'); th.style.setProperty('--tw', t.offsetWidth + 'px');
      tl.classList.add('has-th');
    };
    measures.push(thumb);
    // how long a pane stays in the walk: until its last line is in, plus time to read it
    const dwell = p => {
      let m = 0;
      $$('.tl', p).forEach(l => { const st = l.style; m = Math.max(m, (parseFloat(st.getPropertyValue('--d')) || 0) + (parseFloat(st.getPropertyValue('--n')) || 0) * .02); });
      return Math.min(11, Math.max(5.5, m + 3.6)).toFixed(2) + 's';
    };
    const pick = (i, focus) => {
      cur = i;
      const t = tabs[i], id = t.getAttribute('aria-controls');
      tabs.forEach((x, k) => { const on = k === i; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
      cards.forEach(c => c.setAttribute('aria-pressed', String(c.getAttribute('aria-controls') === id)));
      let p = null;
      panes.forEach(x => { const on = x.id === id; x.hidden = !on; x.classList.remove('is-play'); if (on) p = x; });
      if (p) { void p.offsetWidth; p.classList.add('is-play'); if (list) list.style.setProperty('--dwell', dwell(p)); }
      thumb();
      if (focus) t.focus();
      clearTimeout(ct); if (label) label.textContent = 'Copy'; if (btn) btn.classList.remove('is-done');
    };
    // a pick by hand keeps the walk: it starts again from that pane, its line filling from the start
    let walking = false;
    const rewalk = () => { if (!walking || !list) return; list.classList.remove('is-auto'); void list.offsetWidth; list.classList.add('is-auto'); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { pick(i); rewalk(); });
      t.addEventListener('keydown', e => {
        const n = tabs.length, k = e.key;
        const j = k === 'ArrowRight' ? (i + 1) % n : k === 'ArrowLeft' ? (i - 1 + n) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
        if (j < 0) return;
        e.preventDefault(); pick(j, true); rewalk();
      });
    });
    cards.forEach(c => c.addEventListener('click', () => {
      const i = tabs.findIndex(t => t.getAttribute('aria-controls') === c.getAttribute('aria-controls'));
      if (i >= 0) { pick(i); rewalk(); }
    }));
    if (list) list.style.setProperty('--dwell', dwell(panes[cur]));
    if (list && cards.length && !calm && IO) {
      // it holds while the terminal is being read (a pointer on it, or keyboard focus in it) and while off screen
      let hov = false, foc = false, away = true;
      const hsync = () => list.classList.toggle('is-hold', hov || foc || away);
      hsync();
      term.addEventListener('pointerenter', () => { hov = true; hsync(); });
      term.addEventListener('pointerleave', () => { hov = false; hsync(); });
      term.addEventListener('focusin', e => { foc = e.target.matches(':focus-visible'); hsync(); });
      term.addEventListener('focusout', e => { if (!term.contains(e.relatedTarget)) { foc = false; hsync(); } });
      list.addEventListener('animationend', e => { if (e.animationName === 'dv-bar' && list.classList.contains('is-auto')) pick((cur + 1) % tabs.length); });
      new IntersectionObserver(([en]) => {
        away = !en.isIntersecting; hsync();
        if (!away && !walking) { walking = true; list.classList.add('is-auto'); }
      }, { threshold: .35 }).observe(term);
    }
    if (btn && label) btn.addEventListener('click', async () => {
      const pane = panes.find(p => !p.hidden); if (!pane) return;
      let ok = false;
      try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(pane.dataset.copy); ok = true; } } catch (e) { /* not allowed */ }
      if (!ok) { // select the command so Ctrl+C copies it
        const r = document.createRange(); r.selectNodeContents(pane);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r); return;
      }
      label.textContent = 'Copied'; btn.classList.add('is-done');
      clearTimeout(ct); ct = setTimeout(() => { label.textContent = 'Copy'; btn.classList.remove('is-done'); }, 1600);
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
  const bar = $('[data-ctabar]'), heroCta = $('.hero__cta') || $('[data-cta-top]');
  if (bar && heroCta && IO) {
    let past = false;
    const near = new Set();
    barSync = () => bar.classList.toggle('is-on', past && !near.size && !menuOpen);
    new IntersectionObserver(([en]) => { past = !en.isIntersecting && en.boundingClientRect.top < 0; barSync(); }).observe(heroCta);
    const io = new IntersectionObserver(es => { es.forEach(en => (en.isIntersecting ? near.add(en.target) : near.delete(en.target))); barSync(); });
    [$('.close'), $('[data-foot]')].forEach(el => el && io.observe(el));
  }

  /* ---------- the close: the moving wall plays only while it is on screen. The "Name your store" field selects its
     example when it takes focus, so the first key replaces it, and Enter is its Create store button ---------- */
  const wall = $('.cl4');
  if (wall && IO && !calm) new IntersectionObserver(([en]) => wall.classList.toggle('is-run', en.isIntersecting), { rootMargin: '8% 0px' }).observe(wall);
  $$('[data-namefield]').forEach(f => {
    const input = $('input', f), go = $('.nf__go', f);
    if (!input) return;
    input.addEventListener('focus', () => setTimeout(() => input.select(), 0));
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter' && go) { ev.preventDefault(); go.click(); } });
  });

  /* ---------- footer: a look at each big link's page follows the pointer (aghaz.css .ft5__peek) ---------- */
  const big = $('[data-big]');
  if (big && fine) {
    const list = $('.ft5__big', big), peek = $('.ft5__peek', big);
    const views = $$('[data-pv]', peek);
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, on = false;
    const step = () => {
      x += (tx - x) * (calm ? 1 : .16); y += (ty - y) * (calm ? 1 : .16);
      peek.style.setProperty('--px', `${x.toFixed(1)}px`); peek.style.setProperty('--py', `${y.toFixed(1)}px`);
      raf = (on || Math.abs(tx - x) + Math.abs(ty - y) > .5) ? requestAnimationFrame(step) : 0;
    };
    const aim = e => {
      const r = big.getBoundingClientRect();
      tx = e.clientX - r.left + 28; ty = e.clientY - r.top - peek.offsetHeight / 2;
      if (!raf) raf = requestAnimationFrame(step);
    };
    list.addEventListener('pointermove', aim, { passive: true });
    list.addEventListener('pointerenter', e => {
      const r = big.getBoundingClientRect();
      x = tx = e.clientX - r.left + 28; y = ty = e.clientY - r.top - peek.offsetHeight / 2; // starts at the pointer
      on = true; peek.classList.add('is-on'); aim(e);
    });
    list.addEventListener('pointerleave', () => { on = false; peek.classList.remove('is-on'); });
    $$('[data-peek]', list).forEach(a => a.addEventListener('pointerenter', () => {
      views.forEach(v => v.classList.toggle('is-on', v.dataset.pv === a.dataset.peek));
    }));
  }

  /* ---------- footer: Tab into it while it still comes out from under the close (the curtain, aghaz.css .ft5__in: done
     once the footer's top is at 70% of the screen) -> finish the curtain first, then show the focused link clear of the
     header, so it is never hidden under the close ---------- */
  const foot = $('.ft5'), footIn = $('.ft5__in', foot || document);
  const curtain = matchMedia('(min-width:768px) and (prefers-reduced-motion:no-preference)');
  if (foot && footIn) foot.addEventListener('focusin', e => {
    if (!curtain.matches || !(e.target instanceof Element)) return;
    const H = innerHeight, f = foot.getBoundingClientRect(), r = e.target.getBoundingClientRect();
    const shift = footIn.getBoundingClientRect().top - f.top; // how far the curtain still holds it up (0 once done)
    const minBy = f.top - H * .7;                             // scroll at least this far (or may go back this far) to stay done
    let by = Math.max(0, minBy);
    const t = r.top - shift - by, b = r.bottom - shift - by;  // where it lands once done
    if (b > H - 16) by += b - (H - 16);
    else if (t < 84) by = Math.max(minBy, by - (84 - t));
    if (Math.abs(by) > .5) scrollBy({ top: by, behavior: 'instant' });
  });

  /* ---------- animated pictures (build.py lot()): the player and the picture's file come only when the spot is near and
     shown (wide screens). It plays while on screen and rests otherwise; with less motion it is a still picture. One with
     data-back opens once, then plays back to that frame and forward again, with a rest in between ---------- */
  const lots = $$('[data-lot]');
  if (lots.length && IO) {
    const bring = {}; // one request per file
    const need = src => bring[src] || (bring[src] = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = no; document.head.append(s);
    }));
    const show = el => {
      const { lot, box, still, back, hold, speed } = el.dataset;
      Promise.all([need(new URL('vendor/lottie_light.min.js', HERE).href), need(lot)]).then(() => {
        const an = window.lottie.loadAnimation({
          container: el, renderer: 'svg', loop: !back, autoplay: false,
          animationData: window.AghazLots[lot.match(/([^/]+)\.js$/)[1]],
          rendererSettings: { viewBoxSize: box, preserveAspectRatio: 'xMidYMid meet' },
        });
        if (calm) { an.goToAndStop(+still, true); return; }
        const last = an.totalFrames - 1;
        let seen = false, fwd = true, rest = 0;
        if (speed) an.setSpeed(+speed);
        if (back) an.addEventListener('complete', () => {
          rest = setTimeout(() => {
            rest = 0; fwd = !fwd;
            an.playSegments(fwd ? [+back, last] : [last, +back], true);
            if (!seen) an.pause();
          }, fwd ? +hold : 400);
        });
        an.goToAndStop(0, true);
        new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (!seen) an.pause(); else if (!rest) an.play(); }).observe(el);
      }).catch(() => {}); // no picture: the space stays quiet
    };
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { io.unobserve(en.target); show(en.target); } }), { rootMargin: '100% 0px' });
    lots.forEach(el => io.observe(el));
  }

  remeasure();
})();

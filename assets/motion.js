/* Aghaz Home: the motion layer. Plain JS, no libraries, the browser's own scroll (no smooth-scroll script). One scroll
   frame for everything, scroll scenes (--p from 0 to 1 where the browser cannot tie animations to the scroll itself),
   reveal marks (the look itself is scroll-linked CSS), the footer film, the browser-bar colour, loops that rest off
   screen and buttons that lean to the pointer.
   When less motion is asked for, every finished state shows and nothing moves. home.js builds on window.AghazMotion. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine) and (hover: hover)').matches;
  const small = matchMedia('(max-width: 899.98px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const IO = 'IntersectionObserver' in window;

  /* ---------- one scroll frame for everything ---------- */
  const subs = [], measures = [];
  let lastY = -1, lastH = -1, ticking = false;
  const frame = force => {
    ticking = false;
    const y = scrollY, H = innerHeight;
    if (!force && y === lastY && H === lastH) return;
    lastY = y; lastH = H;
    for (const f of subs) f(y, H);
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => frame(false)); } }, { passive: true });
  let mq = 0, settle = null; // settle: Back puts the old spot back after each measure (below)
  const remeasure = () => { cancelAnimationFrame(mq); mq = requestAnimationFrame(() => { measures.forEach(f => f()); if (settle) settle(); frame(true); }); };
  addEventListener('resize', remeasure, { passive: true });
  addEventListener('load', remeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);

  /* ---------- arriving: a refresh starts at the top (nothing jumps while pictures settle);
     Back returns to where you were. The head script switched the browser's own restore off. ---------- */
  const yKey = 'aghaz-y:' + location.pathname;
  addEventListener('pagehide', () => { try { sessionStorage.setItem(yKey, String(Math.round(scrollY))); } catch (e) { /* private mode */ } });
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'back_forward') {
    let y0 = 0; try { y0 = +sessionStorage.getItem(yKey) || 0; } catch (e) { /* private mode */ }
    if (y0 > 0) {
      /* measures can still change heights a frame later (at times after load), and the browser's scroll anchoring
         moves the spot when they do: so the spot goes back after every measure, until the page has settled (1.5 s after
         load) or the visitor moves */
      let until = Infinity;
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, () => { settle = null; }, { once: true, passive: true }));
      addEventListener('load', () => { until = performance.now() + 1500; }, { once: true });
      settle = () => { if (performance.now() > until) settle = null; else if (Math.abs(scrollY - y0) > 2) scrollTo(0, y0); };
      scrollTo(0, y0);
    }
  }

  /* ---------- in-page links glide with the browser's own smooth scroll and move the focus too ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    const t = a && a.hash.length > 1 && document.getElementById(a.hash.slice(1));
    if (!t || e.defaultPrevented) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  });

  /* ---------- reveals: the one scroll clock (aghaz.css .rv): a block moves while its top goes from the foot of the
     screen to 70% of it (LEN: 30% of a screen, aghaz.css --rv-len). Here: what is on the screen as the page opens rises
     once with it (.rv-now), after Back it is simply in place (.rv-end); only blocks near the screen tick (.far); a block
     the page's end keeps below 70% gets a shorter window (--rv-len), so it still ends in place; .is-in starts a block's
     demo (the store builds, prices roll, lines draw) as it settles; and where the browser cannot tie animations to the
     scroll, the near blocks are moved from here on the same clock ---------- */
  const LEN = .3;
  const ease = t => 1 - (1 - t) * (1 - t) * (1 - t); // aghaz.css --rv-ease
  const rvs = $$('.rv');
  const sdv = !!(window.CSS && CSS.supports && CSS.supports('(animation-timeline: view()) and (animation-range: cover 0px cover 10px)'));
  if (calm || !IO) rvs.forEach(el => el.classList.add('is-in'));
  else {
    const back = !!(nav && nav.type === 'back_forward');
    rvs.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight && (r.width || r.height)) el.classList.add(back || r.bottom <= 0 ? 'rv-end' : 'rv-now');
    });
    // a sideways row (the price cards on phones) shows all its cards together, so a swipe never meets a blank slot
    const row = el => { const p = el.parentElement; return p && p.scrollWidth > p.clientWidth + 1 ? p : null; };
    // blocks that start on one line come up together too, so a stop there never leaves the row uneven
    const mates = el => { const r = row(el); return Array.from(el.parentElement.children).filter(c => c === el || (c.classList.contains('rv') && (r || c.offsetTop === el.offsetTop))); };
    const seen = new IntersectionObserver(es => {
      const up = new Set();
      es.forEach(en => { if (en.isIntersecting) mates(en.target).forEach(el => up.add(el)); });
      up.forEach(el => { el.classList.add('is-in'); seen.unobserve(el); });
    }, { rootMargin: '0px 0px -18% 0px', threshold: .06 });
    rvs.forEach(el => seen.observe(el));
    // the page's end: what is on the screen there starts too, even if it never gets above the line
    let maxY = 0, atEnd = false;
    subs.push((y, H) => {
      const end = y >= maxY - 2;
      if (end && !atEnd) rvs.forEach(el => { if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < H) { el.classList.add('is-in'); seen.unobserve(el); } });
      atEnd = end;
    });
    measures.push(() => {
      const H = innerHeight;
      maxY = Math.max(0, root.scrollHeight - H);
      rvs.forEach(el => {
        let t = 0;
        for (let n = el; n; n = n.offsetParent) t += n.offsetTop; // its place on the page, without the move itself
        el._top = t;
        const L = H - (t - maxY); // how far its top can still climb from the foot of the screen at the page's end
        const short = L < H * LEN - 1 && L > -H;
        if (short && L < 12) { el._len = 0; el.style.removeProperty('--rv-len'); if (!el._tail) { el._tail = 1; el.classList.add('rv-end'); } return; }
        if (el._tail) { el._tail = 0; el.classList.remove('rv-end'); }
        el._len = short ? L : 0;
        if (short) el.style.setProperty('--rv-len', L.toFixed(1) + 'px'); else el.style.removeProperty('--rv-len');
      });
    });
    // only what is near the screen ticks: the scroll-linked looks of far blocks rest in their final place (.far,
    // aghaz.css), the same thing they show once passed, and pick the look up again before they come back
    const live = new Set();
    // no scroll timelines (Firefox): the near blocks move from here, on the same clock and curve (a block reads its place
    // without its own move, el._ty)
    const move = (el, top, H) => {
      const p = clamp((H - top) / (el._len || H * LEN)), ty = (1 - ease(p)) * clamp(H * .05, 28, 56);
      if (el._p === p) return;
      el._p = p; el._ty = ty;
      el.style.translate = ty > .05 ? `0 ${ty.toFixed(2)}px` : '';
      if (el._wi) { const w = ease(clamp(p * 2)); el._wi.forEach(x => { x.style.transform = w < 1 ? `translate3d(0,${((1 - w) * 118).toFixed(1)}%,0)` : ''; }); }
    };
    const still = el => el.classList.contains('rv-now') || el.classList.contains('rv-end');
    const toggle = en => {
      const el = en.target;
      el.classList.toggle('far', !en.isIntersecting);
      if (en.isIntersecting) { live.add(el); if (!sdv && !still(el)) move(el, top(el), innerHeight); } // right away, also after a jump
      else if (live.delete(el) && !sdv) { el.style.translate = ''; (el._wi || []).forEach(w => { w.style.transform = ''; }); el._ty = 0; el._p = -1; }
    };
    const nearRv = new IntersectionObserver(es => es.forEach(toggle), { rootMargin: '-50% 0px 60% 0px' });
    rvs.forEach(el => nearRv.observe(el));
    const nearBig = new IntersectionObserver(es => es.forEach(en => en.target.classList.toggle('far', !en.isIntersecting)), { rootMargin: '60% 0px' });
    $$('.close, .ft5, [data-word]').forEach(el => nearBig.observe(el));
    // where a block is on the screen, as the browser's own clock sees it: its place in the page (what a moving parent,
    // like the footer's curtain, does is left out), and only inside a pinned scene its place on the screen
    const top = el => el._stk ? el.getBoundingClientRect().top - (el._ty || 0) : el._top - (root.scrollTop || scrollY);
    if (!sdv) {
      $$('.rvw').forEach(el => { el._wi = $$('.wi', el); });
      rvs.forEach(el => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === 'sticky') { el._stk = 1; break; } });
      subs.push((y, H) => {
        const at = [];
        live.forEach(el => { if (!still(el)) at.push([el, top(el)]); }); // all reads, then all writes
        at.forEach(([el, t]) => move(el, t, H));
      });
    }
  }

  if ('ResizeObserver' in window) {
    let bh = 0;
    new ResizeObserver(([en]) => { const h = Math.round(en.contentRect.height); if (h !== bh) { bh = h; remeasure(); } }).observe(document.body);
  }

  /* ---------- scenes: --p runs 0 to 1 while a section leaves the top (top), is pinned (pin) or passes the screen ---------- */
  const scenes = calm ? [] : $$('[data-scene]').map(el => ({ el, mode: el.dataset.scene, top: 0, h: 0, p: -1, live: true }));
  // where the browser ties CSS animations to the scroll, the scenes run there (aghaz.css) and --p is not written
  const sda = !!(window.CSS && CSS.supports && CSS.supports('(view-timeline: --scene block) and (animation-range: exit-crossing 0% exit-crossing 100%)'));
  if (scenes.length) {
    measures.push(() => scenes.forEach(s => { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.h = r.height; }));
    if (IO) {
      const io = new IntersectionObserver(es => es.forEach(en => {
        const s = scenes.find(x => x.el === en.target); if (!s) return;
        s.live = en.isIntersecting; s.el.classList.toggle('is-live', s.live);
        if (s.live) frame(true); // a jump (anchor, Back) must not leave a stale --p
      }), { rootMargin: '25% 0px' });
      scenes.forEach(s => io.observe(s.el));
    }
    subs.push((y, H) => {
      for (const s of scenes) {
        if (!s.live && s.p >= 0) continue;
        let p;
        if (s.mode === 'top') p = (y - s.top) / Math.max(1, s.h); // while the hero leaves the screen (CSS exit-crossing)
        else if (s.mode === 'pin' && s.h - H >= 60) p = (y - s.top) / (s.h - H); // CSS contain
        else if (s.mode === 'pin') p = (y + H - s.top) / (H * .95);
        else if (s.mode === 'entry') p = (y + H - s.top) / Math.max(1, Math.min(s.h, H)); // while it comes in from the bottom (CSS entry: its height, or the screen's when it is taller)
        else if (s.mode === 'clock') p = (y + H - s.top) / (H * LEN); // the one clock (reveals): its top from the foot of the screen to 70%
        else p = (y + H - s.top) / (s.h + H); // CSS cover
        p = clamp(p);
        if (Math.abs(p - s.p) < .0004) continue;
        s.p = p;
        if (sda) continue;
        s.el.style.setProperty('--p', p.toFixed(4));
        if (s.mode === 'clock') s.el.style.setProperty('--pc', clamp((y + H - s.top) / (s.h + H)).toFixed(4)); // and while it crosses the screen
      }
    });
  }

  /* ---------- the phone's browser bar takes the colour of the section under it ---------- */
  const meta = $('meta[name="theme-color"]'), tcs = $$('[data-tc]');
  if (meta && tcs.length && IO) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) meta.content = en.target.dataset.tc;
    }), { rootMargin: '0px 0px -94% 0px' });
    tcs.forEach(el => io.observe(el));
  }
  /* ---------- the page's scrollbar on screens with a mouse: the browser's own bar is hidden (aghaz.css, html.has-sb)
     and a slim thumb floats at the right edge, dark on light grounds and light on the navy ones, so no strip of one
     colour runs down past sections of another. Drag it, or click the edge to go to that spot ---------- */
  if (fine) {
    const bar = document.createElement('div'), th = document.createElement('i');
    bar.className = 'sb'; th.className = 'sb__t'; bar.setAttribute('aria-hidden', 'true'); bar.appendChild(th);
    document.body.appendChild(bar); root.classList.add('has-sb');
    const dark = c => { const m = (c || '').match(/[\d.]+/g); if (!m || (m.length > 3 && +m[3] < .5)) return false; return .2126 * m[0] + .7152 * m[1] + .0722 * m[2] < 90; };
    let max = 1, room = 1, h = 40, grounds = [], drag = null;
    const place = y => {
      const t = 4 + clamp(y / max) * room;
      th.style.transform = `translate3d(0,${t.toFixed(1)}px,0)`;
      const mid = y + t + h / 2; // the thumb's middle, on the page
      bar.classList.toggle('is-light', grounds.some(g => mid >= g[0] && mid < g[1]));
    };
    measures.push(() => {
      const H = innerHeight, S = root.scrollHeight;
      bar.hidden = S <= H + 1;
      max = Math.max(1, S - H);
      h = Math.max(40, Math.round(H * (H - 8) / S));
      room = Math.max(1, H - 8 - h);
      th.style.height = h + 'px';
      // the navy grounds at the right edge: a section's own colour, or a full-width layer behind it (the hero)
      grounds = [];
      tcs.forEach(el => {
        const r = el.getBoundingClientRect(), y0 = r.top + scrollY;
        if (dark(getComputedStyle(el).backgroundColor)) { grounds.push([y0, y0 + r.height]); return; }
        const b = getComputedStyle(el, '::before');
        if (b.content !== 'none' && dark(b.backgroundColor) && (parseFloat(b.right) || 0) < 4) grounds.push([y0 + (parseFloat(b.top) || 0), y0 + r.height - (parseFloat(b.bottom) || 0)]);
      });
      place(scrollY);
    });
    subs.push(y => place(y));
    th.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); th.setPointerCapture(e.pointerId);
      drag = { y: e.clientY, s: scrollY }; bar.classList.add('is-drag'); root.classList.add('is-sbdrag');
    });
    th.addEventListener('pointermove', e => { if (drag) scrollTo({ top: drag.s + (e.clientY - drag.y) * max / room, behavior: 'instant' }); });
    const end = () => { drag = null; bar.classList.remove('is-drag'); root.classList.remove('is-sbdrag'); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => th.addEventListener(t, end));
    bar.addEventListener('pointerdown', e => {
      if (e.target !== bar || e.button) return;
      scrollTo({ top: clamp((e.clientY - 4 - h / 2) / room) * max, behavior: calm ? 'instant' : 'smooth' });
    });
  }

  /* ---------- moving rows and the hero's order loop rest while off screen ---------- */
  if (IO) {
    const rest = new IntersectionObserver(es => es.forEach(en => en.target.classList.toggle('is-off', !en.isIntersecting)));
    $$('[data-mq], [data-rest]').forEach(m => rest.observe(m));
  }

  /* ---------- while the page moves, the hero's order loop and live dot hold still (CSS .is-moving): each running loop
     costs a little every frame, and the scroll comes first. They go on 0.2 s after the page rests. The class sits on the
     two holders only, so a scroll's start and end restyle just them, not the page ---------- */
  const holds = calm ? [] : $$('.hero__stage, .pill');
  if (holds.length) {
    let movT = 0;
    addEventListener('scroll', () => {
      if (movT) clearTimeout(movT); else holds.forEach(el => el.classList.add('is-moving'));
      movT = setTimeout(() => { movT = 0; holds.forEach(el => el.classList.remove('is-moving')); }, 200);
    }, { passive: true });
  }

  /* ---------- desktop: main buttons lean towards the pointer ---------- */
  if (fine && !calm) $$('[data-magnet]').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', clamp((e.clientX - r.left - r.width / 2) * .16, -6, 6).toFixed(1) + 'px');
      b.style.setProperty('--my', clamp((e.clientY - r.top - r.height / 2) * .24, -6, 6).toFixed(1) + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
  });

  measures.forEach(f => f());
  frame(true);
  root.classList.add('is-ready');
  window.AghazMotion = { $, $$, calm, fine, small, clamp, IO, subs, measures, remeasure, frame, scenes, sda };
})();

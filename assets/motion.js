/* Aghaz Home: the motion layer. Plain JS, no libraries, the browser's own scroll (no smooth-scroll script). One scroll
   frame for everything, scroll scenes (--p from 0 to 1 where the browser cannot tie animations to the scroll itself),
   reveals, the curtain footer, the browser-bar colour, loops that rest off screen and buttons that lean to the pointer.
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
      root.classList.add('is-restore'); // lay out the skipped sections first, so the old spot is exact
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

  /* ---------- reveals: blocks fade up, headline words rise out of their masks (once) ---------- */
  const rvs = $$('.rv');
  if (calm || !IO) rvs.forEach(el => el.classList.add('is-in'));
  else {
    // a sideways row (the price cards on phones) shows all its cards together, so a swipe never meets a blank slot
    const row = el => { const p = el.parentElement; return p && p.scrollWidth > p.clientWidth + 1 ? p : null; };
    const seen = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      const r = row(en.target);
      (r ? Array.from(r.children).filter(c => c.classList.contains('rv')) : [en.target])
        .forEach(el => { el.classList.add('is-in'); seen.unobserve(el); });
    }), { rootMargin: '0px 0px -4% 0px', threshold: .06 });
    rvs.forEach(el => seen.observe(el));
  }

  /* ---------- curtain: on desktop the page lifts off the footer when the footer fits the screen. The big Aghaz mark
     gives way (down to 55% of its width) so the footer fits; on a short screen it keeps its size and the footer simply
     follows the page ---------- */
  const foot = $('[data-foot]'), curtain = $('[data-curtain]'), mark = foot && $('[data-bigmark]', foot);
  const curtained = () => !!(curtain && curtain.classList.contains('is-on'));
  if (curtain && foot) {
    measures.unshift(() => {
      const room = innerHeight - 40;
      if (mark) mark.style.removeProperty('--mw');
      let fh = foot.offsetHeight;
      if (mark && !small.matches && fh >= room) {
        const mw = mark.offsetWidth, mh = mark.offsetHeight, need = fh - room + 2;
        if (mh > 0 && need < mh * .45) { mark.style.setProperty('--mw', Math.floor(mw * (1 - need / mh)) + 'px'); fh = foot.offsetHeight; }
      }
      const on = !small.matches && fh < room;
      curtain.classList.toggle('is-on', on); foot.classList.toggle('is-curtain', on);
      curtain.style.height = on ? fh + 'px' : '';
    });
    if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(foot);
  }

  /* ---------- the footer: its words rise once it shows (as the page lifts, when curtained) and the big mark once a
     third of it shows; its film plays only while the footer shows ---------- */
  if (foot) {
    const vid = $('[data-bgvid]', foot), big = mark && mark.parentElement;
    let fSeen = false, cSeen = false, bSeen = false;
    const fsync = () => {
      const cur = curtained(), on = cur ? cSeen : fSeen;
      if (on) foot.classList.add('is-in');
      if (big && (cur ? cSeen : bSeen)) big.classList.add('is-in');
      if (!vid || calm) return;
      if (on) { if (vid.preload !== 'auto') vid.preload = 'auto'; const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {}); }
      else if (!vid.paused) vid.pause();
    };
    if (calm || !IO) { foot.classList.add('is-in'); if (big) big.classList.add('is-in'); }
    if (IO) {
      const fio = new IntersectionObserver(es => {
        es.forEach(en => {
          if (en.target === foot) fSeen = en.isIntersecting;
          else if (en.target === big) bSeen = en.intersectionRatio >= .33;
          else cSeen = en.isIntersecting;
        });
        fsync();
      }, { rootMargin: '0px 0px -8% 0px', threshold: [0, .33] });
      fio.observe(foot); if (curtain) fio.observe(curtain); if (big) fio.observe(big);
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
        else p = (y + H - s.top) / (s.h + H); // CSS cover
        p = clamp(p);
        if (Math.abs(p - s.p) < .0004) continue;
        s.p = p;
        if (!sda) s.el.style.setProperty('--p', p.toFixed(4));
      }
    });
  }

  /* ---------- the phone's browser bar takes the colour of the section under it ---------- */
  const meta = $('meta[name="theme-color"]'), tcs = $$('[data-tc]');
  if (meta && tcs.length && IO) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting && !(en.target === foot && curtained())) meta.content = en.target.dataset.tc;
    }), { rootMargin: '0px 0px -94% 0px' });
    tcs.forEach(el => io.observe(el));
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

  /* ---------- photos fade in as they arrive ---------- */
  if (!calm) $$('main picture img[loading="lazy"]').forEach(im => {
    if (im.complete && im.naturalWidth) return;
    im.style.opacity = '0';
    const done = () => { im.style.opacity = ''; if (im.animate) im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.2,.7,.2,1)' }); };
    im.addEventListener('load', done, { once: true });
    im.addEventListener('error', () => { im.style.opacity = ''; }, { once: true });
  });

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

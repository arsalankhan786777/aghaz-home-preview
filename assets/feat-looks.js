/* Aghaz Home: the 5 looks of the features section (feat-1..5.html, _source/feat_looks.py). Every look holds the live
   demos of aghaz.css; the look decides which one plays (data-play="own": home.js leaves them alone and lends
   AghazDemos.set to start and rest one). A demo plays only while its look shows it and the page rests on it.
   1 App tour and 4 Orbit move on by themselves (a CSS line or ring fills, its end opens the next) until a pick;
   2 Scroll story opens the step in the middle of the screen; 3 Panels opens the one under the mouse or tapped;
   5 Big list shows the demo of the name under the mouse, gliding with it. With less motion nothing moves by itself;
   without JS every feature shows with its demo (feat-looks.css). Builds on window.AghazMotion (motion.js). */
(() => {
  'use strict';
  const M = window.AghazMotion, D = window.AghazDemos;
  const box = document.querySelector('.xf [data-x]');
  if (!M || !D || !box) return;
  const { $, $$, calm, fine, clamp, IO } = M;
  const kind = box.dataset.x;

  /* at rest = 3 frames in a row with no scroll and at least 60 ms since the last one (as home.js: a timer alone took a
     slow phone's long frame for a rest). Demos start only then: while the page moves, the scroll comes first */
  const rest = (() => {
    const fns = new Set();
    let raf = 0, quiet = 0, last = 0;
    const tick = () => { raf = 0; if (++quiet >= 3 && performance.now() - last >= 60) fns.forEach(f => f()); else raf = requestAnimationFrame(tick); };
    const now = () => { quiet = 0; if (!raf) raf = requestAnimationFrame(tick); };
    addEventListener('scroll', () => { last = performance.now(); now(); }, { passive: true });
    return { on: f => fns.add(f), now };
  })();

  /* seen: enough of it is on screen (a share of it, or most of the screen when it is tall) and the page at rest */
  const watch = (el, cb, ratio = .45) => {
    let on = false, want = false;
    const put = v => { if (v !== on) { on = v; cb(v); } };
    if (!IO) { put(true); return; }
    rest.on(() => { if (want) put(true); });
    new IntersectionObserver(([en]) => {
      want = en.isIntersecting && (en.intersectionRatio >= ratio || en.intersectionRect.height >= innerHeight * .55);
      if (want) rest.now(); else put(false);
    }, { threshold: [0, .1, .2, .3, ratio, .6, .8, 1] }).observe(el);
  };

  /* tabs that move on by themselves: while .is-auto a CSS line (or ring) fills under the open tab and its end opens
     the next. A pick (click, arrow keys) stops that for good; the mouse over the look, or focus in it, holds it, and
     so does leaving the screen */
  const tabset = (root, tabs, panes, dms, anim, onShow) => {
    let cur = Math.max(0, tabs.findIndex(t => t.getAttribute('aria-selected') === 'true')), seen = false;
    const show = (k, focus) => {
      if (k !== cur) {
        tabs[cur].setAttribute('aria-selected', 'false'); tabs[cur].tabIndex = -1;
        panes[cur].classList.remove('is-open'); D.set(dms[cur], false);
        cur = k;
        tabs[k].setAttribute('aria-selected', 'true'); tabs[k].removeAttribute('tabindex');
        panes[k].classList.add('is-open'); if (seen) D.set(dms[k], true);
        if (onShow) onShow(k);
      }
      if (focus) tabs[k].focus();
    };
    const stop = () => root.classList.remove('is-auto');
    tabs.forEach((t, k) => t.addEventListener('click', () => { stop(); show(k); }));
    root.addEventListener('keydown', e => {
      const k = tabs.indexOf(document.activeElement); if (k < 0) return;
      const n = tabs.length, step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      const to = step ? (k + step + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
      if (to < 0) return;
      e.preventDefault(); stop(); show(to, true);
    });
    root.addEventListener('animationend', e => {
      if (e.animationName === anim && root.classList.contains('is-auto')) show((cur + 1) % tabs.length);
    });
    if (!calm) root.classList.add('is-auto');
    const hold = v => root.classList.toggle('is-held', v);
    root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold(true); });
    root.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hold(false); });
    root.addEventListener('focusin', () => hold(true));
    root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) hold(false); });
    watch(root, v => { seen = v; root.classList.toggle('is-seen', v); D.set(dms[cur], v); }, .4);
  };

  /* the phone layouts, where every feature keeps its own demo: one plays at a time, the one nearest the middle of the
     screen with at least half of it in view, picked when the page rests. While it moves, the playing one only stops
     once it has left the screen */
  const each = (box, dms, active) => {
    let cur = null;
    const put = d => { if (d === cur) return; if (cur) D.set(cur, false); cur = d; if (d) D.set(d, true); };
    const pick = () => {
      if (!active()) return;
      const b = box.getBoundingClientRect();
      if (b.bottom < 0 || b.top > innerHeight) { put(null); return; }
      let best = null, bd = Infinity;
      for (const d of dms) {
        const r = d.getBoundingClientRect(), seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
        const far = Math.abs(r.top + r.height / 2 - innerHeight / 2);
        if (seen >= r.height * .5 && far < bd) { bd = far; best = d; }
      }
      put(best);
    };
    rest.on(pick);
    addEventListener('resize', rest.now);
    if (IO) {
      const gone = new IntersectionObserver(es => es.forEach(en => { if (active() && en.target === cur && !en.isIntersecting) put(null); }));
      dms.forEach(d => gone.observe(d));
    }
    return { again() { cur = null; rest.now(); } }; // after a layout change (the caller has rested every demo)
  };

  /* ---------- 1 App tour ---------- */
  if (kind === 'tour') {
    const side = $('.xt__side', box), tabs = $$('.xt__tab', box), panes = $$('.xt__pane', box);
    const wide = matchMedia('(min-width: 1024px)');
    const orient = () => side.setAttribute('aria-orientation', wide.matches ? 'vertical' : 'horizontal');
    orient(); wide.addEventListener('change', orient);
    // on phones the tabs are a sideways row: the open one is kept in view (the row moves, never the page)
    tabset(box, tabs, panes, panes.map(p => $('.xd', p)), 'xt-fill', k => {
      if (side.scrollWidth <= side.clientWidth + 2) return;
      const t = tabs[k];
      side.scrollTo({ left: t.offsetLeft - (side.clientWidth - t.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 2 Scroll story ---------- */
  if (kind === 'story') {
    const steps = $$('.xs__step', box), frame = $('.xs__frame', box), dots = $$('.xs__dots i', box);
    const dms = steps.map(s => $('.xd', s)), homes = steps.map(s => $('.xs__dm', s));
    const wide = matchMedia('(min-width: 1024px)');
    let cur = 0, seen = false, mode = '';
    const pick = k => {
      if (k === cur || k < 0) return;
      steps[cur].classList.remove('is-on'); dots[cur].classList.remove('is-on'); dms[cur].classList.remove('is-shown');
      if (mode === 'wide') D.set(dms[cur], false);
      cur = k;
      steps[k].classList.add('is-on'); dots[k].classList.add('is-on'); dms[k].classList.add('is-shown');
      if (mode === 'wide' && seen) D.set(dms[k], true);
    };
    // wide: the step crossing the middle of the screen is the open one
    if (IO) {
      const mid = new IntersectionObserver(es => {
        if (mode !== 'wide') return;
        const hit = es.filter(en => en.isIntersecting).pop();
        if (hit) pick(steps.indexOf(hit.target));
      }, { rootMargin: '-48% 0px -48% 0px' });
      steps.forEach(s => mid.observe(s));
    }
    const narrow = each(box, dms, () => mode === 'narrow');
    const place = () => {
      const m = wide.matches ? 'wide' : 'narrow';
      if (m === mode) return;
      mode = m;
      dms.forEach((d, k) => { D.set(d, false); (m === 'wide' ? frame : homes[k]).appendChild(d); });
      box.classList.toggle('is-wide', m === 'wide');
      dms[cur].classList.add('is-shown');
      if (m === 'wide') { if (seen) D.set(dms[cur], true); } else narrow.again();
    };
    watch(frame, v => { seen = v; if (mode === 'wide') D.set(dms[cur], v); }, .5);
    place(); wide.addEventListener('change', place);
  }

  /* ---------- 3 Panels ---------- */
  if (kind === 'panels') {
    const ps = $$('.xp__p', box), tabs = ps.map(p => $('.xp__tab', p)), dms = ps.map(p => $('.xd', p));
    const row = matchMedia('(min-width: 1100px)');
    let cur = 0, seen = false, t = 0, pt = 0;
    const open = k => {
      if (k === cur) return;
      if (cur >= 0) { ps[cur].classList.remove('is-open'); tabs[cur].setAttribute('aria-expanded', 'false'); D.set(dms[cur], false); }
      cur = k; clearTimeout(t);
      if (k < 0) return;
      ps[k].classList.add('is-open'); tabs[k].setAttribute('aria-expanded', 'true');
      // the demo starts once the panel has opened, so it is seen from its first frame
      t = setTimeout(() => { if (cur === k && seen) D.set(dms[k], true); }, calm ? 0 : 420);
    };
    // a click opens it; on the list (tablets, phones) a tap on the open one closes it
    tabs.forEach((b, k) => b.addEventListener('click', () => open(k === cur && !row.matches ? -1 : k)));
    // with a mouse the panel under it opens (after a short pause, so sweeping across does not open them all)
    if (fine) {
      ps.forEach((p, k) => p.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' || !row.matches) return;
        clearTimeout(pt); pt = setTimeout(() => open(k), 90);
      }));
      box.addEventListener('pointerleave', () => clearTimeout(pt));
    }
    row.addEventListener('change', () => { if (row.matches && cur < 0) open(0); });
    watch(box, v => { seen = v; clearTimeout(t); if (cur >= 0) D.set(dms[cur], v); }, .4);
  }

  /* ---------- 4 Orbit ---------- */
  if (kind === 'orbit') {
    const tabs = $$('.xo__n', box), cards = $$('.xo__card', box);
    tabset(box, tabs, cards, cards.map(c => $('.xd', c)), 'xo-rl'); // the left half ring ends last
  }

  /* ---------- 5 Big list ---------- */
  if (kind === 'big') {
    const rows = $$('.xb__row', box), dms = rows.map(r => $('.xd', r)), list = $('.xb__list', box);
    const floatQ = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
    let cur = 0, seen = false, mode = '', y = 0, ty = 0, raf = 0, ch = 420;
    // the card glides to the pointer's height (eased) and leans a little while it moves. Only the open card is moved,
    // by its own translate and rotate (a custom property on the list would restyle every row each frame)
    const pos = (d, r = 0) => { d.style.translate = `0 ${y.toFixed(1)}px`; d.style.rotate = `${r.toFixed(2)}deg`; };
    const tick = () => {
      raf = 0;
      const d = ty - y;
      y = calm ? ty : y + d * .16;
      const more = Math.abs(ty - y) > .4;
      pos(dms[cur], more && !calm ? clamp(d * .015, -2.5, 2.5) : 0);
      if (more) raf = requestAnimationFrame(tick);
    };
    const aim = mid => { ty = clamp(mid - ch / 2, 0, Math.max(0, list.offsetHeight - ch)); if (!raf) raf = requestAnimationFrame(tick); };
    const pick = k => {
      if (k === cur) return;
      rows[cur].classList.remove('is-on'); if (mode === 'float') D.set(dms[cur], false);
      cur = k;
      if (mode === 'float') pos(dms[k]); // the new card shows where the last one was
      rows[k].classList.add('is-on'); if (mode === 'float' && seen) D.set(dms[k], true);
    };
    // the row at a height on the list (the mouse's, or the middle of the screen while the page scrolls under a
    // mouse that is elsewhere): it opens and the card goes there
    let hov = false, py = 0, sf = 0;
    const at = cy => {
      const top = list.getBoundingClientRect().top, v = cy - top;
      const k = rows.findIndex(r => v >= r.offsetTop && v < r.offsetTop + r.offsetHeight);
      if (k >= 0) pick(k);
      aim(v);
    };
    rows.forEach((r, k) => {
      $('.xb__a', r).addEventListener('focus', () => { if (mode === 'float') { pick(k); aim(r.offsetTop + r.offsetHeight / 2); } });
    });
    list.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hov = true; box.classList.add('is-hover'); } });
    list.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hov = false; box.classList.remove('is-hover'); } });
    list.addEventListener('pointermove', e => {
      if (mode !== 'float' || e.pointerType !== 'mouse') return;
      py = e.clientY; at(py);
    });
    const follow = () => {
      const r = list.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) at(hov ? py : innerHeight / 2);
    };
    addEventListener('scroll', () => {
      if (mode !== 'float' || sf) return;
      sf = requestAnimationFrame(() => { sf = 0; follow(); });
    }, { passive: true });
    const narrow = each(box, dms, () => mode === 'list');
    const place = () => {
      const m = floatQ.matches ? 'float' : 'list';
      if (m === mode) return;
      mode = m;
      dms.forEach(d => { D.set(d, false); d.style.translate = d.style.rotate = ''; });
      box.classList.toggle('is-float', m === 'float');
      if (m === 'float') {
        ch = dms[cur].offsetHeight || 420;
        y = ty = clamp(rows[cur].offsetTop + rows[cur].offsetHeight / 2 - ch / 2, 0, Math.max(0, list.offsetHeight - ch));
        pos(dms[cur]);
        follow();
        if (seen) D.set(dms[cur], true);
      } else narrow.again();
    };
    watch(list, v => { seen = v; if (mode === 'float') D.set(dms[cur], v); }, .3);
    place(); floatQ.addEventListener('change', place);
  }
})();

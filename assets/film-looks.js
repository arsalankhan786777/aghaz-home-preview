/* Aghaz Home: the 5 looks of the video section (video-1..5.html, _source/film_looks.py). One small player per look
   (the Home film's controls: seek line, time, sound, play), the scroll scenes (--p where the browser cannot tie the
   animations to the scroll) and each look's own parts. Builds on window.AghazMotion (motion.js). */
(() => {
  'use strict';
  const M = window.AghazMotion;
  if (!M || !document.querySelector('.fl')) return;
  const { $, $$, calm, fine, clamp, IO, subs, measures } = M;
  const sda = !!(window.CSS && CSS.supports && CSS.supports('(animation-timeline: view()) and (animation-range: contain 0% contain 100%)'));
  const wideQ = matchMedia('(min-width: 900px) and (min-aspect-ratio: 4/3)');
  const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

  /* ---------- the player: plays muted while its look allows it (allow), rests otherwise. Play/pause pauses it for
     good (or plays it again); sound on starts it again from its first frame. The seek line takes a click, a drag,
     arrow keys (5 s), Page Up/Down (10 s), Home and End. With less motion it waits for the button ---------- */
  const player = (host, v, o = {}) => {
    const fb = $('[data-p-play]', host), vb = $('[data-p-vol]', host), sk = $('[data-p-seek]', host);
    const fill = $('.flp__fill', sk), load = $('.flp__load', sk), tip = $('.flp__tip', sk);
    const nowT = $('[data-p-now]', host), durT = $('[data-p-dur]', host);
    let mine = calm ? 'off' : '', may = false, hot = false, sw = 0, drag = false, dragT = 0, sec = -1, raf = 0, sq = 0;
    const dur = () => (isFinite(v.duration) ? v.duration : 0);
    const meta = () => { if (v.preload === 'none') v.preload = 'metadata'; };
    const vlook = () => {
      const on = !v.muted;
      host.classList.toggle('is-sound', on);
      vb.setAttribute('aria-pressed', String(on)); vb.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    };
    const play = () => {
      if (v.preload !== 'auto') v.preload = 'auto';
      const pr = v.play();
      if (pr && pr.catch) pr.catch(() => { if (!v.muted) { v.muted = true; vlook(); const p2 = v.play(); if (p2 && p2.catch) p2.catch(() => {}); } });
    };
    const sync = () => { if (may && mine !== 'off') play(); else if (!v.paused) v.pause(); };
    const paint = () => {
      const d = dur(), t = drag ? dragT : v.currentTime, f = d ? clamp(t / d) : 0;
      fill.style.setProperty('--s', f.toFixed(4));
      sk.style.setProperty('--kx', (f * sw).toFixed(1) + 'px');
      const n = Math.floor(t);
      if (n !== sec) {
        sec = n; nowT.textContent = fmt(t);
        sk.setAttribute('aria-valuenow', String(n)); sk.setAttribute('aria-valuetext', fmt(t) + ' of ' + fmt(d));
      }
      if (o.time) o.time(t, d);
    };
    // every frame while the pointer is on it (or the look wants it smooth); otherwise with the browser's time updates
    const loop = () => {
      cancelAnimationFrame(raf); raf = 0;
      if ((hot || drag || (o.smooth && may)) && !v.paused) { const step = () => { paint(); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
    };
    const look = () => {
      const on = !v.paused;
      host.classList.toggle('is-playing', on);
      if (o.root) o.root.classList.toggle('is-playing', on);
      fb.setAttribute('aria-label', on ? 'Pause video' : 'Play video');
      loop();
    };
    const measure = () => { sw = sk.offsetWidth; };
    measures.push(measure);
    v.addEventListener('play', look); v.addEventListener('pause', look);
    v.addEventListener('timeupdate', () => { if (!raf) paint(); });
    v.addEventListener('seeked', () => { if (!raf) paint(); });
    v.addEventListener('volumechange', vlook);
    const dsync = () => { const d = dur(); durT.textContent = fmt(d); sk.setAttribute('aria-valuemax', String(Math.floor(d))); sec = -1; paint(); };
    v.addEventListener('loadedmetadata', dsync); v.addEventListener('durationchange', dsync);
    v.addEventListener('progress', () => {
      const d = dur(), b = v.buffered;
      if (d && b.length) load.style.setProperty('--s', clamp(b.end(b.length - 1) / d).toFixed(3));
    });
    const toggle = () => { mine = v.paused ? 'on' : 'off'; if (mine === 'on') may = true; sync(); };
    fb.addEventListener('click', e => { e.stopPropagation(); toggle(); });
    vb.addEventListener('click', e => {
      e.stopPropagation();
      if (v.muted) {
        v.muted = false; mine = 'on'; may = true;
        try { v.currentTime = 0; } catch (x) { /* not loaded yet: it starts at 0 anyway */ }
        sec = -1; play();
      } else v.muted = true;
      vlook();
    });
    const warm = on => { hot = on; host.classList.toggle('is-hot', on); if (on) { meta(); measure(); } loop(); };
    host.addEventListener('pointerenter', () => warm(true));
    host.addEventListener('pointerleave', () => warm(false));
    host.addEventListener('focusin', () => warm(true));
    host.addEventListener('focusout', e => { if (!host.contains(e.relatedTarget)) warm(false); });
    // a click on the picture itself plays or pauses it, like a video player
    if (fine && !o.noClick) host.addEventListener('click', e => { if (!e.target.closest('.flp__ui, a, button')) toggle(); });
    const seekTo = t => {
      const d = dur(); if (!d) return;
      try { v.currentTime = Math.min(Math.max(0, t), d - .05); } catch (x) { /* not seekable yet */ }
      paint();
    };
    const at = e => { const r = sk.getBoundingClientRect(); return clamp((e.clientX - r.left) / Math.max(1, r.width)); };
    const tipAt = f => { tip.textContent = fmt(f * dur()); sk.style.setProperty('--tx', (f * sw).toFixed(1) + 'px'); };
    const seekQ = () => { if (!sq) sq = requestAnimationFrame(() => { sq = 0; seekTo(dragT); }); };
    sk.addEventListener('pointermove', e => { const f = at(e); tipAt(f); if (drag) { dragT = f * dur(); paint(); seekQ(); } });
    sk.addEventListener('pointerdown', e => {
      if (e.button) return;
      meta(); measure();
      drag = true; sk.classList.add('is-drag');
      try { sk.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ }
      const f = at(e); dragT = f * dur(); tipAt(f); paint(); seekQ(); loop();
      sk.focus({ preventScroll: true });
      e.preventDefault(); e.stopPropagation();
    });
    sk.addEventListener('click', e => e.stopPropagation());
    const end = () => { if (!drag) return; drag = false; sk.classList.remove('is-drag'); seekTo(dragT); loop(); };
    sk.addEventListener('pointerup', end); sk.addEventListener('pointercancel', end); sk.addEventListener('lostpointercapture', end);
    sk.addEventListener('keydown', e => {
      const d = dur(), t = v.currentTime, k = e.key;
      const n = k === 'ArrowRight' || k === 'ArrowUp' ? t + 5 : k === 'ArrowLeft' || k === 'ArrowDown' ? t - 5
        : k === 'PageUp' ? t + 10 : k === 'PageDown' ? t - 10 : k === 'Home' ? 0 : k === 'End' ? d : null;
      if (n === null) return;
      e.preventDefault(); meta(); seekTo(n);
    });
    // it starts loading a little before it comes up the page, so the first play does not hold a frame
    if (IO) new IntersectionObserver(([en]) => { if (en.isIntersecting && mine !== 'off' && v.preload !== 'auto') v.preload = 'auto'; }, { rootMargin: '60% 0px' }).observe(o.near || host);
    return {
      allow(x) { if (x !== may) { may = x; sync(); loop(); } },
      toggle,
      // the theatre: from the first frame, with sound
      start() { v.muted = false; mine = 'on'; may = true; try { v.currentTime = 0; } catch (x) { /* starts at 0 */ } sec = -1; play(); vlook(); },
      mute() { if (!v.muted) { v.muted = true; vlook(); } },
      jump(t) { meta(); mine = 'on'; may = true; if (dur()) seekTo(t); else v.addEventListener('loadedmetadata', () => seekTo(t), { once: true }); play(); },
      measure
    };
  };

  /* ---------- a scroll scene: p runs 0 to 1 while the section is held (wide screens) or while it comes up to the
     middle of the screen (small screens). Where the browser ties the CSS to the scroll, --p is not written ---------- */
  const scene = el => {
    const s = { el, p: -1, wide: false, top: 0, h: 0, on: [] };
    measures.push(() => { s.wide = wideQ.matches && !calm; const r = el.getBoundingClientRect(); s.top = r.top + scrollY; s.h = r.height; s.p = -1; });
    subs.push((y, H) => {
      let p = s.wide ? (y - s.top) / Math.max(1, s.h - H) : (y + H - s.top) / Math.max(1, H / 2 + s.h / 2);
      p = clamp(p);
      if (Math.abs(p - s.p) < .0004) return;
      s.p = p;
      if (!sda && !calm) el.style.setProperty('--p', p.toFixed(4));
      s.on.forEach(f => f(p));
    });
    return s;
  };
  const seen = (el, f, th = .25) => {
    if (!IO) { f(true); return; }
    new IntersectionObserver(([en]) => f(en.intersectionRatio >= th && en.isIntersecting), { threshold: [0, th] }).observe(el);
  };

  /* ---------- 1 Laptop ---------- */
  const lap = $('.lap');
  if (lap) {
    const tgt = $('.lap__tgt', lap), pin = $('.lap__pin', lap), ui = $('.lap__ui', lap), v = $('video', lap);
    const P = player(ui, v, { near: lap });
    let vis = false, p = calm ? 1 : 0, open = null, wide = false;
    const gate = () => {
      const o = calm || p >= (wide ? .88 : .8);
      if (o !== open) { open = o; lap.classList.toggle('is-open', o); }
      P.allow(vis && p >= (wide ? .28 : .55));
    };
    measures.push(() => {
      wide = wideQ.matches && !calm;
      const t = tgt.getBoundingClientRect(), H = innerHeight;
      const A = wide ? clamp(t.width / Math.max(1, t.height), 1.45, 2.4) : 16 / 9, sh = 972 / A;
      // the deck and its front edge reach below the hinge (the camera looks down a little: perspective 3000px from
      // 11% above the lid)
      const Hl = 38 + sh, D = .95 * Hl, PP = 3000, Oy = -.11 * Hl;
      const drop = (Hl - Oy) * (D / (PP - D)) + 16 * PP / (PP - D);
      const up = 14 + sh / 2, down = sh / 2 + 24 + drop, mid = (down - up) / 2;
      let lk, lz = 1, ly;
      if (wide) {
        lz = Math.max(t.width / 972, t.height / sh);
        lk = Math.min(.6 * lz, (H - 112) / (up + down));
        ly = 37 - mid * lk; // the laptop's middle between the header and the foot of the screen
      } else {
        lk = Math.min(t.width / 1200, 1);
        ly = -mid * lk;
        pin.style.setProperty('--lph', ((up + down) * lk + 40).toFixed(1) + 'px');
      }
      lap.style.setProperty('--sh', sh.toFixed(1) + 'px');
      lap.style.setProperty('--lk', lk.toFixed(4));
      lap.style.setProperty('--lz', lz.toFixed(4));
      lap.style.setProperty('--ly', ly.toFixed(1) + 'px');
      // closed, it lies from the hinge towards you: that slab starts in the middle of the screen
      lap.style.setProperty('--ly0', (37 - (24 + sh / 2 + drop / 2) * lk).toFixed(1) + 'px');
      gate();
    });
    if (!calm) scene(lap).on.push(x => { p = x; gate(); });
    seen(pin, x => { vis = x; gate(); }, .2);
  }

  /* ---------- 2 Phone turn ---------- */
  const pht = $('.pht');
  if (pht) {
    const stage = $('.pht__stage', pht), ui = $('.pht__ui', pht), v = $('video', pht), notes = $$('.fln', pht);
    const ts = notes.map(n => +n.dataset.t);
    let vis = false, p = 0, open = null, wide = false, last = -2;
    const P = player(ui, v, {
      near: pht,
      // with less motion the notes stay as the whole journey (below): they do not follow the film (Safari loads the
      // film's first frame even with preload none, and its time 0 would clear them)
      time: calm ? null : t => {
        let k = -1;
        for (let i = 0; i < ts.length; i++) if (t >= ts[i]) k = i;
        if (k === last) return;
        last = k;
        notes.forEach((n, i) => { n.classList.toggle('is-on', i <= k); n.classList.toggle('is-now', i === k); });
      }
    });
    const gate = () => {
      const o = !wide || p >= .88;
      if (o !== open) { open = o; pht.classList.toggle('is-open', o); }
      P.allow(vis);
    };
    measures.push(() => {
      wide = wideQ.matches && !calm;
      const W = stage.clientWidth;
      let L, S, s0, s1 = 1, rs;
      if (wide) {
        const H = stage.clientHeight;
        L = W; S = H; s0 = .8 * H / W; s1 = .62;
        rs = parseFloat(getComputedStyle(stage).borderTopLeftRadius) || 40;
      } else {
        S = Math.min(.68 * W, 300); L = S * 1.95; s0 = 1; rs = 30;
        pht.style.setProperty('--sth', (L + 56).toFixed(0) + 'px');
      }
      const st = pht.style;
      st.setProperty('--pl', L.toFixed(1) + 'px'); st.setProperty('--ps', S.toFixed(1) + 'px');
      st.setProperty('--A', (L / S).toFixed(4)); st.setProperty('--s0', s0.toFixed(4)); st.setProperty('--s1', s1.toFixed(4));
      st.setProperty('--u', (1 / s0).toFixed(4) + 'px'); st.setProperty('--rs', rs.toFixed(1) + 'px');
      st.setProperty('--pwA', (S * s0).toFixed(1) + 'px'); st.setProperty('--phA', (L * s0).toFixed(1) + 'px');
      gate();
    });
    if (!calm) scene(pht).on.push(x => { p = x; gate(); });
    seen(stage, x => { vis = x; gate(); });
    // with less motion the journey shows as done: its last note
    if (calm) notes.forEach((n, i) => { n.classList.add('is-on'); n.classList.toggle('is-now', i === notes.length - 1); });
  }

  /* ---------- 3 Theatre ---------- */
  const th = $('[data-th]');
  if (th) {
    const card = $('.th__card', th), v = $('video', card), back = $('.th__back'), openB = $('[data-th-open]', card), closeB = $('[data-th-close]', card);
    const root = document.documentElement;
    let vis = false, isOpen = false, busy = false, rIn = 40;
    const P = player(card, v, { noClick: true, near: th });
    seen(th, x => { vis = x; if (!isOpen) P.allow(x); });
    if (IO) new IntersectionObserver(([en]) => th.classList.toggle('is-near', en.isIntersecting), { rootMargin: '10% 0px' }).observe(th);
    const fit = () => {
      const W = innerWidth, H = innerHeight, m = W < 700 ? 12 : Math.min(48, W * .04);
      let w = W - 2 * m, h = w * 9 / 16;
      if (h > H - 2 * m) { h = H - 2 * m; w = h * 16 / 9; }
      return { x: (W - w) / 2, y: (H - h) / 2, w, h };
    };
    const place = r => { const s = card.style; s.setProperty('--ox', r.x.toFixed(1) + 'px'); s.setProperty('--oy', r.y.toFixed(1) + 'px'); s.setProperty('--ow', r.w.toFixed(1) + 'px'); s.setProperty('--oh', r.h.toFixed(1) + 'px'); };
    const away = (from, to) => `translate3d(${(from.x - to.x).toFixed(1)}px,${(from.y - to.y).toFixed(1)}px,0) scale(${(from.w / to.w).toFixed(4)})`;
    const box = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    const open = () => {
      if (isOpen || busy) return;
      const r0 = box(card), t = fit();
      rIn = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 40;
      isOpen = true;
      place(t);
      card.style.transition = 'none';
      card.classList.add('is-open');
      // it starts exactly where it sat on the page, then flies up to fill the screen
      card.style.transform = away(r0, t);
      card.style.borderRadius = (rIn * t.w / r0.w).toFixed(1) + 'px';
      card.getBoundingClientRect();
      card.style.transition = '';
      card.style.transform = ''; card.style.borderRadius = '';
      back.classList.add('is-on'); root.classList.add('th-lock');
      card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', 'Aghaz video');
      P.start();
      closeB.focus({ preventScroll: true });
    };
    const close = () => {
      if (!isOpen || busy) return;
      isOpen = false; busy = true;
      const t = fit(), r1 = box(th);
      card.style.transform = away(r1, t);
      card.style.borderRadius = (rIn * t.w / r1.w).toFixed(1) + 'px';
      back.classList.remove('is-on');
      P.mute();
      card.removeAttribute('role'); card.removeAttribute('aria-modal'); card.removeAttribute('aria-label');
      let tm = 0;
      const done = e => {
        if (e && (e.target !== card || e.propertyName !== 'transform')) return;
        card.removeEventListener('transitionend', done); clearTimeout(tm);
        card.style.transition = 'none';
        card.classList.remove('is-open');
        card.style.transform = ''; card.style.borderRadius = '';
        card.getBoundingClientRect();
        card.style.transition = '';
        root.classList.remove('th-lock');
        busy = false;
        P.allow(vis);
        openB.focus({ preventScroll: true });
      };
      card.addEventListener('transitionend', done);
      tm = setTimeout(done, 900);
    };
    openB.addEventListener('click', e => { e.stopPropagation(); open(); });
    closeB.addEventListener('click', e => { e.stopPropagation(); close(); });
    back.addEventListener('click', close);
    card.addEventListener('click', e => {
      if (e.target.closest('.flp__ui, .th__x')) return;
      if (!isOpen) open(); else if (fine) P.toggle();
    });
    addEventListener('resize', () => { if (isOpen) place(fit()); }, { passive: true });
    document.addEventListener('keydown', e => {
      if (!isOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      // the focus stays inside the open film
      const f = $$('button, [tabindex="0"]', card).filter(x => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden' && !x.closest('.th__play'));
      if (!f.length) return;
      const i = f.indexOf(document.activeElement), n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
      e.preventDefault(); f[n].focus({ preventScroll: true });
    });
    // the play button follows the pointer over the card (and goes back to the middle when it leaves)
    if (fine && !calm) {
      th.classList.add('is-follow');
      let mx = 0, my = 0, tx = 0, ty = 0, raf = 0;
      const step = () => {
        mx += (tx - mx) * .18; my += (ty - my) * .18;
        openB.style.setProperty('--mx', mx.toFixed(1) + 'px'); openB.style.setProperty('--my', my.toFixed(1) + 'px');
        raf = Math.abs(tx - mx) + Math.abs(ty - my) > .4 ? requestAnimationFrame(step) : 0;
      };
      card.addEventListener('pointermove', e => {
        if (isOpen || busy) return;
        const r = card.getBoundingClientRect(), m = openB.offsetWidth / 2 + 16;
        tx = clamp(e.clientX - r.left - r.width / 2, -r.width / 2 + m, r.width / 2 - m);
        ty = clamp(e.clientY - r.top - r.height / 2, -r.height / 2 + m, r.height / 2 - m);
        if (!raf) raf = requestAnimationFrame(step);
      });
      card.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
    }
  }

  /* ---------- 4 Film reel ---------- */
  const reel = $('.reel');
  if (reel) {
    const main = $('.reel__main', reel), v = $('video', main), fs = $$('.reel__f', reel), list = $('.reel__list', reel);
    const ts = fs.map(f => +f.dataset.t);
    let now = -1, vis = false;
    const P = player(main, v, {
      root: reel, smooth: true, near: reel,
      time: (t, d) => {
        let k = 0;
        for (let i = 0; i < ts.length; i++) if (t >= ts[i]) k = i;
        if (k !== now) {
          now = k;
          fs.forEach((f, i) => {
            f.classList.toggle('is-now', i === k);
            if (i === k) f.setAttribute('aria-current', 'true'); else f.removeAttribute('aria-current');
            if (i !== k) f.style.setProperty('--f', i < k ? '1' : '0');
          });
          // small screens: the strip swipes along so the frame playing stays in view
          if (vis && list.scrollWidth > list.clientWidth + 1) {
            const f = fs[k].parentElement;
            list.scrollTo({ left: f.offsetLeft - (list.clientWidth - f.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
          }
        }
        const e = k + 1 < ts.length ? ts[k + 1] : (d || 16.6);
        fs[k].style.setProperty('--f', clamp((t - ts[k]) / Math.max(.1, e - ts[k])).toFixed(3));
      }
    });
    fs.forEach((f, i) => f.addEventListener('click', () => P.jump(ts[i] + .04)));
    seen(main, x => { vis = x; P.allow(x); });
  }

  /* ---------- 5 Mosaic ---------- */
  const mo = $('.mo');
  if (mo) {
    const film = $('.mo__film', mo), v = $('video', film);
    const P = player(film, v, { near: mo });
    let vis = false, p = calm ? 1 : 0, alive = null, wide = false;
    const gate = () => {
      const on = calm || p >= (wide ? .73 : .9);
      if (on !== alive) { alive = on; mo.classList.toggle('is-alive', on); }
      P.allow(vis && on);
    };
    measures.push(() => { wide = wideQ.matches && !calm; gate(); });
    if (!calm) scene(mo).on.push(x => { p = x; gate(); });
    seen($('.mo__frame', mo), x => { vis = x; gate(); }, .2);
  }
})();

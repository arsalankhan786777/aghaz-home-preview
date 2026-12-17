/* foot-looks.js: the small scripts of the footer looks (foot_looks.py; foot-looks.css). Look 1: the page lifts off the
   footer only where the whole footer fits on the screen. Look 4: the light that follows the pointer over the tiles.
   Look 5: a look at each big link's page follows the pointer. */
(() => {
  'use strict';
  const M = window.AghazMotion || {};
  const calm = M.calm != null ? M.calm : matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- look 1: curtain, only when the footer fits (else its top could never be reached) ---------- */
  const f1 = document.querySelector('.ft1');
  if (f1) {
    const fit = () => f1.classList.toggle('is-fit', innerWidth >= 768 && f1.offsetHeight <= innerHeight);
    fit();
    addEventListener('resize', fit, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(f1);
  }

  /* ---------- look 4: the tiles' light ---------- */
  const grid = document.querySelector('[data-tiles] .ft4__grid');
  if (grid && fine) {
    const tiles = [...grid.children];
    let raf = 0, ev = null;
    const paint = () => {
      raf = 0;
      for (const t of tiles) {
        const r = t.getBoundingClientRect();
        t.style.setProperty('--mx', `${Math.round(ev.clientX - r.left)}px`);
        t.style.setProperty('--my', `${Math.round(ev.clientY - r.top)}px`);
      }
    };
    grid.addEventListener('pointermove', e => { ev = e; if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    grid.addEventListener('pointerenter', () => grid.classList.add('is-lit'));
    grid.addEventListener('pointerleave', () => grid.classList.remove('is-lit'));
  }

  /* ---------- look 5: the page peek that follows the pointer ---------- */
  const big = document.querySelector('[data-big]');
  if (big && fine) {
    const list = big.querySelector('.ft5__big'), peek = big.querySelector('.ft5__peek');
    const views = [...peek.querySelectorAll('[data-pv]')];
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
    list.querySelectorAll('[data-peek]').forEach(a => a.addEventListener('pointerenter', () => {
      views.forEach(v => v.classList.toggle('is-on', v.dataset.pv === a.dataset.peek));
    }));
  }
})();

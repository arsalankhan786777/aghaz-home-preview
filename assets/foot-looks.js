/* foot-looks.js: the small scripts of the footer looks (foot_looks.py; foot-looks.css). Look 1: the page lifts off the
   footer only where the whole footer fits on the screen. Look 4: the light that follows the pointer over the tiles.
   Look 5 is the footer of every page (home.js). */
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
})();

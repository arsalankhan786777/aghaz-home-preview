/* close-looks.js: the small scripts of the closing looks (close_looks.py; close-looks.css). Look 4: the wall moves only
   while it is on screen. Look 5: the store name types itself again and again until the visitor types; the address and
   the little store follow the name, made the way the sign-up makes it (lowercase, hyphens for gaps). */
(() => {
  'use strict';
  const M = window.AghazMotion || {};
  const calm = M.calm != null ? M.calm : matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IO = 'IntersectionObserver' in window;

  /* ---------- look 4: the moving wall rests while it is off screen ---------- */
  const wall = document.querySelector('.cl4');
  if (wall && IO && !calm) {
    new IntersectionObserver(es => es.forEach(en => wall.classList.toggle('is-run', en.isIntersecting)), { rootMargin: '8% 0px' }).observe(wall);
  }

  /* ---------- look 5: name your store ---------- */
  const box = document.querySelector('[data-cl5]');
  if (!box) return;
  const input = box.querySelector('[data-input]');
  const toast = box.querySelector('[data-toast]');
  const go = box.querySelector('.cl5__field .btn');
  const slugs = [...box.querySelectorAll('[data-slug]')];
  const names = [...box.querySelectorAll('[data-name]')];
  const NAME = (JSON.parse(box.dataset.names || '[]')[0]) || input.value;
  // the sign-up's own rule (apps/admin store-form-rules.ts slugFrom)
  const slugFrom = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 63).replace(/-+$/, '');
  let shown = '';
  const paint = v => {
    const n = v.trim() || 'Your store';
    const s = slugFrom(n) || 'your-store';
    slugs.forEach(el => { if (el.textContent !== s) el.textContent = s; });
    if (n !== shown) {
      shown = n;
      names.forEach(el => {
        el.textContent = n;
        if (!calm && el.animate) el.animate([{ opacity: .35, transform: 'translate3d(0,3px,0)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
      });
    }
  };
  const ready = on => toast && toast.classList.toggle('is-on', on);

  // the loop: the full name with "Your store is ready", then it wipes and types itself again
  let auto = !calm, seen = false, t = 0, pos = NAME.length, phase = 'show';
  const later = (f, ms) => { clearTimeout(t); t = setTimeout(f, ms); };
  function step() {
    t = 0;
    if (!auto || !seen) return;
    if (phase === 'show') { ready(true); phase = 'wipe'; return later(step, 3000); }
    if (phase === 'wipe') {
      ready(false);
      pos = Math.max(0, pos - 1);
      input.value = NAME.slice(0, pos); paint(input.value);
      if (pos === 0) phase = 'type';
      return later(step, pos === 0 ? 650 : 32);
    }
    pos = Math.min(NAME.length, pos + 1);
    input.value = NAME.slice(0, pos); paint(input.value);
    if (pos === NAME.length) { phase = 'show'; return later(step, 450); }
    later(step, NAME[pos - 1] === ' ' ? 170 : 70 + Math.round(Math.random() * 60));
  }
  if (calm) ready(true);
  if (IO) {
    new IntersectionObserver(es => es.forEach(en => {
      seen = en.isIntersecting;
      if (seen && auto && !t) later(step, 900);
      if (!seen) { clearTimeout(t); t = 0; }
    }), { threshold: .3 }).observe(box);
  } else ready(true);

  // the visitor takes over: the loop stops for good, their name drives the address and the store
  let idle = 0;
  const stop = () => {
    if (!auto) return;
    auto = false; clearTimeout(t); t = 0;
    input.value = NAME; paint(NAME); ready(false);
    setTimeout(() => input.select(), 0); // their first key replaces the example
  };
  input.addEventListener('focus', stop);
  input.addEventListener('input', () => {
    paint(input.value); ready(false);
    clearTimeout(idle);
    if (input.value.trim()) idle = setTimeout(() => ready(true), 700);
  });
  input.addEventListener('keydown', ev => { if (ev.key === 'Enter' && go) { ev.preventDefault(); go.click(); } });
})();

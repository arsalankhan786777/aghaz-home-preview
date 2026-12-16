/* Aghaz inner pages: small page parts on top of motion.js + home.js. Without JS every page shows in full. */
(() => {
  'use strict';
  const M = window.AghazMotion;
  if (!M) return;
  const { $, $$ } = M;

  /* the row of the 9 parts: the open part sits in view (phones see only a few chips at once) */
  $$('[data-fnav]').forEach(row => {
    const cur = $('[aria-current="page"]', row);
    if (!cur || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft = Math.max(0, cur.offsetLeft - (row.clientWidth - cur.offsetWidth) / 2);
  });

  const calm = M.calm, ease = 'cubic-bezier(.2,.8,.2,1)';

  /* apps: the kind picker. The thumb slides to the picked kind; cards that stay glide to their new places, the others
     leave and the new ones rise in */
  $$('[data-filter]').forEach(f => {
    const grid = document.getElementById(f.dataset.filter), th = $('.picks__th', f), bs = $$('button', f);
    if (!grid) return;
    const items = $$('[data-group]', grid);
    const place = b => { const s = f.style; s.setProperty('--x', b.offsetLeft + 'px'); s.setProperty('--y', b.offsetTop + 'px'); s.setProperty('--w', b.offsetWidth + 'px'); s.setProperty('--h', b.offsetHeight + 'px'); };
    const now = () => bs.find(b => b.getAttribute('aria-pressed') === 'true') || bs[0];
    place(now()); requestAnimationFrame(() => f.classList.add('is-set'));
    new ResizeObserver(() => place(now())).observe(f);
    bs.forEach(b => b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      bs.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      place(b);
      const g = b.dataset.g, was = new Map(items.map(i => [i, i.hidden ? null : i.getBoundingClientRect()]));
      items.forEach(i => { i.hidden = !!g && i.dataset.group !== g; });
      if (calm) return;
      items.filter(i => !i.hidden).forEach((i, k) => {
        const a = was.get(i), r = i.getBoundingClientRect();
        if (!a) i.animate([{ opacity: 0, transform: 'translate3d(0,18px,0) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: Math.min(k, 8) * 35, easing: ease, fill: 'backwards' });
        else if (a.left !== r.left || a.top !== r.top) i.animate([{ transform: `translate3d(${a.left - r.left}px,${a.top - r.top}px,0)` }, { transform: 'none' }], { duration: 560, easing: ease });
      });
    }));
  });

  /* about: the story lights up word by word as it moves up the screen (reduced motion: all lit) */
  const reads = $$('[data-read]');
  if (reads.length && !calm) {
    let rq = 0;
    const paint = () => {
      rq = 0;
      const vh = innerHeight;
      reads.forEach(p => {
        const r = p.getBoundingClientRect();
        const t = (vh * .86 - r.top) / (r.height + vh * .38);
        p.style.setProperty('--p', Math.max(0, Math.min(1, t)).toFixed(3));
      });
    };
    addEventListener('scroll', () => { if (!rq) rq = requestAnimationFrame(paint); }, { passive: true });
    addEventListener('resize', () => { if (!rq) rq = requestAnimationFrame(paint); });
    paint();
  }

  /* contact: the form checks each field with the live words, then shows its state. The preview sends nothing */
  $$('[data-send]').forEach(form => {
    const fields = $$('input, textarea', form);
    const why = el => {
      const v = el.value.trim();
      if (el.required && !v) return el.dataset.mkMissing;
      if (el.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return el.dataset.mkInvalid;
      if (el.minLength > 0 && v.length < el.minLength) return el.dataset.mkShort;
      return '';
    };
    const show = (el, msg) => {
      const err = document.getElementById(el.id + '-err');
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) { err.hidden = !msg; $('span', err).textContent = msg || ''; }
    };
    fields.forEach(el => {
      el.addEventListener('blur', () => { if (el.value.trim() || el.getAttribute('aria-invalid') === 'true') show(el, why(el)); });
      el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') show(el, why(el)); });
    });
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      let first = null;
      fields.forEach(el => { const m = why(el); show(el, m); if (m && !first) first = el; });
      if (first) { first.focus(); return; }
      const h = form.offsetHeight, done = $('template[data-sent]', form).content.firstElementChild.cloneNode(true);
      [...form.children].forEach(ch => { if (ch.tagName !== 'TEMPLATE' && !ch.classList.contains('send__h')) ch.remove(); });
      form.append(done);
      form.style.minHeight = Math.min(h, 420) + 'px';
      done.focus({ preventScroll: true });
    });
  });
})();

/* Sign up + Log in (preview). A preview has no accounts: Continue with email checks the address (with the live
   message), then the live aghaz.pk page carries on, keeping the package and period the page was opened with. The 4
   points light up one after another while they are on screen (not with reduced motion, not in a hidden tab). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const form = $('[data-auth-form]');
  if (form) {
    const input = $('input[type=email]', form), err = $('.au__err', form), said = $('span', err);
    const good = () => input.checkValidity() && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(input.value.trim());
    const show = on => {
      err.hidden = !on;
      said.textContent = on ? input.dataset.mkInvalid : '';
      if (on) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    };
    input.addEventListener('input', () => { if (!err.hidden && good()) show(false); });
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      if (!good()) { show(true); input.focus(); return; }
      show(false);
      form.classList.add('is-going');
      const q = new URLSearchParams(location.search).toString();
      location.assign(form.action + (q ? '?' + q : ''));
    });
    /* Back from the live page: the button works again. */
    addEventListener('pageshow', () => form.classList.remove('is-going'));
    if (matchMedia('(pointer: fine) and (min-width: 1024px)').matches) input.focus({ preventScroll: true });
  }

  const list = $('[data-caps]');
  if (list && !calm) {
    const items = [...list.children];
    let k = -1, timer = 0, seen = true, started = false;
    const step = () => {
      k = (k + 1) % items.length;
      items.forEach((li, n) => li.classList.toggle('is-lit', n === k));
    };
    const run = () => {
      clearInterval(timer);
      timer = 0;
      if (started && seen && !document.hidden) timer = setInterval(step, 2400);
    };
    setTimeout(() => { started = true; step(); run(); }, 1500);
    document.addEventListener('visibilitychange', run);
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { seen = en.isIntersecting; run(); }).observe(list);
  }
})();

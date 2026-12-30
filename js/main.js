(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Mobile menu
  const head = document.querySelector('.site-head');
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  const isOpen = () => nav.classList.contains('open');
  // White header once the page is scrolled, or while the menu is open
  const paintHead = () => head.classList.toggle('solid', scrollY > 8 || isOpen());
  addEventListener('scroll', paintHead, { passive: true });
  const setMenu = open => {
    nav.classList.toggle('open', open);
    paintHead();
    btn.setAttribute('aria-expanded', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
  };
  btn.addEventListener('click', () => setMenu(!isOpen()));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) { setMenu(false); btn.focus(); }
  });
  head.addEventListener('focusout', e => {
    if (isOpen() && e.relatedTarget && !head.contains(e.relatedTarget)) setMenu(false);
  });
  matchMedia('(min-width: 1024px)').addEventListener('change', () => setMenu(false));
  addEventListener('pageshow', () => setMenu(false));

  paintHead();

  // Scroll reveals, staggered among siblings
  const seen = new IntersectionObserver(entries => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add('in');
      seen.unobserve(en.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('[data-reveal], [data-wipe]').forEach(el => {
    const i = $$(':scope > [data-reveal]', el.parentElement).indexOf(el);
    if (i > 0) el.style.setProperty('--d', `${(i % 5) * 0.08}s`);
    seen.observe(el);
  });

  // Stacked cards and split layouts. Both stick only when they fit the screen.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const px = (el, prop) => parseFloat(getComputedStyle(el)[prop]) || 0;
  const scrollStage = () => {
    const stacks = $$('.stack').map(el => ({ el, items: [...el.children] }));
    const splits = $$('.split').map(el => ({
      side: el.querySelector('.split-side'), nav: el.querySelector('.split-nav'),
      links: $$('.split-nav a', el), main: el.querySelector('.split-main'), panels: $$('.panel', el),
    }));
    if (!stacks.length && !splits.length) return;
    let queued = false;

    const paint = () => {
      queued = false;
      for (const { el, items } of stacks) {
        const live = el.classList.contains('live');
        const tops = items.map(li => li.getBoundingClientRect().top);
        items.forEach((li, i) => {
          // 0 when the next card is still below, 1 when it has landed on this one
          const h = li.offsetHeight;
          const cover = live && i < items.length - 1 ? Math.min(1, Math.max(0, 1 - (tops[i + 1] - tops[i] - 16) / h)) : 0;
          li.style.setProperty('--cover', cover.toFixed(3));
        });
      }
      for (const { nav, links, main, panels } of splits) {
        const line = innerHeight * .5;
        const box = main.getBoundingClientRect();
        nav.style.setProperty('--p', Math.min(1, Math.max(0, (line - box.top) / box.height)).toFixed(3));
        const at = Math.max(0, panels.findLastIndex(p => p.getBoundingClientRect().top <= line));
        links.forEach((a, i) => i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      }
    };
    const fit = () => {
      for (const { el, items } of stacks) {
        el.classList.add('live');
        const ok = items.every(li => px(li, 'top') + li.offsetHeight <= innerHeight);
        el.classList.toggle('live', ok && !calm.matches);
      }
      for (const { side } of splits) {
        side.classList.add('live');
        side.classList.toggle('live', px(side, 'top') + side.offsetHeight <= innerHeight);
      }
      paint();
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', fit);
    addEventListener('load', fit);
    document.fonts?.ready.then(fit);
    calm.addEventListener('change', fit);
    fit();
  };
  scrollStage();

  // In-page jump menu: mark the section being read
  const links = new Map($$('.jump a').map(a => [a.hash.slice(1), a]));
  const active = new IntersectionObserver(entries => {
    for (const en of entries) {
      const a = links.get(en.target.id);
      if (en.isIntersecting) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -54% 0px' });
  links.forEach((a, id) => active.observe(document.getElementById(id)));

  // Lightbox
  const lb = document.querySelector('.lb');
  if (!lb) return;
  const pic = lb.querySelector('img');
  const cap = lb.querySelector('.lb-cap');
  const items = $$('[data-lightbox]');
  let at = 0;
  const show = i => {
    at = (i + items.length) % items.length;
    const alt = items[at].querySelector('img').alt;
    pic.src = items[at].href;
    pic.alt = alt;
    cap.textContent = alt;
  };
  items.forEach((a, i) => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    show(i);
    lb.showModal();
    document.documentElement.style.overflow = 'hidden';
  }));
  lb.querySelector('.lb-close').addEventListener('click', () => lb.close());
  lb.querySelector('.lb-prev').addEventListener('click', () => show(at - 1));
  lb.querySelector('.lb-next').addEventListener('click', () => show(at + 1));
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
  lb.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    items[at].focus();
  });
})();

// Portfolio menu, pictures and section index. No dependencies.
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const body = document.body;
  const isHome = body.classList.contains('home');

  // Loads the pictures a page can switch to, so a swap is instant
  const preload = (list) => addEventListener('load', () => list.forEach((src) => { new Image().src = src; }));
  // Changes the big picture. The one before stays underneath while the new one fades in
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dress = (img, src) => { img.src = src; img.classList.toggle('photo', src.endsWith('.webp')); };
  const swap = (img, src) => {
    if (!img || !src || img.getAttribute('src') === src) return;
    const under = img.previousElementSibling;
    if (under) dress(under, img.getAttribute('src'));
    dress(img, src);
    fit();
    if (calm.matches || !under) return;
    img.style.opacity = 0;
    const show = () => {
      if (img.getAttribute('src') !== src) return;
      img.style.opacity = '';
      img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
    };
    img.decode().then(show, show);
  };

  // Keeps the dots crisp at natural size, smooth when the picture is stretched
  const fit = () => $$('.back .art').forEach((img) => {
    const scale = Math.max(img.clientWidth / 1120, img.clientHeight / 900) * devicePixelRatio;
    const natural = getComputedStyle(img).objectFit === 'none';
    img.classList.toggle('scaled', !natural && Math.abs(scale - Math.round(scale)) > 0.01);
  });
  addEventListener('resize', fit);
  fit();

  // ---------- Menu ----------
  const rail = $('.rail');
  if (rail) {
    const items = $$('.item', rail);
    const tops = items.map((item) => $('.top', item));
    const back = $('.back .now');
    const rest = back && back.dataset.rest;
    if (back) {
      const under = back.cloneNode();
      under.classList.remove('now');
      back.before(under);
    }
    const sideways = matchMedia('(min-width: 1200px), (min-width: 560px) and (max-height: 499px)');
    const side = () => !isHome || sideways.matches;
    let at = -1;
    let timer = 0;

    const set = (i) => {
      clearTimeout(timer);
      rail.classList.toggle('busy-switch', at >= 0 && i >= 0 && at !== i && !!$('.sub', items[at]) && !!$('.sub', items[i]));
      at = i;
      rail.classList.toggle('busy', i >= 0);
      items.forEach((item, n) => {
        item.classList.toggle('open', n === i);
        if (tops[n].hasAttribute('aria-expanded')) tops[n].setAttribute('aria-expanded', n === i);
      });
      if (back) back.parentNode.classList.remove('flowing');
      // Selected Work and the language list have no picture of their own, so the home picture stays
      swap(back, (i >= 0 && items[i].dataset.pic) || rest);
    };
    const soon = (i, wait = 140) => { clearTimeout(timer); timer = setTimeout(set, wait, i); };

    const start = () => {
      html.dataset.menu = side() ? 'side' : 'unfold';
      // Phone and tablet start with Selected Work unfolded, as designed
      set(side() ? -1 : 0);
    };
    start();
    requestAnimationFrame(() => requestAnimationFrame(() => rail.classList.add('ready')));
    sideways.addEventListener('change', start);
    addEventListener('pageshow', (e) => { if (e.persisted) start(); });
    if (back) {
      // On a computer, pointing at a case slides one tall gradient to that case's color
      $$('.cases a', rail).forEach((a, stop) => {
        const slide = () => {
          if (!side()) return;
          back.parentNode.style.setProperty('--stop', stop);
          back.parentNode.classList.add('flowing');
        };
        a.addEventListener('pointerenter', slide);
        a.addEventListener('focus', slide);
      });
      // Pointing at a language, or tapping it, shows that language's picture
      $$('.sub [data-pic]', rail).forEach((el) => {
        const show = () => swap(back, el.dataset.pic);
        el.addEventListener('pointerenter', show);
        el.addEventListener('focus', show);
      });
      preload(new Set($$('[data-pic]', rail).map((el) => el.dataset.pic)));
    }

    let pointer = 'mouse';
    addEventListener('pointerdown', (e) => {
      pointer = e.pointerType;
      if (side() && at >= 0 && !rail.contains(e.target)) set(-1);
    }, true);

    tops.forEach((top, i) => {
      // A short wait, so only brushing past an item opens nothing, and with a drawer open
      // the mouse can cross other items on its way in
      top.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse' || !side()) return;
        soon(i, at < 0 ? 70 : 140);
      });
      top.addEventListener('focus', () => { if (side() && top.matches(':focus-visible')) set(i); });
      if (top.tagName !== 'BUTTON') return;
      top.addEventListener('click', (e) => {
        const byTouch = e.detail > 0 && pointer !== 'mouse';
        set(at === i && (byTouch || !side()) ? -1 : i);
      });
    });
    $$('.sub', rail).forEach((sub) => sub.addEventListener('pointerenter', () => clearTimeout(timer)));
    rail.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && side()) soon(-1); });
    rail.addEventListener('focusout', (e) => {
      if (side() && e.relatedTarget && !rail.contains(e.relatedTarget)) set(-1);
    });

    rail.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && at >= 0) {
        if (items[at].contains(e.target)) tops[at].focus();
        set(-1);
        return;
      }
      const row = items.findIndex((item) => item.contains(e.target));
      if (row < 0) return;
      const links = (i) => $$('.sub a', items[i]);
      const inSub = e.target !== tops[row];
      let list = inSub ? links(row) : tops;
      if (!side()) list = items.flatMap((_, i) => (i === at ? [tops[i], ...links(i)] : [tops[i]]));
      const here = list.indexOf(e.target);
      let to = null;
      if (e.key === 'ArrowDown') to = list[(here + 1) % list.length];
      if (e.key === 'ArrowUp') to = list[(here - 1 + list.length) % list.length];
      if (e.key === 'ArrowLeft' && inSub) to = tops[row];
      if (e.key === 'ArrowRight' && !inSub && links(row).length) { set(row); to = links(row)[0]; }
      if (!to) return;
      e.preventDefault();
      to.focus();
    });
  }

  // ---------- Case: section index ----------
  const button = $('.index-btn');
  if (button) {
    const index = $('.index');
    const links = $$('a', index);
    const stick = index.parentNode;
    const title = $('h1');
    const parts = links.map((a) => $(a.getAttribute('href')));
    const show = (open) => {
      index.classList.toggle('open', open);
      button.setAttribute('aria-expanded', open);
    };
    // At the end of the page the last section wins, unless the reader just picked another
    let picked = -1;
    ['wheel', 'touchmove', 'keydown'].forEach((type) => addEventListener(type, () => { picked = -1; }, { passive: true }));
    const track = () => {
      const atEnd = scrollY > 0 && scrollY + innerHeight >= html.scrollHeight - 4;
      let now = 0;
      parts.forEach((part, i) => { if (atEnd || part.getBoundingClientRect().top < 160) now = i; });
      if (atEnd && picked >= 0) now = picked;
      links.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      // On a phone the bar covers the top of the page
      const top = button.offsetParent ? stick.offsetHeight : 0;
      // Beside the text the name stays once it has shown, so the list doesn't jump.
      // On a phone its line would cover the big title, so there it leaves again
      const past = title.getBoundingClientRect().bottom < top;
      if (past || top) stick.classList.toggle('past', past);
      $('span', button).textContent = links[now].textContent;
    };
    button.addEventListener('click', () => show(!index.classList.contains('open')));
    links.forEach((a, i) => a.addEventListener('click', () => { picked = i; show(false); track(); }));
    document.addEventListener('click', (e) => { if (!index.parentNode.contains(e.target)) show(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && index.classList.contains('open')) { show(false); button.focus(); }
    });
    addEventListener('scroll', track, { passive: true });
    addEventListener('resize', track);
    track();
  }
}

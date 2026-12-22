/* Food, spa and Grenada pages on phones: these sections open with a tap */
(() => {
  const secs = [...document.querySelectorAll('.section[data-fold]')];
  const phone = matchMedia('(max-width:700px)');
  const refresh = () => dispatchEvent(new Event('scroll'));   // the section bar follows what is open
  const set = (s, open) => {
    s.classList.toggle('is-open', open);
    const b = s.querySelector('.fold-btn');
    if (b) b.setAttribute('aria-expanded', open);
  };
  const build = () => {
    secs.forEach(s => {
      const h = s.querySelector('h2'), old = h.querySelector('.fold-btn');
      if (phone.matches && !old) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'fold-btn';
        const t = document.createElement('span'); t.textContent = h.textContent; b.append(t);
        if (s.dataset.hint) { const n = document.createElement('small'); n.textContent = s.dataset.hint; b.append(n); }
        const panel = s.querySelector('.stack') || s.querySelector('.body'); panel.id = s.id + '-list';
        b.setAttribute('aria-controls', panel.id);
        b.addEventListener('click', () => { set(s, !s.classList.contains('is-open')); refresh(); });
        h.replaceChildren(b); set(s, s.classList.contains('is-open'));
      } else if (!phone.matches && old) h.textContent = old.firstChild.textContent;
    });
    refresh();
  };
  const target = hash => secs.find(s => '#' + s.id === hash);
  // a link to a section opens it before the browser scrolls there
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), s = a && target(a.getAttribute('href'));
    if (s) { set(s, true); refresh(); }
  });
  const fromHash = () => { const s = target(location.hash); if (s) { set(s, true); s.scrollIntoView({ behavior: 'instant' }); refresh(); } };
  build(); fromHash();
  phone.addEventListener('change', build);
  addEventListener('hashchange', fromHash);
  addEventListener('load', fromHash);
})();

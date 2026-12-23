/* Laluna — site behaviour. No dependencies; works from a server or straight from disk. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = window.LALUNA_T;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = c => (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000;

  /* ---------- header + menu ---------- */
  const head = $('.site-head'), btn = $('.menu-btn'), panel = $('.menu-panel');
  function setMenu(open) {
    panel.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? T.close : T.menu;
    document.body.style.overflow = open ? 'hidden' : '';
  }
  btn.addEventListener('click', () => setMenu(!panel.classList.contains('is-open')));
  $$('a', panel).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('is-open')) { setMenu(false); btn.focus(); } });

  /* ---------- home: crescent -> full moon -> the bay ---------- */
  const hero = $('.hero');
  let drawHero = () => {};
  if (hero) {
    const img = $('.moon-img', hero), imgEl = $('img', img), shadow = $('.moon-shadow', hero),
          halo = $('.moon-halo', hero), copy = $('.hero-copy', hero), fin = $('.hero-final', hero);
    drawHero = () => {
      const vw = innerWidth, vh = innerHeight;
      const total = hero.offsetHeight - vh;
      const p = reduce ? .34 : clamp(-hero.getBoundingClientRect().top / Math.max(total, 1));
      const a = ease(clamp(p / .3));             // crescent waxes to full
      const b = ease(clamp((p - .28) / .5));     // full moon opens onto the bay
      const R0 = Math.min(vw * .2, vh * .27);
      const R = R0 + (Math.hypot(vw, vh) / 2 + 40 - R0) * b;
      const cx = vw / 2, cy = vh * (.42 + .08 * b);
      img.style.clipPath = `circle(${R}px at ${cx}px ${cy}px)`;
      imgEl.style.transform = `scale(${1.18 - .18 * b})`;
      img.style.setProperty('--veil', b);
      img.style.setProperty('--dim', reduce ? 0 : clamp((p - .74) / .16));
      const sx = cx - R0 * (.42 + 2.2 * a), sy = cy - R0 * (.32 + 1.6 * a);
      shadow.style.clipPath = `circle(${R0 * 1.02}px at ${sx}px ${sy}px)`;
      shadow.style.opacity = a > .98 ? 0 : 1;
      const H = R0 * 3.2;
      Object.assign(halo.style, { width: H + 'px', height: H + 'px', left: cx - H / 2 + 'px', top: cy - H / 2 + 'px', opacity: (.45 + .55 * a) * (1 - b) });
      copy.style.opacity = 1 - clamp(p / .2);
      copy.style.transform = `translateY(${-30 * clamp(p / .2)}px)`;
      const f = reduce ? 0 : clamp((p - .78) / .14);
      fin.style.opacity = f;
      fin.style.transform = `translateY(${20 * (1 - f)}px)`;
    };
  }

  /* ---------- home: a day on Caribbean time ---------- */
  const day = $('.day');
  let drawDay = () => {}, sizeDay = () => {};
  if (day) {
    const track = $('.track', day), moments = $$('.moment', day), dots = $$('.daynav ol button', day);
    const stops = [hex('#EEF1F6'), ...moments.map(m => hex(m.dataset.bg))];
    const RATIO = .55;                         // vertical scroll per pixel of sideways travel
    let pinned = false;
    const paint = (c) => {
      const dark = lum(c) < 120;
      day.style.setProperty('--bg', `rgb(${c})`);
      day.style.setProperty('--fg', dark ? '#F0E6C8' : '#063479');
      day.dataset.theme = dark ? 'dark' : 'light';
    };
    const mark = i => dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
    const head = $('.day-head', day), stick = $('.day-stick', day);
    sizeDay = () => {
      pinned = !reduce && innerWidth > 900 && innerHeight > 560;
      day.classList.toggle('native', !pinned);
      // swipe mode: the title sits above the photos, so the first thing you swipe is a photo
      if (pinned && head.parentNode !== track) track.prepend(head);
      if (!pinned && head.parentNode !== stick) stick.prepend(head);
      day.style.height = pinned ? (track.scrollWidth - innerWidth) * RATIO + innerHeight + 'px' : '';
      if (!pinned) track.style.transform = '';
    };
    const progress = () => clamp(-day.getBoundingClientRect().top / Math.max(day.offsetHeight - innerHeight, 1));
    drawDay = () => {
      if (!pinned) return;
      const p = progress(), dist = track.scrollWidth - innerWidth;
      track.style.transform = `translate3d(${-dist * p}px,0,0)`;
      // which panel is centred?
      const x = dist * p + innerWidth * .5;
      let idx = -1;
      moments.forEach((m, i) => { if (m.offsetLeft < x) idx = i; });
      // hold each colour, change quickly between panels
      const f = clamp(p * (stops.length - 1) * 1.08, 0, stops.length - 1);
      const i = Math.min(Math.floor(f), stops.length - 2), t = clamp((f - i - .4) / .2), s = t * t * (3 - 2 * t);
      paint(stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * s)));
      mark(idx);
    };
    // timeline: jump straight to a moment
    dots.forEach((d, i) => d.addEventListener('click', () => {
      const m = moments[i];
      if (pinned) {
        const dist = track.scrollWidth - innerWidth;
        const p = clamp((m.offsetLeft - innerWidth * .18) / dist);
        scrollTo({ top: day.offsetTop + p * (day.offsetHeight - innerHeight), behavior: reduce ? 'auto' : 'smooth' });
      } else {
        track.scrollTo({ left: m.offsetLeft - track.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
      }
    }));
    // skip the whole section
    $('.skipday', day).addEventListener('click', () => {
      const next = day.nextElementSibling;
      scrollTo({ top: next.offsetTop - 10, behavior: reduce ? 'auto' : 'smooth' });
    });
    // native mode: colour follows the card in view
    const ol = $('.daynav ol', day);
    const io = new IntersectionObserver(es => {
      if (pinned) return;
      es.forEach(e => {
        if (!e.isIntersecting) return;
        const i = moments.indexOf(e.target); paint(hex(e.target.dataset.bg)); mark(i);
        const d = dots[i]; ol.scrollTo({ left: d.offsetLeft - ol.clientWidth / 2 + d.offsetWidth / 2, behavior: 'smooth' });
      });
    }, { root: track, threshold: .6 });
    moments.forEach(m => io.observe(m));

    // native mode: progress bar, arrows, and a first nudge so it is obvious the photos scroll
    const bar = $('.swipe-bar i', day), hint = $('.swipe-hint', day);
    track.addEventListener('scroll', () => {
      const max = track.scrollWidth - track.clientWidth;
      bar.style.width = Math.max(8, track.scrollLeft / Math.max(max, 1) * 100) + '%';
      if (track.scrollLeft > 30) hint.classList.add('gone');
    }, { passive: true });
    const current = () => {
      let k = 0;
      moments.forEach((m, i) => { if (m.offsetLeft - track.offsetLeft - track.scrollLeft < track.clientWidth * .4) k = i; });
      return k;
    };
    $$('[data-step]', day).forEach(b => b.addEventListener('click', () => {
      const k = clamp(current() + +b.dataset.step, 0, moments.length - 1);
      const atStart = track.scrollLeft < 10 && +b.dataset.step > 0;
      const m = moments[atStart ? 1 : k];
      track.scrollTo({ left: m.offsetLeft - track.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
    }));
    if (!reduce) {
      const nudge = new IntersectionObserver(es => {
        if (pinned || !es[0].isIntersecting) return;
        nudge.disconnect();
        setTimeout(() => {
          if (track.scrollLeft > 0) return;
          track.scrollTo({ left: 90, behavior: 'smooth' });
          setTimeout(() => track.scrollTo({ left: 0, behavior: 'smooth' }), 650);
        }, 500);
      }, { threshold: .5 });
      nudge.observe(track);
    }
  }

  /* ---------- home: explore list peek image ---------- */
  const explore = $('.explore');
  if (explore && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const peek = document.createElement('img'); peek.className = 'peek'; peek.alt = ''; document.body.append(peek);
    $$('a', explore).forEach(a => {
      a.addEventListener('mouseenter', () => { peek.src = $('img', a).currentSrc || $('img', a).src; peek.classList.add('on'); });
      a.addEventListener('mouseleave', () => peek.classList.remove('on'));
    });
    explore.addEventListener('mousemove', e => { peek.style.left = e.clientX + 'px'; peek.style.top = e.clientY + 'px'; });
  }

  /* ---------- parallax band ---------- */
  const isle = $('.isle'), isleImg = isle && $('img', isle);
  const drawIsle = () => {
    if (!isle || reduce) return;
    const r = isle.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    isleImg.style.transform = `translate3d(0,${(r.top + r.height / 2 - innerHeight / 2) / innerHeight * -60}px,0)`;
  };

  /* ---------- header colour, sub-nav, moon-phase indicator ---------- */
  const phase = $('#phaseShadow');
  // only links to a section of this page: "back" links such as "All rooms" are never the current one
  const subItems = $$('.subnav a[href^="#"]').map(a => ({ a, t: $(a.getAttribute('href')) })).filter(x => x.t);
  let subOn = -1;
  const drawChrome = () => {
    // see-through over the opening blue or photo, then solid Laluna blue for the rest of the page
    head.dataset.on = 'dark';
    const past = hero ? hero.getBoundingClientRect().bottom < 90 : scrollY > 40;
    head.classList.toggle('is-solid', past);
    if (phase) phase.setAttribute('cx', 15 - 28 * clamp(scrollY / (document.documentElement.scrollHeight - innerHeight)));
    if (subItems.length) {
      // a folded menu section is only "current" once it is open
      const folded = t => t.querySelector('.fold-btn[aria-expanded="false"]');
      let on = subItems.findIndex(x => !folded(x.t));
      subItems.forEach((x, i) => { if (!folded(x.t) && x.t.getBoundingClientRect().top < innerHeight * .4) on = i; });
      if (on !== subOn) {
        subOn = on;
        subItems.forEach((x, i) => x.a.classList.toggle('is-active', i === on));
        if (on < 0) return;
        // on phones the bar scrolls sideways: keep the current section in view
        const a = subItems[on].a, bar = a.closest('ul'), b = bar.getBoundingClientRect(), r = a.getBoundingClientRect();
        bar.scrollTo({ left: bar.scrollLeft + r.left - b.left - (b.width - r.width) / 2, behavior: reduce ? 'auto' : 'smooth' });
      }
    }
  };

  let ticking = false;
  const frame = () => { drawHero(); drawDay(); drawIsle(); drawChrome(); ticking = false; };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener('resize', () => { sizeDay(); frame(); });
  addEventListener('load', () => { sizeDay(); frame(); });
  sizeDay(); frame();

  /* ---------- room photo switcher ---------- */
  $$('.room').forEach(room => {
    const main = $('.room-main', room);
    $$('.room-thumbs button', room).forEach((b, i, all) => b.addEventListener('click', () => {
      const t = $('img', b);
      main.style.opacity = 0;
      setTimeout(() => { main.srcset = t.srcset; main.src = t.src; main.alt = t.alt; main.style.opacity = 1; }, 180);
      all.forEach(x => x.setAttribute('aria-pressed', x === b));
    }));
  });

  /* ---------- horizontal galleries ---------- */
  $$('.strip').forEach(s => {
    const t = $('.strip-track', s);
    $$('[data-dir]', s).forEach(b => b.addEventListener('click', () =>
      t.scrollBy({ left: +b.dataset.dir * t.clientWidth * .8, behavior: reduce ? 'auto' : 'smooth' })));
  });

  /* ---------- booking -> the hotel's own booking engine ---------- */
  const iso = d => d.toISOString().slice(0, 10);
  $$('.booking').forEach(form => {
    const [arr, dep] = $$('input[type=date]', form);
    const msg = form.nextElementSibling;
    const today = new Date(); arr.min = iso(today);
    const t1 = new Date(); t1.setDate(t1.getDate() + 1); dep.min = iso(t1);
    arr.addEventListener('change', () => {
      const d = new Date(arr.value); d.setDate(d.getDate() + 1); dep.min = iso(d);
      if (!dep.value || dep.value <= arr.value) dep.value = iso(d);
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!arr.value || !dep.value) { msg.textContent = T.chooseDates; (arr.value ? dep : arr).focus(); return; }
      if (dep.value <= arr.value) { msg.textContent = T.depAfter; dep.focus(); return; }
      msg.textContent = T.opening;
      const q = new URLSearchParams({ arrive: arr.value, depart: dep.value, adult: form.adult.value });
      location.href = 'booking.html?' + q;
    });
  });

  /* ---------- enquiry forms -> pre-filled email ---------- */
  $$('form.form[data-to]').forEach(form => {
    const status = $('.status', form);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const f = Object.fromEntries(new FormData(form));
      const subject = (form.dataset.subject || T.enquiry) + (f.name ? T.from + f.name : '');
      const body = Object.entries(f).filter(([k]) => k !== 'message').map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)}: ${v}`).join('\n') + '\n\n' + (f.message || '');
      location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.textContent = T.mailOpen + form.dataset.to + '.';
    });
  });
})();

/* ---------- resort map: 3D tilt, pins and place cards ---------- */
(() => {
  const map = document.querySelector('.rmap');
  if (!map) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const places = JSON.parse(document.getElementById('places').textContent);
  const order = Object.keys(places);
  const plane = map.querySelector('.rmap-plane'), stage = map.querySelector('.rmap-stage');
  const card = document.getElementById('place');
  const el = s => card.querySelector(s);
  const triggers = [...map.querySelectorAll('[data-place]')];
  let current = null, opener = null;

  // the photo tilts gently towards the pointer, like a model on a table
  if (!reduce && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      plane.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
      plane.style.setProperty('--rx', (20 + y * 10).toFixed(2) + 'deg');
    });
    stage.addEventListener('pointerleave', () => { plane.style.setProperty('--ry', '0deg'); plane.style.setProperty('--rx', '20deg'); });
    plane.addEventListener('animationend', () => { plane.style.animation = 'none'; }, { once: true });
  }
  // on phones, start with the middle of the resort in view
  if (stage.scrollWidth > stage.clientWidth) stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) * .32;

  function open(key, from) {
    const p = places[key]; if (!p) return;
    current = key; opener = from || opener;
    el('.place-img').src = p.img; el('.place-img').alt = p.alt;
    el('#place-title').textContent = p.title;
    el('.place-text').textContent = p.text;
    el('.place-facts').innerHTML = p.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    el('.place-link').href = p.link[0]; el('.place-link').textContent = p.link[1];
    triggers.forEach(t => {
      const on = t.dataset.place === key;
      t.classList.contains('pin') ? t.setAttribute('aria-expanded', on) : t.setAttribute('aria-pressed', on);
    });
    card.hidden = false;
    card.style.animation = 'none'; card.offsetHeight; card.style.animation = '';
    el('.place-close').focus({ preventScroll: true });
    // bring the pin into view on phones
    const pin = map.querySelector(`.pin[data-place="${key}"]`);
    if (stage.scrollWidth > stage.clientWidth) stage.scrollTo({ left: pin.offsetLeft - stage.clientWidth / 2 + plane.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  }
  function close() {
    card.hidden = true; current = null;
    triggers.forEach(t => t.removeAttribute(t.classList.contains('pin') ? 'aria-expanded' : 'aria-pressed'));
    if (opener) opener.focus({ preventScroll: true });
  }
  triggers.forEach(t => {
    if (t.classList.contains('pin')) t.setAttribute('aria-controls', 'place');
    t.addEventListener('click', () => open(t.dataset.place, t));
  });
  el('.place-close').addEventListener('click', close);
  el('.place-next').addEventListener('click', () => open(order[(order.indexOf(current) + 1) % order.length]));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !card.hidden) close(); });
  document.addEventListener('click', e => {
    if (!card.hidden && !card.contains(e.target) && !e.target.closest('[data-place]')) close();
  });
})();

/* ---------- room comparison: choose which cottages to show side by side ---------- */
(() => {
  const table = document.querySelector('table.compare');
  if (!table) return;
  const boxes = [...document.querySelectorAll('.compare-pick input')];
  const live = document.getElementById('compare-live');
  const apply = () => {
    const on = boxes.filter(b => b.checked).map(b => b.dataset.col);
    document.querySelectorAll('table.compare [data-col], .compare-cards [data-col]').forEach(c => { c.hidden = !on.includes(c.dataset.col); });
    boxes.forEach(b => { b.disabled = b.checked && on.length <= 2; });
    if (live) live.textContent = on.length + ' / ' + boxes.length;
  };
  boxes.forEach(b => b.addEventListener('change', apply));
  apply();
})();

/* ---------- praise carousel: dots, swipe and arrow keys ---------- */
(() => {
  const track = document.querySelector('.praise-track');
  if (!track) return;
  const dots = [...document.querySelectorAll('.praise-dots button')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = i => track.scrollTo({ left: Math.max(0, Math.min(dots.length - 1, i)) * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  const cur = () => Math.round(track.scrollLeft / track.clientWidth);
  track.addEventListener('scroll', () => { const i = cur(); dots.forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false')); }, { passive: true });
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur() + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur() - 1); }
  });
})();

/* ---------- booking page ---------- */
(() => {
  const form = document.getElementById('bk-form');
  if (!form) return;
  const T = window.LALUNA_T, B = T.bk;
  const $ = s => document.querySelector(s);
  const iso = d => d.toISOString().slice(0, 10);
  const fmt = n => 'US$' + Math.round(n).toLocaleString(T.locale, { useGrouping: 'always' });
  const q = new URLSearchParams(location.search);
  const arr = form.arrive, dep = form.depart;
  const today = new Date(); arr.min = iso(today);
  const bump = () => { const d = new Date(arr.value || today); d.setDate(d.getDate() + 1); dep.min = iso(d); if (!dep.value || dep.value <= arr.value) dep.value = arr.value ? iso(d) : ''; };
  if (q.get('arrive')) arr.value = q.get('arrive');
  if (q.get('depart')) dep.value = q.get('depart');
  if (q.get('adult')) form.adult.value = q.get('adult');
  if (q.get('room')) form.room.value = q.get('room');
  bump();
  const nightsBetween = () => arr.value && dep.value > arr.value ? Math.round((new Date(dep.value) - new Date(arr.value)) / 864e5) : 0;
  const state = () => {
    const opt = form.room.selectedOptions[0], mealOpt = form.meal.selectedOptions[0];
    const adults = +form.adult.value, kids = +form.child.value;
    return { nights: nightsBetween(), roomName: opt && opt.value ? opt.textContent : '', rate: +(opt && opt.dataset.rate || 0), max: +(opt && opt.dataset.max || 0), kind: opt && opt.dataset.kind, adults, kids, guests: adults + kids,
      meal: +mealOpt.dataset.price, mealName: mealOpt.textContent };
  };
  const row = (k, v, cls) => `<div${cls ? ` class="${cls}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`;
  const render = () => {
    const s = state(), warn = [];
    if (arr.value && dep.value && !s.nights) warn.push(T.depAfter);
    if (s.max && s.guests > s.max) warn.push(B.tooMany(s.max));
    if (s.kind === 'cottage' && s.kids) warn.push(B.kids);
    $('#bk-warn').textContent = warn.join(' ');
    let h = row(B.sRoom, s.roomName || B.undecided);
    h += row(B.sDates, s.nights ? `${arr.value} → ${dep.value}` : B.pickDates);
    if (s.nights) h += row('', B.sNights(s.nights));
    h += row(B.sGuests, B.guests(s.adults, s.kids));
    if (s.nights && s.rate) {
      const acc = s.rate * s.nights, meals = s.meal * s.guests * s.nights, tax = acc * .2 + meals * .25;
      h += row(B.sAcc, fmt(acc));
      if (meals) h += row(B.sMeals, fmt(meals));
      h += row(B.sTax, fmt(tax));
      h += row(B.sTotal, fmt(acc + meals + tax), 'bk-total');
    } else if (!s.rate) h += row('', B.pickRoom);
    $('#bk-sum').innerHTML = h;
    const e = new URLSearchParams({ Hotel: 12431, Chain: 5154, config: 'Laluna_SBE', theme: 'Laluna_SBE', src: 'laluna', adult: s.adults, child: s.kids });
    if (s.nights) { e.set('arrive', arr.value); e.set('depart', dep.value); }
    $('#bk-engine').href = 'https://be.synxis.com/?' + e;
  };
  arr.addEventListener('change', () => { bump(); render(); });
  form.addEventListener('input', render); form.addEventListener('change', render);
  render();
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const s = state();
    if (!arr.value || !dep.value) { $('#bk-warn').textContent = T.chooseDates; arr.focus(); return; }
    if (dep.value <= arr.value) { $('#bk-warn').textContent = T.depAfter; dep.focus(); return; }
    if (!form.reportValidity()) return;
    const f = Object.fromEntries(new FormData(form)), L = B.labels;
    const lines = [B.hello, B.please, '',
      `${L.room}: ${s.roomName || B.undecided}`, `${L.arrive}: ${f.arrive}`, `${L.depart}: ${f.depart}`, `${L.guests}: ${B.guests(s.adults, s.kids)}`, `${L.meal}: ${s.mealName}`];
    if (f.occasion && f.occasion !== form.occasion.options[0].value) lines.push(`${L.occasion}: ${f.occasion}`);
    lines.push('', `${L.name}: ${f.name}`, `${L.email}: ${f.email}`);
    if (f.phone) lines.push(`${L.phone}: ${f.phone}`);
    if (f.message) lines.push('', f.message);
    const text = lines.join('\n');
    $('#bk-text').textContent = text;
    const done = $('#bk-done'); done.hidden = false; done.scrollIntoView({ behavior: 'smooth', block: 'start' });
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(B.subject + T.from + f.name)}&body=${encodeURIComponent(text)}`;
  });
  const copy = $('#bk-copy'), label = copy.textContent;
  copy.addEventListener('click', () => {
    const t = $('#bk-text').textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { copy.textContent = '✓'; setTimeout(() => { copy.textContent = label; }, 1800); }).catch(() => {
      const r = document.createRange(); r.selectNodeContents($('#bk-text')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    });
  });
})();

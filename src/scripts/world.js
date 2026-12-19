// Small, dependency-free behaviours for the Ashta "dream world". Every effect is optional:
// without JS the content is fully visible, and with prefers-reduced-motion the effects are off.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Header: turns solid once the page scrolls past the top, so it stays readable over any section
const header = document.querySelector('.site-header');
if (header) {
  let on = null;
  const check = () => {
    const now = window.scrollY > 24;
    if (now !== on) { on = now; header.classList.toggle('scrolled', now); }
  };
  check();
  window.addEventListener('scroll', check, { passive: true });
}

// Mobile menu
const btn = document.querySelector('.menu-btn');
const nav = document.getElementById('nav');
if (btn && nav) {
  const set = (open) => {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  };
  btn.addEventListener('click', () => set(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => e.target.closest('a') && set(false));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
}

// Reveal on scroll
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !reduce) {
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  reveals.forEach((el) => io.observe(el));
} else reveals.forEach((el) => el.classList.add('in'));

// Hero parallax: --p goes 0..1 as the hero scrolls away
const hero = document.querySelector('.hero');
if (hero && !reduce) {
  let ticking = false;
  const update = () => {
    const p = Math.min(1, Math.max(0, window.scrollY / (hero.offsetHeight * 0.9)));
    hero.style.setProperty('--p', p.toFixed(3));
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
}

// Chamber doors open as they scroll into view (hover and keyboard focus still work on top of this)
const chambers = document.querySelectorAll('.chamber');
if (chambers.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => entries.forEach((en) => en.target.classList.toggle('open', en.intersectionRatio > 0.55)), { threshold: [0, 0.55, 1] });
  chambers.forEach((c) => io.observe(c));
}

// Keep hero sky dots (stars, fireflies) away from the text: hide any dot whose resting spot,
// plus the room a firefly drifts through, touches the headline, copy or buttons.
const skyHero = document.querySelector('.hero');
const skyGrid = skyHero && skyHero.querySelector('.hero-grid');
if (skyHero && skyGrid && !reduce) {
  const dots = [...skyHero.querySelectorAll('.stars i, .fireflies span')];
  const clearText = () => {
    const boxes = [...skyGrid.querySelectorAll('.kicker, h1, .sub, p, .btn-row a')].map((el) => el.getBoundingClientRect());
    dots.forEach((d) => {
      const host = (d.offsetParent || skyHero).getBoundingClientRect();
      const fly = d.parentElement.classList.contains('fireflies');
      const x = host.left + d.offsetLeft, y = host.top + d.offsetTop;
      const pad = fly ? { l: 34, r: 44, t: 124, b: 20 } : { l: 18, r: 18, t: 18, b: 18 };
      const hit = boxes.some((b) => x + pad.r > b.left && x - pad.l < b.right && y + pad.b > b.top && y - pad.t < b.bottom);
      d.classList.toggle('clear', hit);
    });
  };
  let raf = 0;
  const queue = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(clearText); };
  clearText();
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  document.fonts && document.fonts.ready.then(queue);
}

// Lamps: light all three to reveal the closing line. Tap a lamp, or scroll through the pinned scene.
const lampWrap = document.querySelector('[data-lamps]');
let lightLamps = () => {};
if (lampWrap) {
  const lamps = [...lampWrap.querySelectorAll('.lamp-btn')];
  const texts = [...lampWrap.querySelectorAll('.lamp-text p')];
  const honest = lampWrap.querySelector('.honest');
  const hint = lampWrap.querySelector('.scene-hint');
  const refresh = () => {
    const lit = lamps.map((l) => l.getAttribute('aria-pressed') === 'true');
    const newest = lit.lastIndexOf(true);
    lamps.forEach((_, i) => {
      texts[i]?.classList.toggle('show', lit[i]);
      texts[i]?.classList.toggle('cur', i === newest); // pinned scene shows the newest line only
    });
    const all = lamps.every((l) => l.getAttribute('aria-pressed') === 'true');
    honest?.classList.toggle('show', all);
    hint?.classList.toggle('done', all);
  };
  lamps.forEach((l) => l.addEventListener('click', () => {
    l.setAttribute('aria-pressed', String(l.getAttribute('aria-pressed') !== 'true'));
    refresh();
  }));
  let lastLit = -1;
  // n lamps lit (0..3); only acts when the count changes, so a manual tap is not overridden mid-scroll
  lightLamps = (n) => {
    if (n === lastLit) return;
    lastLit = n;
    lamps.forEach((l, i) => l.setAttribute('aria-pressed', String(i < n)));
    refresh();
  };
}

// Lantern: a pool of light follows the pointer to reveal fabric detail
document.querySelectorAll('.lantern').forEach((el) => {
  if (reduce) return;
  const move = (e) => {
    const r = el.getBoundingClientRect();
    el.classList.remove('sweep');
    el.style.setProperty('--x', ((e.clientX - r.left) / r.width) * 100 + '%');
    el.style.setProperty('--y', ((e.clientY - r.top) / r.height) * 100 + '%');
  };
  el.classList.add('sweep');
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerdown', move);
});

// Collection filters + sort
const gridEl = document.querySelector('[data-grid]');
if (gridEl) {
  const cards = [...gridEl.querySelectorAll('[data-card]')];
  const chips = [...document.querySelectorAll('[data-filter]')];
  const sort = document.querySelector('[data-sort]');
  const count = document.querySelector('[data-count]');
  let active = 'all';
  const apply = () => {
    let shown = 0;
    cards.forEach((c) => {
      const ok = active === 'all' || c.dataset.fabric === active;
      c.classList.toggle('hidden', !ok);
      if (ok) shown++;
    });
    if (count) count.textContent = `${shown} piece${shown === 1 ? '' : 's'}`;
  };
  chips.forEach((chip) => chip.addEventListener('click', () => {
    active = chip.dataset.filter;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    apply();
  }));
  sort?.addEventListener('change', () => {
    const v = sort.value;
    const by = {
      featured: (a, b) => a.dataset.i - b.dataset.i,
      low: (a, b) => (a.dataset.price || 1e9) - (b.dataset.price || 1e9),
      high: (a, b) => (b.dataset.price || -1) - (a.dataset.price || -1),
      name: (a, b) => a.dataset.name.localeCompare(b.dataset.name),
    }[v];
    cards.sort(by).forEach((c) => gridEl.appendChild(c));
  });
}

// Product gallery
const main = document.querySelector('[data-main]');
if (main) {
  document.querySelectorAll('[data-thumb]').forEach((t) => t.addEventListener('click', () => {
    main.src = t.dataset.lg;
    document.querySelectorAll('[data-thumb]').forEach((o) => o.setAttribute('aria-current', String(o === t)));
  }));
  // Zoom: click, tap, Enter or Space toggles a 2x view; the pointer steers it
  const box = main.closest('.main');
  if (box) {
    box.tabIndex = 0; box.setAttribute('role', 'button'); box.setAttribute('aria-pressed', 'false'); box.setAttribute('aria-label', 'Zoom photo');
    const set = (on) => { box.classList.toggle('zoomed', on); box.setAttribute('aria-pressed', String(on)); if (!on) main.style.transformOrigin = ''; };
    box.addEventListener('click', (e) => { const on = !box.classList.contains('zoomed'); set(on); if (on) { const r = box.getBoundingClientRect(); main.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; } });
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(!box.classList.contains('zoomed')); } if (e.key === 'Escape') set(false); });
    box.addEventListener('pointermove', (e) => { if (!box.classList.contains('zoomed') || e.pointerType === 'touch') return; const r = box.getBoundingClientRect(); main.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; });
    box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') set(false); });
  }
}

// Enquiry form: composes a WhatsApp message (and optionally posts to a form endpoint)
const form = document.querySelector('form.enquiry');
if (form) {
  const msg = form.querySelector('.form-msg');
  const wa = form.dataset.whatsapp;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const endpoint = form.dataset.endpoint;
    const d = Object.fromEntries(new FormData(form));
    const lines = [
      form.dataset.intro || 'Hello Ashta, I would like to enquire about a custom piece.',
      `Name: ${d.name}`,
      d.phone && `Phone: ${d.phone}`,
      d.email && `Email: ${d.email}`,
      d.garment && `Garment: ${d.garment}`,
      d.fabric && `Fabric preference: ${d.fabric}`,
      d.design && `Design: ${d.design}`,
      d.measurements && `Measurements: ${d.measurements}`,
      d.notes && `Notes: ${d.notes}`,
    ].filter(Boolean);
    const text = lines.join('\n');
    if (d.website) return; // honeypot: real visitors never see or fill this field
    let delivered = false;
    if (endpoint) {
      try {
        const res = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
        delivered = res.ok;
      } catch { /* network failure: fall through to WhatsApp or copy */ }
    }
    if (wa) {
      window.open(`https://wa.me/${wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      msg.textContent = 'Opening WhatsApp with your details. You can attach reference images there.';
    } else if (delivered) {
      msg.textContent = 'Thank you. We have your enquiry and will be in touch.';
    } else {
      let copied = false;
      try { await navigator.clipboard.writeText(text); copied = true; } catch { /* ignore */ }
      msg.textContent = (endpoint ? 'We could not send your enquiry just now. ' : 'WhatsApp is not connected yet. ')
        + (copied ? 'Your enquiry text has been copied. ' : '')
        + 'Please send it to us on Instagram @thisisashta.';
    }
  });
}

// ---------------------------------------------------------------------------
// Scroll storytelling. One rAF-throttled scroll loop writes progress (0..1) into CSS custom
// properties; CSS turns it into transform/opacity. Everything is off under reduced motion
// (content shows in its final state) and absent without JS.
// ---------------------------------------------------------------------------
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const chapterEls = [...document.querySelectorAll('[data-chapter]')];

if (chapterEls.length > 1) {
  // top reading bar + chapter rail (rail only shows on wide screens, where it clears the text column)
  const bar = document.createElement('div');
  bar.className = 'read-bar';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  const rail = document.createElement('nav');
  rail.className = 'rail';
  rail.setAttribute('aria-label', 'Chapters on this page');
  const list = document.createElement('ol');
  const links = chapterEls.map((el, i) => {
    if (!el.id) el.id = `chapter-${i + 1}`;
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${el.id}`;
    a.innerHTML = `<span class="rail-label"></span><i aria-hidden="true"></i>`;
    a.querySelector('.rail-label').textContent = el.dataset.chapter;
    li.appendChild(a);
    list.appendChild(li);
    return a;
  });
  rail.appendChild(list);
  document.body.appendChild(rail);

  let active = -1;
  const setActive = () => {
    const line = window.innerHeight * 0.45;
    let idx = 0;
    chapterEls.forEach((el, i) => { if (el.getBoundingClientRect().top <= line) idx = i; });
    if (idx === active) return;
    active = idx;
    links.forEach((a, i) => (i === idx ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  window.addEventListener('scroll', setActive, { passive: true });
  window.addEventListener('resize', setActive);
  setActive();

  const setBar = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.setProperty('--read', (max > 0 ? clamp(window.scrollY / max) : 0).toFixed(4));
  };
  window.addEventListener('scroll', setBar, { passive: true });
  window.addEventListener('resize', setBar);
  setBar();

  // depth: arch photographs drift inside their frames as they pass
  document.querySelectorAll('[data-chapter] .arch').forEach((a) => { if (!a.closest('.hero-art')) a.setAttribute('data-scrub', ''); });
}

// Word-by-word reading: each word brightens as the line scrolls up the screen
document.querySelectorAll('[data-words]').forEach((el) => {
  const text = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  text.forEach((w, i) => {
    const span = document.createElement('span');
    span.className = reduce ? 'w lit' : 'w';
    span.textContent = w;
    el.appendChild(span);
    if (i < text.length - 1) el.appendChild(document.createTextNode(' '));
  });
});

// People chips arrive one after another
document.querySelectorAll('.people span').forEach((s, i) => s.style.setProperty('--i', i));

const scenes = [...document.querySelectorAll('[data-scene]')];
const scrubs = [...document.querySelectorAll('[data-scrub]')];
const draws = [...document.querySelectorAll('[data-draw]')];
const wordEls = [...document.querySelectorAll('[data-words]')];

if (reduce) {
  draws.forEach((d) => { d.style.setProperty('--sp', '1'); d.querySelectorAll('.step').forEach((st) => st.classList.add('on')); });
} else if (scenes.length || scrubs.length || draws.length || wordEls.length) {
  const vh = () => window.innerHeight;
  const sceneTick = {
    lamps: (sp) => lightLamps(sp > 0.72 ? 3 : sp > 0.5 ? 2 : sp > 0.28 ? 1 : 0),
  };
  let frame = 0;
  const update = () => {
    frame = 0;
    const h = vh();
    scenes.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -h || r.top > h * 2) return;
      const stick = el.firstElementChild ? el.firstElementChild.offsetHeight : h;
      const sp = clamp(-r.top / Math.max(1, r.height - stick));
      el.style.setProperty('--sp', sp.toFixed(4));
      sceneTick[el.dataset.scene]?.(sp);
    });
    scrubs.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -h || r.top > h * 2) return;
      el.style.setProperty('--sp', clamp((h - r.top) / (h + r.height)).toFixed(4));
    });
    draws.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -h || r.top > h * 2) return;
      el.style.setProperty('--sp', clamp((h * 0.62 - r.top) / r.height).toFixed(4));
      el.querySelectorAll('.step').forEach((st) => {
        const n = st.querySelector('.num');
        st.classList.toggle('on', n.getBoundingClientRect().top < h * 0.62);
      });
    });
    wordEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -h || r.top > h * 2) return;
      const spans = el.children;
      const n = Math.round(clamp((h * 0.88 - r.top) / (h * 0.5)) * spans.length);
      for (let i = 0; i < spans.length; i++) spans[i].classList.toggle('lit', i < n);
    });
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
}

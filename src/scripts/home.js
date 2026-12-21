/* Homepage: cloth banners on a rod, bolts that unroll, and a thread that stitches itself. No libraries. */
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const EASE = 'cubic-bezier(.22,.8,.28,1)';

/* ---------- the banners ---------- */
const line = document.querySelector('[data-line]');
const field = line.querySelector('[data-field]');
const view = line.querySelector('[data-view]');
const viewImg = view.querySelector('img');

// each banner is a damped pendulum: `a` swings from the rod, `s` stretches downwards
const banners = $$('.hang a', line).map((el, i) => ({
  el, i, li: el.parentElement, cloth: el.querySelector('.cloth'), tag: el.querySelector('.hem-tag'),
  slug: el.dataset.realm, photo: el.dataset.photo, a: 0, va: 0, s: 0, vs: 0, hold: null, h: 0, pulled: false,
}));
let current = null, raf = 0;

function paint(b) {
  b.cloth.style.transform = `rotate(${(b.a * 0.35).toFixed(3)}deg) skewX(${(-b.a).toFixed(3)}deg) scaleY(${(1 + b.s).toFixed(4)})`;
  // the label rides the hem: it follows both the swing and the stretch
  const x = Math.sin((b.a * 1.35 * Math.PI) / 180) * b.h;
  b.tag.style.transform = `translate(${x.toFixed(2)}px, ${(b.s * b.h).toFixed(2)}px) rotate(${(b.a * 0.8).toFixed(3)}deg)`;
}

function tick() {
  raf = 0;
  let energy = 0;
  const before = banners.map((b) => b.a);
  banners.forEach((b, i) => {
    // neighbours share a little of each other's swing
    const near = ((before[i - 1] ?? before[i]) + (before[i + 1] ?? before[i])) / 2 - before[i];
    b.va = (b.va + near * 0.05 - b.a * 0.018) * 0.955;
    b.a = clamp(b.a + b.va, -6, 6);
    if (b.hold === null) { b.vs = (b.vs - b.s * 0.09) * 0.86; b.s += b.vs; } else { b.s = b.hold; b.vs = 0; }
    energy += Math.abs(b.a) + Math.abs(b.va) + Math.abs(b.s) + Math.abs(b.vs);
    paint(b);
  });
  if (energy > 0.03) wake();
  else banners.forEach((b) => { b.a = b.va = b.s = b.vs = 0; b.cloth.style.transform = ''; b.tag.style.transform = ''; });
}
function wake() { if (!raf && !reduce) raf = requestAnimationFrame(tick); }
const measure = () => banners.forEach((b) => { b.h = b.li.offsetHeight; });
new ResizeObserver(measure).observe(field);
measure();

/* they drop from the rod, one after another, then settle */
if (!reduce && scrollY < 40) {
  banners.forEach((b) => {
    const drop = b.li.animate([{ transform: 'translateY(-106%)' }, { transform: 'translateY(0)' }], { duration: 760, delay: 90 + b.i * 75, easing: 'cubic-bezier(.3,.75,.3,1)', fill: 'backwards' });
    drop.onfinish = () => { b.va += (b.i % 2 ? -1 : 1) * 0.3; b.vs += 0.009; wake(); };
  });
}

let lastX = null;
field.addEventListener('pointermove', (e) => {
  if (current) return;
  if (lastX !== null) {
    const hit = banners.find((b) => { const r = b.li.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right; });
    if (hit) { hit.va += clamp(e.clientX - lastX, -30, 30) * 0.006; wake(); }
  }
  lastX = e.clientX;
});
field.addEventListener('pointerleave', () => { lastX = null; });

/* opening: the banner's picture carries over into the opened world */
function apply(b) {
  current = b;
  line.classList.toggle('opened', !!b);
  view.hidden = !b;
  if (b) viewImg.src = b.photo;
  $$('[data-inside]', line).forEach((el) => { el.hidden = !b || el.dataset.inside !== b.slug; });
}
const carry = (b, on) => { b.cloth.firstElementChild.style.viewTransitionName = on ? 'realm' : ''; };
async function show(next) {
  const prev = current;
  const focus = () => (next ? line.querySelector(`[data-inside="${next.slug}"] h2`) : prev?.el)?.focus({ preventScroll: true });
  if (reduce) { apply(next); focus(); return; }
  if (!document.startViewTransition) {
    apply(next); focus();
    (next ? view : field).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: EASE });
    return;
  }
  if (next && !prev) carry(next, true);
  const vt = document.startViewTransition(async () => {
    if (next) carry(next, false);
    apply(next);
    if (next) await viewImg.decode().catch(() => {});
    else if (prev) carry(prev, true);
  });
  try { await vt.updateCallbackDone; focus(); await vt.finished; } catch { /* a newer transition replaced this one */ }
  if (prev) carry(prev, false);
}

banners.forEach((b) => {
  let start = null, moved = false;
  b.el.addEventListener('dragstart', (e) => e.preventDefault());
  b.el.addEventListener('pointerdown', (e) => { if (!e.button) { start = { x: e.clientX, y: e.clientY }; moved = false; } });
  b.el.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) > 7) { moved = true; b.el.setPointerCapture(e.pointerId); }
    if (!moved) return;
    b.pulled = dy > 60;
    b.hold = clamp(dy / 900, 0, 0.09);
    if (reduce) { b.s = b.hold; paint(b); } else wake();
  });
  const end = (e) => {
    if (!start) return;
    start = null; b.hold = null;
    if (reduce) { b.s = 0; paint(b); } else wake();
    if (b.pulled && e.type === 'pointerup') show(b);
    b.pulled = false;
  };
  b.el.addEventListener('pointerup', end);
  b.el.addEventListener('pointercancel', end);
  b.el.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (!moved || e.detail === 0) show(b);
    moved = false;
  });
  b.el.addEventListener('focus', () => { if (!current && b.el.matches(':focus-visible')) { b.va += 0.35; wake(); } });
});

line.addEventListener('click', (e) => {
  if (e.target.closest('[data-back]')) show(null);
  const s = e.target.closest('[data-step]');
  if (s && current) show(banners[(current.i + Number(s.dataset.step) + banners.length) % banners.length]);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && current && !document.documentElement.classList.contains('panel-open')) show(null); });

/* ---------- bolts and the product row ---------- */
const lengths = $$('[data-length]');
const arrows = $$('[data-slide]');
const row = () => lengths.find((l) => !l.hidden).querySelector('ul');
const ends = () => {
  const ul = row();
  arrows[0].disabled = ul.scrollLeft < 8;
  arrows[1].disabled = ul.scrollLeft > ul.scrollWidth - ul.clientWidth - 8;
};
/* the print slides off each picture, like cloth being drawn back */
function reveal(l) {
  if (reduce) return;
  $$('.veil', l).slice(0, 6).forEach((v, i) => {
    v.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(101%)', opacity: 1 }], { duration: 640, delay: 160 + i * 55, easing: EASE, fill: 'backwards' });
  });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-bolt]');
  if (b && b.getAttribute('aria-pressed') !== 'true') {
    $$('[data-bolt]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    lengths.forEach((l) => {
      l.hidden = l.dataset.length !== b.dataset.bolt;
      if (!l.hidden) { l.querySelector('ul').scrollLeft = 0; reveal(l); }
    });
    ends();
  }
  const s = e.target.closest('[data-slide]');
  if (s) row().scrollBy({ left: Number(s.dataset.slide) * row().clientWidth * 0.85, behavior: reduce ? 'auto' : 'smooth' });
});
$$('[data-pull]').forEach((ul) => {
  let from = null, moved = false;
  ul.addEventListener('scroll', ends, { passive: true });
  ul.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !e.button) { from = { x: e.clientX, s: ul.scrollLeft }; moved = false; } });
  addEventListener('pointermove', (e) => {
    if (!from) return;
    if (Math.abs(e.clientX - from.x) > 6) { moved = true; ul.classList.add('dragging'); }
    if (moved) ul.scrollLeft = from.s - (e.clientX - from.x);
  });
  addEventListener('pointerup', () => { from = null; ul.classList.remove('dragging'); });
  ul.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
});
addEventListener('resize', ends);
ends();

/* ---------- thread ---------- */
const thread = document.querySelector('[data-thread]');
const needle = document.querySelector('[data-needle]');
const seam = needle.parentElement;
const stations = $$('.stations li');
const max = Number(needle.max);
const sew = (v) => {
  needle.value = v;
  seam.style.setProperty('--p', v / max);
  const now = Math.floor(v + 0.02);
  stations.forEach((li, i) => { li.classList.toggle('on', i <= now); li.classList.toggle('now', i === now); });
  needle.setAttribute('aria-valuetext', stations[now].querySelector('button').textContent.trim());
};
needle.addEventListener('input', () => sew(Number(needle.value)));
needle.addEventListener('change', () => sew(Math.round(Number(needle.value))));
needle.addEventListener('keydown', (e) => {
  const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  sew(clamp(Math.round(Number(needle.value)) + d, 0, max));
});
document.addEventListener('click', (e) => { const s = e.target.closest('[data-station]'); if (s) sew(Number(s.dataset.station)); });
/* scrolling past the section draws the needle along too */
if (!reduce) {
  let queued = false;
  const follow = () => {
    queued = false;
    const r = seam.getBoundingClientRect();
    if (r.bottom < 0) return;
    sew(clamp((innerHeight * 0.85 - r.top) / (innerHeight * 0.5), 0, 1) * max);
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(follow); } }, { passive: true });
  thread.classList.add('live');
}
sew(0);

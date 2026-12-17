/* The washing line (canvas cloth you can brush, pull and open), the cloth shelf and the thread. */
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- the line ---------- */
const line = document.querySelector('[data-line]');
const field = line.querySelector('[data-field]');
const canvas = line.querySelector('[data-cloth]');
const ctx = canvas.getContext('2d');
const ROWS = 24;
const cloths = $$('.hang a', line).map((a, i) => {
  const img = new Image();
  img.src = a.dataset.photo;
  img.onload = () => wake();
  return { a, i, img, slug: a.dataset.realm, color: a.dataset.color, off: new Float32Array(ROWS + 1), vel: new Float32Array(ROWS + 1), box: null, pull: 0, open: 0 };
});
let W = 0, H = 0, current = null, visible = true, raf = 0, last = null;

function measure() {
  const f = field.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = f.width; H = f.height;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cloths.forEach((c) => {
    const li = c.a.parentElement;
    c.box = { x: li.offsetLeft, w: li.offsetWidth, h: li.offsetHeight };
  });
  wake();
}

const lerp = (a, b, t) => a + (b - a) * t;

function step(c, t) {
  const { off, vel } = c;
  for (let r = 1; r <= ROWS; r++) {
    const below = r < ROWS ? off[r + 1] : off[r];
    vel[r] += (off[r - 1] + below - 2 * off[r]) * 0.18 - off[r] * 0.012 + Math.sin(t / 900 + c.i * 1.7 + r * 0.16) * 0.012 * (r / ROWS);
    vel[r] *= 0.94;
  }
  for (let r = 1; r <= ROWS; r++) off[r] += vel[r];
}

function draw(c, alpha) {
  const o = c.open;
  const x = lerp(c.box.x, 0, o), w = lerp(c.box.w, W, o), h = lerp(c.box.h + c.pull, H, o);
  const ok = c.img.complete && c.img.naturalWidth;
  const scale = ok ? Math.max(w / c.img.naturalWidth, h / c.img.naturalHeight) : 1;
  const sx = ok ? (c.img.naturalWidth - w / scale) / 2 : 0, sy = ok ? (c.img.naturalHeight - h / scale) / 2 : 0;
  const rh = h / ROWS;
  ctx.globalAlpha = alpha;
  for (let r = 0; r < ROWS; r++) {
    const dx = ((c.off[r] + c.off[r + 1]) / 2) * (1 - o);
    const y = r * rh;
    if (ok) ctx.drawImage(c.img, sx, sy + y / scale, w / scale, rh / scale, x + dx, y, w, rh + 1);
    else { ctx.fillStyle = c.color; ctx.fillRect(x + dx, y, w, rh + 1); }
    // folds catch or lose the light according to how the row leans
    const lean = (c.off[r + 1] - c.off[r]) * (1 - o);
    if (Math.abs(lean) > 0.15) {
      ctx.fillStyle = lean > 0 ? `rgba(255,244,214,${Math.min(0.3, lean * 0.05)})` : `rgba(8,10,30,${Math.min(0.42, -lean * 0.07)})`;
      ctx.fillRect(x + dx, y, w, rh + 1);
    }
  }
  // dyed hem and loose warp threads
  const end = c.off[ROWS] * (1 - o);
  ctx.fillStyle = c.color; ctx.fillRect(x + end, h - 10, w, 10);
  ctx.strokeStyle = c.color; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let p = 4; p < w - 2; p += 7) { ctx.moveTo(x + end + p, h); ctx.lineTo(x + end + p + c.vel[ROWS] * 3, h + 8 + ((p * 13) % 9)); }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function frame(t) {
  raf = 0;
  if (!visible || document.hidden || !W || !cloths[0].box) return;
  ctx.clearRect(0, 0, W, H);
  let moving = !reduce;
  cloths.forEach((c) => {
    if (!reduce) step(c, t);
    const target = c === current ? 1 : 0;
    const next = reduce ? target : lerp(c.open, target, 0.11);
    c.open = Math.abs(next - target) < 0.002 ? target : next;
  });
  const front = current ? current.open : 0;
  cloths.filter((c) => c !== current).forEach((c) => draw(c, 1 - Math.max(front - c.open, 0)));
  if (current) draw(current, 1);
  // rail and pegs
  ctx.fillStyle = '#8a5f38'; ctx.fillRect(0, 0, W, 7);
  ctx.fillStyle = '#d6a23c';
  if (!current) cloths.forEach((c) => [0.2, 0.8].forEach((f) => ctx.fillRect(c.box.x + c.box.w * f - 3, 0, 6, 17)));
  if (moving) wake();
}
function wake() { if (!raf) raf = requestAnimationFrame(frame); }

/* brushing: the pointer drags the rows it passes over */
function brush(x, y, dx) {
  cloths.forEach((c) => {
    if (!c.box || x < c.box.x - 8 || x > c.box.x + c.box.w + 8 || y > c.box.h + 10) return;
    const at = (y / c.box.h) * ROWS;
    for (let r = 1; r <= ROWS; r++) c.vel[r] += Math.max(-14, Math.min(14, dx)) * 0.14 * Math.exp(-((r - at) ** 2) / 9);
  });
}
field.addEventListener('pointermove', (e) => {
  if (reduce || current) return;
  const f = field.getBoundingClientRect();
  const x = e.clientX - f.left;
  if (last !== null) brush(x, e.clientY - f.top, x - last);
  last = x;
});
field.addEventListener('pointerleave', () => { last = null; });

/* opening */
function show(c, focus = true) {
  current = c;
  line.classList.toggle('opened', !!c);
  $$('[data-inside]', line).forEach((el) => { el.hidden = !c || el.dataset.inside !== c.slug; });
  if (c && focus) line.querySelector(`[data-inside="${c.slug}"] h2`).focus({ preventScroll: true });
  wake();
}
function close() {
  if (!current) return;
  const a = current.a;
  show(null);
  a.focus({ preventScroll: true });
}

cloths.forEach((c) => {
  let start = null, pulled = false, moved = false;
  const set = (v) => { c.pull = v; c.a.style.setProperty('--pull', `${v}px`); wake(); };
  c.a.addEventListener('dragstart', (e) => e.preventDefault());
  c.a.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    start = { x: e.clientX, y: e.clientY }; pulled = false; moved = false;
  });
  c.a.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dy = e.clientY - start.y;
    if (!moved && Math.hypot(e.clientX - start.x, dy) > 7) { moved = true; c.a.setPointerCapture(e.pointerId); }
    if (!moved) return;
    pulled = dy > 60;
    set(Math.max(0, Math.min(90, dy * 0.5)));
  });
  const end = (e) => {
    if (!start) return;
    start = null; set(0);
    if (pulled && e.type === 'pointerup') { for (let r = 1; r <= ROWS; r++) c.vel[r] -= r * 0.06; show(c); }
  };
  c.a.addEventListener('pointerup', end);
  c.a.addEventListener('pointercancel', end);
  c.a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (!moved || e.detail === 0) show(c);
    moved = false;
  });
  c.a.addEventListener('focus', () => { if (!reduce && !current) { for (let r = 1; r <= ROWS; r++) c.vel[r] += r * 0.12; wake(); } });
});

line.addEventListener('click', (e) => {
  if (e.target.closest('[data-back]')) close();
  const s = e.target.closest('[data-step]');
  if (s && current) show(cloths[(current.i + Number(s.dataset.step) + cloths.length) % cloths.length]);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.documentElement.classList.contains('panel-open')) close(); });
addEventListener('pageshow', (e) => { if (e.persisted) wake(); });
document.addEventListener('visibilitychange', wake);
new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake(); }).observe(field);
new ResizeObserver(measure).observe(field);
line.classList.add('live');

/* ---------- cloth shelf ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-bolt]');
  if (!b) return;
  $$('[data-bolt]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  $$('[data-length]').forEach((l) => {
    const on = l.dataset.length === b.dataset.bolt;
    l.hidden = !on;
    // unrolls from the left like cloth off a bolt
    if (on && !reduce) l.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 620, easing: 'cubic-bezier(.3,.7,.2,1)' });
  });
});
$$('[data-pull]').forEach((ul) => {
  let from = null, moved = false;
  ul.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !e.button) { from = { x: e.clientX, s: ul.scrollLeft }; moved = false; } });
  addEventListener('pointermove', (e) => {
    if (!from) return;
    if (Math.abs(e.clientX - from.x) > 6) { moved = true; ul.classList.add('dragging'); }
    if (moved) ul.scrollLeft = from.s - (e.clientX - from.x);
  });
  addEventListener('pointerup', () => { from = null; ul.classList.remove('dragging'); });
  ul.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
});

/* ---------- thread ---------- */
const needle = document.querySelector('[data-needle]');
const stations = $$('.stations li');
const max = Number(needle.max);
const sew = (v) => {
  needle.value = v;
  needle.parentElement.style.setProperty('--p', v / max);
  const on = Math.round(v);
  stations.forEach((li, i) => li.classList.toggle('on', i === on));
  needle.setAttribute('aria-valuetext', stations[on].textContent.trim());
};
needle.addEventListener('input', () => sew(Number(needle.value)));
needle.addEventListener('change', () => sew(Math.round(Number(needle.value))));
needle.addEventListener('keydown', (e) => {
  const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  sew(Math.max(0, Math.min(max, Math.round(Number(needle.value)) + d)));
});
document.addEventListener('click', (e) => { const s = e.target.closest('[data-station]'); if (s) sew(Number(s.dataset.station)); });
sew(0);

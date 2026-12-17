/* The explorable stage. Shared: collections, paging, the piece viewer. Per realm: one mechanic.
   Every object is a real button, so keyboard and screen readers reach everything a pointer can. */
const root = document.querySelector('[data-stage]');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = () => root.clientWidth < 720;
const field = root.querySelector('[data-field]');
const world = root.dataset.stage;
const groups = JSON.parse(root.querySelector('[data-stage-data]').textContent);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

/* one object in the space: photo, name, price */
const piece = (it, i) => {
  const b = el('button', 'obj'); b.type = 'button'; b.dataset.i = i; b.setAttribute('aria-label', `${it.name}, ${it.label}. Look at this piece`);
  const ph = el('span', 'obj-ph'), im = el('img'); im.src = it.thumb; im.alt = ''; im.draggable = false; ph.append(im);
  const tag = el('span', 'obj-tag'); tag.append(el('b', null, it.name), el('i', null, it.label));
  b.append(ph, tag); return b;
};

/* drag without stealing clicks: capture only once the pointer has really moved */
const drag = (node, { start, move, end }) => {
  let d = null, swallow = false;
  node.addEventListener('pointerdown', (e) => { if (e.button > 0) return; swallow = false; d = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, on: false, id: e.pointerId }; if (start?.(e) === false) d = null; });
  node.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on && Math.hypot(dx, dy) < 7) return;
    if (!d.on) { d.on = true; node.setPointerCapture(e.pointerId); node.classList.add('dragging'); }
    move({ dx, dy, mx: e.clientX - d.lx, my: e.clientY - d.ly, x: e.clientX, y: e.clientY }); d.lx = e.clientX; d.ly = e.clientY;
  });
  const up = () => { if (!d) return; if (d.on) { swallow = true; node.classList.remove('dragging'); end?.(); } d = null; };
  node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
  node.addEventListener('click', (e) => { if (swallow) { e.stopPropagation(); e.preventDefault(); swallow = false; } }, true);
};

/* animation loop that sleeps off-screen; under reduced motion it draws once per change */
const loop = (step) => {
  let raf = 0, seen = true, dead = false;
  const run = () => { raf = 0; if (dead) return; const more = step(performance.now() / 1000); if (more !== false && seen && !reduce && !document.hidden) raf = requestAnimationFrame(run); };
  const kick = () => { if (dead) return; if (reduce) run(); else if (!raf) raf = requestAnimationFrame(run); };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); }); io.observe(field);
  const vis = () => kick(); document.addEventListener('visibilitychange', vis);
  kick();
  return { kick, stop: () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('visibilitychange', vis); } };
};

/* ================= realm mechanics: (items, open, ctl) -> { size(), destroy?() } ================= */
/* a foliage clump drawn once: layered leaves with midribs and side veins, fanning from the root */
const foliage = (() => {
  const tones = [['#1f4524', '#3d6b32'], ['#2d5a2b', '#5d8c41'], ['#43702f', '#8db255'], ['#315f3a', '#6d9a5a']];
  const fan = [[-78, 118], [78, 118], [-52, 148], [52, 148], [-26, 168], [26, 168], [0, 180], [-64, 84], [64, 84], [-38, 112], [38, 112], [-12, 132], [14, 122], [-90, 66], [90, 66], [0, 92]];
  const defs = tones.map(([x, y], i) => `<linearGradient id="g${i}" x1="0" y1="1" x2="0" y2="0"><stop stop-color="${x}"/><stop offset="1" stop-color="${y}"/></linearGradient>`).join('');
  const leaf = ([deg, len], i) => {
    const w = len * 0.25;
    const veins = [0.3, 0.45, 0.6, 0.74].map((k) => `M0 ${-len * k}q${w * 0.45} ${-len * 0.04} ${w * 0.8} ${-len * 0.14}M0 ${-len * k}q${-w * 0.45} ${-len * 0.04} ${-w * 0.8} ${-len * 0.14}`).join('');
    return `<g transform="translate(150 236) rotate(${deg})"><path d="M0 0C${w * 1.5} ${-len * 0.28} ${w * 1.1} ${-len * 0.74} 0 ${-len}C${-w * 1.1} ${-len * 0.74} ${-w * 1.5} ${-len * 0.28} 0 0Z" fill="url(#g${i % 4})" stroke="#1b3a1f" stroke-width=".8"/><path d="M0 0L0 ${-len * 0.93}${veins}" fill="none" stroke="#cfe0a0" stroke-opacity=".45" stroke-width="1"/></g>`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="24 46 252 194" preserveAspectRatio="none"><defs>${defs}</defs>${fan.map(leaf).join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
})();

const mechanics = {
  /* a walk through a garden: drag to travel, pull foliage off each piece */
  nature: {
    per: () => 7,
    make(items, open, signal) {
      const wrap = el('div', 'n-walk'), back = el('div', 'n-layer n-far'), path = el('div', 'n-layer n-mid'), front = el('div', 'n-layer n-near');
      const step = narrow() ? 200 : 320; let x = 0, max = 0;
      const spots = items.map((it, i) => {
        const spot = el('div', 'n-spot'); spot.style.left = `${step * i + 40}px`; spot.style.top = `${[6, 20, 2, 26, 10][i % 5]}%`;
        const obj = piece(it, i), leaves = el('button', 'n-leaves'); leaves.type = 'button'; leaves.setAttribute('aria-label', `Move the leaves hiding ${it.name}`); leaves.style.backgroundImage = foliage;
        obj.onclick = () => open(i); obj.tabIndex = -1;
        const part = (tx, ty) => { leaves.classList.add('away'); leaves.style.transform = `translate(${tx}px, ${ty}px) rotate(${tx / 4}deg)`; obj.tabIndex = 0; leaves.tabIndex = -1; };
        leaves.onclick = () => { part(i % 2 ? 120 : -120, 90); obj.focus({ preventScroll: true }); };
        let bx = 0, by = 0;
        drag(leaves, { move: ({ dx, dy }) => { bx = dx; by = dy; leaves.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 6}deg)`; }, end: () => { if (Math.hypot(bx, by) > 70) part(bx, by); else leaves.style.transform = ''; } });
        leaves.addEventListener('pointerdown', (e) => e.stopPropagation());
        spot.append(obj, leaves); path.append(spot); return spot;
      });
      const go = (v) => { x = clamp(v, 0, max); path.style.transform = `translateX(${-x}px)`; back.style.transform = `translateX(${-x * 0.35}px)`; front.style.transform = `translateX(${-x * 1.5}px)`; };
      for (let i = 0; i < 14; i++) { const l = el('i'); l.style.cssText = `left:${i * 290 + (i % 3) * 40}px;height:${34 + (i % 4) * 8}%;background-image:${foliage};transform:rotate(${(i % 5) * 7 - 14}deg)`; front.append(l); const f = el('i'); f.style.cssText = `left:${i * 150}px;height:${40 + (i % 3) * 14}%;background-image:${foliage}`; back.append(f); }
      wrap.append(back, path, front); field.append(wrap);
      let base = 0; drag(wrap, { start: () => { base = x; }, move: ({ dx }) => go(base - dx) });
      wrap.addEventListener('focusin', (e) => { const s = e.target.closest('.n-spot'); if (s) { wrap.scrollLeft = 0; go(s.offsetLeft - field.clientWidth / 2 + 100); } }, { signal });
      field.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(x - step); if (e.key === 'ArrowRight') go(x + step); }, { signal });
      return { size: () => { max = Math.max(0, step * spots.length + 60 - field.clientWidth); go(x); } };
    },
  },

  /* the sun is the control: pieces take on colour and throw shadows according to where it stands */
  sunset: {
    per: () => (narrow() ? 4 : 6),
    make(items, open, signal) {
      const sky = el('div', 's-sky'), sun = el('button', 's-sun'), land = el('div', 's-land');
      sun.type = 'button'; sun.setAttribute('role', 'slider'); sun.setAttribute('aria-label', 'The sun. Left and right arrows move it'); sun.setAttribute('aria-valuemin', '0'); sun.setAttribute('aria-valuemax', '100');
      let at = 0.12, goal = 0.12;
      const objs = items.map((it, i) => { const b = piece(it, i); b.onclick = () => { const c = (i + 0.5) / items.length; if (narrow() || Math.abs(c - at) < 0.6 / items.length + 0.06) open(i); else { goal = c; anim.kick(); } }; b.onfocus = () => { if (b.matches(':focus-visible')) { goal = (i + 0.5) / items.length; anim.kick(); } }; land.append(b); return b; });
      field.append(sky, sun, land);
      const anim = loop(() => {
        at = reduce ? goal : at + (goal - at) * 0.12;
        const h = field.clientHeight;
        sun.style.left = `${at * 100}%`; sun.style.top = `${h * (0.42 - Math.sin(at * Math.PI) * 0.22)}px`; sun.setAttribute('aria-valuenow', String(Math.round(at * 100)));
        sky.style.setProperty('--dusk', String(clamp((at - 0.4) / 0.6, 0, 1))); sky.style.setProperty('--sx', `${at * 100}%`);
        objs.forEach((o, i) => {
          const c = (i + 0.5) / items.length, d = c - at, lit = narrow() ? clamp(1 - Math.abs(d) * 1.1, 0.55, 1) : clamp(1 - (Math.abs(d) - 0.1) * 2.8, 0.34, 1);
          o.style.setProperty('--lit', lit.toFixed(2)); o.style.setProperty('--skew', `${clamp(-d * 70, -52, 52)}deg`); o.classList.toggle('lit', lit > 0.85);
        });
        return Math.abs(goal - at) > 0.001;
      });
      const to = (cx) => { const r = field.getBoundingClientRect(); goal = at = clamp((cx - r.left) / r.width, 0.02, 0.98); anim.kick(); };
      drag(sun, { move: ({ x }) => to(x) }); drag(sky, { move: ({ x }) => to(x) });
      sky.addEventListener('click', (e) => { const r = field.getBoundingClientRect(); goal = clamp((e.clientX - r.left) / r.width, 0.02, 0.98); anim.kick(); });
      sun.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); goal = clamp(goal + (e.key === 'ArrowLeft' ? -0.08 : 0.08), 0.02, 0.98); anim.kick(); } }, { signal });
      return { size: () => anim.kick(), destroy: anim.stop };
    },
  },

  /* a real hanging cloth (verlet grid) on a rail; draw it aside to uncover the pieces */
  textile: {
    per: () => (narrow() ? 4 : 8),
    make(items, open, signal) {
      const rack = el('div', 't-rack'), cv = el('canvas', 't-cloth'), btn = el('button', 't-draw', 'Draw the curtain'), g = cv.getContext('2d');
      btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
      items.forEach((it, i) => { const b = piece(it, i); b.onclick = () => open(i); rack.append(b); });
      field.append(rack, cv, btn);
      const COLS = 26, ROWS = 16; let pts = [], W = 0, H = 0, openness = 0, goal = 0, grab = null, calm = 0;
      const home = (c) => { const x0 = (c / COLS) * W; return W - (W - x0) * (1 - 0.9 * openness); };
      const reset = () => { pts = []; for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) { const x = home(c), y = (r / ROWS) * H; pts.push({ x, y, px: x, py: y }); } };
      const P = (c, r) => pts[r * (COLS + 1) + c];
      const link = (a, b, len) => { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d <= len) return; const k = (d - len) / d / 2; a.x += dx * k; a.y += dy * k; b.x -= dx * k; b.y -= dy * k; };
      const draw = () => {
        g.clearRect(0, 0, W, H);
        for (let c = 0; c < COLS; c++) {
          const a = P(c, 0), b = P(c + 1, 0), fold = 1 - clamp((b.x - a.x) / (W / COLS), 0, 1);
          g.beginPath(); for (let r = 0; r <= ROWS; r++) g.lineTo(P(c, r).x, P(c, r).y); for (let r = ROWS; r >= 0; r--) g.lineTo(P(c + 1, r).x + 0.8, P(c + 1, r).y); g.closePath();
          g.fillStyle = ['#e9dcc0', '#e3d3b2', '#17306a', '#e9dcc0', '#e3d3b2', '#a8482b'][c % 6]; g.fill();
          g.fillStyle = `rgba(40,20,10,${0.14 + Math.sin(c * 1.15) * 0.14 + fold * 0.3})`; g.fill();
          g.strokeStyle = 'rgba(255,250,235,.28)'; g.lineWidth = 1;
          for (const k of [0.25, 0.5, 0.75]) { g.beginPath(); for (let r = 0; r <= ROWS; r++) g.lineTo(P(c, r).x + (P(c + 1, r).x - P(c, r).x) * k, P(c, r).y); g.stroke(); }
        }
        g.strokeStyle = 'rgba(70,45,20,.28)'; g.lineWidth = 1;
        for (let r = 1; r <= ROWS; r++) { g.beginPath(); for (let c = 0; c <= COLS; c++) g.lineTo(P(c, r).x, P(c, r).y); g.stroke(); }
        for (const r of [3, 4, ROWS - 4]) { g.strokeStyle = r === 4 ? '#c99a2e' : '#a8482b'; g.lineWidth = 7; g.setLineDash([9, 5]); g.beginPath(); for (let c = 0; c <= COLS; c++) g.lineTo(P(c, r).x, P(c, r).y); g.stroke(); }
        g.setLineDash([]); g.strokeStyle = '#c99a2e'; g.lineWidth = 3; g.beginPath(); for (let c = 0; c <= COLS; c++) g.lineTo(P(c, ROWS).x, P(c, ROWS).y - 14); g.stroke();
        cv.style.clipPath = `inset(0 0 0 ${Math.max(0, Math.min(...Array.from({ length: ROWS + 1 }, (_, r) => P(0, r).x)) - 2)}px)`;
      };
      const anim = loop(() => {
        openness = reduce ? goal : openness + (goal - openness) * 0.09;
        if (reduce) { reset(); draw(); return false; }
        for (const p of pts) { const vx = (p.x - p.px) * 0.965, vy = (p.y - p.py) * 0.965; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 0.45; }
        const dx = (W * (1 - 0.9 * openness)) / COLS * -0 + (W / COLS), dy = H / ROWS;
        for (let k = 0; k < 4; k++) {
          for (let c = 0; c <= COLS; c++) { const p = P(c, 0); p.x = home(c); p.y = 0; }
          if (grab) { const p = P(grab.c, grab.r); p.x = grab.x; p.y = grab.y; }
          for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) { if (c < COLS) link(P(c, r), P(c + 1, r), dx * (1 - 0.6 * openness)); if (r < ROWS) link(P(c, r), P(c, r + 1), dy); }
        }
        draw();
        calm = grab || Math.abs(goal - openness) > 0.002 ? 0 : calm + 1;
        return calm < 160;
      });
      const setOpen = (v) => { goal = v; calm = 0; const on = v > 0.5; btn.setAttribute('aria-pressed', String(on)); btn.textContent = on ? 'Close the curtain' : 'Draw the curtain'; anim.kick(); };
      const local = (x, y) => { const r = cv.getBoundingClientRect(); return [x - r.left, y - r.top]; };
      let base = 0;
      drag(cv, {
        start: (e) => { const [x, y] = local(e.clientX, e.clientY); let best = null, bd = 1e9; for (let r = 1; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) { const d = (P(c, r).x - x) ** 2 + (P(c, r).y - y) ** 2; if (d < bd) { bd = d; best = { c, r }; } } grab = { ...best, x, y }; base = openness; calm = 0; },
        move: ({ x, y, dx }) => { if (!grab) return; [grab.x, grab.y] = local(x, y); goal = clamp(base + dx / (W * 0.7), 0, 1); openness = goal; calm = 0; anim.kick(); },
        end: () => { grab = null; setOpen(goal > 0.3 ? 1 : 0); },
      });
      cv.addEventListener('pointerup', () => { grab = null; anim.kick(); });
      cv.addEventListener('pointermove', (e) => { if (grab || reduce || e.pointerType !== 'mouse') return; const [x, y] = local(e.clientX, e.clientY); for (const p of pts) if ((p.x - x) ** 2 + (p.y - y) ** 2 < 2500) p.x += e.movementX * 0.35; calm = 0; anim.kick(); });
      btn.onclick = () => setOpen(goal > 0.5 ? 0 : 1);
      rack.addEventListener('focusin', () => { if (goal < 0.5) setOpen(1); }, { signal });
      return { size: () => { W = cv.clientWidth; H = cv.clientHeight; const dpr = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); reset(); calm = 0; anim.kick(); }, destroy: anim.stop };
    },
  },

  /* a corridor in real 3D; walking moves the camera, works hang on both walls */
  art: {
    per: () => 10,
    make(items, open, signal) {
      const hall = el('div', 'a-hall'), room = el('div', 'a-room'), walk = el('div', 'a-walk');
      const GAP = 340; let cam = 0, goal = 0; const max = Math.max(0, (items.length - 3) * GAP * 0.5 + GAP * 0.5);
      const works = items.map((it, i) => { const b = piece(it, i); b.onclick = () => open(i); b.onfocus = () => { if (b.matches(':focus-visible')) { goal = clamp(Math.floor(i / 2) * GAP, 0, max); anim.kick(); } }; room.append(b); return b; });
      for (const [t, d] of [['Step back', -1], ['Step forward', 1]]) { const b = el('button', null, t); b.type = 'button'; b.onclick = () => { goal = clamp(goal + d * GAP, 0, max); anim.kick(); }; walk.append(b); }
      hall.append(el('div', 'a-floor'), room); field.append(hall, walk);
      const anim = loop(() => {
        cam = reduce ? goal : cam + (goal - cam) * 0.1;
        const side = narrow() ? field.clientWidth * 0.36 : Math.min(470, field.clientWidth * 0.33);
        works.forEach((o, i) => {
          const s = i % 2 ? 1 : -1, z = -Math.floor(i / 2) * GAP - (s > 0 ? GAP * 0.45 : 0) + cam;
          o.style.transform = `translate(-50%, -50%) translate3d(${s * side}px, 0, ${z}px) rotateY(${s * (narrow() ? -24 : -38)}deg)`;
          const vis = z > 260 ? 0 : clamp(1 + z / (GAP * 4.4), 0.12, 1); o.style.opacity = vis; o.style.pointerEvents = vis < 0.3 ? 'none' : ''; o.style.visibility = z > 260 ? 'hidden' : '';
        });
        return Math.abs(goal - cam) > 0.5;
      });
      let base = 0;
      drag(hall, { start: () => { base = goal; }, move: ({ dx, dy }) => { goal = clamp(base + (Math.abs(dx) > Math.abs(dy) ? -dx : dy) * 3, 0, max); anim.kick(); } });
      field.addEventListener('keydown', (e) => { if (['ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); goal = clamp(goal + (e.key === 'ArrowUp' ? GAP : -GAP), 0, max); anim.kick(); } }, { signal });
      return { size: () => anim.kick(), destroy: anim.stop };
    },
  },

  /* a colonnade of carved double doors; a lamp follows you along it */
  heritage: {
    per: () => 6,
    make(items, open, signal) {
      const lane = el('div', 'h-lane'), all = el('button', 'h-all', 'Open every door'); all.type = 'button';
      const bays = items.map((it, i) => {
        const bay = el('div', 'h-bay'), obj = piece(it, i), door = el('button', 'h-door'); door.type = 'button'; door.setAttribute('aria-label', `Open the door to ${it.name}`);
        door.append(el('span', 'h-leaf h-l'), el('span', 'h-leaf h-r'), el('span', 'h-plate', it.name)); obj.tabIndex = -1; obj.onclick = () => open(i);
        door.onclick = () => { bay.classList.add('is-open'); obj.tabIndex = 0; door.tabIndex = -1; obj.focus({ preventScroll: true }); };
        bay.append(obj, door); lane.append(bay); return bay;
      });
      all.onclick = () => bays.forEach((b, i) => setTimeout(() => { b.classList.add('is-open'); b.querySelector('.obj').tabIndex = 0; b.querySelector('.h-door').tabIndex = -1; }, reduce ? 0 : i * 130));
      field.append(lane, all, el('div', 'h-lamp'));
      field.addEventListener('pointermove', (e) => { const r = field.getBoundingClientRect(); field.style.setProperty('--mx', `${e.clientX - r.left}px`); field.style.setProperty('--my', `${e.clientY - r.top}px`); }, { signal });
      let base = 0;
      drag(lane, { start: (e) => { base = lane.scrollLeft; return e.pointerType === 'mouse'; }, move: ({ dx }) => { lane.scrollLeft = base - dx; } });
      return { size() {} };
    },
  },

  /* a ring you can spin; whatever reaches the top is "playing" */
  music: {
    per: () => 10,
    make(items, open, signal) {
      const ring = el('div', 'm-ring'), bars = el('div', 'm-bars'), now = el('button', 'm-now'), turn = el('div', 'm-turn');
      now.type = 'button'; for (let i = 0; i < 40; i++) bars.append(el('i'));
      const n = items.length, seg = (Math.PI * 2) / n; let a = 0, goal = 0, vel = 0, holding = false, front = -1, ac = null;
      const objs = items.map((it, i) => { const b = piece(it, i); b.onclick = () => { if (i === front) open(i); else spinTo(i); }; b.onfocus = () => { if (b.matches(':focus-visible')) spinTo(i); }; ring.append(b); return b; });
      const spinTo = (i) => { const want = -i * seg; goal = want + Math.round((a - want) / (Math.PI * 2)) * Math.PI * 2; vel = 0; anim.kick(); };
      const tick = (i) => { if (document.querySelector('#snd-toggle')?.getAttribute('aria-pressed') !== 'true') return; ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = [262, 294, 330, 392, 440][i % 5]; g.gain.setValueAtTime(0.12 * (document.querySelector('#snd-vol').value / 100), ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.5); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.55); };
      for (const [t, d] of [['Turn left', 1], ['Turn right', -1]]) { const b = el('button', null, t); b.type = 'button'; b.onclick = () => spinTo((front + (d > 0 ? n - 1 : 1)) % n); turn.append(b); }
      now.onclick = () => open(front);
      field.append(bars, ring, now, turn);
      const anim = loop((t) => {
        const prev = a;
        if (!holding) {
          if (Math.abs(vel) > 0.004 && !reduce) { a += vel; vel *= 0.95; goal = Math.round(a / seg) * seg; }
          else a = reduce ? goal : a + (goal - a) * 0.12;
        }
        const rx = Math.min(field.clientWidth * 0.39, 420), ry = Math.min(field.clientHeight * (narrow() ? 0.2 : 0.3), 210);
        let best = 0, by = -2;
        objs.forEach((o, i) => { const th = i * seg + a, c = Math.cos(th), top = (c + 1) / 2; o.style.transform = `translate(-50%, -50%) translate(${Math.sin(th) * rx}px, ${-c * ry}px) scale(${0.55 + top ** 3 * 0.65})`; o.style.zIndex = Math.round(top * 20); o.style.opacity = 0.45 + top * 0.55; if (c > by) { by = c; best = i; } });
        if (best !== front) { if (front >= 0) tick(best); front = best; objs.forEach((o, i) => o.classList.toggle('front', i === best)); now.replaceChildren(el('b', null, items[best].name), el('span', null, items[best].label), el('em', null, 'Look at this piece')); }
        const speed = Math.min(1, Math.abs(a - prev) * 14);
        [...bars.children].forEach((bar, i) => { bar.style.transform = `scaleY(${0.12 + speed * Math.abs(Math.sin(i * 0.7 + t * 9))})`; });
        return holding || Math.abs(goal - a) > 0.002 || Math.abs(vel) > 0.004 || speed > 0.01;
      });
      let last = 0;
      const angle = (x, y) => { const r = ring.getBoundingClientRect(); return Math.atan2(x - (r.left + r.width / 2), -(y - (r.top + r.height / 2))); };
      drag(ring, {
        start: (e) => { last = angle(e.clientX, e.clientY); vel = 0; },
        move: ({ x, y, mx }) => { holding = true; let d = e_touch ? mx / 200 : angle(x, y) - last; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; a += d; vel = d; last = angle(x, y); anim.kick(); },
        end: () => { holding = false; goal = Math.round(a / seg) * seg; anim.kick(); },
      });
      let e_touch = false; ring.addEventListener('pointerdown', (e) => { e_touch = e.pointerType === 'touch'; }, true);
      field.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); spinTo((front + (e.key === 'ArrowLeft' ? n - 1 : 1)) % n); } }, { signal });
      return { size: () => anim.kick(), destroy: anim.stop };
    },
  },

  /* pieces adrift at different depths; orbit to look around, arches lead to other collections */
  dreamscape: {
    per: () => (narrow() ? 5 : 9),
    make(items, open, signal, ctl) {
      const space = el('div', 'd-space'), scene = el('div', 'd-scene'), moves = el('div', 'd-moves');
      const AT = [[-0.34, -0.14, 40], [0.02, 0.1, 150], [0.33, -0.1, -30], [-0.15, 0.24, -180], [0.19, 0.26, -90], [-0.42, 0.2, -300], [0.44, 0.18, -260], [-0.06, -0.26, -340], [0.2, -0.24, -420]];
      const MAT = [[-0.22, -0.16, 0], [0.22, -0.04, 90], [-0.2, 0.18, -120], [0.2, 0.26, -220], [0, -0.28, -330]];
      let ry = 0, rx = 0, z = 0, gry = 0, grx = 0, gz = 0;
      const things = items.map((it, i) => { const b = piece(it, i); b.onclick = () => open(i); space.append; scene.append(b); return { n: b, p: (narrow() ? MAT : AT)[i % (narrow() ? 5 : 9)] }; });
      [-1, 1].forEach((s) => { const g = ctl.neighbour(s), p = el('button', 'd-arch'); p.type = 'button'; p.append(el('span', null, g.name)); p.setAttribute('aria-label', `Go through the arch to ${g.name}`); p.onclick = () => ctl.to(g.index); scene.append(p); things.push({ n: p, p: [s * (narrow() ? 0.3 : 0.43), narrow() ? -0.34 : -0.06, 40] }); });
      for (const [t, d] of [['Drift closer', 1], ['Drift away', -1]]) { const b = el('button', null, t); b.type = 'button'; b.onclick = () => { gz = clamp(gz + d * 160, -160, 480); anim.kick(); }; moves.append(b); }
      space.append(scene); field.append(space, moves);
      const anim = loop((t) => {
        const k = reduce ? 1 : 0.08; ry += (gry - ry) * k; rx += (grx - rx) * k; z += (gz - z) * k;
        const W = field.clientWidth, H = field.clientHeight;
        scene.style.transform = `translateZ(${z}px) rotateX(${rx}deg) rotateY(${ry}deg)`;
        things.forEach((o, i) => { const bob = reduce ? 0 : Math.sin(t * 0.8 + i * 1.7) * 9; o.n.style.transform = `translate(-50%, -50%) translate3d(${o.p[0] * W}px, ${o.p[1] * H + bob}px, ${o.p[2]}px) rotateY(${-ry}deg) rotateX(${-rx}deg)`; });
        return true;
      });
      let by = 0, bx = 0;
      drag(space, { start: () => { by = gry; bx = grx; }, move: ({ dx, dy }) => { gry = clamp(by + dx / 9, -38, 38); grx = clamp(bx - dy / 14, -16, 16); anim.kick(); } });
      field.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || space.classList.contains('dragging')) return; const r = field.getBoundingClientRect(); gry = ((e.clientX - r.left) / r.width - 0.5) * 14; grx = -((e.clientY - r.top) / r.height - 0.5) * 8; }, { signal });
      return { size: () => anim.kick(), destroy: anim.stop };
    },
  },
};

/* ================= collections and paging ================= */
const mech = mechanics[world];
let col = Math.max(0, groups.findIndex((g) => g.items.length >= 6)), page = 0, live = null, abort = null, shown = [];
const pages = () => Math.ceil(groups[col].items.length / mech.per());
const ctl = {
  neighbour: (s) => { const index = (col + s + groups.length) % groups.length; return { index, name: groups[index].name }; },
  to: (i) => { col = i; page = 0; build(); field.querySelector('button')?.focus({ preventScroll: true }); },
};
function build() {
  abort?.abort(); live?.destroy?.(); abort = new AbortController(); field.replaceChildren(); field.removeAttribute('style');
  page = clamp(page, 0, pages() - 1);
  const per = mech.per(); shown = groups[col].items.slice(page * per, page * per + per);
  live = mech.make(shown, (i) => view(page * per + i), abort.signal, ctl);
  live.size();
  root.querySelectorAll('[data-col]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.col) === col)));
  root.querySelector('[data-pageno]').textContent = `${page * per + 1}–${page * per + shown.length} of ${groups[col].items.length}`;
  root.querySelectorAll('[data-page]').forEach((b) => { b.disabled = Number(b.dataset.page) < 0 ? page === 0 : page >= pages() - 1; });
}
root.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => { col = Number(b.dataset.col); page = 0; build(); }));
root.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => { page += Number(b.dataset.page); build(); }));

/* ================= the piece viewer ================= */
const dlg = root.querySelector('[data-viewer]');
const $v = (s) => dlg.querySelector(s);
const card = $v('[data-card]'), fav = $v('[data-vfav]'), shot = $v('[data-vshot]'), big = $v('[data-vimg]');
let cur = 0, size = '';
const saved = () => { try { return JSON.parse(localStorage.getItem('ashta-saved') || '[]'); } catch { return []; } };
function view(i) {
  const list = groups[col].items; cur = (i + list.length) % list.length; const it = list[cur]; size = '';
  Object.assign(card.dataset, { slug: it.slug, name: it.name, price: it.price ?? '', img: it.thumb });
  $v('[data-vcol]').textContent = `${it.col}. ${it.line}`;
  $v('[data-vname]').textContent = it.name; $v('[data-vprice]').textContent = it.label;
  big.src = it.big[0]; big.alt = it.name; shot.classList.remove('zoom');
  const th = $v('[data-vthumbs]'); th.replaceChildren();
  if (it.big.length > 1) it.big.forEach((src, k) => { const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', `View ${k + 1} of ${it.name}`); b.setAttribute('aria-pressed', String(!k)); const im = el('img'); im.src = src; im.alt = ''; b.append(im); b.onclick = () => { big.src = src; [...th.children].forEach((c) => c.setAttribute('aria-pressed', String(c === b))); }; th.append(b); });
  const facts = $v('[data-vfacts]'); facts.replaceChildren();
  for (const [k, v] of [['Fabric', it.fabric], ['Pattern', it.pattern], ['About', it.about], ['Note', it.note], ['Making', it.made ? 'Made to order' : '']]) if (v) facts.append(el('dt', null, k), el('dd', null, v));
  const sizes = $v('[data-vsizes]'); sizes.querySelectorAll('label').forEach((n) => n.remove()); sizes.hidden = !it.sizes || !it.stock || !it.price;
  if (!sizes.hidden) for (const s of ['XS', 'S', 'M', 'L', 'XL', '2XL']) { const l = el('label'), r = el('input'); r.type = 'radio'; r.name = 'v-size'; r.value = s; r.onchange = () => { size = s; $v('[data-vsay]').textContent = ''; }; l.append(r, el('span', null, s)); sizes.append(l); }
  const opts = $v('[data-vopts]'); opts.replaceChildren();
  if (it.stock) for (const [k, list2] of Object.entries(it.opts)) { const l = el('label', null, k.startsWith('neck') ? 'Neckline' : k.startsWith('sleeve') ? 'Sleeves' : k[0].toUpperCase() + k.slice(1).replace(/_/g, ' ')), sel = el('select'); sel.name = k; sel.append(new Option('Decide with Ashta', '')); for (const o of list2) sel.append(new Option(o, o)); l.append(sel); opts.append(l); }
  const add = $v('[data-vadd]'); add.disabled = !it.stock || !it.price; add.textContent = !it.stock ? 'Currently unavailable' : it.price ? 'Add to bag' : 'Ask us about this piece';
  const on = saved().some((s) => s.slug === it.slug);
  Object.assign(fav.dataset, { fav: it.slug, name: it.name }); fav.setAttribute('aria-pressed', String(on)); fav.setAttribute('aria-label', `${on ? 'Remove from saved' : 'Save'}: ${it.name}`);
  $v('[data-vlink]').href = `/products/${it.slug}/`; $v('[data-vsay]').textContent = '';
  if (!dlg.open) dlg.showModal();
}
$v('[data-vadd]').addEventListener('click', () => {
  const it = groups[col].items[cur], say = $v('[data-vsay]');
  if (it.sizes && !size) { say.textContent = 'Choose a size first.'; $v('[data-vsizes] input')?.focus(); return; }
  const opts = Object.fromEntries([...dlg.querySelectorAll('[data-vopts] select')].filter((s) => s.value).map((s) => [s.name, s.value]));
  window.AshtaCart.add({ slug: it.slug, name: it.name, price: it.price, img: it.thumb, size: it.sizes ? size : '', opts });
  say.textContent = `Added to your bag${size && it.sizes ? `, size ${size}` : ''}.`;
  if (!reduce) shot.animate([{ transform: 'none' }, { transform: 'scale(.94) rotate(-1.5deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
});
$v('[data-vclose]').onclick = () => dlg.close();
$v('[data-vbag]').onclick = () => { dlg.close(); document.querySelector('.w-head [data-open=cart]')?.click(); };
dlg.querySelectorAll('[data-vstep]').forEach((b) => { b.onclick = () => view(cur + Number(b.dataset.vstep)); });
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
shot.addEventListener('pointermove', (e) => { const r = shot.getBoundingClientRect(); shot.style.setProperty('--zx', `${((e.clientX - r.left) / r.width) * 100}%`); shot.style.setProperty('--zy', `${((e.clientY - r.top) / r.height) * 100}%`); });
shot.addEventListener('click', () => shot.classList.toggle('zoom'));
shot.tabIndex = 0; shot.setAttribute('role', 'button'); shot.setAttribute('aria-label', 'Zoom the photo');
shot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shot.classList.toggle('zoom'); } });

/* ================= the plain list stays one press away ================= */
const list = document.getElementById('pieces'), toggle = root.querySelector('[data-list]');
const showList = (on) => { list.hidden = !on; toggle.setAttribute('aria-expanded', String(on)); toggle.textContent = on ? 'Hide the list' : 'List every piece'; dispatchEvent(new Event('ashta:relayout')); };
showList(location.hash === '#pieces');
toggle.addEventListener('click', () => { showList(list.hidden); if (!list.hidden) list.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });

build();
let w = field.clientWidth, t = 0;
addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (field.clientWidth !== w) { w = field.clientWidth; build(); } else live.size(); }, 180); });

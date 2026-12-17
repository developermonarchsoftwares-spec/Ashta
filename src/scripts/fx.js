/* Ambient particles on a single 2D canvas. Pauses off-screen / hidden tab; one still frame under reduced motion. */
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia('(pointer: coarse)').matches;
const TINT = { leaves: ['#4a5d2e', '#7f9250', '#d6a23c'], dust: ['#fff1c2', '#ffc860'], threads: ['#27408b', '#a65a3a'], motes: ['#ffe9a8', '#fff7d6'], kolam: ['#c7993b', '#e0c79a'], notes: ['#c9a24a', '#f3ead6'], orbs: ['#ffffff', '#e7b8c8', '#cdbfe6'] };
const rnd = (a, b) => a + Math.random() * (b - a);
export function startFx(canvas) {
  const kind = canvas.dataset.fx; const cols = TINT[kind] || TINT.motes;
  const ctx = canvas.getContext('2d'); let w = 0, h = 0, visible = true, t0 = performance.now();
  const n = coarse ? 18 : 40;
  const ps = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), s: rnd(0.4, 1), p: Math.random() * 6.28, c: cols[(Math.random() * cols.length) | 0] }));
  const size = () => { const dpr = Math.min(devicePixelRatio || 1, 1.5); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const draw = (now) => {
    const t = (now - t0) / 1000; ctx.clearRect(0, 0, w, h);
    for (const q of ps) {
      let x = q.x * w, y = q.y * h, r = 2 + q.s * 5, a = 0.55;
      if (kind === 'leaves') { y = ((q.y + t * 0.02 * q.s) % 1) * h; x += Math.sin(t * 0.6 + q.p) * 30; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.7 + q.p)); ctx.fillStyle = q.c; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(0, 0, r * 2, r, 0, 0, 6.3); ctx.fill(); ctx.restore(); continue; }
      if (kind === 'dust') { y = h - ((q.y + t * 0.015 * q.s) % 1) * h; x += Math.sin(t * 0.3 + q.p) * 18; a = 0.5; }
      if (kind === 'threads') { x = ((q.x + t * 0.012 * q.s) % 1) * w; ctx.strokeStyle = q.c; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 40, y - 20 + Math.sin(t + q.p) * 14, x + 80, y + 20, x + 140 * q.s, y); ctx.stroke(); continue; }
      if (kind === 'motes') { y = ((q.y - t * 0.01 * q.s + 1) % 1) * h; r = 1.5 + q.s * 3.5; a = 0.35 + 0.3 * Math.sin(t * 1.4 + q.p); }
      if (kind === 'kolam') { y = h - ((q.y + t * 0.02 * q.s) % 1) * h; ctx.save(); ctx.translate(x, y); ctx.rotate(0.785); ctx.globalAlpha = 0.6; ctx.fillStyle = q.c; ctx.fillRect(-r / 1.5, -r / 1.5, r * 1.3, r * 1.3); ctx.restore(); continue; }
      if (kind === 'notes') { const k = (t * 0.25 * q.s + q.p) % 1; ctx.strokeStyle = q.c; ctx.globalAlpha = 0.5 * (1 - k); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, k * 70 * q.s, 0, 6.3); ctx.stroke(); continue; }
      if (kind === 'orbs') { y = ((q.y - t * 0.012 * q.s + 1) % 1) * h; x += Math.sin(t * 0.4 + q.p) * 24; r = 6 + q.s * 16; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, q.c); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = 0.5; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); continue; }
      ctx.globalAlpha = a; ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(x, y, r / 2, 0, 6.3); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  const loop = (now) => { if (visible && !document.hidden) draw(now); requestAnimationFrame(loop); };
  size(); addEventListener('resize', size);
  if (reduce) { draw(t0 + 4000); return; }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  requestAnimationFrame(loop);
}
export const startAll = () => document.querySelectorAll('canvas[data-fx]').forEach(startFx);

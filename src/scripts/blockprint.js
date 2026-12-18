// Stamps the eight-pointed block across each [data-print] field once, row by row, the way a
// printer works along the table. Each impression lands with its own ink weight and a hair of
// misregistration, as real hand-block prints do. Static repeat stays in place with reduced motion.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const TILE = 72;

const stamp = (el) => {
  const { width, height } = el.getBoundingClientRect();
  if (!width || !height) return;
  const cols = Math.ceil(width / TILE), rows = Math.ceil(height / TILE);
  const step = Math.max(4, Math.min(14, 1500 / (cols * rows)));
  const frag = document.createDocumentFragment();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = document.createElement('i');
      i.style.cssText = `left:${c * TILE}px;top:${r * TILE}px;--t:${Math.round((r * cols + c) * step)}ms;--k:${(0.55 + Math.random() * 0.45).toFixed(2)};--r:${((Math.random() - 0.5) * 1.4).toFixed(2)}deg;--dx:${((Math.random() - 0.5) * 1.2).toFixed(1)}px;--dy:${((Math.random() - 0.5) * 1.2).toFixed(1)}px`;
      frag.appendChild(i);
    }
  }
  el.appendChild(frag);
  el.classList.add('is-stamping');
};

if (!reduce) document.querySelectorAll('[data-print]').forEach(stamp);

// If the field changes size after printing, fall back to the plain static repeat so nothing shows a gap.
if (!reduce && 'ResizeObserver' in window) {
  document.querySelectorAll('[data-print]').forEach((el) => {
    let start = null;
    new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (!start) { start = { width, height }; return; }
      const grew = width - start.width > 8 || height - start.height > 8;
      if (!grew || !el.classList.contains('is-stamping')) return;
      el.replaceChildren();
      el.classList.remove('is-stamping');
    }).observe(el);
  });
}

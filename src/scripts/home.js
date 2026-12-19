/* Homepage: the cloth shelf. Choose a fabric to unroll the pieces made from it; drag the row with a mouse. */
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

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

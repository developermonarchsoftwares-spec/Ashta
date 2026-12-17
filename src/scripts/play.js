/* The list view's extras: card "look closer", chapter discoveries, bag and heart feedback. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const world = document.querySelector('[data-world-page]')?.dataset.worldPage;
const TAU = Math.PI * 2;

/* ---------- product cards: look closer at the cloth ---------- */
const closeLens = (card) => { card.classList.remove('lensed'); card.querySelector('[data-lens]')?.setAttribute('aria-pressed', 'false'); };
const aim = (card, x, y) => { const ph = card.querySelector('.wc-ph'); ph.style.setProperty('--lx', `${Math.max(0, Math.min(100, x))}%`); ph.style.setProperty('--ly', `${Math.max(0, Math.min(100, y))}%`); };
document.querySelectorAll('.wcard').forEach((card) => {
  const ph = card.querySelector('.wc-ph'), btn = card.querySelector('[data-lens]');
  if (!ph || !btn) return;
  const point = (e) => { const r = ph.getBoundingClientRect(); aim(card, ((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); };
  ph.addEventListener('pointermove', point);
  /* while looking closer, a tap on the photo pans instead of leaving the page */
  ph.addEventListener('click', (e) => { if (card.classList.contains('lensed')) { e.preventDefault(); point(e); } });
  btn.addEventListener('click', () => { const on = !card.classList.contains('lensed'); document.querySelectorAll('.wcard.lensed').forEach(closeLens); if (on) { aim(card, 50, 50); card.classList.add('lensed'); btn.setAttribute('aria-pressed', 'true'); } });
  let pos = [50, 50];
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return closeLens(card);
    const d = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[e.key];
    if (!d || !card.classList.contains('lensed')) return;
    e.preventDefault(); pos = pos.map((v, i) => Math.max(0, Math.min(100, v + d[i]))); aim(card, ...pos);
  });
});

/* ---------- discoveries: the chapter marks hold facts from the catalogue ---------- */
const KEY = `ashta-found-${world}`;
const found = new Set(JSON.parse(sessionStorage.getItem(KEY) || '[]'));
const marks = [...document.querySelectorAll('[data-find]')];
const tally = () => {
  const out = document.querySelector('[data-found]');
  if (out) out.textContent = found.size >= marks.length ? `You found all ${marks.length} details.` : `${found.size} of ${marks.length} details found. Tap the small mark above each collection.`;
  marks.forEach((m) => m.classList.toggle('found', found.has(m.dataset.find)));
};
marks.forEach((m) => m.addEventListener('click', () => {
  const box = m.closest('.wchap').querySelector('.wfact');
  box.hidden = !box.hidden; m.setAttribute('aria-expanded', String(!box.hidden));
  found.add(m.dataset.find); sessionStorage.setItem(KEY, JSON.stringify([...found])); tally();
  dispatchEvent(new Event('ashta:relayout'));
}));
tally();

/* ---------- bag and heart feedback ---------- */
const fly = (node, from, to) => {
  node.className += ' fx-fly';
  Object.assign(node.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(node);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
  node.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 90}px) scale(.45) rotate(-8deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) scale(.05) rotate(6deg)`, opacity: 0.2 }], { duration: 800, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => node.remove();
};
document.addEventListener('click', (e) => {
  if (reduce) return;
  const size = e.target.closest('.wcard [data-size]');
  if (size) {
    const card = size.closest('.wcard'), img = card.querySelector('.wc-ph img'), bag = [...document.querySelectorAll('[data-open=cart]')].find((b) => b.offsetParent);
    if (!img || !bag) return;
    const r = card.querySelector('.wc-ph').getBoundingClientRect(), ghost = document.createElement('img');
    ghost.src = img.currentSrc || img.src; ghost.alt = '';
    const top = Math.max(60, Math.min(r.top, innerHeight - 200));
    fly(ghost, { left: r.left + r.width / 2 - 60, top, width: 120, height: 150 }, bag.getBoundingClientRect());
    setTimeout(() => bag.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35) rotate(-7deg)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }), 760);
    return;
  }
  const heart = e.target.closest('.wc-heart');
  /* the shell updates aria-pressed in its own listener, so read it on the next tick */
  if (heart) setTimeout(() => {
    if (heart.getAttribute('aria-pressed') !== 'true') return;
    const r = heart.getBoundingClientRect();
    for (let i = 0; i < 7; i++) {
      const p = document.createElement('i'); p.className = 'fx-burst';
      Object.assign(p.style, { left: `${r.left + r.width / 2 - 16}px`, top: `${r.top + r.height / 2 - 6}px` });
      (heart.closest('.world') || document.body).append(p);
      const a = (i / 7) * TAU;
      p.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 46}px, ${Math.sin(a) * 46 - 14}px) scale(1) rotate(${a}rad)`, opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => p.remove();
    }
  });
});

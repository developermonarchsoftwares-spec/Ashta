/* Shared shell: portal transitions, world memory, world switcher, bag, saved pieces, search.
   State lives in localStorage so it survives every page change between worlds. No framework. */
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const doc = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked: state lasts for this page only */ } };
const cfg = JSON.parse(document.getElementById('shell-config')?.textContent || '{}');
const fmt = (n) => '₹ ' + new Intl.NumberFormat('en-IN').format(n);

/* ---------- world memory ---------- */
const here = doc.dataset.world;
if (here && !doc.hasAttribute('data-inherited')) { try { sessionStorage.setItem('ashta-world', here); } catch {} }

/* ---------- portal transition ---------- */
const portal = $('#portal');
const arrive = () => {
  if (!portal) return;
  let s = null;
  try { s = JSON.parse(sessionStorage.getItem('ashta-portal')); sessionStorage.removeItem('ashta-portal'); } catch {}
  if (!s || Date.now() - s.t > 5000 || reduce) { portal.hidden = true; doc.classList.remove('portal-in'); return; }
  portal.style.background = s.c; portal.hidden = false; if (s.w) portal.dataset.w = s.w;
  const a = portal.animate([{ clipPath: `circle(150% at ${s.x}px ${s.y}px)` }, { clipPath: `circle(0% at ${s.x}px ${s.y}px)` }], { duration: 750, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
  a.onfinish = () => { portal.hidden = true; doc.classList.remove('portal-in'); };
};
arrive();
addEventListener('pageshow', (e) => { if (e.persisted && portal) { portal.hidden = true; doc.classList.remove('portal-in'); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-portal]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  if (reduce || !portal) return;
  e.preventDefault();
  const r = a.getBoundingClientRect();
  const x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
  const c = a.dataset.portalColor || '#11173a';
  const w = a.getAttribute('href').match(/\/worlds\/([a-z]+)/)?.[1] || '';
  if (w) portal.dataset.w = w; else delete portal.dataset.w;
  try { sessionStorage.setItem('ashta-portal', JSON.stringify({ x, y, c, w, t: Date.now() })); } catch {}
  portal.style.background = c; portal.hidden = false;
  const an = portal.animate([{ clipPath: `circle(0% at ${x}px ${y}px)` }, { clipPath: `circle(150% at ${x}px ${y}px)` }], { duration: 620, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
  an.onfinish = () => { location.href = a.href; };
});

/* ---------- overlays: one open at a time, Esc closes, focus returns ---------- */
let openPanel = null, opener = null;
const panels = { cart: $('#cart'), worlds: $('#worlds-panel'), search: $('#search') };
const closePanel = () => { if (!openPanel) return; openPanel.hidden = true; doc.classList.remove('panel-open'); opener?.setAttribute('aria-expanded', 'false'); opener?.focus(); openPanel = null; };
const show = (name, btn) => {
  const p = panels[name]; if (!p) return;
  if (openPanel === p) return closePanel();
  closePanel();
  p.hidden = false; openPanel = p; opener = btn || null; doc.classList.add('panel-open'); btn?.setAttribute('aria-expanded', 'true');
  (p.querySelector('[data-autofocus]') || p.querySelector('button, a, input'))?.focus();
};
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-open]');
  if (t) { e.preventDefault(); show(t.dataset.open, t); return; }
  if (e.target.closest('[data-close]')) closePanel();
  else if (openPanel && e.target.classList.contains('scrim')) closePanel();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePanel();
  if (e.key === 'Tab' && openPanel) {
    const f = $$('button:not([disabled]), a[href], input, select', openPanel).filter((n) => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* ---------- bag ---------- */
const KEY = 'ashta-bag', FAV = 'ashta-saved';
const bag = () => read(KEY, []);
const saved = () => read(FAV, []);
const live = $('#shell-live');
const say = (t) => { if (live) live.textContent = t; };
const cartApi = {
  add(item) {
    const items = bag();
    const id = [item.slug, item.size || '', JSON.stringify(item.opts || {})].join('|');
    const hit = items.find((i) => i.id === id);
    if (hit) hit.qty += 1; else items.push({ ...item, id, qty: 1 });
    write(KEY, items); render(); say(`${item.name} added to your bag`);
    $$('[data-bag-count]').forEach((b) => b.animate?.([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 300 }));
  },
  items: bag,
};
window.AshtaCart = cartApi;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
function render() {
  const items = bag(), sv = saved();
  const n = items.reduce((a, i) => a + i.qty, 0);
  $$('[data-bag-count]').forEach((b) => { b.textContent = n; b.hidden = !n; });
  $$('[data-saved-count]').forEach((b) => { b.textContent = sv.length; b.hidden = !sv.length; });
  $$('[data-fav]').forEach((b) => { const on = sv.some((s) => s.slug === b.dataset.fav); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', (on ? 'Remove from saved: ' : 'Save: ') + (b.dataset.name || '')); });
  const list = $('#bag-list'); if (!list) return;
  list.replaceChildren();
  if (!items.length) list.append(el('p', 'bag-empty', 'Your bag is empty. Pick a size on any piece to add it.'));
  items.forEach((i) => {
    const li = el('li', 'bag-item');
    if (i.img) { const im = el('img'); im.src = i.img; im.alt = ''; im.width = 64; im.height = 96; li.append(im); }
    const body = el('div', 'bag-body');
    const a = el('a', '', i.name); a.href = `/products/${i.slug}/`; body.append(a);
    const det = [i.size ? `Size ${i.size}` : 'Size to confirm', ...Object.values(i.opts || {})].join(' · ');
    body.append(el('small', '', det), el('span', '', fmt(i.price * i.qty)));
    const q = el('div', 'qty');
    const mk = (t, d, label) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = () => { const all = bag(); const x = all.find((y) => y.id === i.id); x.qty += d; write(KEY, all.filter((y) => y.qty > 0)); render(); }; return b; };
    q.append(mk('−', -1, `Fewer ${i.name}`), el('b', '', String(i.qty)), mk('+', 1, `More ${i.name}`));
    body.append(q); li.append(body); list.append(li);
  });
  const total = items.reduce((a, i) => a + i.price * i.qty, 0);
  const t = $('#bag-total'); if (t) t.textContent = items.length ? fmt(total) : '₹ 0';
  const msg = orderText(items, total);
  const wa = $('#bag-wa'), cp = $('#bag-copy'), store = $('#bag-store');
  if (wa) { wa.hidden = !cfg.whatsapp || !items.length; wa.href = cfg.whatsapp ? `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(msg)}` : '#'; }
  if (cp) { cp.hidden = !!cfg.whatsapp || !items.length; cp.onclick = async () => { try { await navigator.clipboard.writeText(msg); cp.textContent = 'Copied. Paste it to Ashta'; } catch { cp.textContent = 'Copy failed. Select the text below'; $('#bag-msg').hidden = false; $('#bag-msg').value = msg; } }; }
  if (store) store.hidden = !items.length;
  const sl = $('#saved-list'); if (sl) { sl.replaceChildren(); if (!sv.length) sl.append(el('li', 'bag-empty', 'Nothing saved yet. Use the heart on any piece.')); sv.forEach((s) => { const li = el('li', 'saved-item'); const a = el('a', '', s.name); a.href = `/products/${s.slug}/`; li.append(a); sl.append(li); }); }
}
function orderText(items, total) {
  return ['Hello Ashta, I would like to order:', ...items.map((i) => `• ${i.name}${i.size ? ` (${i.size})` : ''}${Object.values(i.opts || {}).length ? ' [' + Object.values(i.opts).join(', ') + ']' : ''} × ${i.qty} = ${fmt(i.price * i.qty)}`), `Total before delivery: ${fmt(total)}`, 'Please confirm sizes, delivery and payment.'].join('\n');
}
document.addEventListener('click', (e) => {
  const f = e.target.closest('[data-fav]');
  if (f) { e.preventDefault(); const sv = saved(); const i = sv.findIndex((s) => s.slug === f.dataset.fav); if (i >= 0) sv.splice(i, 1); else sv.push({ slug: f.dataset.fav, name: f.dataset.name }); write(FAV, sv); render(); return; }
  const q = e.target.closest('[data-quick]');
  if (q) { e.preventDefault(); const box = q.closest('[data-card]'); const sz = box.querySelector('.sizes'); const open = sz.hidden; $$('.sizes').forEach((s) => { s.hidden = true; }); sz.hidden = !open; q.setAttribute('aria-expanded', String(open)); return; }
  const s = e.target.closest('[data-size]');
  if (s) { e.preventDefault(); const c = s.closest('[data-card]'); cartApi.add({ slug: c.dataset.slug, name: c.dataset.name, price: Number(c.dataset.price), img: c.dataset.img, size: s.dataset.size === '-' ? '' : s.dataset.size }); s.closest('.sizes').hidden = true; }
});
render();
addEventListener('storage', render);

/* ---------- search ---------- */
const si = $('#search-input');
let index = null;
if (si) {
  const out = $('#search-results');
  const run = async () => {
    if (!index) { try { index = await (await fetch('/search.json')).json(); } catch { out.textContent = 'Search could not load. Try Shop all instead.'; return; } }
    const q = si.value.trim().toLowerCase(); out.replaceChildren();
    if (!q) return;
    const hits = index.filter((p) => [p.name, p.fabric, p.pattern, p.collection].join(' ').toLowerCase().includes(q)).slice(0, 12);
    if (!hits.length) { out.append(el('p', 'bag-empty', `No pieces match “${si.value}”. Try a fabric such as Indigo or Kalamkari.`)); return; }
    hits.forEach((p) => { const li = el('li'); const a = el('a'); a.href = `/products/${p.slug}/`; a.append(el('b', '', p.name), el('span', '', [p.fabric, p.price ? fmt(p.price) : ''].filter(Boolean).join(' · '))); li.append(a); out.append(li); });
  };
  si.addEventListener('input', run);
}

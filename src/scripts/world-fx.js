import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { startAll } from './fx.js';
gsap.registerPlugin(ScrollTrigger);
startAll();

const page = document.querySelector('[data-world-page]');
const layout = page.dataset.layout;
const gallery = page.querySelector('[data-gallery]');
const cards = () => [...gallery.querySelectorAll('.wcard:not([hidden])')];

/* collection filter (works in every layout, then re-measures scroll triggers) */
page.querySelectorAll('.w-chips button').forEach((b) => b.addEventListener('click', () => {
  page.querySelectorAll('.w-chips button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  gallery.querySelectorAll('.wcard').forEach((c) => { c.hidden = b.dataset.filter !== 'all' && c.dataset.col !== b.dataset.filter; });
  gallery.querySelectorAll('.wchap').forEach((h) => { h.hidden = b.dataset.filter !== 'all' && h.dataset.chap !== b.dataset.filter; });
  ScrollTrigger.refresh();
}));

const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  /* each world moves differently */
  if (layout === 'garden') {
    ScrollTrigger.batch('.wcard', { start: 'top 88%', once: true, onEnter: (els) => gsap.fromTo(els, { y: 60, scale: 0.9, rotate: -2, opacity: 0 }, { y: 0, scale: 1, rotate: 0, opacity: 1, duration: 1.3, ease: 'sine.out', stagger: 0.12 }) });
  }
  if (layout === 'cinema') {
    gsap.utils.toArray('.wcard .wc-ph img').forEach((im) => gsap.fromTo(im, { scale: 1.25, yPercent: -8 }, { scale: 1, yPercent: 8, ease: 'none', scrollTrigger: { trigger: im.closest('.wcard'), start: 'top bottom', end: 'bottom top', scrub: true } }));
    gsap.utils.toArray('.wcard .wc-body').forEach((b) => gsap.from(b, { x: 80, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 80%' } }));
  }
  if (layout === 'loom' && matchMedia('(min-width: 900px)').matches) {
    const strip = gallery;
    const dist = () => Math.max(0, strip.scrollWidth - innerWidth + 80);
    strip.style.overflow = 'visible';
    const st = gsap.to(strip, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.w-track', start: 'top 18%', end: () => '+=' + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 } }).scrollTrigger;
    /* keyboard users: focusing a card that is off-strip scrolls the page so the strip brings it into view */
    strip.addEventListener('focusin', (e) => { const c = e.target.closest('.wcard'); if (!c) return; const r = c.getBoundingClientRect(); if (r.left >= 0 && r.right <= innerWidth) return; const p = Math.min(1, Math.max(0, (c.offsetLeft - 40) / dist())); scrollTo({ top: st.start + p * (st.end - st.start), behavior: 'auto' }); });
  }
  if (layout === 'gallery') {
    ScrollTrigger.batch('.wcard', { start: 'top 90%', once: true, onEnter: (els) => gsap.fromTo(els, { clipPath: 'inset(0 0 100% 0)', opacity: 0 }, { clipPath: 'inset(0 0 0% 0)', opacity: 1, duration: 1.1, ease: 'power3.inOut', stagger: 0.1 }) });
    const sec = page.querySelector('.w-pieces');
    sec.addEventListener('pointermove', (e) => { const r = sec.getBoundingClientRect(); sec.style.setProperty('--mx', `${e.clientX - r.left}px`); sec.style.setProperty('--my', `${e.clientY - r.top}px`); });
  }
  if (layout === 'courtyard') {
    ScrollTrigger.batch('.wcard', { start: 'top 90%', once: true, onEnter: (els) => gsap.fromTo(els, { y: 120, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'back.out(1.2)', stagger: 0.1 }) });
  }
  if (layout === 'rhythm') {
    gsap.to('.wcard .wc-ph', { scale: 1.035, duration: 0.8, ease: 'power1.inOut', yoyo: true, repeat: -1, stagger: { each: 0.15, repeat: -1, yoyo: true } });
    gsap.to('.scene-music .bar', { scaleY: 0.45, transformOrigin: '50% 100%', duration: 0.55, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: 0.04, from: 'center' } });
  }
  if (layout === 'islands') {
    ScrollTrigger.batch('.wcard', { start: 'top 92%', once: true, onEnter: (els) => gsap.fromTo(els, { y: 140, opacity: 0, scale: 0.8 }, { y: 0, opacity: 1, scale: 1, duration: 1.6, ease: 'power4.out', stagger: 0.14 }) });
    if (matchMedia('(pointer: fine)').matches) {
      const cs = cards().map((c, i) => ({ el: c.querySelector('.wc-ph'), f: 8 + (i % 4) * 5 }));
      addEventListener('pointermove', (e) => { const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5; cs.forEach((c) => gsap.to(c.el, { x: nx * c.f, y: ny * c.f, duration: 1.2, ease: 'power3', overwrite: 'auto' })); });
    }
  }
});

/* ensure everything measures correctly after images and fonts settle */
addEventListener('load', () => ScrollTrigger.refresh());
addEventListener('ashta:relayout', () => ScrollTrigger.refresh());
if (document.fonts?.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());

if (layout === 'rhythm') import('./sound.js');

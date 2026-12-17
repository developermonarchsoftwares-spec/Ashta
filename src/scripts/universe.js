import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
import { startAll } from './fx.js';
startAll();
const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  gsap.from('[data-open]', { y: 34, opacity: 0, duration: 1.2, ease: 'power3.out', stagger: 0.18, delay: 0.2 });
  const ph = document.querySelector('.open-photo');
  if (ph) gsap.to(ph, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.open', start: 'top top', end: 'bottom top', scrub: true } });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.uni', start: 'top 62%', once: true } });
  tl.from('[data-intro]', { y: 38, opacity: 0, duration: 1.0, ease: 'power3.out', stagger: 0.14 })
    .from('[data-intro-p]', { y: 90, opacity: 0, duration: 1.0, ease: 'power3.out', stagger: 0.09 }, 0.35)
    .from('.uni-moon', { scale: 0.7, opacity: 0, duration: 1.8, ease: 'power2.out' }, 0);
  gsap.set('[data-rv]', { opacity: 0, y: 28 });
  ScrollTrigger.batch('[data-rv]', { start: 'top 88%', once: true, onEnter: (els) => gsap.fromTo(els, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.12, overwrite: true }) });
  if (matchMedia('(pointer: fine)').matches) {
    const layers = [...document.querySelectorAll('[data-px]')].map((el) => ({ f: parseFloat(el.dataset.px), x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3' }) }));
    const move = (e) => { const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5; layers.forEach((l) => { l.x(-nx * 40 * l.f); l.y(-ny * 24 * l.f); }); };
    addEventListener('pointermove', move);
    return () => removeEventListener('pointermove', move);
  }
});

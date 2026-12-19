// Hero clips: load only when motion is welcome, play only while on screen, and always offer a pause.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const saveData = navigator.connection && navigator.connection.saveData;

function setup(video) {
  if (video.dataset.ready) return;
  video.dataset.ready = '1';
  const box = video.parentElement;
  const btn = box.querySelector('[data-hero-toggle]');
  const label = btn && btn.querySelector('[data-label]');
  let userPaused = false;

  const show = () => box.classList.add('hv-on');
  video.addEventListener('playing', show);

  const play = () => {
    if (userPaused) return;
    if (!video.src) video.src = video.dataset.src;
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
  };

  if (btn) {
    btn.hidden = false;
    btn.addEventListener('click', () => {
      userPaused = !userPaused;
      btn.setAttribute('aria-pressed', String(userPaused));
      if (label) label.textContent = userPaused ? 'Play the moving photo' : 'Pause the moving photo';
      if (userPaused) video.pause(); else play();
    });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? play() : video.pause();
    }, { threshold: 0.15 }).observe(box);
  } else play();
}

function init() {
  if (reduce.matches || saveData) return;
  document.querySelectorAll('video[data-hero-video]').forEach(setup);
}
init();
reduce.addEventListener?.('change', () => {
  if (reduce.matches) document.querySelectorAll('video[data-hero-video]').forEach((v) => v.pause());
  else init();
});

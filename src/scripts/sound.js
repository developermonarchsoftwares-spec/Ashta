/* Optional, user-started ambient sound for the Music realm. Synthesised in the browser (no audio files, nothing autoplays).
   Mood 1: slow drone. Mood 2: sparse plucked strings on a pentatonic scale. Visuals keep working with sound off. */
const btn = document.getElementById('snd-toggle'), mood = document.getElementById('snd-mood'), vol = document.getElementById('snd-vol');
if (btn) {
  let ctx, master, timer, nodes = [], analyser, raf;
  const SCALE = [0, 2, 4, 7, 9];
  const hz = (semi) => 146.83 * 2 ** (semi / 12);
  const stopVoices = () => { clearInterval(timer); nodes.forEach((n) => { try { n.stop?.(); } catch {} }); nodes = []; };
  const drone = () => {
    [1, 1.5, 2].forEach((m, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = i === 2 ? 'triangle' : 'sine'; o.frequency.value = 73.42 * m * (1 + i * 0.002); g.gain.value = 0.16 / (i + 1); l.frequency.value = 0.07 + i * 0.03; lg.gain.value = 0.06; l.connect(lg).connect(g.gain); o.connect(g).connect(master); o.start(); l.start(); nodes.push(o, l); });
  };
  const pluck = () => {
    const play = () => { const o = ctx.createOscillator(), g = ctx.createGain(); const f = hz(SCALE[(Math.random() * 5) | 0] + (Math.random() < 0.3 ? 12 : 0)); o.type = 'triangle'; o.frequency.value = f; const t = ctx.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.28, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 2.4); o.connect(g).connect(master); o.start(t); o.stop(t + 2.5); };
    play(); timer = setInterval(() => { if (Math.random() < 0.8) play(); }, 1300);
  };
  const start = () => { stopVoices(); mood.value === 'pluck' ? pluck() : drone(); };
  const meter = () => { const d = new Uint8Array(analyser.frequencyBinCount); const tick = () => { analyser.getByteFrequencyData(d); const lvl = d.reduce((a, b) => a + b, 0) / d.length / 255; document.documentElement.style.setProperty('--lvl', lvl.toFixed(3)); document.querySelectorAll('.scene-music .ly[data-d="0.1"] circle').forEach((c, i) => { if (i) c.style.transform = `scale(${1 + lvl * 0.35 * i})`; }); raf = requestAnimationFrame(tick); }; tick(); };
  btn.addEventListener('click', async () => {
    const on = btn.getAttribute('aria-pressed') === 'true';
    if (on) { stopVoices(); cancelAnimationFrame(raf); btn.setAttribute('aria-pressed', 'false'); btn.textContent = 'Sound off'; return; }
    if (!ctx) { ctx = new (window.AudioContext || /** @type {any} */ (window).webkitAudioContext)(); master = ctx.createGain(); analyser = ctx.createAnalyser(); analyser.fftSize = 64; master.connect(analyser); analyser.connect(ctx.destination); }
    await ctx.resume(); master.gain.value = vol.value / 100; start(); meter();
    btn.setAttribute('aria-pressed', 'true'); btn.textContent = 'Sound on';
  });
  vol.addEventListener('input', () => { if (master) master.gain.value = vol.value / 100; });
  mood.addEventListener('change', () => { if (btn.getAttribute('aria-pressed') === 'true') start(); });
}

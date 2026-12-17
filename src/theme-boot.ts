import type { ThemeConfig } from './theme-config';

/**
 * Runs inline in <head>, before first paint (Base.astro serialises this function with
 * toString()). It must stay self-contained: no imports, no helpers from outside.
 * Sets <html data-theme="day|night" data-theme-mode="auto|manual"> and <meta name="theme-color">,
 * keeps them current, and exposes window.ashtaTheme for the toggle buttons.
 */
export function themeBoot(cfg: ThemeConfig): void {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let formatter: Intl.DateTimeFormat | null = null;
  try {
    formatter = new Intl.DateTimeFormat('en-GB', { timeZone: cfg.timeZone, hour: 'numeric', hour12: false });
  } catch (e) { /* very old engines: fall back to a fixed +05:30 offset below */ }

  const readStored = (): 'day' | 'night' | null => {
    try {
      const v = window.localStorage.getItem(cfg.storageKey);
      return v === 'day' || v === 'night' ? v : null;
    } catch (e) { return null; }
  };
  const writeStored = (v: 'day' | 'night' | null): void => {
    try {
      if (v) window.localStorage.setItem(cfg.storageKey, v);
      else window.localStorage.removeItem(cfg.storageKey);
    } catch (e) { /* storage blocked: the choice just won't persist */ }
  };

  const indiaHour = (): number => {
    if (formatter) {
      const h = parseInt(formatter.format(new Date()), 10) % 24; // some engines print 24 at midnight
      if (!isNaN(h)) return h;
    }
    return new Date(Date.now() + 19800000).getUTCHours();
  };
  const autoTheme = (): 'day' | 'night' => {
    const h = indiaHour();
    return h >= cfg.dayStartHour && h < cfg.nightStartHour ? 'day' : 'night';
  };

  let override = readStored();
  let current: string | null = null;
  let fadeTimer = 0;

  const syncButtons = (): void => {
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(current === 'night')));
    document.querySelectorAll('[data-theme-auto]').forEach((b) => b.setAttribute('aria-pressed', String(!override)));
  };

  const apply = (theme: 'day' | 'night', animate: boolean): void => {
    const changed = theme !== current;
    if (changed && animate && !reduced.matches) {
      root.classList.add('theme-anim');
      window.clearTimeout(fadeTimer);
      fadeTimer = window.setTimeout(() => root.classList.remove('theme-anim'), cfg.fadeMs + 80);
    }
    current = theme;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-theme-mode', override ? 'manual' : 'auto');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', cfg.metaColor[theme]);
    syncButtons();
  };

  const resolve = (): 'day' | 'night' => override || autoTheme();
  const tick = (): void => { if (!override) apply(autoTheme(), true); };

  apply(resolve(), false);

  window.setInterval(tick, cfg.refreshMs);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  window.addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted) { override = readStored(); apply(resolve(), false); } });
  window.addEventListener('storage', (e) => { if (e.key === cfg.storageKey) { override = readStored(); apply(resolve(), true); } });
  document.addEventListener('DOMContentLoaded', syncButtons);

  document.addEventListener('click', (e) => {
    const target = e.target as Element | null;
    if (!target || !target.closest) return;
    if (target.closest('[data-theme-toggle]')) {
      override = current === 'night' ? 'day' : 'night';
      writeStored(override);
      apply(override, true);
    } else if (target.closest('[data-theme-auto]')) {
      override = null;
      writeStored(null);
      apply(autoTheme(), true);
    }
  });
}

/**
 * Day / Night theme settings. The site decides its theme from the current time in India,
 * whatever timezone the visitor's device is set to. These two hours are the only place the
 * boundaries are defined.
 */
export const DAY_START_HOUR = 6; // 06:00 IST, first hour of Day
export const NIGHT_START_HOUR = 18; // 18:00 IST, first hour of Night (Day ends at 17:59)

export const THEME = {
  timeZone: 'Asia/Kolkata',
  dayStartHour: DAY_START_HOUR,
  nightStartHour: NIGHT_START_HOUR,
  storageKey: 'ashta-theme',
  refreshMs: 60_000,
  fadeMs: 600,
  /** Browser UI colour (meta theme-color) per theme. */
  metaColor: { day: '#e3dccb', night: '#17224a' },
} as const;

export type ThemeConfig = typeof THEME;

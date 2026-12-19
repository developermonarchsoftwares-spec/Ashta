/** Looping hero clips made from the site's own photographs (public/media/video).
 *  Keyed by the photograph's media key, so a page only gets a clip for the photo it already shows. */
const clips: Record<string, string> = {
  '2025_11_andini': 'andini',
  '2025_11_yukta': 'yukta',
  '2025_11_premi': 'premi',
  '2025_11_dev-shirts': 'dev-shirts',
  '2025_11_dev-kurtas': 'dev-kurtas',
  '2025_12_valli': 'valli',
  '_uploads_2026_03_mwp04634': 'mwp04634',
  '2025_11_pxl20240524023402997': 'thingal',
  '2025_11_pxl20230623095847001-1': 'moon-shirt',
  '2026_02_pxl20240530115944853-1': 'indigo-wave',
};
export const heroClip = (key: string | null | undefined) => (key && clips[key] ? `/media/video/${clips[key]}.mp4` : undefined);

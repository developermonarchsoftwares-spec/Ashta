/**
 * The seven worlds are a presentation layer. The catalogue (src/data/products.json) is shared by all of them;
 * a product is never duplicated. Curation rules below only use facts already in the catalogue
 * (fabric, collection, group) plus an optional owner-managed `worlds` list on each product.
 */
import fs from 'node:fs';
import path from 'node:path';
import { allProducts, type Product } from './lib';

export type WorldSlug = 'nature' | 'sunset' | 'textile' | 'art' | 'heritage' | 'music' | 'dreamscape';

export type World = {
  slug: WorldSlug;
  no: number;
  name: string;
  concept: string;
  blurb: string;
  /** SVG scene id used by WorldScene.astro */
  scene: WorldSlug;
  /** gallery layout id used by world pages */
  layout: 'garden' | 'cinema' | 'loom' | 'gallery' | 'courtyard' | 'rhythm' | 'islands';
  particles: 'leaves' | 'dust' | 'threads' | 'motes' | 'kolam' | 'notes' | 'orbs';
  dark: boolean;
  /** primary colour used by the portal transition */
  color: string;
  /** sentence shown when no pieces have been curated for the world yet */
  rule?: string;
};

export const worlds: World[] = [
  { slug: 'nature', no: 1, name: 'The Nature Realm', concept: 'Where nature becomes art.', blurb: 'A secret garden of leaves, light and slow growth.', scene: 'nature', layout: 'garden', particles: 'leaves', dark: false, color: '#4a5d2e' },
  { slug: 'sunset', no: 2, name: 'The Sunset Realm', concept: 'Where every moment feels timeless.', blurb: 'Terracotta mountains under an endless golden hour.', scene: 'sunset', layout: 'cinema', particles: 'dust', dark: false, color: '#b0472a' },
  { slug: 'textile', no: 3, name: 'The Textile Realm', concept: 'Where every thread tells a story.', blurb: 'Giant looms, drifting threads and the cloth itself.', scene: 'textile', layout: 'loom', particles: 'threads', dark: false, color: '#27408b', rule: 'Every piece with a named fabric, and the pieces made with makers.' },
  { slug: 'art', no: 4, name: 'The Art Realm', concept: 'Where imagination has no boundaries.', blurb: 'A gallery of floating forms. Each garment hangs like a work.', scene: 'art', layout: 'gallery', particles: 'motes', dark: false, color: '#232323' },
  { slug: 'heritage', no: 5, name: 'The Indian Heritage Realm', concept: 'Where tradition meets imagination.', blurb: 'Courtyards, arches and kolam geometry in warm light.', scene: 'heritage', layout: 'courtyard', particles: 'kolam', dark: true, color: '#5a1622', rule: 'Pieces in Kalamkari, Ajrakh, Ikat and handloom khaddar, and the pieces made with makers.' },
  { slug: 'music', no: 6, name: 'The Music Realm', concept: 'Where every creation has a rhythm.', blurb: 'Strings, waves and light that move to their own beat.', scene: 'music', layout: 'rhythm', particles: 'notes', dark: true, color: '#0e1330' },
  { slug: 'dreamscape', no: 7, name: 'The Dreamscape Realm', concept: 'Where reality meets imagination.', blurb: 'Floating gardens, islands and doors to somewhere else.', scene: 'dreamscape', layout: 'islands', particles: 'orbs', dark: false, color: '#9d86c9' },
];

export const worldBySlug = (s: string) => worlds.find((w) => w.slug === s);

const heritageFabrics = new Set(['Kalamkari', 'Ajrakh', 'Ikat', 'Handloom Khaddar']);

/** Is this product curated into the world? Facts from the catalogue, or the owner's `worlds` list. */
export const curatedFor = (p: Product, w: World): boolean => {
  const owner = ((p as { worlds?: string[] }).worlds ?? []) as string[];
  if (owner.includes(w.slug)) return true;
  if (w.slug === 'textile') return Boolean(p.fabric) || p.group === 'makers';
  if (w.slug === 'heritage') return (p.fabric ? heritageFabrics.has(p.fabric) : false) || p.group === 'makers';
  return false;
};

/** Curated pieces first (in catalogue order), then everything else. Same products, never copied. */
export const piecesFor = (w: World) => {
  const withImg = allProducts.filter((p) => p.images.length);
  const curated = withImg.filter((p) => curatedFor(p, w));
  const rest = withImg.filter((p) => !curatedFor(p, w));
  return { curated, rest, all: [...curated, ...rest] };
};

/**
 * Optional photographic backdrop for a world. Drop a 16:9 image named after the world into public/worlds/
 * (nature.webp, sunset.jpg, ...). When present it replaces the drawn scene; the drawn scene stays as the fallback.
 */
export const worldPhoto = (slug: string): string | null => {
  for (const ext of ['webp', 'jpg', 'jpeg', 'png', 'avif']) {
    if (fs.existsSync(path.join(process.cwd(), 'public', 'worlds', `${slug}.${ext}`))) return `/worlds/${slug}.${ext}`;
  }
  return null;
};

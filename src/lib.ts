import productsFile from './data/products.json';
const products = productsFile.products;
import collectionsData from './data/collections.json';

export type Product = (typeof products)[number];
export type Collection = { slug: string; name: string; group: string; tagline: string; hero: string | null };

const bestSellers: Collection = {
  slug: 'best-sellers',
  name: 'Best Sellers',
  group: 'bestsellers',
  tagline: 'Wearable art',
  hero: products.find((p) => p.slug === 'thingal')?.images[0] ?? null,
};

export const collections: Collection[] = [bestSellers, ...(collectionsData as Collection[])];
export const allProducts: Product[] = products;

export const groupLabel: Record<string, string> = {
  bestsellers: 'Best sellers',
  women: 'Women',
  men: 'Men',
  makers: 'Ashta × Makers',
};

export const inCollection = (c: Collection) =>
  allProducts.filter((p) => (c.slug === 'best-sellers' ? p.group === 'bestsellers' : p.collection === c.slug));

export const collectionOf = (p: Product) =>
  collections.find((c) => (p.group === 'bestsellers' ? c.slug === 'best-sellers' : c.slug === p.collection));

export const inr = (n: number | null) =>
  n ? '₹ ' + new Intl.NumberFormat('en-IN').format(n) : null;

export const img = (key: string | null | undefined, size: 'sm' | 'lg' = 'sm') =>
  key ? `/media/${key}-${size}.webp` : '';

export const paragraphs = (t: string) => t.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);

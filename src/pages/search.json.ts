import { allProducts, collectionOf } from '../lib';
export const GET = () =>
  new Response(JSON.stringify(allProducts.map((p) => ({ slug: p.slug, name: p.name, fabric: p.fabric, pattern: p.pattern, price: p.price, collection: collectionOf(p)?.name ?? '' }))), {
    headers: { 'Content-Type': 'application/json' },
  });

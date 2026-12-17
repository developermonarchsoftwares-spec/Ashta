# Ashta website

Editorial, temple-and-dusk themed site for **Ashta** (Coimbatore). Astro static site: fast, SEO-friendly, no runtime server.

```
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
```

## What is where
| Path | Purpose |
|---|---|
| `src/config.ts` | Contact details, WhatsApp, analytics ID, store link. **Fill the PENDING fields.** |
| `src/data/products.json`, `collections.json` | Catalogue, imported from the current thisisashta.in public catalogue (78 products). |
| `src/data/journal.json` | Journal entries. |
| `src/pages/*` | Home, Story, Sustainability, Process, Customise, Collections, Product, Journal, Contact, 404. |
| `src/components/Skyline.astro`, `Motifs.astro` | Original SVG temple motifs (gopuram skyline, kolam, lotus, lamp, moon). |
| `src/scripts/world.js` | All interactions (lamps, lantern, doors, filters, forms). Respects `prefers-reduced-motion`. |
| `public/media/` | **Placeholder photography** copied from the current site (see below). |
| `public/admin/` | Decap CMS (Git-based admin). |
| `_src/` | Import scripts (`build_data.py`) used to build the data and optimised images. |

## Before launch (not done, needs ASHTA)
1. **Photography**: everything in `public/media` is placeholder, taken from the current website and Instagram-era assets. Replace with approved, high-quality assets, or confirm reuse. Behind-the-scenes, founder, workshop and fabric close-ups are missing.
2. **Contact details** in `src/config.ts`: WhatsApp number (digits with country code), email, phone, maps link (studio is by appointment only, confirm what to show).
3. **Enquiry delivery**: with no WhatsApp number the form copies the text; set `whatsapp` and/or `formEndpoint` (e.g. Formspree) to receive enquiries.
4. **Policies**: care instructions, delivery, exchange and returns copy (shown as "pending" on product and contact pages).
5. **Claims to validate**: "300+ customers", "September 2019", and the 2021/2022 sustainability milestones (taken from the current site and Instagram). No certifications or impact numbers are claimed.
6. **Buying**: "Order on our store" links to `thisisashta.in/product/<slug>` on the current store. Confirm those URLs, or decide on a native cart/checkout (payment gateway, shipping, returns, inventory).
7. **Domain/hosting**, analytics (`analyticsId`), and `site` in `astro.config.mjs`.
8. **Admin**: set `backend.repo` in `public/admin/config.yml` and configure a GitHub OAuth proxy (or use Netlify/Cloudflare Git Gateway). Untested here.
9. Fabric swatch photos for made-to-order items (e.g. Andini) come from the current catalogue; confirm the "made to order" reading of `is_finished = 0`.
10. Tamil titles are used only where seen on Ashta's own Instagram/store (Aazhi, Thingal, Valli, Rasathi, Kannamma). Have the client approve spellings.

## Added in the latest pass
- Policy shells at `/care-delivery-returns/`, `/privacy/`, `/terms/`: labelled pending, `noindex`, excluded from the sitemap. Remove `noindex` and the sitemap filter in `astro.config.mjs` once ASHTA supplies text.
- Enquiry forms: honeypot field; the endpoint response is now checked, so "we have your enquiry" shows only when it was actually accepted.
- `public/_redirects` (Netlify / Cloudflare Pages format): `/product/*` to `/products/*`. The old URL shape is unverified. Other hosts ignore this file.
- Kicker and `.pending` text darkened for WCAG AA contrast.

## Day / Night theme
- The theme follows the current time in India (Asia/Kolkata), whatever the visitor's device timezone: Day 06:00-17:59 IST, Night 18:00-05:59 IST. The two boundary hours live in `src/theme-config.ts`.
- `src/theme-boot.ts` is serialised inline into `<head>` by `Base.astro`, so `data-theme` is set before first paint. It re-checks every 60 s and on tab focus.
- Manual override: the sun/moon button in the nav, with an "Auto" button to return to IST. Stored in `localStorage` key `ashta-theme`.
- Day = "early sunrise" (`DayLayers.astro`: sky gradient, low sun, clouds). Theme tokens are in `global.css` (`--night`, `--on-night`, `--accent`, ...).
- Type check: `npm run check` (needs `@astrojs/check`, now a devDependency). There is no linter configured.

## Plaster-wall WebGL backdrop (preview)
- `src/components/plaster/`: a React + Three.js (react-three-fiber) backdrop, shown at `/lab/plaster/` (noindex, not in the sitemap, not linked from Home). **This is the only WebGL on the site**; the original brief said SVG and CSS only, so adopting it on Home is a decision for the client.
- Textures are generated in the browser (no image files). The key light follows the pointer with a 0.05 lerp plus a slow drift; reduced motion renders one static frame; DPR is capped at 2; the page paints a CSS gradient until WebGL is ready, and keeps it if WebGL is missing.
- To use it elsewhere: put `<PlasterBackdrop client:only="react" />` first inside a positioned container that has the gradient background (see `src/pages/lab/plaster.astro`).

## Design notes
- Palette from Ashta's grid: logo yellow `#ffd60a`, natural-indigo night `#11173a`, terracotta brick `#b0472a`, aged cotton `#f3e9d1`, lamp gold `#d6a23c`.
- "Dream" treatment (hero dusk, chambers, lamps, lantern) lives on Home; inner pages use a lighter version, and product / customise / contact stay calm.
- Motifs are decorative architecture and textile-border patterns only; no deities or ritual imagery.

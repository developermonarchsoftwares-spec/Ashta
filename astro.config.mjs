import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';

// SITE: replace with the final production domain before launch.
export default defineConfig({
  site: 'https://www.thisisashta.in',
  // Policy pages stay out of the sitemap (and are noindex) until Ashta supplies the text.
  integrations: [react(), sitemap({ filter: (page) => !/\/(privacy|terms|care-delivery-returns|lab)\//.test(page) })],
  build: { inlineStylesheets: 'auto' },
});

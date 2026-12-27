import { defineConfig } from 'astro/config';

// SITE_URL dan BASE_PATH diisi otomatis saat terbit lewat GitHub Pages.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
});

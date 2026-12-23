import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://blisnetwork.com',
  output: 'static',
  build: { format: 'file' },
  vite: { plugins: [tailwindcss()] },
});
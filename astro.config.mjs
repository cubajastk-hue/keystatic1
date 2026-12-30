import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import vercel from '@astrojs/vercel';
import { czechEditor } from './src/editor/czech.mjs';

export default defineConfig({
  integrations: [react(), markdoc(), keystatic()],
  output: 'server',
  adapter: vercel(),
  vite: { plugins: [czechEditor()] },
  security: {
    allowedDomains: [
      { hostname: 'keystatic1.vercel.app', protocol: 'https' },
    ],
  },
});
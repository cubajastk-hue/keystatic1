import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import vercel from '@astrojs/vercel';

export default defineConfig({
  integrations: [react(), markdoc(), keystatic()],
  output: 'server',
  adapter: vercel(),
  security: {
    allowedDomains: [
      { hostname: 'keystatic1.vercel.app', protocol: 'https' },
    ],
  },
});
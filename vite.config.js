import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Publishes the scraped daily list as a standalone /nyt-daily.json (build and dev server), which the
// app fetches at runtime to pick up new puzzles without waiting for a service-worker update.
// See src/lib/nytsync.js. The service worker only precaches js/css/html, so this is never stale-cached.
const DAILY = new URL('./src/data/nyt-daily.json', import.meta.url);
const publishDaily = {
  name: 'publish-nyt-daily',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'nyt-daily.json', source: readFileSync(DAILY) });
  },
  configureServer(server) {
    server.middlewares.use('/nyt-daily.json', (_req, res) => {
      res.setHeader('content-type', 'application/json');
      res.end(readFileSync(DAILY));
    });
  },
};

export default defineConfig({
  plugins: [
    react(),
    publishDaily,
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Sidekus',
        short_name: 'Sidekus',
        description: 'Offline sudoku with proper pencil-marking.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});

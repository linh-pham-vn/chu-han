import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Relative paths so the app works under any folder, e.g. user.github.io/repo-name/.
  base: './',
  // The bundle carries the stroke data for every lesson (~500 kB) so the app works offline.
  build: { chunkSizeWarningLimit: 1200 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Chữ Hán mỗi ngày',
        short_name: 'Chữ Hán',
        description: 'Mỗi ngày một bộ thủ và vài từ mới',
        lang: 'vi',
        start_url: '.',
        display: 'standalone',
        background_color: '#faf8f4',
        theme_color: '#faf8f4',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App shell + lesson data + stroke data are precached; font chunks are
        // cached the first time each one is used.
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('.woff2'),
            handler: 'CacheFirst',
            options: { cacheName: 'phong-chu', expiration: { maxEntries: 400 } },
          },
        ],
      },
    }),
  ],
});

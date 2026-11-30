import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const BASE_PATH = (globalThis as any).process?.env?.VITE_BASE_PATH || '/tichi/';

export default defineConfig({
  base: BASE_PATH,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: 'تیچی',
        short_name: 'تیچی',
        description: 'یادگیری شاد الفبای فارسی برای دانش‌آموزان پایه اول',
        theme_color: '#7C3AED',
        background_color: '#FFF8F0',
        display: 'standalone',
        start_url: BASE_PATH,
        lang: 'fa',
        dir: 'rtl',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,mp3,jpg}'],
        disableDevLogs: true,
        skipWaiting: true,
        clientsClaim: true,
      },
      // Use generateSW strategy which avoids rollup/terser for the service worker
      strategies: 'generateSW',
    }),
  ],
});

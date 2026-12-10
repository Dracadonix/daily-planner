import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base so the same build works at any URL, including
// https://<user>.github.io/daily-planner/
export default defineConfig({
  base: './',
  // Older phones (for example iPhones on iOS 14 or 15, older Android browsers) can't read the
  // newest JavaScript, which shows up as a blank white page. Build for them too.
  build: { target: ['es2020', 'safari14', 'chrome87', 'firefox78', 'edge88'] },
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Daily Planner',
        short_name: 'Daily Planner',
        description: 'A calm daily companion. Your data stays on this device.',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f6f1e9',
        theme_color: '#f6f1e9',
        // Long-press the home-screen icon (Android, desktop) for these.
        shortcuts: [
          { name: 'Quick capture', short_name: 'Capture', url: './#/capture', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Tasks', url: './#/tasks', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Calendar', url: './#/calendar', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Care', url: './#/care', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
        ],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.js'],
    setupFiles: ['tests/unit/setup.js'],
  },
});

import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// URL path the site is served under. GitHub Pages uses /pss_cambodia_website/ (the default);
// the Docker build sets BASE_PATH=/ so the site runs at the root of its own domain.
const BASE = `/${(process.env.BASE_PATH || '/pss_cambodia_website/').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/')
const DAY = 24 * 60 * 60


// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    tailwindcss(),
    // Progressive web app: installable, works offline after the first visit.
    VitePWA({
      registerType: 'prompt', // ask before reloading, so nobody loses unsaved admin edits
      includeAssets: ['pss_logo.png', 'icons/apple-touch-icon.png'],
      manifest: {
        id: BASE,
        name: 'Promoting Skills for Success (PSS Cambodia)',
        short_name: 'PSS Cambodia',
        description: 'Promoting Skills for Success: empowering Cambodian youth through skills and digital education.',
        lang: 'en',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'any',
        theme_color: '#22bbea',
        background_color: '#ffffff',
        categories: ['education'],
        icons: [
          { src: 'icons/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Programs', url: `${BASE}programs`, icons: [{ src: 'icons/pwa-192.png', sizes: '192x192' }] },
          { name: 'Careers', url: `${BASE}careers`, icons: [{ src: 'icons/pwa-192.png', sizes: '192x192' }] },
          { name: 'Contact', url: `${BASE}contact`, icons: [{ src: 'icons/pwa-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        // Precache the app itself (code, styles, icons). Photos and PDFs (~40 MB) are cached when first viewed.
        globPatterns: ['**/*.{js,css,html,ico,svg,woff2}', 'icons/*.png', 'pss_logo.png'],
        navigateFallback: `${BASE}index.html`,
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          // Admin API: never cached.
          { urlPattern: ({ url }) => url.pathname.startsWith('/api/admin'), handler: 'NetworkOnly' },
          // Uploaded images/PDFs have unique names, so they never change.
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/media/'),
            handler: 'CacheFirst',
            options: { cacheName: 'pss-media', expiration: { maxEntries: 150, maxAgeSeconds: 60 * DAY }, cacheableResponse: { statuses: [0, 200] } },
          },
          // Edited text/lists and open jobs: always fresh when online, last copy when offline.
          {
            urlPattern: ({ url }) => url.pathname === '/api/content' || url.pathname.startsWith('/api/jobs') || url.pathname === '/api/blog' || url.pathname.startsWith('/api/blog/posts/') || url.pathname === '/api/events' || /^\/api\/events\/[^/]+$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'pss-api', networkTimeoutSeconds: 5, expiration: { maxEntries: 50, maxAgeSeconds: 30 * DAY }, cacheableResponse: { statuses: [0, 200] } },
          },
          // Built-in photos and documents (file names change when the file changes).
          {
            urlPattern: ({ request, url }) => request.destination === 'image' || url.pathname.endsWith('.pdf'),
            handler: 'CacheFirst',
            options: { cacheName: 'pss-assets', expiration: { maxEntries: 200, maxAgeSeconds: 60 * DAY }, cacheableResponse: { statuses: [0, 200] } },
          },
          // Google Fonts.
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 30, maxAgeSeconds: 365 * DAY }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
  base: BASE,
  server: {
    // Forward API calls to the backend in server/ during development.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})

import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import VueRouter from 'vue-router/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    // File-based routes from src/pages/; must come before vue().
    VueRouter({ dts: './typed-router.d.ts' }),
    vue(),
    tailwindcss(),
    VitePWA({
      // The update prompt is the next ticket; until then a new version waits for the next launch.
      registerType: 'prompt',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Factures Locataire Simplifiées',
        short_name: 'FLS App',
        description:
          "Entre bailleur et locataire partageant les consommations d'une même propriété, calculez facilement les parts de chacun.",
        lang: 'fr',
        theme_color: '#0F766E',
        background_color: '#0F766E',
        display: 'standalone',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // App shell only, no runtime caching: offline data comes from IndexedDB, not the worker.
        // The functions (sign-in, data proxy) must reach the server, so they skip the navigation fallback.
        navigateFallbackDenylist: [/^\/\.netlify\//],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@tests': fileURLToPath(new URL('./tests', import.meta.url)),
    },
  },
})

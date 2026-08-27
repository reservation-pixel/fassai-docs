import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { documentsFolder } from './tools/documents-folder-plugin.ts'

export default defineConfig({
  server: {
    port: 3008,
    strictPort: true,
  },
  preview: {
    port: 3008,
    strictPort: true,
  },
  plugins: [
    react(),
    tailwindcss(),
    documentsFolder(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['brand/logo.jpg', 'brand/apple-touch-icon.png'],
      manifest: {
        name: 'Bookends Hospitality — Documents',
        short_name: 'Bookends Docs',
        description: 'Outlet-wise licences, certificates and compliance records.',
        theme_color: '#00249C',
        background_color: '#FAF8F5',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'brand/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'brand/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,svg,woff2}'],
        navigateFallback: 'index.html',
        // The Documents folder is read live; caching it would hide new files.
        navigateFallbackDenylist: [/^\/documents-files\//, /^\/documents-manifest\.json$/],
      },
    }),
  ],
})

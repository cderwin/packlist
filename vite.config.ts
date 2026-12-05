import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { minimal2023Preset } from '@vite-pwa/assets-generator/config'
import { VitePWA } from 'vite-plugin-pwa'

// The manifest can't read CSS variables, so these mirror the dark theme's --pl-bg and the favicon's tile.
const BACKGROUND = '#0f1a15'
const THEME = '#10241b'

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    // Installable and offline: packing happens where there's no signal. All data is already local, so caching the
    // app's files is enough; a new version takes over on the next load (saves are immediate, so nothing is lost).
    VitePWA({
      registerType: 'autoUpdate',
      // PNG icons (and the apple-touch-icon) are rendered from the favicon at build time.
      // Icons that get padded (maskable, Apple's) are padded in the tile's color, not the preset's white.
      pwaAssets: {
        image: 'public/favicon.svg',
        overrideManifestIcons: true,
        preset: {
          ...minimal2023Preset,
          maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: THEME } },
          apple: { ...minimal2023Preset.apple, resizeOptions: { background: THEME } },
        },
      },
      manifest: {
        name: 'Packlist',
        short_name: 'Packlist',
        description: 'Packing lists: an inventory of gear, templates, and lists for each trip.',
        background_color: BACKGROUND,
        theme_color: THEME,
        display: 'standalone',
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
    }),
  ],
  // GitHub Pages serves the app at https://cderwin.github.io/packlist/; the dev server uses the same path.
  base: '/packlist/',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
  },
})

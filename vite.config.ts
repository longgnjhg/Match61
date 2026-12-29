import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  // GitHub Pages serves the game from /<repository>/; the deploy workflow sets this.
  const base = process.env.BASE_PATH || '/';
  return {
    base,
    plugins: [
      // Link previews need a full address, so the tags are only added where the site's is known.
      {
        name: 'link-preview',
        transformIndexHtml() {
          const site = process.env.SITE_URL;
          if (!site) return [];
          const image = new URL('assets/exported-images/link-preview.jpg', site).href;
          return [
            {tag: 'meta', attrs: {property: 'og:url', content: site}},
            {tag: 'meta', attrs: {property: 'og:image', content: image}},
            {tag: 'meta', attrs: {property: 'og:image:width', content: '1200'}},
            {tag: 'meta', attrs: {property: 'og:image:height', content: '630'}},
            {tag: 'meta', attrs: {property: 'og:image:alt', content: 'Royal Crush, a match-3 candy puzzle game'}},
          ];
        },
      },
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeManifestIcons: false,
        manifest: {
          id: base,
          name: 'Royal Crush',
          short_name: 'Royal Crush',
          description:
            'Vibrant match-3 candy puzzle adventure with power-up combos, challenging shaped levels, daily rewards, and a global leaderboard.',
          theme_color: '#e11d48',
          background_color: '#8ad6f5',
          display: 'standalone',
          orientation: 'portrait',
          start_url: base,
          scope: base,
          icons: [
            {
              src: 'assets/exported-images/app-icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'assets/exported-images/app-icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'assets/exported-images/app-icons/icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff,woff2}'],
          // Install icons are fetched by the browser at install time, not by the app.
          globIgnores: [
            '**/node_modules/**/*',
            'assets/aistudio/**',
            'assets/exported-images/app-icons/icon-*512.png',
            // Optional themes' backdrops are fetched when shown (see runtimeCaching). The three
            // default ones stay precached, so one visit is enough to play offline.
            'src/assets/images/bg_{cosmic_aurora,cyber_pulse,sakura_breeze,tokyo_neon,synthwave_sunset,cobalt_circuit,midnight_velvet,obsidian_cocoa}_*',
          ],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          runtimeCaching: [
            {
              // Backdrops are cached as they are used rather than all up front.
              urlPattern: /\/src\/assets\/images\/.*\.(?:jpe?g|png|webp)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'backdrop-images',
                expiration: { maxEntries: 16 },
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      // Leaves out public/assets/aistudio, where AI Studio puts uploads: the game loads none of them.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          fs.rmSync(path.join(distDir, 'assets/aistudio'), {recursive: true, force: true});
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
      dedupe: [
        'firebase',
        '@firebase/app',
        '@firebase/auth',
        '@firebase/component',
        '@firebase/firestore',
        '@firebase/util',
      ],
    },
    optimizeDeps: {
      include: ['firebase/app', 'firebase/auth', 'firebase/firestore/lite'],
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'vendor-firebase', test: /node_modules\/(@?firebase)/ },
              { name: 'vendor-react', test: /node_modules\/(react|react-dom|lucide-react)/ },
            ],
          },
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

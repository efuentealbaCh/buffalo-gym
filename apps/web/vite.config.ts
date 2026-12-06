import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vite';
import { messages } from './src/i18n/es-CL.ts';
import { previewSecurityHeaders } from './security-headers.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// Lee el .env de la raiz (y el entorno del proceso): puertos por worktree.
// No usa loadEnv de Vite: este copia NODE_ENV del .env y rompe el build de produccion.
function readRootEnv(): Record<string, string | undefined> {
  const file = path.join(repoRoot, '.env');
  const fromFile = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
  return { ...fromFile, ...process.env };
}

export default defineConfig(() => {
  const env = readRootEnv();
  const webPort = Number(env.WEB_PORT ?? 5173);
  const apiPort = Number(env.PORT ?? 3000);

  // CSP y demás cabeceras de producción: fuente única `public/_headers` (docs/architecture.md, «Cabeceras»).
  // `vite preview` las aplica para que las pruebas E2E detecten violaciones.
  const securityHeaders = previewSecurityHeaders();

  return {
    plugins: [
      tanstackRouter({ target: 'react', autoCodeSplitting: true }),
      react(),
      tailwindcss(),
      // PWA (ADR 0006): Workbox generateSW; el shell, las fuentes y los iconos se precachean y /api/* nunca.
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        manifest: {
          id: '/',
          name: 'Buffalo Gym',
          short_name: 'Buffalo Gym',
          description: messages['auth.login.subtitle'],
          lang: 'es-CL',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          theme_color: '#1A1412',
          background_color: '#1A1412',
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    preview: { headers: securityHeaders },
    server: {
      port: webPort,
      strictPort: true,
      proxy: { '/api': { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false } },
    },
  };
});

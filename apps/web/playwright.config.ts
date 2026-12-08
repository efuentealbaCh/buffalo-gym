import { defineConfig, devices } from '@playwright/test';

// Paso 16a: E2E de la PWA contra la API simulada (VITE_API_MOCK=1) servida con `vite preview` y la CSP de
// producción. Sin proyecto WebKit: el navegador no está instalado (`playwright install webkit`). Puerto propio para no chocar con `vite dev`.
const port = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Presupuesto para máquinas cargadas (build, service worker y varios navegadores a la vez). Sin reintentos.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'movil', use: { ...devices['Pixel 7'] } },
    { name: 'escritorio', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `pnpm exec vite build --outDir dist/e2e && pnpm exec vite preview --outDir dist/e2e --port ${port} --strictPort`,
    env: { VITE_API_MOCK: '1' },
    url: `http://localhost:${port}/manifest.webmanifest`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

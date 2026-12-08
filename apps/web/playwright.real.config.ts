import { defineConfig, devices } from '@playwright/test';

// Cierre de la fase 1 (paso 16a): E2E contra la API REAL. No arranca servidores: hace falta la API en marcha
// (Postgres migrado y VACÍO de usuarios, SETUP_CODE en el .env) y la web servida en E2E_REAL_URL (por defecto
// http://localhost:$WEB_PORT), de preferencia con `vite build` + `vite preview` para probar la CSP de producción
// (el proxy de /api se hereda de `server.proxy`). Para no chocar con el límite por IP/usuario de la API local,
// sube RATE_LIMIT_AUTH_IP_PER_MIN, RATE_LIMIT_USER_PER_MIN y RATE_LIMIT_IP_PER_MIN (toda la suite sale de una IP)
// en el .env de desarrollo. `z-mvp-journey` necesita además el catálogo: `pnpm catalog:import -- --source own`.
// Uso: `pnpm --filter @app/web test:e2e:real`.
const baseURL = process.env.E2E_REAL_URL ?? `http://localhost:${process.env.WEB_PORT ?? 5173}`;

export default defineConfig({
  testDir: './e2e-real',
  fullyParallel: false,
  workers: 1,
  // `vite dev` compila las rutas bajo demanda: la primera carga puede tardar.
  expect: { timeout: 15_000 },
  timeout: 60_000,
  reporter: [['list']],
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'escritorio', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
});

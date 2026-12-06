import { defineConfig } from '@playwright/test';

// Esqueleto: el paso 17 (qa) define proyectos (Chromium y WebKit en viewport movil) y el servidor.
export default defineConfig({
  testDir: './e2e',
  use: { baseURL: `http://localhost:${process.env.WEB_PORT ?? 5173}` },
});

import { defineConfig } from 'vitest/config';

// Integracion: Postgres real con Testcontainers (requiere Docker).
export default defineConfig({
  test: {
    include: ['test/**/*.int.test.ts'],
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
});

import { createApiClient } from '../api/client.ts';
import { MOCK_SETUP_CODE, createMockApi } from '../api/mock/index.ts';
import { openCatalogDb } from '../local-db/catalog-db.ts';

const DEVICE = { name: 'Android', formFactor: 'phone', os: 'android', appMode: 'browser' } as const;
const LEGAL = { acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' } as const;

/** Dueño con sesión sobre la API simulada (con o sin catálogo importado). */
export async function seedOwner(options: { catalog?: 'seed' | 'none' } = {}) {
  const mock = createMockApi(options);
  const api = createApiClient({ fetch: mock.fetch });
  const auth = await api.auth.setup({ setupCode: MOCK_SETUP_CODE, username: 'dueno', displayName: 'Dueña', password: 'clave-larga-1', legal: LEGAL, device: DEVICE });
  return { mock, api, userId: auth.user.id };
}

/** El catálogo del dispositivo es común a todas las pruebas de un archivo: se vacía entre una y otra. */
export async function resetCatalogDb() {
  const db = openCatalogDb();
  await Promise.all([db.exercises.clear(), db.sources.clear(), db.meta.clear()]);
}

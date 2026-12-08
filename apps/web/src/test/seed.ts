import Dexie from 'dexie';
import { createApiClient } from '../api/client.ts';
import { MOCK_SETUP_CODE, createMockApi } from '../api/mock/index.ts';
import { openCatalogDb } from '../local-db/catalog-db.ts';
import { openUserDb } from '../local-db/user-db.ts';

const DEVICE = { name: 'Android', formFactor: 'phone', os: 'android', appMode: 'browser' } as const;
const LEGAL = { acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' } as const;

/**
 * Dueño con sesión sobre la API simulada (con o sin catálogo importado). Por defecto el dispositivo ya
 * sincronizó una vez (se puede editar ajustes); `synced: false` simula un dispositivo recién ingresado (B1).
 */
export async function seedOwner(options: { catalog?: 'seed' | 'none'; synced?: boolean } = {}) {
  const mock = createMockApi({ ...(options.catalog ? { catalog: options.catalog } : {}) });
  const api = createApiClient({ fetch: mock.fetch });
  const auth = await api.auth.setup({ setupCode: MOCK_SETUP_CODE, username: 'dueno', displayName: 'Dueña', password: 'clave-larga-1', legal: LEGAL, device: DEVICE });
  if (options.synced !== false) await openUserDb(auth.user.id).syncState.put({ key: 'lastSuccessAt', value: new Date().toISOString() });
  return { mock, api, userId: auth.user.id };
}

/** El catálogo del dispositivo es común a todas las pruebas de un archivo: se vacía entre una y otra. */
export async function resetCatalogDb() {
  const db = openCatalogDb();
  await Promise.all([db.exercises.clear(), db.sources.clear(), db.meta.clear()]);
}

/**
 * La misma API, pero sin sincronización (`/sync/*` falla como sin red). Para las pruebas que miran el outbox:
 * el motor real corre durante la prueba y, si la máquina va lenta (más de 2 s tras escribir), lo vacía antes de la aserción.
 */
export function withoutSync(fetchImpl: typeof fetch): typeof fetch {
  return async (input, init) => {
    if (String(input instanceof Request ? input.url : input).includes('/sync/')) throw new TypeError('sin red');
    return fetchImpl(input, init);
  };
}

/**
 * Retiene la lectura de los ejercicios del catálogo (una transacción `rw` abierta) hasta llamar a la función devuelta:
 * un teléfono lento, de forma determinista. Hay que soltarla siempre o la prueba siguiente se queda esperando.
 */
export async function holdCatalogRead(): Promise<() => Promise<void>> {
  const db = openCatalogDb();
  let open!: () => void;
  let started!: () => void;
  const gate = new Promise<void>((resolve) => (open = resolve));
  const locked = new Promise<void>((resolve) => (started = resolve));
  const held = db.transaction('rw', db.exercises, async () => {
    await db.exercises.count();
    started();
    await Dexie.waitFor(gate);
  });
  await locked;
  return async () => {
    open();
    await held;
  };
}

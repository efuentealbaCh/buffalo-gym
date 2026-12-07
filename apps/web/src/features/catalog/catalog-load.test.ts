import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/client.ts';
import { MOCK_CATALOG } from '../../api/mock/catalog-fixture.ts';
import { CatalogDb, readCatalogVersion } from '../../local-db/catalog-db.ts';
import { refreshCatalog } from './catalog-load.ts';

let db: CatalogDb;
beforeEach(() => {
  db = new CatalogDb(`cat-${Math.random()}`);
});

const apiWith = (get: (v?: number) => Promise<unknown>) => ({ catalog: { get } }) as never;

describe('refreshCatalog', () => {
  it('descarga y reemplaza el catálogo local (versión y ejercicios)', async () => {
    const get = vi.fn().mockResolvedValue(MOCK_CATALOG);
    expect(await refreshCatalog(apiWith(get), db)).toEqual({ kind: 'updated', version: 1 });
    expect(get).toHaveBeenCalledWith(undefined);
    expect(await readCatalogVersion(db)).toBe(1);
    expect(await db.exercises.count()).toBe(MOCK_CATALOG.exercises.length);
    expect(await db.sources.count()).toBe(1);
  });

  it('con la versión local envía la versión conocida y un 304 no toca lo guardado', async () => {
    await refreshCatalog(apiWith(async () => MOCK_CATALOG), db);
    const get = vi.fn().mockResolvedValue(undefined);
    expect(await refreshCatalog(apiWith(get), db)).toEqual({ kind: 'unchanged', version: 1 });
    expect(get).toHaveBeenCalledWith(1);
    expect(await db.exercises.count()).toBe(MOCK_CATALOG.exercises.length);
  });

  it('un catálogo nuevo reemplaza al anterior por completo', async () => {
    await refreshCatalog(apiWith(async () => MOCK_CATALOG), db);
    const next = { ...MOCK_CATALOG, version: 2, exercises: MOCK_CATALOG.exercises.slice(0, 3) };
    await refreshCatalog(apiWith(async () => next), db);
    expect(await db.exercises.count()).toBe(3);
    expect(await readCatalogVersion(db)).toBe(2);
  });

  it('404 = aún no hay catálogo: estado vacío, sin borrar nada local', async () => {
    const result = await refreshCatalog(apiWith(async () => Promise.reject(new ApiError('NOT_FOUND', 404))), db);
    expect(result).toEqual({ kind: 'none' });
    expect(await db.exercises.count()).toBe(0);
  });

  it('sin red conserva lo guardado y lo informa', async () => {
    await refreshCatalog(apiWith(async () => MOCK_CATALOG), db);
    const result = await refreshCatalog(apiWith(async () => Promise.reject(new ApiError('NETWORK', 0))), db);
    expect(result).toEqual({ kind: 'failed', offline: true });
    expect(await db.exercises.count()).toBe(MOCK_CATALOG.exercises.length);
  });

  it('otro error de la API se informa como fallo con conexión', async () => {
    const result = await refreshCatalog(apiWith(async () => Promise.reject(new ApiError('INTERNAL', 500))), db);
    expect(result).toEqual({ kind: 'failed', offline: false });
  });
});

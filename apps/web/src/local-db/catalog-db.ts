/**
 * IndexedDB `bg-catalog`: catálogo común del dispositivo (sin datos personales). Lo reemplaza entero
 * cada descarga nueva (`GET /catalog`).
 */
import type { CatalogExercise, CatalogResponse } from '@app/shared';
import Dexie, { type Table } from 'dexie';

export type CatalogSourceRow = CatalogResponse['sources'][number];

export class CatalogDb extends Dexie {
  exercises!: Table<CatalogExercise, string>;
  sources!: Table<CatalogSourceRow, string>;
  meta!: Table<{ key: string; value: number }, string>;

  constructor(name = 'bg-catalog') {
    super(name);
    this.version(1).stores({
      exercises: 'id, bodyPart, primaryMuscle, *equipment',
      sources: 'id',
      meta: 'key',
    });
  }
}

let shared: CatalogDb | null = null;

export function openCatalogDb(): CatalogDb {
  shared ??= new CatalogDb();
  return shared;
}

export async function readCatalogVersion(db: CatalogDb): Promise<number> {
  return (await db.meta.get('version'))?.value ?? 0;
}

/** Reemplaza el catálogo completo en una transacción: nunca queda a medias. */
export async function replaceCatalog(db: CatalogDb, catalog: CatalogResponse): Promise<void> {
  await db.transaction('rw', db.exercises, db.sources, db.meta, async () => {
    await db.exercises.clear();
    await db.sources.clear();
    await db.exercises.bulkPut(catalog.exercises);
    await db.sources.bulkPut(catalog.sources);
    await db.meta.put({ key: 'version', value: catalog.version });
  });
}

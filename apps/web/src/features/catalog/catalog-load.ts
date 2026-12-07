/** Descarga del catálogo común a `bg-catalog` (ADR 0006): con ETag, sin tocar lo local si falla o no hay catálogo. */
import { ApiError, type ApiClient } from '../../api/client.ts';
import { type CatalogDb, readCatalogVersion, replaceCatalog } from '../../local-db/catalog-db.ts';

export type CatalogRefresh =
  | { kind: 'updated'; version: number }
  | { kind: 'unchanged'; version: number }
  /** El servidor aún no importó ningún catálogo (404): estado vacío con mensaje. */
  | { kind: 'none' }
  | { kind: 'failed'; offline: boolean };

export async function refreshCatalog(api: Pick<ApiClient, 'catalog'>, db: CatalogDb): Promise<CatalogRefresh> {
  const known = await readCatalogVersion(db);
  try {
    const catalog = await api.catalog.get(known > 0 ? known : undefined);
    if (catalog === undefined) return { kind: 'unchanged', version: known };
    await replaceCatalog(db, catalog);
    return { kind: 'updated', version: catalog.version };
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NOT_FOUND') return { kind: 'none' };
    return { kind: 'failed', offline: error instanceof ApiError && error.code === 'NETWORK' };
  }
}

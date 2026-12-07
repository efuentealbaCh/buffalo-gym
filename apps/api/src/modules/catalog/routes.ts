import { Router } from 'express';
import type { AccountDeps } from '../../auth/deps.ts';
import { ApiError } from '../../auth/errors.ts';
import { requireSession } from '../../auth/session-middleware.ts';
import { currentCatalogVersion, loadCatalog } from './service.ts';

/**
 * `If-None-Match` trae la version vigente. No se usa `req.fresh`: `fetch` agrega `Cache-Control: no-cache`
 * cuando el cliente manda esa cabecera a mano, y Express lo toma como «no usar cache».
 */
function matchesEtag(header: string | undefined, etag: string): boolean {
  if (header === undefined) return false;
  return header.split(',').some((candidate) => {
    const tag = candidate.trim().replace(/^W\//u, '');
    return tag === '*' || tag === etag;
  });
}

/** `GET /catalog` (ADR 0007): solo con sesion; `ETag` = version, 304 con `If-None-Match` igual. */
export function createCatalogRouter(deps: AccountDeps): Router {
  const router = Router();

  router.get('/catalog', requireSession(), async (req, res) => {
    const version = await currentCatalogVersion(deps.sql);
    if (version === 0) throw new ApiError('NOT_FOUND');
    const etag = `"${version}"`;
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'private, no-cache');
    // Con el mismo ETag no hace falta leer el catalogo.
    if (matchesEtag(req.get('if-none-match'), etag)) {
      res.status(304).end();
      return;
    }
    res.json(await loadCatalog(deps.sql, version));
  });

  return router;
}

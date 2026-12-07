import { Router } from 'express';
import type { AccountDeps } from '../auth/deps.ts';
import { noStore } from '../auth/session-middleware.ts';
import { createCatalogRouter } from './catalog/routes.ts';
import { createDevicesRouter } from './devices/routes.ts';
import { createSyncRouter } from './sync/routes.ts';

/**
 * Rutas de datos de `/api` (dispositivos, catalogo y sincronizacion). Se montan DESPUES de
 * `mountAccountApi`, para heredar sus guardas (proxy, origen, limites y sesion).
 */
export function createModulesRouter(deps: AccountDeps): Router {
  const router = Router();
  router.use(['/devices', '/sync'], noStore);
  router.use(createCatalogRouter(deps));
  router.use(createDevicesRouter(deps));
  router.use(createSyncRouter(deps));
  return router;
}

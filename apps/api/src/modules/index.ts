import { Router } from 'express';
import type { AccountDeps } from '../auth/deps.ts';
import { noStore } from '../auth/session-middleware.ts';
import { createCatalogRouter } from './catalog/routes.ts';
import { createDevicesRouter } from './devices/routes.ts';

/**
 * Rutas de datos de `/api` (dispositivos, catalogo y sincronizacion). Se montan DESPUES de
 * `mountAccountApi`, para heredar sus guardas (proxy, origen, limites y sesion).
 */
export function createModulesRouter(deps: AccountDeps): Router {
  const router = Router();
  router.use(['/devices'], noStore);
  router.use(createCatalogRouter(deps));
  router.use(createDevicesRouter(deps));
  return router;
}

import { pullQuerySchema, pushRequestSchema } from '@app/shared';
import { Router } from 'express';
import type { AccountDeps } from '../../auth/deps.ts';
import { parseBody } from '../../auth/errors.ts';
import { currentSession, requireSession } from '../../auth/session-middleware.ts';
import { pullChanges } from './pull.ts';
import { pushMutations } from './push.ts';

/** `/sync/push` y `/sync/pull` (ADR 0006). Siempre sobre los datos de la sesion; nada viaja del cliente como propiedad. */
export function createSyncRouter(deps: AccountDeps): Router {
  const router = Router();
  router.use('/sync', requireSession());

  router.post('/sync/push', async (req, res) => {
    const request = parseBody(pushRequestSchema, req.body);
    res.json(await pushMutations(deps, currentSession(res), request));
  });

  router.get('/sync/pull', async (req, res) => {
    const query = parseBody(pullQuerySchema, req.query);
    res.json(await pullChanges(deps, currentSession(res), query));
  });

  return router;
}

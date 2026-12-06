import { idParamsSchema, patchDeviceRequestSchema } from '@app/shared';
import { Router } from 'express';
import type { AccountDeps } from '../../auth/deps.ts';
import { parseBody } from '../../auth/errors.ts';
import { currentSession, requireSession } from '../../auth/session-middleware.ts';
import { listDevices, patchDevice, removeDevice } from './service.ts';

/** `/devices` (ADR 0011): siempre sobre los dispositivos de la sesion; los ajenos son NOT_FOUND. */
export function createDevicesRouter(deps: AccountDeps): Router {
  const router = Router();
  router.use('/devices', requireSession());

  router.get('/devices', async (_req, res) => {
    const session = currentSession(res);
    res.json(await listDevices(deps, session.userId, session.deviceId));
  });

  router.patch('/devices/:id', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    const patch = parseBody(patchDeviceRequestSchema, req.body);
    const session = currentSession(res);
    res.json({ device: await patchDevice(deps, session.userId, session.deviceId, id, patch) });
  });

  router.delete('/devices/:id', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    const session = currentSession(res);
    await removeDevice(deps, session.userId, session.deviceId, id);
    res.status(204).end();
  });

  return router;
}

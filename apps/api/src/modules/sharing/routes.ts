import {
  ackNoticesRequestSchema,
  compareConsistencyParamsSchema,
  compareParamsSchema,
  createConnectionRequestSchema,
  idParamsSchema,
  putSharingRequestSchema,
} from '@app/shared';
import { Router } from 'express';
import type { AccountDeps } from '../../auth/deps.ts';
import { parseBody } from '../../auth/errors.ts';
import { currentSession, requireSession } from '../../auth/session-middleware.ts';
import { compareConsistency, compareExercise } from './compare.ts';
import { ackNotices, acceptConnection, endConnection, listConnections, putSharing, requestConnection, sharingLog } from './connections.ts';

/**
 * `/connections`, `/compare` y `/me/sharing-log` (ADR 0009). Todo con sesion y `no-store`. Los
 * recursos de otra pareja responden NOT_FOUND, igual que uno inexistente (CA-06).
 */
export function createSharingRouter(deps: AccountDeps): Router {
  const router = Router();
  router.use(['/connections', '/compare', '/me/sharing-log'], requireSession());

  router.get('/connections', async (_req, res) => {
    res.json(await listConnections(deps, currentSession(res).userId));
  });

  router.post('/connections', async (req, res) => {
    const { username } = parseBody(createConnectionRequestSchema, req.body);
    res.status(201).json({ connection: await requestConnection(deps, currentSession(res).userId, username) });
  });

  router.post('/connections/notices/ack', async (req, res) => {
    const { ids } = parseBody(ackNoticesRequestSchema, req.body);
    await ackNotices(deps, currentSession(res).userId, ids);
    res.status(204).end();
  });

  router.post('/connections/:id/accept', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    res.json({ connection: await acceptConnection(deps, currentSession(res).userId, id) });
  });

  router.delete('/connections/:id', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    await endConnection(deps, currentSession(res).userId, id);
    res.status(204).end();
  });

  router.put('/connections/:id/sharing', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    const body = parseBody(putSharingRequestSchema, req.body);
    res.json(await putSharing(deps, currentSession(res).userId, id, body));
  });

  router.get('/compare/:connectionId/exercises/:exerciseId', async (req, res) => {
    const { connectionId, exerciseId } = parseBody(compareParamsSchema, req.params);
    res.json(await compareExercise(deps, currentSession(res).userId, connectionId, exerciseId));
  });

  router.get('/compare/:connectionId/consistency', async (req, res) => {
    const { connectionId } = parseBody(compareConsistencyParamsSchema, req.params);
    res.json(await compareConsistency(deps, currentSession(res).userId, connectionId));
  });

  router.get('/me/sharing-log', async (_req, res) => {
    res.json(await sharingLog(deps, currentSession(res).userId));
  });

  return router;
}

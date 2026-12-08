import {
  confirmPasswordRequestSchema,
  createInvitationRequestSchema,
  idParamsSchema,
  patchAdminSettingsRequestSchema,
} from '@app/shared';
import { Router } from 'express';
import type { AccountDeps } from '../auth/deps.ts';
import { parseBody } from '../auth/errors.ts';
import { clientIpOf } from '../auth/guards.ts';
import { currentSession, requireOwner, requireSession } from '../auth/session-middleware.ts';
import { createInvitation, listInvitations, revokeInvitation } from './invitations.ts';
import {
  deactivateUser,
  deleteUser,
  getSettings,
  listUsers,
  reactivateUser,
  resetMemberPassword,
  transferOwnership,
  updateMaxAccounts,
} from './users.ts';

/** Rutas del dueno: `/admin/*` e `/invitations*` (ADR 0005). Todas exigen sesion y rol `owner`. */
export function createAdminRouter(deps: AccountDeps): Router {
  const router = Router();
  router.use(['/admin', '/invitations'], requireSession(), requireOwner);

  router.get('/admin/users', async (_req, res) => {
    res.json(await listUsers(deps));
  });

  router.get('/admin/settings', async (_req, res) => {
    res.json(await getSettings(deps));
  });

  router.patch('/admin/settings', async (req, res) => {
    const { maxAccounts } = parseBody(patchAdminSettingsRequestSchema, req.body);
    res.json({ maxAccounts: await updateMaxAccounts(deps, currentSession(res).userId, maxAccounts) });
  });

  router.post('/admin/users/:id/reset-password', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    const { password } = parseBody(confirmPasswordRequestSchema, req.body);
    res.json({ temporaryPassword: await resetMemberPassword(deps, currentSession(res).userId, id, password, clientIpOf(res)) });
  });

  router.post('/admin/users/:id/deactivate', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    await deactivateUser(deps, currentSession(res).userId, id);
    res.status(204).end();
  });

  router.post('/admin/users/:id/reactivate', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    await reactivateUser(deps, currentSession(res).userId, id);
    res.status(204).end();
  });

  router.delete('/admin/users/:id', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    const { password } = parseBody(confirmPasswordRequestSchema, req.body);
    await deleteUser(deps, currentSession(res).userId, id, password, clientIpOf(res));
    res.status(204).end();
  });

  router.post('/admin/users/:id/transfer-ownership', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    const { password } = parseBody(confirmPasswordRequestSchema, req.body);
    await transferOwnership(deps, currentSession(res).userId, id, password, clientIpOf(res));
    res.status(204).end();
  });

  router.post('/invitations', async (req, res) => {
    parseBody(createInvitationRequestSchema, req.body ?? {});
    res.status(201).json(await createInvitation(deps, currentSession(res).userId));
  });

  router.get('/invitations', async (_req, res) => {
    res.json(await listInvitations(deps));
  });

  router.delete('/invitations/:id', async (req, res) => {
    const { id } = parseBody(idParamsSchema, req.params);
    await revokeInvitation(deps, id);
    res.status(204).end();
  });

  return router;
}

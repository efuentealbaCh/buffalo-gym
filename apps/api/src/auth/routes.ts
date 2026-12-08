import {
  CURRENT_LEGAL_VERSIONS,
  changePasswordRequestSchema,
  deleteAccountRequestSchema,
  legalAcceptRequestSchema,
  loginRequestSchema,
  patchMeRequestSchema,
  registerRequestSchema,
  setupRequestSchema,
  validateInvitationRequestSchema,
} from '@app/shared';
import { Router, type Response } from 'express';
import type { ZodType } from 'zod';
import { validateInvitation } from '../admin/invitations.ts';
import { acceptLegal, changePassword, deleteOwnAccount, getMe, updateDisplayName } from './me.ts';
import { login, registerMember, setupOwner, type AuthResult } from './accounts.ts';
import type { AccountDeps } from './deps.ts';
import { ApiError, parseBody } from './errors.ts';
import { clientIpOf } from './guards.ts';
import type { RateLimiter } from './rate-limit.ts';
import { authIpRateLimit, clearSessionCookie, currentSession, requireSession, sessionOf, setSessionCookie } from './session-middleware.ts';

/** Los campos de `legal` que, si fallan, son una falta de consentimiento y no un error de formato (CA-49). */
function parseAccountBody<T>(schema: ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  const onlyLegal = result.error.issues.every((issue) => issue.path[0] === 'legal');
  if (onlyLegal) throw new ApiError('LEGAL_ACCEPTANCE_REQUIRED');
  return parseBody(schema, body); // lanza VALIDATION_FAILED con los campos
}

function sendSession(res: Response, deps: AccountDeps, status: number, result: AuthResult): void {
  setSessionCookie(res, deps, result.token);
  res.status(status).json({ user: result.user, deviceId: result.deviceId });
}

export function createAuthRouter(deps: AccountDeps, limiter: RateLimiter): Router {
  const router = Router();
  const authLimit = authIpRateLimit(deps, limiter);

  router.get('/auth/status', authLimit, async (_req, res) => {
    const [row] = await deps.sql<{ total: number }[]>`SELECT count(*)::int AS total FROM users`;
    const body = {
      setupRequired: (row?.total ?? 0) === 0,
      legal: { termsVersion: CURRENT_LEGAL_VERSIONS.terms, privacyVersion: CURRENT_LEGAL_VERSIONS.privacy },
    };
    res.json(body);
  });

  router.post('/auth/setup', authLimit, async (req, res) => {
    const { setupCode, ...account } = parseAccountBody(setupRequestSchema, req.body);
    sendSession(res, deps, 201, await setupOwner(deps, { setupCode, ...account }));
  });

  router.post('/auth/register', authLimit, async (req, res) => {
    const { invitationCode, ...account } = parseAccountBody(registerRequestSchema, req.body);
    sendSession(res, deps, 201, await registerMember(deps, { invitationCode, ...account }));
  });

  // Publica y con el mismo limite por IP que el registro: no sirve para probar codigos.
  router.post('/auth/invitations/validate', authLimit, async (req, res) => {
    const { invitationCode } = parseBody(validateInvitationRequestSchema, req.body);
    res.json(await validateInvitation(deps, invitationCode));
  });

  router.post('/auth/login', authLimit, async (req, res) => {
    const body = parseBody(loginRequestSchema, req.body);
    sendSession(res, deps, 200, await login(deps, { ...body, ip: clientIpOf(res) }));
  });

  // Idempotente: sin sesion valida tambien limpia la cookie y responde 204.
  router.post('/auth/logout', async (_req, res) => {
    const session = sessionOf(res);
    if (session) await deps.sql`DELETE FROM devices WHERE id = ${session.deviceId} AND user_id = ${session.userId}`;
    clearSessionCookie(res, deps);
    res.status(204).end();
  });

  const me = requireSession();
  const meAlways = requireSession({ allowWhilePasswordChangeRequired: true });

  router.get('/me', meAlways, async (_req, res) => {
    res.json(await getMe(deps, currentSession(res)));
  });

  router.patch('/me', me, async (req, res) => {
    const { displayName } = parseBody(patchMeRequestSchema, req.body);
    const session = currentSession(res);
    res.json({ user: await updateDisplayName(deps, session.userId, displayName) });
  });

  router.post('/me/password', meAlways, async (req, res) => {
    const body = parseBody(changePasswordRequestSchema, req.body);
    await changePassword(deps, currentSession(res), body, clientIpOf(res));
    res.status(204).end();
  });

  router.post('/me/legal/accept', me, async (req, res) => {
    const versions = parseBody(legalAcceptRequestSchema, req.body);
    await acceptLegal(deps, currentSession(res).userId, versions);
    res.status(204).end();
  });

  router.delete('/me', me, async (req, res) => {
    const { password } = parseBody(deleteAccountRequestSchema, req.body);
    await deleteOwnAccount(deps, currentSession(res), password, clientIpOf(res));
    clearSessionCookie(res, deps);
    res.status(204).end();
  });

  return router;
}

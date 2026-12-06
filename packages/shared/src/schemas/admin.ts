/** Administración del dueño e invitaciones. */
import { z } from 'zod';
import {
  currentPasswordSchema,
  isoDateTimeSchema,
  userLimitsSchema,
  userRoleSchema,
  userStatusSchema,
  uuidSchema,
} from './common.ts';

/** Sin datos de entrenamiento (CA-46). */
export const adminUserSchema = z.object({
  id: uuidSchema,
  username: z.string(),
  displayName: z.string(),
  role: userRoleSchema,
  status: userStatusSchema,
  createdAt: isoDateTimeSchema,
  deviceCount: z.number().int().min(0),
});
export const adminUserListResponseSchema = z.array(adminUserSchema);

const maxAccountsSchema = z.number().int().min(1).max(50);
export const adminSettingsResponseSchema = z.object({
  maxAccounts: maxAccountsSchema,
  activeAccounts: z.number().int().min(0),
  pendingInvitations: z.number().int().min(0),
  limits: userLimitsSchema.extend({ pendingInvitations: z.number().int().positive() }),
});
export const patchAdminSettingsRequestSchema = z.object({ maxAccounts: maxAccountsSchema });
export const patchAdminSettingsResponseSchema = z.object({ maxAccounts: maxAccountsSchema });

/** Se muestra una sola vez (CA-47). */
export const resetPasswordResponseSchema = z.object({ temporaryPassword: z.string().min(1) });

/** `DELETE /admin/users/:id` y `POST /admin/users/:id/transfer-ownership`. */
export const confirmPasswordRequestSchema = z.object({ password: currentPasswordSchema });

export const createInvitationRequestSchema = z.object({});
/** El código solo se muestra esta vez. */
export const createInvitationResponseSchema = z.object({
  id: uuidSchema,
  code: z.string().min(1),
  expiresAt: isoDateTimeSchema,
});

export const invitationStatusSchema = z.enum(['pending', 'used', 'expired', 'revoked']);
export const invitationSchema = z.object({
  id: uuidSchema,
  createdAt: isoDateTimeSchema,
  expiresAt: isoDateTimeSchema,
  status: invitationStatusSchema,
  /** Pista del código (sus últimos caracteres) para reconocer cada invitación; nunca el código completo. */
  codeHint: z.string().min(1).max(8).nullish(),
  usedBy: z.object({ displayName: z.string() }).nullable(),
});
export const invitationListResponseSchema = z.array(invitationSchema);

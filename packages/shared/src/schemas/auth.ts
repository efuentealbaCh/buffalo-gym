/** Salud, ingreso y cuenta propia. */
import { z } from 'zod';
import { legalVersionSchema } from '../legal.ts';
import {
  currentPasswordSchema,
  displayNameSchema,
  passwordSchema,
  userLimitsSchema,
  userRoleSchema,
  usernameSchema,
  isoDateTimeSchema,
  uuidSchema,
} from './common.ts';
import { deviceInputSchema } from './devices.ts';

/** `GET /healthz`: no toca la base. `version` es opcional por compatibilidad con la API actual. */
export const healthzResponseSchema = z.object({ status: z.literal('ok'), version: z.string().optional() });
export type HealthzResponse = z.infer<typeof healthzResponseSchema>;

export const userSchema = z.object({
  id: uuidSchema,
  username: z.string(),
  displayName: z.string(),
  role: userRoleSchema,
  mustChangePassword: z.boolean(),
});
export type User = z.infer<typeof userSchema>;

/** `legalInput`: casillas sin premarcar y versiones aceptadas (CA-49). */
export const legalInputSchema = z.object({
  acceptTerms: z.literal(true),
  acceptPrivacy: z.literal(true),
  adult: z.literal(true),
  termsVersion: legalVersionSchema,
  privacyVersion: legalVersionSchema,
});
export type LegalInput = z.infer<typeof legalInputSchema>;

const legalVersionsSchema = z.object({ termsVersion: legalVersionSchema, privacyVersion: legalVersionSchema });

export const authStatusResponseSchema = z.object({ setupRequired: z.boolean(), legal: legalVersionsSchema });

const newAccountFields = {
  username: usernameSchema,
  displayName: displayNameSchema,
  password: passwordSchema,
  legal: legalInputSchema,
  device: deviceInputSchema,
};

export const setupRequestSchema = z.object({ setupCode: z.string().min(1).max(200), ...newAccountFields });
export const registerRequestSchema = z.object({ invitationCode: z.string().min(1).max(200), ...newAccountFields });
export const loginRequestSchema = z.object({
  username: usernameSchema,
  password: currentPasswordSchema,
  device: deviceInputSchema,
});
/**
 * `POST /auth/invitations/validate` (público, mismo límite por IP que el resto de `/auth/*`):
 * comprueba una invitación antes de registrar. Si no sirve, responde con el mismo error que
 * `/auth/register` (INVITATION_INVALID, _USED, _EXPIRED o _REVOKED).
 */
export const validateInvitationRequestSchema = z.object({ invitationCode: z.string().min(1).max(200) });
export const validateInvitationResponseSchema = z.object({
  invitedBy: z.object({ displayName: displayNameSchema }),
  expiresAt: isoDateTimeSchema,
});
export type ValidateInvitationRequest = z.infer<typeof validateInvitationRequestSchema>;
export type ValidateInvitationResponse = z.infer<typeof validateInvitationResponseSchema>;
/** Respuesta de setup, register y login (más la cookie `bg_session`). */
export const authSessionResponseSchema = z.object({ user: userSchema, deviceId: uuidSchema });
export type SetupRequest = z.infer<typeof setupRequestSchema>;
export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const meResponseSchema = z.object({
  user: userSchema,
  deviceId: uuidSchema,
  limits: userLimitsSchema,
  /** `pending`: hay una versión legal nueva por aceptar. */
  legal: legalVersionsSchema.extend({ pending: z.boolean() }),
});
export type MeResponse = z.infer<typeof meResponseSchema>;

export const patchMeRequestSchema = z.object({ displayName: displayNameSchema });
export const patchMeResponseSchema = z.object({ user: userSchema });
export const changePasswordRequestSchema = z.object({
  currentPassword: currentPasswordSchema,
  newPassword: passwordSchema,
});
export const legalAcceptRequestSchema = legalVersionsSchema;
export const deleteAccountRequestSchema = z.object({ password: currentPasswordSchema });

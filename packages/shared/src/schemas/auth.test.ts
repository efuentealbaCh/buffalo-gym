import { describe, expect, it } from 'vitest';
import {
  authSessionResponseSchema,
  authStatusResponseSchema,
  changePasswordRequestSchema,
  deleteAccountRequestSchema,
  healthzResponseSchema,
  legalAcceptRequestSchema,
  legalInputSchema,
  loginRequestSchema,
  meResponseSchema,
  patchMeRequestSchema,
  patchMeResponseSchema,
  registerRequestSchema,
  setupRequestSchema,
  userSchema,
  validateInvitationRequestSchema,
  validateInvitationResponseSchema,
} from './auth.ts';
import { displayNameSchema, passwordSchema, usernameSchema } from './common.ts';
import { deviceInputSchema } from './devices.ts';
import { ID_1, NOW, device, legal, user } from './fixtures.ts';

describe('reglas de entrada', () => {
  it('username: 3 a 30 caracteres [a-z0-9._-], sin distinguir mayúsculas, se guarda en minúsculas', () => {
    expect(usernameSchema.parse('Ana.G-1_x')).toBe('ana.g-1_x');
    expect(usernameSchema.safeParse('ab').success).toBe(false);
    expect(usernameSchema.safeParse('a'.repeat(30)).success).toBe(true);
    expect(usernameSchema.safeParse('a'.repeat(31)).success).toBe(false);
    expect(usernameSchema.safeParse('ana perez').success).toBe(false);
    expect(usernameSchema.safeParse('ñandú').success).toBe(false);
    // Caracteres que el regex con /iu aceptaba por plegado de mayúsculas (rompían el CHECK de la base).
    expect(usernameSchema.safeParse('\u017Fana').success).toBe(false); // ſ
    expect(usernameSchema.safeParse('\u212Aana').success).toBe(false); // K (signo Kelvin)
    expect(usernameSchema.safeParse('ana@x').success).toBe(false);
  });

  it('displayName: 1 a 40 caracteres', () => {
    expect(displayNameSchema.safeParse('').success).toBe(false);
    expect(displayNameSchema.safeParse('A').success).toBe(true);
    expect(displayNameSchema.safeParse('a'.repeat(40)).success).toBe(true);
    expect(displayNameSchema.safeParse('a'.repeat(41)).success).toBe(false);
  });

  it('password: 10 a 128 caracteres', () => {
    expect(passwordSchema.safeParse('a'.repeat(9)).success).toBe(false);
    expect(passwordSchema.safeParse('a'.repeat(10)).success).toBe(true);
    expect(passwordSchema.safeParse('a'.repeat(128)).success).toBe(true);
    expect(passwordSchema.safeParse('a'.repeat(129)).success).toBe(false);
  });
});

describe('deviceInput', () => {
  it('acepta lo mínimo y los opcionales', () => {
    expect(deviceInputSchema.safeParse(device).success).toBe(true);
    expect(deviceInputSchema.safeParse({ ...device, id: ID_1, name: 'Mi teléfono' }).success).toBe(true);
  });

  it('rechaza valores fuera de los enums y de rango', () => {
    expect(deviceInputSchema.safeParse({ ...device, formFactor: 'watch' }).success).toBe(false);
    expect(deviceInputSchema.safeParse({ ...device, os: 'solaris' }).success).toBe(false);
    expect(deviceInputSchema.safeParse({ ...device, appMode: 'pwa' }).success).toBe(false);
    expect(deviceInputSchema.safeParse({ ...device, osMajor: 1000 }).success).toBe(false);
    expect(deviceInputSchema.safeParse({ ...device, osMajor: -1 }).success).toBe(false);
    expect(deviceInputSchema.safeParse({ ...device, name: '' }).success).toBe(false);
    expect(deviceInputSchema.safeParse({ ...device, name: 'x'.repeat(41) }).success).toBe(false);
    expect(deviceInputSchema.safeParse({ ...device, id: 'no-uuid' }).success).toBe(false);
    expect(deviceInputSchema.safeParse({ formFactor: 'phone', os: 'ios' }).success).toBe(false);
  });
});

describe('legalInput (CA-49)', () => {
  it('exige las tres aceptaciones en true y las versiones', () => {
    expect(legalInputSchema.safeParse(legal).success).toBe(true);
    expect(legalInputSchema.safeParse({ ...legal, acceptTerms: false }).success).toBe(false);
    expect(legalInputSchema.safeParse({ ...legal, acceptPrivacy: false }).success).toBe(false);
    expect(legalInputSchema.safeParse({ ...legal, adult: false }).success).toBe(false);
    expect(legalInputSchema.safeParse({ ...legal, termsVersion: '' }).success).toBe(false);
    expect(legalInputSchema.safeParse({ acceptTerms: true, acceptPrivacy: true, adult: true }).success).toBe(false);
  });
});

describe('solicitudes de ingreso', () => {
  const base = { username: 'Ana', displayName: 'Ana', password: 'una-clave-larga', legal, device };

  it('setup y register normalizan el usuario y exigen su código', () => {
    expect(setupRequestSchema.parse({ ...base, setupCode: 'abc123' }).username).toBe('ana');
    expect(setupRequestSchema.safeParse(base).success).toBe(false);
    expect(registerRequestSchema.parse({ ...base, invitationCode: 'xyz' }).username).toBe('ana');
    expect(registerRequestSchema.safeParse({ ...base, invitationCode: 'xyz', password: 'corta' }).success).toBe(false);
    expect(registerRequestSchema.safeParse({ ...base, invitationCode: '' }).success).toBe(false);
  });

  it('login no aplica el largo mínimo de contraseña (no revela reglas) pero sí un máximo', () => {
    expect(loginRequestSchema.safeParse({ username: 'ana', password: 'x', device }).success).toBe(true);
    expect(loginRequestSchema.safeParse({ username: 'ana', password: '', device }).success).toBe(false);
    expect(loginRequestSchema.safeParse({ username: 'ana', password: 'x'.repeat(129), device }).success).toBe(false);
    expect(loginRequestSchema.safeParse({ username: 'ana', password: 'x' }).success).toBe(false);
  });
});

describe('respuestas y cuenta propia', () => {
  it('user y respuestas de sesión', () => {
    expect(userSchema.safeParse(user).success).toBe(true);
    expect(userSchema.safeParse({ ...user, role: 'admin' }).success).toBe(false);
    expect(authSessionResponseSchema.safeParse({ user, deviceId: ID_1 }).success).toBe(true);
    expect(authSessionResponseSchema.safeParse({ user }).success).toBe(false);
  });

  it('auth/status', () => {
    expect(
      authStatusResponseSchema.safeParse({ setupRequired: true, legal: { termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' } })
        .success,
    ).toBe(true);
  });

  it('healthz admite versión opcional', () => {
    expect(healthzResponseSchema.parse({ status: 'ok', version: '0.0.0' })).toEqual({ status: 'ok', version: '0.0.0' });
    expect(healthzResponseSchema.safeParse({ status: 'ok' }).success).toBe(true);
  });

  it('GET /me', () => {
    const me = {
      user,
      deviceId: ID_1,
      limits: { customExercises: 200, routines: 100, noteChars: 1000 },
      legal: { termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador', pending: false },
    };
    expect(meResponseSchema.safeParse(me).success).toBe(true);
    expect(meResponseSchema.safeParse({ ...me, limits: { customExercises: 200 } }).success).toBe(false);
  });

  it('PATCH /me, cambio de contraseña, aceptación legal y borrado', () => {
    expect(patchMeRequestSchema.safeParse({ displayName: 'Ana B' }).success).toBe(true);
    expect(patchMeRequestSchema.safeParse({ displayName: '' }).success).toBe(false);
    expect(patchMeResponseSchema.safeParse({ user }).success).toBe(true);
    expect(changePasswordRequestSchema.safeParse({ currentPassword: 'x', newPassword: 'a'.repeat(10) }).success).toBe(true);
    expect(changePasswordRequestSchema.safeParse({ currentPassword: 'x', newPassword: 'corta' }).success).toBe(false);
    expect(legalAcceptRequestSchema.safeParse({ termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' }).success).toBe(true);
    expect(deleteAccountRequestSchema.safeParse({ password: 'x' }).success).toBe(true);
    expect(deleteAccountRequestSchema.safeParse({}).success).toBe(false);
  });

  it('POST /auth/invitations/validate: pide el código y devuelve quién invita y la vigencia', () => {
    expect(validateInvitationRequestSchema.safeParse({ invitationCode: 'abc' }).success).toBe(true);
    expect(validateInvitationRequestSchema.safeParse({ invitationCode: '' }).success).toBe(false);
    expect(validateInvitationRequestSchema.safeParse({ invitationCode: 'a'.repeat(201) }).success).toBe(false);
    expect(validateInvitationResponseSchema.safeParse({ invitedBy: { displayName: 'Dueño' }, expiresAt: NOW }).success).toBe(true);
    expect(validateInvitationResponseSchema.safeParse({ invitedBy: { displayName: 'Dueño' } }).success).toBe(false);
    // No hay forma de que la respuesta devuelva el código ni datos de la cuenta.
    const parsed = validateInvitationResponseSchema.parse({ invitedBy: { displayName: 'D', username: 'x' }, expiresAt: NOW, code: 'zzz' });
    expect(parsed).toEqual({ invitedBy: { displayName: 'D' }, expiresAt: NOW });
  });
});

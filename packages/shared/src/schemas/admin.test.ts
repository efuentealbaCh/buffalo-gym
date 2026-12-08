import { describe, expect, it } from 'vitest';
import {
  adminSettingsResponseSchema,
  adminUserListResponseSchema,
  confirmPasswordRequestSchema,
  createInvitationRequestSchema,
  createInvitationResponseSchema,
  invitationListResponseSchema,
  patchAdminSettingsRequestSchema,
  patchAdminSettingsResponseSchema,
  resetPasswordResponseSchema,
} from './admin.ts';
import { ID_1, NOW } from './fixtures.ts';

describe('administración (dueño)', () => {
  it('GET /admin/users no lleva datos de entrenamiento', () => {
    const item = { id: ID_1, username: 'ana', displayName: 'Ana', role: 'member', status: 'active', createdAt: NOW, deviceCount: 2 };
    expect(adminUserListResponseSchema.safeParse([item]).success).toBe(true);
    expect(adminUserListResponseSchema.safeParse([{ ...item, status: 'banned' }]).success).toBe(false);
    expect(adminUserListResponseSchema.parse([{ ...item, workouts: 5 }])[0]).not.toHaveProperty('workouts');
  });

  it('GET /admin/settings y PATCH con maxAccounts de 1 a 50', () => {
    expect(
      adminSettingsResponseSchema.safeParse({
        maxAccounts: 10,
        activeAccounts: 3,
        pendingInvitations: 1,
        limits: { customExercises: 200, routines: 100, noteChars: 1000, pendingInvitations: 5 },
      }).success,
    ).toBe(true);
    expect(patchAdminSettingsRequestSchema.safeParse({ maxAccounts: 1 }).success).toBe(true);
    expect(patchAdminSettingsRequestSchema.safeParse({ maxAccounts: 50 }).success).toBe(true);
    expect(patchAdminSettingsRequestSchema.safeParse({ maxAccounts: 0 }).success).toBe(false);
    expect(patchAdminSettingsRequestSchema.safeParse({ maxAccounts: 51 }).success).toBe(false);
    expect(patchAdminSettingsRequestSchema.safeParse({ maxAccounts: 2.5 }).success).toBe(false);
    expect(patchAdminSettingsResponseSchema.safeParse({ maxAccounts: 12 }).success).toBe(true);
  });

  it('restablecer contraseña y confirmaciones con contraseña', () => {
    expect(resetPasswordResponseSchema.safeParse({ temporaryPassword: 'abc' }).success).toBe(true);
    expect(resetPasswordResponseSchema.safeParse({}).success).toBe(false);
    expect(confirmPasswordRequestSchema.safeParse({ password: 'x' }).success).toBe(true);
    expect(confirmPasswordRequestSchema.safeParse({ password: '' }).success).toBe(false);
    // POST /admin/users/:id/reset-password (S-07) reutiliza la reconfirmacion: sin `password` no hay restablecimiento
    expect(confirmPasswordRequestSchema.safeParse({}).success).toBe(false);
  });

  it('invitaciones: crear con {}, código una sola vez y estados', () => {
    expect(createInvitationRequestSchema.safeParse({}).success).toBe(true);
    expect(createInvitationResponseSchema.safeParse({ id: ID_1, code: 'abc', expiresAt: NOW }).success).toBe(true);
    const item = { id: ID_1, createdAt: NOW, expiresAt: NOW, status: 'used', usedBy: { displayName: 'Beto' } };
    expect(invitationListResponseSchema.safeParse([item, { ...item, status: 'pending', usedBy: null }]).success).toBe(true);
    expect(invitationListResponseSchema.safeParse([{ ...item, status: 'burnt' }]).success).toBe(false);
  });

  it('GET /invitations: el código va recortado (pista de pocos caracteres), nunca completo', () => {
    const item = { id: ID_1, createdAt: NOW, expiresAt: NOW, status: 'pending', usedBy: null };
    expect(invitationListResponseSchema.safeParse([{ ...item, codeHint: 'k3Qz' }]).success).toBe(true);
    expect(invitationListResponseSchema.safeParse([{ ...item, codeHint: null }]).success).toBe(true);
    expect(invitationListResponseSchema.safeParse([item]).success).toBe(true);
    expect(invitationListResponseSchema.safeParse([{ ...item, codeHint: 'a'.repeat(22) }]).success).toBe(false);
    expect(invitationListResponseSchema.safeParse([{ ...item, codeHint: '' }]).success).toBe(false);
  });
});

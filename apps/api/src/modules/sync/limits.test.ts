import type { ValidatedMutation } from '@app/shared';
import { describe, expect, it } from 'vitest';
import { limitDetailsFor, noteLimitViolation } from './limits.ts';
import { SyncReject } from './types.ts';

const limits = { customExercises: 200, routines: 100, noteChars: 10, pendingInvitations: 5 };
const ID = '3f2b8c1e-5a4d-4e6f-8a9b-1c2d3e4f5a6b';
const upsert = (entity: ValidatedMutation['entity'], data: Record<string, unknown>): ValidatedMutation => ({
  mutationId: ID,
  entity,
  op: 'upsert',
  id: ID,
  clientUpdatedAt: '2026-12-06T12:00:00.000Z',
  data,
});

describe('limite de notas (CA-48)', () => {
  it('cuenta caracteres, no unidades UTF-16', () => {
    expect(noteLimitViolation(upsert('exercisePref', { note: '😀'.repeat(10) }), limits)).toBeNull();
    expect(noteLimitViolation(upsert('exercisePref', { note: '😀'.repeat(11) }), limits)).toEqual({ limit: 'noteChars', max: 10 });
  });

  it('aplica a la nota de preferencias y a las notas de rutinas y sesiones; no a otras entidades', () => {
    const long = 'x'.repeat(11);
    expect(noteLimitViolation(upsert('routine', { notes: long }), limits)).not.toBeNull();
    expect(noteLimitViolation(upsert('workout', { notes: long }), limits)).not.toBeNull();
    expect(noteLimitViolation(upsert('customExercise', { notes: long }), limits)).toBeNull();
    expect(noteLimitViolation(upsert('exercisePref', { note: null }), limits)).toBeNull();
  });

  it('un borrado no tiene nota que validar', () => {
    const del: ValidatedMutation = { mutationId: ID, entity: 'routine', op: 'delete', id: ID, clientUpdatedAt: '2026-12-06T12:00:00.000Z' };
    expect(noteLimitViolation(del, limits)).toBeNull();
  });
});

describe('detalle de un LIMIT_EXCEEDED repetido', () => {
  it('la nota pesa mas que el contador de la entidad', () => {
    expect(limitDetailsFor(upsert('routine', { notes: 'x'.repeat(11) }), limits)).toEqual({ limit: 'noteChars', max: 10 });
    expect(limitDetailsFor(upsert('routine', { notes: null }), limits)).toEqual({ limit: 'routines', max: 100 });
    expect(limitDetailsFor(upsert('customExercise', {}), limits)).toEqual({ limit: 'customExercises', max: 200 });
    expect(limitDetailsFor(upsert('workoutSet', {}), limits)).toBeUndefined();
  });
});

describe('SyncReject', () => {
  it('lleva el codigo estable y el detalle', () => {
    const rejection = new SyncReject('LIMIT_EXCEEDED', { limit: 'routines', max: 1 });
    expect(rejection.code).toBe('LIMIT_EXCEEDED');
    expect(rejection.details).toEqual({ limit: 'routines', max: 1 });
  });
});

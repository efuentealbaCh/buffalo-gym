import { describe, expect, it } from 'vitest';
import { ID_1, ID_2, ID_3, NOW } from './fixtures.ts';
import {
  ackNoticesRequestSchema,
  compareConsistencyResponseSchema,
  compareExerciseResponseSchema,
  connectionListResponseSchema,
  createConnectionRequestSchema,
  MAX_HIDDEN_EXERCISES,
  putSharingRequestSchema,
  sharingLogResponseSchema,
} from './sharing.ts';

const mine = { records: true, consistency: false, hiddenExerciseIds: [ID_3] };

describe('connections', () => {
  const peer = { id: ID_2, displayName: 'Beto' };

  it('una conexión activa lleva mine y theirs; una pendiente no', () => {
    const active = { id: ID_1, peer, status: 'active', createdAt: NOW, acceptedAt: NOW, mine, theirs: { records: false, consistency: true } };
    const pending = { id: ID_3, peer, status: 'pending_incoming', createdAt: NOW };
    const notice = { id: 7, kind: 'connection_ended', peerDisplayName: null, at: NOW };
    expect(connectionListResponseSchema.safeParse({ connections: [active, pending], notices: [notice] }).success).toBe(true);
    expect(connectionListResponseSchema.safeParse({ connections: [{ ...pending, status: 'pending_outgoing' }], notices: [] }).success).toBe(true);
    expect(connectionListResponseSchema.safeParse({ connections: [{ ...pending, status: 'blocked' }], notices: [] }).success).toBe(false);
  });

  it('rechaza mine o theirs en una conexión que no está activa', () => {
    expect(connectionListResponseSchema.safeParse({ connections: [{ id: ID_1, peer, status: 'pending_outgoing', createdAt: NOW, mine }], notices: [] }).success).toBe(false);
    expect(connectionListResponseSchema.safeParse({ connections: [{ id: ID_1, peer, status: 'active', createdAt: NOW, acceptedAt: NOW }], notices: [] }).success).toBe(false);
  });

  it('theirs no expone ejercicios ocultos', () => {
    const list = connectionListResponseSchema.parse({
      connections: [{ id: ID_1, peer, status: 'active', createdAt: NOW, acceptedAt: NOW, mine, theirs: { records: true, consistency: true, hiddenExerciseIds: [ID_3] } }],
      notices: [],
    });
    expect(list.connections[0]?.theirs).toEqual({ records: true, consistency: true });
  });

  it('crear exige el nombre de usuario exacto', () => {
    expect(createConnectionRequestSchema.parse({ username: 'Beto' })).toEqual({ username: 'beto' });
    expect(createConnectionRequestSchema.safeParse({ username: 'a' }).success).toBe(false);
  });
});

describe('sharing', () => {
  it('reemplaza el estado completo con hasta 300 ejercicios ocultos', () => {
    expect(putSharingRequestSchema.safeParse(mine).success).toBe(true);
    const ids = (n: number) => Array.from({ length: n }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`);
    expect(putSharingRequestSchema.safeParse({ ...mine, hiddenExerciseIds: ids(MAX_HIDDEN_EXERCISES) }).success).toBe(true);
    expect(putSharingRequestSchema.safeParse({ ...mine, hiddenExerciseIds: ids(MAX_HIDDEN_EXERCISES + 1) }).success).toBe(false);
    expect(putSharingRequestSchema.safeParse({ records: true, consistency: true }).success).toBe(false);
    expect(putSharingRequestSchema.safeParse({ ...mine, hiddenExerciseIds: ['x'] }).success).toBe(false);
  });

  it('ack de avisos: ids numéricos enteros positivos', () => {
    expect(ackNoticesRequestSchema.safeParse({ ids: [1, 2] }).success).toBe(true);
    expect(ackNoticesRequestSchema.safeParse({ ids: ['a'] }).success).toBe(false);
    expect(ackNoticesRequestSchema.safeParse({ ids: [1.5] }).success).toBe(false);
  });
});

describe('compare', () => {
  const kg = { amount: 100, unit: 'kg' };

  it('ejercicio: yo y la otra persona, que puede no compartir', () => {
    const me = { bestWeight: { weight: kg, reps: 5 }, repsByWeight: [{ weight: kg, reps: 5 }] };
    const base = { exerciseId: ID_1, trackingType: 'weight_reps', me };
    expect(compareExerciseResponseSchema.safeParse({ ...base, peer: { shared: true, record: me } }).success).toBe(true);
    expect(compareExerciseResponseSchema.safeParse({ ...base, peer: { shared: false, record: null } }).success).toBe(true);
    expect(compareExerciseResponseSchema.safeParse({ ...base, me: null, peer: { shared: true, record: null } }).success).toBe(true);
  });

  it('un récord ajeno sin permiso no puede traer datos', () => {
    const record = { bestReps: 12 };
    expect(compareExerciseResponseSchema.safeParse({ exerciseId: ID_1, trackingType: 'reps', me: null, peer: { shared: false, record } }).success).toBe(false);
  });

  it('el resumen de récords no lleva fechas ni campos desconocidos (AQ-03)', () => {
    const parsed = compareExerciseResponseSchema.parse({
      exerciseId: ID_1,
      trackingType: 'reps',
      me: { bestReps: 12, achievedAt: NOW },
      peer: { shared: true, record: { bestReps: 10, achievedAt: NOW } },
    });
    expect(parsed.me).toEqual({ bestReps: 12 });
    expect(parsed.peer.record).toEqual({ bestReps: 10 });
  });

  it('repsByWeight admite hasta 10 pesos', () => {
    const entries = (n: number) => Array.from({ length: n }, (_, i) => ({ weight: { amount: 10 + i, unit: 'kg' }, reps: 3 }));
    const body = (n: number) => ({ exerciseId: ID_1, trackingType: 'weight_reps', me: { repsByWeight: entries(n) }, peer: { shared: false, record: null } });
    expect(compareExerciseResponseSchema.safeParse(body(10)).success).toBe(true);
    expect(compareExerciseResponseSchema.safeParse(body(11)).success).toBe(false);
  });

  it('constancia: 4 semanas, y peer null si no comparte', () => {
    const weeks = ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'].map((weekStart) => ({ weekStart, me: 2, peer: null }));
    expect(compareConsistencyResponseSchema.safeParse({ weeks, peerShared: false }).success).toBe(true);
    expect(compareConsistencyResponseSchema.safeParse({ weeks: weeks.map((w) => ({ ...w, peer: 3 })), peerShared: true }).success).toBe(true);
    expect(compareConsistencyResponseSchema.safeParse({ weeks: weeks.slice(1), peerShared: false }).success).toBe(false);
    expect(compareConsistencyResponseSchema.safeParse({ weeks: weeks.map((w) => ({ ...w, weekStart: 'lunes' })), peerShared: false }).success).toBe(false);
  });
});

describe('sharing log', () => {
  it('eventos con contraparte o null si se borró (CA-59)', () => {
    const entry = { event: 'grant_added', category: 'records', counterpart: { displayName: 'Beto' }, at: NOW };
    expect(sharingLogResponseSchema.safeParse([entry, { event: 'exercise_hidden', exerciseId: ID_1, counterpart: null, at: NOW }]).success).toBe(true);
    expect(sharingLogResponseSchema.safeParse([{ ...entry, event: 'otro' }]).success).toBe(false);
    expect(sharingLogResponseSchema.safeParse([{ ...entry, category: 'weight' }]).success).toBe(false);
  });
});

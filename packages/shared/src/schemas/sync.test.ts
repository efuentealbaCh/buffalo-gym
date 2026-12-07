import { describe, expect, it } from 'vitest';
import { ID_1, ID_2, ID_3, NOW } from './fixtures.ts';
import {
  MAX_PUSH_MUTATIONS,
  pullQuerySchema,
  pullResponseSchema,
  pushRequestSchema,
  pushResponseSchema,
  validateMutation,
} from './sync.ts';

const setData = { id: ID_1, workoutExerciseId: ID_2, position: 0, weight: { amount: 135, unit: 'lb' }, reps: 5 };
const mutation = { mutationId: ID_3, entity: 'workoutSet', op: 'upsert', id: ID_1, clientUpdatedAt: NOW, data: setData };

describe('push request', () => {
  it('acepta un lote y lo limita a 500 mutaciones', () => {
    expect(pushRequestSchema.safeParse({ mutations: [mutation] }).success).toBe(true);
    expect(pushRequestSchema.safeParse({ mutations: [] }).success).toBe(true);
    const many = (n: number) => ({ mutations: Array.from({ length: n }, () => mutation) });
    expect(pushRequestSchema.safeParse(many(MAX_PUSH_MUTATIONS)).success).toBe(true);
    expect(pushRequestSchema.safeParse(many(MAX_PUSH_MUTATIONS + 1)).success).toBe(false);
  });

  it('el sobre no valida `data`: una mutación mala no tumba el lote', () => {
    const bad = { ...mutation, data: { basura: true } };
    expect(pushRequestSchema.safeParse({ mutations: [bad, mutation] }).success).toBe(true);
  });

  it('rechaza entidad u operación desconocida e ids o fechas inválidos', () => {
    for (const patch of [{ entity: 'user' }, { op: 'patch' }, { id: 'x' }, { mutationId: 'x' }, { clientUpdatedAt: 'ayer' }]) {
      expect(pushRequestSchema.safeParse({ mutations: [{ ...mutation, ...patch }] }).success).toBe(false);
    }
  });
});

describe('validateMutation', () => {
  const parse = (m: unknown) => pushRequestSchema.parse({ mutations: [m] }).mutations[0]!;

  it('valida `data` según la entidad y aplica valores por defecto', () => {
    const result = validateMutation(parse(mutation));
    expect(result.ok).toBe(true);
    if (result.ok && result.mutation.op === 'upsert') {
      expect(result.mutation.data).toMatchObject({ isWarmup: false, durationS: null, doneAt: null });
    }
  });

  it('rechaza `data` inválida o un peso fuera de contrato (CA-66)', () => {
    expect(validateMutation(parse({ ...mutation, data: { ...setData, weight: { amount: 135.55, unit: 'lb' } } })).ok).toBe(false);
    expect(validateMutation(parse({ ...mutation, data: { ...setData, position: 100 } })).ok).toBe(false);
  });

  it('un upsert exige `data` y que su id coincida con el de la mutación', () => {
    const { data: _omit, ...withoutData } = mutation;
    expect(validateMutation(parse(withoutData)).ok).toBe(false);
    expect(validateMutation(parse({ ...mutation, id: ID_3 })).ok).toBe(false);
  });

  it('exercisePref usa exerciseId como id y userSettings no lleva id en `data`', () => {
    const pref = { mutationId: ID_3, entity: 'exercisePref', op: 'upsert', id: ID_1, clientUpdatedAt: NOW };
    expect(validateMutation(parse({ ...pref, data: { exerciseId: ID_1, exerciseSource: 'catalog', favorite: true } })).ok).toBe(true);
    expect(validateMutation(parse({ ...pref, data: { exerciseId: ID_2, exerciseSource: 'catalog' } })).ok).toBe(false);
    const settings = { ...pref, entity: 'userSettings', data: { weightUnit: 'lb', theme: 'light' } };
    expect(validateMutation(parse(settings)).ok).toBe(true);
  });

  it('un delete no necesita `data` y la ignora', () => {
    const del = { mutationId: ID_3, entity: 'routine', op: 'delete', id: ID_1, clientUpdatedAt: NOW };
    const result = validateMutation(parse(del));
    expect(result.ok).toBe(true);
    expect(validateMutation(parse({ ...del, data: { cualquier: 'cosa' } })).ok).toBe(true);
  });

  it('exercisePref y userSettings no se borran: quitar es un upsert con valores por defecto', () => {
    for (const entity of ['exercisePref', 'userSettings']) {
      const del = { mutationId: ID_3, entity, op: 'delete', id: ID_1, clientUpdatedAt: NOW };
      expect(validateMutation(parse(del))).toMatchObject({ ok: false });
    }
  });
});

describe('push response', () => {
  it('estados válidos y `code` solo con rejected', () => {
    const ok = (r: unknown) => pushResponseSchema.safeParse({ results: [r] }).success;
    expect(ok({ mutationId: ID_1, status: 'applied' })).toBe(true);
    expect(ok({ mutationId: ID_1, status: 'duplicate' })).toBe(true);
    expect(ok({ mutationId: ID_1, status: 'stale' })).toBe(true);
    expect(ok({ mutationId: ID_1, status: 'rejected', code: 'LIMIT_EXCEEDED', details: { limit: 'customExercises', max: 200 } })).toBe(true);
    expect(ok({ mutationId: ID_1, status: 'rejected' })).toBe(false);
    expect(ok({ mutationId: ID_1, status: 'rejected', code: 'FORBIDDEN' })).toBe(false);
    expect(ok({ mutationId: ID_1, status: 'applied', code: 'NOT_FOUND' })).toBe(false);
    expect(ok({ mutationId: ID_1, status: 'merged' })).toBe(false);
  });
});

describe('pull', () => {
  it('la consulta usa cursor 0 y límite 500 por defecto, y convierte textos', () => {
    expect(pullQuerySchema.parse({})).toEqual({ cursor: 0, limit: 500 });
    expect(pullQuerySchema.parse({ cursor: '1234', limit: '1000', pending: '3' })).toEqual({ cursor: 1234, limit: 1000, pending: 3 });
    expect(pullQuerySchema.parse({ pending: '100000' }).pending).toBe(100_000);
  });

  it('rechaza cursor negativo, límite fuera de 1..1000 y no enteros', () => {
    for (const q of [{ cursor: '-1' }, { limit: '0' }, { limit: '1001' }, { cursor: '1.5' }, { pending: '-2' }, { cursor: 'abc' }, { pending: '100001' }, { pending: '2147483648' }]) {
      expect(pullQuerySchema.safeParse(q).success).toBe(false);
    }
  });

  it('la respuesta lleva cambios, cursor, hasMore y catalogVersion', () => {
    const response = {
      changes: [
        { entity: 'workoutSet', id: ID_1, seq: 1234, deleted: false, data: setData },
        { entity: 'routine', id: ID_2, seq: 1235, deleted: true },
      ],
      cursor: 1235,
      hasMore: false,
      catalogVersion: 1,
    };
    expect(pullResponseSchema.safeParse(response).success).toBe(true);
  });

  it('catalogVersion 0 significa que aún no hay catálogo importado; no admite negativos', () => {
    const base = { changes: [], cursor: 0, hasMore: false };
    expect(pullResponseSchema.safeParse({ ...base, catalogVersion: 0 }).success).toBe(true);
    expect(pullResponseSchema.safeParse({ ...base, catalogVersion: -1 }).success).toBe(false);
  });

  it('un cambio vivo exige `data` válida y una lápida no', () => {
    const base = { cursor: 1, hasMore: false, catalogVersion: 1 };
    const one = (change: unknown) => pullResponseSchema.safeParse({ ...base, changes: [change] }).success;
    expect(one({ entity: 'workoutSet', id: ID_1, seq: 1, deleted: false })).toBe(false);
    expect(one({ entity: 'workoutSet', id: ID_1, seq: 1, deleted: false, data: { id: ID_1 } })).toBe(false);
    expect(one({ entity: 'workoutSet', id: ID_1, seq: 1, deleted: true })).toBe(true);
    expect(one({ entity: 'workoutSet', id: ID_1, seq: 0, deleted: true })).toBe(false);
  });
});

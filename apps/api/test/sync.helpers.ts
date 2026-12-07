import { randomUUID } from 'node:crypto';
import type { Sql } from '../src/db/client.ts';
import type { ApiResponse, Client } from './auth.helpers.ts';

export interface SeededCatalog {
  version: number;
  bench: string;
  squat: string;
  retired: string;
}

/** Catalogo minimo y ficticio: una fuente, dos ejercicios publicados y uno retirado con reemplazo. */
export async function seedCatalog(sql: Sql): Promise<SeededCatalog> {
  await sql`
    INSERT INTO catalog_sources (id, name, license_name, attribution_text, redistributable)
    VALUES ('own', 'Lista propia de Buffalo Gym', 'Apache-2.0', 'Nombres escritos para Buffalo Gym', true)`;
  const [v] = await sql<{ id: number }[]>`INSERT INTO catalog_versions (source_id, report) VALUES ('own', '{}') RETURNING id`;
  const version = v?.id as number;
  const insert = async (key: string, name: string, extra: { status?: string; replacedBy?: string | null } = {}) => {
    const [row] = await sql<{ id: string }[]>`
      INSERT INTO catalog_exercises (source_id, source_key, name, name_en, aliases, body_part, primary_muscle, secondary_muscles,
                                     equipment, tracking_type, is_core, status, replaced_by, version_id)
      VALUES ('own', ${key}, ${name}, ${key}, ARRAY['alias de ' || ${name}], 'chest', 'pectorals', ARRAY['triceps'],
              ARRAY['barbell','bench'], 'weight_reps', true, ${extra.status ?? 'published'}, ${extra.replacedBy ?? null}, ${version})
      RETURNING id`;
    return row?.id as string;
  };
  const bench = await insert('bench-press', 'Press de banca con barra');
  const squat = await insert('squat', 'Sentadilla con barra');
  const retired = await insert('old-press', 'Press antiguo', { status: 'retired', replacedBy: bench });
  return { version, bench, squat, retired };
}

export const uuid = (): string => randomUUID();

let mutationClock = 0;
/** Instante ISO estable y creciente para armar mutaciones. */
export function at(offsetSeconds = 0): string {
  return new Date(Date.UTC(2026, 11, 6, 12, 0, 0) + (mutationClock++ + offsetSeconds) * 1000).toISOString();
}

export interface Mutation {
  mutationId: string;
  entity: string;
  op: 'upsert' | 'delete';
  id: string;
  clientUpdatedAt: string;
  data?: unknown;
}

export function upsert(entity: string, id: string, data: unknown, clientUpdatedAt = at(), mutationId = uuid()): Mutation {
  return { mutationId, entity, op: 'upsert', id, clientUpdatedAt, data };
}

export function remove(entity: string, id: string, clientUpdatedAt = at(), mutationId = uuid()): Mutation {
  return { mutationId, entity, op: 'delete', id, clientUpdatedAt };
}

export const customExerciseData = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  name: 'Remo con mancuerna propio',
  bodyPart: 'back',
  primaryMuscle: 'lats',
  secondaryMuscles: [],
  equipment: ['dumbbell'],
  trackingType: 'weight_reps',
  ...over,
});

export const workoutData = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  routineId: null,
  routineName: null,
  startedAt: '2026-12-06T12:00:00.000Z',
  endedAt: null,
  status: 'active',
  notes: null,
  ...over,
});

export const workoutExerciseData = (id: string, workoutId: string, exerciseId: string, over: Record<string, unknown> = {}) => ({
  id,
  workoutId,
  position: 0,
  exerciseId,
  exerciseSource: 'catalog',
  exerciseName: 'Press de banca con barra',
  trackingType: 'weight_reps',
  restS: null,
  target: null,
  ...over,
});

export const workoutSetData = (id: string, workoutExerciseId: string, over: Record<string, unknown> = {}) => ({
  id,
  workoutExerciseId,
  position: 0,
  isWarmup: false,
  weight: { amount: 100, unit: 'kg' },
  reps: 5,
  durationS: null,
  distanceM: null,
  doneAt: '2026-12-06T12:05:00.000Z',
  ...over,
});

export const routineData = (id: string, items: unknown[] = [], over: Record<string, unknown> = {}) => ({
  id,
  name: 'Empuje',
  notes: null,
  position: 0,
  items,
  ...over,
});

export async function push(client: Client, mutations: Mutation[]): Promise<ApiResponse> {
  return client.post('/sync/push', { mutations });
}

/** Empuja y exige 200; devuelve los resultados en orden. */
export async function pushOk(client: Client, mutations: Mutation[]): Promise<{ mutationId: string; status: string; code?: string; details?: Record<string, any> }[]> {
  const res = await push(client, mutations);
  if (res.status !== 200) throw new Error(`push fallo: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.results;
}

export interface PulledChange {
  entity: string;
  id: string;
  seq: number;
  deleted: boolean;
  data?: any;
}

export async function pull(client: Client, query = ''): Promise<{ changes: PulledChange[]; cursor: number; hasMore: boolean; catalogVersion: number }> {
  const res = await client.get(`/sync/pull${query ? `?${query}` : ''}`);
  if (res.status !== 200) throw new Error(`pull fallo: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

/** Todo lo que el servidor tiene de la persona, como lo recibiria un dispositivo nuevo. */
export async function pullAll(client: Client): Promise<PulledChange[]> {
  const all: PulledChange[] = [];
  let cursor = 0;
  for (;;) {
    const page = await pull(client, `cursor=${cursor}&limit=1000`);
    all.push(...page.changes);
    cursor = page.cursor;
    if (!page.hasMore) return all;
  }
}

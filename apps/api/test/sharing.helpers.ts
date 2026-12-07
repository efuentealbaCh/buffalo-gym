import { expect } from 'vitest';
import type { Client } from './auth.helpers.ts';
import { pushOk, upsert, uuid, workoutData, workoutExerciseData, workoutSetData } from './sync.helpers.ts';

export const NOW = new Date('2026-12-07T00:00:00.000Z'); // domingo 6 de dic 21:00 en Santiago: semana del lunes 2026-11-30
export const RATE_OFF = { userPerMin: 100_000, ipPerMin: 100_000, authIpPerMin: 100_000 };

export async function userIdOf(client: Client): Promise<string> {
  return (await client.get('/me')).body.user.id as string;
}

/** `requester` pide conectar con `username` y la otra persona acepta. Devuelve el id de la conexion. */
export async function connect(requester: Client, addressee: Client, username: string): Promise<string> {
  const created = await requester.post('/connections', { username });
  expect(created.status).toBe(201);
  const id = created.body.connection.id as string;
  const accepted = await addressee.post(`/connections/${id}/accept`);
  expect(accepted.status).toBe(200);
  return id;
}

export interface SharingBody {
  records: boolean;
  consistency: boolean;
  hiddenExerciseIds: string[];
}

export async function share(client: Client, connectionId: string, body: Partial<SharingBody>) {
  const res = await client.request('PUT', `/connections/${connectionId}/sharing`, {
    body: { records: false, consistency: false, hiddenExerciseIds: [], ...body },
  });
  expect(res.status).toBe(200);
  return res.body as { mine: SharingBody };
}

export interface SetSeed {
  weight?: { amount: number; unit: 'kg' | 'lb' } | null;
  reps?: number | null;
  isWarmup?: boolean;
  done?: boolean;
  durationS?: number | null;
  distanceM?: number | null;
}

/** Una sesion con un ejercicio del catalogo y sus series, empujada por la API de sincronizacion. */
export async function seedWorkout(
  client: Client,
  opts: { exerciseId: string; startedAt: string; status?: 'active' | 'finished'; sets?: SetSeed[]; notes?: string | null; trackingType?: string; exerciseSource?: 'catalog' | 'custom'; exerciseName?: string },
): Promise<{ workoutId: string; workoutExerciseId: string; setIds: string[] }> {
  const workoutId = uuid();
  const workoutExerciseId = uuid();
  const status = opts.status ?? 'finished';
  const endedAt = status === 'finished' ? new Date(Date.parse(opts.startedAt) + 3_600_000).toISOString() : null;
  const sets = opts.sets ?? [];
  const setIds = sets.map(() => uuid());
  const results = await pushOk(client, [
    upsert('workout', workoutId, workoutData(workoutId, { startedAt: opts.startedAt, endedAt, status, notes: opts.notes ?? null })),
    upsert(
      'workoutExercise',
      workoutExerciseId,
      workoutExerciseData(workoutExerciseId, workoutId, opts.exerciseId, {
        trackingType: opts.trackingType ?? 'weight_reps',
        exerciseSource: opts.exerciseSource ?? 'catalog',
        ...(opts.exerciseName === undefined ? {} : { exerciseName: opts.exerciseName }),
      }),
    ),
    ...sets.map((s, i) =>
      upsert(
        'workoutSet',
        setIds[i] as string,
        workoutSetData(setIds[i] as string, workoutExerciseId, {
          position: i,
          isWarmup: s.isWarmup ?? false,
          weight: s.weight === undefined ? { amount: 100, unit: 'kg' } : s.weight,
          reps: s.reps === undefined ? 5 : s.reps,
          durationS: s.durationS ?? null,
          distanceM: s.distanceM ?? null,
          doneAt: s.done === false ? null : opts.startedAt,
        }),
      ),
    ),
  ]);
  // Una siembra que el servidor rechaza haria pasar las pruebas sin probar nada.
  expect(results.map((r) => r.status)).toEqual(results.map(() => 'applied'));
  return { workoutId, workoutExerciseId, setIds };
}

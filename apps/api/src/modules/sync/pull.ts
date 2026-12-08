import type { PullChange, PullQuery, PullResponse, SyncEntity } from '@app/shared';
import type { AccountDeps } from '../../auth/deps.ts';
import type { Queryable } from '../../auth/queryable.ts';
import type { SessionContext } from '../../auth/sessions.ts';
import { currentCatalogVersion } from '../catalog/service.ts';

/**
 * `seq` (bigint) llega como texto, con otro alias: con el mismo nombre, `ORDER BY seq` ordenaria por el
 * texto de la salida («1», «10», «2»...) y no por el numero de la columna.
 */
interface Base {
  seq_text: string;
  deleted: boolean;
}

type Row = Record<string, any>;

const iso = (value: Date | null): string | null => (value === null ? null : value.toISOString());

/** Una consulta por tabla: las filas del usuario con `seq > cursor`, en orden, hasta `take`. */
interface Reader {
  entity: SyncEntity;
  read: (tx: Queryable, userId: string, cursor: string, take: number) => Promise<(Base & Row)[]>;
  /** `id` de sincronizacion y `data` (solo de filas vivas), como en `ENTITY_DATA_SCHEMAS`. */
  shape: (row: Row) => { id: string; data: Record<string, unknown> };
}

const READERS: Reader[] = [
  {
    entity: 'customExercise',
    read: (tx, userId, cursor, take) => tx`
      SELECT id, seq::text AS seq_text, deleted_at IS NOT NULL AS deleted, name, body_part, primary_muscle, secondary_muscles, equipment, tracking_type
      FROM custom_exercises WHERE user_id = ${userId} AND seq > ${cursor} ORDER BY seq LIMIT ${take}`,
    shape: (r) => ({
      id: r.id,
      data: { id: r.id, name: r.name, bodyPart: r.body_part, primaryMuscle: r.primary_muscle, secondaryMuscles: r.secondary_muscles, equipment: r.equipment, trackingType: r.tracking_type },
    }),
  },
  {
    entity: 'exercisePref',
    read: (tx, userId, cursor, take) => tx`
      SELECT exercise_id, seq::text AS seq_text, deleted_at IS NOT NULL AS deleted, exercise_source, favorite, note, aliases
      FROM exercise_prefs WHERE user_id = ${userId} AND seq > ${cursor} ORDER BY seq LIMIT ${take}`,
    shape: (r) => ({
      id: r.exercise_id,
      data: { exerciseId: r.exercise_id, exerciseSource: r.exercise_source, favorite: r.favorite, note: r.note, aliases: r.aliases },
    }),
  },
  {
    entity: 'userSettings',
    read: (tx, userId, cursor, take) => tx`
      SELECT user_id, seq::text AS seq_text, deleted_at IS NOT NULL AS deleted, weight_unit, theme, equipment, my_gym_enabled
      FROM user_settings WHERE user_id = ${userId} AND seq > ${cursor} ORDER BY seq LIMIT ${take}`,
    shape: (r) => ({
      id: r.user_id,
      data: { weightUnit: r.weight_unit, theme: r.theme, equipment: r.equipment, myGymEnabled: r.my_gym_enabled },
    }),
  },
  {
    entity: 'routine',
    read: (tx, userId, cursor, take) => tx`
      SELECT id, seq::text AS seq_text, deleted_at IS NOT NULL AS deleted, name, notes, position, items
      FROM routines WHERE user_id = ${userId} AND seq > ${cursor} ORDER BY seq LIMIT ${take}`,
    shape: (r) => ({ id: r.id, data: { id: r.id, name: r.name, notes: r.notes, position: r.position, items: r.items } }),
  },
  {
    entity: 'workout',
    read: (tx, userId, cursor, take) => tx`
      SELECT id, seq::text AS seq_text, deleted_at IS NOT NULL AS deleted, routine_id, routine_name, started_at, ended_at, status, notes
      FROM workouts WHERE user_id = ${userId} AND seq > ${cursor} ORDER BY seq LIMIT ${take}`,
    shape: (r) => ({
      id: r.id,
      data: { id: r.id, routineId: r.routine_id, routineName: r.routine_name, startedAt: iso(r.started_at), endedAt: iso(r.ended_at), status: r.status, notes: r.notes },
    }),
  },
  {
    entity: 'workoutExercise',
    read: (tx, userId, cursor, take) => tx`
      SELECT id, seq::text AS seq_text, deleted_at IS NOT NULL AS deleted, workout_id, position, exercise_id, exercise_source, exercise_name, tracking_type, rest_s, target
      FROM workout_exercises WHERE user_id = ${userId} AND seq > ${cursor} ORDER BY seq LIMIT ${take}`,
    shape: (r) => ({
      id: r.id,
      data: {
        id: r.id, workoutId: r.workout_id, position: r.position, exerciseId: r.exercise_id, exerciseSource: r.exercise_source,
        exerciseName: r.exercise_name, trackingType: r.tracking_type, restS: r.rest_s, target: r.target,
      },
    }),
  },
  {
    entity: 'workoutSet',
    read: (tx, userId, cursor, take) => tx`
      SELECT id, seq::text AS seq_text, deleted_at IS NOT NULL AS deleted, workout_exercise_id, position, is_warmup, weight_value, weight_unit,
             reps, duration_s, distance_m, done_at
      FROM workout_sets WHERE user_id = ${userId} AND seq > ${cursor} ORDER BY seq LIMIT ${take}`,
    shape: (r) => ({
      id: r.id,
      data: {
        id: r.id, workoutExerciseId: r.workout_exercise_id, position: r.position, isWarmup: r.is_warmup,
        // El peso vuelve tal como se ingreso; el kg canonico lo calcula el cliente con `units.ts`.
        weight: r.weight_value === null ? null : { amount: Number(r.weight_value), unit: r.weight_unit },
        reps: r.reps, durationS: r.duration_s, distanceM: r.distance_m === null ? null : Number(r.distance_m), doneAt: iso(r.done_at),
      },
    }),
  },
];

/**
 * Un cursor mayor que el contador de la propia persona no puede ser legitimo (p. ej. se restauro un respaldo):
 * se lee desde 0. Solo informa de su propio contador (`user_sync_state`, ADR 0013), nunca del de los demas.
 */
async function effectiveCursor(tx: Queryable, userId: string, cursor: number): Promise<string> {
  const [state] = await tx<{ last_seq: string }[]>`SELECT last_seq::text FROM user_sync_state WHERE user_id = ${userId}`;
  const issued = state ? Number(state.last_seq) : 0;
  return String(cursor > issued ? 0 : cursor);
}

/**
 * `GET /sync/pull` (ADR 0006): las filas de la persona con `seq > cursor`, incluidas las lapidas. Se lee
 * todo en una sola transaccion con una sola instantanea: si no, un push que confirma entre dos tablas
 * podria dejar al cursor saltarse una fila para siempre.
 */
export async function pullChanges(deps: AccountDeps, session: SessionContext, query: PullQuery): Promise<PullResponse> {
  const { userId } = session;
  const take = query.limit + 1;
  const { merged, from } = await deps.sql.begin('isolation level repeatable read read only', async (tx) => {
    const from = await effectiveCursor(tx, userId, query.cursor);
    const perTable = await Promise.all(
      READERS.map(async (reader) => (await reader.read(tx, userId, from, take)).map((row) => ({ reader, row }))),
    );
    const merged = perTable.flat().sort((a, b) => Number(a.row.seq_text) - Number(b.row.seq_text)).slice(0, take);
    return { merged, from };
  });

  const hasMore = merged.length > query.limit;
  const page = merged.slice(0, query.limit);
  const changes: PullChange[] = page.map(({ reader, row }) => {
    const { id, data } = reader.shape(row);
    const seq = Number(row.seq_text);
    return row.deleted ? { entity: reader.entity, id, seq, deleted: true } : { entity: reader.entity, id, seq, deleted: false, data };
  });
  const last = changes.at(-1);

  // Estado de sincronizacion de ESTE dispositivo (CA-71): `pending` solo si el cliente lo informa.
  await deps.sql`
    UPDATE devices SET last_pull_at = ${deps.now()}, pending_count = COALESCE(${query.pending ?? null}::int, pending_count)
    WHERE id = ${session.deviceId} AND user_id = ${userId}`;

  return { changes, cursor: last ? last.seq : Number(from), hasMore, catalogVersion: await currentCatalogVersion(deps.sql) };
}

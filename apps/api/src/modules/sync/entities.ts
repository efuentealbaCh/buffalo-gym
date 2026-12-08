/**
 * Escritura de las 7 entidades propias (ADR 0006, I-3, I-8). Cada funcion corre dentro del savepoint
 * de su mutacion y bajo el candado del usuario; lanza `SyncReject` para rechazar sin abortar el lote.
 *
 * Reglas comunes:
 * - un id que ya existe y es de otra persona responde `NOT_FOUND` y no cambia nada (CA-06);
 * - una lapida gana a cualquier upsert posterior, y una edicion mas vieja que la guardada es `stale`;
 * - el upsert lleva la propiedad dentro del SQL (`WHERE t.user_id = $sesion`), no solo antes de el.
 */
import type {
  CustomExerciseData,
  ExercisePrefData,
  RoutineData,
  SyncEntity,
  UserSettingsData,
  ValidatedMutation,
  WorkoutData,
  WorkoutExerciseData,
  WorkoutSetData,
} from '@app/shared';
import type postgres from 'postgres';
import type { Queryable } from '../../auth/queryable.ts';
import { type ApplyOutcome, type SyncContext, SyncReject } from './types.ts';

type UpsertMutation = Extract<ValidatedMutation, { op: 'upsert' }>;
type DeleteMutation = Extract<ValidatedMutation, { op: 'delete' }>;

const TABLES: Record<SyncEntity, { table: string; idColumn: string; keyedByUser: boolean }> = {
  customExercise: { table: 'custom_exercises', idColumn: 'id', keyedByUser: false },
  // Su clave es (user_id, exercise_id) y la de ajustes es user_id: la propiedad va en la clave.
  exercisePref: { table: 'exercise_prefs', idColumn: 'exercise_id', keyedByUser: true },
  userSettings: { table: 'user_settings', idColumn: 'user_id', keyedByUser: true },
  routine: { table: 'routines', idColumn: 'id', keyedByUser: false },
  workout: { table: 'workouts', idColumn: 'id', keyedByUser: false },
  workoutExercise: { table: 'workout_exercises', idColumn: 'id', keyedByUser: false },
  workoutSet: { table: 'workout_sets', idColumn: 'id', keyedByUser: false },
};

interface Existing {
  user_id: string;
  deleted_at: Date | null;
  client_updated_at: Date;
}

/** Nombre de tabla o columna de las listas de arriba (constantes, nunca datos del cliente). */
const ident = (tx: Queryable, name: string) => (tx as postgres.Sql)(name);

async function lookup(ctx: SyncContext, entity: SyncEntity, id: string): Promise<Existing | undefined> {
  const { table, idColumn, keyedByUser } = TABLES[entity];
  const { tx, userId } = ctx;
  const rows = keyedByUser
    ? await tx<Existing[]>`
        SELECT user_id, deleted_at, client_updated_at FROM ${ident(tx, table)}
        WHERE user_id = ${userId} AND ${ident(tx, idColumn)} = ${id}`
    : await tx<Existing[]>`
        SELECT user_id, deleted_at, client_updated_at FROM ${ident(tx, table)}
        WHERE ${ident(tx, idColumn)} = ${id}`;
  return rows[0];
}

interface UpsertHooks {
  /** Chequeos previos a escribir (padre, referencias, limites). Devolver `stale` descarta sin escribir. */
  check?: (existing: Existing | undefined) => Promise<ApplyOutcome | undefined>;
  /** El `INSERT ... ON CONFLICT ... DO UPDATE ... WHERE`: devuelve cuantas filas escribio. */
  write: (at: Date) => Promise<number>;
}

async function upsertFlow(ctx: SyncContext, mutation: UpsertMutation, hooks: UpsertHooks): Promise<ApplyOutcome> {
  const at = new Date(mutation.clientUpdatedAt);
  const existing = await lookup(ctx, mutation.entity, mutation.id);
  if (existing) {
    if (existing.user_id !== ctx.userId) throw new SyncReject('NOT_FOUND');
    if (existing.deleted_at !== null) return 'stale';
    if (existing.client_updated_at.getTime() > at.getTime()) return 'stale';
  }
  if ((await hooks.check?.(existing)) === 'stale') return 'stale';
  if ((await hooks.write(at)) > 0) return 'applied';
  // El WHERE del upsert no dejo escribir: otra persona tomo el id a la vez, o la fila cambio de estado.
  const again = await lookup(ctx, mutation.entity, mutation.id);
  if (again && again.user_id !== ctx.userId) throw new SyncReject('NOT_FOUND');
  return 'stale';
}

async function assertUnderLimit(ctx: SyncContext, table: string, limit: 'customExercises' | 'routines'): Promise<void> {
  const max = ctx.limits[limit];
  const [row] = await ctx.tx<{ n: number }[]>`
    SELECT count(*)::int AS n FROM ${ident(ctx.tx, table)} WHERE user_id = ${ctx.userId} AND deleted_at IS NULL`;
  if ((row?.n ?? 0) >= max) throw new SyncReject('LIMIT_EXCEEDED', { limit, max });
}

/** Tope de volumen (S-03): cuenta lo vigente del padre y rechaza el hijo nuevo que lo pasaria. */
async function assertUnderVolume(ctx: SyncContext, count: Promise<{ n: number }[]>, limit: 'workouts' | 'exercisesPerWorkout' | 'setsPerExercise'): Promise<void> {
  const max = ctx.volume[limit];
  const [row] = await count;
  if ((row?.n ?? 0) >= max) throw new SyncReject('LIMIT_EXCEEDED', { limit, max });
}

/** I-8: un ejercicio del catalogo existente (publicado o retirado) o uno propio de la misma persona. */
async function assertExercisesExist(ctx: SyncContext, refs: { exerciseId: string; exerciseSource: 'catalog' | 'custom' }[]): Promise<void> {
  const idsOf = (source: 'catalog' | 'custom') => [...new Set(refs.filter((r) => r.exerciseSource === source).map((r) => r.exerciseId))];
  const catalogIds = idsOf('catalog');
  const customIds = idsOf('custom');
  if (catalogIds.length > 0) {
    const found = await ctx.tx`SELECT id FROM catalog_exercises WHERE id = ANY(${catalogIds}::uuid[])`;
    if (found.length !== catalogIds.length) throw new SyncReject('EXERCISE_NOT_FOUND');
  }
  if (customIds.length > 0) {
    const found = await ctx.tx`SELECT id FROM custom_exercises WHERE user_id = ${ctx.userId} AND id = ANY(${customIds}::uuid[])`;
    if (found.length !== customIds.length) throw new SyncReject('EXERCISE_NOT_FOUND');
  }
}

const json = (tx: Queryable, value: unknown) => (tx as postgres.Sql).json(value as postgres.JSONValue);

function applyCustomExercise(ctx: SyncContext, m: UpsertMutation): Promise<ApplyOutcome> {
  const d = m.data as unknown as CustomExerciseData;
  const { tx, userId } = ctx;
  return upsertFlow(ctx, m, {
    check: async (existing) => {
      if (!existing) await assertUnderLimit(ctx, 'custom_exercises', 'customExercises');
      return undefined;
    },
    write: async (at) =>
      (
        await tx`
          INSERT INTO custom_exercises (id, user_id, name, body_part, primary_muscle, secondary_muscles, equipment, tracking_type, client_updated_at)
          VALUES (${d.id}, ${userId}, ${d.name}, ${d.bodyPart}, ${d.primaryMuscle}, ${d.secondaryMuscles}, ${d.equipment}, ${d.trackingType}, ${at})
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name, body_part = EXCLUDED.body_part, primary_muscle = EXCLUDED.primary_muscle,
            secondary_muscles = EXCLUDED.secondary_muscles, equipment = EXCLUDED.equipment,
            tracking_type = EXCLUDED.tracking_type, client_updated_at = EXCLUDED.client_updated_at
          WHERE custom_exercises.user_id = ${userId} AND custom_exercises.deleted_at IS NULL
            AND custom_exercises.client_updated_at <= EXCLUDED.client_updated_at
          RETURNING id`
      ).length,
  });
}

function applyExercisePref(ctx: SyncContext, m: UpsertMutation): Promise<ApplyOutcome> {
  const d = m.data as unknown as ExercisePrefData;
  const { tx, userId } = ctx;
  return upsertFlow(ctx, m, {
    check: async () => {
      await assertExercisesExist(ctx, [d]);
      return undefined;
    },
    write: async (at) =>
      (
        await tx`
          INSERT INTO exercise_prefs (user_id, exercise_id, exercise_source, favorite, note, aliases, client_updated_at)
          VALUES (${userId}, ${d.exerciseId}, ${d.exerciseSource}, ${d.favorite}, ${d.note}, ${d.aliases}, ${at})
          ON CONFLICT (user_id, exercise_id) DO UPDATE SET
            exercise_source = EXCLUDED.exercise_source, favorite = EXCLUDED.favorite, note = EXCLUDED.note,
            aliases = EXCLUDED.aliases, client_updated_at = EXCLUDED.client_updated_at
          WHERE exercise_prefs.deleted_at IS NULL AND exercise_prefs.client_updated_at <= EXCLUDED.client_updated_at
          RETURNING exercise_id`
      ).length,
  });
}

function applyUserSettings(ctx: SyncContext, m: UpsertMutation): Promise<ApplyOutcome> {
  const d = m.data as unknown as UserSettingsData;
  const { tx, userId } = ctx;
  return upsertFlow(ctx, m, {
    write: async (at) =>
      (
        await tx`
          INSERT INTO user_settings (user_id, weight_unit, theme, equipment, my_gym_enabled, client_updated_at)
          VALUES (${userId}, ${d.weightUnit}, ${d.theme}, ${d.equipment}, ${d.myGymEnabled}, ${at})
          ON CONFLICT (user_id) DO UPDATE SET
            weight_unit = EXCLUDED.weight_unit, theme = EXCLUDED.theme, equipment = EXCLUDED.equipment,
            my_gym_enabled = EXCLUDED.my_gym_enabled, client_updated_at = EXCLUDED.client_updated_at
          WHERE user_settings.deleted_at IS NULL AND user_settings.client_updated_at <= EXCLUDED.client_updated_at
          RETURNING user_id`
      ).length,
  });
}

function applyRoutine(ctx: SyncContext, m: UpsertMutation): Promise<ApplyOutcome> {
  const d = m.data as unknown as RoutineData;
  const { tx, userId } = ctx;
  return upsertFlow(ctx, m, {
    check: async (existing) => {
      await assertExercisesExist(ctx, d.items);
      if (!existing) await assertUnderLimit(ctx, 'routines', 'routines');
      return undefined;
    },
    write: async (at) =>
      (
        await tx`
          INSERT INTO routines (id, user_id, name, notes, position, items, client_updated_at)
          VALUES (${d.id}, ${userId}, ${d.name}, ${d.notes}, ${d.position}, ${json(tx, d.items)}, ${at})
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name, notes = EXCLUDED.notes, position = EXCLUDED.position, items = EXCLUDED.items,
            client_updated_at = EXCLUDED.client_updated_at
          WHERE routines.user_id = ${userId} AND routines.deleted_at IS NULL AND routines.client_updated_at <= EXCLUDED.client_updated_at
          RETURNING id`
      ).length,
  });
}

function applyWorkout(ctx: SyncContext, m: UpsertMutation): Promise<ApplyOutcome> {
  const d = m.data as unknown as WorkoutData;
  const { tx, userId } = ctx;
  return upsertFlow(ctx, m, {
    check: async (existing) => {
      if (!existing) {
        await assertUnderVolume(ctx, tx<{ n: number }[]>`SELECT count(*)::int AS n FROM workouts WHERE user_id = ${userId} AND deleted_at IS NULL`, 'workouts');
      }
      return undefined;
    },
    write: async (at) =>
      (
        await tx`
          INSERT INTO workouts (id, user_id, routine_id, routine_name, started_at, ended_at, status, notes, client_updated_at)
          VALUES (${d.id}, ${userId}, ${d.routineId}, ${d.routineName}, ${d.startedAt}, ${d.endedAt}, ${d.status}, ${d.notes}, ${at})
          ON CONFLICT (id) DO UPDATE SET
            routine_id = EXCLUDED.routine_id, routine_name = EXCLUDED.routine_name, started_at = EXCLUDED.started_at,
            ended_at = EXCLUDED.ended_at, status = EXCLUDED.status, notes = EXCLUDED.notes,
            client_updated_at = EXCLUDED.client_updated_at
          WHERE workouts.user_id = ${userId} AND workouts.deleted_at IS NULL AND workouts.client_updated_at <= EXCLUDED.client_updated_at
          RETURNING id`
      ).length,
  });
}

/** El padre debe ser de la persona. Una lapida del padre deja al hijo `stale`: el borrado manda. */
async function checkParent(ctx: SyncContext, table: 'workouts' | 'workout_exercises', parentId: string): Promise<ApplyOutcome | undefined> {
  const [parent] = await ctx.tx<{ deleted_at: Date | null }[]>`
    SELECT deleted_at FROM ${ident(ctx.tx, table)} WHERE id = ${parentId} AND user_id = ${ctx.userId}`;
  if (!parent) throw new SyncReject('PARENT_NOT_FOUND');
  return parent.deleted_at === null ? undefined : 'stale';
}

/** Un hijo existente no cambia de padre. */
async function assertSameParent(ctx: SyncContext, table: 'workout_exercises' | 'workout_sets', column: 'workout_id' | 'workout_exercise_id', id: string, parentId: string): Promise<void> {
  const [row] = await ctx.tx<{ parent: string }[]>`
    SELECT ${ident(ctx.tx, column)} AS parent FROM ${ident(ctx.tx, table)} WHERE id = ${id} AND user_id = ${ctx.userId}`;
  if (row && row.parent !== parentId) throw new SyncReject('VALIDATION_FAILED');
}

function applyWorkoutExercise(ctx: SyncContext, m: UpsertMutation): Promise<ApplyOutcome> {
  const d = m.data as unknown as WorkoutExerciseData;
  const { tx, userId } = ctx;
  return upsertFlow(ctx, m, {
    check: async (existing) => {
      if (existing) await assertSameParent(ctx, 'workout_exercises', 'workout_id', d.id, d.workoutId);
      if ((await checkParent(ctx, 'workouts', d.workoutId)) === 'stale') return 'stale';
      await assertExercisesExist(ctx, [d]);
      if (!existing) {
        await assertUnderVolume(
          ctx,
          tx<{ n: number }[]>`SELECT count(*)::int AS n FROM workout_exercises WHERE user_id = ${userId} AND workout_id = ${d.workoutId} AND deleted_at IS NULL`,
          'exercisesPerWorkout',
        );
      }
      return undefined;
    },
    write: async (at) =>
      (
        await tx`
          INSERT INTO workout_exercises (id, user_id, workout_id, position, exercise_id, exercise_source, exercise_name, tracking_type, rest_s, target, client_updated_at)
          VALUES (${d.id}, ${userId}, ${d.workoutId}, ${d.position}, ${d.exerciseId}, ${d.exerciseSource}, ${d.exerciseName},
                  ${d.trackingType}, ${d.restS}, ${d.target === null ? null : json(tx, d.target)}, ${at})
          ON CONFLICT (id) DO UPDATE SET
            position = EXCLUDED.position, exercise_id = EXCLUDED.exercise_id, exercise_source = EXCLUDED.exercise_source,
            exercise_name = EXCLUDED.exercise_name, tracking_type = EXCLUDED.tracking_type, rest_s = EXCLUDED.rest_s,
            target = EXCLUDED.target, client_updated_at = EXCLUDED.client_updated_at
          WHERE workout_exercises.user_id = ${userId} AND workout_exercises.deleted_at IS NULL
            AND workout_exercises.client_updated_at <= EXCLUDED.client_updated_at
          RETURNING id`
      ).length,
  });
}

function applyWorkoutSet(ctx: SyncContext, m: UpsertMutation): Promise<ApplyOutcome> {
  const d = m.data as unknown as WorkoutSetData;
  const { tx, userId } = ctx;
  return upsertFlow(ctx, m, {
    check: async (existing) => {
      if (existing) await assertSameParent(ctx, 'workout_sets', 'workout_exercise_id', d.id, d.workoutExerciseId);
      if ((await checkParent(ctx, 'workout_exercises', d.workoutExerciseId)) === 'stale') return 'stale';
      if (!existing) {
        await assertUnderVolume(
          ctx,
          tx<{ n: number }[]>`SELECT count(*)::int AS n FROM workout_sets WHERE user_id = ${userId} AND workout_exercise_id = ${d.workoutExerciseId} AND deleted_at IS NULL`,
          'setsPerExercise',
        );
      }
      return undefined;
    },
    // El peso viaja como {amount, unit}; el kg canonico lo calcula la base (columna generada, ADR 0010).
    write: async (at) =>
      (
        await tx`
          INSERT INTO workout_sets (id, user_id, workout_exercise_id, position, is_warmup, weight_value, weight_unit, reps, duration_s, distance_m, done_at, client_updated_at)
          VALUES (${d.id}, ${userId}, ${d.workoutExerciseId}, ${d.position}, ${d.isWarmup}, ${d.weight?.amount ?? null}, ${d.weight?.unit ?? null},
                  ${d.reps}, ${d.durationS}, ${d.distanceM}, ${d.doneAt}, ${at})
          ON CONFLICT (id) DO UPDATE SET
            position = EXCLUDED.position, is_warmup = EXCLUDED.is_warmup, weight_value = EXCLUDED.weight_value,
            weight_unit = EXCLUDED.weight_unit, reps = EXCLUDED.reps, duration_s = EXCLUDED.duration_s,
            distance_m = EXCLUDED.distance_m, done_at = EXCLUDED.done_at, client_updated_at = EXCLUDED.client_updated_at
          WHERE workout_sets.user_id = ${userId} AND workout_sets.deleted_at IS NULL
            AND workout_sets.client_updated_at <= EXCLUDED.client_updated_at
          RETURNING id`
      ).length,
  });
}

/** Pone lapida a las series de uno o de todos los ejercicios de una sesion, y luego a los ejercicios. */
async function cascadeTombstones(ctx: SyncContext, m: DeleteMutation, at: Date): Promise<void> {
  const { tx, userId, now } = ctx;
  if (m.entity === 'workout') {
    await tx`
      UPDATE workout_sets SET deleted_at = ${now}, client_updated_at = GREATEST(client_updated_at, ${at})
      WHERE user_id = ${userId} AND deleted_at IS NULL
        AND workout_exercise_id IN (SELECT id FROM workout_exercises WHERE workout_id = ${m.id} AND user_id = ${userId})`;
    await tx`
      UPDATE workout_exercises SET deleted_at = ${now}, client_updated_at = GREATEST(client_updated_at, ${at})
      WHERE user_id = ${userId} AND workout_id = ${m.id} AND deleted_at IS NULL`;
  } else if (m.entity === 'workoutExercise') {
    await tx`
      UPDATE workout_sets SET deleted_at = ${now}, client_updated_at = GREATEST(client_updated_at, ${at})
      WHERE user_id = ${userId} AND workout_exercise_id = ${m.id} AND deleted_at IS NULL`;
  }
}

/** Una lapida siempre gana; borrar lo que no existe (o es ajeno) es `NOT_FOUND`; repetirla es `stale`. */
async function applyDelete(ctx: SyncContext, m: DeleteMutation): Promise<ApplyOutcome> {
  const existing = await lookup(ctx, m.entity, m.id);
  if (!existing || existing.user_id !== ctx.userId) throw new SyncReject('NOT_FOUND');
  if (existing.deleted_at !== null) return 'stale';
  const at = new Date(m.clientUpdatedAt);
  await cascadeTombstones(ctx, m, at);
  const { table, idColumn } = TABLES[m.entity];
  await ctx.tx`
    UPDATE ${ident(ctx.tx, table)} SET deleted_at = ${ctx.now}, client_updated_at = GREATEST(client_updated_at, ${at})
    WHERE user_id = ${ctx.userId} AND ${ident(ctx.tx, idColumn)} = ${m.id}`;
  return 'applied';
}

const UPSERTS: Record<SyncEntity, (ctx: SyncContext, m: UpsertMutation) => Promise<ApplyOutcome>> = {
  customExercise: applyCustomExercise,
  exercisePref: applyExercisePref,
  userSettings: applyUserSettings,
  routine: applyRoutine,
  workout: applyWorkout,
  workoutExercise: applyWorkoutExercise,
  workoutSet: applyWorkoutSet,
};

/** Aplica una mutacion ya validada con zod y con su reloj recortado. */
export function applyMutation(ctx: SyncContext, mutation: ValidatedMutation): Promise<ApplyOutcome> {
  // Los ajustes son una fila por persona: su id es el de la sesion, y no se borran.
  if (mutation.entity === 'userSettings') {
    if (mutation.id !== ctx.userId) throw new SyncReject('NOT_FOUND');
    if (mutation.op === 'delete') throw new SyncReject('VALIDATION_FAILED');
  }
  return mutation.op === 'delete' ? applyDelete(ctx, mutation) : UPSERTS[mutation.entity](ctx, mutation);
}

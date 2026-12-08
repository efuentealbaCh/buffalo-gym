/**
 * Escritura local (ADR 0006): cada acción escribe la fila y agrega su mutación al `outbox` en UNA transacción
 * de Dexie, con `mutationId` nuevo y `clientUpdatedAt` = ahora. Borrar una sesión o un ejercicio de sesión pone
 * lápida también a sus hijos. `exercisePref` y `userSettings` nunca se borran: «quitar» es un upsert con valores
 * por defecto (el servidor rechaza ese `delete` y aquí ni se encola).
 */
import {
  type CustomExerciseData,
  type ExercisePrefData,
  type RoutineData,
  type SyncEntity,
  type UserSettingsData,
  type WorkoutData,
  type WorkoutExerciseData,
  type WorkoutSetData,
  validateMutation,
} from '@app/shared';
import type { OutboxRow, UserDb } from './user-db.ts';

export interface WriteDeps {
  now: () => Date;
  uuid: () => string;
}

export const defaultWriteDeps: WriteDeps = { now: () => new Date(), uuid: () => crypto.randomUUID() };

interface DataByEntity {
  customExercise: CustomExerciseData;
  exercisePref: ExercisePrefData;
  userSettings: UserSettingsData;
  routine: RoutineData;
  workout: WorkoutData;
  workoutExercise: WorkoutExerciseData;
  workoutSet: WorkoutSetData;
}

export type WriteOp = {
  [E in SyncEntity]: { entity: E; op: 'upsert'; data: DataByEntity[E]; id?: string } | { entity: E; op: 'delete'; id: string };
}[SyncEntity];

/** `id` de sincronización de un upsert: `userSettings` lo recibe (el userId); `exercisePref`, su `exerciseId`. */
function upsertId(op: Extract<WriteOp, { op: 'upsert' }>): string {
  if (op.entity === 'userSettings') {
    if (!op.id) throw new Error('userSettings necesita el userId como id');
    return op.id;
  }
  return op.entity === 'exercisePref' ? op.data.exerciseId : op.data.id;
}

/** Transacción sobre todas las tablas que escribe `applyWrites`: leer-y-escribir una fila sin carreras (se anida con `applyWrites`). */
export function withWriteTx<T>(db: UserDb, work: () => Promise<T>): Promise<T> {
  return db.transaction(
    'rw',
    [db.customExercises, db.exercisePrefs, db.userSettings, db.routines, db.workouts, db.workoutExercises, db.workoutSets, db.outbox, db.syncState],
    work,
  );
}

export async function applyWrites(db: UserDb, deps: WriteDeps, ops: readonly WriteOp[]): Promise<void> {
  const clientUpdatedAt = deps.now().toISOString();

  await withWriteTx(db, async () => {
    const enqueue = async (entity: SyncEntity, op: 'upsert' | 'delete', id: string, data?: Record<string, unknown>) => {
      const row: OutboxRow = { mutationId: deps.uuid(), entity, op, id, clientUpdatedAt, ...(data ? { data } : {}) };
      const check = validateMutation({ mutationId: row.mutationId, entity, op, id, clientUpdatedAt, ...(data ? { data } : {}) });
      if (!check.ok) throw new Error(`Mutación inválida (${entity}): ${check.fieldErrors.join(', ')}`);
      await db.outbox.add(check.mutation.op === 'upsert' ? { ...row, data: check.mutation.data } : row);
      return check.mutation;
    };

    const removeSets = async (workoutExerciseIds: string[]) => {
      for (const workoutExerciseId of workoutExerciseIds) {
        const sets = await db.workoutSets.where('workoutExerciseId').equals(workoutExerciseId).primaryKeys();
        await db.workoutSets.bulkDelete(sets);
        for (const id of sets) await enqueue('workoutSet', 'delete', id);
      }
    };

    for (const op of ops) {
      if (op.op === 'upsert') {
        const id = upsertId(op);
        const mutation = await enqueue(op.entity, 'upsert', id, op.data as unknown as Record<string, unknown>);
        const data = (mutation.op === 'upsert' ? mutation.data : op.data) as never;
        switch (op.entity) {
          case 'customExercise': await db.customExercises.put(data); break;
          case 'exercisePref': await db.exercisePrefs.put(data); break;
          case 'userSettings': await db.userSettings.put({ ...(data as UserSettingsData), userId: id }); break;
          case 'routine': await db.routines.put(data); break;
          case 'workout': await db.workouts.put(data); break;
          case 'workoutExercise': await db.workoutExercises.put(data); break;
          case 'workoutSet': await db.workoutSets.put(data); break;
        }
        continue;
      }
      await enqueue(op.entity, 'delete', op.id);
      switch (op.entity) {
        case 'customExercise': await db.customExercises.delete(op.id); break;
        case 'exercisePref': await db.exercisePrefs.delete(op.id); break;
        case 'userSettings': await db.userSettings.delete(op.id); break;
        case 'routine': await db.routines.delete(op.id); break;
        case 'workout': {
          const children = await db.workoutExercises.where('workoutId').equals(op.id).primaryKeys();
          await db.workouts.delete(op.id);
          await db.workoutExercises.bulkDelete(children);
          for (const id of children) await enqueue('workoutExercise', 'delete', id);
          await removeSets(children);
          break;
        }
        case 'workoutExercise': {
          await db.workoutExercises.delete(op.id);
          await removeSets([op.id]);
          break;
        }
        case 'workoutSet': await db.workoutSets.delete(op.id); break;
      }
    }
  });
}

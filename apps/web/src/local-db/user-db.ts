/**
 * IndexedDB `bg-user-<userId>` (docs/architecture.md, «Modelo de datos (dispositivo)»): espejo de las 7 entidades
 * propias, `outbox` de mutaciones, `rejected`, `syncState` y `ui`. Se borra al cerrar sesión (16c).
 */
import type {
  CustomExerciseData,
  ExercisePrefData,
  RoutineData,
  SyncEntity,
  UserSettingsData,
  WorkoutData,
  WorkoutExerciseData,
  WorkoutSetData,
} from '@app/shared';
import Dexie, { type Table } from 'dexie';

/** `userSettings` se identifica por el `userId` (su id de sincronización). */
export type UserSettingsRow = UserSettingsData & { userId: string };

/** Mutación pendiente de enviar (ADR 0006). `seq` fija el orden de envío. */
export interface OutboxRow {
  seq?: number;
  mutationId: string;
  entity: SyncEntity;
  op: 'upsert' | 'delete';
  id: string;
  clientUpdatedAt: string;
  data?: Record<string, unknown>;
}

/** Mutación que el servidor rechazó: se muestra con su motivo, nunca se pierde en silencio. */
export interface RejectedRow {
  mutationId: string;
  entity: SyncEntity;
  id: string;
  code: string;
  /** Por ejemplo `{limit: 'customExercises', max: 200}` con `LIMIT_EXCEEDED`. */
  details?: Record<string, unknown>;
  at: string;
}

export interface KeyValueRow {
  key: string;
  value: unknown;
}

export class UserDb extends Dexie {
  customExercises!: Table<CustomExerciseData, string>;
  exercisePrefs!: Table<ExercisePrefData, string>;
  userSettings!: Table<UserSettingsRow, string>;
  routines!: Table<RoutineData, string>;
  workouts!: Table<WorkoutData, string>;
  workoutExercises!: Table<WorkoutExerciseData, string>;
  workoutSets!: Table<WorkoutSetData, string>;
  outbox!: Table<OutboxRow, number>;
  rejected!: Table<RejectedRow, string>;
  syncState!: Table<KeyValueRow, string>;
  ui!: Table<KeyValueRow, string>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      customExercises: 'id',
      exercisePrefs: 'exerciseId',
      userSettings: 'userId',
      routines: 'id, position',
      workouts: 'id, status, startedAt',
      workoutExercises: 'id, workoutId, exerciseId',
      workoutSets: 'id, workoutExerciseId',
      outbox: '++seq, mutationId, id',
      rejected: 'mutationId',
      syncState: 'key',
      ui: 'key',
    });
  }
}

export function userDbName(userId: string): string {
  return `bg-user-${userId}`;
}

const open = new Map<string, UserDb>();

/** Una sola conexión por usuario en la pestaña. */
export function openUserDb(userId: string): UserDb {
  const name = userDbName(userId);
  let db = open.get(name);
  if (!db) {
    db = new UserDb(name);
    open.set(name, db);
  }
  return db;
}

/** Borra la base del usuario (cerrar sesión o borrar la cuenta; lo usa 16c). */
export async function deleteUserDb(userId: string): Promise<void> {
  const name = userDbName(userId);
  open.get(name)?.close();
  open.delete(name);
  await Dexie.delete(name);
}

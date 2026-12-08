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
  /** Lo que se intentó guardar (un upsert); sin él el rechazo no se podría exportar ni recuperar a mano. */
  data?: Record<string, unknown>;
  at: string;
}

export interface KeyValueRow {
  key: string;
  value: unknown;
}

const open = new Map<string, UserDb>();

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
    // Otra pestaña borra o actualiza esta base (cerró sesión, cambió de cuenta): se cierra y NO se reabre sola.
    // Dexie por defecto la reabriría en la siguiente consulta y crearía una base vacía de la cuenta anterior.
    // Este suscriptor corre antes que el de Dexie; `false` corta la cadena.
    this.on('versionchange', () => {
      this.close({ disableAutoOpen: true });
      if (open.get(name) === this) open.delete(name);
      for (const listener of closedListeners) listener(name);
      return false;
    });
  }
}

type ClosedListener = (dbName: string) => void;
const closedListeners = new Set<ClosedListener>();

/** Avisa cuando otra pestaña obliga a cerrar una base de usuario (sin reapertura automática). */
export function onUserDbClosed(listener: ClosedListener): () => void {
  closedListeners.add(listener);
  return () => closedListeners.delete(listener);
}

export function userDbName(userId: string): string {
  return `bg-user-${userId}`;
}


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
  open.get(name)?.close({ disableAutoOpen: true });
  open.delete(name);
  await Dexie.delete(name);
}

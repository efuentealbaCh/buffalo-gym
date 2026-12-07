/** Historial y progreso básico, todo desde IndexedDB y sin red (HU-11, CA-34, CA-35). */
import {
  type RecordSummary,
  type TrackingType,
  type WorkoutExerciseData,
  type WorkoutSetData,
  formatWeight,
  summarizeRecords,
  toNanoKg,
} from '@app/shared';
import { formatCount } from '../../i18n/format.ts';
import { t } from '../../i18n/index.ts';
import type { UserDb } from '../../local-db/user-db.ts';
import { type WriteDeps, applyWrites } from '../../local-db/writes.ts';

export interface SessionSummary {
  id: string;
  /** Nombre de la rutina; `null` = entreno libre. */
  title: string | null;
  startedAt: string;
  minutes: number;
  exercises: number;
  /** Series hechas (sin calentamientos). */
  sets: number;
  /** Peso × repeticiones en nanokilogramos (ADR 0010). */
  volumeNano: number;
}

const isWork = (set: WorkoutSetData) => set.doneAt !== null && !set.isWarmup;

export async function listFinishedSessions(db: UserDb): Promise<SessionSummary[]> {
  const workouts = await db.workouts.where('status').equals('finished').toArray();
  const result: SessionSummary[] = [];
  for (const workout of workouts) {
    const exercises = await db.workoutExercises.where('workoutId').equals(workout.id).toArray();
    let sets = 0;
    let volumeNano = 0;
    for (const exercise of exercises) {
      for (const set of (await db.workoutSets.where('workoutExerciseId').equals(exercise.id).toArray()).filter(isWork)) {
        sets += 1;
        if (set.weight && set.reps) volumeNano += toNanoKg(set.weight) * set.reps;
      }
    }
    const end = workout.endedAt ? Date.parse(workout.endedAt) : Date.parse(workout.startedAt);
    result.push({
      id: workout.id,
      title: workout.routineName,
      startedAt: workout.startedAt,
      minutes: Math.max(1, Math.round((end - Date.parse(workout.startedAt)) / 60_000)),
      exercises: exercises.length,
      sets,
      volumeNano,
    });
  }
  return result.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
}

export interface ExerciseRecord {
  exerciseId: string;
  exerciseSource: WorkoutExerciseData['exerciseSource'];
  name: string;
  trackingType: TrackingType;
  /** Fin de la última sesión terminada con este ejercicio. */
  lastDoneAt: string;
  records: RecordSummary;
}

/** Récords por ejercicio sobre las sesiones terminadas; los calentamientos y las series sin hacer no cuentan. */
export async function exerciseRecords(db: UserDb): Promise<ExerciseRecord[]> {
  const workouts = new Map((await db.workouts.where('status').equals('finished').toArray()).map((w) => [w.id, w]));
  const entries = await db.workoutExercises.toArray();
  const byExercise = new Map<string, { entry: WorkoutExerciseData; sets: WorkoutSetData[]; last: string }>();
  for (const entry of entries) {
    const workout = workouts.get(entry.workoutId);
    if (!workout) continue;
    const sets = await db.workoutSets.where('workoutExerciseId').equals(entry.id).toArray();
    const when = workout.endedAt ?? workout.startedAt;
    const known = byExercise.get(entry.exerciseId);
    if (known) {
      known.sets.push(...sets);
      if (when > known.last) {
        known.last = when;
        known.entry = entry;
      }
    } else byExercise.set(entry.exerciseId, { entry, sets: [...sets], last: when });
  }
  const result: ExerciseRecord[] = [];
  for (const { entry, sets, last } of byExercise.values()) {
    if (!sets.some(isWork)) continue;
    const records = summarizeRecords(entry.trackingType, sets);
    if (Object.keys(records).length === 0) continue;
    result.push({ exerciseId: entry.exerciseId, exerciseSource: entry.exerciseSource, name: entry.exerciseName, trackingType: entry.trackingType, lastDoneAt: last, records });
  }
  return result.sort((a, b) => (a.lastDoneAt < b.lastDoneAt ? 1 : a.lastDoneAt > b.lastDoneAt ? -1 : a.name.localeCompare(b.name, 'es')));
}

/** El récord principal de un ejercicio como texto, con el peso en la unidad del usuario. */
export function formatRecord(type: TrackingType, records: RecordSummary, unit: 'kg' | 'lb'): string {
  if (records.bestWeight) return `${formatWeight(toNanoKg(records.bestWeight.weight), unit).replace('.', ',')} ${unit} × ${records.bestWeight.reps}`;
  if (type === 'distance_time' && records.bestDistanceM !== undefined) {
    const distance = `${String(records.bestDistanceM).replace('.', ',')} m`;
    return records.bestDurationS === undefined ? distance : `${distance} · ${records.bestDurationS} s`;
  }
  if (records.bestReps !== undefined) return t('history.record.reps', { n: records.bestReps });
  if (records.bestDurationS !== undefined) return `${records.bestDurationS} s`;
  return '—';
}

export function volumeText(volumeNano: number, unit: 'kg' | 'lb'): string {
  return formatCount(Number(formatWeight(volumeNano, unit).split(',')[0]));
}

/** Borra una sesión terminada: lápida de la sesión y, en la misma transacción, de sus ejercicios y series. */
export function deleteSession(db: UserDb, deps: WriteDeps, workoutId: string): Promise<void> {
  return applyWrites(db, deps, [{ entity: 'workout', op: 'delete', id: workoutId }]);
}

/**
 * Exportar mis datos (CA-36, ADR 0006 y 0010): JSON con todo lo propio de IndexedDB y CSV de series.
 * El peso va como se ingresó y como kg exacto en texto (`formatExactKg`); nunca con `toFixed`.
 */
import type { Device, WorkoutExerciseData, WorkoutSetData } from '@app/shared';
import { formatExactKg, toNanoKg } from '@app/shared';
import type { UserDb } from '../../local-db/user-db.ts';

type SharingLogEntry = { event: string; category?: string; exerciseId?: string; counterpart: { displayName: string } | null; at: string };

export interface ExportInput {
  db: UserDb;
  user: { username: string; displayName: string };
  now: Date;
  /** Lo que solo existe en el servidor. `null` = sin conexión o falló: se avisa en el archivo. */
  remote: { sharingLog: SharingLogEntry[]; devices: Device[] } | null;
}

export interface ExportFiles {
  json: string;
  csv: string;
  jsonName: string;
  csvName: string;
}

const dayInChile = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' });

/** Una celda CSV (RFC 4180). Un texto que empieza con `= + - @` se neutraliza para que una hoja de cálculo no lo ejecute. */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const kgText = (set: WorkoutSetData) => (set.weight ? formatExactKg(toNanoKg(set.weight)) : null);

const CSV_HEADER = ['fecha', 'sesion', 'ejercicio', 'serie', 'calentamiento', 'hecha', 'peso_ingresado', 'unidad', 'peso_kg', 'repeticiones', 'duracion_s', 'distancia_m'];

export async function buildExport({ db, user, now, remote }: ExportInput): Promise<ExportFiles> {
  const [settingsRow, customExercises, exercisePrefs, routines, workouts, workoutExercises, workoutSets, outbox, rejected] = await Promise.all([
    db.userSettings.toCollection().first(),
    db.customExercises.toArray(),
    db.exercisePrefs.toArray(),
    db.routines.orderBy('position').toArray(),
    db.workouts.orderBy('startedAt').toArray(),
    db.workoutExercises.toArray(),
    db.workoutSets.toArray(),
    db.outbox.count(),
    db.rejected.toArray(),
  ]);
  const { userId: _userId, ...settings } = settingsRow ?? { userId: '', weightUnit: 'kg' as const, theme: 'dark' as const, equipment: [], myGymEnabled: false };

  const setsByExercise = new Map<string, WorkoutSetData[]>();
  for (const set of workoutSets) setsByExercise.set(set.workoutExerciseId, [...(setsByExercise.get(set.workoutExerciseId) ?? []), set]);
  const exercisesByWorkout = new Map<string, WorkoutExerciseData[]>();
  for (const exercise of workoutExercises) exercisesByWorkout.set(exercise.workoutId, [...(exercisesByWorkout.get(exercise.workoutId) ?? []), exercise]);

  const csvRows: string[] = [CSV_HEADER.join(',')];
  const workoutsOut = workouts.map((workout) => ({
    ...workout,
    exercises: (exercisesByWorkout.get(workout.id) ?? [])
      .sort((a, b) => a.position - b.position)
      .map((exercise) => ({
        ...exercise,
        sets: (setsByExercise.get(exercise.id) ?? [])
          .sort((a, b) => a.position - b.position)
          .map((set) => {
            csvRows.push(
              [
                workout.startedAt,
                workout.routineName,
                exercise.exerciseName,
                set.position + 1,
                set.isWarmup ? 'si' : 'no',
                set.doneAt ? 'si' : 'no',
                set.weight?.amount,
                set.weight?.unit,
                kgText(set),
                set.reps,
                set.durationS,
                set.distanceM,
              ]
                .map(csvCell)
                .join(','),
            );
            return { ...set, weightEntered: set.weight, weightKg: kgText(set) };
          }),
      })),
  }));

  const notIncluded = remote ? [] : ['sharingLog', 'devices'];
  const json = JSON.stringify(
    {
      app: 'Buffalo Gym',
      format: 1,
      exportedAt: now.toISOString(),
      user,
      preferredUnit: settings.weightUnit,
      settings,
      customExercises,
      exercisePrefs,
      routines,
      workouts: workoutsOut,
      pendingChanges: outbox,
      rejectedChanges: rejected,
      sharingLog: remote?.sharingLog ?? null,
      devices: remote?.devices ?? null,
      notIncluded,
    },
    null,
    2,
  );
  const day = dayInChile.format(now);
  return { json, csv: `${csvRows.join('\r\n')}\r\n`, jsonName: `buffalo-gym-${day}.json`, csvName: `buffalo-gym-series-${day}.csv` };
}

/** Descarga un archivo generado en el dispositivo; no sale nada a la red. */
export function downloadFile(name: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

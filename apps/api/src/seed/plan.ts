/**
 * Datos de la demo (`pnpm seed:demo`): funciones puras y deterministas que arman, por cuenta, las mutaciones
 * de sincronizacion (las mismas que empuja un dispositivo) con unas 16 semanas de entrenamientos. No hay
 * azar: lo "irregular" sale de un hash de la clave, asi dos corridas dan exactamente lo mismo.
 *
 * Todo es ficticio. Los ids derivan de `demoId` por indice (cuenta, sesion, ejercicio, serie), no por fecha.
 */
import { createHash } from 'node:crypto';
import type { MutationEnvelope } from '@app/shared';
import { demoId } from './ids.ts';

export const DEMO_WEEKS = 16;
/** Semana (desde 0) con descarga: pesos al 90 % y sin avanzar la progresion. */
const DELOAD_WEEK = 7;
const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;
/** 21:00 UTC son las 17-18 h en Santiago: la sesion cae el mismo dia local todo el ano. */
const SESSION_HOUR_UTC = 21;
const MINUTES_PER_SET = 3;
const REPS_LOW = 8;
const REPS_HIGH = 10;

export interface CatalogExercise {
  id: string;
  slug: string;
  name: string;
  trackingType: string;
}

type WeightUnit = 'kg' | 'lb';

/** `ref` es el slug del catalogo (`barbell-bench-press`) o `custom:<clave>` para el ejercicio propio de la cuenta. */
interface LiftDef {
  ref: string;
  /** Peso de partida en la unidad de la cuenta. */
  start: number;
  /** Salto de peso al progresar y paso de redondeo. */
  step: number;
  sets: number;
  warmup?: boolean;
  restS: number;
}

interface DayDef {
  name: string;
  /** Si existe, la sesion se registra como hecha desde esa rutina. */
  routineKey?: string;
  routineNotes?: string;
  lifts: LiftDef[];
}

interface PrefDef {
  ref: string;
  favorite: boolean;
  note?: string;
  aliases?: string[];
}

interface CustomDef {
  key: string;
  name: string;
  bodyPart: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string[];
}

export interface DemoAccount {
  key: 'ana' | 'bruno' | 'carla';
  id: string;
  username: string;
  displayName: string;
  unit: WeightUnit;
  theme: 'dark' | 'light' | 'system';
  gymEquipment: string[];
  /** Dias de la semana (0 = lunes) en que entrena la semana `week` (0..15): 3 o 4. */
  weekDays: (week: number) => number[];
  days: DayDef[];
  custom?: CustomDef;
  prefs: PrefDef[];
}

const lift = (ref: string, start: number, step: number, sets: number, restS: number, warmup = false): LiftDef => ({ ref, start, step, sets, restS, warmup });

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    key: 'ana',
    id: demoId('user:ana'),
    username: 'demo.ana',
    displayName: 'Ana Demo',
    unit: 'kg',
    theme: 'dark',
    gymEquipment: ['barbell', 'dumbbell', 'bench', 'incline_bench', 'rack', 'cable', 'machine'],
    weekDays: (week) => (week % 2 === 0 ? [0, 1, 3, 5] : [0, 2, 4]),
    days: [
      {
        name: 'Empuje',
        routineKey: 'empuje',
        routineNotes: 'Pecho, hombros y tríceps. Calentar bien el hombro antes del press.',
        lifts: [
          lift('barbell-bench-press', 50, 2.5, 3, 120, true),
          lift('barbell-overhead-press', 30, 2.5, 3, 120),
          lift('incline-dumbbell-press', 16, 2, 3, 90),
          lift('dumbbell-lateral-raise', 6, 1, 3, 60),
        ],
      },
      {
        name: 'Tirón',
        routineKey: 'tiron',
        routineNotes: 'Espalda y bíceps. El peso muerto va primero.',
        lifts: [
          lift('conventional-deadlift', 70, 5, 3, 180, true),
          lift('barbell-row', 45, 2.5, 3, 120),
          lift('custom:remo-banco', 14, 2, 3, 90),
          lift('lat-pulldown', 40, 2.5, 3, 90),
          lift('dumbbell-curl', 10, 2, 3, 60),
        ],
      },
      {
        name: 'Pierna',
        routineKey: 'pierna',
        routineNotes: 'Sentadilla pesada y accesorios. Descansar bien entre series.',
        lifts: [
          lift('barbell-back-squat', 60, 2.5, 4, 150, true),
          lift('romanian-deadlift', 50, 2.5, 3, 120),
          lift('leg-press', 100, 5, 3, 120),
          lift('barbell-hip-thrust', 60, 5, 3, 90),
        ],
      },
    ],
    custom: {
      key: 'remo-banco',
      name: 'Remo con mancuerna apoyado en banco (propio)',
      bodyPart: 'back',
      primaryMuscle: 'lats',
      secondaryMuscles: ['biceps', 'rear_delts'],
      equipment: ['dumbbell', 'incline_bench'],
    },
    prefs: [
      { ref: 'barbell-bench-press', favorite: true, note: 'Pausa de un segundo en el pecho. Agarre un poco más ancho que los hombros.', aliases: ['banca de Ana'] },
      { ref: 'barbell-back-squat', favorite: true, note: 'Bajar hasta paralelo; cinturón solo desde las series pesadas.', aliases: ['sentadilla pesada'] },
      { ref: 'custom:remo-banco', favorite: true, aliases: ['remo banco'] },
      { ref: 'conventional-deadlift', favorite: false, note: 'Espalda neutra; subir las barras sin tirón brusco.' },
    ],
  },
  {
    key: 'bruno',
    id: demoId('user:bruno'),
    username: 'demo.bruno',
    displayName: 'Bruno Demo',
    unit: 'kg',
    theme: 'light',
    gymEquipment: [],
    weekDays: () => [0, 1, 3, 4],
    days: [
      {
        name: 'Torso',
        lifts: [
          lift('barbell-bench-press', 60, 2.5, 3, 120, true),
          lift('lat-pulldown', 50, 2.5, 3, 90),
          lift('dumbbell-shoulder-press', 20, 2, 3, 90),
          lift('dumbbell-curl', 12, 1, 3, 60),
        ],
      },
      {
        name: 'Pierna',
        lifts: [
          lift('barbell-back-squat', 80, 2.5, 4, 150, true),
          lift('romanian-deadlift', 70, 2.5, 3, 120),
          lift('leg-press', 140, 5, 3, 120),
          lift('lying-leg-curl', 35, 2.5, 3, 90),
        ],
      },
    ],
    prefs: [
      { ref: 'barbell-back-squat', favorite: true },
      { ref: 'leg-press', favorite: false, aliases: ['prensa'] },
    ],
  },
  {
    key: 'carla',
    id: demoId('user:carla'),
    username: 'demo.carla',
    displayName: 'Carla Demo',
    unit: 'lb',
    theme: 'system',
    gymEquipment: [],
    weekDays: () => [0, 2, 4],
    days: [
      {
        name: 'Cuerpo completo A',
        lifts: [
          lift('goblet-squat', 20, 2.5, 3, 90),
          lift('dumbbell-bench-press', 15, 2.5, 3, 90),
          lift('seated-cable-row', 50, 2.5, 3, 90),
        ],
      },
      {
        name: 'Cuerpo completo B',
        lifts: [
          lift('barbell-hip-thrust', 65, 10, 3, 90),
          lift('lat-pulldown', 60, 2.5, 3, 90),
          lift('dumbbell-shoulder-press', 12.5, 2.5, 3, 90),
        ],
      },
    ],
    prefs: [{ ref: 'goblet-squat', favorite: true, aliases: ['sentadilla copa'] }],
  },
];

/** Conexion de la demo: Ana y Bruno comparten records y constancia; Ana oculta un ejercicio del catalogo. */
export const DEMO_CONNECTION = { requester: 'ana', addressee: 'bruno', hiddenByRequesterSlug: 'conventional-deadlift' } as const;

/** Todos los ejercicios del catalogo que usa la demo (por `source_key`). */
export const CATALOG_SLUGS: readonly string[] = [
  ...new Set([
    ...DEMO_ACCOUNTS.flatMap((a) => [...a.days.flatMap((d) => d.lifts.map((l) => l.ref)), ...a.prefs.map((p) => p.ref)]),
    DEMO_CONNECTION.hiddenByRequesterSlug,
  ]),
].filter((ref) => !ref.startsWith('custom:'));

const SESSION_NOTES = [
  'Buen ánimo, todo salió fluido.',
  'Dormí poco; bajé un poco la intensidad.',
  'Subí peso en el ejercicio principal.',
  'Gimnasio lleno: cambié el orden de los ejercicios.',
  'Terminé con ganas de más.',
  'Cuidé el rango de movimiento por una molestia leve.',
];
const DELOAD_NOTE = 'Semana de descarga: bajé el peso un 10 %.';

/** Entero estable en 0..2^32-1 a partir de una clave: la "irregularidad" reproducible. */
function mix(key: string): number {
  return createHash('sha1').update(key).digest().readUInt32BE(0);
}

/** Multiplo de `step` mas cercano. Los pasos son 1, 1.25, 2, 2.5, 5 o 10: exactos en binario, sin ruido. */
function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/** Lunes 00:00 UTC de la semana de `now`. Las 16 semanas de la demo terminan justo antes de este instante. */
export function currentMonday(now: Date): Date {
  const sinceMonday = (now.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - sinceMonday));
}

interface ResolvedExercise {
  id: string;
  source: 'catalog' | 'custom';
  name: string;
  trackingType: string;
}

function resolver(account: DemoAccount, catalog: ReadonlyMap<string, CatalogExercise>): (ref: string) => ResolvedExercise {
  return (ref) => {
    if (ref.startsWith('custom:')) {
      const custom = account.custom;
      if (!custom || ref !== `custom:${custom.key}`) throw new Error(`Ejercicio propio desconocido: ${ref}`);
      return { id: demoId(`custom:${account.key}:${custom.key}`), source: 'custom', name: custom.name, trackingType: 'weight_reps' };
    }
    const found = catalog.get(ref);
    if (!found) throw new Error(`Falta el ejercicio del catalogo "${ref}"`);
    return { id: found.id, source: 'catalog', name: found.name, trackingType: found.trackingType };
  };
}

/**
 * Las mutaciones de una cuenta, en orden de dependencia: ejercicio propio, ajustes, rutinas, preferencias,
 * y luego por sesion el entrenamiento, sus ejercicios y sus series. `anchor` es el lunes de la semana actual.
 */
export function buildAccountPlan(account: DemoAccount, catalog: ReadonlyMap<string, CatalogExercise>, anchor: Date): MutationEnvelope[] {
  const resolve = resolver(account, catalog);
  const firstWeekStart = anchor.getTime() - DEMO_WEEKS * WEEK_MS;
  const baseAt = new Date(firstWeekStart - DAY_MS / 2).toISOString();
  const mutations: MutationEnvelope[] = [];
  const push = (entity: MutationEnvelope['entity'], id: string, data: unknown, clientUpdatedAt: string) =>
    mutations.push({ mutationId: demoId(`mutation:${account.key}:${entity}:${id}`), entity, op: 'upsert', id, clientUpdatedAt, data });

  if (account.custom) {
    const c = account.custom;
    const id = resolve(`custom:${c.key}`).id;
    push('customExercise', id, { id, name: c.name, bodyPart: c.bodyPart, primaryMuscle: c.primaryMuscle, secondaryMuscles: c.secondaryMuscles, equipment: c.equipment, trackingType: 'weight_reps' }, baseAt);
  }

  push('userSettings', account.id, { weightUnit: account.unit, theme: account.theme, equipment: account.gymEquipment, myGymEnabled: account.gymEquipment.length > 0 }, baseAt);

  const routineIds = new Map<string, string>();
  account.days.forEach((day, position) => {
    if (!day.routineKey) return;
    const id = demoId(`routine:${account.key}:${day.routineKey}`);
    routineIds.set(day.name, id);
    const items = day.lifts.map((l) => {
      const exercise = resolve(l.ref);
      return { exerciseId: exercise.id, exerciseSource: exercise.source, target: { sets: l.sets, reps: REPS_HIGH }, restS: l.restS };
    });
    push('routine', id, { id, name: day.name, notes: day.routineNotes ?? null, position, items }, baseAt);
  });

  for (const pref of account.prefs) {
    const exercise = resolve(pref.ref);
    push('exercisePref', exercise.id, { exerciseId: exercise.id, exerciseSource: exercise.source, favorite: pref.favorite, note: pref.note ?? null, aliases: pref.aliases ?? [] }, baseAt);
  }

  const progress = new Map<string, { weight: number; repBase: number }>();
  let sessionIndex = 0;
  for (let week = 0; week < DEMO_WEEKS; week++) {
    const deload = week === DELOAD_WEEK;
    for (const dayOffset of account.weekDays(week)) {
      const day = account.days[sessionIndex % account.days.length] as DayDef;
      const startedMs = firstWeekStart + week * WEEK_MS + dayOffset * DAY_MS + SESSION_HOUR_UTC * 3_600_000;
      const workoutId = demoId(`workout:${account.key}:${sessionIndex}`);
      const exerciseRows: unknown[] = [];
      const setRows: { setId: string; data: Record<string, unknown>; at: number }[] = [];
      let setCount = 0;

      day.lifts.forEach((def, position) => {
        const exercise = resolve(def.ref);
        const state = progress.get(def.ref) ?? { weight: def.start, repBase: REPS_LOW };
        progress.set(def.ref, state);
        const working = deload ? Math.max(def.step, roundTo(state.weight * 0.9, def.step)) : state.weight;
        const workoutExerciseId = demoId(`we:${account.key}:${sessionIndex}:${position}`);
        exerciseRows.push({
          id: workoutExerciseId,
          workoutId,
          position,
          exerciseId: exercise.id,
          exerciseSource: exercise.source,
          exerciseName: exercise.name,
          trackingType: exercise.trackingType,
          restS: def.restS,
          target: day.routineKey ? { sets: def.sets, reps: REPS_HIGH } : null,
        });

        const sets: { weight: number; reps: number; isWarmup: boolean }[] = [];
        if (def.warmup) {
          const light = roundTo(working * 0.5, def.step);
          const medium = roundTo(working * 0.75, def.step);
          if (light >= def.step && light < medium && medium < working) {
            sets.push({ weight: light, reps: 8, isWarmup: true }, { weight: medium, reps: 5, isWarmup: true });
          }
        }
        const badDay = mix(`bad:${account.key}:${sessionIndex}:${def.ref}`) % 6 === 0;
        for (let i = 0; i < def.sets; i++) {
          let reps = state.repBase - (i >= 2 ? 1 : 0);
          if (badDay && i === def.sets - 1) reps -= 1;
          sets.push({ weight: working, reps: Math.max(5, reps), isWarmup: false });
        }
        sets.forEach((s, setPosition) => {
          setCount += 1;
          const setId = demoId(`set:${account.key}:${sessionIndex}:${position}:${setPosition}`);
          setRows.push({
            setId,
            at: startedMs + setCount * MINUTES_PER_SET * 60_000,
            data: {
              id: setId,
              workoutExerciseId,
              position: setPosition,
              isWarmup: s.isWarmup,
              weight: { amount: s.weight, unit: account.unit },
              reps: s.reps,
              durationS: null,
              distanceM: null,
            },
          });
        });

        if (!deload) {
          state.repBase += 1;
          if (state.repBase > REPS_HIGH) {
            state.weight += def.step;
            state.repBase = REPS_LOW;
          }
        }
      });

      const endedMs = startedMs + (setCount + 2) * MINUTES_PER_SET * 60_000;
      const noted = mix(`note:${account.key}:${sessionIndex}`);
      const notes = deload ? DELOAD_NOTE : noted % 5 === 0 ? (SESSION_NOTES[noted % SESSION_NOTES.length] as string) : null;
      const routineId = routineIds.get(day.name) ?? null;
      push(
        'workout',
        workoutId,
        { id: workoutId, routineId, routineName: routineId ? day.name : null, startedAt: new Date(startedMs).toISOString(), endedAt: new Date(endedMs).toISOString(), status: 'finished', notes },
        new Date(endedMs).toISOString(),
      );
      for (const row of exerciseRows as { id: string }[]) push('workoutExercise', row.id, row, new Date(endedMs).toISOString());
      for (const row of setRows) push('workoutSet', row.setId, { ...row.data, doneAt: new Date(row.at).toISOString() }, new Date(row.at).toISOString());
      sessionIndex += 1;
    }
  }

  // Dependencias: el orden por entidad ya viene dado arriba, pero las sesiones intercalan padre e hijos.
  // Cada sesion emite workout -> ejercicios -> series, que es lo que exige el servidor.
  return mutations;
}

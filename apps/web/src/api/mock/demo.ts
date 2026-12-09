/**
 * Datos de demostración SOLO para la API simulada (`VITE_API_MOCK=1` más `VITE_API_MOCK_DEMO=1` o `?demo=1`):
 * dos cuentas ficticias con unas 12 semanas de entrenamientos, 3 rutinas por cuenta y una conexión activa
 * con récords y constancia compartidos, para que Hoy, Progreso y Comparar se vean poblados. Nunca se
 * activa por defecto: las fixtures de las pruebas parten de una API vacía. Es determinista: mismos
 * datos para la misma hora de arranque (la PRNG tiene semilla fija y las fechas cuelgan de `now`).
 */
import { CURRENT_LEGAL_VERSIONS, type Weight } from '@app/shared';
import { MOCK_CATALOG } from './catalog-fixture.ts';
import type { MockRow, MockUser } from './index.ts';
import { type MockSharing, emptySharing } from './sharing.ts';

export const DEMO_USERNAME = 'demo';
export const DEMO_FRIEND_USERNAME = 'amigo';
/** Clave en claro de las dos cuentas de demostración (solo desarrollo). */
export const DEMO_PASSWORD = 'demo-buffalo-2026';

const WEEKS = 12;
const DAY_MS = 24 * 3600 * 1000;
/** 21:30 UTC es la tarde en Santiago (UTC-3 o UTC-4): la sesión cae en el mismo día local. */
const SESSION_HOUR_UTC = 21.5;
const id = (n: number) => `de000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** PRNG pequeña con semilla (mulberry32): mismos números en cada arranque. */
function prng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Move {
  catalogIndex: number;
  /** Peso inicial en kg (`null` para ejercicios solo de repeticiones). */
  start: number | null;
  /** Peso que se suma cada `every` semanas. */
  step: number;
  every: number;
  reps: number;
  sets: number;
  warmup?: boolean;
}

/** Día de la semana (0 = lunes) y ejercicios de cada rutina. */
const PLAN: { name: string; day: number; moves: Move[] }[] = [
  { name: 'Empuje', day: 0, moves: [
    { catalogIndex: 0, start: 60, step: 2.5, every: 2, reps: 8, sets: 3, warmup: true },
    { catalogIndex: 6, start: 35, step: 2.5, every: 3, reps: 8, sets: 3 },
    { catalogIndex: 7, start: 8, step: 1, every: 4, reps: 12, sets: 3 },
    { catalogIndex: 9, start: 25, step: 2.5, every: 3, reps: 10, sets: 3 },
  ] },
  { name: 'Tirón', day: 2, moves: [
    { catalogIndex: 3, start: null, step: 0, every: 1, reps: 6, sets: 3 },
    { catalogIndex: 4, start: 50, step: 2.5, every: 2, reps: 8, sets: 3 },
    { catalogIndex: 5, start: 45, step: 2.5, every: 3, reps: 10, sets: 3 },
    { catalogIndex: 8, start: 12, step: 1, every: 4, reps: 10, sets: 3 },
  ] },
  { name: 'Pierna', day: 4, moves: [
    { catalogIndex: 10, start: 80, step: 5, every: 2, reps: 6, sets: 4, warmup: true },
    { catalogIndex: 11, start: 70, step: 5, every: 3, reps: 8, sets: 3 },
    { catalogIndex: 12, start: 60, step: 5, every: 4, reps: 12, sets: 3 },
  ] },
];

interface Profile {
  userId: string;
  seed: number;
  /** Fracción del peso del plan base (el amigo levanta menos). */
  strength: number;
  /** Probabilidad de saltarse una sesión que no sea la del lunes. */
  skip: number;
  idBase: number;
}

const roundTo = (value: number, step: number) => Math.round(value / step) * step;
const kg = (amount: number): Weight => ({ amount, unit: 'kg' });

/** Filas de sincronización de una cuenta: ajustes, favorito, rutinas y 12 semanas de sesiones terminadas. */
function accountRows(profile: Profile, nowMs: number): Omit<MockRow, 'seq'>[] {
  const rand = prng(profile.seed);
  let next = profile.idBase;
  const out: Omit<MockRow, 'seq'>[] = [];
  const push = (entity: string, rowId: string, at: string, data: Record<string, unknown>) =>
    out.push({ userId: profile.userId, entity, id: rowId, deleted: false, clientUpdatedAt: at, data });

  const today = new Date(nowMs);
  const sinceMonday = (today.getUTCDay() + 6) % 7;
  const mondayThisWeek = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) - sinceMonday * DAY_MS;
  const firstAt = new Date(mondayThisWeek - (WEEKS - 1) * 7 * DAY_MS).toISOString();

  push('userSettings', profile.userId, firstAt, { weightUnit: 'kg', theme: 'dark', equipment: [], myGymEnabled: false });
  push('exercisePref', MOCK_CATALOG.exercises[0]!.id, firstAt, { exerciseId: MOCK_CATALOG.exercises[0]!.id, exerciseSource: 'catalog', favorite: true, note: null, aliases: [] });

  const routineIds = PLAN.map(() => id(next++));
  PLAN.forEach((routine, index) => {
    push('routine', routineIds[index]!, firstAt, {
      id: routineIds[index],
      name: routine.name,
      notes: null,
      position: index,
      items: routine.moves.map((m) => ({
        exerciseId: MOCK_CATALOG.exercises[m.catalogIndex]!.id,
        exerciseSource: 'catalog',
        target: { sets: m.sets, reps: m.reps, ...(m.start === null ? {} : { weight: kg(roundTo(m.start * profile.strength, 0.5)) }) },
        restS: 90,
      })),
    });
  });

  for (let week = 0; week < WEEKS; week++) {
    const monday = mondayThisWeek - (WEEKS - 1 - week) * 7 * DAY_MS;
    PLAN.forEach((routine, index) => {
      const startMs = monday + routine.day * DAY_MS + SESSION_HOUR_UTC * 3600 * 1000 + Math.floor(rand() * 20) * 60_000;
      // El lunes nunca se salta, así ninguna semana queda vacía; lo que cae en el futuro no existe.
      const skipped = routine.day !== 0 && rand() < profile.skip;
      if (skipped || startMs > nowMs) return;
      const workoutId = id(next++);
      const endMs = startMs + (55 + Math.floor(rand() * 20)) * 60_000;
      push('workout', workoutId, new Date(endMs).toISOString(), {
        id: workoutId,
        routineId: routineIds[index],
        routineName: routine.name,
        startedAt: new Date(startMs).toISOString(),
        endedAt: new Date(endMs).toISOString(),
        status: 'finished',
        notes: null,
      });
      routine.moves.forEach((move, position) => {
        const exercise = MOCK_CATALOG.exercises[move.catalogIndex]!;
        const entryId = id(next++);
        push('workoutExercise', entryId, new Date(endMs).toISOString(), {
          id: entryId,
          workoutId,
          position,
          exerciseId: exercise.id,
          exerciseSource: 'catalog',
          exerciseName: exercise.name,
          trackingType: exercise.trackingType,
          restS: 90,
          target: null,
        });
        const working = move.start === null ? null : roundTo((move.start + Math.floor(week / move.every) * move.step) * profile.strength, move.step >= 2.5 ? 2.5 : 0.5);
        let setPosition = 0;
        let clock = startMs + (position * 14 + 2) * 60_000;
        const addSet = (weight: Weight | null, reps: number, isWarmup: boolean) => {
          const setId = id(next++);
          clock += 3 * 60_000;
          push('workoutSet', setId, new Date(endMs).toISOString(), {
            id: setId,
            workoutExerciseId: entryId,
            position: setPosition++,
            isWarmup,
            weight,
            reps,
            durationS: null,
            distanceM: null,
            doneAt: new Date(Math.min(clock, endMs)).toISOString(),
          });
        };
        if (move.warmup && working !== null) addSet(kg(roundTo(working * 0.6, 2.5)), 10, true);
        for (let s = 0; s < move.sets; s++) {
          // Repeticiones del plan, una menos en la última serie y a veces una de más; las dominadas mejoran con las semanas.
          const base = move.start === null ? move.reps + Math.floor(week / 3) : move.reps;
          const reps = Math.max(1, base - (s === move.sets - 1 ? 1 : 0) + (rand() < 0.3 ? 1 : 0));
          addSet(working === null ? null : kg(working), reps, false);
        }
      });
    });
  }
  return out;
}

export interface DemoSeed {
  seq: number;
  users: MockUser[];
  rows: MockRow[];
  sharing: MockSharing;
}

/** Estado inicial de demostración: dos cuentas, sus datos y una conexión activa que comparte todo. */
export function buildDemoSeed(nowMs: number): DemoSeed {
  const created = new Date(nowMs - (WEEKS + 1) * 7 * DAY_MS).toISOString();
  const account = (n: number, username: string, displayName: string, role: MockUser['role']): MockUser => ({
    id: id(n),
    username,
    displayName,
    password: DEMO_PASSWORD,
    role,
    status: 'active',
    mustChangePassword: false,
    createdAt: created,
    deviceIds: [],
    acceptedTerms: CURRENT_LEGAL_VERSIONS.terms,
    acceptedPrivacy: CURRENT_LEGAL_VERSIONS.privacy,
  });
  const me = account(1, DEMO_USERNAME, 'Cuenta de demostración', 'owner');
  const friend = account(2, DEMO_FRIEND_USERNAME, 'Camila (amiga)', 'member');

  const rows = [
    ...accountRows({ userId: me.id, seed: 20261, strength: 1, skip: 0.12, idBase: 1000 }, nowMs),
    ...accountRows({ userId: friend.id, seed: 20262, strength: 0.85, skip: 0.3, idBase: 500_000 }, nowMs),
  ].map((row, index): MockRow => ({ ...row, seq: index + 1 }));

  const sharing = emptySharing();
  const grant = { records: true, consistency: true, hiddenExerciseIds: [] };
  const acceptedAt = new Date(nowMs - 8 * 7 * DAY_MS).toISOString();
  sharing.connections.push({ id: id(3), a: friend.id, b: me.id, active: true, createdAt: acceptedAt, acceptedAt, sharing: { [me.id]: grant, [friend.id]: grant } });
  sharing.log.push(
    { userId: friend.id, peerId: me.id, event: 'connection_requested', at: acceptedAt },
    { userId: me.id, peerId: friend.id, event: 'connection_accepted', at: acceptedAt },
    { userId: friend.id, peerId: me.id, event: 'connection_accepted', at: acceptedAt },
    { userId: me.id, peerId: friend.id, event: 'grant_added', category: 'records', at: acceptedAt },
    { userId: me.id, peerId: friend.id, event: 'grant_added', category: 'consistency', at: acceptedAt },
  );

  return { seq: rows.length, users: [me, friend], rows, sharing };
}

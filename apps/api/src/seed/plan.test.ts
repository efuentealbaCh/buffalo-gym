import { validateMutation, type MutationEnvelope } from '@app/shared';
import { describe, expect, it } from 'vitest';
import { demoId } from './ids.ts';
import {
  CATALOG_SLUGS,
  DEMO_ACCOUNTS,
  DEMO_WEEKS,
  buildAccountPlan,
  currentMonday,
  type CatalogExercise,
} from './plan.ts';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const NOW = new Date('2026-12-09T15:30:00.000Z'); // miercoles
const WEEK_MS = 7 * 86_400_000;
const catalog = new Map<string, CatalogExercise>(
  CATALOG_SLUGS.map((slug) => [slug, { id: demoId(`test-catalog:${slug}`), slug, name: `Ejercicio ${slug}`, trackingType: 'weight_reps' }]),
);
const anchor = currentMonday(NOW);
const accountOf = (key: string) => DEMO_ACCOUNTS.find((a) => a.key === key)!;
const planOf = (key: string, at = anchor) => buildAccountPlan(accountOf(key), catalog, at);
const byEntity = (mutations: MutationEnvelope[], entity: string) => mutations.filter((m) => m.entity === entity);
const dataOf = (m: MutationEnvelope): Row => m.data as Row;

describe('demoId', () => {
  it('es estable, distinto por clave y un UUID valido para zod', () => {
    expect(demoId('a')).toBe(demoId('a'));
    expect(demoId('a')).not.toBe(demoId('b'));
    expect(demoId('a')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe('currentMonday', () => {
  it('devuelve el lunes 00:00 UTC de la semana, sea cual sea el dia', () => {
    expect(currentMonday(new Date('2026-12-09T15:30:00Z')).toISOString()).toBe('2026-12-07T00:00:00.000Z');
    expect(currentMonday(new Date('2026-12-07T00:00:00Z')).toISOString()).toBe('2026-12-07T00:00:00.000Z');
    expect(currentMonday(new Date('2026-12-13T23:59:59Z')).toISOString()).toBe('2026-12-07T00:00:00.000Z');
  });
});

describe('plan de cada cuenta demo', () => {
  it('hay 2 o 3 cuentas, con usernames validos para la base y ids fijos distintos', () => {
    expect(DEMO_ACCOUNTS.length).toBeGreaterThanOrEqual(2);
    expect(DEMO_ACCOUNTS.length).toBeLessThanOrEqual(3);
    for (const a of DEMO_ACCOUNTS) {
      expect(a.username).toMatch(/^[a-z0-9._-]{3,30}$/);
      expect(a.displayName.length).toBeLessThanOrEqual(40);
    }
    expect(new Set(DEMO_ACCOUNTS.map((a) => a.id)).size).toBe(DEMO_ACCOUNTS.length);
  });

  it.each(DEMO_ACCOUNTS.map((a) => a.key))('%s: cada mutacion pasa la validacion del contrato y los ids son unicos', (key) => {
    const mutations = planOf(key);
    for (const m of mutations) expect(validateMutation(m).ok, `${m.entity} ${m.id}`).toBe(true);
    expect(new Set(mutations.map((m) => m.mutationId)).size).toBe(mutations.length);
    expect(new Set(mutations.map((m) => `${m.entity}:${m.id}`)).size).toBe(mutations.length);
  });

  it('es determinista: el mismo ancla da exactamente las mismas mutaciones', () => {
    expect(planOf('ana')).toEqual(planOf('ana'));
  });

  it.each(DEMO_ACCOUNTS.map((a) => a.key))('%s: 16 semanas, 3 o 4 sesiones por semana, todas terminadas y en el pasado', (key) => {
    expect(DEMO_WEEKS).toBe(16);
    const workouts = byEntity(planOf(key), 'workout').map(dataOf);
    const firstWeek = anchor.getTime() - DEMO_WEEKS * WEEK_MS;
    const perWeek = new Map<number, number>();
    for (const w of workouts) {
      const started = Date.parse(w.startedAt);
      expect(w.status).toBe('finished');
      expect(started).toBeLessThan(anchor.getTime());
      expect(Date.parse(w.endedAt)).toBeGreaterThan(started);
      const week = Math.floor((started - firstWeek) / WEEK_MS);
      perWeek.set(week, (perWeek.get(week) ?? 0) + 1);
    }
    expect([...perWeek.keys()].sort((a, b) => a - b)).toEqual(Array.from({ length: DEMO_WEEKS }, (_, i) => i));
    for (const n of perWeek.values()) expect([3, 4]).toContain(n);
  });

  it('la progresion es creible: el peso del ejercicio principal sube sin saltos absurdos y hay semana de descarga', () => {
    const mutations = planOf('ana');
    const bench = catalog.get('barbell-bench-press')!;
    const exercises = byEntity(mutations, 'workoutExercise').map(dataOf).filter((e) => e.exerciseId === bench.id);
    const workoutsById = new Map(byEntity(mutations, 'workout').map((m) => [m.id, dataOf(m)]));
    const sets = byEntity(mutations, 'workoutSet').map(dataOf);
    const topByWorkout = exercises
      .map((e) => ({
        at: Date.parse(workoutsById.get(e.workoutId)!.startedAt),
        top: Math.max(...sets.filter((s) => s.workoutExerciseId === e.id && !s.isWarmup).map((s) => s.weight.amount as number)),
      }))
      .sort((a, b) => a.at - b.at);
    expect(topByWorkout.length).toBeGreaterThanOrEqual(12);
    const first = topByWorkout[0]!.top;
    const last = topByWorkout[topByWorkout.length - 1]!.top;
    expect(last).toBeGreaterThan(first);
    expect(last - first).toBeLessThanOrEqual(first * 0.6);
    for (let i = 1; i < topByWorkout.length; i++) {
      expect(topByWorkout[i]!.top - topByWorkout[i - 1]!.top).toBeLessThanOrEqual(7.5); // un salto, o volver de la descarga
    }
    expect(topByWorkout.some((t, i) => i > 0 && t.top < topByWorkout[i - 1]!.top)).toBe(true); // descarga
  });

  it('las series: repeticiones 5 a 12 en las de trabajo, calentamientos mas livianos y hechas dentro de la sesion', () => {
    const mutations = planOf('ana');
    const exercises = new Map(byEntity(mutations, 'workoutExercise').map((m) => [m.id, dataOf(m)]));
    const workouts = new Map(byEntity(mutations, 'workout').map((m) => [m.id, dataOf(m)]));
    const sets = byEntity(mutations, 'workoutSet').map(dataOf);
    expect(sets.some((s) => s.isWarmup)).toBe(true);
    expect(sets.some((s) => !s.isWarmup)).toBe(true);
    for (const s of sets) {
      const w = workouts.get(exercises.get(s.workoutExerciseId)!.workoutId)!;
      expect(Date.parse(s.doneAt)).toBeGreaterThanOrEqual(Date.parse(w.startedAt));
      expect(Date.parse(s.doneAt)).toBeLessThanOrEqual(Date.parse(w.endedAt));
      if (!s.isWarmup) {
        expect(s.reps).toBeGreaterThanOrEqual(5);
        expect(s.reps).toBeLessThanOrEqual(12);
      }
    }
    for (const e of exercises.values()) {
      const own = sets.filter((s) => s.workoutExerciseId === e.id);
      const work = own.filter((s) => !s.isWarmup).map((s) => s.weight.amount as number);
      const warm = own.filter((s) => s.isWarmup).map((s) => s.weight.amount as number);
      if (warm.length > 0) expect(Math.max(...warm)).toBeLessThan(Math.min(...work));
    }
  });

  it('las posiciones de ejercicios y series son contiguas desde 0', () => {
    const mutations = planOf('ana');
    const contiguous = (rows: Row[], parent: string) => {
      const groups = new Map<string, number[]>();
      for (const r of rows) groups.set(r[parent], [...(groups.get(r[parent]) ?? []), r.position]);
      for (const positions of groups.values()) expect(positions.sort((a, b) => a - b)).toEqual(positions.map((_, i) => i));
    };
    contiguous(byEntity(mutations, 'workoutExercise').map(dataOf), 'workoutId');
    contiguous(byEntity(mutations, 'workoutSet').map(dataOf), 'workoutExerciseId');
  });

  it('Ana incluye 3 rutinas, un ejercicio propio usado en sesiones, favoritos, alias, notas y ajustes', () => {
    const mutations = planOf('ana');
    expect(byEntity(mutations, 'routine')).toHaveLength(3);
    const customs = byEntity(mutations, 'customExercise');
    expect(customs).toHaveLength(1);
    const prefs = byEntity(mutations, 'exercisePref').map(dataOf);
    expect(prefs.some((p) => p.favorite)).toBe(true);
    expect(prefs.some((p) => p.aliases.length > 0)).toBe(true);
    expect(prefs.some((p) => typeof p.note === 'string' && p.note.length > 0)).toBe(true);
    expect(byEntity(mutations, 'workout').some((m) => typeof dataOf(m).notes === 'string')).toBe(true);
    const settings = byEntity(mutations, 'userSettings');
    expect(settings).toHaveLength(1);
    expect(settings[0]!.id).toBe(accountOf('ana').id);
    const usesCustom = byEntity(mutations, 'workoutExercise').some((m) => dataOf(m).exerciseId === customs[0]!.id && dataOf(m).exerciseSource === 'custom');
    expect(usesCustom).toBe(true);
  });

  it('las sesiones de Ana referencian sus rutinas', () => {
    const mutations = planOf('ana');
    const routineIds = new Set(byEntity(mutations, 'routine').map((m) => m.id));
    const routineWorkouts = byEntity(mutations, 'workout').map(dataOf).filter((w) => w.routineId !== null);
    expect(routineWorkouts.length).toBeGreaterThan(0);
    for (const w of routineWorkouts) expect(routineIds.has(w.routineId)).toBe(true);
  });

  it('el orden respeta las dependencias: lo propio antes que las sesiones, y cada padre antes que sus hijos', () => {
    const mutations = planOf('ana');
    const firstWorkout = mutations.findIndex((m) => m.entity === 'workout');
    const lastSetup = Math.max(...mutations.map((m, i) => (['customExercise', 'userSettings', 'routine', 'exercisePref'].includes(m.entity) ? i : -1)));
    expect(lastSetup).toBeLessThan(firstWorkout);
    const seen = new Set<string>();
    for (const m of mutations) {
      const d = dataOf(m);
      if (m.entity === 'workoutExercise') expect(seen.has(d.workoutId), 'padre de ejercicio').toBe(true);
      if (m.entity === 'workoutSet') expect(seen.has(d.workoutExerciseId), 'padre de serie').toBe(true);
      seen.add(m.id);
    }
  });

  it('Carla registra en lb y sus pesos cumplen el limite de una decima', () => {
    const sets = byEntity(planOf('carla'), 'workoutSet').map(dataOf);
    expect(sets.length).toBeGreaterThan(0);
    for (const s of sets) {
      expect(s.weight.unit).toBe('lb');
      expect(Math.round(s.weight.amount * 10) / 10).toBe(s.weight.amount);
    }
  });

  it('los ids no dependen de la fecha (otra semana de ejecucion da los mismos) y ninguna fecha de cliente es futura', () => {
    const a = planOf('bruno');
    const b = planOf('bruno', new Date(anchor.getTime() + WEEK_MS));
    expect(a.map((m) => m.id)).toEqual(b.map((m) => m.id));
    expect(a.map((m) => m.mutationId)).toEqual(b.map((m) => m.mutationId));
    for (const m of a) expect(Date.parse(m.clientUpdatedAt)).toBeLessThan(anchor.getTime());
  });

  it('el catalogo requerido esta completo: cada cuenta solo usa ejercicios de CATALOG_SLUGS', () => {
    const known = new Set([...catalog.values()].map((c) => c.id));
    for (const account of DEMO_ACCOUNTS) {
      const own = new Set(byEntity(planOf(account.key), 'customExercise').map((m) => m.id));
      for (const m of byEntity(planOf(account.key), 'workoutExercise')) {
        const d = dataOf(m);
        expect(d.exerciseSource === 'custom' ? own.has(d.exerciseId) : known.has(d.exerciseId)).toBe(true);
      }
    }
  });
});

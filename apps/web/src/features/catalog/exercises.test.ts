import type { CatalogExercise, CustomExerciseData, ExercisePrefData } from '@app/shared';
import { describe, expect, it } from 'vitest';
import { buildExerciseViews, filterExercises, lastUsedByExercise, sortForPicker } from './exercises.ts';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const cat = (n: number, over: Partial<CatalogExercise> = {}): CatalogExercise => ({
  id: uid(n),
  sourceId: 'own',
  name: `Ejercicio ${n}`,
  aliases: [],
  bodyPart: 'chest',
  primaryMuscle: 'pectorals',
  secondaryMuscles: [],
  equipment: ['barbell', 'bench'],
  trackingType: 'weight_reps',
  instructions: [],
  isCore: false,
  status: 'published',
  ...over,
});
const custom = (n: number, over: Partial<CustomExerciseData> = {}): CustomExerciseData => ({
  id: uid(n),
  name: `Propio ${n}`,
  bodyPart: 'arms',
  primaryMuscle: 'biceps',
  secondaryMuscles: [],
  equipment: ['dumbbell'],
  trackingType: 'weight_reps',
  ...over,
});
const pref = (n: number, over: Partial<ExercisePrefData> = {}): ExercisePrefData => ({
  exerciseId: uid(n),
  exerciseSource: 'catalog',
  favorite: false,
  note: null,
  aliases: [],
  ...over,
});
const NO_GYM = { myGymEnabled: false, equipment: [] as string[] };
const none = { query: '', bodyPart: null, muscle: null, equipment: null } as const;

describe('buildExerciseViews', () => {
  it('une catálogo, propios y preferencias; los retirados no se listan pero se resuelven', () => {
    const views = buildExerciseViews(
      [cat(1), cat(2, { status: 'retired' })],
      [custom(3)],
      [pref(1, { favorite: true, note: 'bajar lento', aliases: ['pecho plano'] })],
    );
    expect(views.map((v) => v.id)).toEqual([uid(1), uid(2), uid(3)]);
    expect(views[0]).toMatchObject({ source: 'catalog', favorite: true, note: 'bajar lento', userAliases: ['pecho plano'], retired: false });
    expect(views[1]?.retired).toBe(true);
    expect(views[2]).toMatchObject({ source: 'custom', name: 'Propio 3', isCore: false });
  });
});

describe('filterExercises (CA-08, CA-09, CA-14, CA-15)', () => {
  const views = buildExerciseViews(
    [
      cat(1, { name: 'Press de banca', nameEn: 'Bench Press', aliases: ['Press plano'] }),
      cat(2, { name: 'Curl de bíceps', bodyPart: 'arms', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: ['dumbbell'] }),
      cat(3, { name: 'Flexiones', equipment: ['bodyweight'] }),
      cat(4, { name: 'Antiguo', status: 'retired' }),
    ],
    [],
    [pref(2, { aliases: ['martillo casero'] })],
  );

  it('busca sin distinguir mayúsculas ni tildes, por nombre, nombre en inglés, alias y alias propio', () => {
    expect(filterExercises(views, { ...none, query: 'BICEPS' }, NO_GYM).map((v) => v.id)).toEqual([uid(2)]);
    expect(filterExercises(views, { ...none, query: 'bench' }, NO_GYM).map((v) => v.id)).toEqual([uid(1)]);
    expect(filterExercises(views, { ...none, query: 'plano' }, NO_GYM).map((v) => v.id)).toEqual([uid(1)]);
    expect(filterExercises(views, { ...none, query: 'martillo' }, NO_GYM).map((v) => v.id)).toEqual([uid(2)]);
  });

  it('combina parte del cuerpo, músculo (principal o secundario) y equipamiento con el texto', () => {
    expect(filterExercises(views, { ...none, bodyPart: 'arms' }, NO_GYM).map((v) => v.id)).toEqual([uid(2)]);
    expect(filterExercises(views, { ...none, muscle: 'forearms' }, NO_GYM).map((v) => v.id)).toEqual([uid(2)]);
    expect(filterExercises(views, { ...none, equipment: 'barbell' }, NO_GYM).map((v) => v.id)).toEqual([uid(1)]);
    expect(filterExercises(views, { ...none, bodyPart: 'chest', query: 'curl' }, NO_GYM)).toEqual([]);
  });

  it('oculta los retirados', () => {
    expect(filterExercises(views, none, NO_GYM).map((v) => v.id)).not.toContain(uid(4));
  });

  it('«Mi gimnasio» deja solo lo que se puede hacer con mi equipamiento (peso corporal siempre)', () => {
    const mine = { myGymEnabled: true, equipment: ['dumbbell'] };
    expect(filterExercises(views, none, mine).map((v) => v.id)).toEqual([uid(2), uid(3)]);
  });
});

describe('orden y uso', () => {
  it('favoritos primero, luego usados (el más reciente antes) y luego por nombre', () => {
    const views = buildExerciseViews([cat(1, { name: 'B' }), cat(2, { name: 'A' }), cat(3, { name: 'C' }), cat(4, { name: 'D' })], [], [pref(4, { favorite: true })]);
    const used = new Map([
      [uid(3), '2026-12-05T10:00:00.000Z'],
      [uid(1), '2026-12-06T10:00:00.000Z'],
    ]);
    expect(sortForPicker(views, used).map((v) => v.name)).toEqual(['D', 'B', 'C', 'A']);
  });

  it('lastUsedByExercise toma el inicio de la sesión más reciente que usó el ejercicio', () => {
    const map = lastUsedByExercise(
      [
        { id: 'w1', startedAt: '2026-12-01T10:00:00.000Z' },
        { id: 'w2', startedAt: '2026-12-04T10:00:00.000Z' },
      ],
      [
        { workoutId: 'w1', exerciseId: uid(1) },
        { workoutId: 'w2', exerciseId: uid(1) },
        { workoutId: 'w1', exerciseId: uid(2) },
      ],
    );
    expect(map.get(uid(1))).toBe('2026-12-04T10:00:00.000Z');
    expect(map.get(uid(2))).toBe('2026-12-01T10:00:00.000Z');
  });
});

describe('rendimiento (NF-03)', () => {
  it('filtra 1.000 ejercicios en menos de 500 ms', () => {
    const many = buildExerciseViews(Array.from({ length: 1000 }, (_, i) => cat(i + 1, { name: `Remo número ${i}`, aliases: ['alias uno', 'alias dos'] })), [], []);
    const start = performance.now();
    const found = filterExercises(many, { ...none, query: 'remo 99' }, NO_GYM);
    expect(performance.now() - start).toBeLessThan(500);
    expect(found.length).toBeGreaterThan(0);
  });
});

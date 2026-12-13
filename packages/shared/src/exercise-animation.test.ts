import { describe, expect, it } from 'vitest';
import {
  ANIMATION_CHANNELS,
  ANIMATION_LIMITS,
  ANIMATION_PHASES,
  ANIMATION_VIEWS,
  animationAltSchema,
  animationExerciseSchema,
  animationLayerSchema,
  animationLibrarySchema,
  animationPatternSchema,
  animationPropSchema,
  cycleMsOf,
  EASINGS,
  EFFECTORS,
  EMPTY_ANIMATION_LIBRARY,
  JOINT_LIMITS,
  keyframeSchema,
  REST_POSE,
  REST_ROOT,
  STAGE,
  type AnimationPattern,
} from './exercise-animation.ts';

const ALT = 'Figura de lado, de pie: dobla las rodillas y vuelve a estirarlas.';

/** Patrón válido mínimo: dos fotogramas, ciclo de 3000 ms, un montaje y un ejercicio activo. */
function pattern(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 1,
    id: 'squat',
    view: 'side',
    author: 'ai-assistant',
    base: {},
    keyframes: [
      { pose: {}, toNextMs: 1500, phase: 'eccentric' },
      { pose: { kneeL: 90, kneeR: 90 }, holdMs: 300, holdPhase: 'isometric', toNextMs: 1200, phase: 'concentric' },
    ],
    anchor: 'ankles',
    alt: ALT,
    setups: { bodyweight: {} },
    exercises: [{ nameEn: 'Bodyweight squat', setup: 'bodyweight', status: 'active', reviewedAt: '2026-12-12' }],
    ...over,
  };
}

function issues(input: unknown): string[] {
  const r = animationPatternSchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}|${i.message}`);
}

describe('constantes del contrato', () => {
  it('tiene los 21 canales, sin repetir, en el orden del ADR', () => {
    expect(ANIMATION_CHANNELS).toHaveLength(21);
    expect(new Set(ANIMATION_CHANNELS).size).toBe(21);
    expect(ANIMATION_CHANNELS.slice(0, 3)).toEqual(['rootX', 'rootY', 'rootRot']);
    expect(ANIMATION_CHANNELS[20]).toBe('ankleR');
  });
  it('define vistas, fases, easings y efectores', () => {
    expect(ANIMATION_VIEWS).toEqual(['side', 'front']);
    expect(ANIMATION_PHASES).toEqual(['concentric', 'eccentric', 'isometric', 'rest']);
    expect(EASINGS).toEqual(['linear', 'ease-in-out', 'ease-in', 'ease-out']);
    expect(EFFECTORS).toHaveLength(15);
  });
  it('fija el escenario y los límites de D1', () => {
    expect(STAGE).toEqual({ width: 160, height: 100, floorY: 94, margin: 2 });
    expect(ANIMATION_LIMITS.resolvedMaxBytes).toBe(3072);
    expect(ANIMATION_LIMITS.contactTolerance).toBe(1.5);
    expect(ANIMATION_LIMITS.keyframesMin).toBe(2);
    expect(ANIMATION_LIMITS.keyframesMax).toBe(8);
  });
  it('la pose de reposo tiene todos los canales en 0 salvo la raíz', () => {
    expect(Object.keys(REST_POSE)).toEqual([...ANIMATION_CHANNELS]);
    expect(REST_ROOT).toEqual({ x: 80, y: 55 });
    for (const c of ANIMATION_CHANNELS) {
      if (c === 'rootX') expect(REST_POSE[c]).toBe(80);
      else if (c === 'rootY') expect(REST_POSE[c]).toBe(55);
      else expect(REST_POSE[c], c).toBe(0);
    }
  });
  it('JOINT_LIMITS cubre todos los canales angulares en las dos vistas y contiene el reposo', () => {
    for (const view of ANIMATION_VIEWS) {
      const limits = JOINT_LIMITS[view];
      const angular = ANIMATION_CHANNELS.filter((c) => c !== 'rootX' && c !== 'rootY');
      expect(Object.keys(limits).sort()).toEqual([...angular].sort());
      for (const [channel, [min, max]] of Object.entries(limits)) {
        expect(min, `${view}.${channel}`).toBeLessThan(max);
        expect(min <= 0 && 0 <= max, `${view}.${channel} contiene 0`).toBe(true);
      }
    }
  });
  it('la biblioteca vacía es válida', () => {
    expect(animationLibrarySchema.parse(EMPTY_ANIMATION_LIBRARY)).toEqual([]);
  });
});

describe('animationAltSchema', () => {
  it('acepta una descripción de 20 a 240 caracteres que termina en punto', () => {
    expect(animationAltSchema.safeParse(ALT).success).toBe(true);
    expect(animationAltSchema.safeParse('a'.repeat(19) + '.').success).toBe(true); // 20
    expect(animationAltSchema.safeParse('a'.repeat(239) + '.').success).toBe(true); // 240
  });
  it('rechaza lo corto, lo largo, sin punto final, con punto y coma o con salto de línea', () => {
    expect(animationAltSchema.safeParse('a'.repeat(18) + '.').success).toBe(false); // 19
    expect(animationAltSchema.safeParse('a'.repeat(240) + '.').success).toBe(false); // 241
    expect(animationAltSchema.safeParse('Figura de lado que baja y sube la barra').success).toBe(false);
    expect(animationAltSchema.safeParse('Figura de lado; baja y sube la barra.').success).toBe(false);
    expect(animationAltSchema.safeParse('Figura de lado\nbaja y sube la barra.').success).toBe(false);
  });
});

describe('keyframeSchema', () => {
  const kf = { pose: {}, toNextMs: 1000, phase: 'concentric' };
  it('acepta los bordes de toNextMs (300 y 2500) y rechaza 299 y 2501', () => {
    expect(keyframeSchema.safeParse({ ...kf, toNextMs: 300 }).success).toBe(true);
    expect(keyframeSchema.safeParse({ ...kf, toNextMs: 2500 }).success).toBe(true);
    expect(keyframeSchema.safeParse({ ...kf, toNextMs: 299 }).success).toBe(false);
    expect(keyframeSchema.safeParse({ ...kf, toNextMs: 2501 }).success).toBe(false);
  });
  it('acepta holdMs de 0 a 1500 enteros', () => {
    expect(keyframeSchema.safeParse({ ...kf, holdMs: 0 }).success).toBe(true);
    expect(keyframeSchema.safeParse({ ...kf, holdMs: 1500 }).success).toBe(true);
    expect(keyframeSchema.safeParse({ ...kf, holdMs: 1501 }).success).toBe(false);
    expect(keyframeSchema.safeParse({ ...kf, holdMs: -1 }).success).toBe(false);
    expect(keyframeSchema.safeParse({ ...kf, holdMs: 10.5 }).success).toBe(false);
  });
  it('rechaza fases y easings desconocidos, canales desconocidos y valores no finitos', () => {
    expect(keyframeSchema.safeParse({ ...kf, phase: 'bounce' }).success).toBe(false);
    expect(keyframeSchema.safeParse({ ...kf, easing: 'elastic' }).success).toBe(false);
    expect(keyframeSchema.safeParse({ ...kf, pose: { elbowZ: 10 } }).success).toBe(false);
    expect(keyframeSchema.safeParse({ ...kf, pose: { kneeL: Number.NaN } }).success).toBe(false);
    expect(keyframeSchema.safeParse({ ...kf, pose: { kneeL: Number.POSITIVE_INFINITY } }).success).toBe(false);
    expect(keyframeSchema.safeParse({ ...kf, pose: { kneeL: 90 } }).success).toBe(true);
  });
});

describe('animationLayerSchema', () => {
  it('limita el tempo a 0,75..1,5', () => {
    expect(animationLayerSchema.safeParse({ tempo: 0.75 }).success).toBe(true);
    expect(animationLayerSchema.safeParse({ tempo: 1.5 }).success).toBe(true);
    expect(animationLayerSchema.safeParse({ tempo: 0.74 }).success).toBe(false);
    expect(animationLayerSchema.safeParse({ tempo: 1.51 }).success).toBe(false);
  });
  it('limita props a 8 y pose a 8 fotogramas', () => {
    const prop = { kind: 'barbell', at: 'hands' };
    expect(animationLayerSchema.safeParse({ props: Array(8).fill(prop) }).success).toBe(true);
    expect(animationLayerSchema.safeParse({ props: Array(9).fill(prop) }).success).toBe(false);
    expect(animationLayerSchema.safeParse({ pose: Array(8).fill({}) }).success).toBe(true);
    expect(animationLayerSchema.safeParse({ pose: Array(9).fill({}) }).success).toBe(false);
  });
  it('valida alt con el esquema de descripciones', () => {
    expect(animationLayerSchema.safeParse({ alt: 'corto' }).success).toBe(false);
  });
});

describe('animationPropSchema', () => {
  it('acepta cada tipo de equipo con sus campos', () => {
    const ok = [
      { kind: 'bench', at: { x: 50, y: 70 }, length: 44, angle: 0 },
      { kind: 'box', at: { x: 50, y: 70 }, w: 20, h: 10 },
      { kind: 'pad', at: { x: 50, y: 70 }, w: 4, h: 30, angle: 10 },
      { kind: 'bar', at: { x: 50, y: 20 } },
      { kind: 'rails', x: 80, top: 10, bottom: 94 },
      { kind: 'ball', at: { x: 50, y: 80 }, r: 10 },
      { kind: 'pulley', id: 'p1', at: { x: 30, y: 10 } },
      { kind: 'dumbbell', at: 'handL' },
      { kind: 'cable', from: 'p1', to: 'hands' },
      { kind: 'band', from: { x: 10, y: 90 }, to: 'hands' },
      { kind: 'lever', pivot: { x: 70, y: 20 }, to: 'hands' },
    ];
    for (const p of ok) expect(animationPropSchema.safeParse(p).success, p.kind).toBe(true);
  });
  it('rechaza puntos fuera del escenario, efectores desconocidos y tamaños fuera de rango', () => {
    expect(animationPropSchema.safeParse({ kind: 'bar', at: { x: 161, y: 20 } }).success).toBe(false);
    expect(animationPropSchema.safeParse({ kind: 'bar', at: { x: 10, y: -1 } }).success).toBe(false);
    expect(animationPropSchema.safeParse({ kind: 'barbell', at: 'elbows' }).success).toBe(false);
    expect(animationPropSchema.safeParse({ kind: 'ball', at: { x: 50, y: 80 }, r: 17 }).success).toBe(false);
    expect(animationPropSchema.safeParse({ kind: 'sofa', at: { x: 50, y: 80 } }).success).toBe(false);
  });
});

describe('animationPatternSchema', () => {
  it('acepta un patrón válido', () => {
    expect(issues(pattern())).toEqual([]);
  });
  it('rechaza menos de 2 y más de 8 fotogramas', () => {
    const one = [{ pose: {}, toNextMs: 1500, phase: 'concentric' }];
    expect(issues(pattern({ keyframes: one })).length).toBeGreaterThan(0);
    const nine = Array.from({ length: 9 }, () => ({ pose: {}, toNextMs: 400, phase: 'concentric' }));
    expect(issues(pattern({ keyframes: nine })).length).toBeGreaterThan(0);
  });
  it('rechaza más de 25 ejercicios y más de 4 contactos', () => {
    const exercises = Array.from({ length: 26 }, (_, i) => ({
      nameEn: `Squat ${i}`, setup: 'bodyweight', status: 'draft',
    }));
    expect(issues(pattern({ exercises })).length).toBeGreaterThan(0);
    expect(issues(pattern({ exercises: exercises.slice(0, 25) }))).toEqual([]);
    const contacts = Array.from({ length: 5 }, () => ({ at: 'ankles' }));
    expect(issues(pattern({ contacts })).length).toBeGreaterThan(0);
  });
  it('rechaza schemaVersion distinto de 1 e ids mal formados', () => {
    expect(issues(pattern({ schemaVersion: 2 })).length).toBeGreaterThan(0);
    expect(issues(pattern({ id: 'Squat' })).length).toBeGreaterThan(0);
    expect(issues(pattern({ id: 'a'.repeat(41) })).length).toBeGreaterThan(0);
    expect(issues(pattern({ id: 'bad--id' })).length).toBeGreaterThan(0);
  });

  describe('A1: montajes', () => {
    it('exige al menos un montaje', () => {
      expect(issues(pattern({ setups: {} })).some((m) => m.includes('A1:'))).toBe(true);
    });
    it('exige que el setup del ejercicio exista', () => {
      const exercises = [{ nameEn: 'X', setup: 'nope', status: 'draft' }];
      const found = issues(pattern({ exercises }));
      expect(found.some((m) => m.startsWith('exercises.0.setup|A1:'))).toBe(true);
    });
  });

  describe('A2: pose de una capa', () => {
    it('no puede tener más elementos que los fotogramas del patrón', () => {
      const setups = { bodyweight: { pose: [{}, {}, {}] } };
      expect(issues(pattern({ setups })).some((m) => m.includes('A2:'))).toBe(true);
      const ok = { bodyweight: { pose: [{}, {}] } };
      expect(issues(pattern({ setups: ok }))).toEqual([]);
    });
    it('también aplica a la capa del ejercicio', () => {
      const exercises = [{ nameEn: 'X', setup: 'bodyweight', status: 'draft', pose: [{}, {}, {}] }];
      expect(issues(pattern({ exercises })).some((m) => m.includes('A2:'))).toBe(true);
    });
  });

  describe('A3: rootX y rootY con ancla', () => {
    const frames = (second: Record<string, number>) => [
      { pose: { rootX: 70 }, toNextMs: 1500, phase: 'eccentric' },
      { pose: second, toNextMs: 1500, phase: 'concentric' },
    ];
    it('permite rootX/rootY en base, en el fotograma 0 y en offset', () => {
      const p = pattern({ base: { rootX: 60, rootY: 50 }, keyframes: frames({}), setups: { bodyweight: { offset: { rootX: 2 } } } });
      expect(issues(p)).toEqual([]);
    });
    it('rechaza rootY en un fotograma posterior al 0 si el ancla no es root', () => {
      expect(issues(pattern({ keyframes: frames({ rootY: 60 }) })).some((m) => m.includes('A3:'))).toBe(true);
    });
    it('rechaza rootX en la capa pose (índice > 0) de un montaje o ejercicio', () => {
      const setups = { bodyweight: { pose: [{}, { rootX: 5 }] } };
      expect(issues(pattern({ setups })).some((m) => m.includes('A3:'))).toBe(true);
      const exercises = [{ nameEn: 'X', setup: 'bodyweight', status: 'draft', pose: [{}, { rootY: 5 }] }];
      expect(issues(pattern({ exercises })).some((m) => m.includes('A3:'))).toBe(true);
    });
    it('con ancla root permite rootX/rootY en cualquier fotograma', () => {
      expect(issues(pattern({ anchor: 'root', keyframes: frames({ rootY: 60 }) }))).toEqual([]);
    });
    it('usa el ancla efectiva del ejercicio o montaje', () => {
      const setups = { bodyweight: { anchor: 'root' } };
      expect(issues(pattern({ setups, keyframes: frames({ rootY: 60 }) }))).toEqual([]);
      const exercises = [{ nameEn: 'X', setup: 'bodyweight', status: 'draft', anchor: 'hands' }];
      expect(issues(pattern({ setups, exercises, keyframes: frames({ rootY: 60 }) })).some((m) => m.includes('A3:'))).toBe(true);
    });
  });

  describe('A4: duración del ciclo', () => {
    const kfs = (a: number, b: number) => [
      { pose: {}, toNextMs: a, phase: 'eccentric' },
      { pose: { kneeL: 90 }, toNextMs: b, phase: 'concentric' },
    ];
    it('acepta exactamente 1500 y 6000 ms', () => {
      expect(issues(pattern({ keyframes: kfs(750, 750) }))).toEqual([]);
      expect(issues(pattern({ keyframes: [...kfs(2500, 2500), { pose: {}, toNextMs: 1000, phase: 'rest' }] }))).toEqual([]);
    });
    it('rechaza 1400 y 6100 ms', () => {
      expect(issues(pattern({ keyframes: kfs(700, 700) })).some((m) => m.includes('A4:'))).toBe(true);
      const long = [...kfs(2500, 2500), { pose: {}, toNextMs: 1100, phase: 'rest' }];
      expect(issues(pattern({ keyframes: long })).some((m) => m.includes('A4:'))).toBe(true);
    });
    it('multiplica por el tempo del montaje y del ejercicio', () => {
      // 3000 ms × 0,75 × 0,75 = 1687,5 → válido; × 0,5 imposible por el límite del tempo
      const setups = { bodyweight: { tempo: 0.75 } };
      const exercises = [{ nameEn: 'X', setup: 'bodyweight', status: 'draft', tempo: 0.75 }];
      expect(issues(pattern({ setups, exercises }))).toEqual([]);
      // 2000 ms × 0,75 × 0,75 = 1125 → fuera
      expect(issues(pattern({ keyframes: kfs(1000, 1000), setups, exercises })).some((m) => m.includes('A4:'))).toBe(true);
      // 4500 ms × 1,5 × 1,5 = 10125 → fuera
      const slow = { bodyweight: { tempo: 1.5 } };
      const slowEx = [{ nameEn: 'X', setup: 'bodyweight', status: 'draft', tempo: 1.5 }];
      expect(issues(pattern({ keyframes: kfs(2250, 2250), setups: slow, exercises: slowEx })).some((m) => m.includes('A4:'))).toBe(true);
    });
    it('cycleMsOf suma pausas y tramos y redondea tras el tempo', () => {
      expect(cycleMsOf(pattern()['keyframes'] as AnimationPattern['keyframes'], 1)).toBe(3000);
      expect(cycleMsOf(pattern()['keyframes'] as AnimationPattern['keyframes'], 1.5)).toBe(4500);
      const odd = [{ pose: {}, toNextMs: 333, phase: 'rest' as const }, { pose: {}, toNextMs: 333, phase: 'rest' as const }];
      expect(cycleMsOf(odd, 1.5)).toBe(Math.round(333 * 1.5) * 2);
    });
  });

  describe('A5: esfuerzo', () => {
    const rest = [
      { pose: {}, toNextMs: 1500, phase: 'rest' },
      { pose: {}, toNextMs: 1500, phase: 'eccentric' },
    ];
    it('exige un tramo o pausa concentric o isometric', () => {
      expect(issues(pattern({ keyframes: rest })).some((m) => m.includes('A5:'))).toBe(true);
    });
    it('una pausa isométrica con holdMs > 0 cuenta', () => {
      const withHold = [{ ...rest[0], holdMs: 200, holdPhase: 'isometric' }, rest[1]];
      expect(issues(pattern({ keyframes: withHold }))).toEqual([]);
    });
    it('un holdPhase sin holdMs no cuenta', () => {
      const noHold = [{ ...rest[0], holdPhase: 'isometric' }, rest[1]];
      expect(issues(pattern({ keyframes: noHold })).some((m) => m.includes('A5:'))).toBe(true);
    });
  });

  describe('A6: contactos y selector', () => {
    it('los índices de contacts.segments deben ser menores que keyframes.length', () => {
      expect(issues(pattern({ contacts: [{ at: 'ankles', segments: [0, 1] }] }))).toEqual([]);
      expect(issues(pattern({ contacts: [{ at: 'ankles', segments: [2] }] })).some((m) => m.includes('A6:'))).toBe(true);
    });
    it('como máximo 4 fotogramas con selector verdadero o sin definir', () => {
      const mk = (n: number, off: number) =>
        Array.from({ length: n }, (_, i) => ({
          pose: {}, toNextMs: 600, phase: i === 0 ? 'concentric' : 'eccentric', ...(i < off ? { selector: false } : {}),
        }));
      expect(issues(pattern({ keyframes: mk(4, 0) }))).toEqual([]);
      expect(issues(pattern({ keyframes: mk(5, 0) })).some((m) => m.includes('A6:'))).toBe(true);
      expect(issues(pattern({ keyframes: mk(5, 1) }))).toEqual([]);
    });
  });

  describe('A7: revisión', () => {
    it('un ejercicio active exige reviewedAt', () => {
      const exercises = [{ nameEn: 'X', setup: 'bodyweight', status: 'active' }];
      expect(issues(pattern({ exercises })).some((m) => m.includes('A7:'))).toBe(true);
    });
    it('un ejercicio retired exige retiredReason', () => {
      const exercises = [{ nameEn: 'X', setup: 'bodyweight', status: 'retired' }];
      expect(issues(pattern({ exercises })).some((m) => m.includes('A7:'))).toBe(true);
      const ok = [{ nameEn: 'X', setup: 'bodyweight', status: 'retired', retiredReason: 'técnica dudosa' }];
      expect(issues(pattern({ exercises: ok }))).toEqual([]);
    });
    it('un borrador no exige nada y reviewedAt debe ser una fecha ISO', () => {
      const draft = [{ nameEn: 'X', setup: 'bodyweight', status: 'draft' }];
      expect(issues(pattern({ exercises: draft }))).toEqual([]);
      expect(animationExerciseSchema.safeParse({ nameEn: 'X', setup: 'a', status: 'active', reviewedAt: '12/12/2026' }).success).toBe(false);
    });
  });

  describe('A8: nameEn único en el patrón', () => {
    it('rechaza un nameEn repetido, aunque sea de otro estado', () => {
      const exercises = [
        { nameEn: 'Squat', setup: 'bodyweight', status: 'draft' },
        { nameEn: 'Squat', setup: 'bodyweight', status: 'draft' },
      ];
      expect(issues(pattern({ exercises })).some((m) => m.startsWith('exercises.1.nameEn|A8:'))).toBe(true);
    });
  });
});

describe('animationLibrarySchema', () => {
  const lib = (...patterns: Record<string, unknown>[]) => animationLibrarySchema.safeParse(patterns);
  const msgs = (r: ReturnType<typeof lib>) => (r.success ? [] : r.error.issues.map((i) => i.message));

  it('acepta patrones distintos', () => {
    const other = pattern({ id: 'curl', exercises: [{ nameEn: 'Barbell curl', setup: 'bodyweight', status: 'draft' }] });
    expect(lib(pattern(), other).success).toBe(true);
  });
  it('L1: rechaza ids de patrón repetidos', () => {
    const dup = pattern({ exercises: [{ nameEn: 'Other', setup: 'bodyweight', status: 'draft' }] });
    expect(msgs(lib(pattern(), dup)).some((m) => m.includes('L1:'))).toBe(true);
  });
  it('L2: un nameEn no retirado aparece en un solo patrón', () => {
    const other = pattern({ id: 'curl' });
    expect(msgs(lib(pattern(), other)).some((m) => m.includes('L2:'))).toBe(true);
  });
  it('L2: un nameEn retirado puede repetirse', () => {
    const retired = pattern({
      id: 'curl',
      exercises: [{ nameEn: 'Bodyweight squat', setup: 'bodyweight', status: 'retired', retiredReason: 'movido' }],
    });
    expect(lib(pattern(), retired).success).toBe(true);
  });
  it('rechaza más de 32 patrones', () => {
    const many = Array.from({ length: 33 }, (_, i) =>
      pattern({ id: `p${i}`, exercises: [{ nameEn: `Ex ${i}`, setup: 'bodyweight', status: 'draft' }] }),
    );
    expect(lib(...many).success).toBe(false);
    expect(lib(...many.slice(0, 32)).success).toBe(true);
  });
});

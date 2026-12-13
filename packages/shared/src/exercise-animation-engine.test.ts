import { describe, expect, it } from 'vitest';
import {
  ANIMATION_CHANNELS,
  ANIMATION_LIMITS,
  ANIMATION_PHASES,
  EASINGS,
  JOINT_LIMITS,
  REST_POSE,
  STAGE,
  animationLibrarySchema,
  animationPatternSchema,
  type AnimationLibrary,
  type AnimationPattern,
  type Pose,
} from './exercise-animation.ts';
import {
  checkAnimation,
  forwardKinematics,
  frameAt,
  indexAnimations,
  phaseIntensity,
  resolveAnimation,
  sampleAt,
  type ResolvedAnimation,
} from './exercise-animation-engine.ts';

const pose = (over: Partial<Pose> = {}): Pose => ({ ...REST_POSE, ...over });
const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 9);

// ---------------------------------------------------------------- fixtures

const SQUAT_ALT = 'Figura de lado, de pie: dobla cadera y rodillas hasta bajar y vuelve a estirarse.';
const CURL_ALT = 'Figura de lado, de pie: flexiona los codos para subir el peso y lo baja con control.';
const RAISE_ALT = 'Figura de frente, de pie: abre los brazos a los lados hasta la altura de los hombros y los baja.';

/** Sentadilla lateral: ancla en los tobillos, pie plano (ankle = knee - hip). */
const squat = (): AnimationPattern =>
  animationPatternSchema.parse({
    schemaVersion: 1, id: 'squat', view: 'side', author: 'ai-assistant', base: {}, anchor: 'ankles',
    alt: SQUAT_ALT,
    keyframes: [
      { pose: {}, toNextMs: 1500, phase: 'eccentric' },
      {
        pose: { hipL: 95, hipR: 95, kneeL: 100, kneeR: 100, ankleL: 5, ankleR: 5, spine: 20, shoulderL: 80, shoulderR: 80 },
        holdMs: 300, holdPhase: 'isometric', toNextMs: 1200, phase: 'concentric',
      },
    ],
    contacts: [{ at: 'ankles' }],
    setups: {
      bodyweight: {},
      barbell: { props: [{ kind: 'barbell', at: 'hands' }], offset: { shoulderL: 10, shoulderR: 10 } },
    },
    exercises: [
      { nameEn: 'Bodyweight squat', setup: 'bodyweight', status: 'active', reviewedAt: '2026-12-12' },
      { nameEn: 'Barbell back squat', setup: 'barbell', status: 'draft' },
      { nameEn: 'Old squat', setup: 'bodyweight', status: 'retired', retiredReason: 'reemplazado' },
    ],
  });

/** Curl lateral con 3 fotogramas y easings distintos. */
const curl = (): AnimationPattern =>
  animationPatternSchema.parse({
    schemaVersion: 1, id: 'elbow-flexion', view: 'side', author: 'human', base: {}, anchor: 'ankles',
    alt: CURL_ALT,
    keyframes: [
      { pose: {}, toNextMs: 1000, phase: 'concentric', easing: 'linear' },
      { pose: { elbowL: 140, elbowR: 140 }, holdMs: 300, holdPhase: 'isometric', toNextMs: 800, phase: 'eccentric', easing: 'ease-in' },
      { pose: { elbowL: 60, elbowR: 60 }, toNextMs: 700, phase: 'eccentric', easing: 'ease-out' },
    ],
    setups: { barbell: { props: [{ kind: 'barbell', at: 'hands' }] }, dumbbell: { props: [{ kind: 'dumbbell', at: 'handL' }, { kind: 'dumbbell', at: 'handR' }] } },
    exercises: [
      { nameEn: 'Barbell curl', setup: 'barbell', status: 'active', reviewedAt: '2026-12-12' },
      { nameEn: 'Dumbbell curl', setup: 'dumbbell', status: 'draft', tempo: 1.2 },
    ],
  });

/** Elevación lateral frontal: ancla en los tobillos. */
const raise = (): AnimationPattern =>
  animationPatternSchema.parse({
    schemaVersion: 1, id: 'frontal-shoulder', view: 'front', author: 'ai-assistant', base: {}, anchor: 'ankles',
    alt: RAISE_ALT,
    keyframes: [
      { pose: {}, toNextMs: 1500, phase: 'concentric' },
      { pose: { shoulderL: 90, shoulderR: 90 }, holdMs: 200, holdPhase: 'isometric', toNextMs: 1500, phase: 'eccentric' },
    ],
    setups: { dumbbells: { props: [{ kind: 'dumbbell', at: 'handL' }, { kind: 'dumbbell', at: 'handR' }] } },
    exercises: [{ nameEn: 'Dumbbell lateral raise', setup: 'dumbbells', status: 'active', reviewedAt: '2026-12-12' }],
  });

const resolved = (p: AnimationPattern, name: string): ResolvedAnimation => {
  const ex = p.exercises.find((e) => e.nameEn === name);
  if (!ex) throw new Error(`fixture sin ${name}`);
  return resolveAnimation(p, ex);
};

/** Copia profunda editable de una animación resuelta. */
const edit = (a: ResolvedAnimation): ResolvedAnimation => structuredClone(a);

// ---------------------------------------------------------------- golden: pose de reposo

describe('forwardKinematics: golden de la pose de reposo (lateral)', () => {
  const f = forwardKinematics(REST_POSE, 'side');
  it('da exactamente los puntos del ADR', () => {
    expect(f.points.root).toEqual({ x: 80, y: 55 });
    expect(f.points.waist).toEqual({ x: 80, y: 45 });
    expect(f.points.chestTop).toEqual({ x: 80, y: 32 });
    expect(f.points.shoulderL).toEqual({ x: 80, y: 32 });
    expect(f.points.shoulderR).toEqual({ x: 80, y: 32 });
    expect(f.points.headCenter).toEqual({ x: 80, y: 24 });
    expect(f.points.elbowL).toEqual({ x: 80, y: 46 });
    expect(f.points.wristL).toEqual({ x: 80, y: 58 });
    expect(f.points.handTipL).toEqual({ x: 80, y: 62 });
    expect(f.points.hipL).toEqual({ x: 80, y: 55 });
    expect(f.points.kneeL).toEqual({ x: 80, y: 74 });
    expect(f.points.ankleL).toEqual({ x: 80, y: 92 });
    expect(f.points.toeL).toEqual({ x: 87, y: 92 });
  });
  it('el lado R coincide con el L (se ve de lado)', () => {
    for (const k of ['shoulder', 'elbow', 'wrist', 'handTip', 'hip', 'knee', 'ankle', 'toe'] as const) {
      expect(f.points[`${k}R`], k).toEqual(f.points[`${k}L`]);
    }
  });
  it('el tobillo queda a ankleHeight del suelo', () => {
    expect(f.points.ankleL.y).toBe(STAGE.floorY - 2);
  });
  it('los efectores salen de los puntos', () => {
    expect(f.effectors.root).toEqual({ x: 80, y: 55 });
    expect(f.effectors.head).toEqual(f.points.headCenter);
    expect(f.effectors.chestTop).toEqual({ x: 80, y: 32 });
    expect(f.effectors.handL).toEqual(f.points.handTipL);
    expect(f.effectors.hands).toEqual({ x: 80, y: 62 });
    expect(f.effectors.kneeR).toEqual({ x: 80, y: 74 });
    expect(f.effectors.knees).toEqual({ x: 80, y: 74 });
    expect(f.effectors.ankles).toEqual({ x: 80, y: 92 });
    expect(f.effectors.toeL).toEqual({ x: 87, y: 92 });
    expect(f.effectors.toes).toEqual({ x: 87, y: 92 });
  });
});

describe('forwardKinematics: golden de la pose de reposo (frontal)', () => {
  const f = forwardKinematics(REST_POSE, 'front');
  it('da exactamente hombros y caderas del ADR (L a la derecha de la pantalla)', () => {
    expect(f.points.shoulderL).toEqual({ x: 88, y: 32 });
    expect(f.points.shoulderR).toEqual({ x: 72, y: 32 });
    expect(f.points.hipL).toEqual({ x: 84.5, y: 55 });
    expect(f.points.hipR).toEqual({ x: 75.5, y: 55 });
  });
  it('brazos y piernas cuelgan; el pie es un trazo corto hacia afuera', () => {
    expect(f.points.wristL).toEqual({ x: 88, y: 58 });
    expect(f.points.wristR).toEqual({ x: 72, y: 58 });
    expect(f.points.ankleL).toEqual({ x: 84.5, y: 92 });
    expect(f.points.ankleR).toEqual({ x: 75.5, y: 92 });
    expect(f.points.toeL.x).toBeGreaterThan(f.points.ankleL.x);
    expect(f.points.toeR.x).toBeLessThan(f.points.ankleR.x);
    expect(f.points.toeL.y).toBe(92);
  });
  it('cabeza y tronco igual que de lado', () => {
    expect(f.points.chestTop).toEqual({ x: 80, y: 32 });
    expect(f.points.headCenter).toEqual({ x: 80, y: 24 });
  });
});

// ---------------------------------------------------------------- golden: un caso por signo

describe('forwardKinematics: un caso por signo de la tabla de D1', () => {
  describe('lateral', () => {
    it('rootRot + inclina todo hacia delante (90 = plancha boca abajo)', () => {
      const f = forwardKinematics(pose({ rootRot: 90 }), 'side');
      near(f.points.chestTop.x, 80 + 23);
      near(f.points.chestTop.y, 55);
      near(f.points.ankleL.x, 80 - 37); // piernas hacia atrás
      near(f.points.ankleL.y, 55);
    });
    it('rootRot - tumba boca arriba (-90): el tronco apunta hacia atrás', () => {
      const f = forwardKinematics(pose({ rootRot: -90 }), 'side');
      near(f.points.chestTop.x, 80 - 23);
      near(f.points.ankleL.x, 80 + 37);
    });
    it('spine, chest y neck + flexionan hacia delante', () => {
      for (const ch of ['spine', 'chest', 'neck'] as const) {
        const f = forwardKinematics(pose({ [ch]: 30 }), 'side');
        expect(f.points.headCenter.x, ch).toBeGreaterThan(80);
      }
      const f = forwardKinematics(pose({ spine: 90 }), 'side');
      near(f.points.waist.x, 90);
      near(f.points.waist.y, 55);
    });
    it('twist se ignora', () => {
      expect(forwardKinematics(pose({ twist: 45 }), 'side')).toEqual(forwardKinematics(REST_POSE, 'side'));
    });
    it('clav + avanza el hombro 0,15 por grado', () => {
      const f = forwardKinematics(pose({ clavL: 20, clavR: 0 }), 'side');
      near(f.points.shoulderL.x, 83);
      near(f.points.shoulderL.y, 32);
      near(f.points.shoulderR.x, 80);
    });
    it('shoulder + lleva el brazo adelante (muñeca x > 80)', () => {
      const f = forwardKinematics(pose({ shoulderL: 90 }), 'side');
      near(f.points.elbowL.x, 94);
      near(f.points.elbowL.y, 32);
      expect(f.points.wristL.x).toBeGreaterThan(80);
      near(f.points.wristR.x, 80); // el otro no se mueve
    });
    it('elbow + lleva el antebrazo adelante', () => {
      const f = forwardKinematics(pose({ elbowL: 90 }), 'side');
      near(f.points.wristL.x, 92);
      near(f.points.wristL.y, 46);
    });
    it('wrist + lleva la mano adelante', () => {
      const f = forwardKinematics(pose({ wristL: 90 }), 'side');
      near(f.points.handTipL.x, 84);
      near(f.points.handTipL.y, 58);
    });
    it('hip + lleva el muslo adelante', () => {
      const f = forwardKinematics(pose({ hipL: 90 }), 'side');
      near(f.points.kneeL.x, 99);
      near(f.points.kneeL.y, 55);
    });
    it('knee + lleva la pierna hacia atrás', () => {
      const f = forwardKinematics(pose({ kneeL: 90 }), 'side');
      near(f.points.ankleL.x, 62);
      near(f.points.ankleL.y, 74);
    });
    it('ankle + (dorsiflexión) sube la punta', () => {
      const f = forwardKinematics(pose({ ankleL: 90 }), 'side');
      near(f.points.toeL.x, 80);
      near(f.points.toeL.y, 85);
    });
    it('el giro de la raíz arrastra a los brazos (cadena completa)', () => {
      const f = forwardKinematics(pose({ rootRot: 90 }), 'side');
      // el brazo cuelga del tórax inclinado: sale de (103, 55) y apunta hacia atrás (la gravedad no entra en el rig)
      near(f.points.wristL.x, 103 - 26);
      near(f.points.wristL.y, 55);
    });
  });

  describe('frontal', () => {
    it('rootRot + inclina hacia su izquierda (hacia +x en pantalla)', () => {
      const f = forwardKinematics(pose({ rootRot: 90 }), 'front');
      near(f.points.chestTop.x, 80 + 23);
    });
    it('spine + flexiona hacia su izquierda', () => {
      near(forwardKinematics(pose({ spine: 90 }), 'front').points.waist.x, 90);
    });
    it('twist acorta el ancho de hombros por cos(twist)', () => {
      const f = forwardKinematics(pose({ twist: 60 }), 'front');
      near(f.points.shoulderL.x, 84);
      near(f.points.shoulderR.x, 76);
      near(f.points.hipL.x, 84.5); // las caderas no giran
    });
    it('clav + sube el hombro 0,15 por grado', () => {
      const f = forwardKinematics(pose({ clavL: 20 }), 'front');
      near(f.points.shoulderL.y, 29);
      near(f.points.shoulderL.x, 88);
      near(f.points.shoulderR.y, 32);
    });
    it('shoulder + abduce: L va hacia +x y R hacia -x', () => {
      const f = forwardKinematics(pose({ shoulderL: 90, shoulderR: 90 }), 'front');
      near(f.points.elbowL.x, 88 + 14);
      near(f.points.elbowL.y, 32);
      near(f.points.elbowR.x, 72 - 14);
    });
    it('elbow + sigue el sentido de la abducción de su lado', () => {
      const f = forwardKinematics(pose({ elbowL: 90, elbowR: 90 }), 'front');
      near(f.points.wristL.x, 88 + 12);
      near(f.points.wristR.x, 72 - 12);
    });
    it('wrist + sigue el sentido de la abducción de su lado', () => {
      const f = forwardKinematics(pose({ wristL: 90, wristR: 90 }), 'front');
      near(f.points.handTipL.x, 88 + 4);
      near(f.points.handTipR.x, 72 - 4);
    });
    it('hip + abduce: L hacia +x y R hacia -x', () => {
      const f = forwardKinematics(pose({ hipL: 90, hipR: 90 }), 'front');
      near(f.points.kneeL.x, 84.5 + 19);
      near(f.points.kneeR.x, 75.5 - 19);
    });
    it('knee + sigue el sentido de la abducción de su lado', () => {
      const f = forwardKinematics(pose({ kneeL: 90, kneeR: 90 }), 'front');
      near(f.points.ankleL.x, 84.5 + 18);
      near(f.points.ankleR.x, 75.5 - 18);
    });
    it('ankle + (inversión) sube el trazo del pie, en espejo', () => {
      const f = forwardKinematics(pose({ ankleL: 90, ankleR: 90 }), 'front');
      expect(f.points.toeL.y).toBeLessThan(f.points.ankleL.y);
      expect(f.points.toeR.y).toBeLessThan(f.points.ankleR.y);
      near(f.points.toeL.x, f.points.ankleL.x);
    });
  });

  it('es pura y determinista', () => {
    const p = pose({ shoulderL: 33.3, kneeR: 71.7, rootRot: 12 });
    expect(forwardKinematics(p, 'side')).toEqual(forwardKinematics(p, 'side'));
  });
});

describe('forwardKinematics: ancla', () => {
  it('traslada la figura para que el efector quede en `at` (sin rotarla)', () => {
    const p = pose({ rootRot: 20, kneeL: 40, kneeR: 40, hipL: 50, hipR: 50, shoulderL: 70 });
    const free = forwardKinematics(p, 'side');
    for (const effector of ['ankles', 'hands', 'toes', 'root', 'head', 'kneeL'] as const) {
      const at = { x: 50, y: 90 };
      const f = forwardKinematics(p, 'side', { effector, at });
      expect(Math.hypot(f.effectors[effector].x - at.x, f.effectors[effector].y - at.y)).toBeLessThan(1e-9);
      const dx = f.points.root.x - free.points.root.x;
      const dy = f.points.root.y - free.points.root.y;
      for (const k of Object.keys(free.points) as (keyof typeof free.points)[]) {
        near(f.points[k].x - free.points[k].x, dx);
        near(f.points[k].y - free.points[k].y, dy);
      }
    }
  });
});

// ---------------------------------------------------------------- resolveAnimation

describe('resolveAnimation: capas', () => {
  const layered = (): AnimationPattern =>
    animationPatternSchema.parse({
      schemaVersion: 1, id: 'layers', view: 'side', author: 'human', anchor: 'ankles', alt: SQUAT_ALT,
      base: { elbowL: 10, kneeL: 20 },
      keyframes: [
        { pose: { shoulderL: 30 }, toNextMs: 1000, phase: 'concentric' },
        { pose: { shoulderL: 60, kneeR: 50 }, toNextMs: 1000, phase: 'eccentric' },
        { pose: { elbowL: 15 }, toNextMs: 1000, phase: 'rest' },
      ],
      setups: {
        s: {
          offset: { hipL: 5, rootX: 2 }, tempo: 1.2, view: 'front', alt: 'Figura de frente, montaje con su propia descripción.',
          pose: [{ shoulderL: 40 }, {}, { kneeL: 99 }], props: [{ kind: 'box', at: { x: 20, y: 80 }, w: 10, h: 10 }],
        },
        plain: {},
      },
      exercises: [
        {
          nameEn: 'Layered', setup: 's', status: 'draft', tempo: 1.25, anchor: 'hands',
          offset: { hipL: 3 }, pose: [{}, { shoulderL: 70 }], props: [{ kind: 'barbell', at: 'hands' }],
        },
        { nameEn: 'Plain', setup: 'plain', status: 'draft' },
        { nameEn: 'SetupOnly', setup: 's', status: 'draft' },
      ],
    });
  const named = (p: AnimationPattern, n: string) => resolveAnimation(p, p.exercises.find((e) => e.nameEn === n)!);

  it('parte del reposo, aplica base y arrastra los fotogramas', () => {
    const r = named(layered(), 'Plain');
    expect(r.keyframes).toHaveLength(3);
    expect(r.keyframes[0]!.pose).toEqual(pose({ elbowL: 10, kneeL: 20, shoulderL: 30 }));
    expect(r.keyframes[1]!.pose).toEqual(pose({ elbowL: 10, kneeL: 20, shoulderL: 60, kneeR: 50 }));
    expect(r.keyframes[2]!.pose).toEqual(pose({ elbowL: 15, kneeL: 20, shoulderL: 60, kneeR: 50 }));
  });
  it('rellena los valores por defecto del fotograma', () => {
    const r = named(layered(), 'Plain').keyframes[0]!;
    expect(r).toMatchObject({ holdMs: 0, holdPhase: 'rest', easing: 'ease-in-out', selector: true, toNextMs: 1000, phase: 'concentric' });
  });
  it('la capa del montaje manda sobre el patrón, con arrastre por índice, y se suma el offset', () => {
    const r = named(layered(), 'SetupOnly');
    // shoulderL: montaje 40 desde el 0 (arrastra al 1 y 2); offset hipL 5 y rootX 2 se suman en todos
    expect(r.keyframes.map((k) => k.pose.shoulderL)).toEqual([40, 40, 40]);
    // kneeL: patrón 20 en 0 y 1; el montaje lo fija en 99 solo desde el índice 2
    expect(r.keyframes.map((k) => k.pose.kneeL)).toEqual([20, 20, 99]);
    expect(r.keyframes.map((k) => k.pose.hipL)).toEqual([5, 5, 5]);
    expect(r.keyframes.map((k) => k.pose.rootX)).toEqual([82, 82, 82]);
    // los canales que la capa no toca siguen el patrón
    expect(r.keyframes.map((k) => k.pose.kneeR)).toEqual([0, 50, 50]);
  });
  it('el ejercicio manda sobre el montaje y los offsets de ambos se suman', () => {
    const r = named(layered(), 'Layered');
    // shoulderL: montaje 40 (0..), ejercicio 70 desde el 1
    expect(r.keyframes.map((k) => k.pose.shoulderL)).toEqual([40, 70, 70]);
    expect(r.keyframes.map((k) => k.pose.hipL)).toEqual([8, 8, 8]);
  });
  it('view, anchor, props y alt salen del ejercicio, si no del montaje, si no del patrón', () => {
    const p = layered();
    const full = named(p, 'Layered');
    expect(full).toMatchObject({ view: 'front', anchor: 'hands', patternId: 'layers', setup: 's', nameEn: 'Layered', author: 'human' });
    expect(full.props).toEqual([{ kind: 'barbell', at: 'hands' }]);
    expect(full.alt).toBe('Figura de frente, montaje con su propia descripción.');
    const setupOnly = named(p, 'SetupOnly');
    expect(setupOnly.anchor).toBe('ankles');
    expect(setupOnly.props).toEqual([{ kind: 'box', at: { x: 20, y: 80 }, w: 10, h: 10 }]);
    const plain = named(p, 'Plain');
    expect(plain).toMatchObject({ view: 'side', anchor: 'ankles', alt: SQUAT_ALT, props: [] });
  });
  it('el tempo es el producto de montaje y ejercicio y escala pausas y tramos', () => {
    const p = layered();
    const r = named(p, 'Layered'); // 1,2 × 1,25 = 1,5
    expect(r.keyframes.map((k) => k.toNextMs)).toEqual([1500, 1500, 1500]);
    expect(r.cycleMs).toBe(4500);
    expect(named(p, 'Plain').cycleMs).toBe(3000);
  });
  it('cycleMs = Σ holdMs + toNextMs resueltos y los contactos llevan segments null si faltan', () => {
    const r = resolved(squat(), 'Bodyweight squat');
    expect(r.cycleMs).toBe(3000);
    expect(r.keyframes.reduce((s, k) => s + k.holdMs + k.toNextMs, 0)).toBe(r.cycleMs);
    expect(r.contacts).toEqual([{ at: 'ankles', segments: null }]);
    const withSegs = squat();
    withSegs.contacts = [{ at: 'ankles', segments: [0] }];
    expect(resolved(withSegs, 'Bodyweight squat').contacts).toEqual([{ at: 'ankles', segments: [0] }]);
  });
  it('un montaje inexistente lanza un error claro', () => {
    const p = squat();
    expect(() => resolveAnimation(p, { nameEn: 'X', setup: 'missing', status: 'draft' })).toThrow(/missing/u);
  });
  it('no muta el patrón ni el ejercicio y es determinista', () => {
    const p = layered();
    const before = structuredClone(p);
    const a = named(p, 'Layered');
    const b = named(p, 'Layered');
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(p).toEqual(before);
  });
});

describe('indexAnimations', () => {
  const lib = (): AnimationLibrary => animationLibrarySchema.parse([squat(), curl()]);
  it('por defecto indexa solo los activos, por nameEn', () => {
    const idx = indexAnimations(lib());
    expect([...idx.keys()].sort()).toEqual(['Barbell curl', 'Bodyweight squat']);
    expect(idx.get('Bodyweight squat')?.patternId).toBe('squat');
  });
  it('includeDraft suma los borradores y nunca los retirados', () => {
    const idx = indexAnimations(lib(), { includeDraft: true });
    expect([...idx.keys()].sort()).toEqual(['Barbell back squat', 'Barbell curl', 'Bodyweight squat', 'Dumbbell curl']);
    expect(idx.has('Old squat')).toBe(false);
  });
  it('una biblioteca vacía da un índice vacío', () => {
    expect(indexAnimations([]).size).toBe(0);
  });
});

// ---------------------------------------------------------------- sampleAt

describe('sampleAt', () => {
  const anim = resolved(curl(), 'Barbell curl'); // 3 fotogramas: [0: 1000 lineal], [1: hold 300 + 800 ease-in], [2: 700 ease-out]
  const E0 = 0;
  const E1 = 140;
  const E2 = 60;

  it('en t = 0 es el fotograma 0 con la fase de su tramo', () => {
    const s = sampleAt(anim, 0);
    expect(s.pose).toEqual(anim.keyframes[0]!.pose);
    expect(s).toMatchObject({ phase: 'concentric', keyframe: 0, segmentProgress: 0 });
  });
  it('en los bordes de cada tramo cae exactamente en el fotograma', () => {
    expect(sampleAt(anim, 1000).pose.elbowL).toBe(E1); // fin del tramo 0, inicio de la pausa del 1
    expect(sampleAt(anim, 1000)).toMatchObject({ keyframe: 1, phase: 'isometric', segmentProgress: 0 });
    expect(sampleAt(anim, 1299).pose.elbowL).toBe(E1); // aún en la pausa
    expect(sampleAt(anim, 1300)).toMatchObject({ keyframe: 1, phase: 'eccentric' }); // empieza el tramo 1
    expect(sampleAt(anim, 1300).pose.elbowL).toBe(E1);
    expect(sampleAt(anim, 2100).pose.elbowL).toBe(E2); // fin del tramo 1
    expect(sampleAt(anim, 2100)).toMatchObject({ keyframe: 2, phase: 'eccentric' });
  });
  it('lineal: a mitad de tramo, el punto medio', () => {
    const s = sampleAt(anim, 500);
    expect(s.pose.elbowL).toBeCloseTo((E0 + E1) / 2, 9);
    expect(s.segmentProgress).toBeCloseTo(0.5, 9);
  });
  it('ease-in: a mitad de tramo, un cuarto del recorrido', () => {
    const s = sampleAt(anim, 1300 + 400);
    expect(s.pose.elbowL).toBeCloseTo(E1 + (E2 - E1) * 0.25, 9);
  });
  it('ease-out: a mitad de tramo, tres cuartos del recorrido', () => {
    const s = sampleAt(anim, 2100 + 350); // vuelve al fotograma 0
    expect(s.pose.elbowL).toBeCloseTo(E2 + (E0 - E2) * 0.75, 9);
  });
  it('ease-in-out: 2t² en la primera mitad y 1 - 2(1-t)² en la segunda', () => {
    const a = resolved(squat(), 'Bodyweight squat'); // tramo 0: 1500 ms ease-in-out (por defecto)
    const k1 = a.keyframes[1]!.pose.hipL;
    expect(sampleAt(a, 375).pose.hipL).toBeCloseTo(k1 * 0.125, 9); // t = 0,25
    expect(sampleAt(a, 750).pose.hipL).toBeCloseTo(k1 * 0.5, 9);
    expect(sampleAt(a, 1125).pose.hipL).toBeCloseTo(k1 * 0.875, 9); // t = 0,75
  });
  it('el último tramo vuelve al fotograma 0 y el bucle es continuo', () => {
    const a = resolved(squat(), 'Bodyweight squat');
    expect(sampleAt(a, a.cycleMs)).toEqual(sampleAt(a, 0));
    expect(sampleAt(a, a.cycleMs * 3 + 750)).toEqual(sampleAt(a, 750));
    const near0 = sampleAt(a, a.cycleMs - 1).pose;
    for (const c of ANIMATION_CHANNELS) expect(Math.abs(near0[c] - a.keyframes[0]!.pose[c]), c).toBeLessThan(0.5);
  });
  it('t negativo se toma módulo cycleMs', () => {
    const a = resolved(squat(), 'Bodyweight squat');
    expect(sampleAt(a, -750)).toEqual(sampleAt(a, a.cycleMs - 750));
  });
  it('a 0,5× el ciclo dura el doble (quien llama multiplica t por 0,5)', () => {
    const a = resolved(squat(), 'Bodyweight squat');
    const speed = 0.5;
    for (const t of [0, 400, 750, 1234, 2999]) {
      // con 0,5× la figura tarda el doble en llegar al estado que a 1× alcanza en t
      expect(sampleAt(a, 2 * t * speed)).toEqual(sampleAt(a, t));
    }
    expect(sampleAt(a, 2 * a.cycleMs * speed)).toEqual(sampleAt(a, 0));
  });
  it('es determinista', () => {
    expect(sampleAt(anim, 1234.5)).toEqual(sampleAt(anim, 1234.5));
  });
  it('los valores interpolados quedan entre los de los fotogramas vecinos, con todos los easings', () => {
    for (const easing of EASINGS) {
      const p = curl();
      p.keyframes = p.keyframes.map((k) => ({ ...k, easing }));
      const a = resolveAnimation(p, p.exercises[0]!);
      let t = 0;
      for (let i = 0; i < a.keyframes.length; i++) {
        const k = a.keyframes[i]!;
        const next = a.keyframes[(i + 1) % a.keyframes.length]!;
        t += k.holdMs;
        for (let step = 0; step <= 20; step++) {
          const s = sampleAt(a, t + (k.toNextMs * step) / 21);
          for (const c of ANIMATION_CHANNELS) {
            const lo = Math.min(k.pose[c], next.pose[c]) - 1e-9;
            const hi = Math.max(k.pose[c], next.pose[c]) + 1e-9;
            expect(s.pose[c] >= lo && s.pose[c] <= hi, `${easing} ${c}`).toBe(true);
          }
        }
        t += k.toNextMs;
      }
    }
  });
  it('un canal sin cambios no se mueve', () => {
    for (const t of [0, 300, 1700, 2999]) expect(sampleAt(anim, t).pose.kneeL).toBe(0);
  });
});

// ---------------------------------------------------------------- frameAt y ancla

describe('frameAt', () => {
  it('con ancla ankles, los tobillos no se mueven en ningún cuadro', () => {
    const a = resolved(squat(), 'Bodyweight squat');
    const first = frameAt(a, 0).frame.effectors.ankles;
    for (let t = 0; t < a.cycleMs; t += 97) {
      const e = frameAt(a, t).frame.effectors.ankles;
      expect(Math.hypot(e.x - first.x, e.y - first.y), `t=${t}`).toBeLessThan(1e-9);
    }
    expect(first).toEqual({ x: 80, y: 92 });
  });
  it('con ancla root manda la raíz del muestreo', () => {
    const p = squat();
    p.anchor = 'root';
    p.keyframes[1]!.pose = { ...p.keyframes[1]!.pose, rootY: 60 };
    const a = resolveAnimation(p, p.exercises[0]!);
    expect(frameAt(a, 0).frame.points.root).toEqual({ x: 80, y: 55 });
    expect(frameAt(a, 1500 + 300).frame.points.root).toEqual({ x: 80, y: 60 });
  });
  it('el ancla se resuelve con la raíz del fotograma 0 (rootX/rootY de base)', () => {
    const p = squat();
    p.base = { rootX: 60 };
    const a = resolveAnimation(p, p.exercises[0]!);
    expect(frameAt(a, 700).frame.effectors.ankles.x).toBeCloseTo(60, 9);
  });
  it('devuelve la fase y el fotograma de sampleAt', () => {
    const a = resolved(squat(), 'Bodyweight squat');
    const r = frameAt(a, 1600);
    expect(r).toMatchObject({ phase: 'isometric', keyframe: 1 });
  });
});

describe('phaseIntensity', () => {
  it('es total: concentric e isometric son strong; eccentric y rest, normal', () => {
    expect(ANIMATION_PHASES.map((p) => [p, phaseIntensity(p)])).toEqual([
      ['concentric', 'strong'], ['eccentric', 'normal'], ['isometric', 'strong'], ['rest', 'normal'],
    ]);
  });
});

// ---------------------------------------------------------------- checkAnimation

describe('checkAnimation', () => {
  const fixtures: [string, ResolvedAnimation][] = [
    ['sentadilla', resolved(squat(), 'Bodyweight squat')],
    ['sentadilla con barra', resolved(squat(), 'Barbell back squat')],
    ['curl', resolved(curl(), 'Barbell curl')],
    ['curl con mancuernas y tempo', resolved(curl(), 'Dumbbell curl')],
    ['elevación lateral', resolved(raise(), 'Dumbbell lateral raise')],
  ];
  it.each(fixtures)('%s: sin incidencias', (_n, a) => {
    expect(checkAnimation(a)).toEqual([]);
  });

  it('rom: un ángulo fuera del rango de la vista (rodilla 160 en lateral)', () => {
    const a = edit(resolved(squat(), 'Bodyweight squat'));
    a.keyframes[1]!.pose.kneeL = JOINT_LIMITS.side.kneeL[1] + 5;
    const found = checkAnimation(a);
    expect(found.some((i) => i.code === 'rom' && i.detail.includes('kneeL'))).toBe(true);
  });
  it('rom: respeta el rango de la vista (codo -20 vale en frontal y no en lateral)', () => {
    const side = edit(resolved(curl(), 'Barbell curl'));
    side.keyframes[1]!.pose.elbowL = -20;
    expect(checkAnimation(side).some((i) => i.code === 'rom' && i.detail.includes('elbowL'))).toBe(true);
    const front = edit(resolved(raise(), 'Dumbbell lateral raise'));
    front.keyframes[1]!.pose.elbowL = -20;
    expect(checkAnimation(front).some((i) => i.code === 'rom')).toBe(false);
  });
  it('rom: los extremos del rango son válidos', () => {
    const a = edit(resolved(curl(), 'Barbell curl'));
    a.keyframes[1]!.pose.elbowL = JOINT_LIMITS.side.elbowL[1];
    expect(checkAnimation(a).some((i) => i.code === 'rom')).toBe(false);
  });
  it('bounds: la figura fuera del escenario con margen', () => {
    const a = edit(resolved(squat(), 'Bodyweight squat'));
    a.anchor = 'root';
    a.keyframes[1]!.pose.rootX = STAGE.width; // la figura se sale por la derecha
    expect(checkAnimation(a).some((i) => i.code === 'bounds')).toBe(true);
  });
  it('bounds: el margen cuenta (un punto a margin - 0,1 falla)', () => {
    const a = edit(resolved(curl(), 'Barbell curl'));
    a.anchor = 'root';
    for (const k of a.keyframes) k.pose.rootX = STAGE.margin - 0.1; // el tobillo y la espalda quedan en x < margin
    expect(checkAnimation(a).some((i) => i.code === 'bounds')).toBe(true);
  });
  it('floor: una parte del cuerpo bajo el suelo', () => {
    const a = edit(resolved(squat(), 'Bodyweight squat'));
    a.anchor = 'root';
    for (const k of a.keyframes) k.pose.rootY = 70; // los tobillos quedan en y = 107 > 94
    expect(checkAnimation(a).some((i) => i.code === 'floor')).toBe(true);
  });
  it('floor: apoyar exactamente en el suelo es válido', () => {
    const a = edit(resolved(curl(), 'Barbell curl'));
    a.anchor = 'root';
    for (const k of a.keyframes) k.pose.rootY = STAGE.floorY - 37; // toe y = 57 + 37 = 94 exacto
    expect(checkAnimation(a).some((i) => i.code === 'floor')).toBe(false);
  });
  it('contact: un efector en contacto que se desliza más de 1,5 unidades', () => {
    const a = edit(resolved(curl(), 'Barbell curl'));
    a.anchor = 'root';
    a.contacts = [{ at: 'ankles', segments: null }];
    a.keyframes[1]!.pose.kneeL = 40; // el tobillo L se mueve con la raíz fija
    a.keyframes[1]!.pose.kneeR = 40;
    const found = checkAnimation(a).filter((i) => i.code === 'contact');
    expect(found.length).toBeGreaterThan(0);
    expect(found[0]!.detail).toContain('ankles');
  });
  it('contact: solo mira los tramos indicados en segments', () => {
    const a = edit(resolved(curl(), 'Barbell curl'));
    a.anchor = 'root';
    a.keyframes[1]!.pose.kneeL = 40;
    a.keyframes[1]!.pose.kneeR = 40;
    // el tramo 2 (de 1 a 2) no cambia las rodillas: 2→0 sí las devuelve; el tramo 0 sí las mueve
    a.keyframes[2]!.pose.kneeL = 40;
    a.keyframes[2]!.pose.kneeR = 40;
    a.contacts = [{ at: 'ankles', segments: [1] }]; // 1→2: sin cambio de rodillas
    expect(checkAnimation(a).some((i) => i.code === 'contact')).toBe(false);
    a.contacts = [{ at: 'ankles', segments: [0] }];
    expect(checkAnimation(a).some((i) => i.code === 'contact')).toBe(true);
  });
  it('contact: con el ancla en el mismo efector no hay deslizamiento', () => {
    const a = resolved(squat(), 'Bodyweight squat');
    expect(a.contacts).toEqual([{ at: 'ankles', segments: null }]);
    expect(checkAnimation(a).some((i) => i.code === 'contact')).toBe(false);
  });
  it('loop: un ciclo fuera de 1500..6000 ms o que no suma los tramos', () => {
    const a = edit(resolved(squat(), 'Bodyweight squat'));
    a.cycleMs = 6001;
    expect(checkAnimation(a).some((i) => i.code === 'loop')).toBe(true);
    const b = edit(resolved(squat(), 'Bodyweight squat'));
    b.cycleMs = 1499;
    expect(checkAnimation(b).some((i) => i.code === 'loop')).toBe(true);
    const c = edit(resolved(squat(), 'Bodyweight squat'));
    c.cycleMs = 3100; // no coincide con Σ de pausas y tramos
    expect(checkAnimation(c).some((i) => i.code === 'loop')).toBe(true);
  });
  it('loop: un valor no finito rompe la continuidad', () => {
    const a = edit(resolved(squat(), 'Bodyweight squat'));
    a.keyframes[1]!.pose.kneeL = Number.NaN;
    expect(checkAnimation(a).some((i) => i.code === 'loop')).toBe(true);
  });
  it('size: más de 3072 bytes de JSON minificado', () => {
    const a = edit(resolved(squat(), 'Bodyweight squat'));
    a.props = Array.from({ length: 120 }, () => ({ kind: 'barbell' as const, at: 'hands' as const }));
    expect(JSON.stringify(a).length).toBeGreaterThan(ANIMATION_LIMITS.resolvedMaxBytes);
    expect(checkAnimation(a).some((i) => i.code === 'size')).toBe(true);
  });
  it('size: 8 fotogramas completos pesan entre 1 KB y 3 KB y pasan', () => {
    const p = animationPatternSchema.parse({
      schemaVersion: 1, id: 'olympic', view: 'side', author: 'human', base: {}, anchor: 'ankles', alt: SQUAT_ALT,
      keyframes: Array.from({ length: 8 }, (_, i) => ({
        pose: { elbowL: 10 + i * 5, shoulderL: 5 + i * 3 }, toNextMs: 600, phase: i % 2 === 0 ? 'concentric' : 'eccentric',
        ...(i > 3 ? { selector: false } : {}),
      })),
      setups: { s: { props: [{ kind: 'barbell', at: 'hands' }] } },
      exercises: [{ nameEn: 'Eight', setup: 's', status: 'draft' }],
    });
    const a = resolveAnimation(p, p.exercises[0]!);
    const bytes = new TextEncoder().encode(JSON.stringify(a)).length;
    expect(bytes).toBeGreaterThan(1024);
    expect(bytes).toBeLessThanOrEqual(ANIMATION_LIMITS.resolvedMaxBytes);
    expect(checkAnimation(a)).toEqual([]);
  });
  it('size: el límite es inclusivo en 3072 bytes', () => {
    const a = edit(resolved(squat(), 'Bodyweight squat'));
    const pad = (n: number) => {
      a.alt = 'x'.repeat(n);
      return new TextEncoder().encode(JSON.stringify(a)).length;
    };
    const base = pad(0);
    expect(pad(ANIMATION_LIMITS.resolvedMaxBytes - base)).toBe(ANIMATION_LIMITS.resolvedMaxBytes);
    expect(checkAnimation(a).some((i) => i.code === 'size')).toBe(false);
    pad(ANIMATION_LIMITS.resolvedMaxBytes - base + 1);
    expect(checkAnimation(a).some((i) => i.code === 'size')).toBe(true);
  });
  it('samples: más muestras no cambian el resultado de una animación válida y 0 muestras sigue revisando los fotogramas', () => {
    const a = resolved(squat(), 'Bodyweight squat');
    expect(checkAnimation(a, { samples: 240 })).toEqual([]);
    const bad = edit(a);
    bad.keyframes[1]!.pose.kneeL = 200;
    expect(checkAnimation(bad, { samples: 1 }).some((i) => i.code === 'rom')).toBe(true);
  });
  it('cada incidencia lleva el instante (at, en ms dentro del ciclo) y un detalle', () => {
    const a = edit(resolved(squat(), 'Bodyweight squat'));
    a.keyframes[1]!.pose.kneeL = 200;
    const rom = checkAnimation(a).find((i) => i.code === 'rom')!;
    expect(rom.at).toBeGreaterThanOrEqual(0);
    expect(rom.at).toBeLessThan(a.cycleMs);
    expect(rom.detail.length).toBeGreaterThan(0);
  });
});

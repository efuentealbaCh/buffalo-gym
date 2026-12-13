/** Animaciones de ejecución propias (ADR 0016, D1): rig 2D con ángulos anatómicos por fotograma clave, en capas patrón → montaje → ejercicio. */
import { z } from 'zod';

export const ANIMATION_VIEWS = ['side', 'front'] as const;
export type AnimationView = (typeof ANIMATION_VIEWS)[number];

/** Canales de una pose: rootX/rootY en unidades del escenario; el resto, ángulos anatómicos en grados (tabla de signos del ADR). */
export const ANIMATION_CHANNELS = [
  'rootX', 'rootY', 'rootRot', 'spine', 'chest', 'neck', 'twist',
  'clavL', 'shoulderL', 'elbowL', 'wristL', 'clavR', 'shoulderR', 'elbowR', 'wristR',
  'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR',
] as const;
export type AnimationChannel = (typeof ANIMATION_CHANNELS)[number];
export type Pose = Record<AnimationChannel, number>;
export type PartialPose = Partial<Pose>;

export const STAGE = { width: 160, height: 100, floorY: 94, margin: 2 } as const;
/** Largos en unidades del escenario. Es geometría del esqueleto (contrato de datos), no del dibujo: el trazo, el color y la cabeza los pone la web. */
export const ANIMATION_RIG = {
  headRadius: 5, neck: 3, chest: 13, spine: 10, upperArm: 14, forearm: 12, hand: 4,
  thigh: 19, shin: 18, foot: 7, ankleHeight: 2, shoulderHalfWidth: 8, hipHalfWidth: 4.5, clavShiftPerDeg: 0.15,
} as const;
/** Raíz de la pose de reposo: el tobillo queda en floorY - ankleHeight. */
export const REST_ROOT = { x: 80, y: 55 } as const;
/** Pose de reposo: todos los canales en 0 y la raíz en REST_ROOT. */
export const REST_POSE: Readonly<Pose> = Object.freeze(
  Object.fromEntries(
    ANIMATION_CHANNELS.map((c) => [c, c === 'rootX' ? REST_ROOT.x : c === 'rootY' ? REST_ROOT.y : 0]),
  ) as Pose,
);

type Range = readonly [min: number, max: number];
/** Orientativos (rangos activos habituales). Atrapan errores de datos; no validan técnica. */
export const JOINT_LIMITS: Record<AnimationView, Record<Exclude<AnimationChannel, 'rootX' | 'rootY'>, Range>> = {
  side: {
    rootRot: [-180, 180], spine: [-30, 60], chest: [-25, 45], neck: [-45, 60], twist: [-60, 60],
    clavL: [-20, 20], clavR: [-20, 20], shoulderL: [-60, 185], shoulderR: [-60, 185],
    elbowL: [0, 150], elbowR: [0, 150], wristL: [-70, 80], wristR: [-70, 80],
    hipL: [-30, 135], hipR: [-30, 135], kneeL: [0, 155], kneeR: [0, 155], ankleL: [-50, 30], ankleR: [-50, 30],
  },
  front: {
    rootRot: [-180, 180], spine: [-35, 35], chest: [-30, 30], neck: [-40, 40], twist: [-60, 60],
    clavL: [-10, 30], clavR: [-10, 30], shoulderL: [-45, 185], shoulderR: [-45, 185],
    elbowL: [-150, 150], elbowR: [-150, 150], wristL: [-45, 45], wristR: [-45, 45],
    hipL: [-30, 70], hipR: [-30, 70], kneeL: [-150, 150], kneeR: [-150, 150], ankleL: [-30, 30], ankleR: [-30, 30],
  },
};

/** Puntos del cuerpo que pueden anclarse, sostener equipo o tener contacto. hands/knees/ankles/toes = punto medio. */
export const EFFECTORS = [
  'root', 'head', 'chestTop', 'handL', 'handR', 'hands', 'kneeL', 'kneeR', 'knees',
  'ankleL', 'ankleR', 'ankles', 'toeL', 'toeR', 'toes',
] as const;
export type Effector = (typeof EFFECTORS)[number];

export const EASINGS = ['linear', 'ease-in-out', 'ease-in', 'ease-out'] as const; // cuadráticas, sin rebote
export type Easing = (typeof EASINGS)[number];
/** concentric/isometric resaltan fuerte el mapa; eccentric/rest, normal (D2). */
export const ANIMATION_PHASES = ['concentric', 'eccentric', 'isometric', 'rest'] as const;
export type AnimationPhase = (typeof ANIMATION_PHASES)[number];

export const ANIMATION_LIMITS = {
  keyframesMin: 2, keyframesMax: 8, selectorMax: 4,
  segmentMinMs: 300, segmentMaxMs: 2_500, holdMaxMs: 1_500,
  cycleMinMs: 1_500, cycleMaxMs: 6_000, // a 1×, después de aplicar tempo
  tempoMin: 0.75, tempoMax: 1.5,
  propsMax: 8, exercisesPerPatternMax: 25, patternsMax: 32,
  contactTolerance: 1.5, // unidades del escenario
  resolvedMaxBytes: 3_072, // JSON minificado de una animación resuelta (D1 del usuario: 1 a 3 KB)
  patternFileMaxBytes: 10_240, // archivo de patrón con todos sus ejercicios
  libraryMaxBytes: 163_840, // suma de los archivos de patrón
} as const;

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/u).max(40);
const num = z.number().finite();
const partialPoseSchema = z.partialRecord(z.enum(ANIMATION_CHANNELS), num);
const point = z.object({ x: num.min(0).max(STAGE.width), y: num.min(0).max(STAGE.height) });
const angle = num.min(-180).max(180);
/** Descripción textual (alternativa de la animación): 20..240 caracteres, termina en punto, sin «;» ni saltos de línea. */
export const animationAltSchema = z.string().min(20).max(240).regex(/^[^;\n]+\.$/u);

export const HELD_PROPS = ['barbell', 'ezbar', 'trapbar', 'dumbbell', 'kettlebell', 'plate', 'medball', 'handle', 'rope'] as const;
export const animationPropSchema = z.union([
  z.object({ kind: z.literal('bench'), at: point, length: num.min(10).max(60), angle }), // tabla con patas
  z.object({ kind: z.literal('box'), at: point, w: num.min(4).max(60), h: num.min(4).max(40) }),
  z.object({ kind: z.literal('pad'), at: point, w: num.min(2).max(40), h: num.min(2).max(40), angle }), // asiento, respaldo, rodillo
  z.object({ kind: z.literal('bar'), at: point }), // barra fija o paralela
  z.object({ kind: z.literal('rails'), x: num.min(0).max(STAGE.width), top: num.min(0), bottom: num.max(STAGE.height) }), // Smith o rack
  z.object({ kind: z.literal('ball'), at: point, r: num.min(4).max(16) }),
  z.object({ kind: z.literal('pulley'), id, at: point }),
  z.object({ kind: z.enum(HELD_PROPS), at: z.enum(EFFECTORS) }), // se mueve con el efector
  z.object({ kind: z.literal('cable'), from: id, to: z.enum(EFFECTORS) }), // from = id de una polea
  z.object({ kind: z.literal('band'), from: point, to: z.enum(EFFECTORS) }),
  z.object({ kind: z.literal('lever'), pivot: point, to: z.enum(EFFECTORS) }), // brazo de máquina, landmine
]);
export type AnimationProp = z.infer<typeof animationPropSchema>;

export const keyframeSchema = z.object({
  pose: partialPoseSchema, // canales que cambian respecto del fotograma anterior (el 0, respecto de base)
  holdMs: z.number().int().min(0).max(ANIMATION_LIMITS.holdMaxMs).optional(), // por defecto 0
  holdPhase: z.enum(ANIMATION_PHASES).optional(), // por defecto 'rest'
  toNextMs: z.number().int().min(ANIMATION_LIMITS.segmentMinMs).max(ANIMATION_LIMITS.segmentMaxMs), // el último vuelve al 0
  phase: z.enum(ANIMATION_PHASES), // fase del tramo hacia el siguiente
  easing: z.enum(EASINGS).optional(), // por defecto 'ease-in-out'
  selector: z.boolean().optional(), // aparece en «Ver posición» (movimiento reducido); por defecto true
});
export type AnimationKeyframe = z.infer<typeof keyframeSchema>;

/** Capa que modifica un patrón: la usan el montaje (equipo y posición) y el ejercicio. */
export const animationLayerSchema = z.object({
  view: z.enum(ANIMATION_VIEWS).optional(),
  anchor: z.enum(EFFECTORS).optional(),
  props: z.array(animationPropSchema).max(ANIMATION_LIMITS.propsMax).optional(), // reemplaza la lista entera
  offset: partialPoseSchema.optional(), // se suma en todos los fotogramas
  pose: z.array(partialPoseSchema).max(ANIMATION_LIMITS.keyframesMax).optional(), // por índice de fotograma, con arrastre propio
  tempo: num.min(ANIMATION_LIMITS.tempoMin).max(ANIMATION_LIMITS.tempoMax).optional(), // multiplica duraciones
  alt: animationAltSchema.optional(),
});
export type AnimationLayer = z.infer<typeof animationLayerSchema>;

export const animationExerciseSchema = animationLayerSchema.extend({
  nameEn: z.string().min(1).max(80), // = CatalogExercise.nameEn (clave estable, ADR 0007)
  setup: id,
  status: z.enum(['active', 'draft', 'retired']),
  reviewedAt: z.iso.date().optional(), // revisión humana (rol y fecha en el PR; sin nombres en git)
  retiredReason: z.string().min(1).max(200).optional(),
});

/**
 * Duración de un ciclo: Σ (holdMs + toNextMs), cada término multiplicado por `tempo` y redondeado al ms
 * (la misma cuenta que usa el motor al resolver, para que A4 y `cycleMs` coincidan).
 */
export function cycleMsOf(keyframes: readonly Pick<AnimationKeyframe, 'holdMs' | 'toNextMs'>[], tempo = 1): number {
  return keyframes.reduce((sum, k) => sum + scaleMs(k.holdMs ?? 0, tempo) + scaleMs(k.toNextMs, tempo), 0);
}
/** Duración tras el tempo, en ms enteros. */
export function scaleMs(ms: number, tempo: number): number {
  return Math.round(ms * tempo);
}

const ROOT_CHANNELS = ['rootX', 'rootY'] as const;
const hasRoot = (p: PartialPose | undefined) => p !== undefined && ROOT_CHANNELS.some((c) => p[c] !== undefined);

export const animationPatternSchema = z
  .object({
    schemaVersion: z.literal(1),
    id,
    view: z.enum(ANIMATION_VIEWS),
    author: z.enum(['ai-assistant', 'human']), // elige el texto de crédito (D5)
    base: partialPoseSchema, // sobre la pose de reposo
    keyframes: z.array(keyframeSchema).min(ANIMATION_LIMITS.keyframesMin).max(ANIMATION_LIMITS.keyframesMax),
    anchor: z.enum(EFFECTORS), // punto fijo en el escenario ('root' = la raíz manda)
    contacts: z.array(z.object({ at: z.enum(EFFECTORS), segments: z.array(z.number().int().min(0)).optional() })).max(4).optional(),
    alt: animationAltSchema,
    setups: z.record(id, animationLayerSchema),
    exercises: z.array(animationExerciseSchema).min(1).max(ANIMATION_LIMITS.exercisesPerPatternMax),
  })
  .superRefine((p, ctx) => {
    const add = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
    const n = p.keyframes.length;

    // A1: al menos un montaje y el setup de cada ejercicio existe.
    if (Object.keys(p.setups).length === 0) add(['setups'], 'A1: debe haber al menos un montaje');
    p.exercises.forEach((ex, i) => {
      if (!Object.hasOwn(p.setups, ex.setup)) add(['exercises', i, 'setup'], `A1: el montaje ${ex.setup} no existe`);
    });

    // A2: la pose de una capa no tiene más elementos que los fotogramas.
    for (const [name, layer] of Object.entries(p.setups)) {
      if (layer.pose && layer.pose.length > n) add(['setups', name, 'pose'], 'A2: pose tiene más elementos que keyframes');
    }
    p.exercises.forEach((ex, i) => {
      if (ex.pose && ex.pose.length > n) add(['exercises', i, 'pose'], 'A2: pose tiene más elementos que keyframes');
    });

    // A3: con ancla distinta de root, rootX/rootY solo en base, fotograma 0 u offset (el motor los recalcula).
    const flagged = new Set<string>();
    const flag = (path: (string | number)[]) => {
      const key = path.join('.');
      if (flagged.has(key)) return;
      flagged.add(key);
      add(path, 'A3: con ancla distinta de root, rootX/rootY solo van en base, en el fotograma 0 o en offset');
    };
    p.exercises.forEach((ex) => {
      const setup = Object.hasOwn(p.setups, ex.setup) ? p.setups[ex.setup] : undefined;
      const anchor = ex.anchor ?? setup?.anchor ?? p.anchor;
      if (anchor === 'root') return;
      p.keyframes.forEach((k, j) => j > 0 && hasRoot(k.pose) && flag(['keyframes', j, 'pose']));
      setup?.pose?.forEach((q, j) => j > 0 && hasRoot(q) && flag(['setups', ex.setup, 'pose', j]));
      const exIndex = p.exercises.indexOf(ex);
      ex.pose?.forEach((q, j) => j > 0 && hasRoot(q) && flag(['exercises', exIndex, 'pose', j]));
    });

    // A4: ciclo entre cycleMinMs y cycleMaxMs, con el tempo del montaje y del ejercicio.
    p.exercises.forEach((ex, i) => {
      if (!Object.hasOwn(p.setups, ex.setup)) return;
      const tempo = (p.setups[ex.setup]?.tempo ?? 1) * (ex.tempo ?? 1);
      const cycle = cycleMsOf(p.keyframes, tempo);
      if (cycle < ANIMATION_LIMITS.cycleMinMs || cycle > ANIMATION_LIMITS.cycleMaxMs) {
        add(['exercises', i], `A4: el ciclo dura ${cycle} ms; debe estar entre ${ANIMATION_LIMITS.cycleMinMs} y ${ANIMATION_LIMITS.cycleMaxMs}`);
      }
    });

    // A5: al menos un tramo o pausa concentric/isometric (una pausa cuenta solo si dura).
    const effort = p.keyframes.some(
      (k) => k.phase === 'concentric' || k.phase === 'isometric' ||
        ((k.holdMs ?? 0) > 0 && (k.holdPhase === 'concentric' || k.holdPhase === 'isometric')),
    );
    if (!effort) add(['keyframes'], 'A5: al menos un tramo o pausa debe ser concentric o isometric');

    // A6: segmentos de contacto dentro de rango; como máximo selectorMax fotogramas en el selector.
    p.contacts?.forEach((c, i) =>
      c.segments?.forEach((s, j) => {
        if (s >= n) add(['contacts', i, 'segments', j], 'A6: el índice de segmento debe ser menor que keyframes.length');
      }),
    );
    if (p.keyframes.filter((k) => k.selector !== false).length > ANIMATION_LIMITS.selectorMax) {
      add(['keyframes'], `A6: como máximo ${ANIMATION_LIMITS.selectorMax} fotogramas pueden estar en el selector`);
    }

    // A7 y A8, por ejercicio.
    const names = new Set<string>();
    p.exercises.forEach((ex, i) => {
      if (ex.status === 'active' && ex.reviewedAt === undefined) add(['exercises', i, 'reviewedAt'], 'A7: un ejercicio active exige reviewedAt');
      if (ex.status === 'retired' && ex.retiredReason === undefined) add(['exercises', i, 'retiredReason'], 'A7: un ejercicio retired exige retiredReason');
      if (names.has(ex.nameEn)) add(['exercises', i, 'nameEn'], `A8: nameEn repetido en el patrón: ${ex.nameEn}`);
      names.add(ex.nameEn);
    });
  });

export const animationLibrarySchema = z.array(animationPatternSchema).max(ANIMATION_LIMITS.patternsMax).superRefine((lib, ctx) => {
  const add = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
  // L1: ids de patrón únicos.
  const ids = new Set<string>();
  lib.forEach((p, i) => {
    if (ids.has(p.id)) add([i, 'id'], `L1: id de patrón repetido: ${p.id}`);
    ids.add(p.id);
  });
  // L2: un nameEn no retirado aparece en un solo patrón.
  const owner = new Map<string, string>();
  lib.forEach((p, i) =>
    p.exercises.forEach((ex, j) => {
      if (ex.status === 'retired') return;
      const prev = owner.get(ex.nameEn);
      if (prev !== undefined && prev !== p.id) add([i, 'exercises', j, 'nameEn'], `L2: ${ex.nameEn} ya está en el patrón ${prev}`);
      else owner.set(ex.nameEn, p.id);
    }),
  );
});
export type AnimationPattern = z.infer<typeof animationPatternSchema>;
export type AnimationExercise = z.infer<typeof animationExerciseSchema>;
export type AnimationLibrary = z.infer<typeof animationLibrarySchema>;
export const EMPTY_ANIMATION_LIBRARY: AnimationLibrary = [];

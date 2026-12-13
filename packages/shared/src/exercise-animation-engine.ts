/**
 * Motor puro de las animaciones propias (ADR 0016, D1 y D2): resolución de capas, muestreo, cinemática directa
 * y comprobación de propiedades. Sin `Date`, `Math.random`, DOM ni red: las mismas entradas dan las mismas salidas.
 */
import {
  ANIMATION_CHANNELS,
  ANIMATION_LIMITS,
  ANIMATION_RIG,
  JOINT_LIMITS,
  REST_POSE,
  STAGE,
  scaleMs,
  type AnimationExercise,
  type AnimationLibrary,
  type AnimationPattern,
  type AnimationPhase,
  type AnimationProp,
  type AnimationView,
  type Easing,
  type Effector,
  type PartialPose,
  type Pose,
} from './exercise-animation.ts';

export interface ResolvedKeyframe {
  pose: Pose;
  holdMs: number;
  holdPhase: AnimationPhase;
  toNextMs: number;
  phase: AnimationPhase;
  easing: Easing;
  selector: boolean;
}

export interface ResolvedAnimation {
  patternId: string;
  setup: string;
  nameEn: string;
  view: AnimationView;
  anchor: Effector;
  author: 'ai-assistant' | 'human';
  props: AnimationProp[];
  contacts: { at: Effector; segments: number[] | null }[];
  keyframes: ResolvedKeyframe[];
  cycleMs: number;
  alt: string;
}

// ------------------------------------------------------------------ resolución de capas

/** Copia sobre `target` los canales definidos de `patch` (ignora `undefined`). */
function assign(target: PartialPose, patch: PartialPose | undefined): void {
  if (!patch) return;
  for (const c of ANIMATION_CHANNELS) {
    const v = patch[c];
    if (v !== undefined) target[c] = v;
  }
}

/**
 * Resuelve un ejercicio contra su patrón (D1, «Resolución de capas»):
 * patrón (reposo + base + fotogramas con arrastre) → `pose` del montaje → `pose` del ejercicio → offsets sumados.
 * `view`, `anchor`, `props` y `alt` salen del ejercicio, si no del montaje y si no del patrón; `tempo` es el producto.
 */
export function resolveAnimation(pattern: AnimationPattern, exercise: AnimationExercise): ResolvedAnimation {
  const setup = Object.hasOwn(pattern.setups, exercise.setup) ? pattern.setups[exercise.setup] : undefined;
  if (!setup) throw new Error(`Animation pattern ${pattern.id} has no setup "${exercise.setup}"`);
  const tempo = (setup.tempo ?? 1) * (exercise.tempo ?? 1);

  const current: PartialPose = { ...REST_POSE };
  assign(current, pattern.base);
  const setupDrag: PartialPose = {};
  const exerciseDrag: PartialPose = {};

  const keyframes = pattern.keyframes.map((k, i): ResolvedKeyframe => {
    assign(current, k.pose);
    assign(setupDrag, setup.pose?.[i]);
    assign(exerciseDrag, exercise.pose?.[i]);
    const merged: PartialPose = { ...current };
    assign(merged, setupDrag);
    assign(merged, exerciseDrag);
    const pose = {} as Pose;
    for (const c of ANIMATION_CHANNELS) {
      pose[c] = (merged[c] ?? 0) + (setup.offset?.[c] ?? 0) + (exercise.offset?.[c] ?? 0);
    }
    return {
      pose,
      holdMs: scaleMs(k.holdMs ?? 0, tempo),
      holdPhase: k.holdPhase ?? 'rest',
      toNextMs: scaleMs(k.toNextMs, tempo),
      phase: k.phase,
      easing: k.easing ?? 'ease-in-out',
      selector: k.selector ?? true,
    };
  });

  return {
    patternId: pattern.id,
    setup: exercise.setup,
    nameEn: exercise.nameEn,
    view: exercise.view ?? setup.view ?? pattern.view,
    anchor: exercise.anchor ?? setup.anchor ?? pattern.anchor,
    author: pattern.author,
    props: structuredClone(exercise.props ?? setup.props ?? []),
    contacts: (pattern.contacts ?? []).map((c) => ({ at: c.at, segments: c.segments ? [...c.segments] : null })),
    keyframes,
    cycleMs: keyframes.reduce((sum, k) => sum + k.holdMs + k.toNextMs, 0),
    alt: exercise.alt ?? setup.alt ?? pattern.alt,
  };
}

/** Índice nameEn → animación. Por defecto solo 'active'; `includeDraft` suma los borradores. Los retirados nunca entran. */
export function indexAnimations(library: AnimationLibrary, opts: { includeDraft?: boolean } = {}): Map<string, ResolvedAnimation> {
  const index = new Map<string, ResolvedAnimation>();
  for (const pattern of library) {
    for (const exercise of pattern.exercises) {
      const wanted = exercise.status === 'active' || (opts.includeDraft === true && exercise.status === 'draft');
      if (wanted && !index.has(exercise.nameEn)) index.set(exercise.nameEn, resolveAnimation(pattern, exercise));
    }
  }
  return index;
}

// ------------------------------------------------------------------ muestreo

export interface AnimationSample {
  pose: Pose;
  phase: AnimationPhase;
  keyframe: number;
  segmentProgress: number;
}

/** Curvas cuadráticas, sin rebote: el valor nunca sale del intervalo entre sus dos fotogramas. */
function ease(easing: Easing, t: number): number {
  switch (easing) {
    case 'linear':
      return t;
    case 'ease-in':
      return t * t;
    case 'ease-out':
      return 1 - (1 - t) * (1 - t);
    case 'ease-in-out':
      return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
  }
}

/**
 * Pura: `tMs` se toma módulo `cycleMs`. La velocidad la aplica quien llama (t × 0,5).
 * Línea de tiempo del fotograma i: primero `holdMs` (fase `holdPhase`), después el tramo i → i+1 (fase `phase`);
 * el último tramo vuelve al fotograma 0. Los ángulos no se envuelven.
 */
export function sampleAt(anim: ResolvedAnimation, tMs: number): AnimationSample {
  const first = anim.keyframes[0];
  if (!first) throw new Error('Animation without keyframes');
  const cycle = anim.cycleMs;
  const atStart: AnimationSample = { pose: { ...first.pose }, phase: first.holdMs > 0 ? first.holdPhase : first.phase, keyframe: 0, segmentProgress: 0 };
  if (!(cycle > 0) || !Number.isFinite(tMs)) return atStart;

  let t = ((tMs % cycle) + cycle) % cycle;
  for (let i = 0; i < anim.keyframes.length; i++) {
    const k = anim.keyframes[i]!;
    if (t < k.holdMs) return { pose: { ...k.pose }, phase: k.holdPhase, keyframe: i, segmentProgress: 0 };
    t -= k.holdMs;
    if (t < k.toNextMs) {
      const next = anim.keyframes[(i + 1) % anim.keyframes.length]!;
      const progress = t / k.toNextMs;
      const e = ease(k.easing, progress);
      const pose = {} as Pose;
      for (const c of ANIMATION_CHANNELS) pose[c] = k.pose[c] + (next.pose[c] - k.pose[c]) * e;
      return { pose, phase: k.phase, keyframe: i, segmentProgress: progress };
    }
    t -= k.toNextMs;
  }
  return atStart; // solo si cycleMs no coincide con la suma de los tramos
}

export function phaseIntensity(phase: AnimationPhase): 'strong' | 'normal' {
  return phase === 'concentric' || phase === 'isometric' ? 'strong' : 'normal';
}

// ------------------------------------------------------------------ cinemática directa

export type Vec = { x: number; y: number };
type JointSide = 'L' | 'R';
type SidedJoint = 'shoulder' | 'elbow' | 'wrist' | 'handTip' | 'hip' | 'knee' | 'ankle' | 'toe';
export interface FigureFrame {
  points: Record<'root' | 'waist' | 'chestTop' | 'headCenter' | `${SidedJoint}${JointSide}`, Vec>;
  effectors: Record<Effector, Vec>;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
/** Vector `v` girado `deg` grados en sentido horario de pantalla (y hacia abajo). */
const rot = (v: Vec, deg: number): Vec => {
  const s = Math.sin(rad(deg));
  const c = Math.cos(rad(deg));
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
};
const UP: Vec = { x: 0, y: -1 };
const DOWN: Vec = { x: 0, y: 1 };
const RIGHT: Vec = { x: 1, y: 0 };
const LEFT: Vec = { x: -1, y: 0 };
const along = (p: Vec, dir: Vec, len: number): Vec => ({ x: p.x + dir.x * len, y: p.y + dir.y * len });
const mid = (a: Vec, b: Vec): Vec => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
/** `+ 0` convierte -0 en 0 para que los resultados se comparen con `toEqual`. */
const clean = (p: Vec): Vec => ({ x: p.x + 0, y: p.y + 0 });

/**
 * Cinemática directa (convenciones y signos del ADR 0016, D1). Con `anchor`, traslada la figura (sin rotarla)
 * para que el efector quede en `anchor.at`. En frontal, el pie es un trazo de `foot / 2` hacia afuera.
 */
export function forwardKinematics(pose: Pose, view: AnimationView, anchor?: { effector: Effector; at: Vec }): FigureFrame {
  const rig = ANIMATION_RIG;
  const side = view === 'side';
  const root: Vec = { x: pose.rootX, y: pose.rootY };

  // Tronco y cabeza.
  const spineAngle = pose.rootRot + pose.spine;
  const waist = along(root, rot(UP, spineAngle), rig.spine);
  const chestAngle = spineAngle + pose.chest;
  const chestTop = along(waist, rot(UP, chestAngle), rig.chest);
  const headCenter = along(chestTop, rot(UP, chestAngle + pose.neck), rig.neck + rig.headRadius);

  // Hombros: en lateral, la protracción los adelanta; en frontal, el ancho se acorta con twist y la elevación los sube.
  const across = rot(RIGHT, chestAngle);
  const trunkUp = rot(UP, chestAngle);
  const shoulderAt = (s: JointSide): Vec => {
    const clav = s === 'L' ? pose.clavL : pose.clavR;
    const shift = rig.clavShiftPerDeg * clav;
    if (side) return along(chestTop, across, shift);
    const half = rig.shoulderHalfWidth * Math.cos(rad(pose.twist));
    return along(along(chestTop, across, s === 'L' ? half : -half), trunkUp, shift);
  };

  // Signo de cada canal: lateral fijo; frontal, L -1 y R +1 (giro en el sentido de la abducción de ese lado).
  const arm = (s: JointSide) => {
    const sgn = side || s === 'L' ? -1 : 1;
    const shoulder = shoulderAt(s);
    const [sh, el, wr] = s === 'L' ? [pose.shoulderL, pose.elbowL, pose.wristL] : [pose.shoulderR, pose.elbowR, pose.wristR];
    let angle = chestAngle + sgn * sh;
    const elbow = along(shoulder, rot(DOWN, angle), rig.upperArm);
    angle += sgn * el;
    const wrist = along(elbow, rot(DOWN, angle), rig.forearm);
    angle += sgn * wr;
    const handTip = along(wrist, rot(DOWN, angle), rig.hand);
    return { shoulder, elbow, wrist, handTip };
  };

  const leg = (s: JointSide) => {
    const [hp, kn, an] = s === 'L' ? [pose.hipL, pose.kneeL, pose.ankleL] : [pose.hipR, pose.kneeR, pose.ankleR];
    const hipSgn = side ? -1 : s === 'L' ? -1 : 1;
    const kneeSgn = side ? 1 : hipSgn;
    const ankleSgn = side ? -1 : hipSgn;
    const hipHalf = side ? 0 : s === 'L' ? rig.hipHalfWidth : -rig.hipHalfWidth;
    const hip = along(root, rot(RIGHT, pose.rootRot), hipHalf);
    let angle = pose.rootRot + hipSgn * hp;
    const knee = along(hip, rot(DOWN, angle), rig.thigh);
    angle += kneeSgn * kn;
    const ankle = along(knee, rot(DOWN, angle), rig.shin);
    angle += ankleSgn * an;
    const toeDir = side || s === 'L' ? rot(RIGHT, angle) : rot(LEFT, angle);
    const toe = along(ankle, toeDir, side ? rig.foot : rig.foot / 2);
    return { hip, knee, ankle, toe };
  };

  const aL = arm('L');
  const aR = arm('R');
  const lL = leg('L');
  const lR = leg('R');

  const points: FigureFrame['points'] = {
    root, waist, chestTop, headCenter,
    shoulderL: aL.shoulder, elbowL: aL.elbow, wristL: aL.wrist, handTipL: aL.handTip,
    shoulderR: aR.shoulder, elbowR: aR.elbow, wristR: aR.wrist, handTipR: aR.handTip,
    hipL: lL.hip, kneeL: lL.knee, ankleL: lL.ankle, toeL: lL.toe,
    hipR: lR.hip, kneeR: lR.knee, ankleR: lR.ankle, toeR: lR.toe,
  };
  const effectors: FigureFrame['effectors'] = {
    root, head: headCenter, chestTop,
    handL: points.handTipL, handR: points.handTipR, hands: mid(points.handTipL, points.handTipR),
    kneeL: points.kneeL, kneeR: points.kneeR, knees: mid(points.kneeL, points.kneeR),
    ankleL: points.ankleL, ankleR: points.ankleR, ankles: mid(points.ankleL, points.ankleR),
    toeL: points.toeL, toeR: points.toeR, toes: mid(points.toeL, points.toeR),
  };

  const dx = anchor ? anchor.at.x - effectors[anchor.effector].x : 0;
  const dy = anchor ? anchor.at.y - effectors[anchor.effector].y : 0;
  const move = (p: Vec): Vec => clean({ x: p.x + dx, y: p.y + dy });
  const mapValues = <K extends string>(rec: Record<K, Vec>): Record<K, Vec> =>
    Object.fromEntries((Object.keys(rec) as K[]).map((k) => [k, move(rec[k])])) as Record<K, Vec>;
  return { points: mapValues(points), effectors: mapValues(effectors) };
}

/**
 * Cuadro completo en `tMs`: muestrea, resuelve el ancla (posición del efector en el fotograma 0, con su raíz)
 * y aplica la cinemática directa. Con ancla `root`, manda la raíz del muestreo.
 */
export function frameAt(anim: ResolvedAnimation, tMs: number): { frame: FigureFrame; phase: AnimationPhase; keyframe: number } {
  const s = sampleAt(anim, tMs);
  let anchor: { effector: Effector; at: Vec } | undefined;
  if (anim.anchor !== 'root') {
    const first = anim.keyframes[0]!;
    anchor = { effector: anim.anchor, at: forwardKinematics(first.pose, anim.view).effectors[anim.anchor] };
  }
  return { frame: forwardKinematics(s.pose, anim.view, anchor), phase: s.phase, keyframe: s.keyframe };
}

// ------------------------------------------------------------------ propiedades (D6)

export type AnimationIssue = { code: 'rom' | 'bounds' | 'floor' | 'contact' | 'loop' | 'size'; at: number; detail: string };

const EPS = 1e-9;
/** Salto máximo admitido entre el último cuadro del ciclo y el primero (a 1 ms del cierre). */
const LOOP_JUMP_MAX = 2;

/**
 * Propiedades de D6, sobre el instante `at` (ms dentro del ciclo) de la primera aparición de cada incidencia:
 * - `rom`: cada ángulo dentro de `JOINT_LIMITS[view]`;
 * - `bounds`: puntos del cuerpo (la cabeza con su radio) dentro del escenario, con `STAGE.margin`;
 * - `floor`: ningún punto bajo `STAGE.floorY`;
 * - `contact`: un efector en `contacts` no se desliza más de `contactTolerance` durante sus tramos (el pausa cuenta);
 * - `loop`: valores finitos, ciclo igual a la suma de tramos y dentro de 1500..6000 ms, y sin salto al cerrar el bucle;
 * - `size`: JSON minificado de la animación resuelta ≤ `resolvedMaxBytes`.
 * Lo usan las pruebas y la galería de desarrollo, no la app.
 */
export function checkAnimation(anim: ResolvedAnimation, opts: { samples?: number } = {}): AnimationIssue[] {
  const issues: AnimationIssue[] = [];
  const seen = new Set<string>();
  const report = (key: string, code: AnimationIssue['code'], at: number, detail: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    issues.push({ code, at, detail });
  };
  const samples = Math.max(1, Math.floor(opts.samples ?? 60));

  const bytes = new TextEncoder().encode(JSON.stringify(anim)).length;
  if (bytes > ANIMATION_LIMITS.resolvedMaxBytes) {
    report('size', 'size', 0, `${bytes} bytes; el máximo es ${ANIMATION_LIMITS.resolvedMaxBytes}`);
  }

  const total = anim.keyframes.reduce((sum, k) => sum + k.holdMs + k.toNextMs, 0);
  if (anim.cycleMs !== total) report('cycle-sum', 'loop', 0, `cycleMs ${anim.cycleMs} no coincide con la suma de tramos ${total}`);
  if (anim.cycleMs < ANIMATION_LIMITS.cycleMinMs || anim.cycleMs > ANIMATION_LIMITS.cycleMaxMs) {
    report('cycle-range', 'loop', 0, `el ciclo dura ${anim.cycleMs} ms; debe estar entre ${ANIMATION_LIMITS.cycleMinMs} y ${ANIMATION_LIMITS.cycleMaxMs}`);
  }
  anim.keyframes.forEach((k, i) => {
    for (const c of ANIMATION_CHANNELS) {
      if (!Number.isFinite(k.pose[c])) report(`finite-${i}-${c}`, 'loop', 0, `el fotograma ${i} tiene ${c} no finito`);
    }
  });

  // Instantes a revisar: cada pausa y cada tramo de cada fotograma, más `samples` repartidos por el ciclo.
  const times = new Set<number>();
  const segStart: number[] = [];
  let acc = 0;
  for (const k of anim.keyframes) {
    segStart.push(acc);
    times.add(acc); // inicio de la pausa
    times.add(acc + k.holdMs); // inicio del tramo
    acc += k.holdMs + k.toNextMs;
  }
  const span = anim.cycleMs > 0 ? anim.cycleMs : total;
  for (let i = 0; i < samples; i++) times.add((span * i) / samples);
  const ordered = [...times].filter((t) => t >= 0 && t < Math.max(span, total)).sort((a, b) => a - b);

  const limits = JOINT_LIMITS[anim.view];
  const xMin = STAGE.margin;
  const xMax = STAGE.width - STAGE.margin;
  const yMin = STAGE.margin;
  const yMax = STAGE.height - STAGE.margin;
  for (const t of ordered) {
    const { pose } = sampleAt(anim, t);
    for (const [channel, [min, max]] of Object.entries(limits) as [keyof typeof limits, readonly [number, number]][]) {
      const v = pose[channel];
      if (v < min - EPS || v > max + EPS) report(`rom-${channel}`, 'rom', t, `${channel} = ${v.toFixed(1)} fuera de [${min}, ${max}]`);
    }
    const { frame } = frameAt(anim, t);
    for (const [name, p] of Object.entries(frame.points)) {
      const r = name === 'headCenter' ? ANIMATION_RIG.headRadius : 0;
      if (p.x - r < xMin - EPS || p.x + r > xMax + EPS || p.y - r < yMin - EPS || p.y + r > yMax + EPS) {
        report(`bounds-${name}`, 'bounds', t, `${name} (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) fuera del escenario con margen ${STAGE.margin}`);
      }
      if (p.y > STAGE.floorY + EPS) report(`floor-${name}`, 'floor', t, `${name} en y = ${p.y.toFixed(1)}, bajo el suelo (${STAGE.floorY})`);
    }
  }

  // Contactos: el efector no se desliza respecto de su posición al inicio de cada tramo indicado.
  for (const contact of anim.contacts) {
    const indexes = contact.segments ?? anim.keyframes.map((_, i) => i);
    for (const i of indexes) {
      const k = anim.keyframes[i];
      if (!k) continue;
      const start = segStart[i]!;
      const duration = k.holdMs + k.toNextMs;
      const steps = Math.max(2, Math.ceil((samples * duration) / Math.max(span, 1)));
      const origin = frameAt(anim, start).frame.effectors[contact.at];
      for (let j = 1; j <= steps; j++) {
        const t = start + (duration * j) / steps;
        const p = frameAt(anim, t).frame.effectors[contact.at];
        const slip = Math.hypot(p.x - origin.x, p.y - origin.y);
        if (slip > ANIMATION_LIMITS.contactTolerance + EPS) {
          report(`contact-${contact.at}-${i}`, 'contact', t % Math.max(span, 1), `${contact.at} se desliza ${slip.toFixed(2)} en el tramo ${i} (máximo ${ANIMATION_LIMITS.contactTolerance})`);
          break;
        }
      }
    }
  }

  // Cierre del bucle: a 1 ms del final, la pose debe estar pegada a la del fotograma 0.
  if (anim.cycleMs > 1) {
    const end = sampleAt(anim, anim.cycleMs - 1).pose;
    const start = sampleAt(anim, 0).pose;
    for (const c of ANIMATION_CHANNELS) {
      if (Number.isFinite(end[c]) && Number.isFinite(start[c]) && Math.abs(end[c] - start[c]) > LOOP_JUMP_MAX) {
        report(`jump-${c}`, 'loop', anim.cycleMs - 1, `salto de ${Math.abs(end[c] - start[c]).toFixed(1)} en ${c} al cerrar el bucle`);
      }
    }
  }

  return issues;
}

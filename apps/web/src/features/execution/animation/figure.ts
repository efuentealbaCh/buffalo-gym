/**
 * Geometría de dibujo de la figura (ADR 0016 D2; diseño de `ux` en docs/ux/animaciones). Funciones puras, sin DOM.
 *
 * El motor compartido (`forwardKinematics`) manda para los ángulos y los puntos del cuerpo, en el escenario de 160 × 100.
 * Aquí se pone solo el dibujo (grosores, tonos, cabeza, equipo y músculos en forma de huso), que viene de `rig.js` de `ux`:
 * sus medidas están en «unidades de mundo» (figura de pie de 245 u) y se llevan al escenario del motor (75 u) con `K`.
 * La cámara es un recuadro cuadrado (1:1) por animación: contiene todas las poses, el equipo y el suelo.
 */
import {
  type AnimationProp,
  type Effector,
  type ExerciseMap,
  type FigureFrame,
  type ResolvedAnimation,
  type Vec,
  frameAt,
  STAGE,
} from '@app/shared';

/** Unidades de mundo de `rig.js` (figura de 245 u) → unidades del escenario del motor (figura de 75 u). */
export const K = 0.306;
/** Contorno negro: 3 u por lado. */
const OUT = 6 * K;
/** Desplazamiento del lado lejano (da profundidad en la vista lateral). */
const FAR: Vec = { x: -9 * K, y: -7 * K };
/** Margen de la cámara a cada lado, como fracción del lado del recuadro (la figura llena 92 %). */
export const CAMERA_PAD = 0.04;

/** Grosores del esqueleto. */
const W = { torso: 34 * K, torsoFront: 14, neck: 12 * K, arm: 17 * K, fore: 15 * K, hand: 15 * K, thigh: 26 * K, shin: 20 * K, foot: 2.6, pelvisR: 18 * K, headR: 5.6, noseR: 5.5 * K, eyeR: 2.8 * K } as const;
const JOINT_R = { shoulder: 8 * K, elbow: 6.5 * K, wrist: 5.5 * K, hip: 8 * K, knee: 7.5 * K, ankle: 6 * K } as const;

export type Attrs = Record<string, string>;
export interface ElementSpec {
  /** Estable entre cuadros de una misma animación: el reproductor actualiza el elemento por esta clave. */
  key: string;
  tag: 'line' | 'circle' | 'ellipse' | 'polygon' | 'path';
  className: string;
  attrs: Attrs;
}
export interface Layer {
  id: string;
  /** Tono del grupo (`an-near`, `an-torso`, `an-far`) o vacío. */
  className: string;
  items: ElementSpec[];
}

export interface FigureMuscle {
  region: string;
  level: 'primary' | 'secondary';
}

const f = (n: number): string => String(Math.round(n * 100) / 100);
const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k });
const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
const unit = (a: Vec): Vec => {
  const len = Math.hypot(a.x, a.y) || 1;
  return { x: a.x / len, y: a.y / len };
};

function line(key: string, className: string, a: Vec, b: Vec, width: number): ElementSpec {
  return { key, tag: 'line', className, attrs: { x1: f(a.x), y1: f(a.y), x2: f(b.x), y2: f(b.y), 'stroke-width': f(width) } };
}
function circle(key: string, className: string, c: Vec, r: number): ElementSpec {
  return { key, tag: 'circle', className, attrs: { cx: f(c.x), cy: f(c.y), r: f(r) } };
}
function ellipse(key: string, className: string, c: Vec, rx: number, ry: number): ElementSpec {
  return { key, tag: 'ellipse', className, attrs: { cx: f(c.x), cy: f(c.y), rx: f(rx), ry: f(ry) } };
}
function polygon(key: string, className: string, points: Vec[]): ElementSpec {
  return { key, tag: 'polygon', className, attrs: { points: points.map((p) => `${f(p.x)},${f(p.y)}`).join(' ') } };
}

type Part = readonly [Vec, Vec, number];
/** Contornos primero y rellenos después: la unión entre trazos no deja costuras (figura.md §2). */
function stroked(id: string, parts: readonly Part[], circles: readonly (readonly [Vec, number])[] = []): ElementSpec[] {
  return [
    ...parts.map(([a, b, w], i) => line(`${id}:ol${i}`, 'an-ol', a, b, w + OUT)),
    ...circles.map(([c, r], i) => circle(`${id}:oc${i}`, 'an-oc', c, r + OUT / 2)),
    ...parts.map(([a, b, w], i) => line(`${id}:cf${i}`, 'an-cf', a, b, w)),
    ...circles.map(([c, r], i) => circle(`${id}:cc${i}`, 'an-cc', c, r)),
  ];
}

// ------------------------------------------------------------------ músculos (husos)

type Seg = 't' | 'a' | 'f' | 'm' | 'p';
/** `[segmento, u0, u1, v, semiancho]` en unidades de mundo del marco del segmento (`rig.js`, ZONAS). Solo las regiones que se ven de lado. */
const SHAPES: Record<string, readonly [Seg, number, number, number, number]> = {
  'pectoral-upper': ['t', 42, 62, 9, 8], 'pectoral-lower': ['t', 28, 48, 10, 7],
  'abs-upper': ['t', 24, 42, 10, 6], 'abs-lower': ['t', 6, 26, 9, 6], obliques: ['t', 16, 40, 0, 7],
  'lower-back': ['t', 4, 28, -11, 5], lats: ['t', 20, 52, -9, 7],
  'trapezius-upper': ['t', 50, 68, -9, 6], 'trapezius-mid': ['t', 34, 56, -11, 5],
  glutes: ['t', -4, 16, -12, 8], 'glute-medius': ['t', 4, 18, -8, 6], 'hip-front': ['t', 0, 14, 12, 6],
  'deltoid-front': ['a', 0, 22, 3, 6], 'deltoid-side': ['a', 0, 22, 0, 6.5], 'deltoid-rear': ['a', 0, 22, -3, 6],
  biceps: ['a', 10, 36, 3.5, 5.5], triceps: ['a', 10, 36, -3.5, 5.5], brachialis: ['a', 26, 42, 4, 3.5],
  'forearm-front': ['f', 4, 30, 3, 5], 'forearm-back': ['f', 4, 30, -3, 5], brachioradialis: ['f', 2, 22, 3.5, 4],
  quadriceps: ['m', 8, 54, 4, 8.5], hamstrings: ['m', 8, 54, -4, 8.5],
  calves: ['p', 8, 42, -3.5, 7], soleus: ['p', 22, 48, -3, 5], tibialis: ['p', 10, 46, 4.5, 4.5],
};
/** Largo del segmento en `rig.js`: lleva el eje `u` de la zona al largo del segmento del motor. */
const RIG_LENGTH: Record<Seg, number> = { t: 60, a: 44, f: 38, m: 60, p: 58 };

/** Regiones del mapa (catálogo) que la figura de lado sabe dibujar. La principal gana sobre la secundaria. */
export function figureMuscles(map: ExerciseMap): FigureMuscle[] {
  if (map.mode !== 'highlight') return [];
  const levels = new Map<string, 'primary' | 'secondary'>();
  for (const [region, level] of [...Object.entries(map.front), ...Object.entries(map.back)] as [string, 'primary' | 'secondary'][]) {
    if (!(region in SHAPES)) continue;
    if (levels.get(region) !== 'primary') levels.set(region, level);
  }
  return [...levels].map(([region, level]) => ({ region, level })).sort((a, b) => a.region.localeCompare(b.region));
}

function spindle([, u0, u1, v, h]: readonly [Seg, number, number, number, number]): string {
  const a = u0 + (u1 - u0) * 0.28;
  const b = u0 + (u1 - u0) * 0.72;
  const k = h * 1.33;
  return `M${f(u0)} ${f(v)}C${f(a)} ${f(v + k)} ${f(b)} ${f(v + k)} ${f(u1)} ${f(v)}C${f(b)} ${f(v - k)} ${f(a)} ${f(v - k)} ${f(u0)} ${f(v)}Z`;
}

function segmentMatrix(frame: FigureFrame, seg: Seg): string {
  const p = frame.points;
  const ends: Record<Seg, readonly [Vec, Vec]> = { t: [p.root, p.chestTop], a: [p.shoulderL, p.elbowL], f: [p.elbowL, p.wristL], m: [p.hipL, p.kneeL], p: [p.kneeL, p.ankleL] };
  const [from, to] = ends[seg];
  const u = unit(sub(to, from));
  const v = seg === 't' ? { x: -u.y, y: u.x } : { x: u.y, y: -u.x };
  const su = Math.hypot(to.x - from.x, to.y - from.y) / RIG_LENGTH[seg];
  return `matrix(${[u.x * su, u.y * su, v.x * K, v.y * K, from.x, from.y].map(f).join(' ')})`;
}

// ------------------------------------------------------------------ equipo

interface PropParts {
  behind: ElementSpec[];
  front: ElementSpec[];
}
const BAR = { far: mul({ x: -21, y: -16.6 }, K), near: mul({ x: 12, y: 9.6 }, K), r: 26 * K, rx: 7 * K, tube: 8 * K };
const DUMBBELL = { far: mul({ x: -9, y: -8 }, K), near: mul({ x: 8, y: 7 }, K), r: 16 * K, rx: 6 * K, tube: 7 * K };

function disc(key: string, c: Vec, rx: number, ry: number): ElementSpec[] {
  return [ellipse(`${key}:d`, 'an-disc', c, rx, ry), ellipse(`${key}:h`, 'an-hub', c, rx * 0.45, ry * 0.28)];
}

/** Barra o mancuerna: el eje va en profundidad, así que se dibuja en perspectiva oblicua (props.md). */
function weight(key: string, c: Vec, k: typeof BAR | typeof DUMBBELL, scale = 1): PropParts {
  const a = add(c, mul(k.far, 1.18 * scale));
  const b = add(c, mul(k.near, 1.18 * scale));
  return {
    behind: [line(`${key}:to`, 'an-ol', a, b, k.tube + OUT), line(`${key}:t`, 'an-tube', a, b, k.tube), ...disc(`${key}:f`, add(c, mul(k.far, scale)), k.rx * scale, k.r * scale)],
    front: disc(`${key}:n`, add(c, mul(k.near, scale)), k.rx * scale, k.r * scale),
  };
}
/** En vista frontal el eje va a lo ancho de la pantalla. */
function weightFront(key: string, c: Vec, half: number, r: number): PropParts {
  const a = { x: c.x - half, y: c.y };
  const b = { x: c.x + half, y: c.y };
  return {
    behind: [line(`${key}:to`, 'an-ol', a, b, 8 * K + OUT), line(`${key}:t`, 'an-tube', a, b, 8 * K)],
    front: [...disc(`${key}:a`, a, 1.8, r), ...disc(`${key}:b`, b, 1.8, r)],
  };
}

function propParts(anim: ResolvedAnimation, frame: FigureFrame, prop: AnimationProp, index: number): PropParts {
  const key = `p${index}`;
  const side = anim.view === 'side';
  const e = frame.effectors;
  const farHand = (at: Effector) => side && (at === 'handR' || at === 'kneeR' || at === 'ankleR' || at === 'toeR');
  const place = (at: Effector): Vec => (farHand(at) ? add(e[at], FAR) : e[at]);
  const behind: ElementSpec[] = [];
  const front: ElementSpec[] = [];
  switch (prop.kind) {
    case 'bench': {
      const a = { x: prop.at.x, y: prop.at.y };
      const rad = (prop.angle * Math.PI) / 180;
      const b = { x: a.x + Math.cos(rad) * prop.length, y: a.y + Math.sin(rad) * prop.length };
      const t = 4.9;
      const n = { x: -Math.sin(rad) * t, y: Math.cos(rad) * t };
      const legAt = (p: Vec, o: Vec, cls: string, k: string) => line(k, cls, add(p, o), { x: p.x + o.x, y: STAGE.floorY }, 2.7);
      const board = (o: Vec, cls: string, k: string) => polygon(k, cls, [add(a, o), add(b, o), add(add(b, n), o), add(add(a, n), o)]);
      behind.push(legAt(a, FAR, 'an-padfar', `${key}:lf0`), legAt(b, FAR, 'an-padfar', `${key}:lf1`), board(FAR, 'an-padfar', `${key}:bf`));
      behind.push(legAt(add(a, n), { x: 0, y: 0 }, 'an-leg', `${key}:l0`), legAt(add(b, n), { x: 0, y: 0 }, 'an-leg', `${key}:l1`), board({ x: 0, y: 0 }, 'an-pad', `${key}:b`));
      break;
    }
    case 'box':
      behind.push(polygon(`${key}:b`, 'an-pad', [prop.at, { x: prop.at.x + prop.w, y: prop.at.y }, { x: prop.at.x + prop.w, y: prop.at.y + prop.h }, { x: prop.at.x, y: prop.at.y + prop.h }]));
      break;
    case 'pad': {
      const rad = (prop.angle * Math.PI) / 180;
      const u = { x: Math.cos(rad), y: Math.sin(rad) };
      const v = { x: -Math.sin(rad), y: Math.cos(rad) };
      const p0 = prop.at;
      const p1 = add(p0, mul(u, prop.w));
      const p2 = add(p1, mul(v, prop.h));
      const p3 = add(p0, mul(v, prop.h));
      behind.push(polygon(`${key}:b`, 'an-pad', [p0, p1, p2, p3]));
      break;
    }
    case 'bar':
      behind.push(line(`${key}:post`, 'an-leg', { x: prop.at.x + 9, y: prop.at.y }, { x: prop.at.x + 9, y: STAGE.floorY }, 2.7), line(`${key}:arm`, 'an-tube', prop.at, { x: prop.at.x + 9, y: prop.at.y }, 1.6), circle(`${key}:r`, 'an-hub', prop.at, 2));
      break;
    case 'rails':
      behind.push(line(`${key}:r`, 'an-leg', { x: prop.x, y: prop.top }, { x: prop.x, y: prop.bottom }, 1.4));
      break;
    case 'ball':
      behind.push(circle(`${key}:b`, 'an-disc', prop.at, prop.r));
      break;
    case 'pulley':
      behind.push(line(`${key}:m`, 'an-leg', { x: prop.at.x, y: 0 }, prop.at, 1), circle(`${key}:p`, 'an-hub', prop.at, 3.6));
      break;
    case 'cable': {
      const pulley = anim.props.find((p) => p.kind === 'pulley' && p.id === prop.from);
      if (pulley && pulley.kind === 'pulley') behind.push(line(`${key}:c`, 'an-cable', pulley.at, place(prop.to), 0.7));
      break;
    }
    case 'band':
      behind.push(line(`${key}:b`, 'an-cable', prop.from, place(prop.to), 0.9));
      break;
    case 'lever':
      behind.push(line(`${key}:lo`, 'an-ol', prop.pivot, place(prop.to), 2.2 + OUT), line(`${key}:l`, 'an-tube', prop.pivot, place(prop.to), 2.2), circle(`${key}:pv`, 'an-hub', prop.pivot, 2));
      break;
    case 'barbell':
    case 'ezbar':
    case 'trapbar': {
      const c = place(prop.at);
      const parts = side ? weight(key, c, BAR, prop.kind === 'barbell' ? 1 : 0.85) : weightFront(key, c, 17, BAR.r * 0.75);
      (farHand(prop.at) ? behind : front).push(...parts.front);
      behind.push(...parts.behind);
      break;
    }
    case 'dumbbell': {
      const c = place(prop.at);
      const parts = side ? weight(key, c, DUMBBELL) : weightFront(key, c, 3.2, DUMBBELL.r * 0.75);
      // La mancuerna del lado lejano queda detrás de todo el cuerpo.
      behind.push(...parts.behind, ...(farHand(prop.at) ? parts.front : []));
      if (!farHand(prop.at)) front.push(...parts.front);
      break;
    }
    case 'kettlebell': {
      const c = add(place(prop.at), { x: 0, y: 4.5 });
      behind.push(circle(`${key}:b`, 'an-disc', c, 4.5), line(`${key}:h`, 'an-tube', add(c, { x: -2.6, y: -4 }), add(c, { x: 2.6, y: -4 }), 1.4));
      break;
    }
    case 'plate':
      front.push(...disc(key, place(prop.at), 1.9, 7));
      break;
    case 'medball':
      front.push(circle(`${key}:b`, 'an-disc', place(prop.at), 5.5));
      break;
    case 'handle': {
      const c = place(prop.at);
      front.push(line(`${key}:h`, 'an-tube', add(c, { x: -2.6, y: 0 }), add(c, { x: 2.6, y: 0 }), 1.6));
      break;
    }
    case 'rope': {
      const c = place(prop.at);
      front.push(line(`${key}:a`, 'an-tube', c, add(c, { x: -2.2, y: 3.2 }), 1.2), line(`${key}:b`, 'an-tube', c, add(c, { x: 2.2, y: 3.2 }), 1.2));
      break;
    }
  }
  return { behind, front };
}

// ------------------------------------------------------------------ figura

function limbArm(id: string, p: FigureFrame['points'], s: 'L' | 'R', o: Vec): ElementSpec[] {
  const sh = add(p[`shoulder${s}`], o);
  const el = add(p[`elbow${s}`], o);
  const wr = add(p[`wrist${s}`], o);
  const hd = add(p[`handTip${s}`], o);
  return stroked(id, [[sh, el, W.arm], [el, wr, W.fore], [wr, hd, W.hand]]);
}
function limbLeg(id: string, p: FigureFrame['points'], s: 'L' | 'R', o: Vec, side: boolean): ElementSpec[] {
  const hip = add(p[`hip${s}`], o);
  const kn = add(p[`knee${s}`], o);
  const an = add(p[`ankle${s}`], o);
  const toe = add(p[`toe${s}`], o);
  // Talón: en lateral, un cuarto del largo del pie detrás del tobillo.
  const heel = side ? sub(an, mul(sub(toe, an), 0.25)) : an;
  return stroked(id, [[hip, kn, W.thigh], [kn, an, W.shin], [heel, toe, W.foot]]);
}

/**
 * Capas de la figura en un cuadro, de atrás hacia delante (figura.md §6). La estructura (capas, claves y número
 * de elementos) depende solo de la animación y de los músculos: lo que cambia entre cuadros son los atributos.
 */
export function buildLayers(anim: ResolvedAnimation, frame: FigureFrame, muscles: readonly FigureMuscle[] = []): Layer[] {
  const p = frame.points;
  const side = anim.view === 'side';
  const none: Vec = { x: 0, y: 0 };
  const props = anim.props.map((prop, i) => propParts(anim, frame, prop, i));
  const layer = (id: string, className: string, items: ElementSpec[]): Layer => ({ id, className, items });

  const headDir = unit(sub(p.headCenter, p.chestTop));
  const face = { x: -headDir.y, y: headDir.x };
  const head = (): ElementSpec[] => {
    const parts = stroked('head', [[p.chestTop, p.headCenter, W.neck]], [[p.headCenter, W.headR]]);
    if (!side) return parts;
    const nose = sub(add(p.headCenter, mul(face, W.headR - 0.3)), mul(headDir, 0.6));
    const eye = add(add(p.headCenter, mul(face, 2.75)), mul(headDir, 1.2));
    return [...parts, ...stroked('nose', [], [[nose, W.noseR]]), circle('eye', 'an-ey', eye, W.eyeR)];
  };
  const torso = (): ElementSpec[] =>
    side
      ? stroked('torso', [[p.root, p.waist, W.torso], [p.waist, p.chestTop, W.torso]], [[p.root, W.pelvisR]])
      : stroked('torso', [[p.root, p.chestTop, W.torsoFront], [p.shoulderL, p.shoulderR, W.arm], [p.hipL, p.hipR, W.thigh * 0.8]]);

  const muscleLayer = (id: string, segs: readonly Seg[]): Layer =>
    layer(
      id,
      '',
      side
        ? muscles
            .filter((m) => segs.includes(SHAPES[m.region]![0]))
            .map((m): ElementSpec => {
              const shape = SHAPES[m.region]!;
              return {
                key: `m:${m.region}`,
                tag: 'path',
                className: m.level === 'primary' ? 'an-m1' : 'an-m2',
                attrs: { d: spindle(shape), transform: segmentMatrix(frame, shape[0]), 'data-region': m.region },
              };
            })
        : [],
    );

  const joint = (id: string, c: Vec, r: number): ElementSpec => circle(id, 'an-jt', c, r);
  const jointsOf = (s: 'L' | 'R', o: Vec): ElementSpec[] => [
    joint(`j:sh${s}`, add(p[`shoulder${s}`], o), JOINT_R.shoulder),
    joint(`j:el${s}`, add(p[`elbow${s}`], o), JOINT_R.elbow),
    joint(`j:wr${s}`, add(p[`wrist${s}`], o), JOINT_R.wrist),
    joint(`j:hi${s}`, add(p[`hip${s}`], o), JOINT_R.hip),
    joint(`j:kn${s}`, add(p[`knee${s}`], o), JOINT_R.knee),
    joint(`j:an${s}`, add(p[`ankle${s}`], o), JOINT_R.ankle),
  ];

  if (side) {
    return [
      layer('props-behind', '', props.flatMap((x) => x.behind)),
      layer('far-arm', 'an-far', limbArm('farArm', p, 'R', FAR)),
      layer('far-leg', 'an-far', limbLeg('farLeg', p, 'R', FAR, true)),
      layer('torso', 'an-torso', torso()),
      layer('head', 'an-near', head()),
      layer('near-leg', 'an-near', limbLeg('nearLeg', p, 'L', none, true)),
      muscleLayer('muscles-body', ['t', 'm', 'p']),
      layer('near-arm', 'an-near', limbArm('nearArm', p, 'L', none)),
      muscleLayer('muscles-arm', ['a', 'f']),
      layer('joints', '', jointsOf('L', none)),
      layer('props-front', '', props.flatMap((x) => x.front)),
    ];
  }
  return [
    layer('props-behind', '', props.flatMap((x) => x.behind)),
    layer('leg-r', 'an-near', limbLeg('legR', p, 'R', none, false)),
    layer('leg-l', 'an-near', limbLeg('legL', p, 'L', none, false)),
    layer('torso', 'an-torso', torso()),
    layer('arm-r', 'an-near', limbArm('armR', p, 'R', none)),
    layer('arm-l', 'an-near', limbArm('armL', p, 'L', none)),
    layer('head', 'an-near', head()),
    layer('joints', '', [...jointsOf('L', none), ...jointsOf('R', none)]),
    layer('props-front', '', props.flatMap((x) => x.front)),
  ];
}

// ------------------------------------------------------------------ cámara

export interface Camera {
  x: number;
  y: number;
  /** Lado del recuadro (1:1). */
  size: number;
  viewBox: string;
  /** Qué parte del recuadro ocupa lo dibujado (0 a 1), por ancho y por alto. */
  fillWidth: number;
  fillHeight: number;
  floorY: number;
}

interface Box {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}
const EMPTY: Box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
function grow(box: Box, x: number, y: number, m: number): void {
  box.minX = Math.min(box.minX, x - m);
  box.maxX = Math.max(box.maxX, x + m);
  box.minY = Math.min(box.minY, y - m);
  box.maxY = Math.max(box.maxY, y + m);
}
function growLayers(box: Box, layers: readonly Layer[]): void {
  for (const l of layers) {
    for (const { tag, attrs } of l.items) {
      const n = (k: string) => Number(attrs[k] ?? 0);
      if (tag === 'line') {
        const m = n('stroke-width') / 2;
        grow(box, n('x1'), n('y1'), m);
        grow(box, n('x2'), n('y2'), m);
      } else if (tag === 'circle') grow(box, n('cx'), n('cy'), n('r'));
      else if (tag === 'ellipse') {
        grow(box, n('cx') - n('rx'), n('cy') - n('ry'), 0);
        grow(box, n('cx') + n('rx'), n('cy') + n('ry'), 0);
      } else if (tag === 'polygon') {
        for (const pair of (attrs.points ?? '').split(' ')) {
          const [x, y] = pair.split(',').map(Number);
          if (x !== undefined && y !== undefined) grow(box, x, y, 0.5);
        }
      }
    }
  }
}

/** Instantes que cubren la animación: cada fotograma (inicio y fin de su pausa) y 40 muestras repartidas. */
function sampleTimes(anim: ResolvedAnimation): number[] {
  const times = new Set<number>();
  let acc = 0;
  for (const k of anim.keyframes) {
    times.add(acc);
    times.add(acc + k.holdMs);
    acc += k.holdMs + k.toNextMs;
  }
  for (let i = 0; i < 40; i++) times.add((anim.cycleMs * i) / 40);
  return [...times].filter((t) => t < anim.cycleMs);
}

/** Cámara de la animación: la caja de todas las poses, el equipo y el suelo, en un recuadro cuadrado que se llena al 92 %. */
export function cameraFor(anim: ResolvedAnimation): Camera {
  const box: Box = { ...EMPTY };
  for (const t of sampleTimes(anim)) growLayers(box, buildLayers(anim, frameAt(anim, t).frame));
  const floorY = STAGE.floorY + 0.2;
  grow(box, (box.minX + box.maxX) / 2, floorY, 0.5);
  const width = box.maxX - box.minX;
  const height = box.maxY - box.minY;
  const size = Math.max(width, height) / (1 - 2 * CAMERA_PAD);
  const x = (box.minX + box.maxX) / 2 - size / 2;
  const y = box.maxY + CAMERA_PAD * size - size;
  return { x, y, size, viewBox: `${f(x)} ${f(y)} ${f(size)} ${f(size)}`, fillWidth: width / size, fillHeight: height / size, floorY };
}

/** Recuadro de lo dibujado en un cuadro (para pruebas de encuadre). */
export function boundsOf(layers: readonly Layer[]): Box {
  const box: Box = { ...EMPTY };
  growLayers(box, layers);
  return box;
}

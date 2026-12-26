/**
 * Geometría de dibujo de la figura v2 (ADR 0016 D2; diseño de `ux` en docs/ux/animaciones/figura-v2.md). Funciones puras, sin DOM.
 *
 * El motor compartido (`forwardKinematics`) manda para los ángulos y los puntos del cuerpo, en el escenario de 160 × 100.
 * Aquí va solo el dibujo: cada pieza del cuerpo es una silueta fija (`SHAPES`, en el marco local de su segmento) a la que
 * por cuadro solo se le cambia la matriz. Las uniones salen de los solapes, el borde es una capa inferior del color `--an-rim`
 * y los pliegues son trazos de ese borde cuyo ancho depende del ángulo. Los músculos son elipses recortadas por su pieza.
 * La cámara es un recuadro cuadrado (1:1) por animación: contiene todas las poses, el equipo y el suelo.
 */
import {
  type AnimationProp,
  type Effector,
  type ExerciseMap,
  type FigureFrame,
  HELD_PROPS,
  type ResolvedAnimation,
  type Vec,
  STAGE,
  frameAt,
  sampleAt,
} from '@app/shared';

/** Desplazamiento del lado lejano en lateral (da profundidad). */
const FAR: Vec = { x: -2.75, y: -2.14 };
/** Margen de la cámara a cada lado, como fracción del lado del recuadro (la figura llena 92 %). */
export const CAMERA_PAD = 0.04;
/** Lo que el borde (0,5 u visibles) agranda cada pieza. */
const RIM = 0.5;

/** Siluetas (figura-v2.svg, `s-*` lateral y `f-*` frontal) y sombras (`*-s`), en el marco local de su segmento. */
export const SHAPES = {
  's-ua': 'M-2.3 0C-2.3 1.7-1.2 2.8 0.8 2.8C4 2.8 6.5 2.5 9 2.1C11.5 1.8 13.4 1.7 14.6 1.3C15.9 0.7 15.8-1.3 14.5-1.8C12-2.3 9-2.7 6-2.7C3-2.7 0.8-2.9-0.8-2.2C-1.8-1.7-2.3-0.9-2.3 0Z',
  's-fa': 'M-1.5 0C-1.5 1.5-0.4 2.3 1.2 2.4C4 2.5 7 1.9 10 1.35C11.3 1.15 12.4 1 12.5 0.2C12.6-0.7 12-1.1 11.5-1.15C9-1.4 5-1.9 2-2C0.3-2-1.5-1.5-1.5 0Z',
  's-ho': 'M-0.4 1.1C1 1.6 2.6 1.8 3.5 1.4C4.4 1 4.6-0.5 3.9-1.1C3-1.6 1.2-1.5-0.4-1.2C-0.9-0.6-0.9 0.6-0.4 1.1Z',
  's-hg': 'M-0.4 1.2C1 1.7 2.4 2.1 3.7 2C5 1.9 5.4 0.6 5.3-0.4C5.2-1.6 4.2-1.9 3-1.8C1.6-1.7 0.6-1.4-0.4-1.1C-0.9-0.5-0.9 0.6-0.4 1.2Z',
  's-th': 'M-2.6 0C-2.6 2.3-1.6 3.6 0 3.8C4 4.2 9 4.1 13 3.3C15.5 2.8 17.6 2.4 19.3 2.1C20.8 1.6 21.1-0.7 19.8-1.9C17-2.7 14-3 11-3.5C7-4.1 3-4.5 0.2-4.3C-1.7-4.1-2.6-2.3-2.6 0Z',
  's-sh': 'M-1.6 0.4C-1.4 1.8 0 2.2 2 2.2C6 2.1 11 1.5 16.5 1.05C18 0.95 18.9 0.7 18.9-0.1C18.9-0.9 18.1-1.15 17-1.15C14.5-1.3 11.5-1.9 8.5-2.7C6-3.4 3.4-3.5 1.2-2.9C-0.6-2.3-1.8-1.1-1.6 0.4Z',
  's-ft': 'M-0.8 1.7C1.4 1.8 3.6 0.9 5.6-0.2C6.8-0.8 7.9-1 8-1.5C8.1-2 7.5-2 6.9-2L0-2C-1.2-2-2-1.6-2-0.6C-2 0.4-1.5 1.3-0.8 1.7Z',
  's-pv': 'M-3.2 2.6C-1.8 3.8 0 4.1 1.2 4C2.8 3.9 3.6 3.6 4.2 3.4L4.4-3.6C3-4.2 1.4-5.2-0.6-5.3C-2.6-5.3-3.8-4.3-4.2-3C-4.6-1.6-4.4-0.2-4.2 0.6C-4 1.6-3.6 2.2-3.2 2.6Z',
  's-ab': 'M0.5 3.9C3.5 3.8 7 3.4 11.5 3.7L11.5-3.7C8.5-3.1 5.5-3.1 2.5-3.8L0.5-4.2Z',
  's-ch': 'M-2 3.6C1 3.7 3.5 3.9 5.5 4.2C7.5 4.6 9 4.9 10.2 4.5C11.4 4.1 12.4 3.5 13.2 2.8C13.9 2.2 14.6 1.6 14.8 1L15-1.2C14.6-2.4 13.5-3.4 12.2-3.9C10.4-4.6 8.4-4.8 6.5-4.5C4-4.1 1.5-3.5-2-3.5Z',
  's-nk': 'M-8.6-2.4L-2.4-2.3C-1.6-1-1.4 0.8-1.8 2.1L-8.4 2.4Z',
  's-hd': 'M4.7-0.3C4.7 1.8 3.9 3.2 2.6 3.8C1.9 4.1 1.4 4.2 1 4.3L-0.1 4.85C-0.4 4.95-0.6 4.6-0.7 4.3C-1.1 4.2-1.6 4.1-2 4.05C-2.8 3.95-3.3 3.6-3.6 3.1C-4 2.6-4.3 2-4.1 1.4C-3.6 0.5-2.8 0.2-2.5-0.4C-2.3-1.5-2.2-2.8-1.6-3.5C-0.8-4.2 0.8-4.3 2-3.9C3.8-3.3 4.7-2 4.7-0.3Z',
  'f-ua': 'M-2.4 0.3C-2.4 2.3-1 3.3 1 3.1C4 2.8 6 2.4 9 2.1C11.5 1.9 13.6 1.8 14.6 1.2C15.4 0.4 15.4-0.6 14.6-1.3C13-1.9 10-2 7-2.1C4-2.2 1-2.4-0.6-2.1C-1.8-1.8-2.4-1-2.4 0.3Z',
  'f-fa': 'M-1.4 0C-1.4 1.6-0.2 2.3 1.4 2.3C4.5 2.3 7.5 1.6 10.2 1.25C11.6 1.1 12.5 0.8 12.5 0C12.5-0.8 11.6-1.1 10.2-1.2C7.5-1.5 4.5-2.1 1.4-2.1C-0.2-2.1-1.4-1.5-1.4 0Z',
  'f-th': 'M-2.6 0C-2.6 2.2-1.4 3.4 0.5 3.5C4.5 3.9 9 3.6 13 3C15.6 2.5 17.8 2.3 19.4 2C20.8 1.5 20.8-1.5 19.4-1.9C17.5-2.2 15-2.3 12-2.6C8-3 4-3.6 0.5-3.6C-1.4-3.5-2.6-2.4-2.6 0Z',
  'f-sh': 'M-1.5 0C-1.5 1.8 0 2.6 2.5 2.7C5.5 2.8 9 2 13 1.5C15.5 1.2 17.5 1.1 18.6 0.9C19.2 0.4 19.2-0.4 18.6-0.9C17.5-1.1 15.5-1.2 13-1.4C9-1.8 5.5-2.5 2.5-2.5C0-2.4-1.5-1.7-1.5 0Z',
  'f-ft': 'M-1.4 1.6C0.4 1.8 1.8 1 2.6-0.6C2.9-1.3 2.9-2 2.4-2L-1.6-2C-2.1-2-2.3-1.4-2.2-0.4C-2.1 0.6-1.9 1.3-1.4 1.6Z',
  'f-pv': 'M4.4-5.8C2-6.4 0.2-6.9-1-6.6C-2.8-6-4.2-3.6-4.8-1.4L-4.8 1.4C-4.2 3.6-2.8 6-1 6.6C0.2 6.9 2 6.4 4.4 5.8Z',
  'f-ab': 'M0.5-6C4-5.3 7.5-4.9 11.5-5.7L11.5 5.7C7.5 4.9 4 5.3 0.5 6Z',
  'f-ch': 'M-2-5.2C2-5.6 6-6.6 10-7.6C11.8-8 13.2-7.6 14.2-6.4L15.2-2.2C15.4-1 15.4 1 15.2 2.2L14.2 6.4C13.2 7.6 11.8 8 10 7.6C6 6.6 2 5.6-2 5.2Z',
  'f-nk': 'M-8.6-2.3L-2.2-1.9L-2.2 1.9L-8.6 2.3Z',
  'f-hd': 'M4.7 0C4.7 2.4 3.2 3.9 0.8 3.9C-1.2 3.9-3 3-4 1.6C-4.5 0.8-4.5-0.8-4-1.6C-3-3-1.2-3.9 0.8-3.9C3.2-3.9 4.7-2.4 4.7 0ZM1.2 3.6C1.2 5-1 5-1 3.6ZM-1-3.6C-1-5 1.2-5 1.2-3.6Z',
  's-ua-s': 'M-3-0.3C3-0.4 9-0.4 16-0.3L16-4L-3-4Z',
  's-fa-s': 'M-2 0C3 0 8 0 13-0.1L13-3L-2-3Z',
  's-th-s': 'M-3-2C5-2.6 13-1.8 21-0.8L21-6L-3-6Z',
  's-sh-s': 'M-2-1.4C4-1.9 10-1 19-0.5L19-5L-2-5Z',
  's-ft-s': 'M-3-1.3L9-1.3L9-3L-3-3Z',
  's-pv-s': 'M-5-0.6C-3-2.8-0.6-3.8 4.6-4L4.6-7L-5-7Z',
  's-ab-s': 'M-1-1.9C4-2.1 8-2 12-2.3L12-5L-1-5Z',
  's-ch-s': 'M-3-2.6C3-2.8 9-3.2 16-1.6L16-6L-3-6Z',
  's-hd-s': 'M6 5L3.4 5C2.6 2.6 1.6 0 0.8-1.6C0-2.8-1-3.4-2-4L-2-6L6-6ZM0.9-0.8C0.9-0.2 0.4 0.1-0.2 0.1C-0.8 0.1-1.2-0.3-1.2-0.8C-1.2-1.4-0.8-1.7-0.2-1.7C0.4-1.7 0.9-1.4 0.9-0.8Z',
  'f-ua-s': 'M-3-0.9C4-1.1 10-0.9 16-0.5L16-4L-3-4Z',
  'f-fa-s': 'M-2-0.6L13-0.4L13-3L-2-3Z',
  'f-th-s': 'M-3-1.4C5-1.6 13-1 21-0.6L21-5L-3-5Z',
  'f-sh-s': 'M-2-1L19-0.4L19-4L-2-4Z',
  'f-ab-s': 'M-1 4.4C4 3.6 8 3.6 13 4.6L13 7L-1 7ZM-1-4.4C4-3.6 8-3.6 13-4.6L13-7L-1-7Z',
  'f-pv-s': 'M-5 3C-2 4.4 2 4.8 5.5 4.4L5.5 8L-5 8ZM-5-3C-2-4.4 2-4.8 5.5-4.4L5.5-8L-5-8Z',
  'f-ch-s': 'M-3 4.4C3 4.8 9 5.8 16 5.4L16 9L-3 9ZM-3-4.4C3-4.8 9-5.8 16-5.4L16-9L-3-9Z',
  'f-hd-s': 'M6-6L6 6L2.6 6C3.2 3 3.4 1 3.4 0C3.4-1 3.2-3 2.6-6ZM0.5-0.2L-1.3-0.55C-1.7-0.3-1.7 0.3-1.3 0.55L0.5 0.2Z',
} as const;
export type ShapeId = keyof typeof SHAPES;

export interface Box {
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

/** Contorno de cada subtrayecto de una silueta (M, L y C absolutos): los vértices y 5 muestras por curva. */
function rings(d: string): Vec[][] {
  const out: Vec[][] = [];
  let pts: Vec[] = [];
  let at: Vec = { x: 0, y: 0 };
  for (const [, cmd, args] of d.matchAll(/([MLCZ])([^MLCZ]*)/gu)) {
    const n = (args?.match(/-?\d*\.?\d+/gu) ?? []).map(Number);
    if (cmd === 'M' && pts.length) {
      out.push(pts);
      pts = [];
    }
    if (cmd === 'C') {
      for (let i = 0; i + 5 < n.length; i += 6) {
        const [x1, y1, x2, y2, x, y] = n.slice(i, i + 6) as [number, number, number, number, number, number];
        for (const t of [0.2, 0.4, 0.6, 0.8, 1]) {
          const a = (1 - t) ** 3;
          const b = 3 * (1 - t) ** 2 * t;
          const c = 3 * (1 - t) * t * t;
          const e = t ** 3;
          pts.push({ x: a * at.x + b * x1 + c * x2 + e * x, y: a * at.y + b * y1 + c * y2 + e * y });
        }
        at = { x, y };
      }
    } else if (cmd !== 'Z') {
      for (let i = 0; i + 1 < n.length; i += 2) {
        at = { x: n[i]!, y: n[i + 1]! };
        pts.push(at);
      }
    }
  }
  if (pts.length) out.push(pts);
  return out;
}
const RINGS = Object.fromEntries(Object.entries(SHAPES).map(([id, d]) => [id, rings(d)])) as Record<ShapeId, Vec[][]>;
const POINTS = Object.fromEntries(Object.entries(RINGS).map(([id, r]) => [id, r.flat()])) as Record<ShapeId, Vec[]>;
const BOXES = Object.fromEntries(
  Object.entries(POINTS).map(([id, pts]) => {
    const box: Box = { ...EMPTY };
    for (const pt of pts) grow(box, pt.x, pt.y, 0);
    return [id, box];
  }),
) as Record<ShapeId, Box>;
export const shapeBox = (id: ShapeId): Box => BOXES[id];
/** Si un punto local cae dentro de una silueta (regla nonzero, como el SVG: orejas y óvalo suman, no se anulan). */
export function insideShape(id: ShapeId, pt: Vec): boolean {
  let winding = 0;
  for (const ring of RINGS[id]) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!;
      const b = ring[(i + 1) % ring.length]!;
      const side = (b.x - a.x) * (pt.y - a.y) - (pt.x - a.x) * (b.y - a.y);
      if (a.y <= pt.y && b.y > pt.y && side > 0) winding++;
      else if (a.y > pt.y && b.y <= pt.y && side < 0) winding--;
    }
  }
  return winding !== 0;
}

export type Attrs = Record<string, string>;
export interface ElementSpec {
  /** Estable entre cuadros de una misma animación: el reproductor actualiza el elemento por esta clave. */
  key: string;
  tag: 'line' | 'circle' | 'ellipse' | 'polygon' | 'path' | 'use' | 'g';
  className: string;
  /** Atributos que se escriben (los que cambian por cuadro y los fijos de geometría). */
  attrs: Attrs;
  /** `<use>` de una silueta (FigureSvg pone el prefijo de la instancia). */
  ref?: ShapeId;
  /** `<g>` recortado por una silueta, en su espacio local. */
  clip?: ShapeId;
  /** Relleno con la trama del músculo secundario. */
  hatch?: boolean;
  children?: ElementSpec[];
  /** Puntos en pantalla que ocupa el elemento (cámara y pruebas; se calculan solo si se piden). Los hijos no cuentan. */
  extent?: () => readonly Vec[];
}
export interface Layer {
  id: string;
  /** Tono del grupo (`an-skin`, `an-far`) o vacío. */
  className: string;
  items: ElementSpec[];
}

/** Todos los elementos, en orden de dibujo (incluidos los hijos). */
export function flatItems(layers: readonly Layer[]): ElementSpec[] {
  const out: ElementSpec[] = [];
  const walk = (spec: ElementSpec) => {
    out.push(spec);
    spec.children?.forEach(walk);
  };
  for (const l of layers) l.items.forEach(walk);
  return out;
}

export interface FigureMuscle {
  region: string;
  level: 'primary' | 'secondary';
}

/** Cuadro de dibujo: el de la cinemática más el giro de la pelvis (`rootRot`), que los puntos no dan en lateral. */
export interface DrawFrame extends FigureFrame {
  rootRot?: number;
}
/** Cuadro de dibujo en `tMs` (sin canal nuevo: `rootRot` sale del mismo muestreo que usa `frameAt`). */
export function drawFrameAt(anim: ResolvedAnimation, tMs: number): DrawFrame {
  return { ...frameAt(anim, tMs).frame, rootRot: sampleAt(anim, tMs).pose.rootRot };
}

const f = (n: number): string => String(Math.round(n * 100) / 100 + 0);
const f3 = (n: number): string => String(Math.round(n * 1000) / 1000 + 0);
const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k });
const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
const unit = (a: Vec): Vec => {
  const len = Math.hypot(a.x, a.y) || 1;
  return { x: a.x / len, y: a.y / len };
};
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** Ángulo sin signo entre dos direcciones, en grados. */
const angle = (a: Vec, b: Vec) => (Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y))) * 180) / Math.PI;

// ------------------------------------------------------------------ marcos de las piezas (figura-v2 §3.1)

interface Fr {
  u: Vec;
  v: Vec;
  o: Vec;
}
/** Cara anterior en lateral y lado L en frontal (`V = (U.y, -U.x)`). */
const sideV = (u: Vec): Vec => ({ x: u.y, y: -u.x });
/** Tronco y cabeza (delante) y lado R en frontal (`V = (-U.y, U.x)`). */
const ccwV = (u: Vec): Vec => ({ x: -u.y, y: u.x });
const frameOf = (a: Vec, b: Vec, rule: (u: Vec) => Vec, offset: Vec = { x: 0, y: 0 }): Fr => {
  const u = unit(sub(b, a));
  return { u, v: rule(u), o: add(a, offset) };
};
const matrixOf = ({ u, v, o }: Fr): string => `matrix(${f3(u.x)} ${f3(u.y)} ${f3(v.x)} ${f3(v.y)} ${f(o.x)} ${f(o.y)})`;
const toScreen = ({ u, v, o }: Fr, p: Vec): Vec => ({ x: o.x + u.x * p.x + v.x * p.y, y: o.y + u.y * p.x + v.y * p.y });
const pointsOf = (fr: Fr, shape: ShapeId) => (): Vec[] => POINTS[shape].map((pt) => toScreen(fr, pt));

type PieceName = 'pv' | 'ab' | 'ch' | 'nk' | 'hd' | 'ua' | 'fa' | 'hn' | 'th' | 'sh' | 'ft';

// ------------------------------------------------------------------ músculos (figura-v2 §7)

type MusclePiece = 'pv' | 'ab' | 'ch' | 'ua' | 'fa' | 'th' | 'sh';
/** `[pieza, cx, cy, rx, ry]` en el marco local de la pieza; en frontal, `mirror` = una elipse a cada lado del tronco (±cy). */
type MuscleShape = readonly [MusclePiece, number, number, number, number, mirror?: true];
const SIDE_MUSCLES: Record<string, MuscleShape> = {
  'deltoid-front': ['ua', 1.2, 2, 3.4, 1.7], 'deltoid-side': ['ua', 0.2, 0, 2.8, 2.6], 'deltoid-rear': ['ua', 1.2, -2, 3.4, 1.7],
  biceps: ['ua', 7.8, 2, 4.8, 1.4], triceps: ['ua', 7.4, -2.1, 5.8, 1.5], brachialis: ['ua', 11.8, 1.4, 2.4, 1],
  'forearm-front': ['fa', 5, 1.6, 5.4, 1.1], 'forearm-back': ['fa', 5, -1.5, 5.4, 1], brachioradialis: ['fa', 2.6, 1.7, 3.4, 1],
  quadriceps: ['th', 10, 3.4, 9.6, 2.6], hamstrings: ['th', 10, -3.6, 9.4, 2.4],
  calves: ['sh', 5.6, -2.8, 5.6, 1.9], soleus: ['sh', 11.5, -1.7, 4.2, 1.1], tibialis: ['sh', 8, 1.9, 6.5, 0.9],
  'pectoral-upper': ['ch', 10.8, 3.9, 2.6, 1.6], 'pectoral-lower': ['ch', 7.6, 3.8, 2.4, 1.4], 'abs-upper': ['ch', 2.2, 3.3, 3.2, 1],
  'abs-lower': ['ab', 4.6, 3.2, 4.8, 1], obliques: ['ab', 6, 0.6, 4.2, 1.8], 'lower-back': ['ab', 6, -3, 4.8, 1.1],
  lats: ['ch', 6.6, -3.9, 5.6, 1.5], 'trapezius-upper': ['ch', 13.8, -2.2, 1.6, 1.6], 'trapezius-mid': ['ch', 10.6, -3.6, 2.8, 1],
  glutes: ['pv', -1.4, -4.4, 3.2, 2], 'glute-medius': ['pv', 2.4, -2.8, 2.2, 1.6], 'hip-front': ['pv', 1.6, 3.4, 2.4, 1],
};
const FRONT_MUSCLES: Record<string, MuscleShape> = {
  'pectoral-upper': ['ch', 11.4, 3.6, 1.8, 3.2, true], 'pectoral-lower': ['ch', 8.6, 3.8, 1.8, 3.4, true], 'trapezius-upper': ['ch', 14.6, 4.2, 1, 2, true],
  'abs-upper': ['ab', 9.4, 0, 2.6, 2.4], 'abs-lower': ['ab', 3.6, 0, 3.2, 2.4], obliques: ['ab', 6, 4.4, 4.4, 1.2, true], 'hip-front': ['pv', 1.2, 4.4, 1.6, 1.4, true],
  'deltoid-side': ['ua', 0.4, 1.4, 3, 2.2], 'deltoid-front': ['ua', 1, -0.8, 3, 1.6], biceps: ['ua', 7.8, 0.2, 4.8, 1.6], brachialis: ['ua', 11.8, 1.3, 2.2, 0.9],
  'forearm-front': ['fa', 5, -0.3, 5.2, 1.4], brachioradialis: ['fa', 2.4, 1.3, 3.2, 1],
  quadriceps: ['th', 9.6, 1, 9, 2.6], adductors: ['th', 4.6, -2.6, 5.4, 1.4], tibialis: ['sh', 8, 1, 6.4, 1],
};
/** En lateral, con el hombro por encima de 135° la cara anterior del brazo queda atrás: bíceps y tríceps se ocultan (siguen en el mini mapa). */
const ARM_FACES = new Set(['biceps', 'triceps']);
const OVERHEAD = 135;

/** Regiones del mapa (catálogo) que la figura sabe dibujar en alguna vista. La principal gana sobre la secundaria. */
export function figureMuscles(map: ExerciseMap): FigureMuscle[] {
  if (map.mode !== 'highlight') return [];
  const levels = new Map<string, 'primary' | 'secondary'>();
  for (const [region, level] of [...Object.entries(map.front), ...Object.entries(map.back)] as [string, 'primary' | 'secondary'][]) {
    if (!(region in SIDE_MUSCLES) && !(region in FRONT_MUSCLES)) continue;
    if (levels.get(region) !== 'primary') levels.set(region, level);
  }
  return [...levels].map(([region, level]) => ({ region, level })).sort((a, b) => a.region.localeCompare(b.region));
}

// ------------------------------------------------------------------ piezas

const spec = (key: string, tag: ElementSpec['tag'], className: string, attrs: Attrs = {}, extra: Partial<ElementSpec> = {}): ElementSpec => ({ key, tag, className, attrs, ...extra });

/** Relleno de la pieza y, recortados por su silueta, la sombra y los músculos (figura-v2 §3.3). */
function piece(key: string, shape: ShapeId, fr: Fr, muscles: ElementSpec[] = []): ElementSpec {
  const shade = `${shape}-s`;
  const inner = [...(shade in SHAPES ? [spec(`${key}:s`, 'use', 'an-shade', {}, { ref: shade as ShapeId })] : []), ...muscles];
  return spec(key, 'g', '', { transform: matrixOf(fr) }, {
    children: [spec(`${key}:f`, 'use', '', {}, { ref: shape }), ...(inner.length ? [spec(`${key}:c`, 'g', '', {}, { clip: shape, children: inner })] : [])],
    extent: pointsOf(fr, shape),
  });
}
/** Capa inferior del borde: la silueta con relleno y trazo `--an-rim` de ancho `w` (deja `w / 2` visibles por fuera). */
const rim = (key: string, shape: ShapeId, fr: Fr, w: number): ElementSpec =>
  spec(`${key}:r`, 'use', 'an-rim-u', { transform: matrixOf(fr), 'stroke-width': f(w) }, { ref: shape, extent: pointsOf(fr, shape) });
/** Pliegue: el contorno de las piezas distales encima de la proximal; solo cambia su ancho (0 = no se ve). */
const crease = (key: string, parts: readonly (readonly [ShapeId, Fr])[], width: number): ElementSpec =>
  spec(`${key}:k`, 'g', 'an-crease', { 'stroke-width': f(width) }, {
    children: parts.map(([shape, fr], i) => spec(`${key}:k${i}`, 'use', '', { transform: matrixOf(fr) }, { ref: shape })),
  });

// ------------------------------------------------------------------ equipo (figura-v2 §8)

interface PropParts {
  behind: ElementSpec[];
  front: ElementSpec[];
}
/** Barra en la espalda alta (de lado): cuánto va el centro detrás del eje del tronco y bajo chestTop (el disco cercano baja 2,9 y avanza 3,7). */
const UPPER_BACK = { behind: 7, down: 0 } as const;
const BAR = { far: { x: -6.43, y: -5.08 }, near: { x: 3.67, y: 2.94 }, r: 7.96, rx: 2.14, tube: 1.3 };
const DUMBBELL = { far: { x: -2.75, y: -2.45 }, near: { x: 2.45, y: 2.14 }, r: 4.9, rx: 1.8, tube: 1.6 };

function line(key: string, className: string, a: Vec, b: Vec, width: number): ElementSpec {
  return spec(key, 'line', className, { x1: f(a.x), y1: f(a.y), x2: f(b.x), y2: f(b.y), 'stroke-width': f(width) });
}
/** Tubo con borde: el trazo `--an-rim` 1 u más ancho va debajo. */
const tube = (key: string, className: string, a: Vec, b: Vec, width: number, border = 1): ElementSpec[] => [line(`${key}o`, 'an-rim-l', a, b, width + border), line(key, className, a, b, width)];
const circle = (key: string, className: string, c: Vec, r: number): ElementSpec => spec(key, 'circle', className, { cx: f(c.x), cy: f(c.y), r: f(r) });
const ellipse = (key: string, className: string, c: Vec, rx: number, ry: number): ElementSpec => spec(key, 'ellipse', className, { cx: f(c.x), cy: f(c.y), rx: f(rx), ry: f(ry) });
const polygon = (key: string, className: string, points: readonly Vec[]): ElementSpec => spec(key, 'polygon', className, { points: points.map((p) => `${f(p.x)},${f(p.y)}`).join(' ') });
/** Grupo trasladado con hijos fijos (kettlebell, balón, asa, cuerda): por cuadro solo cambia el `transform`. */
const moved = (key: string, c: Vec, box: Box, children: ElementSpec[]): ElementSpec =>
  spec(key, 'g', '', { transform: `translate(${f(c.x)} ${f(c.y)})` }, {
    children,
    extent: () => [add(c, { x: box.minX, y: box.minY }), add(c, { x: box.maxX, y: box.maxY })],
  });
const pulleyWheel = (key: string, c: Vec): ElementSpec[] => [circle(`${key}w`, 'an-pulley', c, 2.4), circle(`${key}b`, 'an-plate', c, 0.9)];

/**
 * Disco: canto 0,5 u hacia el fondo por el eje, cara 0,5 u hacia la cámara y buje. Translúcido (`ghost`, CAV-27): cara y canto
 * casi transparentes con contorno sobre un borde ancho debajo; el buje sigue opaco.
 */
function disc(key: string, c: Vec, axis: Vec, rx: number, ry: number, ghost = false): ElementSpec[] {
  const face = add(c, mul(axis, 0.5));
  const edge = sub(c, mul(axis, 0.5));
  const hub = ellipse(`${key}:h`, 'an-hub', face, Math.min(0.8, rx * 0.4), 1.6 * (ry / BAR.r));
  if (!ghost) return [ellipse(`${key}:e`, 'an-edge', edge, rx, ry), ellipse(`${key}:d`, 'an-plate', face, rx, ry), hub];
  return [
    ellipse(`${key}:er`, 'an-ghost-r', edge, rx, ry),
    ellipse(`${key}:e`, 'an-edge an-ghost', edge, rx, ry),
    ellipse(`${key}:dr`, 'an-ghost-r', face, rx, ry),
    ellipse(`${key}:d`, 'an-plate an-ghost', face, rx, ry),
    hub,
  ];
}
/** Elipses opacas de un disco (canto y cara) en pantalla: lo que puede tapar la cara (CAV-27). */
function discCover(c: Vec, axis: Vec, rx: number, ry: number): (p: Vec) => boolean {
  const centers = [sub(c, mul(axis, 0.5)), add(c, mul(axis, 0.5))];
  return (p) => centers.some((o) => ((p.x - o.x) / rx) ** 2 + ((p.y - o.y) / ry) ** 2 <= 1);
}
/** Barra o mancuerna de lado: el eje va en profundidad, en perspectiva oblicua (props.md). */
function weight(key: string, c: Vec, k: typeof BAR, scale: number, ghosts: ReadonlySet<string>, covers: Covers): PropParts {
  const axis = unit(sub(k.near, k.far));
  const near = add(c, mul(k.near, scale));
  covers.set(`${key}:n`, discCover(near, axis, k.rx * scale, k.r * scale));
  return {
    behind: [...tube(`${key}:t`, 'an-tube', add(c, mul(k.far, 1.18 * scale)), add(c, mul(k.near, 1.18 * scale)), k.tube), ...disc(`${key}:f`, add(c, mul(k.far, scale)), axis, k.rx * scale, k.r * scale)],
    front: disc(`${key}:n`, near, axis, k.rx * scale, k.r * scale, ghosts.has(`${key}:n`)),
  };
}
/** De frente, el eje va a lo ancho de la pantalla; el canto de cada disco mira hacia afuera. */
function weightFront(key: string, c: Vec, half: number, r: number, width: number, ghosts: ReadonlySet<string>, covers: Covers): PropParts {
  const a = { x: c.x - half, y: c.y };
  const b = { x: c.x + half, y: c.y };
  const rx = Math.max(1, r * 0.27);
  covers.set(`${key}:a`, discCover(a, { x: 1.6, y: 0 }, rx, r));
  covers.set(`${key}:b`, discCover(b, { x: -1.6, y: 0 }, rx, r));
  return {
    behind: tube(`${key}:t`, 'an-tube', { x: a.x - 1.2, y: a.y }, { x: b.x + 1.2, y: b.y }, width),
    front: [...disc(`${key}:a`, a, { x: 1.6, y: 0 }, rx, r, ghosts.has(`${key}:a`)), ...disc(`${key}:b`, b, { x: -1.6, y: 0 }, rx, r, ghosts.has(`${key}:b`))],
  };
}
/** Disco del equipo anterior (clave del disco → si un punto de pantalla cae sobre su canto o su cara). */
type Covers = Map<string, (p: Vec) => boolean>;

function propParts(anim: ResolvedAnimation, frame: FigureFrame, prop: AnimationProp, index: number, ghosts: ReadonlySet<string> = NO_GHOSTS, covers: Covers = new Map()): PropParts {
  const key = `p${index}`;
  const side = anim.view === 'side';
  const e = frame.effectors;
  const farHand = (at: Effector) => side && (at === 'handR' || at === 'kneeR' || at === 'ankleR' || at === 'toeR');
  const place = (at: Effector): Vec => (farHand(at) ? add(e[at], FAR) : e[at]);
  /** Barra en chestTop, de lado: va sobre la espalda alta, con el disco cercano detrás del eje del tronco. */
  const upperBack = (): Vec => {
    const u = unit(sub(frame.points.chestTop, frame.points.waist));
    return add(e.chestTop, add(mul({ x: u.y, y: -u.x }, UPPER_BACK.behind), mul(u, -UPPER_BACK.down)));
  };
  const behind: ElementSpec[] = [];
  const front: ElementSpec[] = [];
  const zero = { x: 0, y: 0 };
  switch (prop.kind) {
    case 'bench': {
      const a = { x: prop.at.x, y: prop.at.y };
      const rad = (prop.angle * Math.PI) / 180;
      const b = { x: a.x + Math.cos(rad) * prop.length, y: a.y + Math.sin(rad) * prop.length };
      const n = { x: -Math.sin(rad) * 4.9, y: Math.cos(rad) * 4.9 };
      const lip = mul(n, 1 - 1 / 4.9);
      const legAt = (p: Vec, o: Vec, k: string, far: boolean) =>
        far ? [line(k, 'an-legfar', add(p, o), { x: p.x + o.x, y: STAGE.floorY }, 1.2)] : tube(k, 'an-tube', p, { x: p.x, y: STAGE.floorY }, 1.2);
      const board = (o: Vec, cls: string, k: string) => polygon(k, cls, [add(a, o), add(b, o), add(add(b, n), o), add(add(a, n), o)]);
      behind.push(...legAt(add(a, n), FAR, `${key}:lf0`, true), ...legAt(add(b, n), FAR, `${key}:lf1`, true), board(FAR, 'an-padfar', `${key}:bf`));
      behind.push(...legAt(add(add(a, n), mul(sub(b, a), 0.12)), zero, `${key}:l0`, false), ...legAt(add(add(b, n), mul(sub(a, b), 0.12)), zero, `${key}:l1`, false));
      behind.push(board(zero, 'an-pad', `${key}:b`), polygon(`${key}:e`, 'an-pad-e', [add(a, lip), add(b, lip), add(b, n), add(a, n)]));
      break;
    }
    case 'box': {
      const { x, y } = prop.at;
      const lip = Math.min(1.2, prop.h * 0.25);
      behind.push(
        polygon(`${key}:b`, 'an-pad', [prop.at, { x: x + prop.w, y }, { x: x + prop.w, y: y + prop.h }, { x, y: y + prop.h }]),
        polygon(`${key}:e`, 'an-pad-e', [{ x, y: y + prop.h - lip }, { x: x + prop.w, y: y + prop.h - lip }, { x: x + prop.w, y: y + prop.h }, { x, y: y + prop.h }]),
      );
      break;
    }
    case 'pad': {
      const rad = (prop.angle * Math.PI) / 180;
      const u = { x: Math.cos(rad), y: Math.sin(rad) };
      const v = { x: -Math.sin(rad), y: Math.cos(rad) };
      const p0 = prop.at;
      const p1 = add(p0, mul(u, prop.w));
      const p2 = add(p1, mul(v, prop.h));
      const p3 = add(p0, mul(v, prop.h));
      const lip = mul(v, prop.h - Math.min(1, prop.h * 0.3));
      behind.push(polygon(`${key}:b`, 'an-pad', [p0, p1, p2, p3]), polygon(`${key}:e`, 'an-pad-e', [add(p0, lip), add(p1, lip), p2, p3]));
      break;
    }
    case 'bar': {
      const post = { x: prop.at.x + 9, y: prop.at.y };
      behind.push(...tube(`${key}:post`, 'an-tube', post, { x: post.x, y: STAGE.floorY }, 1.2), ...tube(`${key}:arm`, 'an-tube', prop.at, post, 1.4), circle(`${key}:r`, 'an-hub', prop.at, 1.2));
      break;
    }
    case 'rails':
      behind.push(...tube(`${key}:r`, 'an-tube', { x: prop.x, y: prop.top }, { x: prop.x, y: prop.bottom }, 1.2));
      break;
    case 'ball':
      behind.push(circle(`${key}:b`, 'an-pad', prop.at, prop.r), ellipse(`${key}:s`, 'an-pad-e', { x: prop.at.x, y: prop.at.y + prop.r * 0.62 }, prop.r * 0.62, prop.r * 0.22));
      break;
    case 'pulley':
      // El mástil sube solo 8 u sobre la polea: nacer en y = 0 agrandaba el recuadro sin aportar nada (CAV-26).
      behind.push(...tube(`${key}:m`, 'an-tube', { x: prop.at.x, y: Math.max(0, prop.at.y - 8) }, prop.at, 1.2), ...pulleyWheel(`${key}:p`, prop.at));
      break;
    case 'cable': {
      const pulley = anim.props.find((p) => p.kind === 'pulley' && p.id === prop.from);
      // De lado, la cinta de la mano cercana (anillas) pasa por delante del brazo; la de las dos manos o la lejana, por detrás.
      if (pulley && pulley.kind === 'pulley') (side && prop.to === 'handL' ? front : behind).push(...tube(`${key}:c`, 'an-cable', pulley.at, place(prop.to), 0.5, 0.6));
      break;
    }
    case 'band':
      behind.push(...tube(`${key}:b`, 'an-band', prop.from, place(prop.to), 0.8, 0.6));
      break;
    case 'lever':
      behind.push(...tube(`${key}:l`, 'an-tube', prop.pivot, place(prop.to), 1.6), ...pulleyWheel(`${key}:pv`, prop.pivot));
      break;
    case 'barbell':
    case 'ezbar':
    case 'trapbar': {
      const c = side && prop.at === 'chestTop' ? upperBack() : place(prop.at);
      const mine: Covers = new Map();
      const parts = side ? weight(key, c, BAR, prop.kind === 'barbell' ? 1 : 0.85, ghosts, mine) : weightFront(key, c, 17, 6, BAR.tube, ghosts, mine);
      if (!farHand(prop.at)) for (const [k, hit] of mine) covers.set(k, hit);
      (farHand(prop.at) ? behind : front).push(...parts.front);
      behind.push(...parts.behind);
      break;
    }
    case 'dumbbell': {
      const c = place(prop.at);
      const mine: Covers = new Map();
      const parts = side ? weight(key, c, DUMBBELL, 1, ghosts, mine) : weightFront(key, c, 3.2, 3.7, DUMBBELL.tube, ghosts, mine);
      if (!farHand(prop.at)) for (const [k, hit] of mine) covers.set(k, hit);
      // La mancuerna del lado lejano queda detrás de todo el cuerpo.
      behind.push(...parts.behind, ...(farHand(prop.at) ? parts.front : []));
      if (!farHand(prop.at)) front.push(...parts.front);
      break;
    }
    case 'kettlebell':
      behind.push(
        moved(`${key}:k`, add(place(prop.at), { x: 0, y: 4.5 }), { minX: -5, minY: -5.4, maxX: 5, maxY: 4.6 }, [
          spec(`${key}:kh`, 'path', 'an-grip', { d: 'M-2.4-2.6C-2.4-5.6 2.4-5.6 2.4-2.6' }),
          spec(`${key}:kb`, 'path', 'an-plate', { d: 'M-2.6 4.2C-5.6 3.2-5.6-3.6 0-3.8C5.6-3.6 5.6 3.2 2.6 4.2Z' }),
        ]),
      );
      break;
    case 'plate': {
      const c = place(prop.at);
      const axis = side ? unit(sub(BAR.near, BAR.far)) : { x: 0.5, y: 0 };
      covers.set(key, discCover(c, axis, side ? 1.9 : 6.4, 7));
      front.push(...disc(key, c, axis, side ? 1.9 : 6.4, 7, ghosts.has(key)));
      break;
    }
    case 'medball':
      front.push(
        moved(`${key}:m`, place(prop.at), { minX: -5.8, minY: -5.8, maxX: 5.8, maxY: 5.8 }, [
          spec(`${key}:mb`, 'circle', 'an-plate', { r: '5.5' }),
          spec(`${key}:ms`, 'ellipse', 'an-stripe', { rx: '5.3', ry: '1.1' }),
        ]),
      );
      break;
    case 'handle':
      front.push(
        moved(`${key}:h`, place(prop.at), { minX: -3, minY: -3.4, maxX: 3, maxY: 0.6 }, [spec(`${key}:hd`, 'path', 'an-grip', { d: 'M-2.6 0L2.6 0M-2.2 0C-2.2-3.2 2.2-3.2 2.2 0' })]),
      );
      break;
    case 'rope':
      (farHand(prop.at) ? behind : front).push(
        moved(`${key}:r`, place(prop.at), { minX: -2.8, minY: -0.6, maxX: 2.8, maxY: 3.8 }, [
          spec(`${key}:ro`, 'path', 'an-rope-r', { d: 'M0 0L-2.2 3.2M0 0L2.2 3.2' }),
          spec(`${key}:ri`, 'path', 'an-rope', { d: 'M0 0L-2.2 3.2M0 0L2.2 3.2' }),
        ]),
      );
      break;
  }
  return { behind, front };
}

/** Manos que sujetan equipo (figura-v2 §4.1). Se decide una vez por animación: la estructura del SVG no cambia entre cuadros. */
const GRIPS = new WeakMap<ResolvedAnimation, { L: boolean; R: boolean }>();
const HELD = new Set<string>(HELD_PROPS);
function gripsOf(anim: ResolvedAnimation): { L: boolean; R: boolean } {
  const cached = GRIPS.get(anim);
  if (cached) return cached;
  const grips = { L: false, R: false };
  const hold = (at: Effector) => {
    if (at === 'handL' || at === 'hands') grips.L = true;
    if (at === 'handR' || at === 'hands') grips.R = true;
  };
  const first = anim.props.some((p) => p.kind === 'bar') ? frameAt(anim, 0).frame : null;
  for (const p of anim.props) {
    if (HELD.has(p.kind) && 'at' in p && typeof p.at === 'string') hold(p.at);
    else if ((p.kind === 'cable' || p.kind === 'band' || p.kind === 'lever') && typeof p.to === 'string') hold(p.to);
    else if (p.kind === 'bar' && first) {
      for (const s of ['L', 'R'] as const) if (Math.hypot(first.points[`handTip${s}`].x - p.at.x, first.points[`handTip${s}`].y - p.at.y) <= 2) grips[s] = true;
    }
  }
  GRIPS.set(anim, grips);
  return grips;
}

// ------------------------------------------------------------------ disco translúcido (anexo v2.2 §D, CAV-27)

const NO_GHOSTS: ReadonlySet<string> = new Set();
/** Parte de la cabeza que puede tapar el equipo anterior opaco en un cuadro antes de volverlo translúcido. */
const HEAD_COVER_MAX = 0.15;
/** Marco de la cabeza: el eje del cuello, con origen en el centro de la cabeza. */
const headFrame = (p: FigureFrame['points']): Fr => ({ ...frameOf(p.chestTop, p.headCenter, ccwV), o: p.headCenter });
/** Rejilla de puntos (paso 0,3 u) dentro de la silueta de la cabeza, en su marco local. */
const HEAD_GRIDS = new Map<ShapeId, Vec[]>();
function headGrid(shape: ShapeId): Vec[] {
  const cached = HEAD_GRIDS.get(shape);
  if (cached) return cached;
  const box = BOXES[shape];
  const pts: Vec[] = [];
  for (let x = box.minX; x <= box.maxX; x += 0.3) for (let y = box.minY; y <= box.maxY; y += 0.3) if (insideShape(shape, { x, y })) pts.push({ x, y });
  HEAD_GRIDS.set(shape, pts);
  return pts;
}
const WEIGHTS = new Set<string>(['barbell', 'ezbar', 'trapbar', 'dumbbell', 'plate']);
/**
 * Discos anteriores que van translúcidos en toda la animación: si en algún cuadro del muestreo los discos opacos tapan más
 * del 15 % de la cabeza, el que más tapa pasa a translúcido (y se repite). Se decide una vez por animación, como los agarres.
 */
const GHOSTS = new WeakMap<ResolvedAnimation, ReadonlySet<string>>();
function ghostsOf(anim: ResolvedAnimation): ReadonlySet<string> {
  const cached = GHOSTS.get(anim);
  if (cached) return cached;
  const ghosts = new Set<string>();
  if (anim.props.some((p) => WEIGHTS.has(p.kind))) {
    const grid = headGrid(anim.view === 'side' ? 's-hd' : 'f-hd');
    for (const t of sampleTimes(anim)) {
      const frame = drawFrameAt(anim, t);
      const covers: Covers = new Map();
      anim.props.forEach((prop, i) => propParts(anim, frame, prop, i, NO_GHOSTS, covers));
      if (!covers.size) continue;
      const fr = headFrame(frame.points);
      const head = grid.map((pt) => toScreen(fr, pt));
      for (;;) {
        const live = [...covers].filter(([k]) => !ghosts.has(k));
        const hits = live.map(([k, hit]) => [k, head.filter(hit).length] as const);
        const union = head.filter((pt) => live.some(([, hit]) => hit(pt))).length;
        if (union <= HEAD_COVER_MAX * head.length) break;
        const [worst] = hits.reduce((a, b) => (b[1] > a[1] ? b : a));
        ghosts.add(worst);
      }
    }
  }
  GHOSTS.set(anim, ghosts);
  return ghosts;
}

// ------------------------------------------------------------------ figura

/** Músculos secundarios que se dibujan en la figura como máximo (el resto queda en la lista de texto y en el mini mapa). */
const MAX_SECONDARY = 3;
/** Los principales y los 3 secundarios de mayor área (`rx × ry`) en esta vista; el empate se resuelve por id. */
function drawnMuscles(muscles: readonly FigureMuscle[], table: Record<string, MuscleShape>): FigureMuscle[] {
  const area = (m: FigureMuscle) => (table[m.region]?.[3] ?? 0) * (table[m.region]?.[4] ?? 0);
  const kept = new Set(
    muscles
      .filter((m) => m.level === 'secondary' && m.region in table)
      .sort((a, b) => area(b) - area(a) || a.region.localeCompare(b.region))
      .slice(0, MAX_SECONDARY),
  );
  return muscles.filter((m) => m.level === 'primary' || kept.has(m));
}
/** Piezas cuyo músculo principal puede quedar bajo el brazo cercano en lateral (CAV-21). */
const UNDER_ARM = ['pv', 'ab', 'ch', 'th'] as const;

/**
 * Capas de la figura en un cuadro, de atrás hacia delante (figura-v2 §9). La estructura (capas, claves y número de
 * elementos) depende solo de la animación y de los músculos: entre cuadros cambian `transform`, el ancho de los pliegues
 * y la visibilidad de bíceps y tríceps.
 */
export function buildLayers(anim: ResolvedAnimation, frame: DrawFrame, muscles: readonly FigureMuscle[] = [], rimWidth = 1): Layer[] {
  const p = frame.points;
  const side = anim.view === 'side';
  const ghosts = ghostsOf(anim);
  const props = anim.props.map((prop, i) => propParts(anim, frame, prop, i, ghosts));
  const layer = (id: string, className: string, items: ElementSpec[]): Layer => ({ id, className, items });
  const grips = gripsOf(anim);
  const shapeOf = (name: PieceName, s?: 'L' | 'R'): ShapeId => (name === 'hn' ? (grips[s ?? 'L'] ? 's-hg' : 's-ho') : (`${side ? 's' : 'f'}-${name}` as ShapeId));

  // Tronco y cabeza.
  const across = unit(sub(p.hipL, p.hipR));
  const pelvisU = side ? (frame.rootRot === undefined ? unit(sub(p.waist, p.root)) : { x: Math.sin((frame.rootRot * Math.PI) / 180), y: -Math.cos((frame.rootRot * Math.PI) / 180) }) : { x: across.y, y: -across.x };
  const trunk: Record<'pv' | 'ab' | 'ch' | 'nk' | 'hd', Fr> = {
    pv: { u: pelvisU, v: ccwV(pelvisU), o: p.root },
    ab: frameOf(p.root, p.waist, ccwV),
    ch: frameOf(p.waist, p.chestTop, ccwV),
    nk: headFrame(p),
    hd: headFrame(p),
  };

  // Miembros: en frontal `+V` es la cara lateral de cada lado; en lateral, la anterior (y el lado lejano, desplazado).
  const limbs = (s: 'L' | 'R') => {
    const rule = side || s === 'L' ? sideV : ccwV;
    const o = side && s === 'R' ? FAR : { x: 0, y: 0 };
    return {
      ua: frameOf(p[`shoulder${s}`], p[`elbow${s}`], rule, o),
      fa: frameOf(p[`elbow${s}`], p[`wrist${s}`], rule, o),
      hn: frameOf(p[`wrist${s}`], p[`handTip${s}`], rule, o),
      th: frameOf(p[`hip${s}`], p[`knee${s}`], rule, o),
      sh: frameOf(p[`knee${s}`], p[`ankle${s}`], rule, o),
      ft: frameOf(p[`ankle${s}`], p[`toe${s}`], rule, o),
    };
  };
  const L = limbs('L');
  const R = limbs('R');

  // Músculos de una pieza (solo lado cercano en lateral).
  const table = side ? SIDE_MUSCLES : FRONT_MUSCLES;
  const drawn = drawnMuscles(muscles, table);
  const overhead = side && angle(unit(sub(p.waist, p.chestTop)), L.ua.u) > OVERHEAD;
  // Todos los halos van antes que los rellenos: el halo de una región no corta el relleno de la vecina (pectoral, glúteo).
  const musclesOf = (name: PieceName, suffix: string): ElementSpec[] => {
    const pairs = drawn.flatMap((m) => {
      const shape = table[m.region];
      if (!shape || shape[0] !== name) return [];
      const [, cx, cy, rx, ry, mirror] = shape;
      return (mirror ? [cy, -cy] : [cy]).map((y, i) => {
        const k = `m:${m.region}${suffix}${mirror ? `:${i}` : ''}`;
        const geo: Attrs = { cx: f(cx), cy: f(y), rx: f(rx), ry: f(ry) };
        if (side && ARM_FACES.has(m.region)) geo.visibility = overhead ? 'hidden' : 'visible';
        return [
          spec(`${k}:h`, 'ellipse', 'an-mh', { ...geo }),
          spec(k, 'ellipse', m.level === 'primary' ? 'an-m1' : 'an-m2', { ...geo, 'data-region': m.region }, m.level === 'primary' ? {} : { hatch: true }),
        ] as const;
      });
    });
    return [...pairs.map(([halo]) => halo), ...pairs.map(([, fill]) => fill)];
  };

  // Pliegues progresivos (figura-v2 §4.4).
  const kneeW = (l: typeof L) => clamp01((angle(l.th.u, l.sh.u) - 60) / 40);
  const elbowW = (l: typeof L) => clamp01((angle(l.ua.u, l.fa.u) - 60) / 40);
  const hipW = clamp01((angle({ x: -pelvisU.x, y: -pelvisU.y }, L.th.u) - 45) / 35);

  const torsoNames = ['pv', 'ab', 'ch', 'nk', 'hd'] as const;
  const torsoRims = torsoNames.map((n) => rim(`T:${n}`, shapeOf(n), trunk[n], rimWidth));
  // El tronco va en dos pasadas (rellenos y luego sombras y músculos) para que las piezas se fundan sin costuras.
  const torsoItems = [
    ...torsoNames.map((n) => spec(`T:${n}:f`, 'use', '', { transform: matrixOf(trunk[n]) }, { ref: shapeOf(n), extent: pointsOf(trunk[n], shapeOf(n)) })),
    ...(['pv', 'ab', 'ch', 'hd'] as const).map((n) => {
      const full = piece(`T:${n}`, shapeOf(n), trunk[n], musclesOf(n, ''));
      return { ...full, children: full.children!.slice(1) };
    }),
  ];
  const armRims = (s: 'L' | 'R', l: typeof L) => (['ua', 'fa', 'hn'] as const).map((n) => rim(`${s}:${n}`, shapeOf(n, s), l[n], rimWidth));
  const legRims = (s: 'L' | 'R', l: typeof L) => (['th', 'sh', 'ft'] as const).map((n) => rim(`${s}:${n}`, shapeOf(n, s), l[n], rimWidth));
  const withMuscles = (s: 'L' | 'R') => !side || s === 'L';
  const arm = (s: 'L' | 'R', l: typeof L, shoulderCrease: boolean): ElementSpec[] => [
    ...(shoulderCrease ? [crease(`${s}:shoulder`, [[shapeOf('ua', s), l.ua], [shapeOf('fa', s), l.fa], [shapeOf('hn', s), l.hn]], rimWidth)] : []),
    piece(`${s}:ua`, shapeOf('ua', s), l.ua, withMuscles(s) ? musclesOf('ua', side ? '' : `:${s}`) : []),
    crease(`${s}:elbow`, [[shapeOf('fa', s), l.fa], [shapeOf('hn', s), l.hn]], elbowW(l) * rimWidth),
    piece(`${s}:fa`, shapeOf('fa', s), l.fa, withMuscles(s) ? musclesOf('fa', side ? '' : `:${s}`) : []),
    piece(`${s}:hn`, shapeOf('hn', s), l.hn),
  ];
  const leg = (s: 'L' | 'R', l: typeof L, hipCrease: boolean): ElementSpec[] => [
    ...(hipCrease ? [crease(`${s}:hip`, [[shapeOf('th', s), l.th]], hipW * rimWidth)] : []),
    piece(`${s}:th`, shapeOf('th', s), l.th, withMuscles(s) ? musclesOf('th', side ? '' : `:${s}`) : []),
    crease(`${s}:knee`, [[shapeOf('sh', s), l.sh], [shapeOf('ft', s), l.ft]], kneeW(l) * rimWidth),
    piece(`${s}:sh`, shapeOf('sh', s), l.sh, withMuscles(s) ? musclesOf('sh', side ? '' : `:${s}`) : []),
    piece(`${s}:ft`, shapeOf('ft', s), l.ft),
  ];

  // Contorno del principal de tronco o muslo encima del brazo cercano (lateral): el brazo va delante, pero el límite del
  // músculo se sigue viendo, como una transparencia. Uno por pieza: si el principal tiene dos regiones en ella (pectoral,
  // glúteo), la elipse que envuelve la caja de ambas, para no dibujar dos contornos cruzados. Siempre presente: la
  // estructura no cambia entre cuadros.
  const outlines = side
    ? UNDER_ARM.flatMap((name) => {
        const shapes = drawn
          .filter((m) => m.level === 'primary' && SIDE_MUSCLES[m.region]?.[0] === name)
          .map((m) => [m.region, SIDE_MUSCLES[m.region]!] as const)
          .sort(([a], [b]) => a.localeCompare(b));
        if (!shapes.length) return [];
        const box: Box = { ...EMPTY };
        for (const [, [, cx, cy, rx, ry]] of shapes) {
          grow(box, cx - rx, cy - ry, 0);
          grow(box, cx + rx, cy + ry, 0);
        }
        const geo: Attrs = { cx: f((box.minX + box.maxX) / 2), cy: f((box.minY + box.maxY) / 2), rx: f((box.maxX - box.minX) / 2), ry: f((box.maxY - box.minY) / 2) };
        const k = `O:${name}`;
        return [
          spec(k, 'g', '', { transform: matrixOf(name === 'th' ? L.th : trunk[name]) }, {
            children: [
              spec(`${k}:c`, 'g', '', {}, {
                clip: shapeOf(name),
                children: [spec(`${k}:h`, 'ellipse', 'an-mo-h', { ...geo }), spec(`${k}:o`, 'ellipse', 'an-mo', { ...geo, 'data-outline': shapes.map(([r]) => r).join(' ') })],
              }),
            ],
          }),
        ];
      })
    : [];
  const behind = layer('props-behind', '', props.flatMap((x) => x.behind));
  const before = layer('props-front', '', props.flatMap((x) => x.front));
  if (side) {
    return [
      behind,
      layer('far-arm', 'an-far', [...armRims('R', R), ...arm('R', R, false)]),
      layer('far-leg', 'an-far', [...legRims('R', R), ...leg('R', R, false)]),
      layer('body-rim', '', [...torsoRims, ...legRims('L', L), ...armRims('L', L)]),
      layer('torso', 'an-skin', torsoItems),
      layer('near-leg', 'an-skin', leg('L', L, true)),
      layer('near-arm', 'an-skin', arm('L', L, true)),
      layer('near-arm-over', '', outlines),
      before,
    ];
  }
  return [
    behind,
    layer('body-rim', '', [...legRims('R', R), ...legRims('L', L), ...torsoRims]),
    layer('legs', 'an-skin', [...leg('R', R, false), ...leg('L', L, false)]),
    layer('torso', 'an-skin', torsoItems),
    layer('arm-rim', '', [...armRims('R', R), ...armRims('L', L)]),
    layer('arms', 'an-skin', [...arm('R', R, false), ...arm('L', L, true)]),
    before,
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
  /** Ancho del trazo del borde (u): 1, o más si el recuadro es grande, para que el borde visible mida ≥ 1 px en el póster de 164 px (CAV-06). */
  rim: number;
}
/** Lado del póster más pequeño (px) en que el borde visible (la mitad del trazo) debe medir al menos 1 px. */
const POSTER_PX = 164;

/**
 * Trama del secundario (CAV-24): franja ≥ 1,6 px y hueco ≥ 2 px en el póster de 164 px, con mínimos en unidades del escenario.
 * Redondeada hacia arriba a centésimas (como se escribe en el SVG).
 */
export function hatchOf(camera: Pick<Camera, 'size'>): { period: number; stripe: number } {
  const k = camera.size / POSTER_PX;
  const up = (n: number) => Math.ceil(n * 100 - 1e-9) / 100;
  const stripe = Math.max(0.6, up(1.6 * k));
  return { period: Math.max(1.4, up(stripe + 2 * k)), stripe };
}

/** Caja en pantalla: las piezas por sus esquinas (más el borde), el resto por su geometría. Los hijos no cuentan. */
function growLayers(box: Box, layers: readonly Layer[], rimMargin: number): void {
  for (const l of layers) {
    for (const { tag, attrs, extent } of l.items) {
      if (extent) {
        for (const pt of extent()) grow(box, pt.x, pt.y, rimMargin);
        continue;
      }
      const n = (k: string) => Number(attrs[k] ?? 0);
      if (tag === 'line') {
        const m = n('stroke-width') / 2;
        grow(box, n('x1'), n('y1'), m);
        grow(box, n('x2'), n('y2'), m);
      } else if (tag === 'circle') grow(box, n('cx'), n('cy'), n('r') + 0.25);
      else if (tag === 'ellipse') {
        grow(box, n('cx') - n('rx'), n('cy') - n('ry'), 0.25);
        grow(box, n('cx') + n('rx'), n('cy') + n('ry'), 0.25);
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

/** Muestrear todas las poses es caro y póster y reproductor piden la misma cámara: se calcula una vez por animación. */
const CAMERAS = new WeakMap<ResolvedAnimation, Camera>();

/** Cámara de la animación: la caja de todas las poses, el equipo y el suelo, en un recuadro cuadrado que se llena al 92 %. */
export function cameraFor(anim: ResolvedAnimation): Camera {
  const cached = CAMERAS.get(anim);
  if (cached) return cached;
  const box: Box = { ...EMPTY };
  for (const t of sampleTimes(anim)) growLayers(box, buildLayers(anim, drawFrameAt(anim, t)), RIM);
  const floorY = STAGE.floorY + 0.2;
  grow(box, (box.minX + box.maxX) / 2, floorY, 0.5);
  const width = box.maxX - box.minX;
  const height = box.maxY - box.minY;
  const size = Math.max(width, height) / (1 - 2 * CAMERA_PAD);
  const x = (box.minX + box.maxX) / 2 - size / 2;
  const y = box.maxY + CAMERA_PAD * size - size;
  const rim = Math.max(1, Math.ceil(((2 * size) / POSTER_PX) * 100) / 100);
  const camera: Camera = { x, y, size, viewBox: `${f(x)} ${f(y)} ${f(size)} ${f(size)}`, fillWidth: width / size, fillHeight: height / size, floorY, rim };
  CAMERAS.set(anim, camera);
  return camera;
}

/** Recuadro de lo dibujado en un cuadro (pruebas de encuadre). `rimMargin` = 0 da la caja de las siluetas sin borde. */
export function boundsOf(layers: readonly Layer[], rimMargin = RIM): Box {
  const box: Box = { ...EMPTY };
  growLayers(box, layers, rimMargin);
  return box;
}

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { ANIMATION_RIG, type FigureFrame, REST_POSE, type ResolvedAnimation, STAGE, animationPatternSchema, exerciseMap, frameAt, indexAnimations } from '@app/shared';
import { describe, expect, it } from 'vitest';
import {
  type ElementSpec,
  type Layer,
  SHAPES,
  boundsOf,
  buildLayers,
  cameraFor,
  drawFrameAt,
  figureMuscles,
  flatItems,
  hatchOf,
  insideShape,
  shapeBox,
} from './figure.ts';
import { seed, squatMuscles } from './test-fixtures.ts';

const squat = seed('Barbell back squat');
const curl = seed('Dumbbell curl');

const patternsDir = path.join(process.cwd(), 'src/assets/exercise-animation/patterns');
const library = readdirSync(patternsDir)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => animationPatternSchema.parse(JSON.parse(readFileSync(path.join(patternsDir, f), 'utf8'))));
/** Primer ejercicio de cada patrón (como las hojas de contacto y los goldens). */
const firsts = new Map<string, ResolvedAnimation>(library.map((p) => [p.id, [...indexAnimations([p], { includeDraft: true }).values()][0]!]));
const pattern = (id: string): ResolvedAnimation => firsts.get(id)!;

/** De pie, sin equipo: todos los canales en 0 (la pose de reposo del rig). */
const standing = (view: 'side' | 'front'): ResolvedAnimation => ({
  ...squat,
  view,
  anchor: 'root',
  props: [],
  contacts: [],
  keyframes: squat.keyframes.map((k) => ({ ...k, pose: { ...REST_POSE } })),
});

const layersAt = (anim: ResolvedAnimation, t: number, muscles = squatMuscles) => buildLayers(anim, drawFrameAt(anim, t), muscles);
const keysOf = (layers: readonly Layer[]) => flatItems(layers).map((i) => i.key);
const item = (layers: readonly Layer[], key: string): ElementSpec => {
  const found = flatItems(layers).find((i) => i.key === key);
  if (!found) throw new Error(`falta ${key}`);
  return found;
};
const bodyLayers = (layers: readonly Layer[]) => layers.filter((l) => !l.id.startsWith('props'));
/** Caja en pantalla de una pieza (sus esquinas locales transformadas). */
const boxOf = (layers: readonly Layer[], key: string) => boundsOf([{ id: 'x', className: '', items: [item(layers, key)] }], 0);
/** Instantes del ciclo (40 muestras). */
const instants = (anim: ResolvedAnimation) => Array.from({ length: 40 }, (_, i) => (anim.cycleMs * i) / 40);
/** Instante (inicio de la pausa) del fotograma clave con el mayor valor de un canal. */
const peak = (anim: ResolvedAnimation, channel: keyof typeof REST_POSE, sign = 1): number => {
  let acc = 0;
  let best = { t: 0, v: -Infinity };
  for (const k of anim.keyframes) {
    if (sign * k.pose[channel] > best.v) best = { t: acc, v: sign * k.pose[channel] };
    acc += k.holdMs + k.toNextMs;
  }
  return best.t;
};
const width = (spec: ElementSpec) => Number(spec.attrs['stroke-width']);

/** CAV-04: margen bajo el suelo que admite la especificación. */
const FLOOR_SLACK = 0.1;
/**
 * Incumplimientos conocidos de CAV-04 (ejercicios en `draft`): nombre → cuánto baja hoy bajo `STAGE.floorY`, redondeado
 * hacia arriba. Vacía desde la Ola B; solo se añade uno con causa declarada, y el test obliga a quitarlo cuando ya cumple.
 */
const CAV04_KNOWN_EXCEPTIONS: Record<string, number> = {};
/** Cuánto baja el cuerpo (sin equipo) bajo el suelo en el peor instante: 40 muestras más el inicio de cada tramo. */
function belowFloor(anim: ResolvedAnimation): { depth: number; part: string } {
  const times = instants(anim);
  let acc = 0;
  for (const k of anim.keyframes) {
    times.push(acc, acc + k.holdMs);
    acc += k.holdMs + k.toNextMs;
  }
  let worst = { depth: -Infinity, part: '' };
  for (const t of times) {
    for (const spec of flatItems(bodyLayers(layersAt(anim, t, [])))) {
      if (!spec.extent) continue;
      const depth = boundsOf([{ id: 'x', className: '', items: [spec] }], 0).maxY - STAGE.floorY;
      if (depth > worst.depth) worst = { depth, part: spec.key };
    }
  }
  return worst;
}

describe('buildLayers: estructura (figura-v2 §9)', () => {
  it('lateral: suelo, equipo de atrás, miembros lejanos, borde del grupo, tronco, pierna y brazo cercanos, contorno del principal y equipo de delante', () => {
    // `near-arm-over` (anexo v2.2, CAV-21): contorno del músculo principal encima del brazo cercano.
    expect(layersAt(squat, 0).map((l) => l.id)).toEqual(['props-behind', 'far-arm', 'far-leg', 'body-rim', 'torso', 'near-leg', 'near-arm', 'near-arm-over', 'props-front']);
  });

  it('frontal: borde de todo, piernas, tronco, borde de brazos y brazos', () => {
    expect(layersAt(pattern('frontal-shoulder'), 0, []).map((l) => l.id)).toEqual(['props-behind', 'body-rim', 'legs', 'torso', 'arm-rim', 'arms', 'props-front']);
  });

  it('CAV-03: ninguna articulación es un círculo ni hay contornos negros (sin an-ol, an-jt ni circle en el cuerpo)', () => {
    for (const anim of [squat, curl, pattern('frontal-shoulder')]) {
      const body = flatItems(bodyLayers(layersAt(anim, 0)));
      expect(body.filter((i) => i.tag === 'circle')).toEqual([]);
      expect(body.filter((i) => /\ban-(ol|oc|cf|cc|jt|ey)\b/u.test(i.className))).toEqual([]);
    }
  });

  it('CAV-14: en 40 instantes la estructura no cambia y solo cambian transform, stroke-width, visibility y fill-opacity', () => {
    for (const anim of [squat, curl, pattern('overhead-press'), pattern('frontal-shoulder')]) {
      const base = layersAt(anim, 0);
      const baseItems = flatItems(bodyLayers(base));
      for (const t of instants(anim)) {
        const now = layersAt(anim, t);
        expect(keysOf(now)).toEqual(keysOf(base));
        flatItems(bodyLayers(now)).forEach((spec, i) => {
          const before = baseItems[i]!;
          const changed = Object.keys(spec.attrs).filter((k) => spec.attrs[k] !== before.attrs[k]);
          expect(changed.filter((k) => !['transform', 'stroke-width', 'visibility', 'fill-opacity'].includes(k)), spec.key).toEqual([]);
        });
      }
      expect(new Set(keysOf(base)).size).toBe(keysOf(base).length);
    }
  });

  it('el tronco se mueve entre cuadros (cambia su matriz)', () => {
    expect(item(layersAt(squat, 1700), 'T:ch').attrs.transform).not.toBe(item(layersAt(squat, 0), 'T:ch').attrs.transform);
  });

  it('no usa fill, stroke ni style en atributos (la CSP y el tema salen de las clases)', () => {
    const attrs = flatItems(layersAt(curl, 500, [])).flatMap((i) => Object.keys(i.attrs));
    expect(attrs.filter((a) => ['fill', 'stroke', 'style'].includes(a))).toEqual([]);
  });

  it('cada pieza usa una silueta conocida y su sombra va recortada por la silueta (CAV-13)', () => {
    for (const spec of flatItems(layersAt(squat, 0))) {
      if (spec.ref) expect(SHAPES, spec.ref).toHaveProperty(spec.ref);
      if (spec.className === 'an-shade') expect(spec.ref).toMatch(/-s$/u);
    }
    const thigh = item(layersAt(squat, 0), 'L:th');
    const clip = thigh.children!.find((c) => c.clip);
    expect(clip?.clip).toBe('s-th');
    expect(clip?.children?.[0]).toMatchObject({ className: 'an-shade', ref: 's-th-s' });
  });
});

describe('proporciones y apoyo (CAV-01, CAV-02, CAV-04)', () => {
  it('CAV-01: de pie mide 74,7 ± 0,5 u de coronilla a planta y la cabeza 9 ± 0,3 u', () => {
    const layers = layersAt(standing('side'), 0, []);
    const head = boxOf(layers, 'T:hd');
    const foot = boxOf(layers, 'L:ft');
    expect(foot.maxY - head.minY).toBeCloseTo(74.7, 0);
    expect(Math.abs(foot.maxY - head.minY - 74.7)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(head.maxY - head.minY - 9)).toBeLessThanOrEqual(0.3);
  });

  it('CAV-02: de frente, ancho de hombros / ancho de caderas entre 1,3 y 1,5', () => {
    const layers = layersAt(standing('front'), 0, []);
    const shoulders = boundsOf([{ id: 'x', className: '', items: [item(layers, 'L:ua'), item(layers, 'R:ua')] }], 0);
    const hips = boundsOf([{ id: 'x', className: '', items: [item(layers, 'L:th'), item(layers, 'R:th')] }], 0);
    const ratio = (shoulders.maxX - shoulders.minX) / (hips.maxX - hips.minX);
    expect(ratio).toBeGreaterThanOrEqual(1.3);
    expect(ratio).toBeLessThanOrEqual(1.5);
  });

  it('CAV-04: de pie la planta queda en y = 94 ± 0,1', () => {
    expect(boxOf(layersAt(standing('side'), 0, []), 'L:ft').maxY).toBeCloseTo(STAGE.floorY, 1);
    expect(boxOf(layersAt(standing('front'), 0, []), 'L:ft').maxY).toBeCloseTo(STAGE.floorY, 1);
  });

  it('CAV-04: en ningún cuadro de ningún ejercicio de la biblioteca el cuerpo baja de 94,1 (salvo excepciones conocidas)', () => {
    const all = indexAnimations(library, { includeDraft: true });
    const expected = library.flatMap((p) => p.exercises).filter((e) => e.status !== 'retired');
    expect(all.size).toBe(expected.length);
    expect(all.size).toBeGreaterThanOrEqual(231); // 232 menos Muscle-up, retirado (excluido en plantillas.md)

    const regressions: string[] = [];
    const obsolete: string[] = [];
    for (const [name, anim] of all) {
      const { depth, part } = belowFloor(anim);
      const known = CAV04_KNOWN_EXCEPTIONS[name];
      if (depth > (known ?? FLOOR_SLACK)) regressions.push(`${name}: ${part} baja ${depth.toFixed(3)} u (admite ${known ?? FLOOR_SLACK})`);
      if (known !== undefined && depth <= FLOOR_SLACK) obsolete.push(`${name}: ya cumple, quitar de CAV04_KNOWN_EXCEPTIONS`);
    }
    obsolete.push(...Object.keys(CAV04_KNOWN_EXCEPTIONS).filter((name) => !all.has(name)).map((name) => `${name}: no está en la biblioteca`));
    expect(regressions).toEqual([]);
    expect(obsolete).toEqual([]);
  });
});

describe('pliegues, manos y lado lejano', () => {
  it('CAV-07: sentadilla abajo con pliegues de cadera y rodilla a ancho 1 y la cabeza separada del muslo', () => {
    const anim = pattern('squat');
    const layers = layersAt(anim, peak(anim, 'kneeL'), []);
    expect(width(item(layers, 'L:hip:k'))).toBe(1);
    expect(width(item(layers, 'L:knee:k'))).toBe(1);
    const head = boxOf(layers, 'T:hd');
    const thigh = boxOf(layers, 'L:th');
    expect(thigh.minY - head.maxY).toBeGreaterThanOrEqual(1);
  });

  it('de pie los pliegues de cadera, rodilla y codo no se ven (ancho 0); el del hombro siempre es 1', () => {
    const layers = layersAt(standing('side'), 0, []);
    expect(width(item(layers, 'L:hip:k'))).toBe(0);
    expect(width(item(layers, 'L:knee:k'))).toBe(0);
    expect(width(item(layers, 'L:elbow:k'))).toBe(0);
    expect(width(item(layers, 'L:shoulder:k'))).toBe(1);
  });

  it('CAV-08: peso muerto abajo con mano de agarre sobre la barra y el disco cercano sin tapar la cabeza', () => {
    const anim = pattern('deadlift');
    const layers = layersAt(anim, peak(anim, 'hipL'), []);
    expect(item(layers, 'L:hn:f').ref).toBe('s-hg');
    const disc = boxOf(layers, 'p0:n:d');
    const head = boxOf(layers, 'T:hd');
    const apart = disc.maxX < head.minX || disc.minX > head.maxX || disc.maxY < head.minY || disc.minY > head.maxY;
    expect(apart).toBe(true);
    // La barra (tubo) va detrás del cuerpo y el disco cercano delante.
    expect(layers[0]!.items.some((i) => i.key === 'p0:t')).toBe(true);
    expect(layers.at(-1)!.items.some((i) => i.key === 'p0:n:d')).toBe(true);
  });

  it('CAV-09: flexión de brazos abajo con pliegue del codo ≥ 0,75 y la mano abierta apoyada en el suelo', () => {
    const anim = pattern('push-up');
    const layers = layersAt(anim, peak(anim, 'elbowL'), []);
    expect(width(item(layers, 'L:elbow:k'))).toBeGreaterThanOrEqual(0.75);
    expect(item(layers, 'L:hn:f').ref).toBe('s-ho');
    expect(Math.abs(boxOf(layers, 'L:hn').maxY - STAGE.floorY)).toBeLessThanOrEqual(0.5);
  });

  it('CAV-10: press por encima de la cabeza arriba, la nariz no queda bajo el brazo cercano', () => {
    const anim = pattern('overhead-press');
    const layers = layersAt(anim, peak(anim, 'shoulderL'), []);
    const head = item(layers, 'T:hd');
    const arm = item(layers, 'L:ua');
    const nose = apply(head.attrs.transform!, { x: -0.1, y: 4.85 });
    const local = invert(arm.attrs.transform!, nose);
    const box = shapeBox('s-ua');
    const inside = local.x >= box.minX && local.x <= box.maxX && local.y >= box.minY && local.y <= box.maxY;
    expect(inside).toBe(false);
  });

  it('CAV-11: los miembros lejanos van detrás del tronco y en su propio tono', () => {
    const ids = layersAt(curl, 0).map((l) => l.id);
    expect(ids.indexOf('far-arm')).toBeLessThan(ids.indexOf('torso'));
    expect(ids.indexOf('far-leg')).toBeLessThan(ids.indexOf('torso'));
    const tone = (id: string) => layersAt(curl, 0).find((l) => l.id === id)!.className;
    expect(tone('far-arm')).toBe('an-far');
    expect(tone('torso')).toBe('an-skin');
    expect(tone('near-arm')).toBe('an-skin');
  });

  it('la mano lleva agarre solo si sujeta equipo (curl: las dos; de pie sin equipo: abierta)', () => {
    expect(item(layersAt(curl, 0), 'L:hn:f').ref).toBe('s-hg');
    expect(item(layersAt(curl, 0), 'R:hn:f').ref).toBe('s-hg');
    expect(item(layersAt(standing('side'), 0, []), 'L:hn:f').ref).toBe('s-ho');
  });
});

describe('músculos en la figura (figura-v2 §7, CAV-12)', () => {
  const regionsOf = (layers: readonly Layer[]) => flatItems(layers).filter((i) => i.attrs['data-region']);

  it('cada músculo es una elipse recortada por su pieza, con halo y la región del mapa', () => {
    const layers = layersAt(squat, 0);
    const muscles = regionsOf(layers);
    expect(muscles.map((m) => m.attrs['data-region']).sort()).toEqual(['glute-medius', 'glutes', 'lower-back', 'quadriceps']);
    expect(muscles.find((m) => m.attrs['data-region'] === 'quadriceps')!.className).toBe('an-m1');
    const glutes = muscles.find((m) => m.attrs['data-region'] === 'glutes')!;
    expect(glutes.className).toBe('an-m2');
    expect(glutes.hatch).toBe(true);
    const clip = item(layers, 'L:th').children!.find((c) => c.clip)!;
    const tags = clip.children!.map((c) => c.className);
    expect(tags).toEqual(['an-shade', 'an-mh', 'an-m1']);
    expect(clip.children!.every((c) => c.tag === 'use' || c.tag === 'ellipse')).toBe(true);
  });

  it('en frontal pinta los músculos de los dos lados', () => {
    const anim = pattern('frontal-shoulder');
    const muscles = regionsOf(layersAt(anim, 0, figureMuscles(exerciseMap('deltoids', []))));
    const sides = muscles.filter((m) => m.attrs['data-region'] === 'deltoid-side').map((m) => m.key);
    expect(sides).toHaveLength(2);
  });

  it('con el hombro por encima de 135° (lateral) oculta bíceps y tríceps', () => {
    const anim = pattern('overhead-press');
    const arms = figureMuscles(exerciseMap('triceps', ['biceps']));
    const visibility = (t: number) => regionsOf(layersAt(anim, t, arms)).map((m) => m.attrs.visibility);
    expect(visibility(peak(anim, 'shoulderL'))).toEqual(['hidden', 'hidden']);
    expect(visibility(peak(anim, 'shoulderL', -1))).toEqual(['visible', 'visible']);
  });
});

describe('figureMuscles', () => {
  it('la principal gana sobre la secundaria y las regiones sin dibujo no se resaltan', () => {
    const muscles = figureMuscles(exerciseMap('biceps', ['forearms', 'brachioradialis']));
    expect(muscles).toContainEqual({ region: 'biceps', level: 'primary' });
    expect(muscles).toContainEqual({ region: 'brachioradialis', level: 'secondary' });
    expect(muscles.some((m) => m.region === 'adductors')).toBe(false);
  });

  it('un principal no dibujable no resalta nada', () => {
    expect(figureMuscles(exerciseMap('cardiovascular', ['quadriceps']))).toEqual([]);
  });
});

describe('equipo', () => {
  it('la mancuerna del lado lejano va detrás y la cercana al frente', () => {
    const layers = layersAt(curl, 0, []);
    const front = layers.find((l) => l.id === 'props-front')!.items.map((i) => i.key);
    const behind = layers.find((l) => l.id === 'props-behind')!.items.map((i) => i.key);
    expect(front.some((k) => k.startsWith('p0:'))).toBe(true);
    expect(front.some((k) => k.startsWith('p1:'))).toBe(false);
    expect(behind.some((k) => k.startsWith('p1:'))).toBe(true);
  });

});

describe('cameraFor', () => {
  it.each([squat, curl])('encuadre cuadrado que llena ≥ 75 % del recuadro (%#)', (anim) => {
    const camera = cameraFor(anim);
    expect(Math.max(camera.fillWidth, camera.fillHeight)).toBeGreaterThanOrEqual(0.75);
    expect(camera.viewBox.split(' ')).toHaveLength(4);
  });

  it.each([...firsts.keys()])('todas las poses, el equipo y el suelo caben dentro del recuadro (%s)', (id) => {
    const anim = pattern(id);
    const camera = cameraFor(anim);
    for (let t = 0; t < anim.cycleMs; t += 100) {
      const box = boundsOf(buildLayers(anim, drawFrameAt(anim, t)));
      expect(box.minX).toBeGreaterThanOrEqual(camera.x - 1e-6);
      expect(box.maxX).toBeLessThanOrEqual(camera.x + camera.size + 1e-6);
      expect(box.minY).toBeGreaterThanOrEqual(camera.y - 1e-6);
      expect(box.maxY).toBeLessThanOrEqual(camera.y + camera.size + 1e-6);
    }
    expect(camera.floorY).toBeLessThanOrEqual(camera.y + camera.size);
    expect(camera.floorY).toBeGreaterThanOrEqual(STAGE.floorY);
  });

  it.each([...firsts.keys()])('CAV-06: el borde visible (mitad del trazo, ≥ 0,5 u) mide ≥ 1 px en el póster de 164 px (%s)', (id) => {
    const camera = cameraFor(pattern(id));
    expect(camera.rim).toBeGreaterThanOrEqual(1);
    expect(((camera.rim / 2) * 164) / camera.size).toBeGreaterThanOrEqual(1);
    const layers = buildLayers(pattern(id), drawFrameAt(pattern(id), 0), [], camera.rim);
    expect(width(item(layers, 'T:hd:r'))).toBe(camera.rim);
    expect(width(item(layers, 'L:shoulder:k'))).toBe(camera.rim);
  });

  it('el brazo cercano mide al menos 14 px de grosor en un escenario de 320 px', () => {
    const box = shapeBox('s-ua');
    for (const anim of [squat, curl]) expect(((box.maxY - box.minY) * 320) / cameraFor(anim).size).toBeGreaterThanOrEqual(14);
  });
});

// ------------------------------------------------------------------ utilidades de matriz para CAV-10
function parse(m: string): number[] {
  return m.replace(/^matrix\(|\)$/gu, '').split(' ').map(Number);
}
function apply(m: string, p: { x: number; y: number }) {
  const [a, b, c, d, e, f] = parse(m) as [number, number, number, number, number, number];
  return { x: a * p.x + c * p.y + e, y: b * p.x + d * p.y + f };
}
function invert(m: string, p: { x: number; y: number }) {
  const [a, b, c, d, e, f] = parse(m) as [number, number, number, number, number, number];
  const det = a * d - b * c;
  const x = p.x - e;
  const y = p.y - f;
  return { x: (d * x - c * y) / det, y: (-b * x + a * y) / det };
}

// ------------------------------------------------------------------ Ola A (figura-v2, anexo v2.2)

/** Todos los ejercicios de la biblioteca (borradores incluidos). */
const everyAnimation = () => indexAnimations(library, { includeDraft: true });
/** Instantes del muestreo de la cámara: 40 muestras y el inicio y fin de la pausa de cada fotograma. */
function sampled(anim: ResolvedAnimation): number[] {
  const times = new Set(instants(anim));
  let acc = 0;
  for (const k of anim.keyframes) {
    times.add(acc);
    times.add(acc + k.holdMs);
    acc += k.holdMs + k.toNextMs;
  }
  return [...times].filter((t) => t < anim.cycleMs);
}
/** Puntos de una rejilla de paso `step` dentro de una silueta, en su marco local. */
function gridIn(shape: keyof typeof SHAPES, step = 0.25) {
  const box = shapeBox(shape);
  const pts: { x: number; y: number }[] = [];
  for (let x = box.minX; x <= box.maxX; x += step) for (let y = box.minY; y <= box.maxY; y += step) if (insideShape(shape, { x, y })) pts.push({ x, y });
  return pts;
}
/** Elemento con la marca translúcida (CAV-27). */
const isGhost = (spec: ElementSpec) => spec.className.split(' ').includes('an-ghost');
const grids = new Map<string, { x: number; y: number }[]>();
const headGridOf = (shape: 's-hd' | 'f-hd') => grids.get(shape) ?? (grids.set(shape, gridIn(shape, 0.3)), grids.get(shape)!);
const pectoral = figureMuscles(exerciseMap('pectorals', ['triceps', 'deltoids']));

describe('CAV-25: piezas rellenas y brazo cercano con volumen', () => {
  it('toda pieza cercana (muslo, pierna, pie, brazo, antebrazo, mano y tronco) tiene un use relleno con el tono de piel', () => {
    for (const anim of [pattern('hip-thrust'), squat, pattern('frontal-shoulder')]) {
      const layers = layersAt(anim, 0, []);
      const near = anim.view === 'side' ? ['near-leg', 'near-arm', 'torso'] : ['legs', 'arms', 'torso'];
      for (const id of near) expect(layers.find((l) => l.id === id)!.className, id).toBe('an-skin');
      const keys = ['L:th:f', 'L:sh:f', 'L:ft:f', 'L:ua:f', 'L:fa:f', 'L:hn:f', 'T:pv:f', 'T:ab:f', 'T:ch:f', 'T:hd:f'];
      for (const key of keys) {
        const fill = item(layers, key);
        expect(fill.tag, key).toBe('use');
        expect(fill.className, key).toBe('');
        expect(fill.attrs.fill, key).toBeUndefined();
      }
    }
  });

  it.each(['s-ua', 's-fa'] as const)('en lateral la sombra de %s cubre cerca del 45 % de la pieza (se lee como volumen sobre el tronco)', (shape) => {
    const pts = gridIn(shape, 0.1);
    const shaded = pts.filter((pt) => insideShape(`${shape}-s`, pt)).length / pts.length;
    expect(shaded).toBeGreaterThanOrEqual(0.4);
    expect(shaded).toBeLessThanOrEqual(0.5);
  });
});

describe('CAV-21: contorno del principal sobre el brazo cercano', () => {
  // El orden de capas con `near-arm-over` lo comprueba «buildLayers: estructura».
  it('en frontal no cambian las capas', () => {
    expect(layersAt(pattern('frontal-shoulder'), 0, pectoral).map((l) => l.id)).not.toContain('near-arm-over');
  });

  it('un solo contorno (halo y línea) por pieza, recortado por ella y con su matriz, aunque el principal tenga dos regiones; el secundario no', () => {
    const anim = pattern('push-up');
    const layers = layersAt(anim, peak(anim, 'elbowL'), pectoral);
    const over = layers.find((l) => l.id === 'near-arm-over')!;
    expect(over.items).toHaveLength(1);
    const chest = over.items[0]!;
    expect(chest.attrs.transform).toBe(item(layers, 'T:ch').attrs.transform);
    const clip = chest.children!.find((c) => c.clip)!;
    expect(clip.clip).toBe('s-ch');
    expect(clip.children!.map((c) => c.className)).toEqual(['an-mo-h', 'an-mo']);
    expect(clip.children![1]!.attrs['data-outline']).toBe('pectoral-lower pectoral-upper');
    // Secundario (tríceps en ua) y piezas que no son de tronco o muslo: sin contorno.
    expect(regionsOfOver(layersAt(squat, 0, squatMuscles))).toEqual(['quadriceps']);
  });

  it('con una región, el contorno coincide con su elipse', () => {
    const layers = layersAt(squat, 0, squatMuscles);
    const outline = flatItems(layers).find((i) => i.className === 'an-mo')!;
    const muscle = flatItems(layers).find((i) => i.attrs['data-region'] === 'quadriceps')!;
    for (const k of ['cx', 'cy', 'rx', 'ry']) expect(outline.attrs[k], k).toBe(muscle.attrs[k]);
  });

  it.each([
    ['pectorals', 'pectoral-lower pectoral-upper', { cx: 9.3, cy: 3.9, rx: 4.1, ry: 1.6 }],
    ['glutes', 'glute-medius glutes', { cx: 0, cy: -3.8, rx: 4.6, ry: 2.6 }],
  ] as const)('con dos regiones (%s), el contorno es la elipse que envuelve la caja de ambas', (muscle, regions, geo) => {
    const layers = layersAt(squat, 0, figureMuscles(exerciseMap(muscle, [])));
    const outline = flatItems(layers).find((i) => i.className === 'an-mo')!;
    expect(outline.attrs['data-outline']).toBe(regions);
    for (const [k, v] of Object.entries(geo)) expect(Number(outline.attrs[k]), k).toBeCloseTo(v, 2);
  });

  it('está siempre presente: la estructura no cambia entre cuadros (CAV-14)', () => {
    const anim = pattern('push-up');
    const base = keysOf(layersAt(anim, 0, pectoral));
    for (const t of instants(anim)) expect(keysOf(layersAt(anim, t, pectoral))).toEqual(base);
  });
});
function regionsOfOver(layers: readonly Layer[]): string[] {
  const over = layers.find((l) => l.id === 'near-arm-over');
  return over ? flatItems([over]).flatMap((c) => c.attrs['data-outline']?.split(' ') ?? []).sort() : [];
}

describe('músculos de una pieza: todos los halos antes que los rellenos', () => {
  it.each([
    ['pectoral', pectoral],
    ['glúteo', figureMuscles(exerciseMap('glutes', ['hamstrings', 'spinal_erectors']))],
  ] as const)('ningún halo .an-mh tapa el relleno de otra región de la misma pieza (%s)', (_name, muscles) => {
    // El glúteo no se ve de frente: basta con que haya piezas con músculos en el conjunto.
    let checked = 0;
    for (const anim of [squat, pattern('push-up'), pattern('frontal-shoulder')]) {
      const pieces = flatItems(layersAt(anim, 0, muscles)).filter((i) => i.children?.some((c) => c.className === 'an-mh'));
      checked += pieces.length;
      for (const piece of pieces) {
        const classes = piece.children!.map((c) => c.className).filter((c) => c.startsWith('an-m'));
        const lastHalo = classes.lastIndexOf('an-mh');
        const firstFill = classes.findIndex((c) => c !== 'an-mh');
        expect(lastHalo, `${anim.nameEn} ${piece.key}: ${classes.join(',')}`).toBeLessThan(firstFill);
      }
    }
    expect(checked).toBeGreaterThan(1);
  });
});

describe('CAV-24: trama del secundario', () => {
  const many = figureMuscles(exerciseMap('quadriceps', ['glutes', 'hamstrings', 'calves', 'spinal_erectors', 'adductors', 'rectus_abdominis']));
  const secondaries = (layers: readonly Layer[]) => new Set(flatItems(layers).filter((i) => i.className === 'an-m2').map((i) => i.attrs['data-region']));

  it('como máximo 3 regiones secundarias dibujadas, las de mayor área (empate por id)', () => {
    expect(many.filter((m) => m.level === 'secondary').length).toBeGreaterThan(3);
    const side = secondaries(layersAt(squat, 0, many));
    expect(side.size).toBe(3);
    // Áreas laterales (rx × ry): hamstrings 22,56, calves 10,64, glutes 6,4, lower-back 5,28, abs-lower 4,8, abs-upper 3,2.
    expect([...side].sort()).toEqual(['calves', 'glutes', 'hamstrings']);
    const front = secondaries(layersAt(pattern('frontal-shoulder'), 0, many));
    expect(front.size).toBeLessThanOrEqual(3);
  });

  it('en el primer ejercicio de cada patrón, con 6 secundarios de muestra, nunca hay más de 3 regiones .an-m2', () => {
    for (const anim of [...firsts.values()]) expect(secondaries(layersAt(anim, 0, many)).size, anim.nameEn).toBeLessThanOrEqual(3);
  });

  it.each([...firsts.keys()])('franja ≥ 1,6 px y hueco ≥ 2 px en el póster de 164 px (%s)', (id) => {
    const camera = cameraFor(pattern(id));
    const { period, stripe } = hatchOf(camera);
    const px = 164 / camera.size;
    expect(stripe * px).toBeGreaterThanOrEqual(1.6 - 1e-9);
    expect((period - stripe) * px).toBeGreaterThanOrEqual(2 - 1e-9);
  });

  it('con una cámara pequeña conserva los mínimos en unidades (periodo 1,4 y franja 0,6)', () => {
    expect(hatchOf({ ...cameraFor(squat), size: 20 })).toEqual({ period: 1.4, stripe: 0.6 });
  });
});

describe('CAV-23: cabeza frontal con rasgos mínimos', () => {
  it('f-hd tiene dos salientes (orejas) a |y| ≥ 4,5 u', () => {
    const box = shapeBox('f-hd');
    expect(box.maxY).toBeGreaterThanOrEqual(4.5);
    expect(box.minY).toBeLessThanOrEqual(-4.5);
  });

  it('f-hd-s incluye la nariz (cuña bajo el centro) y no hay ojos ni boca', () => {
    expect(insideShape('f-hd-s', { x: -0.9, y: 0 })).toBe(true);
    expect(insideShape('f-hd-s', { x: 1.5, y: 1.5 })).toBe(false);
    expect(SHAPES['f-hd-s'].match(/M/gu)).toHaveLength(2);
    expect(Object.keys(SHAPES).filter((k) => /eye|ojo|mouth|boca|brow/u.test(k))).toEqual([]);
  });

  it('el perfil lateral no cambia (nariz que sobresale ≥ 0,5 u)', () => {
    expect(shapeBox('s-hd').maxY - 4.3).toBeGreaterThanOrEqual(0.5);
  });
});

/**
 * CAV-26: ejercicios de la biblioteca (borradores incluidos) que no cumplen «figura ≥ 75 % del recuadro y lado ≤ 120 u» con la
 * cámara actual. Nombre → [relleno, lado]. Vacía desde la Ola B: un ejercicio nuevo que no cumpla debe corregir sus datos; solo se
 * añade aquí con una causa declarada, y el test obliga a quitarlo cuando ya cumple.
 */
const CAV26_KNOWN_EXCEPTIONS: Record<string, readonly [fill: number, size: number]> = {};

describe('CAV-26: tamaño de la figura en su recuadro', () => {
  it('el mástil de la polea nace 8 u sobre la polea (no en y = 0)', () => {
    const anim = everyAnimation().get('Cable fly')!;
    const layers = layersAt(anim, 0, []);
    const pulley = anim.props.find((p) => p.kind === 'pulley');
    if (!pulley || pulley.kind !== 'pulley') throw new Error('Cable fly sin polea');
    const mast = item(layers, 'p0:m');
    expect(Number(mast.attrs.y1)).toBeCloseTo(Math.max(0, pulley.at.y - 8), 2);
  });

  it('en toda la biblioteca la figura ocupa ≥ 75 % del recuadro y el lado es ≤ 120 u (salvo excepciones conocidas)', () => {
    const failing: string[] = [];
    const obsolete: string[] = [];
    const all = everyAnimation();
    for (const [name, anim] of all) {
      const camera = cameraFor(anim);
      const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
      for (const t of sampled(anim)) {
        const b = boundsOf(bodyLayers(layersAt(anim, t, [])));
        box.minX = Math.min(box.minX, b.minX);
        box.minY = Math.min(box.minY, b.minY);
        box.maxX = Math.max(box.maxX, b.maxX);
        box.maxY = Math.max(box.maxY, b.maxY);
      }
      const fill = Math.max(box.maxX - box.minX, box.maxY - box.minY) / camera.size;
      const ok = fill >= 0.75 && camera.size <= 120;
      const known = CAV26_KNOWN_EXCEPTIONS[name];
      if (!ok && !known) failing.push(`'${name}': [${Math.floor(fill * 1000) / 1000}, ${Math.ceil(camera.size * 10) / 10}],`);
      if (!ok && known && (fill < known[0] - 1e-9 || camera.size > known[1] + 1e-9)) failing.push(`${name}: empeora (${fill.toFixed(3)}, ${camera.size.toFixed(1)})`);
      if (ok && known) obsolete.push(`${name}: ya cumple, quitar de CAV26_KNOWN_EXCEPTIONS`);
    }
    obsolete.push(...Object.keys(CAV26_KNOWN_EXCEPTIONS).filter((name) => !all.has(name)).map((name) => `${name}: no está en la biblioteca`));
    expect(failing).toEqual([]);
    expect(obsolete).toEqual([]);
  }, 120_000);
});

describe('CAV-27: el disco cercano no tapa la cara', () => {
  /** Parte de la cabeza (rejilla dentro de su silueta) que tapan las elipses y círculos opacos de props-front. */
  function covered(layers: readonly Layer[], anim: ResolvedAnimation): number {
    const head = item(layers, 'T:hd');
    const pts = headGridOf(anim.view === 'side' ? 's-hd' : 'f-hd').map((pt) => apply(head.attrs.transform!, pt));
    const front = layers.find((l) => l.id === 'props-front')!;
    const blockers: ((p: { x: number; y: number }) => boolean)[] = [];
    const walk = (spec: ElementSpec, dx: number, dy: number) => {
      if (isGhost(spec) || spec.className === 'an-ghost-r') return;
      const n = (k: string) => Number(spec.attrs[k] ?? 0);
      if (spec.tag === 'ellipse') blockers.push((p) => ((p.x - n('cx') - dx) / n('rx')) ** 2 + ((p.y - n('cy') - dy) / n('ry')) ** 2 <= 1);
      if (spec.tag === 'circle') blockers.push((p) => Math.hypot(p.x - n('cx') - dx, p.y - n('cy') - dy) <= n('r'));
      const move = /translate\((\S+) (\S+)\)/u.exec(spec.attrs.transform ?? '');
      spec.children?.forEach((c) => walk(c, dx + (move ? Number(move[1]) : 0), dy + (move ? Number(move[2]) : 0)));
    };
    front.items.forEach((s) => walk(s, 0, 0));
    return pts.filter((p) => blockers.some((hit) => hit(p))).length / pts.length;
  }

  it('si en algún cuadro el disco tapa > 15 % de la cabeza (Skull crusher), va translúcido en toda la animación (cara y canto con borde; buje opaco)', () => {
    const anim = everyAnimation().get('Skull crusher')!;
    for (const t of [0, anim.cycleMs / 2]) {
      const layers = layersAt(anim, t, []);
      const ghost = flatItems(layers).filter((i) => isGhost(i));
      expect(ghost.length).toBeGreaterThan(0);
      const key = ghost[0]!.key.replace(/:[de]$/u, '');
      expect(item(layers, `${key}:d`).className).toBe('an-plate an-ghost');
      expect(item(layers, `${key}:e`).className).toBe('an-edge an-ghost');
      expect(item(layers, `${key}:dr`).className).toBe('an-ghost-r');
      expect(item(layers, `${key}:h`).className).toBe('an-hub');
    }
  });

  it('los discos que tapan ≤ 15 % siguen opacos (sentadilla: 6,9 %; press de banca y peso muerto: casi nada)', () => {
    for (const anim of [squat, everyAnimation().get('Barbell bench press')!, pattern('deadlift')]) {
      const discs = flatItems(layersAt(anim, 0, [])).filter((i) => /^p\d+:n:[de]$/u.test(i.key));
      expect(discs.length, anim.nameEn).toBeGreaterThan(0);
      expect([...new Set(discs.map((i) => i.className))].sort(), anim.nameEn).toEqual(['an-edge', 'an-plate']);
      expect(flatItems(layersAt(anim, 0, [])).filter((i) => isGhost(i)), anim.nameEn).toEqual([]);
    }
  });

  it('en toda la biblioteca, en todo cuadro del muestreo queda visible ≥ 85 % de la cabeza', () => {
    const hidden: string[] = [];
    for (const [name, anim] of everyAnimation()) {
      let worst = 0;
      for (const t of sampled(anim)) worst = Math.max(worst, covered(layersAt(anim, t, []), anim));
      if (worst > 0.15) hidden.push(`${name}: tapa ${(worst * 100).toFixed(1)} %`);
    }
    expect(hidden).toEqual([]);
  }, 120_000);
});

// ------------------------------------------------------------------ Ola B (datos de los patrones, anexo v2.2 §E)

type Pt = { x: number; y: number };
const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
/** Ángulo entre dos vectores, en grados (0..180). */
const angleBetween = (a: Pt, b: Pt) => (Math.acos(Math.max(-1, Math.min(1, (a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y))))) * 180) / Math.PI;
/** ¿Se cortan los segmentos p1-p2 y q1-q2 (sin contar el roce en un extremo)? */
function segmentsCross(p1: Pt, p2: Pt, q1: Pt, q2: Pt): boolean {
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const d1 = cross(q1, q2, p1);
  const d2 = cross(q1, q2, p2);
  const d3 = cross(p1, p2, q1);
  const d4 = cross(p1, p2, q2);
  return d1 * d2 < 0 && d3 * d4 < 0;
}
const UP_VEC: Pt = { x: 0, y: -1 };

describe('CAV-28: con la pierna hacia arriba el pie va en punta relajada', () => {
  it('en lateral, con knee→ankle a menos de 45° de la vertical hacia arriba, knee→ankle y ankle→toe forman ≤ 45°', () => {
    const failing: string[] = [];
    for (const [name, anim] of everyAnimation()) {
      if (anim.view !== 'side') continue;
      let worst = 0;
      for (const t of sampled(anim)) {
        const p = frameAt(anim, t).frame.points;
        for (const s of ['L', 'R'] as const) {
          const shin = sub(p[`ankle${s}`], p[`knee${s}`]);
          if (angleBetween(shin, UP_VEC) >= 45) continue;
          worst = Math.max(worst, angleBetween(shin, sub(p[`toe${s}`], p[`ankle${s}`])));
        }
      }
      if (worst > 45 + 1e-6) failing.push(`${name}: ${worst.toFixed(1)}°`);
    }
    expect(failing).toEqual([]);
  }, 120_000);

  it('la regla detecta el pie en placa (pierna vertical con el tobillo a 0)', () => {
    const anim = standing('side');
    const raised = { ...anim, keyframes: anim.keyframes.map((k) => ({ ...k, pose: { ...k.pose, rootRot: -90, hipL: 90, hipR: 90 } })) };
    const p = frameAt(raised, 0).frame.points;
    const shin = sub(p.ankleL, p.kneeL);
    expect(angleBetween(shin, UP_VEC)).toBeLessThan(45);
    expect(angleBetween(shin, sub(p.toeL, p.ankleL))).toBeGreaterThan(45);
  });
});

describe('CAV-29: de frente, de pie o colgado, las piernas no se cruzan', () => {
  /** De pie o colgado: el tronco a menos de 45° de la vertical. */
  const upright = (p: FigureFrame['points']) => angleBetween(sub(p.chestTop, p.root), UP_VEC) < 45;
  function legsProblem(p: FigureFrame['points']): string | null {
    const hips = p.hipL.x - p.hipR.x;
    const ankles = p.ankleL.x - p.ankleR.x;
    if (Math.sign(ankles) !== Math.sign(hips)) return 'tobillos cruzados';
    if (Math.abs(ankles) < 4) return `tobillos a ${Math.abs(ankles).toFixed(1)} u`;
    if (segmentsCross(p.kneeL, p.ankleL, p.kneeR, p.ankleR)) return 'piernas en X';
    return null;
  }

  it('el tobillo L queda del lado de la cadera L, a ≥ 4 u del R, y las piernas no se cortan', () => {
    const failing: string[] = [];
    for (const [name, anim] of everyAnimation()) {
      if (anim.view !== 'front') continue;
      for (const t of sampled(anim)) {
        const p = frameAt(anim, t).frame.points;
        const problem = upright(p) ? legsProblem(p) : null;
        if (problem) {
          failing.push(`${name}: ${problem} a los ${Math.round(t)} ms`);
          break;
        }
      }
    }
    expect(failing).toEqual([]);
  }, 120_000);

  it('la regla detecta las piernas en X (rodillas a -40, como las dominadas)', () => {
    const anim = standing('front');
    const crossed = { ...anim, keyframes: anim.keyframes.map((k) => ({ ...k, pose: { ...k.pose, kneeL: -40, kneeR: -40 } })) };
    const p = frameAt(crossed, 0).frame.points;
    expect(upright(p)).toBe(true);
    expect(legsProblem(p)).not.toBeNull();
    expect(legsProblem(frameAt(anim, 0).frame.points)).toBeNull();
  });
});

describe('agarre fijo y colgados', () => {
  /** Ejercicios con las manos fijas en la barra, el asa o la anilla (ancla `hands`). */
  const gripping = () => [...everyAnimation()].filter(([, anim]) => anim.anchor === 'hands');
  /** Colgados: con las manos ancladas por encima de la cabeza en el fotograma 0. */
  const hanging = () =>
    gripping().filter(([, anim]) => {
      const p = frameAt(anim, 0).frame.points;
      return Math.max(p.handTipL.y, p.handTipR.y) < p.headCenter.y;
    });

  it('ninguna mano resbala: cada una queda a ≤ 1 u de su sitio en el fotograma 0', () => {
    const failing: string[] = [];
    for (const [name, anim] of gripping()) {
      const first = frameAt(anim, 0).frame.points;
      let worst = 0;
      for (const t of sampled(anim)) {
        const p = frameAt(anim, t).frame.points;
        for (const k of ['handTipL', 'handTipR'] as const) worst = Math.max(worst, Math.hypot(p[k].x - first[k].x, p[k].y - first[k].y));
      }
      if (worst > 1) failing.push(`${name}: ${worst.toFixed(2)} u`);
    }
    expect(failing).toEqual([]);
  }, 120_000);

  it('colgado, los pies no tocan el suelo en ningún cuadro (punta y tobillo a ≥ 2 u de y = 94)', () => {
    const failing: string[] = [];
    for (const [name, anim] of hanging()) {
      const low = Math.max(...sampled(anim).flatMap((t) => {
        const p = frameAt(anim, t).frame.points;
        return [p.toeL.y, p.toeR.y, p.ankleL.y, p.ankleR.y];
      }));
      if (low > STAGE.floorY - 2) failing.push(`${name}: ${low.toFixed(1)}`);
    }
    expect(hanging().length).toBeGreaterThanOrEqual(8);
    expect(failing).toEqual([]);
  }, 120_000);

  it('en las dominadas colgadas la barbilla pasa por encima de la barra (el agarre: mitad de la mano, entre muñeca y punta)', () => {
    const failing: string[] = [];
    for (const [name, anim] of hanging()) {
      if (anim.patternId !== 'vertical-pull') continue;
      const best = Math.min(...sampled(anim).map((t) => {
        const p = frameAt(anim, t).frame.points;
        const grip = (p.wristL.y + p.handTipL.y + p.wristR.y + p.handTipR.y) / 4;
        return p.headCenter.y + ANIMATION_RIG.headRadius - grip;
      }));
      if (best > 0) failing.push(`${name}: barbilla ${best.toFixed(1)} u bajo la barra`);
    }
    expect(failing).toEqual([]);
  }, 120_000);

  it('en los colgados de hold y leg-raise los brazos van estirados (codo ≤ 10°) en el fotograma 0', () => {
    const failing: string[] = [];
    for (const [name, anim] of hanging()) {
      if (anim.patternId !== 'hold' && anim.patternId !== 'leg-raise') continue;
      const pose = anim.keyframes[0]!.pose;
      if (pose.elbowL > 10 || pose.elbowR > 10 || pose.shoulderL < 170) failing.push(`${name}: hombro ${pose.shoulderL}, codo ${pose.elbowL}`);
    }
    expect(failing).toEqual([]);
  });
});

describe('abducción de cadera en máquina (P13e)', () => {
  it('cadera entre 5° y 40° y tibia vertical en todo el ciclo', () => {
    for (const name of ['Machine hip abduction', 'Machine hip adduction']) {
      const anim = everyAnimation().get(name)!;
      for (const t of sampled(anim)) {
        const { frame } = frameAt(anim, t);
        const hips = [anim.keyframes[0]!.pose.hipL, anim.keyframes[1]!.pose.hipL];
        expect(Math.min(...hips)).toBe(5);
        expect(Math.max(...hips)).toBe(40);
        for (const s of ['L', 'R'] as const) expect(Math.abs(frame.points[`ankle${s}`].x - frame.points[`knee${s}`].x)).toBeLessThan(0.5);
      }
    }
  });
});

describe('remo sentado: polea baja y palanca rígida', () => {
  it('en el remo en polea el cable sale de una polea a y ≈ 70 sobre una columna que llega al suelo', () => {
    for (const name of ['Seated cable row', 'Wide-grip seated cable row']) {
      const anim = everyAnimation().get(name)!;
      const pulley = anim.props.find((p) => p.kind === 'pulley');
      if (!pulley || pulley.kind !== 'pulley') throw new Error(`${name} sin polea`);
      expect(Math.abs(pulley.at.y - 70)).toBeLessThanOrEqual(4);
      const column = anim.props.find((p) => p.kind === 'box' && Math.abs(p.at.x + p.w / 2 - pulley.at.x) <= 1);
      if (!column || column.kind !== 'box') throw new Error(`${name} sin columna bajo la polea`);
      expect(column.at.y).toBeLessThanOrEqual(pulley.at.y);
      expect(column.at.y + column.h).toBeCloseTo(STAGE.floorY, 1);
    }
  });

  it('en el remo en máquina la palanca mide casi lo mismo en todo el ciclo (variación ≤ 5 %)', () => {
    for (const name of ['Machine row', 'Chest-supported machine row']) {
      const anim = everyAnimation().get(name)!;
      const lever = anim.props.find((p) => p.kind === 'lever');
      if (!lever || lever.kind !== 'lever') throw new Error(`${name} sin palanca`);
      const lengths = sampled(anim).map((t) => {
        const e = frameAt(anim, t).frame.effectors[lever.to];
        return Math.hypot(e.x - lever.pivot.x, e.y - lever.pivot.y);
      });
      expect(Math.max(...lengths) / Math.min(...lengths)).toBeLessThanOrEqual(1.05);
    }
  });
});

describe('barra en la espalda, en las manos y en la guía Smith', () => {
  /** Centro del disco cercano (el que se ve sobre el cuerpo) de la barra en el instante t. */
  function barAt(anim: ResolvedAnimation, t: number): Pt {
    const index = anim.props.findIndex((p) => p.kind === 'barbell');
    const near = item(buildLayers(anim, drawFrameAt(anim, t), []), `p${index}:n:d`).attrs;
    return { x: Number(near.cx), y: Number(near.cy) };
  }
  /** Avance de q respecto de chestTop, perpendicular al tronco y hacia donde mira la figura (+x de pie). */
  function forwardOf(p: FigureFrame['points'], q: Pt): number {
    const axis = sub(p.chestTop, p.waist);
    const len = Math.hypot(axis.x, axis.y);
    return ((q.x - p.chestTop.x) * -axis.y + (q.y - p.chestTop.y) * axis.x) / len;
  }
  const withBar = () => [...everyAnimation()].filter(([, a]) => a.view === 'side' && a.props.some((p) => p.kind === 'barbell'));

  it('con la barra en chestTop (espalda alta) su disco cercano va detrás del eje del tronco (≥ 1,5 u) y a ≤ 6 u de chestTop', () => {
    const failing: string[] = [];
    const onBack = withBar().filter(([, a]) => a.props.some((p) => p.kind === 'barbell' && p.at === 'chestTop'));
    expect(onBack.map(([n]) => n)).toContain('Barbell back squat');
    for (const [name, anim] of onBack) {
      for (const t of sampled(anim)) {
        const p = frameAt(anim, t).frame.points;
        const bar = barAt(anim, t);
        const ahead = forwardOf(p, bar);
        const reach = Math.hypot(bar.x - p.chestTop.x, bar.y - p.chestTop.y);
        if (ahead > -1.5 || reach > 6) {
          failing.push(`${name}: avance ${ahead.toFixed(1)}, distancia ${reach.toFixed(1)} a los ${Math.round(t)} ms`);
          break;
        }
      }
    }
    expect(failing).toEqual([]);
  }, 120_000);

  it('en la sentadilla frontal el disco cercano va delante del tronco (≥ 2 u) y a ≤ 9 u de chestTop', () => {
    const anim = everyAnimation().get('Front squat')!;
    for (const t of sampled(anim)) {
      const p = frameAt(anim, t).frame.points;
      const bar = barAt(anim, t);
      expect(forwardOf(p, bar)).toBeGreaterThanOrEqual(2);
      expect(Math.hypot(bar.x - p.chestTop.x, bar.y - p.chestTop.y)).toBeLessThanOrEqual(9);
    }
  });

  it('en las sentadillas con barra, la barra queda sobre el centro del pie (± 6 u) en todo el ciclo', () => {
    const failing: string[] = [];
    for (const [name, anim] of withBar()) {
      if (anim.patternId !== 'squat') continue;
      let worst = 0;
      for (const t of sampled(anim)) {
        const p = frameAt(anim, t).frame.points;
        worst = Math.max(worst, Math.abs(barAt(anim, t).x - (p.ankleL.x + p.toeL.x) / 2));
      }
      if (worst > 6) failing.push(`${name}: ${worst.toFixed(1)} u`);
    }
    expect(failing).toEqual([]);
  }, 120_000);

  it('en la máquina Smith la barra no sale de la guía (|x barra - x guía| ≤ 3 u)', () => {
    const failing: string[] = [];
    for (const [name, anim] of withBar()) {
      const rails = anim.props.find((p) => p.kind === 'rails');
      if (!rails || rails.kind !== 'rails') continue;
      const worst = Math.max(...sampled(anim).map((t) => Math.abs(barAt(anim, t).x - rails.x)));
      if (worst > 3) failing.push(`${name}: ${worst.toFixed(1)} u`);
    }
    expect(failing).toEqual([]);
  }, 120_000);
});

describe('cintas de anillas', () => {
  it('de lado, el cable a la mano cercana (handL) va delante del brazo; el de las dos manos, detrás', () => {
    const anim = everyAnimation().get('Ring push-up')!;
    const index = anim.props.findIndex((p) => p.kind === 'cable');
    const layers = layersAt(anim, 0, []);
    const front = layers.find((l) => l.id === 'props-front')!.items.map((i) => i.key);
    expect(front.some((k) => k.startsWith(`p${index}:c`))).toBe(true);
    const row = everyAnimation().get('Seated cable row')!;
    const cable = row.props.findIndex((p) => p.kind === 'cable');
    const behind = layersAt(row, 0, []).find((l) => l.id === 'props-behind')!.items.map((i) => i.key);
    expect(behind.some((k) => k.startsWith(`p${cable}:c`))).toBe(true);
  });

  it('la cuerda de la mano lejana (handR) va detrás del cuerpo y la cercana delante (Battle ropes)', () => {
    const anim = everyAnimation().get('Battle ropes')!;
    const near = anim.props.findIndex((p) => p.kind === 'rope' && p.at === 'handL');
    const far = anim.props.findIndex((p) => p.kind === 'rope' && p.at === 'handR');
    const layers = layersAt(anim, 0, []);
    const keys = (id: string) => layers.find((l) => l.id === id)!.items.map((i) => i.key);
    expect(keys('props-front').some((k) => k.startsWith(`p${near}:r`))).toBe(true);
    expect(keys('props-behind').some((k) => k.startsWith(`p${far}:r`))).toBe(true);
  });
});

describe('apoyos fijos: la cadera y la espalda no se separan del banco o del respaldo', () => {
  /** Distancia de p a la almohadilla (rectángulo girado como lo dibuja figure.ts); 0 si cae dentro. */
  function toPad(pad: { at: Pt; w: number; h: number; angle: number }, p: Pt): number {
    const r = (pad.angle * Math.PI) / 180;
    const u = { x: Math.cos(r), y: Math.sin(r) };
    const v = { x: -Math.sin(r), y: Math.cos(r) };
    const d = sub(p, pad.at);
    const a = d.x * u.x + d.y * u.y;
    const b = d.x * v.x + d.y * v.y;
    return Math.hypot(Math.max(0, -a, a - pad.w), Math.max(0, -b, b - pad.h));
  }
  const cases: readonly [name: string, padIndex: number, points: readonly (keyof FigureFrame['points'])[], max: number][] = [
    ['Back extension', 0, ['root'], 6.5],
    ['Hack squat', 0, ['root', 'waist'], 7],
  ];
  it.each(cases)('%s: los puntos de apoyo quedan a ≤ el máximo de su almohadilla en todo el ciclo', (name, padIndex, points, max) => {
    const anim = everyAnimation().get(name)!;
    const pad = anim.props.filter((p) => p.kind === 'pad')[padIndex];
    if (!pad || pad.kind !== 'pad') throw new Error(`${name} sin almohadilla ${padIndex}`);
    for (const t of sampled(anim)) {
      const p = frameAt(anim, t).frame.points;
      for (const k of points) expect(toPad(pad, p[k]), `${k} a los ${Math.round(t)} ms`).toBeLessThanOrEqual(max);
    }
  });
});

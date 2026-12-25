import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { REST_POSE, type ResolvedAnimation, STAGE, animationPatternSchema, exerciseMap, indexAnimations } from '@app/shared';
import { describe, expect, it } from 'vitest';
import { type ElementSpec, type Layer, SHAPES, boundsOf, buildLayers, cameraFor, drawFrameAt, figureMuscles, flatItems, shapeBox } from './figure.ts';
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
 * hacia arriba. Todos se deben corregir en Ola B; al corregir uno, el test obliga a quitarlo de aquí.
 */
const CAV04_KNOWN_EXCEPTIONS: Record<string, number> = {
  // Puentes de glúteo: la cabeza se hunde en el suelo. Corregir en Ola B.
  'Glute bridge': 2.72,
  'Banded glute bridge': 2.72,
  'Single-leg glute bridge': 2.72,
  // Brazo bajo el suelo. Corregir en Ola B.
  'Clam shell': 2.11,
  'Nordic hamstring curl': 1.71,
  // Pie bajo el suelo. Corregir en Ola B.
  'Banded pulldown': 1.91,
  'Slider leg curl': 1.58,
  'Stability ball leg curl': 1.58,
  'Standing leg curl': 1.37,
  // Colgados de barra: los pies rozan por debajo. Corregir en Ola B.
  'Dead hang': 0.96,
  'Hanging leg raise': 0.96,
  'Hanging knee raise': 0.96,
  'Ring leg raise': 0.96,
  // Desviaciones pequeñas del pie. Corregir en Ola B.
  'Inverted row': 0.21,
  'Ring row': 0.21,
  'Tibialis raise': 0.16,
  'Stability ball crunch': 0.12,
};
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
  it('lateral: suelo, equipo de atrás, miembros lejanos, borde del grupo, tronco, pierna y brazo cercanos y equipo de delante', () => {
    expect(layersAt(squat, 0).map((l) => l.id)).toEqual(['props-behind', 'far-arm', 'far-leg', 'body-rim', 'torso', 'near-leg', 'near-arm', 'props-front']);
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
    expect(all.size).toBeGreaterThanOrEqual(232);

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

  it('la barra de la sentadilla sigue al tórax', () => {
    const at = (t: number) => {
      const frame = drawFrameAt(squat, t);
      return { cx: Number(item(buildLayers(squat, frame), 'p0:n:d').attrs.cx), chest: frame.points.chestTop.x };
    };
    expect(at(1700).cx - at(1700).chest).toBeCloseTo(at(0).cx - at(0).chest, 1);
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

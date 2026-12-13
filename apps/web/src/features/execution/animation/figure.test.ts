import { STAGE, exerciseMap, frameAt } from '@app/shared';
import { describe, expect, it } from 'vitest';
import { boundsOf, buildLayers, cameraFor, figureMuscles } from './figure.ts';
import { seed, squatMuscles } from './test-fixtures.ts';

const squat = seed('Barbell back squat');
const curl = seed('Dumbbell curl');

const keysOf = (layers: ReturnType<typeof buildLayers>) => layers.flatMap((l) => l.items.map((i) => i.key));

describe('buildLayers', () => {
  it('las capas van de atrás hacia delante (figura.md §6)', () => {
    const ids = buildLayers(squat, frameAt(squat, 0).frame, squatMuscles).map((l) => l.id);
    expect(ids).toEqual(['props-behind', 'far-arm', 'far-leg', 'torso', 'head', 'near-leg', 'muscles-body', 'near-arm', 'muscles-arm', 'joints', 'props-front']);
  });

  it('la estructura (claves y orden) no cambia entre cuadros: solo cambian los atributos', () => {
    const a = buildLayers(squat, frameAt(squat, 0).frame, squatMuscles);
    const b = buildLayers(squat, frameAt(squat, 1700).frame, squatMuscles);
    expect(keysOf(b)).toEqual(keysOf(a));
    expect(new Set(keysOf(a)).size).toBe(keysOf(a).length);
    const head = (layers: typeof a) => layers.find((l) => l.id === 'head')!.items.find((i) => i.tag === 'circle')!.attrs;
    expect(head(b)).not.toEqual(head(a));
  });

  it('no usa fill, stroke ni style en atributos (la CSP y el tema salen de las clases)', () => {
    const attrs = buildLayers(curl, frameAt(curl, 500).frame).flatMap((l) => l.items.flatMap((i) => Object.keys(i.attrs)));
    expect(attrs.filter((a) => ['fill', 'stroke', 'style'].includes(a))).toEqual([]);
  });

  it('dibuja el equipo de la animación: la mancuerna del lado lejano va detrás y la cercana al frente', () => {
    const layers = buildLayers(curl, frameAt(curl, 0).frame);
    const front = layers.find((l) => l.id === 'props-front')!.items.map((i) => i.key);
    const behind = layers.find((l) => l.id === 'props-behind')!.items.map((i) => i.key);
    expect(front.some((k) => k.startsWith('p0:'))).toBe(true);
    expect(front.some((k) => k.startsWith('p1:'))).toBe(false);
    expect(behind.some((k) => k.startsWith('p1:'))).toBe(true);
  });

  it('la barra de la sentadilla sigue al tórax', () => {
    const at = (t: number) => {
      const { frame } = frameAt(squat, t);
      const disc = buildLayers(squat, frame).find((l) => l.id === 'props-front')!.items.find((i) => i.key === 'p0:n:d')!;
      return { cx: Number(disc.attrs.cx), chest: frame.points.chestTop.x };
    };
    expect(at(1700).cx - at(1700).chest).toBeCloseTo(at(0).cx - at(0).chest, 1);
  });

  it('los husos de los músculos llevan la matriz del segmento y la región', () => {
    const layers = buildLayers(squat, frameAt(squat, 0).frame, squatMuscles);
    const muscles = layers.filter((l) => l.id.startsWith('muscles')).flatMap((l) => l.items);
    expect(muscles.map((m) => m.attrs['data-region']).sort()).toEqual(['glute-medius', 'glutes', 'lower-back', 'quadriceps']);
    expect(muscles.find((m) => m.attrs['data-region'] === 'quadriceps')!.className).toBe('an-m1');
    expect(muscles.find((m) => m.attrs['data-region'] === 'glutes')!.className).toBe('an-m2');
    expect(muscles[0]!.attrs.transform).toMatch(/^matrix\(/u);
  });
});

describe('figureMuscles', () => {
  it('solo las regiones que se ven de lado; la principal gana sobre la secundaria', () => {
    const muscles = figureMuscles(exerciseMap('biceps', ['forearms', 'brachioradialis']));
    expect(muscles).toContainEqual({ region: 'biceps', level: 'primary' });
    expect(muscles).toContainEqual({ region: 'brachioradialis', level: 'secondary' });
    expect(muscles.some((m) => m.region === 'adductors')).toBe(false);
  });

  it('un principal no dibujable no resalta nada', () => {
    expect(figureMuscles(exerciseMap('cardiovascular', ['quadriceps']))).toEqual([]);
  });
});

describe('cameraFor', () => {
  it.each([squat, curl])('encuadre cuadrado que llena ≥ 75 % del recuadro (%#)', (anim) => {
    const camera = cameraFor(anim);
    expect(Math.max(camera.fillWidth, camera.fillHeight)).toBeGreaterThanOrEqual(0.75);
    expect(camera.viewBox.split(' ')).toHaveLength(4);
  });

  it.each([squat, curl])('todas las poses, el equipo y el suelo caben dentro del recuadro (%#)', (anim) => {
    const camera = cameraFor(anim);
    for (let t = 0; t < anim.cycleMs; t += 100) {
      const box = boundsOf(buildLayers(anim, frameAt(anim, t).frame));
      expect(box.minX).toBeGreaterThanOrEqual(camera.x - 1e-6);
      expect(box.maxX).toBeLessThanOrEqual(camera.x + camera.size + 1e-6);
      expect(box.minY).toBeGreaterThanOrEqual(camera.y - 1e-6);
      expect(box.maxY).toBeLessThanOrEqual(camera.y + camera.size + 1e-6);
    }
    expect(camera.floorY).toBeLessThanOrEqual(camera.y + camera.size);
    expect(camera.floorY).toBeGreaterThanOrEqual(STAGE.floorY);
  });

  it('los brazos y las piernas miden al menos 14 unidades en un escenario de 320 px (figura.md §2)', () => {
    const camera = cameraFor(curl);
    const items = buildLayers(curl, frameAt(curl, 0).frame).filter((l) => l.id === 'near-arm' || l.id === 'near-leg').flatMap((l) => l.items);
    const limbs = items.filter((i) => i.className === 'an-cf' && !/:cf2$/u.test(i.key) );
    expect(limbs.length).toBeGreaterThan(0);
    for (const limb of limbs) expect((Number(limb.attrs['stroke-width']) * 320) / camera.size).toBeGreaterThanOrEqual(14);
  });
});

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { animationPatternSchema, indexAnimations } from '@app/shared';
import { describe, expect, it } from 'vitest';
import { cameraFor } from './figure.ts';

const file = path.join(process.cwd(), 'src/assets/exercise-animation/patterns/squat.json');
const load = () => [...indexAnimations([animationPatternSchema.parse(JSON.parse(readFileSync(file, 'utf8')))], { includeDraft: true }).values()][0]!;

describe('cameraFor: caché por animación', () => {
  it('devuelve la misma cámara para la misma animación (póster y reproductor la calculan una vez)', () => {
    const anim = load();
    expect(cameraFor(anim)).toBe(cameraFor(anim));
  });

  it('calcula una cámara propia para otra animación resuelta', () => {
    const a = load();
    const b = load();
    expect(cameraFor(b)).not.toBe(cameraFor(a));
    expect(cameraFor(b)).toEqual(cameraFor(a));
  });
});

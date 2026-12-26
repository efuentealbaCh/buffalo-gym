import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FigureSvg } from './FigureSvg.tsx';
import { buildLayers, cameraFor, drawFrameAt, hatchOf } from './figure.ts';
import { seed, squatMuscles } from './test-fixtures.ts';

describe('FigureSvg: trama del secundario (CAV-24)', () => {
  it('el patrón usa el periodo y la franja de hatchOf para la cámara de la animación', () => {
    const anim = seed('Barbell back squat');
    const camera = cameraFor(anim);
    const { container } = render(<FigureSvg camera={camera} layers={buildLayers(anim, drawFrameAt(anim, 0), squatMuscles, camera.rim)} hatchId="h" />);
    const { period, stripe } = hatchOf(camera);
    const pattern = container.querySelector('pattern#h')!;
    expect(Number(pattern.getAttribute('width'))).toBe(period);
    expect(Number(pattern.getAttribute('height'))).toBe(period);
    expect(Number(pattern.querySelector('rect')!.getAttribute('width'))).toBe(stripe);
    expect(period).toBeGreaterThan(1.4);
  });
});

import type { Muscle, ResolvedAnimation } from '@app/shared';
import { exerciseMap } from '@app/shared';
import { useId, useMemo } from 'react';
import { FigureSvg } from './FigureSvg.tsx';
import { buildLayers, cameraFor, drawFrameAt, figureMuscles } from './figure.ts';

/** Fotograma 0 de la animación, estático y sin reloj: el póster de la ficha y la hoja de pruebas visuales (ADR 0016 D2). */
const NONE: readonly Muscle[] = [];

export function AnimationPoster({ anim, primary, secondary = NONE }: { anim: ResolvedAnimation; primary?: Muscle; secondary?: readonly Muscle[] }) {
  const hatchId = `an-h-${useId().replace(/[^\w-]/gu, '')}`;
  const camera = useMemo(() => cameraFor(anim), [anim]);
  const layers = useMemo(() => {
    const muscles = primary ? figureMuscles(exerciseMap(primary, secondary.filter((m) => m !== primary))) : [];
    return buildLayers(anim, drawFrameAt(anim, 0), muscles, camera.rim);
  }, [anim, primary, secondary, camera]);
  return <FigureSvg camera={camera} layers={layers} hatchId={hatchId} />;
}

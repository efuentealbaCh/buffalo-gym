import type { Muscle, ResolvedAnimation } from '@app/shared';
import { exerciseMap, frameAt } from '@app/shared';
import { useId, useMemo } from 'react';
import { FigureSvg } from './FigureSvg.tsx';
import { buildLayers, cameraFor, figureMuscles } from './figure.ts';

/** Fotograma 0 de la animación, estático y sin reloj: el póster de la ficha y la hoja de pruebas visuales (ADR 0016 D2). */
const NONE: readonly Muscle[] = [];

export function AnimationPoster({ anim, primary, secondary = NONE }: { anim: ResolvedAnimation; primary?: Muscle; secondary?: readonly Muscle[] }) {
  const hatchId = `an-h-${useId().replace(/[^\w-]/gu, '')}`;
  const camera = useMemo(() => cameraFor(anim), [anim]);
  const layers = useMemo(() => {
    const muscles = primary ? figureMuscles(exerciseMap(primary, secondary.filter((m) => m !== primary))) : [];
    return buildLayers(anim, frameAt(anim, 0).frame, muscles);
  }, [anim, primary, secondary]);
  return <FigureSvg camera={camera} layers={layers} hatchId={hatchId} />;
}

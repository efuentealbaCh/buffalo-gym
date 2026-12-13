import {
  EMPTY_ANIMATION_LIBRARY,
  type AnimationLibrary,
  type ResolvedAnimation,
  animationLibrarySchema,
  indexAnimations,
} from '@app/shared';
import { useEffect, useState } from 'react';

export interface AnimationLibraryLoad {
  library: AnimationLibrary;
  /** nameEn → animación, solo las activas (lo que ve la app). */
  index: Map<string, ResolvedAnimation>;
  /** `missing`: el build no trae patrones. `invalid`: no pasaron el esquema y se descartaron todos. */
  status: 'ok' | 'missing' | 'invalid';
}

type Source = () => Promise<unknown[]>;
const defaultSource: Source = async () => (await import('./library-data.ts')).rawPatterns;

let override: Source | null = null;
let memo: Promise<AnimationLibraryLoad> | null = null;

/** Para pruebas: sustituye el origen de los patrones (o lo restablece con `null`). */
export function setLibrarySource(source: Source | null): void {
  override = source;
  memo = null;
}

const empty = (status: 'missing' | 'invalid'): AnimationLibraryLoad => ({ library: EMPTY_ANIMATION_LIBRARY, index: new Map(), status });

/** La biblioteca se carga una vez y de forma diferida; si es inválida se ignora y se anota en consola (ADR 0016 D2). */
export function loadAnimationLibrary(): Promise<AnimationLibraryLoad> {
  memo ??= (async (): Promise<AnimationLibraryLoad> => {
    try {
      const raw = await (override ?? defaultSource)();
      if (raw.length === 0) return empty('missing');
      const parsed = animationLibrarySchema.safeParse(raw);
      if (parsed.success) return { library: parsed.data, index: indexAnimations(parsed.data), status: 'ok' };
      console.error('exercise-animation: biblioteca inválida, se ignora', parsed.error.issues.slice(0, 3));
    } catch (failure) {
      console.error('exercise-animation: no se pudo leer la biblioteca', failure);
    }
    return empty('invalid');
  })();
  return memo;
}

/** `null` mientras carga. */
export function useAnimationLibrary(): AnimationLibraryLoad | null {
  const [loaded, setLoaded] = useState<AnimationLibraryLoad | null>(null);
  useEffect(() => {
    let alive = true;
    void loadAnimationLibrary().then((result) => alive && setLoaded(result));
    return () => {
      alive = false;
    };
  }, []);
  return loaded;
}

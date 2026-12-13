import { EMPTY_MEDIA_MANIFEST, type ExerciseMediaManifest, exerciseMediaManifestSchema } from '@app/shared';
import { useEffect, useState } from 'react';

export interface ManifestLoad {
  manifest: ExerciseMediaManifest;
  /** `missing`: el build no trae manifiesto (la app funciona sin demostraciones). `invalid`: se descartó. */
  status: 'ok' | 'missing' | 'invalid';
}

/** El manifiesto se carga de forma diferida y es opcional: si el archivo no existe, la app compila igual (ADR 0015 D6). */
const files = import.meta.glob('../../assets/exercise-media/exercise-media.manifest.json', { import: 'default' });

type Source = () => Promise<unknown>;
const defaultSource: Source | null = Object.values(files)[0] ?? null;

let override: Source | null | undefined;
let memo: Promise<ManifestLoad> | null = null;

/** Para pruebas: sustituye el origen del manifiesto (o lo restablece con `null`). */
export function setManifestSource(source: Source | null): void {
  override = source;
  memo = null;
}

export function loadMediaManifest(): Promise<ManifestLoad> {
  memo ??= (async (): Promise<ManifestLoad> => {
    const source = override ?? defaultSource;
    if (!source) return { manifest: EMPTY_MEDIA_MANIFEST, status: 'missing' };
    try {
      const parsed = exerciseMediaManifestSchema.safeParse(await source());
      if (parsed.success) return { manifest: parsed.data, status: 'ok' };
      console.error('exercise-media: manifiesto inválido, se ignora', parsed.error.issues.slice(0, 3));
    } catch (failure) {
      console.error('exercise-media: no se pudo leer el manifiesto', failure);
    }
    return { manifest: EMPTY_MEDIA_MANIFEST, status: 'invalid' };
  })();
  return memo;
}

/** `null` mientras carga. */
export function useMediaManifest(): ManifestLoad | null {
  const [loaded, setLoaded] = useState<ManifestLoad | null>(null);
  useEffect(() => {
    let alive = true;
    void loadMediaManifest().then((result) => alive && setLoaded(result));
    return () => {
      alive = false;
    };
  }, []);
  return loaded;
}

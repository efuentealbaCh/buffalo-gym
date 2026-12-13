import type { MediaFile } from '@app/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isClipSaved, removeClip, saveClip } from './media-cache.ts';

export type ClipAccess =
  | { status: 'checking' }
  | { status: 'saving' }
  | { status: 'failed' }
  | { status: 'ready'; saved: boolean; quota: boolean };

/**
 * Estado del clip de un ejercicio: ¿está guardado?, ¿hay que guardarlo? (ajuste activado y con conexión),
 * ¿no cupo? Un clip guardado se reproduce desde la caché; uno que no cupo se reproduce igual desde la red.
 */
export function useClipAccess(clip: MediaFile | null, { online, saveOn }: { online: boolean; saveOn: boolean }) {
  const [access, setAccess] = useState<ClipAccess>(clip ? { status: 'checking' } : { status: 'ready', saved: false, quota: false });
  const [attempt, setAttempt] = useState(0);
  const file = clip?.file;
  /** El archivo que muestra este componente ahora; `undefined` tras desmontar. Una descarga de otro archivo no pisa el estado. */
  const current = useRef<string | undefined>(undefined);
  useEffect(() => {
    current.current = file;
    return () => {
      current.current = undefined;
    };
  }, [file]);

  useEffect(() => {
    if (!clip) return;
    let alive = true;
    void (async () => {
      try {
        await check(clip);
      } catch {
        // `caches` puede lanzar (SecurityError, cuota): el reproductor cae a las poses en vez de quedarse en «Cargando».
        if (alive) setAccess({ status: 'failed' });
      }
    })();
    async function check(clip: MediaFile) {
      if (await isClipSaved(clip.file)) return alive && setAccess({ status: 'ready', saved: true, quota: false });
      if (!(saveOn && online)) return alive && setAccess({ status: 'ready', saved: false, quota: false });
      if (alive) setAccess({ status: 'saving' });
      const result = await saveClip(clip);
      if (!alive) return;
      if (result === 'saved' || result === 'already') setAccess({ status: 'ready', saved: true, quota: false });
      else if (result === 'quota') setAccess({ status: 'ready', saved: false, quota: true });
      else setAccess({ status: 'failed' });
    }
    return () => {
      alive = false;
    };
    // `clip` entra por su archivo: el objeto del manifiesto es estable mientras el ejercicio no cambie.
  }, [file, online, saveOn, attempt]);

  const download = useCallback(async () => {
    if (!clip) return;
    setAccess({ status: 'saving' });
    const result = await saveClip(clip).catch(() => 'network' as const);
    if (current.current !== clip.file) return;
    if (result === 'saved' || result === 'already') setAccess({ status: 'ready', saved: true, quota: false });
    else if (result === 'quota') setAccess({ status: 'ready', saved: false, quota: true });
    else setAccess({ status: 'failed' });
  }, [clip]);

  const remove = useCallback(async () => {
    if (!clip) return;
    await removeClip(clip.file).catch(() => undefined);
    if (current.current !== clip.file) return;
    setAccess({ status: 'ready', saved: false, quota: false });
  }, [clip]);

  const retry = useCallback(() => {
    setAccess({ status: 'checking' });
    setAttempt((n) => n + 1);
  }, []);

  return { access, download, remove, retry };
}

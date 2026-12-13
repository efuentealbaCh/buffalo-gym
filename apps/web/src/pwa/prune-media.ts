import { activeMediaFiles } from '@app/shared';
import { loadMediaManifest } from '../features/execution/manifest.ts';
import { pruneMedia } from '../features/execution/media-cache.ts';

/**
 * Al arrancar, en segundo plano: borra de las cachés de medios lo que el manifiesto ya no tiene activo (retiro, ADR 0014).
 * Con un manifiesto inválido no borra nada, porque no se sabe qué está activo.
 */
export async function pruneStoredMedia(): Promise<void> {
  if (typeof caches === 'undefined') return;
  const { manifest, status } = await loadMediaManifest();
  if (status === 'invalid') return;
  await pruneMedia(activeMediaFiles(manifest));
}

import { EMPTY_MEDIA_MANIFEST } from '@app/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadMediaManifest, setManifestSource } from './manifest.ts';
import { makeManifest } from './test-utils.ts';

afterEach(() => setManifestSource(null));

describe('manifiesto de medios', () => {
  it('con el manifiesto vacío del repositorio no hay medios y la app sigue', async () => {
    const result = await loadMediaManifest();
    expect(result.manifest).toEqual(EMPTY_MEDIA_MANIFEST);
    expect(['ok', 'missing']).toContain(result.status);
  });

  it('valida con el esquema compartido y devuelve el manifiesto', async () => {
    const { manifest } = makeManifest([{ nameEn: 'Bench Press' }]);
    setManifestSource(async () => manifest);
    const result = await loadMediaManifest();
    expect(result.status).toBe('ok');
    expect(result.manifest.items).toHaveLength(1);
  });

  it('un manifiesto inválido se descarta (vacío, estado invalid) y se registra en consola', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    setManifestSource(async () => ({ schemaVersion: 2 }));
    const result = await loadMediaManifest();
    expect(result).toEqual({ manifest: EMPTY_MEDIA_MANIFEST, status: 'invalid' });
    expect(error).toHaveBeenCalledOnce();
    error.mockRestore();
  });

  it('se memoiza: el origen se lee una sola vez', async () => {
    const source = vi.fn(async () => makeManifest([{ nameEn: 'Row' }]).manifest);
    setManifestSource(source);
    await loadMediaManifest();
    await loadMediaManifest();
    expect(source).toHaveBeenCalledTimes(1);
  });
});

import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setupMedia } from './player-test-utils.tsx';
import { useClipAccess } from './useClipAccess.ts';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function pendingFetch(fetchSpy: ReturnType<typeof setupMedia>['fetchSpy'], clips: Map<string, Uint8Array>) {
  const releases: (() => void)[] = [];
  fetchSpy.mockImplementation(
    (input: RequestInfo | URL) =>
      new Promise<Response>((resolve) => {
        releases.push(() => resolve(new Response(new Uint8Array(clips.get(String(input).split('/').pop() ?? '') ?? []), { status: 200, headers: { 'Content-Type': 'video/mp4' } })));
      }),
  );
  return releases;
}

describe('useClipAccess', () => {
  it('un clic en «Descargar» mientras ya se está guardando el mismo archivo no abre una segunda descarga', async () => {
    const { media, fetchSpy, clips } = setupMedia({ withClip: true });
    const releases = pendingFetch(fetchSpy, clips);
    const { result } = renderHook(() => useClipAccess(media.clip, { online: true, saveOn: true }));
    await waitFor(() => expect(result.current.access.status).toBe('saving'));
    await act(async () => {
      void result.current.download();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    await act(async () => releases.forEach((release) => release()));
    await waitFor(() => expect(result.current.access).toEqual({ status: 'ready', saved: true, quota: false }));
  });

  it('el resultado de una descarga de otro ejercicio no pisa el estado del ejercicio actual', async () => {
    const { media, fetchSpy, clips } = setupMedia({ withClip: true });
    const releases = pendingFetch(fetchSpy, clips);
    const { result, rerender } = renderHook(({ clip }) => useClipAccess(clip, { online: true, saveOn: false }), { initialProps: { clip: media.clip as NonNullable<typeof media.clip> } });
    await waitFor(() => expect(result.current.access).toEqual({ status: 'ready', saved: false, quota: false }));
    await act(async () => {
      void result.current.download();
    });
    expect(result.current.access.status).toBe('saving');
    // La persona pasa a otro ejercicio antes de que termine la descarga.
    rerender({ clip: { ...media.clip!, file: 'otro.aaaaaaaaaaaa.mp4' } });
    await waitFor(() => expect(result.current.access.status).toBe('ready'));
    await act(async () => releases.forEach((release) => release()));
    expect(result.current.access).toEqual({ status: 'ready', saved: false, quota: false });
  });

  it('si la caché lanza al comprobar el clip (SecurityError) el estado pasa a «failed», no queda en «Cargando»', async () => {
    const { media } = setupMedia({ withClip: true });
    vi.stubGlobal('caches', { has: async () => true, open: async () => Promise.reject(new DOMException('denied', 'SecurityError')), delete: async () => false, keys: async () => [] });
    const { result } = renderHook(() => useClipAccess(media.clip, { online: true, saveOn: true }));
    await waitFor(() => expect(result.current.access).toEqual({ status: 'failed' }));
  });

  it('si la caché lanza al descargar a mano el estado pasa a «failed»', async () => {
    const { media } = setupMedia({ withClip: true });
    const { result } = renderHook(() => useClipAccess(media.clip, { online: true, saveOn: false }));
    await waitFor(() => expect(result.current.access.status).toBe('ready'));
    vi.stubGlobal('caches', { has: async () => Promise.reject(new DOMException('denied', 'SecurityError')), open: async () => Promise.reject(new Error('x')), delete: async () => false, keys: async () => [] });
    await act(async () => {
      await result.current.download();
    });
    expect(result.current.access).toEqual({ status: 'failed' });
  });
});

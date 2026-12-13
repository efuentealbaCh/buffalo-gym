import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadAnimationLibrary, setLibrarySource } from './library.ts';
import curl from '../../../assets/exercise-animation/patterns/elbow-flexion.json';

afterEach(() => {
  setLibrarySource(null);
  vi.restoreAllMocks();
});

const active = (pattern: typeof curl) => ({ ...pattern, exercises: pattern.exercises.map((e) => ({ ...e, status: 'active', reviewedAt: '2026-12-12' })) });

describe('loadAnimationLibrary', () => {
  it('sin patrones, el estado es «missing» y el índice queda vacío', async () => {
    setLibrarySource(async () => []);
    const load = await loadAnimationLibrary();
    expect(load.status).toBe('missing');
    expect(load.index.size).toBe(0);
  });

  it('con patrones válidos indexa solo los ejercicios activos', async () => {
    setLibrarySource(async () => [active(curl)]);
    const load = await loadAnimationLibrary();
    expect(load.status).toBe('ok');
    expect([...load.index.keys()].sort()).toEqual(curl.exercises.map((e) => e.nameEn).sort());
    expect(load.index.has('Dumbbell curl')).toBe(true);
    expect(load.library).toHaveLength(1);
  });

  it('los borradores no entran al índice de la app', async () => {
    setLibrarySource(async () => [curl]);
    const load = await loadAnimationLibrary();
    expect(load.status).toBe('ok');
    expect(load.index.size).toBe(0);
  });

  it('una biblioteca inválida se descarta entera y se anota en consola', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    setLibrarySource(async () => [{ ...curl, schemaVersion: 2 }]);
    const load = await loadAnimationLibrary();
    expect(load.status).toBe('invalid');
    expect(load.index.size).toBe(0);
    expect(error).toHaveBeenCalled();
  });

  it('un origen que falla también queda «invalid»', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    setLibrarySource(async () => {
      throw new Error('boom');
    });
    expect((await loadAnimationLibrary()).status).toBe('invalid');
  });

  it('el origen por defecto trae los patrones semilla del repositorio', async () => {
    const load = await loadAnimationLibrary();
    expect(load.status).toBe('ok');
    const ids = load.library.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(['elbow-flexion', 'squat']));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

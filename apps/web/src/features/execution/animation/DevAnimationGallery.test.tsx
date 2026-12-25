import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '../player-test-utils.tsx';
import { DevAnimationGallery } from './DevAnimationGallery.tsx';
import { setLibrarySource } from './library.ts';
import curl from '../../../assets/exercise-animation/patterns/elbow-flexion.json';
import pullup from '../../../assets/exercise-animation/patterns/vertical-pull.json';

/** El patrón con un solo ejercicio, para no dibujar decenas de tarjetas. */
const only = <P extends { exercises: { nameEn: string }[] }>(pattern: P, nameEn: string) => ({ ...pattern, exercises: pattern.exercises.filter((e) => e.nameEn === nameEn) });

/** Cumple el esquema, pero dobla el codo más allá de su rango articular: lo atrapa `checkAnimation()`. */
const overbent = () => {
  const base = only(curl, 'Dumbbell curl');
  return { ...base, keyframes: base.keyframes.map((k) => ({ ...k, pose: { ...k.pose, elbowL: 175 } })) };
};

async function show(patterns: unknown[]) {
  setLibrarySource(async () => patterns);
  render(<DevAnimationGallery />);
}

beforeEach(() => stubMatchMedia());
afterEach(() => {
  cleanup();
  setLibrarySource(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const card = async (nameEn: string) => (await screen.findByRole('heading', { level: 2, name: nameEn })).closest('section')!;

describe('galería de desarrollo: casos borde', () => {
  it('una animación correcta dice «sin incidencias»', async () => {
    await show([only(curl, 'Dumbbell curl')]);
    const report = within(await card('Dumbbell curl')).getByRole('group', { name: 'checkAnimation' });
    expect(report.textContent).toContain('sin incidencias');
    expect(within(report).queryAllByRole('listitem')).toHaveLength(0);
  });

  it('un patrón con incidencias las lista y la figura se dibuja igual', async () => {
    await show([overbent()]);
    const section = await card('Dumbbell curl');
    const report = within(section).getByRole('group', { name: 'checkAnimation' });
    expect(report.textContent).toMatch(/\d+ incidencia\(s\)/u);
    expect(within(report).getAllByRole('listitem')[0]!.textContent).toContain('elbowL');
    expect(within(section).getByRole('img', { name: /^Animación de Dumbbell curl\./u }).querySelector('svg.an')).not.toBeNull();
  });

  it('dibuja la vista frontal', async () => {
    await show([only(pullup, 'Pull-up')]);
    const section = await card('Pull-up');
    expect(section.textContent).toContain('· front ·');
    expect(within(section).getByRole('img', { name: /^Animación de Pull-up\./u }).querySelectorAll('svg.an [data-k]').length).toBeGreaterThan(0);
  });

  it('sin patrones lo dice', async () => {
    await show([]);
    expect(await screen.findByText('Sin animaciones (missing).')).toBeTruthy();
  });

  it('con una biblioteca inválida no dibuja nada y lo anota en consola', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await show([{ id: 'roto' }]);
    expect(await screen.findByText('Sin animaciones (invalid).')).toBeTruthy();
    expect(error).toHaveBeenCalledOnce();
  });
});

import { describe, expect, it } from 'vitest';
import { DISMISS_DAYS, DISMISS_KEY, dismissInstallGuide, isInstallGuideDismissed } from './install-dismiss.ts';

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}
const NOW = new Date('2026-12-07T12:00:00.000Z');

describe('descartar la guía de instalación (CA-67: no vuelve en 30 días)', () => {
  it('sin descarte previo no está descartada', () => {
    expect(isInstallGuideDismissed(memory(), NOW)).toBe(false);
  });
  it('descartarla la oculta durante 30 días y vuelve después', () => {
    const storage = memory();
    dismissInstallGuide(storage, NOW);
    expect(storage.getItem(DISMISS_KEY)).toBe(new Date(NOW.getTime() + DISMISS_DAYS * 86_400_000).toISOString());
    expect(isInstallGuideDismissed(storage, new Date(NOW.getTime() + 29 * 86_400_000))).toBe(true);
    expect(isInstallGuideDismissed(storage, new Date(NOW.getTime() + 30 * 86_400_000 + 1))).toBe(false);
  });
  it('un valor corrupto cuenta como no descartada', () => {
    expect(isInstallGuideDismissed(memory({ [DISMISS_KEY]: 'raro' }), NOW)).toBe(false);
  });
  it('sin almacenamiento disponible no falla', () => {
    const broken = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('bloqueado'); } };
    expect(isInstallGuideDismissed(broken, NOW)).toBe(false);
    expect(() => dismissInstallGuide(broken, NOW)).not.toThrow();
  });
});

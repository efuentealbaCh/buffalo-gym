import { describe, expect, it } from 'vitest';
import { DESKTOP_MIN_VERSION, DESKTOP_UA_TOKEN } from './desktop.ts';

describe('desktop', () => {
  it('el token del user agent es BuffaloGymDesktop (ADR 0008)', () => {
    expect(DESKTOP_UA_TOKEN).toBe('BuffaloGymDesktop');
  });

  it('la versión mínima es un semver', () => {
    expect(DESKTOP_MIN_VERSION).toMatch(/^\d+\.\d+\.\d+$/u);
  });
});

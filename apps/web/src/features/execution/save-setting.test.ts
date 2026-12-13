import { afterEach, describe, expect, it } from 'vitest';
import { SAVE_DEMOS_KEY, getSaveDemos, setSaveDemos } from './save-setting.ts';

afterEach(() => localStorage.clear());

describe('ajuste «Guardar demostraciones»', () => {
  it('por defecto está activado (decisión PC-3)', () => {
    expect(getSaveDemos()).toBe(true);
  });

  it('se guarda por dispositivo en localStorage como 1 o 0', () => {
    setSaveDemos(false);
    expect(localStorage.getItem(SAVE_DEMOS_KEY)).toBe('0');
    expect(getSaveDemos()).toBe(false);
    setSaveDemos(true);
    expect(localStorage.getItem(SAVE_DEMOS_KEY)).toBe('1');
    expect(getSaveDemos()).toBe(true);
  });

  it('un valor desconocido cuenta como el valor por defecto', () => {
    localStorage.setItem(SAVE_DEMOS_KEY, 'quizá');
    expect(getSaveDemos()).toBe(true);
  });

  it('la clave de localStorage es bg.execution.saveDemos (ajuste por dispositivo)', () => {
    expect(SAVE_DEMOS_KEY).toBe('bg.execution.saveDemos');
  });
});

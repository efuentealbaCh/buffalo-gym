import { describe, expect, it } from 'vitest';
import { executionAvailability } from './availability.ts';
import { makeManifest } from './test-utils.ts';

const TIPS = ['Acuéstate.', 'Baja la barra.', 'No rebotes.', 'Inhala al bajar.'];
const base = { source: 'catalog' as const, nameEn: 'Bench Press', bodyPart: 'chest' as const, primaryMuscle: 'pectorals' as const, instructions: [] as string[] };
const { manifest } = makeManifest([{ nameEn: 'Bench Press' }, { nameEn: 'Old Press', status: 'retired' }]);

describe('visibilidad del botón (D8 del ADR 0015)', () => {
  it('con medio activo: botón visible, aunque no haya consejos', () => {
    const result = executionAvailability(base, manifest);
    expect(result.media?.nameEn).toBe('Bench Press');
    expect(result.visible).toBe(true);
    expect(result.hasTips).toBe(false);
  });

  it('sin medio y con consejos: botón visible y sin media (la hoja abre en Consejos)', () => {
    const result = executionAvailability({ ...base, nameEn: 'Other Press', instructions: TIPS }, manifest);
    expect(result).toMatchObject({ media: null, hasTips: true, visible: true });
  });

  it('sin medio y sin consejos: sin botón', () => {
    expect(executionAvailability({ ...base, nameEn: 'Other Press' }, manifest).visible).toBe(false);
  });

  it('un medio retirado no cuenta', () => {
    expect(executionAvailability({ ...base, nameEn: 'Old Press' }, manifest)).toMatchObject({ media: null, visible: false });
  });

  it('un ejercicio propio (sin nameEn) no muestra botón', () => {
    const result = executionAvailability({ ...base, source: 'custom', nameEn: undefined }, manifest);
    expect(result).toMatchObject({ media: null, hasTips: false, visible: false });
  });

  it.each([
    ['cardio', { bodyPart: 'cardio' as const, primaryMuscle: 'cardiovascular' as const, nameEn: 'Treadmill' }],
    ['estiramiento', { nameEn: 'Hamstring stretch' }],
    ['movilidad', { primaryMuscle: 'thoracic_spine' as const, nameEn: 'Thoracic rotation' }],
  ])('un ejercicio no elegible (%s) no muestra botón aunque tenga consejos', (_label, patch) => {
    const result = executionAvailability({ ...base, ...patch, instructions: TIPS }, manifest);
    expect(result.visible).toBe(false);
  });

  it('con un manifiesto vacío, solo los consejos justifican el botón', () => {
    const empty = { schemaVersion: 1 as const, sources: [], credits: [], items: [] };
    expect(executionAvailability({ ...base, instructions: TIPS }, empty)).toMatchObject({ media: null, visible: true });
    expect(executionAvailability(base, empty).visible).toBe(false);
  });
});

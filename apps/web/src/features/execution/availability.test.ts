import { describe, expect, it } from 'vitest';
import { executionAvailability } from './availability.ts';
import { seed } from './animation/test-fixtures.ts';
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

describe('animación propia (ADR 0016 D4)', () => {
  const anim = (nameEn: string) => seed(nameEn === 'Dumbbell curl' ? 'Dumbbell curl' : 'Barbell back squat');
  const animations = new Map([['Dumbbell curl', anim('Dumbbell curl')]]);
  const curl = { ...base, nameEn: 'Dumbbell curl', bodyPart: 'arms' as const, primaryMuscle: 'biceps' as const };

  it('con animación activa hay botón aunque no haya consejos ni medios', () => {
    const result = executionAvailability(curl, manifest, animations);
    expect(result.animation?.nameEn).toBe('Dumbbell curl');
    expect(result).toMatchObject({ media: null, hasTips: false, visible: true });
  });

  it('la animación propia gana sobre el medio de terceros del mismo ejercicio', () => {
    const { manifest: both } = makeManifest([{ nameEn: 'Dumbbell curl', clip: new Uint8Array(1500).fill(1) }]);
    expect(executionAvailability(curl, both).media?.nameEn).toBe('Dumbbell curl');
    const result = executionAvailability(curl, both, animations);
    expect(result.animation).not.toBeNull();
    expect(result.media).toBeNull();
  });

  it('sin animación activa sigue el flujo del ADR 0015', () => {
    expect(executionAvailability({ ...curl, nameEn: 'Bench Press' }, manifest, animations).media?.nameEn).toBe('Bench Press');
    expect(executionAvailability({ ...curl, nameEn: 'Hammer curl' }, manifest, animations)).toMatchObject({ animation: null, media: null, visible: false });
  });

  it('un ejercicio no elegible no muestra botón aunque tenga animación', () => {
    const stretch = new Map([['Hamstring stretch', anim('Dumbbell curl')]]);
    expect(executionAvailability({ ...base, nameEn: 'Hamstring stretch' }, manifest, stretch).visible).toBe(false);
  });
});

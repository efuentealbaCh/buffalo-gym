import { describe, expect, it } from 'vitest';
import { isMapError, type CatalogCandidate, type MapError, type RawRecord } from '../core/types.ts';
import { ownAdapter } from './own.ts';

function raw(overrides: Partial<Record<string, string>> = {}, row = 7): RawRecord {
  return {
    row,
    fields: {
      nombre: 'Press de banca con barra',
      nombre_en: 'Barbell bench press',
      parte_cuerpo: 'pecho',
      musculo_principal: 'pectoral',
      equipamiento: 'barra|banco',
      alias: 'banca|press plano',
      ...overrides,
    },
  };
}
function ok(r: RawRecord): CatalogCandidate {
  const result = ownAdapter.map(r);
  if (isMapError(result)) throw new Error(`rechazada: ${result.message}`);
  return result;
}
function bad(r: RawRecord): MapError {
  const result = ownAdapter.map(r);
  if (!isMapError(result)) throw new Error('se esperaba un rechazo');
  return result;
}

describe('adaptador own: map', () => {
  it('mapea una fila valida a codigos de la taxonomia con valores por defecto', () => {
    expect(ok(raw())).toEqual({
      row: 7,
      sourceKey: 'barbell-bench-press',
      name: 'Press de banca con barra',
      nameEn: 'Barbell bench press',
      aliases: ['banca', 'press plano'],
      bodyPart: 'chest',
      primaryMuscle: 'pectorals',
      secondaryMuscles: [],
      equipment: ['barbell', 'bench'],
      trackingType: 'weight_reps',
      isCore: false,
      instructions: [],
      textReviewed: false,
      trackingFromOverride: false,
    });
  });
  it('mapea valores con tildes y mayusculas distintas', () => {
    const c = ok(raw({ parte_cuerpo: 'Espalda', musculo_principal: 'Trapecio Medio', equipamiento: 'Máquina' }));
    expect([c.bodyPart, c.primaryMuscle, c.equipment]).toEqual(['back', 'mid_traps', ['machine']]);
  });
  it('une equipamiento que mapea al mismo codigo (mancuerna y mancuernas)', () => {
    expect(ok(raw({ equipamiento: 'mancuerna|mancuernas' })).equipment).toEqual(['dumbbell']);
  });
  it('alias vacios y repetidos se descartan', () => {
    expect(ok(raw({ alias: ' a | |a|b' })).aliases).toEqual(['a', 'b']);
    expect(ok(raw({ alias: '' })).aliases).toEqual([]);
  });

  it('rechaza nombre vacio, indicando fila y campo', () => {
    expect(bad(raw({ nombre: '' }, 12))).toMatchObject({ row: 12, field: 'nombre', file: 'nombres-ejercicios.csv' });
  });
  it('rechaza nombre de mas de 80 caracteres y acepta justo 80', () => {
    expect(bad(raw({ nombre: 'x'.repeat(81) })).field).toBe('nombre');
    expect(ok(raw({ nombre: 'x'.repeat(80) })).name).toHaveLength(80);
  });
  it('rechaza nombre_en vacio o sin caracteres para la clave', () => {
    expect(bad(raw({ nombre_en: '' })).field).toBe('nombre_en');
    expect(bad(raw({ nombre_en: '!!!' })).field).toBe('nombre_en');
    expect(bad(raw({ nombre_en: 'x'.repeat(81) })).field).toBe('nombre_en');
  });
  it('rechaza parte del cuerpo, musculo o equipamiento sin mapeo, con el valor', () => {
    expect(bad(raw({ parte_cuerpo: 'cuello' }))).toMatchObject({ field: 'parte_cuerpo', value: 'cuello' });
    expect(bad(raw({ musculo_principal: 'meñique' }))).toMatchObject({ field: 'musculo_principal', value: 'meñique' });
    expect(bad(raw({ equipamiento: 'barra|tractor' }))).toMatchObject({ field: 'equipamiento', value: 'tractor' });
  });
  it('rechaza una fila sin equipamiento', () => {
    expect(bad(raw({ equipamiento: ' | ' })).field).toBe('equipamiento');
  });
  it('limites de alias: 20 pasan, 21 no; 40 caracteres pasan, 41 no', () => {
    const twenty = Array.from({ length: 20 }, (_, i) => `a${i}`).join('|');
    expect(ok(raw({ alias: twenty })).aliases).toHaveLength(20);
    expect(bad(raw({ alias: `${twenty}|a20` })).field).toBe('alias');
    expect(ok(raw({ alias: 'x'.repeat(40) })).aliases).toHaveLength(1);
    expect(bad(raw({ alias: 'x'.repeat(41) })).field).toBe('alias');
  });
  it('rechaza la fila con columnas de mas o de menos', () => {
    const r = bad({ row: 3, fields: {}, columnError: 'se esperaban 6 columnas y hay 7' });
    expect(r).toMatchObject({ row: 3, message: expect.stringContaining('7') });
  });
});

describe('adaptador own: metadatos (CAT-06)', () => {
  it('declara fuente con licencia y es redistribuible', () => {
    expect(ownAdapter.id).toBe('own');
    expect(ownAdapter.meta).toMatchObject({
      name: 'Lista propia de Buffalo Gym',
      licenseName: 'Apache-2.0',
      attributionText: 'Nombres de ejercicios escritos para Buffalo Gym',
      redistributable: true,
    });
  });
});

import { describe, expect, it } from 'vitest';
import { candidate } from './fixtures.ts';
import { applyOverrides, checkReplacements, OVERRIDES_HEADER, REPLACEMENTS_HEADER } from './overrides.ts';
import { parseDelimited } from './csv.ts';

const ov = (body: string) => parseDelimited(`${OVERRIDES_HEADER.join(';')}\n${body}`, OVERRIDES_HEADER, 'overrides.csv');
const rp = (body: string) => parseDelimited(`${REPLACEMENTS_HEADER.join(';')}\n${body}`, REPLACEMENTS_HEADER, 'reemplazos.csv');

describe('applyOverrides', () => {
  it('completa tipo de registro, nucleo, secundarios y revisado por nombre_en', () => {
    const { candidates, rejected } = applyOverrides(
      [candidate()],
      ov('Barbell Bench Press;peso_reps;si;triceps|deltoides anterior;si'),
    );
    expect(rejected).toEqual([]);
    expect(candidates[0]).toMatchObject({
      trackingType: 'weight_reps',
      trackingFromOverride: true,
      isCore: true,
      secondaryMuscles: ['triceps', 'front_delts'],
      textReviewed: true,
    });
  });
  it('mapea los cuatro tipos de registro', () => {
    const run = (t: string) => applyOverrides([candidate()], ov(`Barbell bench press;${t};;;`)).candidates[0]?.trackingType;
    expect([run('peso_reps'), run('reps'), run('tiempo'), run('distancia_tiempo')]).toEqual([
      'weight_reps', 'reps', 'time', 'distance_time',
    ]);
  });
  it('las celdas vacias no cambian nada', () => {
    const { candidates } = applyOverrides([candidate()], ov('Barbell bench press;;;;'));
    expect(candidates[0]).toMatchObject({ trackingType: 'weight_reps', trackingFromOverride: false, isCore: false });
  });
  it('un valor invalido rechaza la fila del override y tambien el ejercicio, con fila y campo', () => {
    const { candidates, rejected } = applyOverrides([candidate(), candidate({ row: 3, sourceKey: 'pull-up', nameEn: 'Pull-up' })], ov('Barbell bench press;rapido;;;'));
    expect(candidates.map((c) => c.sourceKey)).toEqual(['pull-up']);
    expect(rejected).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ file: 'overrides.csv', row: 2, field: 'tipo_registro', value: 'rapido' }),
        expect.objectContaining({ file: 'nombres-ejercicios.csv', row: 2, message: expect.stringContaining('overrides.csv') }),
      ]),
    );
  });
  it('rechaza nucleo o revisado distintos de si/no y un secundario sin mapeo', () => {
    expect(applyOverrides([candidate()], ov('Barbell bench press;;quizas;;')).rejected[0]).toMatchObject({ field: 'nucleo' });
    expect(applyOverrides([candidate()], ov('Barbell bench press;;;;tal vez')).rejected[0]).toMatchObject({ field: 'revisado' });
    expect(applyOverrides([candidate()], ov('Barbell bench press;;;rodilla;')).rejected[0]).toMatchObject({ field: 'musculos_secundarios', value: 'rodilla' });
  });
  it('rechaza un secundario igual al principal', () => {
    expect(applyOverrides([candidate()], ov('Barbell bench press;;;pectoral;')).rejected[0]).toMatchObject({ field: 'musculos_secundarios' });
  });
  it('rechaza un nombre_en que no esta en la lista y un override repetido', () => {
    const missing = applyOverrides([candidate()], ov('No existe;reps;;;'));
    expect(missing.rejected).toEqual([expect.objectContaining({ row: 2, field: 'nombre_en' })]);
    expect(missing.candidates).toHaveLength(1);
    const dup = applyOverrides([candidate()], ov('Barbell bench press;reps;;;\nBarbell bench press;tiempo;;;'));
    expect(dup.rejected).toEqual([expect.objectContaining({ row: 3, field: 'nombre_en', message: expect.stringContaining('fila 2') })]);
  });
  it('rechaza una fila con columnas de mas', () => {
    const rows = parseDelimited('nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado\na;b;c;d;e;f\n', OVERRIDES_HEADER, 'overrides.csv');
    expect(applyOverrides([candidate()], rows).rejected[0]).toMatchObject({ row: 2, message: expect.stringContaining('columnas') });
  });
});

describe('checkReplacements', () => {
  it('acepta clave vieja ausente de la fuente y clave nueva presente', () => {
    const { replacements, rejected } = checkReplacements(rp('old-key;barbell-bench-press'), new Set(['barbell-bench-press']));
    expect(rejected).toEqual([]);
    expect(replacements).toEqual([{ oldKey: 'old-key', newKey: 'barbell-bench-press', row: 2 }]);
  });
  it('rechaza si la clave nueva no existe o la vieja sigue en la fuente', () => {
    const keys = new Set(['a-key', 'b-key']);
    expect(checkReplacements(rp('x-key;zz-key'), keys).rejected[0]).toMatchObject({ field: 'clave_nueva' });
    expect(checkReplacements(rp('a-key;b-key'), keys).rejected[0]).toMatchObject({ field: 'clave_vieja' });
  });
  it('rechaza claves con formato invalido y una clave vieja repetida', () => {
    expect(checkReplacements(rp('Old Key;a-key'), new Set(['a-key'])).rejected[0]).toMatchObject({ field: 'clave_vieja' });
    const dup = checkReplacements(rp('old-key;a-key\nold-key;b-key'), new Set(['a-key', 'b-key']));
    expect(dup.replacements).toHaveLength(1);
    expect(dup.rejected[0]).toMatchObject({ row: 3, field: 'clave_vieja' });
  });
});

import { describe, expect, it } from 'vitest';
import { parseDelimited } from './csv.ts';
import { candidate } from './fixtures.ts';
import { applyTechnique, TECHNIQUE_FILE, TECHNIQUE_HEADER } from './technique.ts';

const tc = (body: string) => parseDelimited(`${TECHNIQUE_HEADER.join(';')}\n${body}`, TECHNIQUE_HEADER, TECHNIQUE_FILE);
const A = 'Apoya los pies.';
const B = 'Baja con control.';
const C = 'Evita rebotar.';
const D = 'Exhala al subir.';
const row = (name: string, rev: string, parts: string[] = [A, B, C, D]) => `${name};${parts.join(';')};${rev}`;

describe('applyTechnique', () => {
  it('revisado=si valido publica la tupla de 4 en el orden del CSV', () => {
    const out = applyTechnique([candidate()], tc(row('Barbell Bench Press', 'si')));
    expect(out.rejected).toEqual([]);
    expect(out.warnings).toEqual([]);
    expect(out.candidates[0]?.instructions).toEqual([A, B, C, D]);
    expect(out.stats).toEqual({ rowsRead: 1, published: 1, pendingReview: 0 });
  });

  it('acepta "sí" con tilde como si', () => {
    expect(applyTechnique([candidate()], tc(row('Barbell bench press', 'sí'))).candidates[0]?.instructions).toHaveLength(4);
  });

  it('revisado=no no publica y no advierte si cumple CA-98', () => {
    const out = applyTechnique([candidate()], tc(row('Barbell bench press', 'no')));
    expect(out.candidates[0]?.instructions).toEqual([]);
    expect(out.rejected).toEqual([]);
    expect(out.warnings).toEqual([]);
    expect(out.stats).toEqual({ rowsRead: 1, published: 0, pendingReview: 1 });
  });

  it('revisado=no que incumple CA-98 solo genera advertencia con archivo, fila y campo', () => {
    const out = applyTechnique([candidate()], tc(row('Barbell bench press', 'no', [A, 'sin punto final', C, D])));
    expect(out.rejected).toEqual([]);
    expect(out.candidates).toHaveLength(1);
    expect(out.candidates[0]?.instructions).toEqual([]);
    expect(out.warnings).toEqual([
      expect.objectContaining({ file: 'tecnica.csv', row: 2, field: 'ejecucion', message: expect.stringContaining('terminar') }),
    ]);
  });

  it('revisado=si que incumple CA-98 rechaza la fila y el ejercicio', () => {
    const other = candidate({ row: 3, sourceKey: 'pull-up', nameEn: 'Pull-up' });
    const out = applyTechnique([candidate(), other], tc(row('Barbell bench press', 'si', [A, B, C, 'x'.repeat(200) + '.'])), 'nombres-ejercicios.csv');
    expect(out.candidates.map((c) => c.sourceKey)).toEqual(['pull-up']);
    expect(out.rejected).toEqual([
      expect.objectContaining({ file: 'tecnica.csv', row: 2, field: 'respiracion' }),
      expect.objectContaining({ file: 'nombres-ejercicios.csv', row: 2, message: expect.stringContaining('tecnica.csv fila 2') }),
    ]);
  });

  it('rechaza el total de más de 700 caracteres', () => {
    const s = `${'b'.repeat(175)}.`; // 176 caracteres
    const out = applyTechnique([candidate()], tc(row('Barbell bench press', 'si', [s, s, s, s])));
    expect(out.rejected[0]).toMatchObject({ file: 'tecnica.csv', row: 2, message: expect.stringContaining('700') });
    expect(out.candidates).toEqual([]);
  });

  it('rechaza una celda vacía en un revisado=si', () => {
    const out = applyTechnique([candidate()], tc(row('Barbell bench press', 'si', [A, '', C, D])));
    expect(out.rejected[0]).toMatchObject({ row: 2, field: 'ejecucion' });
  });

  it('revisado inválido o vacío rechaza fila y ejercicio', () => {
    for (const rev of ['quizas', '']) {
      const out = applyTechnique([candidate()], tc(row('Barbell bench press', rev)));
      expect(out.rejected[0]).toMatchObject({ file: 'tecnica.csv', row: 2, field: 'revisado' });
      expect(out.candidates).toEqual([]);
    }
  });

  it('nombre_en desconocido rechaza solo la fila', () => {
    const out = applyTechnique([candidate()], tc(row('No existe', 'si')));
    expect(out.rejected).toEqual([expect.objectContaining({ row: 2, field: 'nombre_en', value: 'No existe' })]);
    expect(out.candidates).toHaveLength(1);
    expect(out.candidates[0]?.instructions).toEqual([]);
  });

  it('nombre_en repetido rechaza la segunda fila y conserva la primera', () => {
    const out = applyTechnique([candidate()], tc(`${row('Barbell bench press', 'si')}\n${row('barbell bench press', 'si')}`));
    expect(out.rejected).toEqual([expect.objectContaining({ row: 3, field: 'nombre_en', message: expect.stringContaining('fila 2') })]);
    expect(out.candidates[0]?.instructions).toEqual([A, B, C, D]);
  });

  it('una fila con otro número de columnas se rechaza (texto con punto y coma)', () => {
    const out = applyTechnique([candidate()], tc('Barbell bench press;a;b;c;d;e;si'));
    expect(out.rejected).toEqual([expect.objectContaining({ row: 2, message: expect.stringContaining('columnas') })]);
    expect(out.candidates).toHaveLength(1);
  });

  it('sin registros no cambia nada', () => {
    const c = candidate();
    expect(applyTechnique([c], [])).toEqual({ candidates: [c], rejected: [], warnings: [], stats: { rowsRead: 0, published: 0, pendingReview: 0 } });
  });
});

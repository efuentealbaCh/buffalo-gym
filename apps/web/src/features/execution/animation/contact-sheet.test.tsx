import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { animationLibrarySchema, indexAnimations } from '@app/shared';
import { describe, expect, it } from 'vitest';
import { seedLibrary } from './test-fixtures.ts';
import {
  CONTACT_SHEET_PHASES,
  type ContactSheetEntry,
  DEFAULT_EXTRAS,
  catalogMuscles,
  contactSheetEntries,
  contactSheetGroups,
  renderContactSheet,
} from './contact-sheet.tsx';

const names = (entries: readonly ContactSheetEntry[]) => entries.map((e) => e.anim.nameEn);
const patternsDir = path.join(process.cwd(), 'src/assets/exercise-animation/patterns');
const realDrafts = indexAnimations(
  animationLibrarySchema.parse(readdirSync(patternsDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(patternsDir, f), 'utf8')) as unknown)),
  { includeDraft: true },
);

describe('hoja de contacto de animaciones', () => {
  it('muestrea el ciclo en 0, 25, 50 y 75 %', () => {
    expect(CONTACT_SHEET_PHASES).toEqual([0, 0.25, 0.5, 0.75]);
  });

  it('toma el primer ejercicio de cada patrón, en el orden de la biblioteca', () => {
    const entries = contactSheetEntries(seedLibrary, { extras: [] });
    expect(names(entries)).toEqual([seedLibrary[0]!.exercises[0]!.nameEn, seedLibrary[1]!.exercises[0]!.nameEn]);
    expect(entries.map((e) => e.reason)).toEqual([null, null]);
  });

  it('añade los ejercicios extra pedidos con su motivo, sin repetir ni inventar los que no existen', () => {
    const second = seedLibrary[1]!.exercises[1]!.nameEn;
    const first = seedLibrary[0]!.exercises[0]!.nameEn;
    const entries = contactSheetEntries(seedLibrary, { extras: [{ nameEn: second, reason: 'mancuerna' }, { nameEn: first, reason: 'repetido' }, { nameEn: 'Nope', reason: 'no existe' }] });
    expect(names(entries)).toEqual([first, seedLibrary[1]!.exercises[0]!.nameEn, second]);
    expect(entries[2]!.reason).toBe('mancuerna');
  });

  it('los extras por defecto existen en la biblioteca real y traen barra, mancuerna, máquina y banco', () => {
    const kinds = new Set(DEFAULT_EXTRAS.flatMap((x) => [...realDrafts.get(x.nameEn)!.props.map((p) => p.kind)]));
    for (const kind of ['barbell', 'dumbbell', 'lever', 'pulley', 'bench']) expect(kinds).toContain(kind);
  });

  it('reparte las filas en grupos del tamaño pedido y numera los archivos', () => {
    const entries = contactSheetEntries(seedLibrary, { extras: [{ nameEn: seedLibrary[1]!.exercises[1]!.nameEn, reason: 'x' }] });
    const groups = contactSheetGroups(entries, 2);
    expect(groups.map((g) => g.file)).toEqual(groups.map((_, i) => `hoja-${String(i + 1).padStart(2, '0')}.png`));
    expect(groups.flatMap((g) => g.entries)).toEqual(entries);
    expect(groups.every((g) => g.entries.length <= 2 && g.entries.length > 0)).toBe(true);
    expect(contactSheetGroups([], 4)).toEqual([]);
  });

  it('lee los músculos del catálogo propio (principal y secundarios) y deja fuera lo que no mapea', () => {
    const names = 'nombre;nombre_en;parte_cuerpo;musculo_principal;equipamiento;alias\nSentadilla;Barbell back squat;piernas;cuádriceps;barra;\nRaro;Odd;x;inventado;;\n';
    const overrides = 'nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado\nBarbell back squat;;si;glúteos|inventado;\n';
    const muscles = catalogMuscles(names, overrides);
    expect(muscles.get('Barbell back squat')).toEqual({ primary: 'quadriceps', secondary: ['glutes'] });
    expect(muscles.has('Odd')).toBe(false);
  });

  it('dibuja una fila por ejercicio con 4 fases en oscuro y una en claro, con nombre y fase legibles', () => {
    const entries = contactSheetEntries(seedLibrary, { extras: [] });
    const html = renderContactSheet({ title: 'Prueba', entries, css: '.an{}', muscles: new Map() });
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const rows = doc.querySelectorAll('[data-row]');
    expect(rows).toHaveLength(entries.length);
    for (const row of Array.from(rows)) {
      expect(row.querySelectorAll('.cs-dark svg.an')).toHaveLength(CONTACT_SHEET_PHASES.length);
      expect(row.querySelectorAll('.cs-light svg.an')).toHaveLength(1);
    }
    const first = rows[0]!;
    expect(first.textContent).toContain(entries[0]!.anim.patternId);
    expect(first.textContent).toContain(entries[0]!.anim.nameEn);
    expect(first.textContent).toContain('0 %');
    expect(first.textContent).toContain('75 %');
    expect(doc.querySelector('style')?.textContent).toContain('.an{}');
    expect(doc.querySelector('h1')?.textContent).toBe('Prueba');
  });

  it('usa ids de trama únicos en toda la hoja (si no, los husos secundarios se pisan)', () => {
    const entries = contactSheetEntries(seedLibrary, { extras: [] });
    const html = renderContactSheet({ title: 'x', entries, css: '', muscles: new Map() });
    const ids = [...html.matchAll(/<pattern id="([^"]+)"/gu)].map((m) => m[1]);
    expect(ids.length).toBe(entries.length * (CONTACT_SHEET_PHASES.length + 1));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('pinta los husos del músculo principal cuando el catálogo lo trae', () => {
    const library = animationLibrarySchema.parse(seedLibrary);
    const entries = contactSheetEntries(library, { extras: [] });
    const squat = entries.find((e) => e.anim.patternId === 'squat')!;
    const html = renderContactSheet({ title: 'x', entries: [squat], css: '', muscles: new Map([[squat.anim.nameEn, { primary: 'quadriceps', secondary: [] }]]) });
    expect(html).toContain('an-m1');
  });
});

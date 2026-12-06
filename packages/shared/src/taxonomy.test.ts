import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  BODY_PARTS,
  EQUIPMENT,
  MUSCLES,
  TRACKING_TYPES,
  bodyPartSchema,
  equipmentSchema,
  mapCsvBodyPart,
  mapCsvEquipment,
  mapCsvMuscle,
  muscleSchema,
  trackingTypeSchema,
} from './taxonomy.ts';

const csvPath = fileURLToPath(new URL('../../../catalog/own/nombres-ejercicios.csv', import.meta.url));
const rows = readFileSync(csvPath, 'utf8')
  .split(/\r?\n/u)
  .filter((line) => line.trim() !== '')
  .map((line) => line.split(';'));
const header = rows[0];
const data = rows.slice(1);

describe('taxonomía cerrada (ADR 0007)', () => {
  it('tiene 8 partes del cuerpo, 34 músculos, 40 equipos y 4 tipos de registro', () => {
    expect(BODY_PARTS).toHaveLength(8);
    expect(MUSCLES).toHaveLength(34);
    expect(EQUIPMENT).toHaveLength(40);
    expect(TRACKING_TYPES.map((t) => t.code)).toEqual(['weight_reps', 'reps', 'time', 'distance_time']);
  });

  it('los códigos son únicos y cada entrada tiene etiqueta es-CL no vacía', () => {
    for (const list of [BODY_PARTS, MUSCLES, EQUIPMENT, TRACKING_TYPES]) {
      const codes = list.map((e) => e.code);
      expect(new Set(codes).size).toBe(codes.length);
      for (const entry of list) expect(entry.label.trim()).not.toBe('');
    }
  });

  it('cada músculo pertenece a un grupo que es una parte del cuerpo', () => {
    const parts = new Set<string>(BODY_PARTS.map((b) => b.code));
    for (const muscle of MUSCLES) expect(parts.has(muscle.group)).toBe(true);
  });

  it('las partes del cuerpo coinciden con el CHECK de la base', () => {
    expect(BODY_PARTS.map((b) => b.code)).toEqual([
      'chest', 'back', 'shoulders', 'arms', 'legs', 'abs', 'full_body', 'cardio',
    ]);
  });

  it('etiquetas clave en español de Chile', () => {
    expect(BODY_PARTS.find((b) => b.code === 'abs')?.label).toBe('Abdomen');
    expect(MUSCLES.find((m) => m.code === 'hip_flexors')?.label).toBe('Flexores de cadera (psoas)');
    expect(MUSCLES.find((m) => m.code === 'thoracic_spine')?.label).toBe('Columna torácica (movilidad)');
    expect(EQUIPMENT.find((e) => e.code === 'none')?.label).toBe('Sin equipamiento');
    expect(TRACKING_TYPES.find((t) => t.code === 'weight_reps')?.label).toBe('Peso y reps');
  });

  it('los esquemas zod aceptan códigos y rechazan lo demás', () => {
    expect(bodyPartSchema.safeParse('chest').success).toBe(true);
    expect(bodyPartSchema.safeParse('pecho').success).toBe(false);
    expect(muscleSchema.safeParse('lats').success).toBe(true);
    expect(muscleSchema.safeParse('dorsal ancho').success).toBe(false);
    expect(equipmentSchema.safeParse('smith_machine').success).toBe(true);
    expect(equipmentSchema.safeParse('banco').success).toBe(false);
    expect(trackingTypeSchema.safeParse('time').success).toBe(true);
    expect(trackingTypeSchema.safeParse('tiempo').success).toBe(false);
  });
});

describe('mapeo de los valores libres del CSV de nombres', () => {
  it('el CSV tiene la cabecera exacta y 285 filas', () => {
    expect(header).toEqual(['nombre', 'nombre_en', 'parte_cuerpo', 'musculo_principal', 'equipamiento', 'alias']);
    expect(data).toHaveLength(285);
  });

  it('mapea las 285 filas (parte, músculo y todo el equipamiento); lo que no, se lista', () => {
    const unmapped: string[] = [];
    for (const [i, row] of data.entries()) {
      const [, , part = '', muscle = '', equipment = ''] = row;
      if (!mapCsvBodyPart(part)) unmapped.push(`fila ${i + 2}: parte_cuerpo «${part}»`);
      if (!mapCsvMuscle(muscle)) unmapped.push(`fila ${i + 2}: musculo_principal «${muscle}»`);
      const items = equipment.split('|').map((s) => s.trim()).filter(Boolean);
      if (items.length === 0) unmapped.push(`fila ${i + 2}: sin equipamiento`);
      for (const item of items) {
        if (!mapCsvEquipment(item)) unmapped.push(`fila ${i + 2}: equipamiento «${item}»`);
      }
    }
    expect(unmapped).toEqual([]);
  });

  it('usa todos los códigos de la taxonomía menos los que ningún valor del CSV pide', () => {
    const musclesUsed = new Set(data.map((r) => mapCsvMuscle(r[3] ?? '')));
    const equipmentUsed = new Set(
      data.flatMap((r) => (r[4] ?? '').split('|').map((s) => mapCsvEquipment(s.trim()))),
    );
    expect(musclesUsed.size).toBe(34);
    expect(equipmentUsed.size).toBe(40);
  });

  it('une sinónimos: hombros = deltoides y mancuerna = mancuernas', () => {
    expect(mapCsvMuscle('hombros')).toBe('deltoids');
    expect(mapCsvMuscle('deltoides')).toBe('deltoids');
    expect(mapCsvEquipment('mancuerna')).toBe('dumbbell');
    expect(mapCsvEquipment('mancuernas')).toBe('dumbbell');
  });

  it('compara sin tildes, mayúsculas ni espacios sobrantes', () => {
    expect(mapCsvMuscle('  Cuádriceps ')).toBe('quadriceps');
    expect(mapCsvBodyPart('ABDOMEN')).toBe('abs');
    expect(mapCsvEquipment('Máquina Smith')).toBe('smith_machine');
  });

  it('devuelve undefined para un valor sin mapeo', () => {
    expect(mapCsvBodyPart('cuello')).toBeUndefined();
    expect(mapCsvMuscle('')).toBeUndefined();
    expect(mapCsvEquipment('trampolín')).toBeUndefined();
  });

  it('mapeos puntuales del ADR 0007', () => {
    expect(mapCsvBodyPart('cuerpo completo')).toBe('full_body');
    expect(mapCsvMuscle('psoas')).toBe('hip_flexors');
    expect(mapCsvMuscle('recto abdominal inferior')).toBe('lower_abs');
    expect(mapCsvEquipment('barra hexagonal')).toBe('trap_bar');
    expect(mapCsvEquipment('silla romana')).toBe('captains_chair');
    expect(mapCsvEquipment('ninguno')).toBe('none');
  });
});

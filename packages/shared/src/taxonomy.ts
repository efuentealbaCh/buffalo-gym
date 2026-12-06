/**
 * Taxonomía cerrada del catálogo (ADR 0007): códigos en inglés y etiquetas en
 * español de Chile. `csv` lista los valores libres de
 * `catalog/own/nombres-ejercicios.csv` que llevan a cada código.
 */
import { z } from 'zod';
import { normalizeText } from './domain/normalize.ts';

/** Fabrica un esquema zod a partir de una lista de entradas con `code`. */
function codeEnum<const T extends readonly { code: string }[]>(entries: T) {
  return z.enum(entries.map((e) => e.code) as [T[number]['code'], ...T[number]['code'][]]);
}

/** Índice de valores libres del CSV (normalizados) hacia el código. */
function csvIndex<const T extends readonly { code: string; csv: readonly string[] }[]>(entries: T) {
  const index = new Map<string, T[number]['code']>();
  for (const entry of entries) {
    for (const value of entry.csv) index.set(normalizeText(value), entry.code);
  }
  return index;
}

// --- Partes del cuerpo (8; también con CHECK en la base) ---

export const BODY_PARTS = [
  { code: 'chest', label: 'Pecho', csv: ['pecho'] },
  { code: 'back', label: 'Espalda', csv: ['espalda'] },
  { code: 'shoulders', label: 'Hombros', csv: ['hombros'] },
  { code: 'arms', label: 'Brazos', csv: ['brazos'] },
  { code: 'legs', label: 'Piernas', csv: ['piernas'] },
  { code: 'abs', label: 'Abdomen', csv: ['abdomen'] },
  { code: 'full_body', label: 'Cuerpo completo', csv: ['cuerpo completo'] },
  { code: 'cardio', label: 'Cardio', csv: ['cardio'] },
] as const;
export type BodyPart = (typeof BODY_PARTS)[number]['code'];
export const bodyPartSchema = codeEnum(BODY_PARTS);

// --- Músculos (34 códigos para los 35 valores del CSV) ---

export const MUSCLES = [
  { code: 'pectorals', label: 'Pectoral', group: 'chest', csv: ['pectoral'] },
  { code: 'upper_pectorals', label: 'Pectoral superior', group: 'chest', csv: ['pectoral superior'] },
  { code: 'lower_pectorals', label: 'Pectoral inferior', group: 'chest', csv: ['pectoral inferior'] },
  { code: 'lats', label: 'Dorsal ancho', group: 'back', csv: ['dorsal ancho'] },
  { code: 'traps', label: 'Trapecio', group: 'back', csv: ['trapecio'] },
  { code: 'mid_traps', label: 'Trapecio medio', group: 'back', csv: ['trapecio medio'] },
  { code: 'spinal_erectors', label: 'Erectores', group: 'back', csv: ['erectores'] },
  { code: 'thoracic_spine', label: 'Columna torácica (movilidad)', group: 'back', csv: ['columna torácica'] },
  { code: 'deltoids', label: 'Deltoides', group: 'shoulders', csv: ['deltoides', 'hombros'] },
  { code: 'front_delts', label: 'Deltoides anterior', group: 'shoulders', csv: ['deltoides anterior'] },
  { code: 'side_delts', label: 'Deltoides lateral', group: 'shoulders', csv: ['deltoides lateral'] },
  { code: 'rear_delts', label: 'Deltoides posterior', group: 'shoulders', csv: ['deltoides posterior'] },
  { code: 'rotator_cuff', label: 'Manguito rotador', group: 'shoulders', csv: ['manguito rotador'] },
  { code: 'biceps', label: 'Bíceps', group: 'arms', csv: ['bíceps'] },
  { code: 'triceps', label: 'Tríceps', group: 'arms', csv: ['tríceps'] },
  { code: 'brachialis', label: 'Braquial', group: 'arms', csv: ['braquial'] },
  { code: 'brachioradialis', label: 'Braquiorradial', group: 'arms', csv: ['braquiorradial'] },
  { code: 'forearms', label: 'Antebrazo', group: 'arms', csv: ['antebrazo'] },
  { code: 'quadriceps', label: 'Cuádriceps', group: 'legs', csv: ['cuádriceps'] },
  { code: 'hamstrings', label: 'Isquiotibiales', group: 'legs', csv: ['isquiotibiales'] },
  { code: 'glutes', label: 'Glúteos', group: 'legs', csv: ['glúteos'] },
  { code: 'glute_medius', label: 'Glúteo medio', group: 'legs', csv: ['glúteo medio'] },
  { code: 'adductors', label: 'Aductores', group: 'legs', csv: ['aductores'] },
  { code: 'hip_flexors', label: 'Flexores de cadera (psoas)', group: 'legs', csv: ['psoas'] },
  { code: 'calves', label: 'Pantorrillas', group: 'legs', csv: ['pantorrillas'] },
  { code: 'soleus', label: 'Sóleo', group: 'legs', csv: ['sóleo'] },
  { code: 'tibialis_anterior', label: 'Tibial anterior', group: 'legs', csv: ['tibial anterior'] },
  { code: 'ankle', label: 'Tobillo (movilidad)', group: 'legs', csv: ['tobillo'] },
  { code: 'rectus_abdominis', label: 'Recto abdominal', group: 'abs', csv: ['recto abdominal'] },
  { code: 'lower_abs', label: 'Recto abdominal inferior', group: 'abs', csv: ['recto abdominal inferior'] },
  { code: 'obliques', label: 'Oblicuos', group: 'abs', csv: ['oblicuos'] },
  { code: 'core', label: 'Core', group: 'abs', csv: ['core'] },
  { code: 'full_body', label: 'Cuerpo completo', group: 'full_body', csv: ['cuerpo completo'] },
  { code: 'cardiovascular', label: 'Sistema cardiovascular', group: 'cardio', csv: ['sistema cardiovascular'] },
] as const;
export type Muscle = (typeof MUSCLES)[number]['code'];
export const muscleSchema = codeEnum(MUSCLES);

// --- Equipamiento (40 códigos para los 41 valores del CSV) ---

export const EQUIPMENT = [
  // Barras y pesos
  { code: 'barbell', label: 'Barra', group: 'weights', csv: ['barra'] },
  { code: 'ez_bar', label: 'Barra Z', group: 'weights', csv: ['barra Z'] },
  { code: 'trap_bar', label: 'Barra hexagonal', group: 'weights', csv: ['barra hexagonal'] },
  { code: 'pullup_bar', label: 'Barra de dominadas', group: 'weights', csv: ['barra de dominadas'] },
  { code: 'dumbbell', label: 'Mancuernas', group: 'weights', csv: ['mancuerna', 'mancuernas'] },
  { code: 'kettlebell', label: 'Kettlebell', group: 'weights', csv: ['kettlebell'] },
  { code: 'plate', label: 'Disco', group: 'weights', csv: ['disco'] },
  { code: 'added_weight', label: 'Lastre', group: 'weights', csv: ['lastre'] },
  // Bancos y soportes
  { code: 'bench', label: 'Banco', group: 'benches', csv: ['banco'] },
  { code: 'incline_bench', label: 'Banco inclinado', group: 'benches', csv: ['banco inclinado'] },
  { code: 'decline_bench', label: 'Banco declinado', group: 'benches', csv: ['banco declinado'] },
  { code: 'preacher_bench', label: 'Banco predicador', group: 'benches', csv: ['banco predicador'] },
  { code: 'hyperextension_bench', label: 'Banco de hiperextensiones', group: 'benches', csv: ['banco de hiperextensiones'] },
  { code: 'captains_chair', label: 'Silla romana', group: 'benches', csv: ['silla romana'] },
  { code: 'rack', label: 'Rack', group: 'benches', csv: ['rack'] },
  { code: 'parallel_bars', label: 'Paralelas', group: 'benches', csv: ['paralelas'] },
  // Máquinas
  { code: 'machine', label: 'Máquina', group: 'machines', csv: ['máquina'] },
  { code: 'smith_machine', label: 'Máquina Smith', group: 'machines', csv: ['máquina Smith'] },
  { code: 'cable', label: 'Polea', group: 'machines', csv: ['polea'] },
  { code: 'landmine', label: 'Landmine', group: 'machines', csv: ['landmine'] },
  // Accesorios
  { code: 'rings', label: 'Anillas', group: 'accessories', csv: ['anillas'] },
  { code: 'band', label: 'Banda', group: 'accessories', csv: ['banda'] },
  { code: 'stability_ball', label: 'Balón suizo', group: 'accessories', csv: ['balón suizo'] },
  { code: 'medicine_ball', label: 'Balón medicinal', group: 'accessories', csv: ['balón medicinal'] },
  { code: 'ab_wheel', label: 'Rueda abdominal', group: 'accessories', csv: ['rueda abdominal'] },
  { code: 'box', label: 'Cajón', group: 'accessories', csv: ['cajón'] },
  { code: 'sliders', label: 'Deslizadores', group: 'accessories', csv: ['deslizadores'] },
  { code: 'sled', label: 'Trineo', group: 'accessories', csv: ['trineo'] },
  { code: 'battle_ropes', label: 'Cuerdas de batalla', group: 'accessories', csv: ['cuerdas de batalla'] },
  { code: 'jump_rope', label: 'Cuerda de saltar', group: 'accessories', csv: ['cuerda de saltar'] },
  // Cardio
  { code: 'treadmill', label: 'Cinta de correr', group: 'cardio', csv: ['cinta de correr'] },
  { code: 'stationary_bike', label: 'Bicicleta estática', group: 'cardio', csv: ['bicicleta estática'] },
  { code: 'spin_bike', label: 'Bicicleta de spinning', group: 'cardio', csv: ['bicicleta de spinning'] },
  { code: 'bicycle', label: 'Bicicleta', group: 'cardio', csv: ['bicicleta'] },
  { code: 'elliptical', label: 'Elíptica', group: 'cardio', csv: ['elíptica'] },
  { code: 'rowing_machine', label: 'Remo ergómetro', group: 'cardio', csv: ['remo ergómetro'] },
  { code: 'stair_climber', label: 'Escaladora', group: 'cardio', csv: ['escaladora'] },
  { code: 'pool', label: 'Piscina', group: 'cardio', csv: ['piscina'] },
  // Sin equipo
  { code: 'bodyweight', label: 'Peso corporal', group: 'none', csv: ['peso corporal'] },
  { code: 'none', label: 'Sin equipamiento', group: 'none', csv: ['ninguno'] },
] as const;
export type Equipment = (typeof EQUIPMENT)[number]['code'];
export const equipmentSchema = codeEnum(EQUIPMENT);

/** Equipamiento que siempre cuenta como disponible en «Mi gimnasio» (CA-15). */
export const ALWAYS_AVAILABLE_EQUIPMENT: readonly Equipment[] = ['bodyweight', 'none'];

// --- Tipos de registro ---

export const TRACKING_TYPES = [
  { code: 'weight_reps', label: 'Peso y reps' },
  { code: 'reps', label: 'Reps' },
  { code: 'time', label: 'Tiempo' },
  { code: 'distance_time', label: 'Distancia y tiempo' },
] as const;
export type TrackingType = (typeof TRACKING_TYPES)[number]['code'];
export const trackingTypeSchema = codeEnum(TRACKING_TYPES);

// --- Mapeo de los valores libres del CSV ---

const bodyPartByCsv = csvIndex(BODY_PARTS);
const muscleByCsv = csvIndex(MUSCLES);
const equipmentByCsv = csvIndex(EQUIPMENT);

/** Código de parte del cuerpo para un valor del CSV, o `undefined` si no tiene mapeo. */
export function mapCsvBodyPart(value: string): BodyPart | undefined {
  return bodyPartByCsv.get(normalizeText(value));
}

/** Código de músculo para un valor del CSV, o `undefined` si no tiene mapeo. */
export function mapCsvMuscle(value: string): Muscle | undefined {
  return muscleByCsv.get(normalizeText(value));
}

/** Código de equipamiento para un valor del CSV, o `undefined` si no tiene mapeo. */
export function mapCsvEquipment(value: string): Equipment | undefined {
  return equipmentByCsv.get(normalizeText(value));
}

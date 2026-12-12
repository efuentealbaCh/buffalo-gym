/**
 * Catálogo de semilla SOLO para la API simulada (desarrollo local y E2E, `VITE_API_MOCK=1`): 18 nombres
 * propios ficticios que cubren las 8 partes del cuerpo y los tipos de registro. No es el catálogo real
 * (`catalog/own/`), que entrega la API real tras importarlo.
 */
import type { CatalogResponse } from '@app/shared';

const id = (n: number) => `c47a10c0-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** Consejos ficticios (solo de semilla) para ver la ficha completa en desarrollo y en E2E; el resto de la semilla va sin consejos. */
const BENCH_TIPS: [string, string, string, string] = [
  'Acuéstate con los pies firmes en el suelo y los hombros hacia atrás.',
  'Baja la barra con control hasta el pecho y empújala de vuelta sin rebotar.',
  'Evita separar la espalda del banco o dejar que los codos se abran demasiado.',
  'Inhala al bajar la barra y exhala al empujarla.',
];

export const MOCK_CATALOG: CatalogResponse = {
  version: 1,
  sources: [
    {
      id: 'own',
      name: 'Lista propia de Buffalo Gym',
      licenseName: 'Apache-2.0',
      licenseUrl: null,
      attributionText: 'Nombres escritos para Buffalo Gym',
      attributionUrl: null,
    },
  ],
  exercises: [
    { id: id(1), sourceId: 'own', name: 'Press de banca con barra', nameEn: 'Barbell Bench Press', aliases: ['Press plano'], bodyPart: 'chest', primaryMuscle: 'pectorals', secondaryMuscles: ['triceps', 'front_delts'], equipment: ['barbell', 'bench'], trackingType: 'weight_reps', instructions: BENCH_TIPS, isCore: true, status: 'published' },
    { id: id(2), sourceId: 'own', name: 'Press inclinado con mancuernas', nameEn: 'Incline Dumbbell Press', aliases: [], bodyPart: 'chest', primaryMuscle: 'upper_pectorals', secondaryMuscles: ['front_delts'], equipment: ['dumbbell', 'incline_bench'], trackingType: 'weight_reps', instructions: [], isCore: true, status: 'published' },
    { id: id(3), sourceId: 'own', name: 'Flexiones', nameEn: 'Push-up', aliases: ['Lagartijas'], bodyPart: 'chest', primaryMuscle: 'pectorals', secondaryMuscles: ['triceps'], equipment: ['bodyweight'], trackingType: 'reps', instructions: [], isCore: true, status: 'published' },
    { id: id(4), sourceId: 'own', name: 'Dominadas', nameEn: 'Pull-up', aliases: ['Barra fija'], bodyPart: 'back', primaryMuscle: 'lats', secondaryMuscles: ['biceps'], equipment: ['pullup_bar'], trackingType: 'reps', instructions: [], isCore: true, status: 'published' },
    { id: id(5), sourceId: 'own', name: 'Remo con barra', nameEn: 'Barbell Row', aliases: [], bodyPart: 'back', primaryMuscle: 'lats', secondaryMuscles: ['mid_traps', 'biceps'], equipment: ['barbell'], trackingType: 'weight_reps', instructions: [], isCore: true, status: 'published' },
    { id: id(6), sourceId: 'own', name: 'Jalón al pecho', nameEn: 'Lat Pulldown', aliases: ['Polea alta'], bodyPart: 'back', primaryMuscle: 'lats', secondaryMuscles: ['biceps'], equipment: ['cable'], trackingType: 'weight_reps', instructions: [], isCore: true, status: 'published' },
    { id: id(7), sourceId: 'own', name: 'Press militar con barra', nameEn: 'Overhead Press', aliases: ['Press de hombros'], bodyPart: 'shoulders', primaryMuscle: 'front_delts', secondaryMuscles: ['triceps'], equipment: ['barbell'], trackingType: 'weight_reps', instructions: [], isCore: true, status: 'published' },
    { id: id(8), sourceId: 'own', name: 'Elevaciones laterales', nameEn: 'Lateral Raise', aliases: [], bodyPart: 'shoulders', primaryMuscle: 'side_delts', secondaryMuscles: [], equipment: ['dumbbell'], trackingType: 'weight_reps', instructions: [], isCore: true, status: 'published' },
    { id: id(9), sourceId: 'own', name: 'Curl de bíceps con mancuernas', nameEn: 'Dumbbell Curl', aliases: ['Curl con mancuernas'], bodyPart: 'arms', primaryMuscle: 'biceps', secondaryMuscles: ['brachialis'], equipment: ['dumbbell'], trackingType: 'weight_reps', instructions: [], isCore: true, status: 'published' },
    { id: id(10), sourceId: 'own', name: 'Extensión de tríceps en polea', nameEn: 'Triceps Pushdown', aliases: [], bodyPart: 'arms', primaryMuscle: 'triceps', secondaryMuscles: [], equipment: ['cable'], trackingType: 'weight_reps', instructions: [], isCore: true, status: 'published' },
    { id: id(11), sourceId: 'own', name: 'Sentadilla con barra', nameEn: 'Barbell Squat', aliases: ['Sentadilla'], bodyPart: 'legs', primaryMuscle: 'quadriceps', secondaryMuscles: ['glutes', 'hamstrings'], equipment: ['barbell', 'rack'], trackingType: 'weight_reps', instructions: [], isCore: true, status: 'published' },
    { id: id(12), sourceId: 'own', name: 'Peso muerto rumano', nameEn: 'Romanian Deadlift', aliases: [], bodyPart: 'legs', primaryMuscle: 'hamstrings', secondaryMuscles: ['glutes', 'spinal_erectors'], equipment: ['barbell'], trackingType: 'weight_reps', instructions: [], isCore: true, status: 'published' },
    { id: id(13), sourceId: 'own', name: 'Elevación de talones', nameEn: 'Calf Raise', aliases: ['Pantorrillas de pie'], bodyPart: 'legs', primaryMuscle: 'calves', secondaryMuscles: [], equipment: ['machine'], trackingType: 'weight_reps', instructions: [], isCore: true, status: 'published' },
    { id: id(14), sourceId: 'own', name: 'Plancha', nameEn: 'Plank', aliases: ['Plancha abdominal'], bodyPart: 'abs', primaryMuscle: 'core', secondaryMuscles: ['rectus_abdominis'], equipment: ['bodyweight'], trackingType: 'time', instructions: [], isCore: true, status: 'published' },
    { id: id(15), sourceId: 'own', name: 'Abdominales en rueda', nameEn: 'Ab Wheel Rollout', aliases: [], bodyPart: 'abs', primaryMuscle: 'rectus_abdominis', secondaryMuscles: ['core'], equipment: ['ab_wheel'], trackingType: 'reps', instructions: [], isCore: false, status: 'published' },
    { id: id(16), sourceId: 'own', name: 'Burpees', nameEn: 'Burpee', aliases: [], bodyPart: 'full_body', primaryMuscle: 'full_body', secondaryMuscles: [], equipment: ['bodyweight'], trackingType: 'reps', instructions: [], isCore: false, status: 'published' },
    { id: id(17), sourceId: 'own', name: 'Trote en cinta', nameEn: 'Treadmill Run', aliases: ['Correr'], bodyPart: 'cardio', primaryMuscle: 'cardiovascular', secondaryMuscles: [], equipment: ['treadmill'], trackingType: 'distance_time', instructions: [], isCore: false, status: 'published' },
    { id: id(18), sourceId: 'own', name: 'Remo en máquina de remo', nameEn: 'Rowing Machine', aliases: ['Remo ergómetro'], bodyPart: 'cardio', primaryMuscle: 'cardiovascular', secondaryMuscles: ['lats'], equipment: ['rowing_machine'], trackingType: 'distance_time', instructions: [], isCore: false, status: 'published' },
  ],
};

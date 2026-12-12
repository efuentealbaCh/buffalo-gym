import type { CatalogCandidate } from './types.ts';

/** Candidato valido para pruebas; `over` pisa los campos que haga falta. */
export function candidate(over: Partial<CatalogCandidate> = {}): CatalogCandidate {
  return {
    row: 2,
    sourceKey: 'barbell-bench-press',
    name: 'Press de banca con barra',
    nameEn: 'Barbell bench press',
    aliases: [],
    bodyPart: 'chest',
    primaryMuscle: 'pectorals',
    secondaryMuscles: [],
    equipment: ['barbell', 'bench'],
    trackingType: 'weight_reps',
    isCore: false,
    instructions: [],
    textReviewed: false,
    trackingFromOverride: false,
    ...over,
  };
}

/**
 * Mapa muscular (ADR 0014, D2): tabla músculo → región y vista, y función pura que decide qué resaltar.
 * Copia literal de docs/ux/mapa-muscular/regiones.md; si `ux` cambia la tabla, se copia aquí.
 */
import type { Muscle } from './taxonomy.ts';

export const MAP_VIEWS = ['front', 'back'] as const;
export type MapView = (typeof MAP_VIEWS)[number];

/**
 * Regiones dibujadas en cada vista (16 frontales, 14 posteriores). En el SVG, cada región es un
 * <g data-region="<id>"> que contiene los dos lados. Los ids son estables: no se renombran sin versionar la tabla.
 */
export const MAP_REGIONS = {
  front: [
    'trapezius-upper', 'deltoid-front', 'deltoid-side', 'pectoral-upper', 'pectoral-lower', 'biceps',
    'brachialis', 'brachioradialis', 'forearm-front', 'abs-upper', 'abs-lower', 'obliques', 'hip-front',
    'adductors', 'quadriceps', 'tibialis',
  ],
  back: [
    'trapezius-upper', 'trapezius-mid', 'deltoid-side', 'deltoid-rear', 'scapular-zone', 'triceps',
    'forearm-back', 'lats', 'lower-back', 'glute-medius', 'glutes', 'hamstrings', 'calves', 'soleus',
  ],
} as const;
export type FrontRegion = (typeof MAP_REGIONS.front)[number];
export type BackRegion = (typeof MAP_REGIONS.back)[number];

/** systemic: no es un músculo (sistema cardiovascular). mobility: es movilidad articular (columna torácica, tobillo). */
export type NotDrawableReason = 'systemic' | 'mobility';

export type MuscleMapEntry =
  | { kind: 'regions'; front: readonly FrontRegion[]; back: readonly BackRegion[]; depth: 'surface' | 'deep' }
  | { kind: 'whole_figure' }
  | { kind: 'not_drawable'; reason: NotDrawableReason };

/** Un código nuevo en `MUSCLES` sin entrada aquí no compila (CA-91). */
export const MUSCLE_MAP = {
  pectorals: { kind: 'regions', front: ['pectoral-upper', 'pectoral-lower'], back: [], depth: 'surface' },
  upper_pectorals: { kind: 'regions', front: ['pectoral-upper'], back: [], depth: 'surface' },
  lower_pectorals: { kind: 'regions', front: ['pectoral-lower'], back: [], depth: 'surface' },
  lats: { kind: 'regions', front: [], back: ['lats'], depth: 'surface' },
  traps: { kind: 'regions', front: ['trapezius-upper'], back: ['trapezius-upper', 'trapezius-mid'], depth: 'surface' },
  mid_traps: { kind: 'regions', front: [], back: ['trapezius-mid'], depth: 'surface' },
  spinal_erectors: { kind: 'regions', front: [], back: ['lower-back'], depth: 'surface' },
  thoracic_spine: { kind: 'not_drawable', reason: 'mobility' },
  deltoids: { kind: 'regions', front: ['deltoid-front', 'deltoid-side'], back: ['deltoid-side', 'deltoid-rear'], depth: 'surface' },
  front_delts: { kind: 'regions', front: ['deltoid-front'], back: [], depth: 'surface' },
  side_delts: { kind: 'regions', front: ['deltoid-side'], back: ['deltoid-side'], depth: 'surface' },
  rear_delts: { kind: 'regions', front: [], back: ['deltoid-rear'], depth: 'surface' },
  rotator_cuff: { kind: 'regions', front: [], back: ['scapular-zone'], depth: 'deep' },
  biceps: { kind: 'regions', front: ['biceps'], back: [], depth: 'surface' },
  triceps: { kind: 'regions', front: [], back: ['triceps'], depth: 'surface' },
  brachialis: { kind: 'regions', front: ['brachialis'], back: [], depth: 'deep' },
  brachioradialis: { kind: 'regions', front: ['brachioradialis'], back: [], depth: 'surface' },
  forearms: { kind: 'regions', front: ['forearm-front', 'brachioradialis'], back: ['forearm-back'], depth: 'surface' },
  quadriceps: { kind: 'regions', front: ['quadriceps'], back: [], depth: 'surface' },
  hamstrings: { kind: 'regions', front: [], back: ['hamstrings'], depth: 'surface' },
  glutes: { kind: 'regions', front: [], back: ['glutes', 'glute-medius'], depth: 'surface' },
  glute_medius: { kind: 'regions', front: [], back: ['glute-medius'], depth: 'surface' },
  adductors: { kind: 'regions', front: ['adductors'], back: [], depth: 'surface' },
  hip_flexors: { kind: 'regions', front: ['hip-front'], back: [], depth: 'deep' },
  calves: { kind: 'regions', front: [], back: ['calves'], depth: 'surface' },
  soleus: { kind: 'regions', front: [], back: ['soleus'], depth: 'deep' },
  tibialis_anterior: { kind: 'regions', front: ['tibialis'], back: [], depth: 'surface' },
  ankle: { kind: 'not_drawable', reason: 'mobility' },
  rectus_abdominis: { kind: 'regions', front: ['abs-upper', 'abs-lower'], back: [], depth: 'surface' },
  lower_abs: { kind: 'regions', front: ['abs-lower'], back: [], depth: 'surface' },
  obliques: { kind: 'regions', front: ['obliques'], back: [], depth: 'surface' },
  core: { kind: 'regions', front: ['abs-upper', 'abs-lower', 'obliques'], back: ['lower-back'], depth: 'surface' },
  full_body: { kind: 'whole_figure' },
  cardiovascular: { kind: 'not_drawable', reason: 'systemic' },
} as const satisfies Record<Muscle, MuscleMapEntry>;

export type HighlightLevel = 'primary' | 'secondary';

export interface ExerciseMap {
  /** 'not_drawable' si el principal no es dibujable: no se resalta nada (CA-89). */
  mode: 'highlight' | 'not_drawable';
  /** Toda la figura resaltada con ese nivel (cuerpo completo). Una región explícita gana sobre este valor. */
  wholeFigure: HighlightLevel | null;
  front: Partial<Record<FrontRegion, HighlightLevel>>;
  back: Partial<Record<BackRegion, HighlightLevel>>;
  /** Músculos con depth 'deep', en orden y sin repetir: la leyenda los presenta como «zona aproximada» (CA-88). */
  deepMuscles: Muscle[];
  /** Músculos sin región, que se nombran solo en texto. */
  notDrawableMuscles: Muscle[];
}

function addUnique<T>(list: T[], value: T): void {
  if (!list.includes(value)) list.push(value);
}

/** Función pura y total: no lanza con ningún Muscle e ignora los repetidos. */
export function exerciseMap(primary: Muscle, secondary: readonly Muscle[]): ExerciseMap {
  const map: ExerciseMap = { mode: 'highlight', wholeFigure: null, front: {}, back: {}, deepMuscles: [], notDrawableMuscles: [] };
  const primaryEntry: MuscleMapEntry = MUSCLE_MAP[primary];

  if (primaryEntry.kind === 'not_drawable') {
    // CA-89: sin principal dibujable no se resalta nada, tampoco los secundarios.
    map.mode = 'not_drawable';
    map.notDrawableMuscles.push(primary);
    for (const m of secondary) {
      if (MUSCLE_MAP[m].kind === 'not_drawable') addUnique(map.notDrawableMuscles, m);
    }
    return map;
  }

  const apply = (muscle: Muscle, level: HighlightLevel): void => {
    const entry: MuscleMapEntry = MUSCLE_MAP[muscle];
    if (entry.kind === 'not_drawable') {
      addUnique(map.notDrawableMuscles, muscle);
    } else if (entry.kind === 'whole_figure') {
      map.wholeFigure ??= level;
    } else {
      for (const r of entry.front) map.front[r] ??= level;
      for (const r of entry.back) map.back[r] ??= level;
      if (entry.depth === 'deep') addUnique(map.deepMuscles, muscle);
    }
  };

  apply(primary, 'primary');
  for (const m of secondary) apply(m, 'secondary');
  return map;
}

/** Nivel efectivo de una región en la UI: la región explícita, si no la figura completa, si no sin resaltar. */
export function regionLevel(map: ExerciseMap, view: MapView, region: string): HighlightLevel | null {
  const explicit = (map[view] as Partial<Record<string, HighlightLevel>>)[region];
  return explicit ?? map.wholeFigure;
}

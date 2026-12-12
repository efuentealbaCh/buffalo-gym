import type { CatalogExercise, CatalogResponse } from '@app/shared';
import type { Queryable } from '../../auth/queryable.ts';

/** La version vigente es el mayor id de `catalog_versions`; 0 si aun no se importo nada. */
export async function currentCatalogVersion(sql: Queryable): Promise<number> {
  const [row] = await sql<{ version: number | null }[]>`SELECT max(id)::int AS version FROM catalog_versions`;
  return row?.version ?? 0;
}

interface ExerciseRow {
  id: string;
  source_id: string;
  name: string;
  name_en: string | null;
  aliases: string[];
  body_part: CatalogExercise['bodyPart'];
  primary_muscle: CatalogExercise['primaryMuscle'];
  secondary_muscles: CatalogExercise['secondaryMuscles'];
  equipment: CatalogExercise['equipment'];
  tracking_type: CatalogExercise['trackingType'];
  instructions: string[];
  is_core: boolean;
  status: CatalogExercise['status'];
  replaced_by: string | null;
}

/**
 * `[]` o los 4 consejos de tecnica (ADR 0014). La base admite tambien 3 o mas pasos (CHECK historico);
 * esas filas no cumplen el contrato de red, asi que se exponen sin consejos.
 */
export function instructionsOf(stored: readonly string[]): CatalogExercise['instructions'] {
  const [a, b, c, d] = stored;
  return stored.length === 4 && a !== undefined && b !== undefined && c !== undefined && d !== undefined ? [a, b, c, d] : [];
}

function toExercise(row: ExerciseRow): CatalogExercise {
  return {
    id: row.id,
    sourceId: row.source_id,
    name: row.name,
    ...(row.name_en === null ? {} : { nameEn: row.name_en }),
    aliases: row.aliases,
    bodyPart: row.body_part,
    primaryMuscle: row.primary_muscle,
    secondaryMuscles: row.secondary_muscles,
    equipment: row.equipment,
    trackingType: row.tracking_type,
    instructions: instructionsOf(row.instructions),
    isCore: row.is_core,
    status: row.status,
    ...(row.replaced_by === null ? {} : { replacedBy: row.replaced_by }),
  };
}

/** Catalogo completo (publicados y retirados: lo retirado sigue resolviendo rutinas e historial). */
export async function loadCatalog(sql: Queryable, version: number): Promise<CatalogResponse> {
  const sources = await sql<
    { id: string; name: string; license_name: string; license_url: string | null; attribution_text: string; attribution_url: string | null }[]
  >`SELECT id, name, license_name, license_url, attribution_text, attribution_url FROM catalog_sources ORDER BY id`;
  const exercises = await sql<ExerciseRow[]>`
    SELECT id, source_id, name, name_en, aliases, body_part, primary_muscle, secondary_muscles, equipment,
           tracking_type, instructions, is_core, status, replaced_by
    FROM catalog_exercises ORDER BY source_id, source_key`;
  return {
    version,
    sources: sources.map((s) => ({
      id: s.id,
      name: s.name,
      licenseName: s.license_name,
      licenseUrl: s.license_url,
      attributionText: s.attribution_text,
      attributionUrl: s.attribution_url,
    })),
    exercises: exercises.map(toExercise),
  };
}

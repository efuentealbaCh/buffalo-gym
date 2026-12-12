import type postgres from 'postgres';
import type { Sql } from '../../db/client.ts';
import type { CheckResult } from './pipeline.ts';
import { buildPlan, type ExistingExercise, type Plan } from './plan.ts';
import { buildReport, summarizePlan, type ImportSummary } from './report.ts';
import { CatalogFileError, type CatalogCandidate, type SourceAdapter } from './types.ts';

const IMPORT_LOCK_NAME = 'buffalo-gym:catalog-import';

interface ExistingRow {
  id: string;
  sourceKey: string;
  name: string;
  nameEn: string | null;
  aliases: string[];
  bodyPart: ExistingExercise['bodyPart'];
  primaryMuscle: ExistingExercise['primaryMuscle'];
  secondaryMuscles: ExistingExercise['secondaryMuscles'];
  equipment: ExistingExercise['equipment'];
  trackingType: ExistingExercise['trackingType'];
  isCore: boolean;
  instructions: string[];
  textReviewed: boolean;
  status: ExistingExercise['status'];
  replacedBy: string | null;
}

async function loadExisting(sql: Sql | postgres.TransactionSql, sourceId: string): Promise<ExistingExercise[]> {
  return sql<ExistingRow[]>`
    SELECT id, source_key AS "sourceKey", name, name_en AS "nameEn", aliases, body_part AS "bodyPart",
           primary_muscle AS "primaryMuscle", secondary_muscles AS "secondaryMuscles", equipment,
           tracking_type AS "trackingType", is_core AS "isCore", instructions, text_reviewed AS "textReviewed",
           status, replaced_by AS "replacedBy"
    FROM catalog_exercises WHERE source_id = ${sourceId} ORDER BY source_key`;
}

/** Candidatos publicados que habria despues de aplicar el plan (para el informe de la simulacion). */
function publishedAfter(existing: readonly ExistingExercise[], plan: Plan, candidates: readonly CatalogCandidate[]): number {
  const keys = new Set(candidates.map((c) => c.sourceKey));
  const retired = new Set(plan.retires.map((r) => r.sourceKey));
  const stillPublished = existing.filter((e) => e.status === 'published' && !retired.has(e.sourceKey) && !keys.has(e.sourceKey)).length;
  return keys.size + stillPublished;
}

export interface ImportResult {
  summary: ImportSummary;
  report: ReturnType<typeof buildReport>;
}

/**
 * Aplica la carga. Una sola transaccion con candado advisory (dos cargas a la vez se serializan):
 * upsert de `catalog_sources`, plan contra la base, nueva `catalog_versions` solo si hay cambios
 * (una carga repetida no cambia la version del catalogo) y upsert por `(source_id, source_key)`.
 * Solo escribe tablas del catalogo: nunca toca datos de usuarios (CAT-07).
 */
export async function importCatalog(
  sql: Sql,
  adapter: SourceAdapter,
  check: CheckResult,
  options: { dryRun?: boolean; now?: Date } = {},
): Promise<ImportResult> {
  const now = options.now ?? new Date();
  if (check.candidates.length === 0) {
    throw new CatalogFileError('La fuente no tiene ninguna fila valida; no se importa nada');
  }
  const canRetire = check.rejected.length === 0;

  if (options.dryRun) {
    const existing = await loadExisting(sql, adapter.id);
    const plan = buildPlan(existing, check.candidates, check.replacements, canRetire);
    const summary = summarizePlan(plan, { dryRun: true, versionId: null, publishedAfter: publishedAfter(existing, plan, check.candidates) });
    return { summary, report: buildReport(check, summary, now) };
  }

  return sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(hashtextextended(${IMPORT_LOCK_NAME}, 0))`;
    const meta = adapter.meta;
    await tx`
      INSERT INTO catalog_sources (id, name, license_name, license_url, attribution_text, attribution_url, redistributable, last_imported_at)
      VALUES (${adapter.id}, ${meta.name}, ${meta.licenseName}, ${meta.licenseUrl}, ${meta.attributionText}, ${meta.attributionUrl}, ${meta.redistributable}, ${now})
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name, license_name = EXCLUDED.license_name, license_url = EXCLUDED.license_url,
        attribution_text = EXCLUDED.attribution_text, attribution_url = EXCLUDED.attribution_url,
        redistributable = EXCLUDED.redistributable, last_imported_at = EXCLUDED.last_imported_at`;

    const existing = await loadExisting(tx, adapter.id);
    const plan = buildPlan(existing, check.candidates, check.replacements, canRetire);

    let versionId: number | null = null;
    if (plan.changed) {
      const preliminary = buildReport(check, summarizePlan(plan, { dryRun: false, versionId: null, publishedAfter: publishedAfter(existing, plan, check.candidates) }), now);
      const [row] = await tx<{ id: number }[]>`
        INSERT INTO catalog_versions (source_id, report) VALUES (${adapter.id}, ${tx.json(JSON.parse(JSON.stringify(preliminary)))})
        RETURNING id`;
      versionId = row?.id ?? null;
    }

    const idByKey = new Map(existing.map((e) => [e.sourceKey, e.id]));
    for (const c of plan.inserts) {
      const [row] = await tx<{ id: string }[]>`
        INSERT INTO catalog_exercises
          (source_id, source_key, name, name_en, aliases, body_part, primary_muscle, secondary_muscles, equipment,
           tracking_type, is_core, instructions, text_reviewed, version_id)
        VALUES (${adapter.id}, ${c.sourceKey}, ${c.name}, ${c.nameEn}, ${c.aliases}, ${c.bodyPart}, ${c.primaryMuscle},
                ${c.secondaryMuscles}, ${c.equipment}, ${c.trackingType}, ${c.isCore}, ${c.instructions}, ${c.textReviewed}, ${versionId})
        RETURNING id`;
      if (row) idByKey.set(c.sourceKey, row.id);
    }
    for (const { id, candidate: c } of plan.updates) {
      await tx`
        UPDATE catalog_exercises SET
          name = ${c.name}, name_en = ${c.nameEn}, aliases = ${c.aliases}, body_part = ${c.bodyPart},
          primary_muscle = ${c.primaryMuscle}, secondary_muscles = ${c.secondaryMuscles}, equipment = ${c.equipment},
          tracking_type = ${c.trackingType}, is_core = ${c.isCore}, instructions = ${c.instructions}, text_reviewed = ${c.textReviewed},
          status = 'published', replaced_by = NULL, version_id = ${versionId}, updated_at = ${now}
        WHERE id = ${id}`;
    }
    for (const r of plan.retires) {
      const replacedBy = r.replacedByKey === null ? null : (idByKey.get(r.replacedByKey) ?? null);
      await tx`
        UPDATE catalog_exercises SET status = 'retired', replaced_by = ${replacedBy}, version_id = ${versionId}, updated_at = ${now}
        WHERE id = ${r.id}`;
    }

    const [count] = await tx<{ n: number }[]>`
      SELECT count(*)::int AS n FROM catalog_exercises WHERE source_id = ${adapter.id} AND status = 'published'`;
    const summary = summarizePlan(plan, { dryRun: false, versionId, publishedAfter: count?.n ?? null });
    return { summary, report: buildReport(check, summary, now) };
  });
}

import type { Sql } from '../db/client.ts';
import { coverageByBodyPart, englishOnlyWarnings, type CoverageRow, type ExerciseView } from './core/analysis.ts';
import { CAT_01_MINIMUM, type RuleResult } from './core/pipeline.ts';
import { catalogExerciseInput } from './core/validate.ts';

export interface DbValidation {
  published: number;
  retired: number;
  coverage: CoverageRow[];
  englishOnly: { row: number | undefined; name: string }[];
  rules: RuleResult[];
  ok: boolean;
}

interface StoredRow {
  sourceKey: string;
  name: string;
  nameEn: string | null;
  aliases: string[];
  bodyPart: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string[];
  trackingType: string;
  isCore: boolean;
  instructions: string[];
  textReviewed: boolean;
  licenseName: string | null;
  attributionText: string | null;
}

/** `catalog:validate`: mide CAT-01, CAT-04, CAT-05 y CAT-06 sobre la base (CA-40). CAT-03 es fase 2. */
export async function validateCatalogInDb(sql: Sql, minPublishable = CAT_01_MINIMUM): Promise<DbValidation> {
  const rows = await sql<StoredRow[]>`
    SELECT e.source_key AS "sourceKey", e.name, e.name_en AS "nameEn", e.aliases, e.body_part AS "bodyPart",
           e.primary_muscle AS "primaryMuscle", e.secondary_muscles AS "secondaryMuscles", e.equipment,
           e.tracking_type AS "trackingType", e.is_core AS "isCore", e.instructions, e.text_reviewed AS "textReviewed",
           s.license_name AS "licenseName", s.attribution_text AS "attributionText"
    FROM catalog_exercises e LEFT JOIN catalog_sources s ON s.id = e.source_id
    WHERE e.status = 'published' ORDER BY e.source_key`;
  const [retired] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM catalog_exercises WHERE status = 'retired'`;

  const invalid = rows.filter((r) => !catalogExerciseInput.safeParse({ ...r, nameEn: r.nameEn ?? '' }).success);
  const withoutLicense = rows.filter((r) => (r.licenseName ?? '').trim() === '' || (r.attributionText ?? '').trim() === '');

  const views: ExerciseView[] = rows
    .filter((r) => !invalid.includes(r))
    .map((r) => ({ name: r.name, nameEn: r.nameEn ?? '', bodyPart: r.bodyPart as ExerciseView['bodyPart'], equipment: r.equipment as ExerciseView['equipment'] }));
  const coverage = coverageByBodyPart(views);
  const englishOnly = englishOnlyWarnings(views);
  const gaps = coverage.filter((c) => c.missing.length > 0);

  const rules: RuleResult[] = [
    {
      id: 'CAT-01',
      status: rows.length >= minPublishable && invalid.length === 0 ? 'pass' : 'fail',
      detail: `${rows.length} publicables (minimo ${minPublishable}), ${invalid.length} con campos invalidos`,
    },
    { id: 'CAT-03', status: 'phase2', detail: 'imagenes por ejercicio: fase 2 (no cuenta como fallo)' },
    {
      id: 'CAT-04',
      status: 'pass',
      detail: gaps.length === 0 ? 'todos los grupos tienen peso corporal y mancuernas' : `excepciones: ${gaps.map((g) => `${g.bodyPart} sin ${g.missing.join(' ni ')}`).join('; ')}`,
    },
    { id: 'CAT-05', status: 'pass', detail: `${englishOnly.length} nombres que parecen solo en ingles (advertencia, a revision)` },
    {
      id: 'CAT-06',
      status: withoutLicense.length === 0 ? 'pass' : 'fail',
      detail: withoutLicense.length === 0 ? 'todo ejercicio tiene fuente con licencia y atribucion' : `${withoutLicense.length} ejercicios sin fuente o licencia`,
    },
  ];
  return { published: rows.length, retired: retired?.n ?? 0, coverage, englishOnly, rules, ok: rules.every((r) => r.status !== 'fail') };
}

export function formatDbValidation(v: DbValidation): string {
  const label = { pass: 'OK', fail: 'FALLA', phase2: 'fase 2', info: 'info' } as const;
  return [
    `Catalogo en la base: ${v.published} publicados, ${v.retired} retirados`,
    'Reglas CAT:',
    ...v.rules.map((r) => `  ${r.id} [${label[r.status]}] ${r.detail}`),
  ].join('\n');
}

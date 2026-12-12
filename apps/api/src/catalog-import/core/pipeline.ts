import { isAbsolute, relative, resolve } from 'node:path';
import { exerciseMap, MAP_REGIONS, MUSCLE_MAP, MUSCLES, type MuscleMapEntry } from '@app/shared';
import { coverageByBodyPart, englishOnlyWarnings, findSuspects, type CoverageRow, type Suspect } from './analysis.ts';
import {
  applyOverrides, checkReplacements, OVERRIDES_FILE, OVERRIDES_HEADER, readOptionalCsv, REPLACEMENTS_FILE,
  REPLACEMENTS_HEADER, type Replacement,
} from './overrides.ts';
import { isMapError, CatalogFileError, type CatalogCandidate, type MapError, type SourceAdapter } from './types.ts';
import { applyTechnique, TECHNIQUE_FILE, TECHNIQUE_HEADER } from './technique.ts';
import { validateCandidates } from './validate.ts';
import { buildMuscleMapReport, type MuscleMapReport } from './visual-report.ts';

/** CAT-01: los 285 de la lista propia deben quedar publicables (se puede ampliar despues). */
export const CAT_01_MINIMUM = 285;

/** CA-102: pasa a `true` en el paso 13, al cargar los consejos revisados del nucleo. */
export const TECHNIQUE_REQUIRED_FOR_CORE = false;

export type RuleStatus = 'pass' | 'fail' | 'phase2' | 'info';
export interface RuleResult {
  id: 'CAT-01' | 'CAT-03' | 'CAT-04' | 'CAT-05' | 'CAT-06' | 'CAT-08' | 'CA-91' | 'CA-92' | 'CA-102';
  status: RuleStatus;
  detail: string;
}

export interface CheckOptions {
  adapter: SourceAdapter;
  sourcePath: string;
  overridesPath?: string;
  techniquePath?: string;
  /** Por defecto `TECHNIQUE_REQUIRED_FOR_CORE`. */
  techniqueRequiredForCore?: boolean;
  replacementsPath?: string;
  /** Raiz del repositorio, para la regla de fuentes no redistribuibles. */
  repoRoot?: string;
  minPublishable?: number;
}

export interface TechniqueReport {
  rowsRead: number;
  /** `revisado=si` y validas. */
  published: number;
  /** `revisado=no`. */
  pendingReview: number;
  /** `revisado=no` que incumplen CA-98. */
  draftWarnings: MapError[];
  /** Nombres del nucleo sin consejos publicados. */
  core: { total: number; withTips: number; missing: string[] };
  /** published / total * 100, con 1 decimal. */
  coveragePct: number;
  /** CA-99: todo sale de catalog/own (Apache-2.0). */
  provenance: 'own';
}

export interface CheckResult {
  sourceId: string;
  rowsRead: number;
  candidates: CatalogCandidate[];
  rejected: MapError[];
  replacements: Replacement[];
  englishOnly: { row: number | undefined; name: string }[];
  suspects: { timeOrDistance: Suspect[]; repsOnly: Suspect[] };
  coverage: CoverageRow[];
  rules: RuleResult[];
  muscleMap: MuscleMapReport;
  technique: TechniqueReport;
  /** `true` si no hay rechazos y las reglas obligatorias (CAT-01, CAT-06, CAT-08) pasan. */
  ok: boolean;
}

/** Una fuente no redistribuible solo se lee de `data/` (ignorado por git) o de fuera del repositorio. */
export function assertReadablePath(adapter: SourceAdapter, path: string, repoRoot: string): void {
  if (adapter.meta.redistributable) return;
  const rel = relative(resolve(repoRoot), resolve(path));
  const outside = rel.startsWith('..') || isAbsolute(rel);
  const underData = rel === 'data' || rel.startsWith('data/');
  if (!outside && !underData) {
    throw new CatalogFileError(`La fuente "${adapter.id}" no es redistribuible: solo se lee desde data/ o fuera del repositorio`);
  }
}

function metaComplete(adapter: SourceAdapter): boolean {
  const m = adapter.meta;
  return [m.name, m.licenseName, m.attributionText].every((v) => v.trim() !== '');
}

/** `read -> map -> overrides -> technique -> validate`, sin base de datos (`catalog:check`). */
export async function runCheck(options: CheckOptions): Promise<CheckResult> {
  const { adapter } = options;
  const minPublishable = options.minPublishable ?? CAT_01_MINIMUM;
  if (options.repoRoot !== undefined) assertReadablePath(adapter, options.sourcePath, options.repoRoot);

  const mapped: CatalogCandidate[] = [];
  const rejected: MapError[] = [];
  let rowsRead = 0;
  for await (const raw of adapter.read(options.sourcePath)) {
    rowsRead += 1;
    const result = adapter.map(raw);
    if (isMapError(result)) rejected.push(result);
    else mapped.push(result);
  }

  const overrideRecords = options.overridesPath === undefined ? [] : await readOptionalCsv(options.overridesPath, OVERRIDES_HEADER, OVERRIDES_FILE);
  const overridden = applyOverrides(mapped, overrideRecords, adapter.fileLabel);
  rejected.push(...overridden.rejected);

  const techniqueRecords = options.techniquePath === undefined ? [] : await readOptionalCsv(options.techniquePath, TECHNIQUE_HEADER, TECHNIQUE_FILE);
  const withTechnique = applyTechnique(overridden.candidates, techniqueRecords, adapter.fileLabel);
  rejected.push(...withTechnique.rejected);

  const validated = validateCandidates(withTechnique.candidates, adapter.fileLabel);
  rejected.push(...validated.rejected);
  const candidates = validated.valid;

  const replacementRecords = options.replacementsPath === undefined ? [] : await readOptionalCsv(options.replacementsPath, REPLACEMENTS_HEADER, REPLACEMENTS_FILE);
  const checked = checkReplacements(replacementRecords, new Set(candidates.map((c) => c.sourceKey)));
  rejected.push(...checked.rejected);

  rejected.sort((a, b) => a.file.localeCompare(b.file) || a.row - b.row);

  const coverage = coverageByBodyPart(candidates);
  const englishOnly = englishOnlyWarnings(candidates);
  const muscleMap = buildMuscleMapReport(candidates);
  const technique = buildTechniqueReport(candidates, withTechnique);
  const requireCore = options.techniqueRequiredForCore ?? TECHNIQUE_REQUIRED_FOR_CORE;
  const mapCoverage = checkMuscleMapCoverage(candidates);
  const gaps = coverage.filter((c) => c.missing.length > 0);
  const rules: RuleResult[] = [
    {
      id: 'CAT-01',
      status: candidates.length >= minPublishable ? 'pass' : 'fail',
      detail: `${candidates.length} publicables (minimo ${minPublishable})`,
    },
    { id: 'CAT-03', status: 'phase2', detail: 'imagenes por ejercicio: fase 2 (en el MVP, mapa muscular propio, ver CA-92)' },
    {
      id: 'CAT-04',
      status: 'pass',
      detail: gaps.length === 0 ? 'todos los grupos tienen peso corporal y mancuernas' : `excepciones: ${gaps.map((g) => `${g.bodyPart} sin ${g.missing.join(' ni ')}`).join('; ')}`,
    },
    { id: 'CAT-05', status: 'pass', detail: `${englishOnly.length} nombres que parecen solo en ingles (advertencia, a revision)` },
    {
      id: 'CAT-06',
      status: metaComplete(adapter) ? 'pass' : 'fail',
      detail: metaComplete(adapter) ? `fuente "${adapter.id}" con licencia ${adapter.meta.licenseName}` : 'la fuente no declara nombre, licencia o atribucion',
    },
    { id: 'CAT-08', status: rejected.length === 0 ? 'pass' : 'fail', detail: `${rejected.length} filas rechazadas` },
    mapCoverage.codes,
    {
      id: 'CA-92',
      status: mapCoverage.drawErrors === 0 ? 'info' : 'fail',
      detail: mapCoverage.drawErrors === 0
        ? `${muscleMap.highlighted} con mapa resaltado, ${muscleMap.notDrawable} no dibujables, ${muscleMap.withoutSecondaries} sin secundarios, ${muscleMap.deepPrimary} con principal profundo`
        : `${mapCoverage.drawErrors} ejercicios para los que no se pudo calcular el mapa`,
    },
    {
      id: 'CA-102',
      status: requireCore && technique.core.missing.length > 0 ? 'fail' : 'info',
      detail: `nucleo ${technique.core.withTips}/${technique.core.total} con consejos; cobertura ${decimal(technique.coveragePct)} % de ${candidates.length}`,
    },
  ];

  return {
    sourceId: adapter.id,
    rowsRead,
    candidates,
    rejected,
    replacements: checked.replacements,
    englishOnly,
    suspects: findSuspects(candidates),
    coverage,
    rules,
    muscleMap,
    technique,
    ok: rules.every((r) => r.status !== 'fail'),
  };
}


/** Numero con coma decimal (es-CL), un decimal. */
export function decimal(value: number): string {
  return value.toFixed(1).replace('.', ',');
}

function buildTechniqueReport(candidates: readonly CatalogCandidate[], applied: ReturnType<typeof applyTechnique>): TechniqueReport {
  const published = candidates.filter((c) => c.instructions.length > 0).length;
  const core = candidates.filter((c) => c.isCore);
  const withTips = core.filter((c) => c.instructions.length > 0).length;
  return {
    rowsRead: applied.stats.rowsRead,
    published,
    pendingReview: applied.stats.pendingReview,
    draftWarnings: applied.warnings,
    core: { total: core.length, withTips, missing: core.filter((c) => c.instructions.length === 0).map((c) => c.name) },
    coveragePct: candidates.length === 0 ? 0 : Math.round((published / candidates.length) * 1000) / 10,
    provenance: 'own',
  };
}

/** CA-91 (cada codigo con entrada y regiones validas) y cuantos ejercicios no se pudieron calcular (CA-92). */
function checkMuscleMapCoverage(candidates: readonly CatalogCandidate[]): { codes: RuleResult; drawErrors: number } {
  const known = MUSCLE_MAP as Partial<Record<string, MuscleMapEntry>>;
  const problems: string[] = [];
  for (const { code } of MUSCLES) {
    const entry = known[code];
    if (entry === undefined) {
      problems.push(`${code} sin entrada`);
    } else if (entry.kind === 'regions') {
      for (const r of entry.front) if (!(MAP_REGIONS.front as readonly string[]).includes(r)) problems.push(`${code}: region ${r} no existe`);
      for (const r of entry.back) if (!(MAP_REGIONS.back as readonly string[]).includes(r)) problems.push(`${code}: region ${r} no existe`);
    }
  }
  let drawErrors = 0;
  for (const c of candidates) {
    try {
      exerciseMap(c.primaryMuscle, c.secondaryMuscles);
    } catch {
      drawErrors += 1;
    }
  }
  return {
    drawErrors,
    codes: {
      id: 'CA-91',
      status: problems.length === 0 ? 'pass' : 'fail',
      detail: problems.length === 0 ? `${MUSCLES.length} de ${MUSCLES.length} codigos con region o no dibujables` : problems.join('; '),
    },
  };
}

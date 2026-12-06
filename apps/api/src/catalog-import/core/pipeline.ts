import { isAbsolute, relative, resolve } from 'node:path';
import { coverageByBodyPart, englishOnlyWarnings, findSuspects, type CoverageRow, type Suspect } from './analysis.ts';
import {
  applyOverrides, checkReplacements, OVERRIDES_FILE, OVERRIDES_HEADER, readOptionalCsv, REPLACEMENTS_FILE,
  REPLACEMENTS_HEADER, type Replacement,
} from './overrides.ts';
import { isMapError, CatalogFileError, type CatalogCandidate, type MapError, type SourceAdapter } from './types.ts';
import { validateCandidates } from './validate.ts';

/** CAT-01: los 285 de la lista propia deben quedar publicables (se puede ampliar despues). */
export const CAT_01_MINIMUM = 285;

export type RuleStatus = 'pass' | 'fail' | 'phase2';
export interface RuleResult {
  id: 'CAT-01' | 'CAT-03' | 'CAT-04' | 'CAT-05' | 'CAT-06' | 'CAT-08';
  status: RuleStatus;
  detail: string;
}

export interface CheckOptions {
  adapter: SourceAdapter;
  sourcePath: string;
  overridesPath?: string;
  replacementsPath?: string;
  /** Raiz del repositorio, para la regla de fuentes no redistribuibles. */
  repoRoot?: string;
  minPublishable?: number;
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

/** `read -> map -> overrides -> validate`, sin base de datos (`catalog:check`). */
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

  const validated = validateCandidates(overridden.candidates, adapter.fileLabel);
  rejected.push(...validated.rejected);
  const candidates = validated.valid;

  const replacementRecords = options.replacementsPath === undefined ? [] : await readOptionalCsv(options.replacementsPath, REPLACEMENTS_HEADER, REPLACEMENTS_FILE);
  const checked = checkReplacements(replacementRecords, new Set(candidates.map((c) => c.sourceKey)));
  rejected.push(...checked.rejected);

  rejected.sort((a, b) => a.file.localeCompare(b.file) || a.row - b.row);

  const coverage = coverageByBodyPart(candidates);
  const englishOnly = englishOnlyWarnings(candidates);
  const gaps = coverage.filter((c) => c.missing.length > 0);
  const rules: RuleResult[] = [
    {
      id: 'CAT-01',
      status: candidates.length >= minPublishable ? 'pass' : 'fail',
      detail: `${candidates.length} publicables (minimo ${minPublishable})`,
    },
    { id: 'CAT-03', status: 'phase2', detail: 'imagenes por ejercicio: fase 2 (en el MVP, ilustracion generica por parte del cuerpo)' },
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
    ok: rules.every((r) => r.status !== 'fail'),
  };
}


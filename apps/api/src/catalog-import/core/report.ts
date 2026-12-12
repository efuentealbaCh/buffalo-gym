import { decimal, type CheckResult } from './pipeline.ts';
import type { Plan } from './plan.ts';

export interface ImportSummary {
  dryRun: boolean;
  versionId: number | null;
  inserted: number;
  updated: number;
  retired: number;
  unchanged: number;
  retirementSkipped: boolean;
  /** Publicados de esta fuente en la base despues de la carga (o los que habria). */
  publishedAfter: number | null;
}

export function summarizePlan(plan: Plan, extra: { dryRun: boolean; versionId: number | null; publishedAfter: number | null }): ImportSummary {
  return {
    dryRun: extra.dryRun,
    versionId: extra.versionId,
    inserted: plan.inserts.length,
    updated: plan.updates.length,
    retired: plan.retires.length,
    unchanged: plan.unchanged,
    retirementSkipped: plan.retirementSkipped,
    publishedAfter: extra.publishedAfter,
  };
}

/** Informe en JSON (`data/reports/<fecha>-<fuente>.json` y `catalog_versions.report`). */
export function buildReport(check: CheckResult, summary: ImportSummary | null, generatedAt: Date) {
  return {
    source: check.sourceId,
    generatedAt: generatedAt.toISOString(),
    rowsRead: check.rowsRead,
    valid: check.candidates.length,
    rejected: check.rejected,
    rules: check.rules,
    warnings: { englishOnly: check.englishOnly },
    review: { timeOrDistance: check.suspects.timeOrDistance, repsOnly: check.suspects.repsOnly },
    coverage: check.coverage,
    muscleMap: check.muscleMap,
    technique: check.technique,
    import: summary,
  };
}

const STATUS_LABEL = { pass: 'OK', fail: 'FALLA', phase2: 'fase 2', info: 'info' } as const;

function list<T>(title: string, items: readonly T[], line: (item: T) => string, limit = 100): string[] {
  if (items.length === 0) return [];
  const shown = items.slice(0, limit).map(line);
  if (items.length > limit) shown.push(`  ... y ${items.length - limit} mas (ver el informe JSON)`);
  return [`${title} (${items.length}):`, ...shown];
}

/** Texto para la consola: resumen, rechazos con fila y campo, reglas CAT y listas de revision. */
export function formatConsole(check: CheckResult, summary: ImportSummary | null): string {
  const lines: string[] = [
    `Fuente: ${check.sourceId} | filas leidas: ${check.rowsRead} | validas: ${check.candidates.length} | rechazadas: ${check.rejected.length}`,
  ];
  lines.push(
    ...list('Rechazadas', check.rejected, (r) => `  ${r.file} fila ${r.row}${r.field ? ` campo ${r.field}` : ''}${r.value !== undefined ? ` valor "${r.value}"` : ''}: ${r.message}`),
  );
  lines.push('Reglas CAT:', ...check.rules.map((r) => `  ${r.id} [${STATUS_LABEL[r.status]}] ${r.detail}`));
  const m = check.muscleMap;
  lines.push(
    `Mapa muscular (CA-92): ${m.total} ejercicios | con mapa resaltado ${m.highlighted} | no dibujables ${m.notDrawable} | sin secundarios ${m.withoutSecondaries} | principal profundo ${m.deepPrimary}`,
  );
  lines.push(...list('Revisar mapa', m.review, (r) => `  fila ${r.row}: ${r.name} (${r.reasons.join(', ')})`, 60));
  const t = check.technique;
  lines.push(
    `Consejos (CA-102): publicados ${t.published} | por revisar ${t.pendingReview} | nucleo ${t.core.withTips}/${t.core.total} | cobertura ${decimal(t.coveragePct)} % | procedencia: propia`,
  );
  lines.push(
    ...list('Aviso: consejos sin revisar que no cumplen CA-98', t.draftWarnings, (w) => `  ${w.file} fila ${w.row}${w.field ? ` campo ${w.field}` : ''}: ${w.message}`, 60),
  );
  lines.push(...list('Aviso CAT-05, nombres que parecen solo en ingles', check.englishOnly, (w) => `  fila ${w.row}: ${w.name}`, 30));
  lines.push(
    ...list('Revisar: posibles ejercicios de tiempo o distancia (pasalos a overrides.csv)', check.suspects.timeOrDistance, (s) => `  fila ${s.row}: ${s.name} (${s.reasons.join('; ')})`, 60),
  );
  lines.push(
    ...list('Revisar: posibles ejercicios de solo reps (pasalos a overrides.csv)', check.suspects.repsOnly, (s) => `  fila ${s.row}: ${s.name}`, 60),
  );
  if (summary) {
    lines.push(
      `${summary.dryRun ? 'Simulacion (no se escribio nada)' : 'Importacion aplicada'}: nuevos ${summary.inserted}, actualizados ${summary.updated}, retirados ${summary.retired}, sin cambios ${summary.unchanged}` +
        (summary.versionId === null ? ', sin version nueva' : `, version ${summary.versionId}`),
    );
    if (summary.retirementSkipped) lines.push('Aviso: hubo filas rechazadas, asi que no se retiro ningun ejercicio ausente.');
    if (summary.publishedAfter !== null) lines.push(`Publicados de la fuente en la base: ${summary.publishedAfter}`);
  }
  return lines.join('\n');
}

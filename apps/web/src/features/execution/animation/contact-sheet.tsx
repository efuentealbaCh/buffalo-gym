/**
 * Hojas de contacto de las animaciones propias (herramienta de revisión visual, no se importa desde la app).
 * Dibuja cada ejercicio en 4 instantes de su ciclo con el mismo render real (`buildLayers` + `FigureSvg`) y la hoja de estilos
 * de la app. La llama `scripts/animation-contact-sheet.ts`, que la carga con Vite y hace la captura PNG con Playwright.
 */
import {
  type AnimationLibrary,
  type Muscle,
  type ResolvedAnimation,
  exerciseMap,
  frameAt,
  indexAnimations,
  mapCsvMuscle,
} from '@app/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { FigureSvg } from './FigureSvg.tsx';
import { buildLayers, cameraFor, drawFrameAt, figureMuscles } from './figure.ts';

/** Fracciones del ciclo que se muestran en cada fila. */
export const CONTACT_SHEET_PHASES = [0, 0.25, 0.5, 0.75] as const;
/** Fase que se repite en tema claro al final de la fila. */
const LIGHT_PHASE = 0.5;
/**
 * Ejercicios que se añaden al primero de cada patrón para ver el equipo: barra, mancuerna con banco, máquina de palanca y polea.
 * Nombres de `patterns/*.json`; los que no existan se omiten.
 */
export const DEFAULT_EXTRAS: readonly ContactSheetExtra[] = [
  { nameEn: 'Barbell hip thrust', reason: 'barra y cajón' },
  { nameEn: 'Dumbbell bench press', reason: 'mancuernas y banco' },
  { nameEn: 'Machine chest press', reason: 'máquina de palanca' },
  { nameEn: 'Cable fly', reason: 'poleas y cables' },
];

export interface ContactSheetExtra {
  nameEn: string;
  reason: string;
}
export interface ContactSheetEntry {
  anim: ResolvedAnimation;
  /** `null` si es el primer ejercicio de su patrón; si no, por qué se añadió. */
  reason: string | null;
}
export interface ContactSheetGroup {
  file: string;
  entries: ContactSheetEntry[];
}
export interface SampleMuscles {
  primary: Muscle;
  secondary: readonly Muscle[];
}

/** El primer ejercicio de cada patrón y después los extras que existan y aún no estén. Borradores incluidos. */
export function contactSheetEntries(library: AnimationLibrary, opts: { extras?: readonly ContactSheetExtra[] } = {}): ContactSheetEntry[] {
  const all = indexAnimations(library, { includeDraft: true });
  const entries: ContactSheetEntry[] = [];
  const taken = new Set<string>();
  for (const pattern of library) {
    const anim = pattern.exercises.map((e) => all.get(e.nameEn)).find((a) => a !== undefined && a.patternId === pattern.id);
    if (!anim) continue;
    entries.push({ anim, reason: null });
    taken.add(anim.nameEn);
  }
  for (const extra of opts.extras ?? DEFAULT_EXTRAS) {
    const anim = all.get(extra.nameEn);
    if (!anim || taken.has(anim.nameEn)) continue;
    entries.push({ anim, reason: extra.reason });
    taken.add(anim.nameEn);
  }
  return entries;
}

/** Filas repartidas en hojas de `size` filas, en orden. */
export function contactSheetGroups(entries: readonly ContactSheetEntry[], size: number): ContactSheetGroup[] {
  const groups: ContactSheetGroup[] = [];
  for (let i = 0; i < entries.length; i += size) {
    groups.push({ file: `hoja-${String(groups.length + 1).padStart(2, '0')}.png`, entries: entries.slice(i, i + size) });
  }
  return groups;
}

function csvRows(text: string): Record<string, string>[] {
  const [head, ...lines] = text.split(/\r?\n/u).filter((l) => l.trim() !== '');
  if (!head) return [];
  const cols = head.split(';');
  return lines.map((line) => {
    const cells = line.split(';');
    return Object.fromEntries(cols.map((c, i) => [c, cells[i] ?? '']));
  });
}

/** Músculos por `nameEn` desde `catalog/own` (como los ve la app): principal de `nombres-ejercicios.csv`, secundarios de `overrides.csv`. */
export function catalogMuscles(namesCsv: string, overridesCsv: string): Map<string, SampleMuscles> {
  const secondary = new Map<string, Muscle[]>();
  for (const row of csvRows(overridesCsv)) {
    const list = (row.musculos_secundarios ?? '').split('|').map((m) => mapCsvMuscle(m)).filter((m): m is Muscle => m !== undefined);
    secondary.set(row.nombre_en ?? '', list);
  }
  const out = new Map<string, SampleMuscles>();
  for (const row of csvRows(namesCsv)) {
    const name = row.nombre_en ?? '';
    const primary = mapCsvMuscle(row.musculo_principal ?? '');
    if (name && primary) out.set(name, { primary, secondary: (secondary.get(name) ?? []).filter((m) => m !== primary) });
  }
  return out;
}

const pct = (phase: number) => `${Math.round(phase * 100)} %`;
const reasonLabel = (reason: string | null) => reason ?? 'primer ejercicio del patrón';

function Cell({ anim, phase, hatchId, muscles }: { anim: ResolvedAnimation; phase: number; hatchId: string; muscles: SampleMuscles | undefined }) {
  const camera = cameraFor(anim);
  const sample = frameAt(anim, anim.cycleMs * phase);
  const regions = muscles ? figureMuscles(exerciseMap(muscles.primary, muscles.secondary)) : [];
  return (
    <figure className="cs-cell">
      <div className="cs-stage">
        <FigureSvg camera={camera} layers={buildLayers(anim, drawFrameAt(anim, anim.cycleMs * phase), regions, camera.rim)} hatchId={hatchId} />
      </div>
      <figcaption>
        {pct(phase)} · {sample.phase}
      </figcaption>
    </figure>
  );
}

/** Hoja de estilos propia de la hoja de contacto (la figura usa solo la de la app). */
const SHEET_CSS = `
body{margin:0;padding:16px;background:var(--bg);color:var(--text);font:13px/1.3 system-ui,sans-serif}
h1{font-size:18px;margin:0 0 12px}
.cs-row{margin:0 0 14px}
.cs-row h2{font-size:14px;margin:0 0 4px}
.cs-row h2 small{font-weight:400;color:var(--muted)}
.cs-cells{display:flex;gap:8px}
.cs-dark,.cs-light{display:flex;gap:8px;padding:6px;border-radius:8px;background:var(--bg)}
.cs-light{--an-line:var(--border);--an-arrow:var(--text);color:var(--text)}
.cs-cell{margin:0;width:200px}
.cs-stage{width:200px;height:200px;background:var(--surface);border-radius:6px;overflow:hidden}
.cs-stage .an{display:block;width:100%;height:100%}
.cs-cell figcaption{font-size:12px;color:var(--muted);text-align:center;margin-top:2px}
`;

/** Documento HTML completo de una hoja: una fila por ejercicio, 4 fases en oscuro y la del 50 % en claro. */
export function renderContactSheet({ title, entries, css, muscles }: { title: string; entries: readonly ContactSheetEntry[]; css: string; muscles: ReadonlyMap<string, SampleMuscles> }): string {
  const body = renderToStaticMarkup(
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <title>{title}</title>
        <style dangerouslySetInnerHTML={{ __html: `${css}\n${SHEET_CSS}` }} />
      </head>
      <body>
        <h1>{title}</h1>
        {entries.map(({ anim, reason }, row) => (
          <section className="cs-row" key={anim.nameEn} data-row={anim.nameEn}>
            <h2>
              {anim.patternId} · {anim.nameEn}{' '}
              <small>
                ({anim.setup}, {anim.view}, {reasonLabel(reason)})
              </small>
            </h2>
            <div className="cs-cells">
              <div className="cs-dark">
                {CONTACT_SHEET_PHASES.map((phase, i) => (
                  <Cell key={phase} anim={anim} phase={phase} hatchId={`cs-${row}-${i}`} muscles={muscles.get(anim.nameEn)} />
                ))}
              </div>
              <div className="cs-light" data-theme="light">
                <Cell anim={anim} phase={LIGHT_PHASE} hatchId={`cs-${row}-light`} muscles={muscles.get(anim.nameEn)} />
              </div>
            </div>
          </section>
        ))}
      </body>
    </html>,
  );
  return `<!doctype html>${body}`;
}

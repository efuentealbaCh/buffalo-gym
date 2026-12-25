/**
 * Hojas de contacto PNG de las animaciones propias (ADR 0016): una fila por ejercicio con 4 instantes del ciclo en tema oscuro
 * y uno en claro, dibujados con el render real (`contact-sheet.tsx` → `FigureSvg`/`figure.ts`) y la hoja de estilos de la app.
 * Sin servidor: Vite carga el módulo TSX en modo middleware (sin puerto) y Chromium de Playwright captura cada hoja con `setContent`.
 *
 * Uso: `pnpm --filter @app/web animations:sheet [carpeta]` (por defecto docs/ux/animaciones/antes-despues/despues; `antes/` se rechaza).
 * Requiere `pnpm --filter @app/shared build` y el Chromium de Playwright instalado.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type AnimationLibrary, animationLibrarySchema } from '@app/shared';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { sheetOutDir } from './animation-sheet-dir.ts';

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(webRoot, '../..');
const ROWS_PER_SHEET = 4;

interface Group {
  file: string;
  entries: { anim: { patternId: string; nameEn: string }; reason: string | null }[];
}
interface SheetModule {
  contactSheetEntries(library: AnimationLibrary): Group['entries'];
  contactSheetGroups(entries: Group['entries'], size: number): Group[];
  catalogMuscles(namesCsv: string, overridesCsv: string): Map<string, unknown>;
  renderContactSheet(input: { title: string; entries: Group['entries']; css: string; muscles: Map<string, unknown> }): string;
}

const read = (...parts: string[]) => readFileSync(path.join(...parts), 'utf8');

async function main(): Promise<void> {
  const outDir = sheetOutDir(repoRoot, process.argv[2]);
  const patternsDir = path.join(webRoot, 'src/assets/exercise-animation/patterns');
  const library = animationLibrarySchema.parse(
    readdirSync(patternsDir)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .map((f) => JSON.parse(read(patternsDir, f)) as unknown),
  );
  // Tokens y reglas `.an-*` reales de la app (theme.css: colores Brasa; features.css: tokens --an-* y clases de la figura).
  const css = ['theme.css', 'features.css'].map((f) => read(webRoot, 'src/styles', f)).join('\n');

  const vite = await createServer({ root: webRoot, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  const browser = await chromium.launch();
  try {
    const sheet = (await vite.ssrLoadModule('/src/features/execution/animation/contact-sheet.tsx')) as SheetModule;
    const muscles = sheet.catalogMuscles(read(repoRoot, 'catalog/own/nombres-ejercicios.csv'), read(repoRoot, 'catalog/own/overrides.csv'));
    const groups = sheet.contactSheetGroups(sheet.contactSheetEntries(library), ROWS_PER_SHEET);
    mkdirSync(outDir, { recursive: true });
    // Solo borra hojas anteriores (`hoja-NN.png`), nunca otros archivos de la carpeta.
    for (const old of readdirSync(outDir).filter((f) => /^hoja-\d+\.png$/u.test(f))) rmSync(path.join(outDir, old));
    const page = await browser.newPage({ viewport: { width: 1200, height: 600 }, deviceScaleFactor: 1 });
    for (const [i, group] of groups.entries()) {
      const title = `Hoja ${i + 1}/${groups.length}: ${group.entries.map((e) => e.anim.patternId).join(', ')}`;
      await page.setContent(sheet.renderContactSheet({ title, entries: group.entries, css, muscles }), { waitUntil: 'load' });
      const file = path.join(outDir, group.file);
      await page.screenshot({ path: file, fullPage: true, type: 'png' });
      console.log(`${path.relative(repoRoot, file)}  ${Math.round(statSync(file).size / 1024)} KB  ${group.entries.map((e) => e.anim.nameEn).join(' | ')}`);
    }
  } finally {
    await browser.close();
    await vite.close();
  }
}

await main();

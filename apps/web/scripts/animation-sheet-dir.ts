import path from 'node:path';

const BEFORE_AFTER = 'docs/ux/animaciones/antes-despues';

/** Carpeta de destino de las hojas de contacto. `antes/` es la referencia que ya no se puede regenerar: nunca se escribe. */
export function sheetOutDir(repoRoot: string, arg: string | undefined): string {
  const outDir = path.resolve(repoRoot, arg ?? `${BEFORE_AFTER}/despues`);
  const fromBefore = path.relative(path.resolve(repoRoot, BEFORE_AFTER, 'antes'), outDir);
  if (fromBefore !== '..' && !fromBefore.startsWith(`..${path.sep}`)) {
    throw new Error(`${BEFORE_AFTER}/antes/ es la referencia original y no se sobrescribe: usa otra carpeta`);
  }
  return outDir;
}

// Copia archivos que `tsc` no emite (por ejemplo los .sql de migraciones) a la carpeta de build.
// Uso (desde el paquete): node ../../infra/scripts/copy-assets.mjs <origen> <destino>
// Reemplaza el destino por completo, para que no queden archivos viejos en `dist/`.
import { cpSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';

const [from, to] = process.argv.slice(2);
if (!from || !to) {
  console.error('uso: copy-assets.mjs <origen> <destino>');
  process.exit(2);
}
if (!existsSync(from) || !statSync(from).isDirectory()) {
  console.error(`copy-assets: no existe la carpeta de origen: ${from}`);
  process.exit(1);
}
if (path.resolve(from) === path.resolve(to)) {
  console.error('copy-assets: origen y destino son la misma carpeta');
  process.exit(2);
}

rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
console.log(`copy-assets: ${readdirSync(to).length} archivo(s) ${from} -> ${to}`);

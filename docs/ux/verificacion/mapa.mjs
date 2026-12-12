// Verifica el mapa muscular (CA-91, NF-17, NF-24): peso, ids de región y cobertura de los 34 códigos.
// Uso: node docs/ux/verificacion/mapa.mjs   (sale con código 1 si algo falla). Sin dependencias.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../mapa-muscular/', import.meta.url));
const raiz = fileURLToPath(new URL('../../../', import.meta.url));
const MAX_BYTES = 40 * 1024;
let fallos = 0;
const falla = (m) => { fallos++; console.log(`FALLA ${m}`); };
const ok = (m) => console.log(`OK    ${m}`);

// 1. Peso de las dos vistas (NF-17: máximo 40 KB sin comprimir) e ids de región.
const vistas = { frontal: 'mapa-frontal.svg', posterior: 'mapa-posterior.svg' };
const ids = {};
let total = 0;
for (const [vista, archivo] of Object.entries(vistas)) {
  const bytes = statSync(dir + archivo).size;
  total += bytes;
  const texto = readFileSync(dir + archivo, 'utf8');
  ids[vista] = new Set([...texto.matchAll(/data-region="([a-z-]+)"/g)].map((m) => m[1]));
  console.log(`${archivo}: ${bytes} bytes, ${ids[vista].size} regiones`);
}
console.log(`Total: ${total} bytes (${(total / 1024).toFixed(1)} KB) de ${MAX_BYTES} permitidos`);
if (total <= MAX_BYTES) ok('peso <= 40 KB'); else falla(`peso ${total} > ${MAX_BYTES}`);

// 2. Códigos de la taxonomía.
const taxonomia = readFileSync(`${raiz}packages/shared/src/taxonomy.ts`, 'utf8');
const bloque = taxonomia.slice(taxonomia.indexOf('export const MUSCLES = ['), taxonomia.indexOf('] as const;', taxonomia.indexOf('export const MUSCLES = [')));
const codigos = [...bloque.matchAll(/\{ code: '([a-z_]+)'/g)].map((m) => m[1]);
console.log(`Códigos de MUSCLES: ${codigos.length}`);

// 3. Tabla de regiones.md.
const md = readFileSync(`${dir}regiones.md`, 'utf8');
const filas = new Map();
for (const linea of md.split('\n')) {
  const m = linea.match(/^\|\s*`([a-z_]+)`\s*\|(.*)\|\s*$/);
  if (!m) continue;
  const celdas = m[2].split('|').map((c) => c.trim());
  if (celdas.length < 5) continue;
  filas.set(m[1], { frontal: celdas[1], posterior: celdas[2], tipo: celdas[3], nota: celdas[4] });
}
const idsDe = (celda) => [...celda.matchAll(/`([a-z-]+)`/g)].map((x) => x[1]);
const usadas = { frontal: new Set(), posterior: new Set() };
const conteo = {};
for (const codigo of codigos) {
  const fila = filas.get(codigo);
  if (!fila) { falla(`${codigo}: sin fila en regiones.md`); continue; }
  conteo[fila.tipo] = (conteo[fila.tipo] ?? 0) + 1;
  if (fila.tipo === 'no dibujable') {
    if (fila.frontal !== '—' || fila.posterior !== '—') falla(`${codigo}: no dibujable pero tiene regiones`);
    if (fila.nota === '') falla(`${codigo}: no dibujable sin motivo`);
    continue;
  }
  for (const vista of ['frontal', 'posterior']) {
    const celda = fila[vista];
    const lista = celda === 'todas' ? [...ids[vista]] : idsDe(celda);
    if (celda === 'todas' && fila.tipo !== 'cuerpo completo') falla(`${codigo}: «todas» solo vale para cuerpo completo`);
    for (const id of lista) {
      if (!ids[vista].has(id)) falla(`${codigo}: la región ${id} no existe en la vista ${vista}`);
      usadas[vista].add(id);
    }
  }
  if (idsDe(fila.frontal).length + idsDe(fila.posterior).length === 0 && fila.tipo !== 'cuerpo completo') falla(`${codigo}: dibujable sin regiones`);
}
for (const codigo of filas.keys()) if (!codigos.includes(codigo)) falla(`${codigo}: está en regiones.md pero no en taxonomy.ts`);
if (codigos.length === 34 && [...filas.keys()].filter((c) => codigos.includes(c)).length === 34) ok('34 códigos cubiertos');
else falla(`cobertura: ${codigos.length} códigos en la taxonomía, ${filas.size} filas`);
console.log('Tipos:', JSON.stringify(conteo));

// 4. Regiones sin ningún código (huérfanas) y regiones sin sitio en el dibujo.
for (const vista of ['frontal', 'posterior']) {
  for (const id of ids[vista]) if (!usadas[vista].has(id)) falla(`región ${id} (${vista}) sin ningún código que la use`);
}
if (fallos === 0) ok('todas las regiones tienen al menos un código');
process.exit(fallos ? 1 : 0);

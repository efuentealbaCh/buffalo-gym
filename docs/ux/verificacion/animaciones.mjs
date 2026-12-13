// Verifica docs/ux/animaciones: poses de patrones.md dentro de LIMITES, cobertura de los 60 ejercicios núcleo, maqueta.html idéntica byte a byte
// a lo que construye herramientas/construir.mjs, plantillas de referencia (límites articulares, contacto con el suelo, encuadre, grosor, peso)
// y la tabla de plantillas (plantillas.md) contra los 285 ejercicios de docs/investigacion/consejos-tecnica.md.
// Uso: node docs/ux/verificacion/animaciones.mjs   (código 1 si algo falla). Sin dependencias.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { LIMITES, ESCENARIO, ZONAS, L, derivados, fueraDeLimites, resolver, sueloPie, encuadre, anclaDe, duracion } from '../animaciones/herramientas/rig.js';
import { EJEMPLOS } from '../animaciones/herramientas/ejemplos.js';
import { construir } from '../animaciones/herramientas/construir.mjs';

const raiz = new URL('../animaciones/', import.meta.url);
const leer = (ruta, base = raiz) => readFileSync(new URL(ruta, base), 'utf8');
let fallos = 0;
const reporta = (ok, msg) => { if (!ok) fallos++; console.log(`${ok ? 'OK   ' : 'FALLA'} ${msg}`); };
const celdas = (linea) => linea.split('|').slice(1, -1).map((s) => s.trim());

// 1. Filas de pose: | P01a | pose | tronco | hombro | codo | cadera | rodilla | tobillo | rho |  («—» = no aplica; se omite esa columna)
const COLS = ['t', 'S', 'E', 'H', 'K', 'A', 'rho'];
const patrones = leer('patrones.md');
const filas = patrones.split('\n').filter((l) => /^\|\s*P\d{2}[a-z]\s*\|/.test(l));
reporta(filas.length >= 30, `filas de pose en patrones.md: ${filas.length} (mín 30)`);
for (const fila of filas) {
  const c = celdas(fila);
  const id = c[0];
  if (c.length !== 9) { reporta(false, `${id} ${c[1]}: ${c.length} columnas (se esperan 9)`); continue; }
  c.slice(2).forEach((txt, i) => {
    if (txt === '—') return;
    const n = Number(txt.replace(',', '.'));
    if (txt === '' || Number.isNaN(n)) { reporta(false, `${id} ${c[1]}: ${COLS[i]}="${txt}" no es un número ni «—»`); return; }
    const [lo, hi] = LIMITES[COLS[i]];
    if (n < lo || n > hi) reporta(false, `${id} ${c[1]}: ${COLS[i]}=${n} fuera de [${lo}, ${hi}]`);
  });
}

// 2. Cobertura: cada ejercicio núcleo de ficha-visual-datos.md aparece en la tabla de patrones.md (salvo cardio/pendientes).
const EXENTOS = new Set([53, 57, 59, 60]);
const datos = leer('../../requisitos/ficha-visual-datos.md');
const nucleo = datos.split('\n').map((l) => l.match(/^\|\s*(\d{1,2})\s*\|/)).filter(Boolean).map((m) => Number(m[1])).filter((n) => n >= 1 && n <= 60);
const cubiertos = new Set(patrones.split('\n').map((l) => l.match(/^\|\s*(\d{1,2})\s*\|.*\bP\d{2}/)).filter(Boolean).map((m) => Number(m[1])));
const sin = [...new Set(nucleo)].filter((n) => !EXENTOS.has(n) && !cubiertos.has(n));
reporta(sin.length === 0, `ejercicios núcleo sin patrón (excepto ${[...EXENTOS].join(', ')}): ${sin.join(', ') || 'ninguno'}`);

// 3. La maqueta es exactamente lo que construye herramientas/construir.mjs (bloques de rig.js y ejemplos.js incrustados sin cambios).
reporta(construir() === leer('maqueta.html'), 'maqueta.html idéntica byte a byte a construir() (si falla: node docs/ux/animaciones/herramientas/construir.mjs)');

// 4. Plantillas de referencia.
const POSE_PROPS = ['t', 'c', 'S', 'E', 'r', 'g', 'H', 'K', 'P', 'S2', 'E2', 'r2', 'H2', 'K2', 'P2'];
for (const [clave, ej] of Object.entries(EJEMPLOS)) {
  const ids = Object.keys(ej.poses), an = anclaDe(ej);
  for (const id of ids) {
    const p = ej.poses[id];
    reporta(Object.keys(p).every((k) => POSE_PROPS.includes(k)), `${clave}/${id}: solo claves de pose conocidas`);
    const fuera = fueraDeLimites(p);
    reporta(fuera.length === 0, `${clave}/${id}: ángulos dentro de LIMITES${fuera.length ? ' (' + fuera.join('; ') + ')' : ''}`);
    const dif = sueloPie(resolver(p, an)) - ESCENARIO.suelo;
    reporta(Math.abs(dif) <= 0.1, `${clave}/${id}: pie apoyado en el suelo (diferencia ${dif.toFixed(2)} u, tolerancia 0,1)`);
  }
  reporta(ej.fases3.length === 3 && ej.fases3.every((id) => ids.includes(id)), `${clave}: vista de 3 fases con poses existentes`);
  reporta(ej.ciclo.every((s) => ids.includes(s.de) && ids.includes(s.a)), `${clave}: el ciclo solo usa poses existentes`);
  const ms = duracion(ej.ciclo);
  reporta(ms >= 1500 && ms <= 6000, `${clave}: ciclo de ${ms} ms (1500 a 6000)`);
  const regiones = [...ej.musculos.primario, ...ej.musculos.secundario];
  reporta(regiones.every((r) => ZONAS[r]), `${clave}: todas las regiones tienen forma en ZONAS (${regiones.join(', ')})`);
  const cam = encuadre(ej);
  reporta(cam.alto >= 0.75 || cam.ancho >= 0.75, `${clave}: figura y equipo ocupan ${(cam.alto * 100).toFixed(0)} % del alto útil y ${(cam.ancho * 100).toFixed(0)} % del ancho útil (mín 75 % en una de las dos dimensiones, ${ESCENARIO.util} u)`);
  reporta(cam.alto >= 0.75, `${clave}: alto de la figura >= 75 % del alto útil (${(cam.alto * 100).toFixed(0)} %)`);
  reporta(cam.grosorMin >= 14, `${clave}: grosor mínimo de miembro ${cam.grosorMin.toFixed(1)} u (mín 14 en el viewBox de 320)`);
  const bytes = Buffer.byteLength(JSON.stringify({ ancla: ej.ancla, props: ej.props, poses: ej.poses, ciclo: ej.ciclo, musculos: ej.musculos, fases3: ej.fases3, sigue: ej.sigue, flecha: ej.flecha }));
  reporta(bytes <= 3072, `${clave}: datos de la animación ${bytes} B (máx 3072; sin textos de interfaz)`);
}
reporta(Math.min(L.wBrazo, L.wAnte, L.wMano, L.wMuslo, L.wPierna, L.wPie) >= 14, 'grosor de brazos y piernas en unidades de mundo >= 14');

// 5. Tabla de plantillas (plantillas.md) frente a los 285 ejercicios del catálogo de la investigación.
const consejos = leer('../../investigacion/consejos-tecnica.md');
const catalogo = new Map(); // nombre -> id de patrón P01..P52
for (const l of consejos.split('\n').filter((x) => /^\|\s*P\d{2}\s*\|/.test(x))) {
  const c = celdas(l);
  for (const nombre of c[3].split(';').map((s) => s.trim()).filter(Boolean)) catalogo.set(nombre, c[0]);
}
reporta(catalogo.size === 285, `consejos-tecnica.md: ${catalogo.size} ejercicios distintos en la tabla patrón → ejercicios (285)`);
const plantillas = leer('plantillas.md');
const [cuerpo, excluidosTxt = ''] = plantillas.split(/^## Excluidos.*$/m);
const usados = new Map();
const ids = new Set();
let nPlantillas = 0, sumaN = 0;
for (const l of cuerpo.split('\n').filter((x) => /^\|\s*\d+\s*\|\s*`[a-z-]+`/.test(x))) {
  const c = celdas(l);
  nPlantillas++;
  c[1] = c[1].match(/`([a-z-]+)`/)[1]; // «`curl` (referencia)» -> curl
  ids.add(c[1]);
  const lista = c[5].split(';').map((s) => s.trim()).filter(Boolean);
  sumaN += lista.length;
  reporta(Number(c[4]) === lista.length, `plantilla ${c[1]}: n=${c[4]} coincide con ${lista.length} ejercicios`);
  for (const nombre of lista) {
    if (usados.has(nombre)) reporta(false, `«${nombre}» repetido en ${usados.get(nombre)} y ${c[1]}`);
    usados.set(nombre, c[1]);
    if (!catalogo.has(nombre)) reporta(false, `«${nombre}» (plantilla ${c[1]}) no está en consejos-tecnica.md`);
    else if (/^P(49|5[0-2])$/.test(catalogo.get(nombre))) reporta(false, `«${nombre}» es cardio o movilidad (${catalogo.get(nombre)}) y no puede tener plantilla`);
  }
}
reporta(nPlantillas >= 25 && nPlantillas <= 32 && ids.size === nPlantillas, `plantillas: ${nPlantillas} con id único (25 a 32)`);
const excluidos = new Map();
for (const l of excluidosTxt.split('\n').filter((x) => /^\|/.test(x) && !/^\|\s*(Motivo|---)/.test(x))) {
  const c = celdas(l);
  for (const nombre of (c[2] ?? '').split(';').map((s) => s.trim()).filter(Boolean)) excluidos.set(nombre, c[0]);
}
const sinClasificar = [...catalogo.keys()].filter((n) => !usados.has(n) && !excluidos.has(n));
const dobles = [...usados.keys()].filter((n) => excluidos.has(n));
const extraños = [...excluidos.keys()].filter((n) => !catalogo.has(n));
reporta(sinClasificar.length === 0, `ejercicios sin plantilla ni exclusión: ${sinClasificar.join(', ') || 'ninguno'}`);
reporta(dobles.length === 0, `ejercicios a la vez con plantilla y excluidos: ${dobles.join(', ') || 'ninguno'}`);
reporta(extraños.length === 0, `exclusiones que no están en el catálogo: ${extraños.join(', ') || 'ninguna'}`);
reporta(sumaN + excluidos.size === 285, `con plantilla ${sumaN} + excluidos ${excluidos.size} = ${sumaN + excluidos.size} (285)`);

// 6. Peso de los SVG de ejemplo antiguos (si siguen en el repositorio: son de la versión 1 y se pueden borrar).
const dir = new URL('ejemplos/', raiz);
if (existsSync(dir)) {
  for (const a of readdirSync(dir).filter((f) => f.endsWith('.svg'))) {
    const kb = statSync(new URL(a, dir)).size / 1024;
    reporta(kb <= 12, `${a}: ${kb.toFixed(1)} KB (máx 12; obsoleto, v1)`);
  }
}
process.exit(fallos ? 1 : 0);

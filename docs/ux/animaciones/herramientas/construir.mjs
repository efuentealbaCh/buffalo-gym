// Regenera docs/ux/animaciones/maqueta.html: sustituye, byte a byte, los bloques entre marcadores por el contenido de rig.js y ejemplos.js.
// Uso:  node docs/ux/animaciones/herramientas/construir.mjs           (escribe maqueta.html)
//       node docs/ux/animaciones/herramientas/construir.mjs --check   (código 1 si maqueta.html no es exactamente lo que saldría de construir)
// Sin dependencias. La interfaz de la maqueta (todo lo que está fuera de los marcadores) se edita en maqueta.html.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = new URL('../', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, raiz), 'utf8');
const BLOQUES = [['/*RIG-INICIO*/', '/*RIG-FIN*/', 'herramientas/rig.js'], ['/*DATOS-INICIO*/', '/*DATOS-FIN*/', 'herramientas/ejemplos.js']];

function entre(texto, ini, fin) {
  const i = texto.indexOf(ini), j = texto.indexOf(fin, i + ini.length);
  if (i < 0 || j < 0) throw new Error(`faltan los marcadores ${ini} / ${fin}`);
  return [i + ini.length, j];
}

export function construir() {
  let html = leer('maqueta.html');
  for (const [ini, fin, archivo] of BLOQUES) {
    const [a, b] = entre(leer(archivo), ini, fin);
    const fuente = leer(archivo).slice(a, b);
    const [c, d] = entre(html, ini, fin);
    html = html.slice(0, c) + fuente + html.slice(d);
  }
  return html;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const nuevo = construir(), actual = leer('maqueta.html');
  if (process.argv.includes('--check')) {
    if (nuevo === actual) { console.log('OK    maqueta.html es idéntica byte a byte a lo que construye herramientas/'); }
    else { console.log('FALLA maqueta.html difiere de rig.js / ejemplos.js: ejecuta `node docs/ux/animaciones/herramientas/construir.mjs` para regenerarla'); process.exit(1); }
  } else {
    writeFileSync(new URL('maqueta.html', raiz), nuevo);
    console.log(nuevo === actual ? 'maqueta.html ya estaba al día' : 'maqueta.html regenerada');
  }
}

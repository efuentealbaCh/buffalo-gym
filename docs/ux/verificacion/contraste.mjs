// Verifica los pares de contraste de docs/ux/sistema-diseno.md con la fórmula WCAG 2.x.
// Uso: node docs/ux/verificacion/contraste.mjs   (sale con código 1 si algún par no llega a su mínimo)
// Sin dependencias. Mínimos: 4.5 texto normal, 3 texto grande y componentes de interfaz.
import { readFileSync } from 'node:fs';

const T = {
  dark: {
    bg: '#1A1412', surface: '#2A211D', raised: '#362B25', text: '#F6F1E8', muted: '#BFB2A6',
    primary: '#F26A21', onPrimary: '#1A1412', border: '#8A7A6E', focus: '#7CC4FF', ok: '#7DD69A',
    warn: '#F2C14E', warnBg: '#3B2E14', danger: '#FF8A80', dangerBg: '#3A1E1B',
    accentText: '#E9C9A0', accentFill: '#A63D0F', onAccentFill: '#F6F1E8',
    disabledFg: '#8A7A6E', disabledBg: '#362B25',
  },
  light: {
    bg: '#F6F1E8', surface: '#FFFFFF', raised: '#EDE5D8', text: '#1A1412', muted: '#5E524B',
    primary: '#A63D0F', onPrimary: '#FFFFFF', border: '#857568', focus: '#1F6FB2', ok: '#1E6B3A',
    warn: '#7A5200', warnBg: '#FBE9C0', danger: '#B3261E', dangerBg: '#FBE4E1',
    accentText: '#A63D0F', accentFill: '#A63D0F', onAccentFill: '#FFFFFF',
    disabledFg: '#857568', disabledBg: '#EDE5D8',
  },
};

// [token texto/objeto, token fondo, mínimo, nota]
const PARES = [
  ['text', 'bg', 4.5], ['text', 'surface', 4.5], ['text', 'raised', 4.5],
  ['muted', 'bg', 4.5], ['muted', 'surface', 4.5], ['muted', 'raised', 4.5],
  ['primary', 'bg', 4.5, 'texto y enlaces'], ['primary', 'surface', 4.5, 'texto y enlaces'],
  ['onPrimary', 'primary', 4.5, 'texto de botón'],
  ['border', 'bg', 3, 'borde de control'], ['border', 'surface', 3, 'borde de control'], ['border', 'raised', 3, 'borde de control'],
  ['focus', 'bg', 3, 'anillo de foco'], ['focus', 'surface', 3, 'anillo de foco'], ['focus', 'raised', 3, 'anillo de foco'],
  ['ok', 'bg', 4.5], ['ok', 'surface', 4.5], ['ok', 'raised', 4.5],
  ['warn', 'bg', 4.5], ['warn', 'surface', 4.5], ['warn', 'raised', 4.5, 'etiqueta de aviso'], ['warn', 'warnBg', 4.5],
  ['danger', 'bg', 4.5], ['danger', 'surface', 4.5], ['danger', 'raised', 4.5], ['danger', 'dangerBg', 4.5],
  ['text', 'dangerBg', 4.5],
  ['accentText', 'bg', 4.5], ['accentText', 'surface', 4.5], ['accentText', 'raised', 4.5],
  ['onAccentFill', 'accentFill', 4.5, 'día entrenado, etiqueta de récord'],
  ['disabledFg', 'disabledBg', 3, 'informativo: WCAG exime los controles inactivos'],
];
// Pares que SABEMOS que no llegan a 4.5 y se restringen por regla (se informan, no fallan).
const CONOCIDOS_BAJOS = new Set(['dark|primary|raised']);

const lin = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

let fallos = 0;
for (const tema of Object.keys(T)) {
  console.log(`\n== Tema ${tema} ==`);
  for (const [fg, bg, min, nota] of PARES) {
    const r = ratio(T[tema][fg], T[tema][bg]);
    const ok = r >= min;
    if (!ok) fallos++;
    console.log(`${ok ? 'OK   ' : 'FALLA'} ${r.toFixed(2).padStart(6)}  (mín ${min})  ${fg} ${T[tema][fg]} sobre ${bg} ${T[tema][bg]}${nota ? '  // ' + nota : ''}`);
  }
}
// Colores fijos (no cambian con el tema): ilustraciones por grupo (docs/ux/ilustraciones) y favicon C-16.
// Son gráficos, no texto: mínimo 3 (WCAG 1.4.11).
const FIJOS = [
  ['ilustración: hueso / fondo', '#F6F1E8', '#362B25'], ['ilustración: hueso / disco', '#F6F1E8', '#2A211D'],
  ['ilustración: brasa / disco', '#F26A21', '#2A211D'], ['ilustración: brasa / fondo', '#F26A21', '#362B25'],
  ['ilustración: arena / disco', '#E9C9A0', '#2A211D'],
  ['favicon C-16: hueso / carbón', '#F6F1E8', '#1A1412'], ['favicon C-16: brasa / carbón', '#F26A21', '#1A1412'],
];
console.log('\n== Colores fijos (gráficos, mínimo 3) ==');
for (const [nombre, fg, bg] of FIJOS) {
  const r = ratio(fg, bg);
  const ok = r >= 3;
  if (!ok) fallos++;
  console.log(`${ok ? 'OK   ' : 'FALLA'} ${r.toFixed(2).padStart(6)}  (mín 3)  ${nombre} ${fg} sobre ${bg}`);
}
// Mapa muscular (CA-94, WCAG 1.4.11): contorno y regiones resaltadas contra su fondo, mínimo 3, en claro y oscuro.
// Tokens del mapa -> tokens de la app: contorno = border, sin resaltar = raised, principal (relleno sólido) = primary,
// secundario (trama y borde discontinuo) = accentText. El rasgo no cromático (sólido frente a trama) lo verifica la revisión visual.
const MAPA = [
  ['contorno / superficie (fondo de la tarjeta)', 'border', 'surface'], ['contorno / fondo de pantalla', 'border', 'bg'],
  ['contorno / región sin resaltar', 'border', 'raised'],
  ['principal / superficie', 'primary', 'surface'], ['principal / fondo de pantalla', 'primary', 'bg'],
  ['principal / región sin resaltar', 'primary', 'raised'],
  ['secundario (trama y borde) / superficie', 'accentText', 'surface'], ['secundario (trama y borde) / fondo de pantalla', 'accentText', 'bg'],
  ['secundario (trama) / región sin resaltar', 'accentText', 'raised'],
];
console.log('\n== Mapa muscular (regiones y contorno, mínimo 3) ==');
for (const tema of Object.keys(T)) {
  for (const [nombre, fg, bg] of MAPA) {
    const r = ratio(T[tema][fg], T[tema][bg]);
    const ok = r >= 3;
    if (!ok) fallos++;
    console.log(`${ok ? 'OK   ' : 'FALLA'} ${r.toFixed(2).padStart(6)}  (mín 3)  ${tema}: ${nombre}  ${T[tema][fg]} sobre ${T[tema][bg]}`);
  }
}
// Los SVG llevan los mismos colores como respaldo (fuera de la app); si cambian los tokens, deben cambiar ellos.
const RESPALDOS = [['line', 'border'], ['base', 'raised'], ['primary', 'primary'], ['secondary', 'accentText']];
for (const archivo of ['mapa-frontal.svg', 'mapa-posterior.svg']) {
  const texto = readFileSync(new URL(`../mapa-muscular/${archivo}`, import.meta.url), 'utf8');
  for (const tema of Object.keys(T)) {
    for (const [variable, token] of RESPALDOS) {
      const esperado = `var(--mm-${variable},${T[tema][token]})`;
      const ok = texto.includes(esperado);
      if (!ok) fallos++;
      console.log(`${ok ? 'OK   ' : 'FALLA'} respaldo ${archivo} ${tema}: ${esperado}`);
    }
  }
}

const extra = ratio(T.dark.primary, T.dark.raised);
console.log(`\nInformativo: primary sobre raised (oscuro) = ${extra.toFixed(2)}; solo texto grande en negrita (>= 18,66 px) o iconos.`);
if (CONOCIDOS_BAJOS.size) console.log('Excluido de los pares de texto normal por regla de uso:', [...CONOCIDOS_BAJOS].join(', '));
process.exit(fallos ? 1 : 0);

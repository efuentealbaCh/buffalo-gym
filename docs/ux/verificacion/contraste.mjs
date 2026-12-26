// Verifica los pares de contraste de docs/ux/sistema-diseno.md y de la figura v2 (tokens de apps/web/src/styles) con la fórmula WCAG 2.x.
// Uso: node docs/ux/verificacion/contraste.mjs   (sale con código 1 si algún par no llega a su mínimo)
// Sin dependencias. Mínimos: 4.5 texto normal, 3 texto grande y componentes de interfaz.
import { readFileSync, readdirSync } from 'node:fs';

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

// Animaciones de ejecución, figura v2 (docs/ux/animaciones/figura-v2.md §5, WCAG 1.4.11, mínimo 3).
// Los tokens se LEEN de la app (features.css y theme.css): aquí no hay ninguna tabla de colores que se pueda desfasar.
// La maqueta y rig.js son de la v1 y ya no se comparan con estos tokens.
const css = (nombre) => readFileSync(new URL(`../../../apps/web/src/styles/${nombre}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const features = css('features.css');
const theme = css('theme.css');
const mapaCss = css('muscle-map.css');
const vars = (cuerpo) => Object.fromEntries([...cuerpo.matchAll(/--([\w-]+):\s*([^;}]+)/g)].map(([, k, v]) => [k, v.trim()]));
const bloque = (texto, selector) => {
  const ini = texto.indexOf(`${selector} {`);
  if (ini < 0) throw new Error(`No se encontró el bloque ${selector}`);
  return vars(texto.slice(ini, texto.indexOf('}', ini)));
};
const CLARO = "[data-theme='light']";
const oscuro = { ...bloque(theme, ':root'), ...bloque(mapaCss, ':root'), ...bloque(features, ':root') };
const APP = { dark: oscuro, light: { ...oscuro, ...bloque(theme, CLARO), ...bloque(features, CLARO) } };
// Sigue las referencias var(--x) hasta llegar a un hexadecimal.
const color = (tabla, nombre) => {
  let v = tabla[nombre];
  for (let i = 0; i < 6 && v?.startsWith('var('); i++) v = tabla[v.slice(6, -1)];
  if (!/^#[0-9a-f]{6}$/i.test(v ?? '')) throw new Error(`--${nombre} no resuelve a un color (${v})`);
  return v.toUpperCase();
};
const mide = (etiqueta, c1, c2, nota) => {
  const r = ratio(c1, c2);
  const ok = r >= 3;
  if (!ok) fallos++;
  console.log(`${ok ? 'OK   ' : 'FALLA'} ${r.toFixed(2).padStart(6)}  (mín 3)  ${etiqueta}  ${c1} sobre ${c2}${nota ? '  // ' + nota : ''}`);
};

// En oscuro la silueta la dan los rellenos (el borde es un hueco); en claro, la piel no llega sobre blanco y la da el borde.
const CONTRA_FONDO = {
  dark: ['an-skin', 'an-skin-shade', 'an-far', 'an-far-shade', 'an-primary', 'an-metal', 'an-plate', 'an-plate-edge', 'an-pad', 'an-pad-shade', 'an-line', 'an-arrow'],
  light: ['an-rim', 'an-far', 'an-far-shade', 'an-primary', 'an-metal', 'an-plate', 'an-plate-edge', 'an-pad', 'an-pad-shade', 'an-line', 'an-arrow'],
};
const INTERNOS = { dark: [['an-primary', 'an-skin']], light: [['an-primary', 'an-skin'], ['an-rim', 'an-skin']] };
console.log('\n== Figura v2: figura, equipo y músculo (tokens reales de features.css) ==');
for (const tema of Object.keys(APP)) {
  const t = APP[tema];
  for (const fg of CONTRA_FONDO[tema]) {
    for (const bg of ['surface', 'bg']) mide(`${tema}: --${fg} sobre ${bg}`, color(t, fg), color(t, bg), bg === 'surface' ? 'fondo del escenario' : 'fondo de pantalla');
  }
  for (const [fg, bg] of INTERNOS[tema]) mide(`${tema}: --${fg} sobre --${bg}`, color(t, fg), color(t, bg), 'par interno');
}
const huecoOk = color(APP.dark, 'an-rim') === color(APP.dark, 'surface');
if (!huecoOk) fallos++;
console.log(`${huecoOk ? 'OK   ' : 'FALLA'} dark: --an-rim es el color del escenario (hueco)`);
// Informativos (no fallan): los separa el borde o el halo, o son el relleno atenuado de la fase normal.
const mezcla = (a, b, alfa) => `#${[1, 3, 5].map((i) => Math.round(alfa * parseInt(a.slice(i, i + 2), 16) + (1 - alfa) * parseInt(b.slice(i, i + 2), 16)).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
for (const tema of Object.keys(APP)) {
  const t = APP[tema];
  const par = (a, b) => ratio(color(t, a), color(t, b)).toFixed(2);
  const atenuado = ratio(mezcla(color(t, 'an-primary'), color(t, 'an-skin'), 0.6), color(t, 'an-skin')).toFixed(2);
  console.log(`Informativo ${tema}: piel/lejano ${par('an-skin', 'an-far')}, músculo/sombra ${par('an-primary', 'an-skin-shade')}, músculo al 60 %/piel ${atenuado}`);
}

// Mini mapa de la hoja de ejecución (figura-v2.md, anexo v2.1). Valores efectivos: los de muscle-map.css más los `--mm-*`
// que declare la regla `.exec-mini` de features.css.
const propios = Object.assign({}, ...[...features.matchAll(/^\.exec-mini\s*\{([^}]*)\}/gm)].map((m) => vars(m[1])));
console.log('\n== Mini mapa de ejecución (mínimo 3) ==');
for (const tema of Object.keys(APP)) {
  const t = { ...APP[tema], ...propios };
  mide(`${tema}: principal sobre región sin resaltar`, color(t, 'mm-primary'), color(t, 'mm-base'));
  mide(`${tema}: principal sobre la tarjeta`, color(t, 'mm-primary'), color(t, 'surface'));
  mide(`${tema}: contorno sobre región sin resaltar`, color(t, 'mm-line'), color(t, 'mm-base'));
  mide(`${tema}: secundario sobre región sin resaltar`, color(t, 'mm-secondary'), color(t, 'mm-base'));
  const igual = color(t, 'mm-primary') === color(t, 'an-primary');
  if (!igual) fallos++;
  console.log(`${igual ? 'OK   ' : 'FALLA'} ${tema}: mismo tono de músculo en figura (${color(t, 'an-primary')}) y mini mapa (${color(t, 'mm-primary')})`);
}

const extra = ratio(T.dark.primary, T.dark.raised);
console.log(`\nInformativo: primary sobre raised (oscuro) = ${extra.toFixed(2)}; solo texto grande en negrita (>= 18,66 px) o iconos.`);
if (CONOCIDOS_BAJOS.size) console.log('Excluido de los pares de texto normal por regla de uso:', [...CONOCIDOS_BAJOS].join(', '));
process.exit(fallos ? 1 : 0);

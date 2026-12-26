import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Reglas de `features.css` de la Ola A (figura-v2, anexo v2.2) que se pueden leer sin navegador. Lo visual (tamaños reales,
 * estilos calculados) lo comprueba `e2e/execution-animation.spec.ts`.
 */
const features = readFileSync(path.join(process.cwd(), 'src/styles/features.css'), 'utf8');
/** Cuerpo de la primera regla con ese selector exacto al principio de línea (con o sin sangría). */
function rule(selector: string, css = features): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const found = new RegExp(`^\\s*${escaped}\\s*\\{([^}]*)\\}`, 'mu').exec(css);
  if (!found) throw new Error(`falta la regla ${selector}`);
  return found[1]!;
}
/** Bloques de una regla @ (todos los que haya con ese preludio, unidos), hasta su llave de cierre. */
function atBlock(prelude: string): string {
  const blocks: string[] = [];
  for (let start = features.indexOf(`${prelude} {`); start >= 0; start = features.indexOf(`${prelude} {`, start + 1)) {
    let depth = 0;
    for (let i = features.indexOf('{', start); i < features.length; i++) {
      if (features[i] === '{') depth++;
      if (features[i] === '}' && --depth === 0) {
        blocks.push(features.slice(features.indexOf('{', start) + 1, i));
        break;
      }
    }
  }
  if (!blocks.length) throw new Error(`falta ${prelude}`);
  return blocks.join('\n');
}

describe('CAV-22: tono único del músculo en la figura y en el mini mapa', () => {
  it('la regla .exec-mini (la que lee contraste.mjs) declara --mm-primary = --an-primary y --mm-base = --surface', () => {
    const body = rule('.exec-mini');
    expect(body).toMatch(/--mm-primary:\s*var\(--an-primary\)/u);
    expect(body).toMatch(/--mm-base:\s*var\(--surface\)/u);
    expect(body).toMatch(/--mm-secondary:\s*var\(--an-primary\)/u);
  });

  it('la leyenda del bloque de músculos (.exec-muscles) usa el mismo tono para principal y secundario', () => {
    const body = rule('.exec-muscles');
    expect(body).toMatch(/--mm-primary:\s*var\(--an-primary\)/u);
    expect(body).toMatch(/--mm-secondary:\s*var\(--an-primary\)/u);
    expect(body).toMatch(/--mm-base:\s*var\(--surface\)/u);
  });
});

describe('CAV-20: borde sólido del músculo principal, de ancho fijo en pantalla', () => {
  it('.an-m1: trazo del tono principal, 1,5 px, opaco y sin escalar', () => {
    const body = rule('.an-m1');
    expect(body).toMatch(/stroke:\s*var\(--_pri\)/u);
    expect(body).toMatch(/stroke-width:\s*1\.5px/u);
    expect(body).toMatch(/stroke-opacity:\s*1/u);
    expect(body).toMatch(/vector-effect:\s*non-scaling-stroke/u);
  });

  it('el halo deja ≥ 1 px de piel fuera del borde (3,5 px)', () => {
    const body = rule('.an-mh');
    expect(body).toMatch(/stroke-width:\s*3\.5px/u);
    expect(body).toMatch(/vector-effect:\s*non-scaling-stroke/u);
  });

  it('mini mapa: el principal lleva borde de 1,5 px sin escalar y CanvasText en colores forzados', () => {
    const body = rule(".exec-mini .mm .r[data-state='primary']");
    expect(body).toMatch(/stroke:\s*var\(--_pri\)/u);
    expect(body).toMatch(/stroke-width:\s*1\.5px/u);
    expect(body).toMatch(/vector-effect:\s*non-scaling-stroke/u);
    expect(rule(".exec-mini .mm .r[data-state='primary']", atBlock('@media (forced-colors: active)'))).toMatch(/stroke:\s*CanvasText/u);
  });
});

describe('CAV-21 y CAV-24: contorno sobre el brazo y trama', () => {
  it('el contorno lleva halo de piel de 3 px (sin doble línea) y línea del principal de 2 px, sin relleno y sin escalar', () => {
    expect(rule('.an-mo-h')).toMatch(/fill:\s*none[\s\S]*stroke:\s*var\(--_skin\)[\s\S]*stroke-width:\s*3px[\s\S]*non-scaling-stroke/u);
    expect(rule('.an-mo')).toMatch(/fill:\s*none[\s\S]*stroke:\s*var\(--_pri\)[\s\S]*stroke-width:\s*2px[\s\S]*non-scaling-stroke/u);
  });

  it('el borde del secundario mide 1 px, discontinuo 3 2 y sin escalar', () => {
    const body = rule('.an-m2');
    expect(body).toMatch(/stroke-width:\s*1px/u);
    expect(body).toMatch(/stroke-dasharray:\s*3 2/u);
    expect(body).toMatch(/vector-effect:\s*non-scaling-stroke/u);
  });
});

describe('CAV-27: disco translúcido', () => {
  it('cara y canto al 20 % con contorno de 1,5 px sobre un borde de 3 px; en colores forzados, sin relleno y GrayText', () => {
    const ghost = rule('.an-ghost');
    expect(ghost).toMatch(/fill-opacity:\s*0\.2/u);
    expect(ghost).toMatch(/stroke:\s*var\(--_plate-edge\)/u);
    expect(ghost).toMatch(/stroke-width:\s*1\.5px/u);
    expect(rule('.an-ghost-r')).toMatch(/stroke-width:\s*3px/u);
    const forced = rule('.an-ghost', atBlock('@media (forced-colors: active)'));
    expect(forced).toMatch(/fill:\s*none/u);
    expect(forced).toMatch(/stroke:\s*GrayText/u);
  });
});

describe('CAV-30 y CAV-19: póster y ventana baja', () => {
  it('el póster propio tiene un alto mínimo de 166 px', () => {
    expect(rule('.exec-poster .pv.own')).toMatch(/min-height:\s*166px/u);
  });

  it('en ventana baja la hoja se desplaza entera y el escenario se limita a lo que cabe (mínimo 164 px)', () => {
    const low = atBlock('@media (max-height: 480px)');
    expect(rule('.exec-sheet', low)).toMatch(/overflow-y:\s*auto/u);
    expect(rule('.exec-stage.own', low)).toMatch(/max-width:\s*min\(100%,\s*max\(164px,\s*calc\(100dvh - 96px\)\)\)/u);
  });

  it('en ventana baja los controles (normales o con movimiento reducido) van justo debajo del escenario y el chip detrás', () => {
    const low = atBlock('@media (max-height: 480px)');
    expect(rule('.exec-own > .exec-stage', low)).toMatch(/order:\s*0/u);
    expect(rule('.exec-own > .exec-own-ctl', low)).toMatch(/order:\s*1/u);
    expect(rule('.exec-own > .exec-chips', low)).toMatch(/order:\s*2/u);
  });

  it('en ventana baja, al desplazar hasta el escenario queda un margen arriba (el redondeo del desplazamiento no lo recorta)', () => {
    expect(rule('.exec-stage.own', atBlock('@media (max-height: 480px)'))).toMatch(/scroll-margin-top:\s*var\(--s2\)/u);
  });
});

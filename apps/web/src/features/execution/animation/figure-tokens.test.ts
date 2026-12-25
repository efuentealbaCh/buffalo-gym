import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * CAV-05 (figura-v2 §5): contraste WCAG 2.x de los tokens `--an-*` reales de `features.css` contra el escenario (`surface`)
 * y la pantalla (`bg`) de `theme.css`, en los dos temas. Mínimo 3:1 para gráficos (1.4.11).
 */
const styles = path.join(process.cwd(), 'src/styles');
const features = readFileSync(path.join(styles, 'features.css'), 'utf8');
const theme = readFileSync(path.join(styles, 'theme.css'), 'utf8');

type Theme = 'dark' | 'light';
/** Variables de un bloque (`:root {` o `[data-theme='light'] {`), ya resueltas a hexadecimal cuando son `var(--x)`. */
function block(css: string, selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/gu)].map(([, k, v]) => [k!, v!.trim()]));
}
const base: Record<Theme, Record<string, string>> = { dark: block(theme, ':root'), light: { ...block(theme, ':root'), ...block(theme, "[data-theme='light']") } };
const an: Record<Theme, Record<string, string>> = { dark: block(features, ':root'), light: { ...block(features, ':root'), ...block(features, "[data-theme='light']") } };
function color(t: Theme, name: string): string {
  let v = an[t][name] ?? base[t][name];
  for (let i = 0; v?.startsWith('var(') && i < 4; i++) {
    const ref = v.slice(6, -1);
    v = an[t][ref] ?? base[t][ref];
  }
  if (!v || !/^#[0-9a-f]{6}$/iu.test(v)) throw new Error(`${t}: --${name} no es un color (${v})`);
  return v;
}
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Pares que cargan información (los marcados en negrita en figura-v2 §5). */
const PAIRS: Record<Theme, readonly (readonly [string, string])[]> = {
  dark: [
    ...['an-skin', 'an-skin-shade', 'an-far', 'an-far-shade', 'an-primary', 'an-metal', 'an-plate', 'an-plate-edge', 'an-pad', 'an-line'].flatMap((t) => [[t, 'surface'], [t, 'bg']] as const),
    ['an-primary', 'an-skin'],
  ],
  light: [
    ...['an-rim', 'an-far', 'an-far-shade', 'an-primary', 'an-metal', 'an-plate', 'an-plate-edge', 'an-pad', 'an-line'].map((t) => [t, 'surface'] as const),
    ...['an-rim', 'an-far-shade', 'an-primary', 'an-metal', 'an-plate', 'an-plate-edge', 'an-pad', 'an-line'].map((t) => [t, 'bg'] as const),
    ['an-primary', 'an-skin'],
    ['an-rim', 'an-skin'],
  ],
};

describe('tokens de la figura v2: contraste (CAV-05)', () => {
  for (const t of ['dark', 'light'] as const) {
    it.each(PAIRS[t])(`${t}: --%s sobre --%s ≥ 3:1`, (fg, bg) => {
      expect(ratio(color(t, fg), color(t, bg))).toBeGreaterThanOrEqual(3);
    });
  }

  it('en oscuro el borde es un hueco del color del escenario', () => {
    expect(color('dark', 'an-rim')).toBe(color('dark', 'surface'));
  });

  it('ya no quedan los tokens de la figura v1 (tinta negra, halo blanco, cercano y tronco)', () => {
    expect(features).not.toMatch(/--an-(ink|halo|near|torso|secondary):/u);
  });
});

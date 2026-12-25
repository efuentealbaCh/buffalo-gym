import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { animationPatternSchema, exerciseMap, indexAnimations } from '@app/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FigureSvg } from './FigureSvg.tsx';
import { buildLayers, cameraFor, drawFrameAt, figureMuscles } from './figure.ts';
import { GALLERY_MUSCLES } from './DevAnimationGallery.tsx';

/**
 * Golden visual en texto (ADR 0016 D6): una hoja SVG por patrón, con un recuadro por cada fotograma clave de su primer
 * ejercicio (tema oscuro, con los husos del principal de muestra). Se abre en el navegador y se revisa en el diff del PR.
 * Se regenera con `pnpm --filter @app/web exec vitest run -u goldens`.
 */
const patternsDir = path.join(process.cwd(), 'src/assets/exercise-animation/patterns');
const styles = readFileSync(path.join(process.cwd(), 'src/styles/features.css'), 'utf8');

/** Solo lo que pinta la figura: reglas cuyos selectores son `.an*` y tokens `--an-*`, para que el resto de la hoja no toque los goldens. */
function figureCss(source: string): string {
  const css = source.replace(/\/\*[\s\S]*?\*\//gu, '');
  const rules: string[] = [];
  let depth = 0;
  let start = 0;
  let open = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '{' && depth++ === 0) open = i;
    if (css[i] !== '}' || --depth > 0) continue;
    const prelude = css.slice(start, open).trim();
    const body = css.slice(open + 1, i);
    start = i + 1;
    if (prelude.startsWith('@media')) {
      const inner = figureCss(body);
      if (inner) rules.push(`${prelude} {\n${inner}\n}`);
      continue;
    }
    const tokens = body.match(/--an-[\w-]+:[^;]+;/gu);
    if (prelude === ':root' || prelude.startsWith('[data-theme')) {
      if (tokens) rules.push(`${prelude} { ${tokens.join(' ')} }`);
      continue;
    }
    const selectors = prelude.split(',').map((x) => x.trim()).filter((x) => /^\.an(?![\w])/u.test(x));
    if (selectors.length > 0) rules.push(`${selectors.join(', ')} {${body}}`);
  }
  return rules.join('\n');
}

const standaloneFor = (source: string) => `:root{--surface:#2a211d;--border:#8a7a6e;--text:#f6f1e8;--line:#45372f;--dur:160ms}${figureCss(source)}`;
const standalone = standaloneFor(styles);

const SIZE = 160;
function sheet(file: string): string {
  const pattern = animationPatternSchema.parse(JSON.parse(readFileSync(path.join(patternsDir, file), 'utf8')));
  const anim = [...indexAnimations([pattern], { includeDraft: true }).values()][0]!;
  const camera = cameraFor(anim);
  const sample = GALLERY_MUSCLES[anim.nameEn];
  const muscles = sample ? figureMuscles(exerciseMap(sample.primary, sample.secondary)) : [];
  let acc = 0;
  const starts = anim.keyframes.map((k) => {
    const start = acc;
    acc += k.holdMs + k.toNextMs;
    return start;
  });
  const frames = starts.map((t, i) => {
    const markup = renderToStaticMarkup(<FigureSvg camera={camera} layers={buildLayers(anim, drawFrameAt(anim, t), muscles, camera.rim)} hatchId={`h${i}`} />);
    return markup.replace('<svg ', `<svg x="${i * SIZE}" y="0" width="${SIZE}" height="${SIZE}" `);
  });
  const width = SIZE * frames.length;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${SIZE}" width="${width}" height="${SIZE}" role="img" aria-label="${pattern.id}">\n<style>${standalone}</style>\n<rect width="${width}" height="${SIZE}" fill="#2a211d"/>\n${frames.join('\n')}\n</svg>\n`;
}

describe('goldens visuales (texto)', () => {
  const files = readdirSync(patternsDir).filter((f) => f.endsWith('.json')).sort();
  it.each(files)('%s coincide con su hoja SVG', async (file) => {
    await expect(sheet(file)).toMatchFileSnapshot(`./__goldens__/${file.replace(/\.json$/u, '')}.svg`);
  });

  it('una regla ajena a la figura no cambia el estilo incrustado', () => {
    const changed = `${styles}\n.exec-speed { gap: 99px; }\n@media (forced-colors: active) { .exec-speed { color: Highlight; } }\n`;
    expect(standaloneFor(changed)).toBe(standalone);
  });

  it('el estilo incrustado conserva tokens, reglas y medios de la figura', () => {
    expect(standalone).toContain('--an-skin: #dcd3ca');
    expect(standalone).toContain('.an-far .an-shade');
    expect(standalone).toMatch(/@media \(forced-colors: active\)[\s\S]*\.an-m1/u);
    expect(standalone).not.toContain('.exec-');
  });

  it('la hoja trae un recuadro por fotograma clave y es un SVG bien formado', () => {
    const doc = new DOMParser().parseFromString(sheet('squat.json'), 'image/svg+xml');
    expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
    expect(doc.querySelectorAll('svg.an')).toHaveLength(2);
  });
});

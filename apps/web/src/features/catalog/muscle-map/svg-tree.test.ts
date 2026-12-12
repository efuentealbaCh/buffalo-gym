import { readFileSync } from 'node:fs';
import path from 'node:path';
import { MAP_REGIONS } from '@app/shared';
import { isValidElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import backRaw from '../../../assets/muscle-map/back.svg?raw';
import frontRaw from '../../../assets/muscle-map/front.svg?raw';
import { parseSvgTree, regionsOf, renderSvgTree } from './svg-tree.ts';

const repoRoot = path.resolve(process.cwd(), '../..');
const wrap = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${inner}</svg>`;

describe('SVG del mapa (ADR 0014, D3)', () => {
  it('son copias exactas de los de ux', () => {
    expect(frontRaw).toBe(readFileSync(path.join(repoRoot, 'docs/ux/mapa-muscular/mapa-frontal.svg'), 'utf8'));
    expect(backRaw).toBe(readFileSync(path.join(repoRoot, 'docs/ux/mapa-muscular/mapa-posterior.svg'), 'utf8'));
  });

  it('pesan 40 960 bytes o menos entre los dos (NF-17)', () => {
    expect(Buffer.byteLength(frontRaw) + Buffer.byteLength(backRaw)).toBeLessThanOrEqual(40_960);
  });

  it('cumplen la lista blanca y sus regiones coinciden con MAP_REGIONS en los dos sentidos', () => {
    expect([...regionsOf(parseSvgTree(frontRaw, 'f-'))].sort()).toEqual([...MAP_REGIONS.front].sort());
    expect([...regionsOf(parseSvgTree(backRaw, 'p-'))].sort()).toEqual([...MAP_REGIONS.back].sort());
  });

  it('rechaza elementos, atributos y referencias fuera de la lista blanca', () => {
    const bad: Record<string, string> = {
      script: wrap('<script>alert(1)</script>'),
      foreignObject: wrap('<foreignObject/>'),
      image: wrap('<image href="#f-a"/>'),
      text: wrap('<text>hola</text>'),
      'on*': wrap('<g onclick="x()"/>'),
      style: wrap('<g style="fill:red"/>'),
      'xlink:href': wrap('<g id="f-a"/><use xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="#f-a"/>'),
      'href externo': wrap('<use href="https://example.com/a.svg#x"/>'),
      'href a un id inexistente': wrap('<use href="#f-nada"/>'),
      fill: wrap('<path d="M0 0" fill="red"/>'),
      stroke: wrap('<path d="M0 0" stroke="red"/>'),
      'atributo desconocido': wrap('<g data-foo="1"/>'),
      'id sin prefijo': wrap('<g id="x-a"/>'),
      'id repetido': wrap('<g id="f-a"/><g id="f-a"/>'),
      'texto suelto': wrap('<g>hola</g>'),
    };
    for (const [name, raw] of Object.entries(bad)) {
      expect(() => parseSvgTree(raw, 'f-'), name).toThrow();
    }
  });

  it('rechaza un XML mal formado', () => {
    expect(() => parseSvgTree('<svg', 'f-')).toThrow();
  });
});

describe('renderSvgTree', () => {
  const tree = parseSvgTree(frontRaw, 'f-');

  it('marca data-state en las regiones resaltadas y deja el resto sin atributo', () => {
    const html = renderToStaticMarkup(renderSvgTree(tree, (r) => (r === 'biceps' ? 'primary' : r === 'triceps' ? 'secondary' : r === 'quadriceps' ? 'secondary' : null)));
    expect(html).toMatch(/<g class="r" data-region="biceps" data-state="primary">/u);
    expect(html).toMatch(/<g class="r" data-region="quadriceps" data-state="secondary">/u);
    expect(html).not.toMatch(/data-region="pectoral-upper" data-state/u);
    expect(html.match(/data-state=/gu)).toHaveLength(2);
  });

  it('no emite <style> ni <title> (la CSP los bloquearía) y mantiene aria-hidden en el svg', () => {
    const element = renderSvgTree(tree, () => null);
    expect(isValidElement(element)).toBe(true);
    const html = renderToStaticMarkup(element);
    expect(html).not.toMatch(/<style|<title/u);
    expect(html).toMatch(/^<svg [^>]*aria-hidden="true"/u);
    expect(html).toContain('focusable="false"');
    expect(html).toContain('class="mm mm-f"');
  });

  it('conserva las referencias <use href="#id"> de los espejos', () => {
    expect(renderToStaticMarkup(renderSvgTree(tree, () => null))).toContain('<use href="#f-trapezius-upper"');
  });
});

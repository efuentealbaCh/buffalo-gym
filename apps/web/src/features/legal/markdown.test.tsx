import { render } from '@testing-library/react';
import { renderInRouter } from '../../test/render.tsx';
import { describe, expect, it } from 'vitest';
import { Markdown, extractFullVersion } from './markdown.tsx';

describe('extractFullVersion', () => {
  const doc = ['BORRADOR', '', '# Título', '', '## Versión completa', '', '### 1. Uno', '', 'Texto.', '', '> Nota para la revisión: interna', '> segunda línea', '', 'Sigue.', '', '---', '', '## Versión corta para la UI', '', 'No va.'].join('\n');

  it('toma la versión completa y descarta las notas para la revisión y la versión corta', () => {
    const out = extractFullVersion(doc);
    expect(out).toContain('### 1. Uno');
    expect(out).toContain('Sigue.');
    expect(out).not.toContain('Nota para la revisión');
    expect(out).not.toContain('segunda línea');
    expect(out).not.toContain('No va.');
  });

  it('sin la sección devuelve cadena vacía', () => {
    expect(extractFullVersion('# nada')).toBe('');
  });
});

describe('Markdown', () => {
  it('renderiza títulos, párrafos con negrita y listas', () => {
    const { container } = render(<Markdown source={['### 2. Quién', '', 'Solo **mayores** de 18.', '', '- uno', '- dos'].join('\n')} />);
    expect(container.querySelector('h3')?.textContent).toBe('2. Quién');
    expect(container.querySelector('p strong')?.textContent).toBe('mayores');
    expect(container.querySelectorAll('li').length).toBe(2);
  });

  it('renderiza tablas con encabezado', () => {
    const { container } = render(<Markdown source={['| A | B |', '|---|---|', '| 1 | **2** |'].join('\n')} />);
    expect(container.querySelectorAll('th').length).toBe(2);
    expect(container.querySelector('td strong')?.textContent).toBe('2');
  });

  it('convierte enlaces entre documentos legales en rutas de la app y los externos se abren con noopener', async () => {
    const { container } = await renderInRouter(<Markdown source="Ver el [aviso](aviso-de-privacidad.md) y [BCN](https://www.bcn.cl/x) y [otro](revision-humana.md)." />);
    const links = [...container.querySelectorAll('a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/legal/privacidad', 'https://www.bcn.cl/x']);
    expect(links[1]?.getAttribute('rel')).toContain('noopener');
    expect(container.textContent).toContain('otro');
  });

  it('trata el HTML como texto (sin inyección)', () => {
    const { container } = render(<Markdown source="<img src=x onerror=alert(1)> hola" />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });

  it('no crea enlaces javascript:', () => {
    const { container } = render(<Markdown source="[clic](javascript:alert(1))" />);
    expect(container.querySelector('a')).toBeNull();
    expect(container.textContent).toBe('clic');
  });
});

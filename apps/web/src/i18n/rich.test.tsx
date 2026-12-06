import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { linkify } from './rich.tsx';

it('reemplaza [etiqueta] por el enlace y deja el resto como texto', () => {
  const { container } = render(<p>{linkify('Acepto los [términos de uso].', { 'términos de uso': (l) => <a href="/t">{l}</a> })}</p>);
  expect(container.textContent).toBe('Acepto los términos de uso.');
  expect(container.querySelector('a')?.getAttribute('href')).toBe('/t');
});

it('un corchete sin enlace definido se muestra sin corchetes', () => {
  const { container } = render(<p>{linkify('Hola [mundo]', {})}</p>);
  expect(container.textContent).toBe('Hola mundo');
});

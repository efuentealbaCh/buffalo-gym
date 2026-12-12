import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TechniqueTips } from './TechniqueTips.tsx';

afterEach(cleanup);

const TIPS = ['Pies firmes y espalda recta.', 'Baja con control y sube sin rebotar.', 'Arquear demasiado la espalda.', 'Inhala al bajar y exhala al subir.'];

describe('TechniqueTips (CA-97, CA-100, CA-101, CA-108)', () => {
  it('con consejos muestra cuatro bloques con su título y el aviso fijo', () => {
    render(<TechniqueTips instructions={TIPS} source="catalog" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Consejos de técnica' })).toBeTruthy();
    const titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual(['Posición inicial', 'Ejecución', 'Errores comunes', 'Respiración']);
    for (const text of TIPS) expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByText('Consejos orientativos. No reemplazan la guía de un profesional.')).toBeTruthy();
  });

  it('sin consejos muestra el mensaje, sin títulos ni aviso', () => {
    render(<TechniqueTips instructions={[]} source="catalog" />);
    expect(screen.getByText('Aún no hay consejos de técnica para este ejercicio.')).toBeTruthy();
    expect(screen.queryAllByRole('heading')).toHaveLength(0);
    expect(screen.queryByText(/orientativos/u)).toBeNull();
  });

  it('con una tupla que no es de 4 trata el ejercicio como sin consejos', () => {
    render(<TechniqueTips instructions={['uno', 'dos', 'tres']} source="catalog" />);
    expect(screen.getByText('Aún no hay consejos de técnica para este ejercicio.')).toBeTruthy();
    expect(screen.queryByText('uno')).toBeNull();
  });

  it('en un ejercicio propio no aparece nada, ni siquiera el mensaje de vacío (CA-108)', () => {
    const { container } = render(<TechniqueTips instructions={TIPS} source="custom" />);
    expect(container.textContent).toBe('');
  });
});

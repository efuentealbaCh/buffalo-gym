import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderInRouter } from '../../test/render.tsx';
import { LegalPage } from './LegalPage.tsx';

describe('LegalPage', () => {
  it('muestra los términos de docs/legal con su versión y el aviso de borrador', async () => {
    await renderInRouter(<LegalPage document="terms" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Términos de uso' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '1. Qué es Buffalo Gym' })).toBeTruthy();
    expect(screen.getByText(/Borrador: requiere revisión de un abogado humano/)).toBeTruthy();
    expect(screen.getByText('Versión 1.0-borrador')).toBeTruthy();
    expect(document.body.textContent).not.toContain('Nota para la revisión');
  });

  it('muestra el aviso de privacidad con sus tablas', async () => {
    await renderInRouter(<LegalPage document="privacy" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Aviso de privacidad' })).toBeTruthy();
    expect(document.querySelectorAll('table').length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain('Nota para la revisión');
  });
});

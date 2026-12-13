import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MediaCreditsSection } from './MediaCreditsSection.tsx';
import { setManifestSource } from './manifest.ts';
import { makeManifest } from './test-utils.ts';

afterEach(() => {
  cleanup();
  setManifestSource(null);
  vi.restoreAllMocks();
});

const clip = new Uint8Array(900).fill(3);

describe('Créditos: Demostraciones', () => {
  it('sin medios activos dice que por ahora no hay demostraciones de terceros y no muestra título de sección', async () => {
    render(<MediaCreditsSection />);
    expect(await screen.findByText('Por ahora no hay demostraciones de terceros en esta versión.')).toBeTruthy();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('un manifiesto con solo retirados cuenta como sin medios', async () => {
    setManifestSource(async () => makeManifest([{ nameEn: 'Old', status: 'retired' }]).manifest);
    render(<MediaCreditsSection />);
    expect(await screen.findByText('Por ahora no hay demostraciones de terceros en esta versión.')).toBeTruthy();
  });

  it('con poses: título, aviso de que no están bajo Apache-2.0, Everkinetic y el descargo de respaldo', async () => {
    setManifestSource(async () => makeManifest([{ nameEn: 'Bench Press' }]).manifest);
    render(<MediaCreditsSection />);
    expect(await screen.findByRole('heading', { name: 'Demostraciones de ejercicios' })).toBeTruthy();
    expect(screen.getByText(/Estos archivos no están bajo la licencia del código \(Apache-2\.0\)/u)).toBeTruthy();
    expect(screen.getByText(/Ilustraciones de Everkinetic \(everkinetic\.com\), CC BY-SA 4\.0\./u)).toBeTruthy();
    expect(screen.getByText('Ningún autor ni institución citada patrocina ni respalda Buffalo Gym.')).toBeTruthy();
    expect(screen.queryByText(/Vídeos de varios autores/u)).toBeNull();
  });

  it('la entrada de poses sale del crédito del manifiesto: fuente y licencia enlazadas y el número de ejercicios', async () => {
    setManifestSource(async () => makeManifest([{ nameEn: 'Bench Press' }, { nameEn: 'Row' }]).manifest);
    render(<MediaCreditsSection />);
    const entry = (await screen.findByText(/Ilustraciones de Everkinetic/u)).closest('p')!;
    expect(entry.textContent).toContain('2 ejercicios');
    expect(within(entry).getByRole('link', { name: 'Fuente' }).getAttribute('href')).toBe('https://example.org/origen/bench-press');
    const license = within(entry).getByRole('link', { name: 'Licencia' });
    expect(license.getAttribute('href')).toBe('https://creativecommons.org/licenses/by-sa/4.0/');
    expect(license.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('con un solo ejercicio con poses dice «1 ejercicio»', async () => {
    setManifestSource(async () => makeManifest([{ nameEn: 'Bench Press' }]).manifest);
    render(<MediaCreditsSection />);
    const entry = (await screen.findByText(/Ilustraciones de Everkinetic/u)).closest('p')!;
    expect(entry.textContent).toMatch(/1 ejercicio(?!s)/u);
  });

  it('los ejercicios de otra fuente no se cuentan como Everkinetic y se acreditan por su licencia', async () => {
    setManifestSource(async () => makeManifest([{ nameEn: 'Bench Press', sourceId: 'otra' }]).manifest);
    render(<MediaCreditsSection />);
    await screen.findByRole('heading', { name: 'Demostraciones de ejercicios' });
    expect(screen.queryByText(/Ilustraciones de Everkinetic/u)).toBeNull();
    expect(screen.getByText(/La versión modificada tiene la misma licencia/u)).toBeTruthy();
  });

  it('lista cada clip con autor, título, licencia, origen y cambios; el CDC solo si hay clips de dominio público', async () => {
    setManifestSource(async () => makeManifest([{ nameEn: 'Row', clip }, { nameEn: 'Squat', clip: new Uint8Array(901).fill(4), licenseName: 'Public domain' }]).manifest);
    render(<MediaCreditsSection />);
    expect(await screen.findByText('Vídeos de varios autores, cada uno con su licencia. Cada uno indica sus cambios.')).toBeTruthy();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByText(/Vídeo: Autor 0 · «Obra Row» · CC BY-SA 4\.0\. Cambios: Recortado \(2–6 s\); Recomprimido a MP4; Sin audio\./u)).toBeTruthy();
    const source = within(items[0]!).getByRole('link', { name: 'Fuente' });
    expect(source.getAttribute('href')).toBe('https://example.org/origen/row');
    expect(source.getAttribute('rel')).toBe('noopener noreferrer');
    expect(within(items[1]!).getByText(/Fuente: CDC, «Growing Stronger»/u)).toBeTruthy();
    expect(screen.getByText(/Algunos vídeos son del CDC de EE\. UU\./u)).toBeTruthy();
  });

  it('sin clips del CDC no menciona al CDC', async () => {
    setManifestSource(async () => makeManifest([{ nameEn: 'Row', clip }]).manifest);
    render(<MediaCreditsSection />);
    await screen.findByText(/Vídeos de varios autores/u);
    expect(screen.queryByText(/CDC de EE\. UU\./u)).toBeNull();
  });
});

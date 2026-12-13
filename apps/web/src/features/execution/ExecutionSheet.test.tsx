import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInRouter } from '../../test/render.tsx';
import { ExecutionSheet } from './ExecutionSheet.tsx';
import { setupMedia, stubMatchMedia, stubOnline } from './player-test-utils.tsx';

const TIPS = ['Acuéstate en el banco.', 'Baja la barra con control.', 'No rebotes la barra.', 'Inhala al bajar.'];
const NOTICE = /Demostración y consejos orientativos/u;

beforeEach(() => {
  stubOnline(true);
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const open = (props: { instructions?: readonly string[]; withMedia?: boolean } = {}) => {
  const { media } = setupMedia();
  return renderInRouter(<ExecutionSheet open onOpenChange={() => undefined} exerciseName="Press de banca" instructions={props.instructions ?? []} media={props.withMedia === false ? null : media} />);
};

describe('aviso «orientativo» en escritorio (una sola vez)', () => {
  beforeEach(() => stubMatchMedia({ wide: true }));

  it('con medio y sin consejos escritos el aviso aparece una vez', async () => {
    await open();
    expect(screen.getAllByText(NOTICE)).toHaveLength(1);
  });

  it('con medio y con consejos sigue siendo una sola vez', async () => {
    await open({ instructions: TIPS });
    expect(screen.getAllByText(NOTICE)).toHaveLength(1);
  });
});

describe('hoja con pestañas (móvil)', () => {
  beforeEach(() => stubMatchMedia());

  it('la lista de pestañas tiene su propio nombre; el panel con controles no suma una parada de Tab y el de solo texto sí', async () => {
    await open({ instructions: TIPS });
    const dialog = await screen.findByRole('dialog');
    const tablist = within(dialog).getByRole('tablist');
    const label = tablist.getAttribute('aria-label');
    expect(label).toBeTruthy();
    expect(label).not.toBe('Cómo se hace');
    expect(within(dialog).getByRole('tabpanel').getAttribute('tabindex')).toBeNull();
    fireEvent.click(within(dialog).getByRole('tab', { name: 'Consejos' }));
    expect(within(dialog).getByRole('tabpanel').getAttribute('tabindex')).toBe('0');
  });

  it('«Leer los consejos» abre la pestaña Consejos y deja el foco en ella, no en <body>', async () => {
    stubOnline(false);
    const { container } = await open({ instructions: TIPS });
    void container;
    const dialog = await screen.findByRole('dialog');
    fireEvent.error(dialog.querySelector('img')!);
    const go = within(dialog).getByRole('button', { name: 'Leer los consejos' });
    go.focus();
    fireEvent.click(go);
    const tab = within(dialog).getByRole('tab', { name: 'Consejos' });
    expect(tab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tab);
  });
});

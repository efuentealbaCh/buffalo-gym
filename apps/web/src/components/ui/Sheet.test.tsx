import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Sheet } from './Sheet.tsx';

afterEach(cleanup);

function Harness({ open }: { open: boolean }) {
  const [, setTick] = useState(0);
  return (
    <div>
      <h1 tabIndex={-1}>Título</h1>
      <button type="button" onClick={() => setTick((n) => n + 1)}>
        Fuera
      </button>
      <Sheet open={open} onOpenChange={() => undefined} title="Hoja" finalFocus={() => document.querySelector<HTMLElement>('h1')}>
        <button type="button">Dentro</button>
      </Sheet>
    </div>
  );
}

describe('Sheet: foco al cerrar con finalFocus', () => {
  it('lleva el foco al destino si nadie lo movió', async () => {
    const { rerender } = render(<Harness open />);
    await screen.findByRole('dialog');
    rerender(<Harness open={false} />);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 })));
  });

  it('respeta el foco que el usuario ya puso en otro elemento mientras la hoja terminaba de cerrarse', async () => {
    const { rerender } = render(<Harness open />);
    await screen.findByRole('dialog');
    // La hoja sigue montada durante su animación de salida: el usuario ya movió el foco a otro control.
    const outside = screen.getByText('Fuera', { selector: 'button' });
    act(() => outside.focus());
    expect(document.activeElement).toBe(outside);
    rerender(<Harness open={false} />);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(outside);
  });
});

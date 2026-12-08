import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { UserDb } from '../../local-db/user-db.ts';
import { RestTimer } from './RestTimer.tsx';
import { getRestEnd, setRestEnd } from './workout.ts';

let db: UserDb;
let clock: number;
beforeEach(() => {
  db = new UserDb(`rt-${Math.random()}`);
  clock = 1_000_000;
});
afterEach(cleanup);

describe('RestTimer (CA-24, CA-25)', () => {
  it('sin descanso en curso no muestra nada', async () => {
    render(<RestTimer db={db} now={() => clock} />);
    await act(async () => undefined);
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('al volver a la app (visibilitychange) el tiempo restante sale de la hora de término, no de un contador', async () => {
    await setRestEnd(db, clock + 90_000);
    render(<RestTimer db={db} now={() => clock} />);
    expect((await screen.findByRole('timer')).textContent).toBe('1:30');
    clock += 61_000; // el teléfono estuvo bloqueado
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    await waitFor(() => expect(screen.getByRole('timer').textContent).toBe('0:29'));
  });

  it('+15 s y −15 s ajustan la hora de término; al terminar avisa una vez con role=status y se cierra', async () => {
    await setRestEnd(db, clock + 30_000);
    render(<RestTimer db={db} now={() => clock} />);
    fireEvent.click(await screen.findByRole('button', { name: '+15 s: sumar 15 segundos' }));
    await waitFor(async () => expect(await getRestEnd(db)).toBe(clock + 45_000));
    fireEvent.click(screen.getByRole('button', { name: '−15 s: quitar 15 segundos' }));
    await waitFor(async () => expect(await getRestEnd(db)).toBe(clock + 30_000));
    clock += 31_000;
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect((await screen.findByRole('status')).textContent).toBe('Descanso terminado');
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    await waitFor(async () => expect(await getRestEnd(db)).toBeNull());
  });
});

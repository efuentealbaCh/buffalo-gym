import { frameAt } from '@app/shared';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnimationPlayer, positionTimes } from './AnimationPlayer.tsx';
import { seed } from './test-fixtures.ts';

const squat = seed('Barbell back squat');
const curl = seed('Dumbbell curl');

/** `requestAnimationFrame` y reloj falsos: `step(ms)` avanza el reloj y ejecuta el cuadro pendiente. */
function stubFrames() {
  let nowMs = 1000;
  let nextId = 1;
  const pending = new Map<number, (t: number) => void>();
  let requested = 0;
  vi.stubGlobal('requestAnimationFrame', (cb: (t: number) => void) => {
    requested++;
    const id = nextId++;
    pending.set(id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => void pending.delete(id));
  vi.spyOn(performance, 'now').mockImplementation(() => nowMs);
  return {
    pending: () => pending.size,
    requested: () => requested,
    step(ms: number) {
      nowMs += ms;
      const [id, cb] = [...pending][0] ?? [];
      if (id !== undefined) {
        pending.delete(id);
        act(() => cb?.(nowMs));
      }
    },
  };
}

/** La cabeza es una pieza rígida: el origen de su matriz es el centro de la cabeza del motor. */
const headX = (container: HTMLElement) => Number(/matrix\((?:\S+ ){4}(\S+) /u.exec(container.querySelector('[data-k="T:hd"]')?.getAttribute('transform') ?? '')?.[1]);
const expectedHeadX = (anim: typeof squat, t: number) => Math.round(frameAt(anim, t).frame.points.headCenter.x * 100) / 100;

const props = { exerciseName: 'Sentadilla con barra', anim: squat, active: true, showNotice: true, reduced: false, muscles: { primary: 'quadriceps' as const, secondary: ['glutes' as const] } };

let frames: ReturnType<typeof stubFrames>;
beforeEach(() => {
  frames = stubFrames();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AnimationPlayer: reproducción', () => {
  it('arranca sola y mueve la figura escribiendo atributos (sin volver a montar el SVG)', () => {
    const { container } = render(<AnimationPlayer {...props} />);
    const svg = container.querySelector('svg.an');
    const head = container.querySelector('[data-k="T:hd"]');
    expect(headX(container)).toBe(expectedHeadX(squat, 0));
    frames.step(1000);
    expect(headX(container)).toBe(expectedHeadX(squat, 1000));
    expect(container.querySelector('svg.an')).toBe(svg);
    expect(container.querySelector('[data-k="T:hd"]')).toBe(head);
  });

  it('Pausar deja de pedir cuadros y el botón pasa a Reanudar; al reanudar sigue donde iba', () => {
    const { container } = render(<AnimationPlayer {...props} />);
    frames.step(500);
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(frames.pending()).toBe(0);
    const frozen = headX(container);
    frames.step(3000);
    expect(headX(container)).toBe(frozen);
    fireEvent.click(screen.getByRole('button', { name: 'Reanudar' }));
    frames.step(100);
    expect(headX(container)).toBe(expectedHeadX(squat, 600));
  });

  it('Reiniciar vuelve a t = 0', () => {
    const { container } = render(<AnimationPlayer {...props} />);
    frames.step(1500);
    expect(headX(container)).not.toBe(expectedHeadX(squat, 0));
    fireEvent.click(screen.getByRole('button', { name: /Reiniciar/u }));
    expect(headX(container)).toBe(expectedHeadX(squat, 0));
  });

  it('a 0,5× avanza a la mitad', () => {
    const { container } = render(<AnimationPlayer {...props} />);
    fireEvent.click(screen.getByRole('button', { name: /0,5×/u }));
    frames.step(1000);
    expect(headX(container)).toBe(expectedHeadX(squat, 500));
  });

  it('con la hoja en otra pestaña (active=false) no pide cuadros', () => {
    render(<AnimationPlayer {...props} active={false} />);
    expect(frames.requested()).toBe(0);
  });

  it('el chip de fase muestra texto y cambia con el tramo; el mapa compacto sigue la intensidad', () => {
    const { container } = render(<AnimationPlayer {...props} />);
    const chip = () => container.querySelector('.exec-chip')?.textContent;
    const mini = () => container.querySelector('.exec-mini')?.getAttribute('data-intensity');
    expect(chip()).toBe('Reposo');
    expect(mini()).toBe('normal');
    frames.step(800); // tramo de bajada: excéntrica
    expect(chip()).toBe('Regreso lento');
    frames.step(1000); // t = 1800: pausa isométrica abajo
    expect(chip()).toBe('Pausa tensa');
    expect(mini()).toBe('strong');
    expect(container.querySelector('svg.an')?.getAttribute('data-intensity')).toBe('strong');
    frames.step(300); // t = 2100: subida concéntrica
    expect(chip()).toBe('Esfuerzo');
  });
});

describe('AnimationPlayer: accesibilidad y contenido', () => {
  it('el escenario es una imagen con el nombre de la animación y su descripción; lo visual va oculto', () => {
    const { container } = render(<AnimationPlayer {...props} />);
    const stage = screen.getByRole('img', { name: `Animación de Sentadilla con barra. ${squat.alt}` });
    expect(stage.className).toContain('exec-stage');
    expect(container.querySelector('.exec-chips')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.exec-mini')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('svg.an')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull();
  });

  it('CAV-17: el escenario solo lleva la figura; chip, controles y bloque de músculos van debajo, en ese orden', () => {
    const { container } = render(<AnimationPlayer {...props} />);
    const stage = container.querySelector('.exec-stage')!;
    expect(stage.querySelector('.exec-chip, .exec-mini')).toBeNull();
    expect([...stage.children].map((c) => c.tagName.toLowerCase())).toEqual(['svg']);
    const chip = container.querySelector('.exec-chips')!;
    const pause = screen.getByRole('button', { name: 'Pausar' });
    const block = container.querySelector('.exec-muscles')!;
    const follows = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(stage, chip)).toBe(true);
    expect(follows(chip, pause)).toBe(true);
    expect(follows(pause, block)).toBe(true);
    expect(block.querySelector('.exec-mini')).not.toBeNull();
    expect(block.querySelector('.mm-list')).not.toBeNull();
  });

  it('los controles, normales o con movimiento reducido, van juntos en .exec-own-ctl (la ventana baja los sube sobre el chip)', () => {
    for (const reduced of [false, true]) {
      const { container, unmount } = render(<AnimationPlayer {...props} reduced={reduced} />);
      const ctl = container.querySelector('.exec-own > .exec-own-ctl')!;
      expect(ctl, String(reduced)).not.toBeNull();
      expect(within(ctl as HTMLElement).getByRole('button', { name: reduced ? 'Reproducir' : 'Pausar' })).toBeTruthy();
      expect(ctl.querySelector('.exec-speed')).not.toBeNull();
      unmount();
    }
  });

  it('con movimiento reducido el orden es el mismo, con el selector en lugar de los controles', () => {
    const { container } = render(<AnimationPlayer {...props} reduced />);
    const chip = container.querySelector('.exec-chips')!;
    const play = screen.getByRole('button', { name: 'Reproducir' });
    expect(Boolean(chip.compareDocumentPosition(play) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(play.compareDocumentPosition(container.querySelector('.exec-muscles')!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
  });

  it('la figura no lleva style ni fill/stroke en línea (CSP)', () => {
    const { container } = render(<AnimationPlayer {...props} />);
    expect(container.querySelector('svg [style]')).toBeNull();
    // Solo la trama va como atributo `fill="url(#…)"` (presentación, no `style`): la de la figura y la de la muestra de la leyenda.
    expect(container.querySelector('svg [stroke], svg [fill]:not(.an-m2):not(.sw-s)')).toBeNull();
    expect(container.querySelector('.mm-legend .sw-s')?.getAttribute('fill')).toMatch(/^url\(#mm-sw-/u);
  });

  it('lista los músculos del catálogo en texto y dibuja los husos en la figura', () => {
    const { container } = render(<AnimationPlayer {...props} />);
    expect(screen.getByText(/Cuádriceps/u)).toBeTruthy();
    expect(container.querySelector('[data-region="quadriceps"]')).not.toBeNull();
  });

  it('sin músculos no hay mapa compacto ni husos', () => {
    const { container } = render(<AnimationPlayer {...props} muscles={undefined} />);
    expect(container.querySelector('.exec-mini')).toBeNull();
    expect(container.querySelector('.an-m1')).toBeNull();
  });

  it('el crédito sale del autor del patrón y el aviso orientativo se muestra si corresponde', () => {
    const { rerender } = render(<AnimationPlayer {...props} />);
    expect(screen.getByText('Animación hecha para Buffalo Gym con un asistente de IA. Licencia Apache-2.0.')).toBeTruthy();
    expect(screen.getByText(/Demostración y consejos orientativos/u)).toBeTruthy();
    rerender(<AnimationPlayer {...props} anim={{ ...squat, author: 'human' }} showNotice={false} />);
    expect(screen.getByText('Animación propia de Buffalo Gym.')).toBeTruthy();
    expect(screen.queryByText(/orientativos/u)).toBeNull();
    expect(document.querySelector('.exec-credit a')).toBeNull();
  });
});

describe('AnimationPlayer: movimiento reducido', () => {
  it('no arranca ni pide ningún cuadro; muestra el fotograma 0 y el selector de posiciones', () => {
    const { container } = render(<AnimationPlayer {...props} reduced />);
    expect(frames.requested()).toBe(0);
    expect(headX(container)).toBe(expectedHeadX(squat, 0));
    expect(screen.getByText(/Tienes activado «reducir movimiento»/u)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Posición 1 de 2' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeTruthy();
  });

  it('elegir una posición cambia la pose al instante, sin animar', () => {
    const { container } = render(<AnimationPlayer {...props} reduced />);
    fireEvent.click(screen.getByRole('button', { name: 'Posición 2 de 2' }));
    expect(headX(container)).toBe(expectedHeadX(squat, positionTimes(squat)[1]!));
    expect(headX(container)).not.toBe(expectedHeadX(squat, 0));
    expect(screen.getByRole('button', { name: 'Posición 2 de 2' }).getAttribute('aria-pressed')).toBe('true');
    expect(frames.requested()).toBe(0);
  });

  it('«Reproducir» hace un solo ciclo y se detiene', () => {
    const { container } = render(<AnimationPlayer {...props} reduced />);
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    expect(frames.pending()).toBe(1);
    frames.step(1500);
    expect(headX(container)).toBe(expectedHeadX(squat, 1500));
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
    frames.step(2000);
    expect(frames.pending()).toBe(0);
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeTruthy();
    expect(headX(container)).toBe(expectedHeadX(squat, 0));
  });

  it('la preferencia cambia con la hoja abierta: se detiene al momento', () => {
    const { rerender } = render(<AnimationPlayer {...props} />);
    expect(frames.pending()).toBe(1);
    rerender(<AnimationPlayer {...props} reduced />);
    expect(frames.pending()).toBe(0);
  });
});

describe('positionTimes', () => {
  it('da el inicio de cada fotograma del selector', () => {
    expect(positionTimes(squat)).toEqual([0, 1700]);
    expect(positionTimes(curl)).toEqual([0, 1200]);
  });

  it('omite los fotogramas con selector falso', () => {
    const anim = { ...squat, keyframes: squat.keyframes.map((k, i) => (i === 1 ? { ...k, selector: false } : k)) };
    expect(positionTimes(anim)).toEqual([0]);
  });
});

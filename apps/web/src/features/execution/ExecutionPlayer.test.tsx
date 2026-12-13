import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInRouter } from '../../test/render.tsx';
import { ExecutionPlayer } from './ExecutionPlayer.tsx';
import { CLIP_CACHE, mediaUrl } from './media-cache.ts';
import { setSaveDemos } from './save-setting.ts';
import { setupMedia, stubMatchMedia, stubMediaElement, stubOnline } from './player-test-utils.tsx';

beforeEach(() => {
  stubMatchMedia();
  stubOnline(true);
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const mount = (props: Partial<React.ComponentProps<typeof ExecutionPlayer>> & { media: React.ComponentProps<typeof ExecutionPlayer>['media'] }) =>
  renderInRouter(<ExecutionPlayer exerciseName="Press de banca" active showNotice {...props} />);

function loadImages(container: HTMLElement) {
  for (const img of container.querySelectorAll('img')) fireEvent.load(img);
}

describe('sin demostración', () => {
  it('muestra «Sin demostración todavía» y el atajo a los consejos', async () => {
    const onGoTips = vi.fn();
    await mount({ media: null, onGoTips });
    expect(screen.getByRole('heading', { name: 'Sin demostración todavía' })).toBeTruthy();
    expect(screen.getByText('Aún no tenemos una animación de este ejercicio. Lee los consejos de técnica.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Leer los consejos' }));
    expect(onGoTips).toHaveBeenCalledOnce();
  });

  it('sin el atajo (escritorio, los consejos ya están al lado) no muestra el botón', async () => {
    await mount({ media: null });
    expect(screen.queryByRole('button', { name: 'Leer los consejos' })).toBeNull();
  });
});

describe('dos poses (sin clip)', () => {
  it('cargando: estado con texto y sin controles hasta que llegan las dos imágenes', async () => {
    const { media } = setupMedia();
    const { container } = await mount({ media });
    expect(screen.getByRole('status').textContent).toContain('Cargando animación…');
    expect(screen.queryByRole('button', { name: 'Pausar' })).toBeNull();
    const [first, second] = [...container.querySelectorAll('img')];
    fireEvent.load(first!);
    expect(screen.queryByRole('button', { name: 'Pausar' })).toBeNull();
    fireEvent.load(second!);
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
  });

  it('listo: escenario con nombre accesible, chips, controles, crédito y aviso orientativo', async () => {
    const { media } = setupMedia();
    const { container } = await mount({ media });
    loadImages(container);
    const stage = screen.getByRole('img', { name: /Animación de Press de banca: pasa de la posición 1 a la posición 2 y vuelve/u });
    expect(stage.getAttribute('aria-label')).toContain('Los pasos escritos están en Consejos.');
    expect(screen.getByText('Posición 1')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reiniciar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '0,5×, velocidad media' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: '1×, velocidad normal' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(/Ilustraciones: Everkinetic · «Obra Bench Press» · CC BY-SA 4.0/u)).toBeTruthy();
    expect(screen.getByText(/Demostración y consejos orientativos/u)).toBeTruthy();
    // Solo se piden las dos poses del mismo origen.
    const sources = [...container.querySelectorAll('img')].map((i) => i.getAttribute('src'));
    expect(sources).toEqual([mediaUrl(media.pose1.file), mediaUrl(media.pose2.file)]);
  });

  it('showNotice=false (escritorio) no repite el aviso en la columna de la animación', async () => {
    const { media } = setupMedia();
    const { container } = await mount({ media, showNotice: false });
    loadImages(container);
    expect(screen.queryByText(/Demostración y consejos orientativos/u)).toBeNull();
  });

  it('Pausar cambia a Reanudar (siempre hay un botón de pausa) y la velocidad cambia el pulsado', async () => {
    const { media } = setupMedia();
    const { container } = await mount({ media });
    loadImages(container);
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(screen.getByRole('button', { name: 'Reanudar' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '0,5×, velocidad media' }));
    expect(screen.getByRole('button', { name: '0,5×, velocidad media' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: '1×, velocidad normal' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('con error de red muestra el aviso con reintento y los consejos siguen disponibles', async () => {
    const { media } = setupMedia();
    const { container } = await mount({ media });
    fireEvent.error(container.querySelector('img')!);
    const alert = screen.getByRole('alert');
    expect(within(alert).getByText('No pudimos cargar la animación')).toBeTruthy();
    expect(within(alert).getByText(/Los consejos siguen disponibles/u)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('status').textContent).toContain('Cargando animación…');
  });

  it('sin conexión y sin las imágenes guardadas: «Esta demostración no está guardada», nunca un error rojo', async () => {
    stubOnline(false);
    const { media } = setupMedia();
    const onGoTips = vi.fn();
    const { container } = await mount({ media, onGoTips });
    fireEvent.error(container.querySelector('img')!);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Esta demostración no está guardada')).toBeTruthy();
    expect(screen.getByText('Sin conexión no se puede ver. Mientras tanto, lee los consejos.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Leer los consejos' }));
    expect(onGoTips).toHaveBeenCalled();
  });
});

describe('movimiento reducido', () => {
  beforeEach(() => stubMatchMedia({ reduced: true }));

  it('no arranca sola: aviso, selector de posiciones y «Reproducir»', async () => {
    const { media } = setupMedia();
    const { container } = await mount({ media });
    loadImages(container);
    expect(screen.getByText('Tienes activado «reducir movimiento», así que la animación no se reproduce sola.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pausar' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeTruthy();
    const group = screen.getByRole('group', { name: 'Ver posición' });
    expect(within(group).getByRole('button', { name: 'Posición 1' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(group).getByRole('button', { name: 'Posición 2' }));
    expect(within(group).getByRole('button', { name: 'Posición 2' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('«Reproducir» arranca un ciclo y ofrece Pausar mientras dura', async () => {
    const { media } = setupMedia();
    const { container } = await mount({ media });
    loadImages(container);
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
  });
});

describe('clip', () => {
  it('con «Guardar demostraciones» activado (por defecto) lo guarda verificado y lo reproduce desde el mismo origen', async () => {
    const { media, fake, fetchSpy } = setupMedia({ withClip: true });
    const { play } = stubMediaElement();
    const { container } = await mount({ media });
    await screen.findByText('Guardada en tu teléfono');
    expect(fake.stores.get(CLIP_CACHE)?.has(mediaUrl(media.clip!.file))).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const video = container.querySelector('video')!;
    expect(video.getAttribute('src')).toBe(mediaUrl(media.clip!.file));
    expect(video.poster).toContain(media.pose1.file);
    expect(video.muted).toBe(true);
    expect(video.hasAttribute('playsinline')).toBe(true);
    expect(video.getAttribute('preload')).toBe('none');
    expect(video.getAttribute('crossorigin')).toBe('anonymous');
    expect(video.loop).toBe(true);
    expect(video.hasAttribute('controls')).toBe(false);
    expect(video.hasAttribute('autoplay')).toBe(false);
    expect(video.getAttribute('aria-hidden')).toBe('true');
    await waitFor(() => expect(play).toHaveBeenCalled());
    expect(screen.getByRole('img', { name: /Vídeo de Press de banca, sin sonido/u })).toBeTruthy();
    expect(screen.getByText(/Vídeo: Autor 0 · «Obra Bench Press» · CC BY-SA 4.0/u)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Descargar para ver sin conexión/u })).toBeNull();
  });

  it('Pausar, Reanudar, Reiniciar y la velocidad actúan sobre el vídeo', async () => {
    const { media } = setupMedia({ withClip: true });
    const { play, pause } = stubMediaElement();
    const { container } = await mount({ media });
    await screen.findByText('Guardada en tu teléfono');
    const video = container.querySelector('video')!;
    await waitFor(() => expect(play).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(pause).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Reanudar' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '0,5×, velocidad media' }));
    expect(video.playbackRate).toBe(0.5);
    video.currentTime = 1.5;
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar' }));
    expect(video.currentTime).toBe(0);
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
  });

  it('con el ajuste desactivado lo reproduce desde la red y ofrece descargar con su tamaño', async () => {
    setSaveDemos(false);
    const { media, fake } = setupMedia({ withClip: true });
    stubMediaElement();
    const { container } = await mount({ media });
    const download = await screen.findByRole('button', { name: /Descargar para ver sin conexión \(2 KB\)/u });
    expect(container.querySelector('video')).toBeTruthy();
    expect(fake.stores.get(CLIP_CACHE)?.size ?? 0).toBe(0);
    fireEvent.click(download);
    await screen.findByText('Guardada en tu teléfono');
    expect(fake.stores.get(CLIP_CACHE)?.has(mediaUrl(media.clip!.file))).toBe(true);
  });

  it('«Quitar» borra la demostración guardada y vuelve a ofrecer la descarga', async () => {
    setSaveDemos(false);
    const { media, fake } = setupMedia({ withClip: true });
    stubMediaElement();
    await mount({ media });
    fireEvent.click(await screen.findByRole('button', { name: /Descargar para ver sin conexión/u }));
    await screen.findByText('Guardada en tu teléfono');
    fireEvent.click(screen.getByRole('button', { name: 'Quitar la demostración guardada en tu teléfono' }));
    await screen.findByRole('button', { name: /Descargar para ver sin conexión/u });
    expect(fake.stores.get(CLIP_CACHE)?.size).toBe(0);
  });

  it('sin conexión y sin guardar: muestra las poses con su aviso, no el vídeo', async () => {
    stubOnline(false);
    const { media } = setupMedia({ withClip: true });
    const { container } = await mount({ media });
    await screen.findByText('Sin conexión se ven las posiciones guardadas. El vídeo no está guardado en este teléfono.');
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelectorAll('img')).toHaveLength(2);
  });

  it('sin conexión pero guardado: reproduce el vídeo', async () => {
    const { media } = setupMedia({ withClip: true });
    stubMediaElement();
    const first = await mount({ media });
    await screen.findByText('Guardada en tu teléfono');
    first.unmount();
    stubOnline(false);
    const { container } = await mount({ media });
    await screen.findByText('Guardada en tu teléfono');
    expect(container.querySelector('video')).toBeTruthy();
  });

  it('sin espacio: avisa con la acción «Borrar demostraciones» y reproduce igual desde la red', async () => {
    const { media } = setupMedia({ withClip: true, quotaBytes: 10 });
    stubMediaElement();
    const { container } = await mount({ media });
    expect(await screen.findByText('No hay espacio para guardar esta demostración')).toBeTruthy();
    expect(screen.getByText(/El teléfono no tiene espacio suficiente/u)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Borrar demostraciones' }).getAttribute('href')).toBe('/cuenta');
    expect(container.querySelector('video')).toBeTruthy();
  });

  it('un archivo que no coincide con su sha256 no se guarda ni se reproduce: con conexión caen las poses, sin error rojo', async () => {
    const { media, clips, fake } = setupMedia({ withClip: true });
    clips.set(media.clip!.file, new Uint8Array(1500).fill(1));
    const { container } = await mount({ media });
    await waitFor(() => expect(container.querySelectorAll('img')).toHaveLength(2));
    expect(container.querySelector('video')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(fake.stores.get(CLIP_CACHE)?.size ?? 0).toBe(0);
  });

  it('si el vídeo falla con conexión (onError) caen las poses; solo si también fallan las poses sale el error con reintento', async () => {
    setSaveDemos(false);
    const { media } = setupMedia({ withClip: true });
    stubMediaElement();
    const { container } = await mount({ media });
    await screen.findByRole('button', { name: /Descargar para ver sin conexión/u });
    fireEvent.error(container.querySelector('video')!);
    await waitFor(() => expect(container.querySelector('video')).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText(/Sin conexión se ven las posiciones guardadas/u)).toBeNull();
    const poses = container.querySelectorAll('img');
    expect(poses).toHaveLength(2);
    fireEvent.error(poses[0]!);
    const alert = screen.getByRole('alert');
    expect(within(alert).getByText('No pudimos cargar la animación')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
  });

  it('un fallo de red al guardar (network) con conexión también cae a las poses', async () => {
    const { media, fetchSpy } = setupMedia({ withClip: true });
    fetchSpy.mockResolvedValue(new Response('x', { status: 500 }));
    const { container } = await mount({ media });
    await waitFor(() => expect(container.querySelectorAll('img')).toHaveLength(2));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('mientras se guarda dice «Guardando para ver sin conexión…»', async () => {
    const { media, fetchSpy } = setupMedia({ withClip: true });
    let release: (r: Response) => void = () => undefined;
    fetchSpy.mockImplementation(() => new Promise<Response>((resolve) => (release = resolve)));
    await mount({ media });
    expect((await screen.findByRole('status')).textContent).toContain('Guardando para ver sin conexión…');
    await act(async () => release(new Response('x', { status: 500 })));
  });

  it('con movimiento reducido el vídeo no arranca: poses fijas, selector y «Reproducir»', async () => {
    stubMatchMedia({ reduced: true });
    const { media } = setupMedia({ withClip: true });
    const { play } = stubMediaElement();
    const { container } = await mount({ media });
    await screen.findByText('Guardada en tu teléfono');
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Ver posición' })).toBeTruthy();
    const video = container.querySelector('video');
    expect(video === null || video.loop === false).toBe(true);
  });
});

describe('créditos por licencia', () => {
  it('dominio público (CDC) usa la fórmula del CDC', async () => {
    const { media } = setupMedia({ withClip: true, license: 'Public domain' });
    stubMediaElement();
    await mount({ media });
    expect(await screen.findByText(/Fuente: CDC, «Growing Stronger»\. Dominio público en EE\. UU\./u)).toBeTruthy();
  });

  it('CC BY usa la fórmula «Vídeo: autor · título · licencia · Cambios»', async () => {
    const { media } = setupMedia({ withClip: true, license: 'CC BY 4.0' });
    stubMediaElement();
    await mount({ media });
    expect(await screen.findByText(/Vídeo: Autor 0 · «Obra Bench Press» · CC BY 4\.0 · Cambios: Recortado/u)).toBeTruthy();
  });

  it('los enlaces a la fuente y la licencia abren fuera solo al tocarlos (noopener noreferrer)', async () => {
    const { media } = setupMedia();
    const { container } = await mount({ media });
    loadImages(container);
    const source = screen.getByRole('link', { name: 'Fuente' });
    expect(source.getAttribute('href')).toBe('https://example.org/origen/bench-press');
    expect(source.getAttribute('target')).toBe('_blank');
    expect(source.getAttribute('rel')).toBe('noopener noreferrer');
    expect(screen.getByRole('link', { name: 'Licencia' }).getAttribute('rel')).toBe('noopener noreferrer');
  });
});

describe('regiones de estado (2.2 y 4.1.3)', () => {
  it('el estado de carga es una región hermana del escenario, no un hijo del role=img, y sigue montada al terminar', async () => {
    const { media } = setupMedia();
    const { container } = await mount({ media });
    const status = screen.getByRole('status');
    const stage = screen.getByRole('img', { name: /Animación de Press de banca/u });
    expect(stage.contains(status)).toBe(false);
    expect(stage.querySelector('[role="status"]')).toBeNull();
    expect(status.textContent).toBe('Cargando animación…');
    loadImages(container);
    expect(screen.getByRole('status')).toBe(status);
    expect(status.textContent).toBe('');
  });

  it('mientras se comprueba o guarda el clip, la región también es hermana del escenario', async () => {
    const { media, fetchSpy } = setupMedia({ withClip: true });
    let release: (r: Response) => void = () => undefined;
    fetchSpy.mockImplementation(() => new Promise<Response>((resolve) => (release = resolve)));
    await mount({ media });
    const status = await screen.findByRole('status');
    expect(status.textContent).toBe('Guardando para ver sin conexión…');
    expect(status.closest('[role="img"]')).toBeNull();
    await act(async () => release(new Response('x', { status: 500 })));
  });
});

describe('foco tras las acciones que cambian la pantalla (2.4.3)', () => {
  const withTitle = (media: React.ComponentProps<typeof ExecutionPlayer>['media']) =>
    renderInRouter(
      <>
        <h2 id="exec-title" tabIndex={-1}>
          Cómo se hace
        </h2>
        <ExecutionPlayer exerciseName="Press de banca" active showNotice focusId="exec-title" media={media} />
      </>,
    );

  it('Reintentar devuelve el foco al título de la hoja, no a <body>', async () => {
    const { media } = setupMedia();
    const { container } = await withTitle(media);
    fireEvent.error(container.querySelector('img')!);
    const retry = screen.getByRole('button', { name: 'Reintentar' });
    retry.focus();
    fireEvent.click(retry);
    expect(document.activeElement).toBe(document.getElementById('exec-title'));
  });

  it('Descargar y Quitar devuelven el foco al título de la hoja', async () => {
    setSaveDemos(false);
    const { media } = setupMedia({ withClip: true });
    stubMediaElement();
    await withTitle(media);
    const download = await screen.findByRole('button', { name: /Descargar para ver sin conexión/u });
    download.focus();
    fireEvent.click(download);
    expect(document.activeElement).toBe(document.getElementById('exec-title'));
    const remove = await screen.findByRole('button', { name: 'Quitar la demostración guardada en tu teléfono' });
    remove.focus();
    fireEvent.click(remove);
    await screen.findByRole('button', { name: /Descargar para ver sin conexión/u });
    expect(document.activeElement).toBe(document.getElementById('exec-title'));
  });
});

describe('movimiento reducido: reanudar de verdad', () => {
  beforeEach(() => stubMatchMedia({ reduced: true }));

  it('poses: tras pausar un ciclo el botón dice «Reanudar» y retoma, no vuelve a «Reproducir»', async () => {
    const { media } = setupMedia();
    const { container } = await mount({ media });
    loadImages(container);
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(screen.queryByRole('button', { name: 'Reproducir' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reanudar' }));
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
  });

  it('clip: «Reanudar» sigue donde iba el vídeo (no lo reinicia)', async () => {
    const { media } = setupMedia({ withClip: true });
    stubMediaElement();
    const { container } = await mount({ media });
    await screen.findByText('Guardada en tu teléfono');
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    const video = container.querySelector('video')!;
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    video.currentTime = 2;
    fireEvent.click(screen.getByRole('button', { name: 'Reanudar' }));
    expect(video.currentTime).toBe(2);
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
  });

  it('clip: las dos poses se piden desde el inicio y si una falla cae al estado de poses/sin conexión', async () => {
    const { media } = setupMedia({ withClip: true });
    stubMediaElement();
    const { container } = await mount({ media });
    await screen.findByText('Guardada en tu teléfono');
    const imgs = [...container.querySelectorAll('img')];
    expect(imgs.map((i) => i.getAttribute('src'))).toEqual([mediaUrl(media.pose1.file), mediaUrl(media.pose2.file)]);
    fireEvent.error(imgs[0]!);
    await waitFor(() => expect(container.querySelector('video')).toBeNull());
  });
});

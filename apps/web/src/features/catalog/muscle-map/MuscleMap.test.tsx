import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MuscleMap, Swatch } from './MuscleMap.tsx';

afterEach(cleanup);

const state = (view: 'f' | 'p', region: string) => {
  const g = document.querySelector(`svg.mm-${view} g[data-region="${region}"]`);
  expect(g, `${view}/${region}`).not.toBeNull();
  return g?.getAttribute('data-state') ?? null;
};

describe('MuscleMap: ejercicio con principal y secundarios (CA-86, CA-87, CA-93, CA-94)', () => {
  function bench() {
    render(<MuscleMap exerciseName="Press de banca con barra" primary="pectorals" secondary={['triceps', 'front_delts']} />);
  }

  it('muestra las dos vistas con título visible y ambos dibujos ocultos a lectores', () => {
    bench();
    expect(screen.getByText('Vista frontal')).toBeTruthy();
    expect(screen.getByText('Vista posterior')).toBeTruthy();
    const svgs = document.querySelectorAll('svg.mm');
    expect(svgs).toHaveLength(2);
    svgs.forEach((svg) => expect(svg.closest('[aria-hidden="true"]')).not.toBeNull());
  });

  it('resalta el principal y los secundarios en la vista que los muestra', () => {
    bench();
    expect(state('f', 'pectoral-upper')).toBe('primary');
    expect(state('f', 'pectoral-lower')).toBe('primary');
    expect(state('f', 'deltoid-front')).toBe('secondary');
    expect(state('p', 'triceps')).toBe('secondary');
    expect(state('f', 'quadriceps')).toBeNull();
    expect(state('p', 'lats')).toBeNull();
  });

  it('da un solo nombre accesible con la lista «Principal: …; Secundarios: …» (CA-93)', () => {
    bench();
    const named = screen.getAllByRole('img');
    expect(named).toHaveLength(1);
    expect(named[0]?.getAttribute('aria-label')).toBe('Press de banca con barra. Principal: Pectoral; Secundarios: Tríceps y Deltoides anterior.');
    // La misma lista es visible para todos.
    expect(within(named[0] as HTMLElement).getByText('Principal: Pectoral')).toBeTruthy();
    expect(within(named[0] as HTMLElement).getByText('Secundarios: Tríceps y Deltoides anterior')).toBeTruthy();
  });

  it('la leyenda trae principal y secundario con muestras no cromáticas (relleno y trama)', () => {
    bench();
    const legend = document.querySelector('.mm-legend') as HTMLElement;
    expect(within(legend).getByText('Principal')).toBeTruthy();
    expect(within(legend).getByText('Secundario')).toBeTruthy();
    expect(legend.querySelector('.sw-p')).not.toBeNull();
    expect(legend.querySelector('.sw-s')).not.toBeNull();
    expect(legend.querySelector('pattern')).not.toBeNull();
  });

  it('cada muestra de secundario usa su propia trama: con dos leyendas en la página, ids distintos y url() a la suya', () => {
    render(
      <>
        <Swatch kind="secondary" />
        <Swatch kind="secondary" />
      </>,
    );
    const swatches = [...document.querySelectorAll('svg.mm-sw')];
    const ids = swatches.map((svg) => svg.querySelector('pattern')!.id);
    expect(new Set(ids).size).toBe(2);
    swatches.forEach((svg, i) => expect(svg.querySelector('.sw-s')!.getAttribute('fill')).toBe(`url(#${ids[i]})`));
  });
});

describe('MuscleMap: variantes', () => {
  it('con un solo secundario usa el singular', () => {
    render(<MuscleMap exerciseName="Dominadas" primary="lats" secondary={['biceps']} />);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Dominadas. Principal: Dorsal ancho; Secundario: Bíceps.');
    expect(screen.getByText('Secundario: Bíceps')).toBeTruthy();
  });

  it('sin secundarios resalta solo el principal, lo dice en texto y la leyenda solo trae «Principal» (CA-90)', () => {
    render(<MuscleMap exerciseName="Elevaciones laterales" primary="side_delts" secondary={[]} />);
    expect(screen.getByText('Sin músculos secundarios registrados.')).toBeTruthy();
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Elevaciones laterales. Principal: Deltoides lateral; sin músculos secundarios.');
    expect(document.querySelectorAll('[data-state="secondary"]')).toHaveLength(0);
    expect(document.querySelector('.mm-legend .sw-s')).toBeNull();
    expect(document.querySelector('.mm-legend .sw-p')).not.toBeNull();
    expect(state('f', 'deltoid-side')).toBe('primary');
    expect(state('p', 'deltoid-side')).toBe('primary');
  });

  it('un secundario redundante o repetido no agrega muestra de secundario y no se repite en la lista', () => {
    render(<MuscleMap exerciseName="Prueba" primary="pectorals" secondary={['upper_pectorals', 'pectorals', 'upper_pectorals']} />);
    expect(screen.getByText('Secundario: Pectoral superior')).toBeTruthy();
    expect(document.querySelector('.mm-legend .sw-s')).toBeNull();
    expect(document.querySelectorAll('[data-state="secondary"]')).toHaveLength(0);
  });

  it('músculo profundo: nombra el músculo real, avisa que es aproximado y aclara el psoas (CA-88, NF-20)', () => {
    render(<MuscleMap exerciseName="Elevación de rodillas" primary="hip_flexors" secondary={['soleus']} />);
    expect(screen.getByText('Principal: Flexores de cadera (psoas)')).toBeTruthy();
    expect(screen.getByText('Es un músculo profundo: el mapa marca la zona visible más cercana.')).toBeTruthy();
    expect(screen.getByText('Psoas: músculo profundo de la cadera que sube el muslo hacia el tronco.')).toBeTruthy();
    expect(screen.getByText('Sóleo: músculo profundo de la pantorrilla, bajo el gemelo.')).toBeTruthy();
    expect(state('f', 'hip-front')).toBe('primary');
  });

  it('core resalta abdomen, oblicuos y lumbar con su nota (CA-89)', () => {
    render(<MuscleMap exerciseName="Plancha" primary="core" secondary={['rectus_abdominis']} />);
    expect(screen.getByText('Trabaja la zona central: abdomen, oblicuos y lumbar.')).toBeTruthy();
    expect(state('f', 'abs-upper')).toBe('primary');
    expect(state('f', 'obliques')).toBe('primary');
    expect(state('p', 'lower-back')).toBe('primary');
    expect(state('f', 'quadriceps')).toBeNull();
  });

  it('cuerpo completo resalta todas las regiones con su nota (CA-89)', () => {
    render(<MuscleMap exerciseName="Burpees" primary="full_body" secondary={[]} />);
    expect(screen.getByText('Trabaja todo el cuerpo, por eso se resalta la figura completa.')).toBeTruthy();
    const regions = document.querySelectorAll('g[data-region]');
    expect(regions).toHaveLength(30);
    regions.forEach((g) => expect(g.getAttribute('data-state')).toBe('primary'));
    // La silueta y el contorno nunca se resaltan.
    expect(document.querySelectorAll('[data-state]')).toHaveLength(30);
  });

  it('principal no dibujable: no dibuja figuras ni resalta nada, explica el motivo y lista los músculos (CA-89)', () => {
    render(<MuscleMap exerciseName="Trote en cinta" primary="cardiovascular" secondary={['quadriceps']} />);
    expect(document.querySelectorAll('svg.mm')).toHaveLength(0);
    expect(document.querySelectorAll('[data-state]')).toHaveLength(0);
    expect(screen.queryByText('Vista frontal')).toBeNull();
    expect(screen.getByText('Sin zona que marcar')).toBeTruthy();
    expect(screen.getByText('Este ejercicio trabaja sobre todo sistema cardiovascular, que no se puede marcar en el mapa. Abajo ves los músculos que participan.')).toBeTruthy();
    expect(screen.getByText('Principal: Sistema cardiovascular')).toBeTruthy();
    expect(screen.getByText('Secundario: Cuádriceps')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('los nombres no pasan por HTML: un nombre con marcado se muestra como texto', () => {
    render(<MuscleMap exerciseName="<img src=x onerror=alert(1)>" primary="biceps" secondary={[]} />);
    expect(document.querySelector('img')).toBeNull();
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('<img src=x onerror=alert(1)>');
  });
});

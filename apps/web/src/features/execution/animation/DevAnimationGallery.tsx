import { type Muscle, type ResolvedAnimation, checkAnimation, indexAnimations } from '@app/shared';
import { useEffect, useMemo, useState } from 'react';
import { AnimationPlayer } from './AnimationPlayer.tsx';
import { type AnimationLibraryLoad, loadAnimationLibrary } from './library.ts';
import { useReducedMotion } from '../useMediaQuery.ts';

/**
 * Músculos de muestra por ejercicio para la galería (la app los toma del catálogo; la ruta de desarrollo no carga el catálogo).
 * Coinciden con `catalog/own/nombres-ejercicios.csv` y `overrides.csv`. Si falta un ejercicio, la galería no pinta mapa.
 */
export const GALLERY_MUSCLES: Record<string, { primary: Muscle; secondary: readonly Muscle[] }> = {
  'Barbell back squat': { primary: 'quadriceps', secondary: ['glutes', 'adductors', 'spinal_erectors'] },
  'Dumbbell curl': { primary: 'biceps', secondary: ['brachialis', 'brachioradialis', 'forearms'] },
  'Barbell bench press': { primary: 'pectorals', secondary: ['front_delts', 'triceps'] },
  'Push-up': { primary: 'pectorals', secondary: ['front_delts', 'triceps', 'core'] },
  'Barbell row': { primary: 'lats', secondary: ['mid_traps', 'rear_delts', 'biceps', 'spinal_erectors'] },
  'Glute bridge': { primary: 'glutes', secondary: ['hamstrings'] },
  'Dumbbell lateral raise': { primary: 'side_delts', secondary: ['traps'] },
};

function useInView(): [(el: Element | null) => void, boolean] {
  const [el, setEl] = useState<Element | null>(null);
  // Sin IntersectionObserver (jsdom, navegadores viejos) se anima todo.
  const [inView, setInView] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry?.isIntersecting ?? false), { rootMargin: '100px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [el]);
  return [setEl, inView];
}

function Card({ anim, status, reduced }: { anim: ResolvedAnimation; status: string; reduced: boolean }) {
  const [ref, inView] = useInView();
  const issues = useMemo(() => checkAnimation(anim), [anim]);
  return (
    <section ref={ref} className="card dev-an" aria-labelledby={`dev-an-${anim.patternId}-${anim.setup}`}>
      <h2 className="h-s" id={`dev-an-${anim.patternId}-${anim.setup}`}>
        {anim.nameEn}
      </h2>
      <p className="muted sm">
        {anim.patternId} · {anim.setup} · {status} · {anim.view} · ciclo {anim.cycleMs} ms · autoría {anim.author}
      </p>
      <AnimationPlayer anim={anim} exerciseName={anim.nameEn} muscles={GALLERY_MUSCLES[anim.nameEn]} reduced={reduced} active={inView} showNotice={false} />
      <div role="group" aria-label="checkAnimation">
        <p>
          <b>checkAnimation()</b>: {issues.length === 0 ? 'sin incidencias' : `${issues.length} incidencia(s)`}
        </p>
        {issues.length > 0 ? (
          <ul>
            {issues.map((issue) => (
              <li key={`${issue.code}-${issue.detail}`}>
                {issue.code} a los {Math.round(issue.at)} ms: {issue.detail}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

/**
 * Galería de desarrollo (ADR 0016 D2, PC-4): todas las animaciones, borradores incluidos, cada una con su reproductor y el
 * resultado de `checkAnimation()`. Solo en desarrollo: la ruta redirige a `/` en producción. Es la herramienta de revisión de muestras.
 */
export function DevAnimationGallery() {
  const [load, setLoad] = useState<AnimationLibraryLoad | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    void loadAnimationLibrary().then(setLoad);
  }, []);
  const entries = useMemo(() => {
    if (!load) return [];
    const statusOf = new Map(load.library.flatMap((p) => p.exercises.map((e) => [e.nameEn, e.status] as const)));
    return [...indexAnimations(load.library, { includeDraft: true }).values()].map((anim) => ({ anim, status: statusOf.get(anim.nameEn) ?? 'draft' }));
  }, [load]);
  const setTheme = (theme: 'light' | 'dark') => {
    document.documentElement.dataset.theme = theme;
  };

  return (
    <main className="stack-l" style={{ maxWidth: 560, margin: '0 auto', padding: 'var(--s4)' }}>
      <h1 className="h-m">Animaciones (desarrollo)</h1>
      <div className="seg" role="group" aria-label="Tema">
        <button type="button" onClick={() => setTheme('light')}>
          Claro
        </button>
        <button type="button" onClick={() => setTheme('dark')}>
          Oscuro
        </button>
      </div>
      {!load ? <p role="status">Cargando…</p> : null}
      {load && entries.length === 0 ? <p>Sin animaciones ({load.status}).</p> : null}
      {entries.map(({ anim, status }) => (
        <Card key={`${anim.patternId}-${anim.nameEn}`} anim={anim} status={status} reduced={reduced} />
      ))}
    </main>
  );
}

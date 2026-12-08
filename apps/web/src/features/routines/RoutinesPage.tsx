import type { RoutineData } from '@app/shared';
import { Link, useNavigate } from '@tanstack/react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { MoreVertical, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { focusPageTitle } from '../../app/focus.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { applyWrites } from '../../local-db/writes.ts';
import { useExercises } from '../catalog/useExercises.ts';
import { useUserData } from '../user-data/UserData.tsx';
import { MissingExercisesError, findActiveWorkout, startWorkout } from '../workout/workout.ts';
import { duplicateRoutine, estimateMinutes, summarizeRoutine } from './routines.ts';
import { exerciseRefOf } from './refs.ts';

const UNDO_MS = 10_000;

export function routineMeta(routine: RoutineData): string {
  const { exercises, sets } = summarizeRoutine(routine);
  return [t('routines.meta.exercises', { n: exercises }), t('routines.meta.sets', { n: sets }), t('routines.meta.minutes', { min: estimateMinutes(routine) })].join(' · ');
}

/** Rutinas (HU-07, CA-16, CA-17): lista, empezar, duplicar y eliminar con deshacer (la eliminación se confirma pasados 10 s). */
export function RoutinesPage() {
  const { db, deps, limits } = useUserData();
  const navigate = useNavigate();
  const online = useOnline();
  // Sin `loading` en falso, `byId` está vacío y la sesión se crearía sin los ejercicios de la rutina.
  const { byId, loading, catalog } = useExercises();
  const routines = useLiveQuery(() => db.routines.orderBy('position').toArray(), [db]);
  const active = useLiveQuery(async () => (await findActiveWorkout(db)) ?? null, [db]);
  const [menu, setMenu] = useState<RoutineData | null>(null);
  const [confirm, setConfirm] = useState<RoutineData | null>(null);
  const [pending, setPending] = useState<RoutineData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const startingRef = useRef(false);
  const pendingRef = useRef<RoutineData | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const commitDelete = useCallback(
    async (routine: RoutineData) => {
      await applyWrites(db, deps, [{ entity: 'routine', op: 'delete', id: routine.id }]);
    },
    [db, deps],
  );

  const clearPending = useCallback(() => {
    clearTimeout(timer.current);
    pendingRef.current = null;
    setPending(null);
  }, []);

  function requestDelete(routine: RoutineData) {
    if (pendingRef.current) void commitDelete(pendingRef.current); // una segunda eliminación confirma la primera
    clearTimeout(timer.current);
    pendingRef.current = routine;
    setPending(routine);
    timer.current = setTimeout(() => {
      void commitDelete(routine);
      clearPending();
    }, UNDO_MS);
  }

  // Al salir de la pantalla la eliminación pendiente se confirma: no queda nada a medias.
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (pendingRef.current) void commitDelete(pendingRef.current);
    },
    [commitDelete],
  );

  async function start(routine: RoutineData) {
    if (startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    setError(null);
    try {
      await startWorkout(db, deps, { routine, resolve: (id) => exerciseRefOf(byId.get(id)) });
      void navigate({ to: '/sesion' });
    } catch (failure) {
      if (failure instanceof MissingExercisesError) {
        setError(t('catalog.pending'));
        catalog.retry();
      } else setError(t('session.error.storage'));
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  }

  async function duplicate(routine: RoutineData) {
    setMenu(null);
    if ((routines?.length ?? 0) >= limits.routines) {
      setError(t('routines.error.limit', { n: limits.routines }));
      return;
    }
    const position = Math.max(-1, ...(routines ?? []).map((r) => r.position)) + 1;
    await applyWrites(db, deps, [{ entity: 'routine', op: 'upsert', data: duplicateRoutine(routine, deps.uuid(), position, t('routines.copySuffix')) }]);
  }

  const visible = (routines ?? []).filter((r) => r.id !== pending?.id);

  return (
    <div>
      <div className="shell-top">
        <PageTitle className="h-l">{t('nav.routines')}</PageTitle>
        <Link to="/rutinas/nueva" className="ib" aria-label={t('routines.new')}>
          <Plus aria-hidden="true" />
        </Link>
      </div>
      {online ? null : <p className="hint">{t('routines.offline')}</p>}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {active ? (
        <Notice tone="info" title={t('home.resume', { rutina: active.routineName ?? t('home.freeSession') })}>
          <Link to="/sesion" className="btn s">
            {t('home.resume.cta')}
          </Link>
        </Notice>
      ) : null}

      {routines === undefined || loading ? (
        <SkeletonList rows={3} height={96} />
      ) : visible.length === 0 ? (
        <EmptyState
          title={t('routines.empty.title')}
          actions={
            <Link to="/rutinas/nueva" className="btn m">
              {t('routines.empty.cta')}
            </Link>
          }
        >
          {t('routines.empty.body')}
        </EmptyState>
      ) : (
        <ul style={{ marginTop: 'var(--s3)' }}>
          {visible.map((routine) => (
            <li key={routine.id} className="card rt-card">
              <div role="group" aria-labelledby={`rt-${routine.id}`}>
                <div className="rt-head">
                  <Link to="/rutinas/$routineId" params={{ routineId: routine.id }} style={{ textDecoration: 'none', color: 'var(--text)' }}>
                    <b id={`rt-${routine.id}`}>{routine.name}</b>
                    <span className="muted sm" style={{ display: 'block', fontWeight: 500 }}>
                      {routineMeta(routine)}
                    </span>
                  </Link>
                  <button type="button" className="ib" aria-label={`${t('routines.menu.title')}: ${routine.name}`} onClick={() => setMenu(routine)}>
                    <MoreVertical aria-hidden="true" />
                  </button>
                </div>
                {active ? null : (
                  <Button size="m" disabled={starting} onClick={() => void start(routine)}>
                    {t('home.start')}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={menu !== null} onOpenChange={(open) => !open && setMenu(null)} title={menu?.name ?? t('routines.menu.title')}>
        {menu ? (
          <>
            <Link to="/rutinas/$routineId" params={{ routineId: menu.id }} className="btn m sec">
              {t('routines.edit')}
            </Link>
            <Button variant="secondary" size="m" onClick={() => void duplicate(menu)}>
              {t('routines.duplicate')}
            </Button>
            <Button
              variant="dangerOutline"
              size="m"
              onClick={() => {
                setConfirm(menu);
                setMenu(null);
              }}
            >
              {t('routines.delete')}
            </Button>
          </>
        ) : null}
      </Sheet>

      <Sheet open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)} title={t('routines.delete.title')} description={t('routines.delete.body')} finalFocus={() => document.querySelector<HTMLElement>('h1')}>
        <Button
          variant="danger"
          size="m"
          onClick={() => {
            if (confirm) requestDelete(confirm);
            setConfirm(null);
            // La tarjeta eliminada se oculta con quien tenía el foco: pasa al título (A2).
            focusPageTitle();
          }}
        >
          {t('routines.delete.cta')}
        </Button>
        <Button variant="secondary" size="m" onClick={() => setConfirm(null)}>
          {t('common.cancel')}
        </Button>
      </Sheet>

      {/* Región siempre montada (vacía se oculta con :empty): el aviso se anuncia al aparecer (M5). */}
      <div className="undo-bar" role="status" data-region="undo">
        {pending ? (
          <>
            <span>{t('routines.deleted')}</span>
            <Button variant="text" size="s" onClick={clearPending}>
              {t('routines.undo')}
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}

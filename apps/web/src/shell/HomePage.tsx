import type { RoutineData } from '@app/shared';
import { Link, useNavigate } from '@tanstack/react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { Button } from '../components/ui/Button.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { Notice } from '../components/ui/Notice.tsx';
import { SkeletonList } from '../components/ui/Skeleton.tsx';
import { useSession } from '../features/auth/session.tsx';
import { InstallBanner } from '../features/install-guide/InstallBanner.tsx';
import { useExercises } from '../features/catalog/useExercises.ts';
import { useUserData } from '../features/user-data/UserData.tsx';
import { routineMeta } from '../features/routines/RoutinesPage.tsx';
import { exerciseRefOf } from '../features/routines/refs.ts';
import { nextRoutine } from '../features/routines/routines.ts';
import { MissingExercisesError, findActiveWorkout, startWorkout } from '../features/workout/workout.ts';
import { t } from '../i18n/index.ts';
import { ScreenHeader } from './ScreenHeader.tsx';

/** Hoy: la próxima rutina, entreno libre y, si hay una sesión abierta, continuarla (CA-22). Todo desde IndexedDB. */
export function HomePage() {
  const { user } = useSession();
  const { db, deps } = useUserData();
  const navigate = useNavigate();
  // Sin `loading` en falso, `byId` está vacío y la sesión se crearía sin los ejercicios de la rutina.
  const { byId, loading, catalog } = useExercises();
  const data = useLiveQuery(async () => {
    const [routines, workouts, active] = await Promise.all([db.routines.toArray(), db.workouts.toArray(), findActiveWorkout(db)]);
    return { routines, active: active ?? null, next: nextRoutine(routines, workouts) };
  }, [db]);
  const [error, setError] = useState(false);
  const [pendingCatalog, setPendingCatalog] = useState(false);
  /** Un solo inicio a la vez: el segundo toque se ignora mientras el primero escribe (M2). */
  const [starting, setStarting] = useState(false);
  const startingRef = useRef(false);

  async function start(routine: RoutineData | null) {
    if (startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    setError(false);
    setPendingCatalog(false);
    try {
      await startWorkout(db, deps, { routine, resolve: (id) => exerciseRefOf(byId.get(id)) });
      void navigate({ to: '/sesion' });
    } catch (failure) {
      if (failure instanceof MissingExercisesError) {
        setPendingCatalog(true);
        catalog.retry();
      } else setError(true);
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  }

  return (
    <div className="stack-l">
      <ScreenHeader title={t('home.greeting', { nombre: user?.displayName ?? '' })} />
      <InstallBanner />
      {error ? <Notice tone="danger">{t('session.error.storage')}</Notice> : null}
      {pendingCatalog ? <Notice tone="warn">{t('catalog.pending')}</Notice> : null}
      {data === undefined || loading ? (
        <SkeletonList rows={2} height={120} />
      ) : (
        <>
          {data.active ? (
            <Notice tone="info" title={t('home.resume', { rutina: data.active.routineName ?? t('home.freeSession') })}>
              <Link to="/sesion" className="btn m">
                {t('home.resume.cta')}
              </Link>
            </Notice>
          ) : null}
          {data.next ? (
            <section className="card" aria-labelledby="next-routine">
              <p className="kicker">{t('home.next.label')}</p>
              <h2 className="h-m" id="next-routine">
                {data.next.name}
              </h2>
              <p className="muted">{routineMeta(data.next)}</p>
              {data.active ? null : (
                <Button style={{ marginTop: 'var(--s3)' }} disabled={starting} onClick={() => void start(data.next)}>
                  {t('home.start')}
                </Button>
              )}
            </section>
          ) : (
            <EmptyState
              title={t('home.empty.title')}
              actions={
                <Link to="/rutinas/nueva" className="btn m">
                  {t('home.empty.create')}
                </Link>
              }
            >
              {t('home.empty.body')}
            </EmptyState>
          )}
          {data.active ? null : (
            <Button variant="secondary" size="m" disabled={starting} onClick={() => void start(null)}>
              {t('home.freeSession')}
            </Button>
          )}
        </>
      )}
    </div>
  );
}

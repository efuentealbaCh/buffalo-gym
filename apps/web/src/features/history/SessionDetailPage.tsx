import { Link, useNavigate } from '@tanstack/react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { formatLongDate } from '../../i18n/format.ts';
import { t } from '../../i18n/index.ts';
import { useUserData } from '../user-data/UserData.tsx';
import { useSettings } from '../user-data/useSettings.ts';
import { formatSet } from '../workout/format.ts';
import { loadWorkout } from '../workout/workout.ts';
import { deleteSession } from './history.ts';
import { SessionEditor } from './SessionEditor.tsx';

/** Detalle de una sesión terminada (HU-11): sus ejercicios y series tal como se registraron. */
export function SessionDetailPage({ workoutId }: { workoutId: string }) {
  const { db, deps } = useUserData();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const detail = useLiveQuery(async () => ({ value: await loadWorkout(db, workoutId) }), [db, workoutId]);
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  if (detail === undefined) return <SkeletonList rows={3} height={96} />;
  const workout = detail.value;
  if (!workout || workout.workout.status !== 'finished') {
    return (
      <EmptyState
        title={t('history.notfound.title')}
        actions={
          <Link to="/progreso" className="btn m">
            {t('history.notfound.cta')}
          </Link>
        }
      >
        {t('history.notfound.body')}
      </EmptyState>
    );
  }

  const unit = settings.weightUnit;
  async function remove() {
    setBusy(true);
    setError(false);
    try {
      await deleteSession(db, deps, workoutId);
      setConfirming(false);
      void navigate({ to: '/progreso', replace: true });
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  return (
    <div className="stack-l">
      <div className="top">
        <Link to="/progreso" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{workout.workout.routineName ?? t('home.freeSession')}</PageTitle>
        <span />
      </div>
      <p className="muted">{t('home.date', { fecha: formatLongDate(workout.workout.startedAt) })}</p>

      {workout.exercises.length > 0 ? (
        <Button variant="secondary" size="m" onClick={() => setEditing(!editing)}>
          {t(editing ? 'history.edit.done' : 'history.edit')}
        </Button>
      ) : null}

      {editing ? <SessionEditor detail={workout} unit={unit} /> : workout.exercises.map(({ exercise, sets }) => (
        <section key={exercise.id} className="card" aria-labelledby={`h-${exercise.id}`}>
          <h2 className="h-s" id={`h-${exercise.id}`}>
            {exercise.exerciseName}
          </h2>
          <ol className="set-list">
            {sets.map((set) => (
              <li key={set.id} className="between">
                <span>{set.weight || set.reps !== null || set.durationS !== null || set.distanceM !== null ? formatSet(set, unit) : '—'}</span>
                <span className="tags" style={{ marginTop: 0 }}>
                  {set.isWarmup ? <span className="tag">{t('history.warmup')}</span> : null}
                  {set.doneAt === null ? <span className="tag wn">{t('history.undone')}</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}

      {workout.workout.notes ? (
        <section className="card">
          <h2 className="h-s">{t('summary.notes')}</h2>
          <p>{workout.workout.notes}</p>
        </section>
      ) : null}

      <Button variant="dangerOutline" size="m" onClick={() => setConfirming(true)}>
        {t('history.delete')}
      </Button>

      <Sheet open={confirming} onOpenChange={(open) => !busy && setConfirming(open)} title={t('history.delete.title')} description={t('history.delete.body')}>
        {error ? <Notice tone="danger">{t('history.delete.error')}</Notice> : null}
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          <Button variant="danger" busy={busy} onClick={() => void remove()}>
            {t('history.delete.cta')}
          </Button>
          <Button variant="secondary" size="m" onClick={() => setConfirming(false)}>
            {t('common.cancel')}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

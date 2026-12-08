import type { CompareConsistencyResponse, CompareExerciseResponse } from '@app/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useRef, useState } from 'react';
import { ApiError } from '../../api/client.ts';
import { Button } from '../../components/ui/Button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { formatDate } from '../../i18n/format.ts';
import { t } from '../../i18n/index.ts';
import { useApi } from '../auth/session.tsx';
import { ExercisePicker } from '../catalog/ExercisePicker.tsx';
import type { ExerciseView } from '../catalog/exercises.ts';
import { useExercises } from '../catalog/useExercises.ts';
import { exerciseRecords } from '../history/history.ts';
import { useSync } from '../sync-status/SyncProvider.tsx';
import { useUserData } from '../user-data/UserData.tsx';
import { useSettings } from '../user-data/useSettings.ts';
import { compareRows } from './compare.ts';
import { Header, LoadError } from './parts.tsx';
import { useRemote } from './useRemote.ts';

type Result =
  | { kind: 'stopped'; name: string }
  | { kind: 'notFound' }
  | { kind: 'ok'; name: string; consistency: CompareConsistencyResponse; exercise: CompareExerciseResponse | null };

/** Comparar con una persona (HU-14): récords de un ejercicio y constancia. Solo en línea y sin guardar nada. */
export function ComparePage({ connectionId }: { connectionId: string }) {
  const api = useApi();
  const { db } = useUserData();
  const { syncNow } = useSync();
  const { byId } = useExercises();
  const mine = useLiveQuery(() => exerciseRecords(db), [db]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const onlyCatalog = useCallback((exercise: ExerciseView) => exercise.source === 'catalog', []);
  const exerciseId = chosen ?? mine?.find((r) => r.exerciseSource === 'catalog')?.exerciseId ?? null;
  /** Nombre de la persona mientras la pantalla está abierta: distingue «dejó de compartir» de «no existe». */
  const seen = useRef<string | null>(null);

  const load = useCallback(async (): Promise<Result> => {
    const gone = (): Result => (seen.current === null ? { kind: 'notFound' } : { kind: 'stopped', name: seen.current });
    // Ambos lados se calculan en el servidor: antes se envía lo pendiente (ADR 0009).
    await syncNow().catch(() => undefined);
    const connection = (await api.connections.list()).connections.find((c) => c.id === connectionId && c.status === 'active');
    if (!connection) return gone();
    seen.current = connection.peer.displayName;
    try {
      const [consistency, exercise] = await Promise.all([
        api.compare.consistency(connectionId),
        exerciseId ? api.compare.exercise(connectionId, exerciseId) : null,
      ]);
      return { kind: 'ok', name: connection.peer.displayName, consistency, exercise };
    } catch (error) {
      if (error instanceof ApiError && error.code === 'NOT_FOUND') return gone();
      throw error;
    }
  }, [api, connectionId, exerciseId, syncNow]);

  const { remote, reload, online } = useRemote<Result>(load);
  const data = online && remote.state === 'ready' ? remote.data : null;
  const name = data && data.kind !== 'notFound' ? data.name : null;
  const exerciseName = exerciseId ? (byId.get(exerciseId)?.name ?? t('compare.exercise')) : null;

  return (
    <div className="stack-l">
      <Header title={name && online ? t('compare.title', { nombre: name }) : t('friends.title')} to="/amigos/$connectionId" params={{ connectionId }} />
      {!online ? <Notice tone="warn">{t('compare.offline')}</Notice> : null}
      {online && remote.state === 'loading' ? (
        <>
          <p className="muted">{t('compare.loading', { nombre: seen.current ?? t('sharingLog.person') })}</p>
          <SkeletonList rows={3} />
        </>
      ) : null}
      {online && remote.state === 'error' ? <LoadError title={t('compare.error.title')} body={t('compare.error.body')} onRetry={() => void reload()} /> : null}
      {data?.kind === 'notFound' ? <Notice tone="danger">{t('compare.notFound')}</Notice> : null}
      {data?.kind === 'stopped' ? <EmptyState title={t('compare.stopped.title', { nombre: data.name })}>{t('compare.stopped.body')}</EmptyState> : null}

      {data?.kind === 'ok' ? (
        <>
          <section className="compare-block" aria-labelledby="compare-exercise">
            <h2 className="h-s" id="compare-exercise">
              {t('compare.exercise')}
            </h2>
            <Button variant="secondary" size="m" onClick={() => setPicking(true)}>
              {t('compare.change')}
            </Button>
            {data.exercise && exerciseName ? <Records exercise={data.exercise} title={exerciseName} name={data.name} /> : <p className="muted">{t('compare.noExercise')}</p>}
          </section>
          <Consistency consistency={data.consistency} name={data.name} />
          <Button variant="text" size="m" onClick={() => void reload()}>
            {t('compare.refresh')}
          </Button>
        </>
      ) : null}

      <ExercisePicker open={picking && online} onOpenChange={setPicking} only={onlyCatalog} onPick={(exercise) => setChosen(exercise.id)} />
    </div>
  );
}

function Records({ exercise, title, name }: { exercise: CompareExerciseResponse; title: string; name: string }) {
  const { settings } = useSettings();
  const { me, peer, trackingType } = exercise;
  const { main, byWeight } = compareRows(trackingType, me, peer.record, settings.weightUnit);
  const cells = (row: (typeof main)[number]) => (
    <tr key={row.label}>
      <th scope="row">{row.label}</th>
      <td>{row.me}</td>
      {peer.shared ? <td>{row.peer}</td> : null}
    </tr>
  );
  return (
    <>
      {!peer.shared ? <Notice>{t('compare.records.notShared', { nombre: name })}</Notice> : null}
      {me || peer.record ? (
        <table className="compare-table">
          <caption>{title}</caption>
          <thead>
            <tr>
              <td />
              <th scope="col">{t('compare.you')}</th>
              {peer.shared ? <th scope="col">{name}</th> : null}
            </tr>
          </thead>
          <tbody>
            {main.map(cells)}
            {byWeight.length > 0 ? (
              <tr>
                <th scope="colgroup" colSpan={peer.shared ? 3 : 2} className="compare-group">
                  {t('compare.repsByWeight')}
                </th>
              </tr>
            ) : null}
            {byWeight.map(cells)}
          </tbody>
        </table>
      ) : null}
      {/* Oculto o nunca registrado: el mismo texto (CA-53). */}
      {peer.shared && !peer.record ? <p className="muted">{t('compare.empty.body')}</p> : null}
    </>
  );
}

function Consistency({ consistency, name }: { consistency: CompareConsistencyResponse; name: string }) {
  const { weeks, peerShared } = consistency;
  const max = Math.max(1, ...weeks.flatMap((w) => [w.me, w.peer ?? 0]));
  const bar = (who: string, n: number, peer: boolean) => (
    <span className="compare-bar">
      <span className="sm">{t('compare.week.value', { quien: who, n })}</span>
      <span className="compare-track" aria-hidden="true">
        <span className={peer ? 'peer' : undefined} style={{ width: `${(n / max) * 100}%` }} />
      </span>
    </span>
  );
  return (
    <section className="compare-block" aria-labelledby="compare-weekly">
      <h2 className="h-s" id="compare-weekly">
        {t('compare.weekly')}
      </h2>
      {peerShared ? <p className="muted sm">{t('compare.weekly.hint', { nombre: name })}</p> : <Notice>{t('compare.consistency.notShared', { nombre: name })}</Notice>}
      <ul aria-labelledby="compare-weekly">
        {weeks.map((week) => (
          <li key={week.weekStart} className="compare-week">
            <b className="sm">{t('compare.week', { fecha: formatDate(`${week.weekStart}T12:00:00Z`) })}</b>
            {bar(t('compare.you'), week.me, false)}
            {peerShared && week.peer !== null ? bar(name, week.peer, true) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

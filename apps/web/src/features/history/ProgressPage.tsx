import { Link } from '@tanstack/react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { FriendsCard } from '../comparison/FriendsCard.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { formatLongDate } from '../../i18n/format.ts';
import { t } from '../../i18n/index.ts';
import { ScreenHeader } from '../../shell/ScreenHeader.tsx';
import { useUserData } from '../user-data/UserData.tsx';
import { useSettings } from '../user-data/useSettings.ts';
import { exerciseRecords, formatRecord, listFinishedSessions, volumeText } from './history.ts';

const RECORDS_SHOWN = 5;

/** Progreso: récords por ejercicio e historial de sesiones, desde IndexedDB (HU-11, CA-34, CA-35). */
export function ProgressPage() {
  const { db } = useUserData();
  const { settings } = useSettings();
  const unit = settings.weightUnit;
  const data = useLiveQuery(async () => ({ sessions: await listFinishedSessions(db), records: await exerciseRecords(db) }), [db]);
  const [allRecords, setAllRecords] = useState(false);

  if (data === undefined) {
    return (
      <div className="stack-l">
        <ScreenHeader title={t('nav.progress')} />
        <SkeletonList rows={4} height={72} />
      </div>
    );
  }

  const { sessions, records } = data;
  if (sessions.length === 0) {
    return (
      <div className="stack-l">
        <ScreenHeader title={t('nav.progress')} />
        <EmptyState
          title={t('progress.empty.title')}
          actions={
            <Link to="/" className="btn m">
              {t('progress.empty.cta')}
            </Link>
          }
        >
          {t('progress.empty.body')}
        </EmptyState>
        <FriendsCard />
      </div>
    );
  }

  const shown = allRecords ? records : records.slice(0, RECORDS_SHOWN);
  return (
    <div className="stack-l">
      <ScreenHeader title={t('nav.progress')} />

      <section aria-labelledby="progress-records">
        <h2 className="h-s" id="progress-records">
          {t('progress.records')}
        </h2>
        {records.length === 0 ? (
          <p className="muted">{t('history.records.empty')}</p>
        ) : (
          <>
            <ul aria-label={t('history.records.label')}>
              {shown.map((record) => (
                <li key={record.exerciseId}>
                  <Link to="/ejercicios/$exerciseId" params={{ exerciseId: record.exerciseId }} className="li">
                    <span>
                      <b>{record.name}</b>
                      <small>{formatRecord(record.trackingType, record.records, unit)}</small>
                    </span>
                    <span className="tag pr">{t('session.record.tag')}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {records.length > RECORDS_SHOWN ? (
              <button type="button" className="sync-link" onClick={() => setAllRecords((v) => !v)}>
                {t(allRecords ? 'history.records.less' : 'history.records.more')}
              </button>
            ) : null}
          </>
        )}
      </section>

      <FriendsCard />

      <section aria-labelledby="progress-history">
        <h2 className="h-s" id="progress-history">
          {t('progress.history')}
        </h2>
        <ul aria-label={t('history.list.label')}>
          {sessions.map((session) => (
            <li key={session.id}>
              <Link to="/progreso/sesion/$workoutId" params={{ workoutId: session.id }} className="li">
                <span>
                  <b>{session.title ?? t('home.freeSession')}</b>
                  <small>{t('home.date', { fecha: formatLongDate(session.startedAt) })}</small>
                  <small>
                    {session.minutes} min · {t('routines.meta.exercises', { n: session.exercises })} · {t('routines.meta.sets', { n: session.sets })}
                    {session.volumeNano > 0 ? ` · ${t('summary.volume', { n: volumeText(session.volumeNano, unit), unit })}` : ''}
                  </small>
                </span>
                <ChevronRight aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

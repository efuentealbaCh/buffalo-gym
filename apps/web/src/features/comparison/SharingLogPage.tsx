import { useCallback } from 'react';
import type { z } from 'zod';
import type { sharingLogResponseSchema } from '@app/shared';
import { Notice } from '../../components/ui/Notice.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { formatDateTime } from '../../i18n/format.ts';
import { t } from '../../i18n/index.ts';
import { useApi } from '../auth/session.tsx';
import { useExercises } from '../catalog/useExercises.ts';
import { Header, LoadError } from './parts.tsx';
import { useRemote } from './useRemote.ts';

type Entry = z.output<typeof sharingLogResponseSchema>[number];

/** Registro de lo compartido (CA-59), del más reciente al más antiguo. */
export function SharingLogPage() {
  const api = useApi();
  const { byId } = useExercises();
  const load = useCallback(() => api.me.sharingLog(), [api]);
  const { remote, reload, online } = useRemote<Entry[]>(load);
  const entries = online && remote.state === 'ready' ? [...remote.data].reverse() : null;

  const text = (entry: Entry) =>
    t(`sharingLog.${entry.event}`, {
      nombre: entry.counterpart?.displayName ?? t('sharingLog.person'),
      categoria: entry.category ? t(entry.category === 'records' ? 'share.mine.records' : 'share.mine.consistency') : '',
      ejercicio: (entry.exerciseId ? byId.get(entry.exerciseId)?.name : undefined) ?? t('sharingLog.exercise'),
    });

  return (
    <div className="stack-l">
      <Header title={t('sharingLog.title')} to="/amigos" />
      {!online ? <Notice tone="warn">{t('sharingLog.offline')}</Notice> : null}
      {online && remote.state === 'loading' ? <SkeletonList rows={4} /> : null}
      {online && remote.state === 'error' ? <LoadError title={t('sharingLog.error')} onRetry={() => void reload()} /> : null}
      {entries?.length === 0 ? <p className="muted">{t('sharingLog.empty')}</p> : null}
      {entries && entries.length > 0 ? (
        <ul aria-label={t('sharingLog.title')}>
          {entries.map((entry, i) => (
            <li key={i} className="li">
              <span>
                <b>{text(entry)}</b>
                <small>{formatDateTime(entry.at)}</small>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

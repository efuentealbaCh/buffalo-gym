import { CloudAlert, CloudCheck, CloudOff, CloudUpload, RefreshCw } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { t } from '../../i18n/index.ts';
import { useUserData } from '../user-data/UserData.tsx';
import { entityLabel, rejectedReason } from './rejected.ts';
import { useSync } from './SyncProvider.tsx';

const ICON = { synced: CloudCheck, syncing: RefreshCw, pending: CloudUpload, offline: CloudOff, error: CloudAlert, expired: CloudAlert } as const;

/** Estado de sincronización siempre visible: icono y texto, nunca solo color (CA-26, CA-28, CA-31). */
export function SyncStatusBar() {
  const sync = useSync();
  const [reviewing, setReviewing] = useState(false);
  const Icon = ICON[sync.status];

  let text: string;
  switch (sync.status) {
    case 'synced': text = t('sync.ok'); break;
    case 'syncing': text = t('sync.sending'); break;
    case 'pending': text = t('sync.offline.pending.short', { n: sync.pending }); break;
    case 'offline': text = sync.pending > 0 ? t('sync.offline.pending', { n: sync.pending }) : t('sync.offline'); break;
    case 'expired': text = t('sync.expired'); break;
    case 'error': text = t('sync.failed'); break;
  }

  return (
    <div className="sync-region">
      <div className="sync-bar" data-status={sync.status} role="status" aria-label={t('sync.region')}>
        <Icon size={16} aria-hidden="true" className={sync.status === 'syncing' ? 'spin-icon' : undefined} />
        {sync.status === 'error' ? (
          <button type="button" className="sync-action" onClick={() => void sync.syncNow()}>
            {text}
          </button>
        ) : (
          <span>{text}</span>
        )}
        {sync.status === 'expired' ? (
          <Link to="/ingresar" className="sync-action">
            {t('auth.login.submit')}
          </Link>
        ) : null}
        {sync.rejected > 0 ? (
          <button type="button" className="sync-action" onClick={() => setReviewing(true)}>
            {t('sync.rejected', { n: sync.rejected })} · {t('sync.rejected.review')}
          </button>
        ) : null}
      </div>
      {sync.stale ? (
        <Notice tone="warn">
          <span>{t('sync.stale7days')}</span>{' '}
          <Link to="/cuenta" hash="exportar" className="sync-link">
            {t('account.export')}
          </Link>
        </Notice>
      ) : null}
      <RejectedSheet open={reviewing} onOpenChange={setReviewing} />
    </div>
  );
}

function RejectedSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { db } = useUserData();
  const rows = useLiveQuery(() => db.rejected.toArray(), [db]) ?? [];
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t('sync.rejected.title')} description={t('sync.rejected.body')}>
      {rows.length === 0 ? <p className="muted">{t('sync.rejected.empty')}</p> : null}
      <ul className="stack">
        {rows.map((row) => (
          <li key={row.mutationId} className="card">
            <b>{entityLabel(row.entity)}</b>
            <p className="muted sm">{rejectedReason(row)}</p>
            <Button variant="secondary" size="s" onClick={() => void db.rejected.delete(row.mutationId)}>
              {t('sync.rejected.discard')}
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="secondary" size="m" onClick={() => onOpenChange(false)}>
        {t('common.close')}
      </Button>
    </Sheet>
  );
}

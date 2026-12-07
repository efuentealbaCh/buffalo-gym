import { useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { useApi, useSession } from '../auth/session.tsx';
import { useSync } from '../sync-status/SyncProvider.tsx';
import { useUserData } from '../user-data/UserData.tsx';
import { type ExportFiles, buildExport, downloadFile } from './export.ts';

/** Exportar mis datos (CA-36): se genera en el teléfono; con conexión suma lo que solo tiene el servidor. */
export function ExportSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { db } = useUserData();
  const { user } = useSession();
  const api = useApi();
  const online = useOnline();
  const { pending } = useSync();
  const [busy, setBusy] = useState<'json' | 'csv' | null>(null);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);

  async function generate(kind: 'json' | 'csv') {
    if (!user || busy) return;
    setBusy(kind);
    setError(false);
    setReady(false);
    try {
      let remote: Awaited<ReturnType<typeof loadRemote>> = null;
      if (online) remote = await loadRemote();
      const files: ExportFiles = await buildExport({ db, user: { username: user.username, displayName: user.displayName }, now: new Date(), remote });
      if (kind === 'json') downloadFile(files.jsonName, files.json, 'application/json');
      else downloadFile(files.csvName, files.csv, 'text/csv');
      setReady(true);
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  }

  async function loadRemote() {
    try {
      const [sharingLog, devices] = await Promise.all([api.me.sharingLog(), api.devices.list()]);
      return { sharingLog, devices };
    } catch {
      // Sin respuesta del servidor el archivo sale igual, avisando qué no incluye.
      return null;
    }
  }

  return (
    <Sheet open={open} onOpenChange={(next) => !busy && onOpenChange(next)} title={t('export.title')} description={t('export.body')}>
      {error ? <Notice tone="danger">{t('export.error')}</Notice> : null}
      {pending > 0 ? <Notice tone="warn">{t('export.pending', { n: pending })}</Notice> : null}
      {online ? null : <Notice tone="warn">{t('export.offline')}</Notice>}
      {ready ? <p role="status" className="hint">{t('export.ready')}</p> : null}
      <div className="stack" style={{ marginTop: 'var(--s4)' }}>
        <Button busy={busy === 'json'} onClick={() => void generate('json')}>
          {t('export.json')}
        </Button>
        <Button variant="secondary" busy={busy === 'csv'} onClick={() => void generate('csv')}>
          {t('export.csv')}
        </Button>
        <Button variant="text" size="m" onClick={() => onOpenChange(false)}>
          {t('common.close')}
        </Button>
      </div>
    </Sheet>
  );
}

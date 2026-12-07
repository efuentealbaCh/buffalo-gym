import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { ApiError } from '../../api/client.ts';
import { apiErrorMessage } from '../../api/errors.ts';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { t } from '../../i18n/index.ts';
import { useSession } from '../auth/session.tsx';
import { useSync } from '../sync-status/SyncProvider.tsx';

/** Cerrar sesión. Con cambios sin enviar avisa antes (CA-29): esperar y sincronizar, o descartarlos. */
export function LogoutSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { logout } = useSession();
  const { pending, syncNow } = useSync();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<'logout' | 'sync' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onLogout() {
    setBusy('logout');
    setError(null);
    try {
      await logout();
      void navigate({ to: '/ingresar', replace: true });
    } catch (caught) {
      setBusy(null);
      setError(caught instanceof ApiError && caught.code === 'NETWORK' ? t('logout.offline') : apiErrorMessage(caught));
    }
  }

  async function onSync() {
    setBusy('sync');
    setError(null);
    await syncNow();
    setBusy(null);
  }

  const hasPending = pending > 0;
  const discard = t('logout.pending.discard', { n: pending });
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !busy && onOpenChange(next)}
      title={hasPending ? t('logout.pending.title') : t('logout.title')}
      description={hasPending ? t('logout.pending.body', { n: pending }) : t('logout.body')}
    >
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div className="stack" style={{ marginTop: 'var(--s4)' }}>
        {hasPending ? (
          <>
            <Button busy={busy === 'sync'} onClick={() => void onSync()}>
              {t('logout.pending.keep')}
            </Button>
            <Button variant="dangerOutline" busy={busy === 'logout'} onClick={() => void onLogout()}>
              {pending === 1 ? discard.replace('1 cambios', '1 cambio') : discard}
            </Button>
          </>
        ) : (
          <Button busy={busy === 'logout'} onClick={() => void onLogout()}>
            {t('logout.cta')}
          </Button>
        )}
        <Button variant="secondary" size="m" onClick={() => onOpenChange(false)}>
          {t('common.cancel')}
        </Button>
      </div>
    </Sheet>
  );
}

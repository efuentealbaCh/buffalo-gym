import { useEffect, useState } from 'react';
import { apiErrorMessage } from '../../api/errors.ts';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { t } from '../../i18n/index.ts';
import { useApi } from '../auth/session.tsx';
import { CopyBox } from './CopyBox.tsx';

const INVITATION_TTL_DAYS = 7;
const MAX_PENDING_INVITATIONS = 5;

/** Nueva invitación: el código solo se muestra al crearla (CA-47); se entrega como enlace de registro. */
export function InviteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const api = useApi();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [link, setLink] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setBusy(false);
      setError(null);
      setLink(null);
    }
  }, [open]);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const created = await api.invitations.create();
      setLink(`${window.location.origin}/registro?codigo=${encodeURIComponent(created.code)}`);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const message = error
    ? (error as { code?: string }).code === 'INVITATION_LIMIT_REACHED'
      ? t('error.INVITATION_LIMIT_REACHED', { n: MAX_PENDING_INVITATIONS })
      : apiErrorMessage(error)
    : null;

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()} title={t('admin.invite.new.title')}>
      {link ? (
        <>
          <p className="muted">{t('admin.invite.shown')}</p>
          <CopyBox text={link} testId="invite-link" />
          <div style={{ marginTop: 'var(--s3)' }}>
            <Button variant="secondary" size="m" onClick={onClose}>
              {t('common.close')}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="muted">{t('admin.invite.expiry', { n: INVITATION_TTL_DAYS })}</p>
          <p className="hint">{t('admin.invite.once')}</p>
          {message ? <Notice tone="danger">{message}</Notice> : null}
          <div className="stack" style={{ marginTop: 'var(--s4)' }}>
            <Button busy={busy} onClick={create}>
              {t('admin.invite.create')}
            </Button>
            <Button variant="secondary" size="m" onClick={onClose}>
              {t('common.cancel')}
            </Button>
          </div>
        </>
      )}
    </Sheet>
  );
}

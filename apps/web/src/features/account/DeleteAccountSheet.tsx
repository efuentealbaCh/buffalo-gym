import { Link } from '@tanstack/react-router';
import { type FormEvent, useState } from 'react';
import { ApiError } from '../../api/client.ts';
import { apiErrorMessage } from '../../api/errors.ts';
import { Button } from '../../components/ui/Button.tsx';
import { PasswordField, TextField } from '../../components/ui/Field.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useToast } from '../../components/ui/Toast.tsx';
import { t } from '../../i18n/index.ts';
import { useSession } from '../auth/session.tsx';

/**
 * Borrar mi cuenta (CA-37, AQ-25): confirmar con el usuario y la contraseña. Los errores se quedan dentro de
 * la hoja y no se borra nada hasta que el servidor responde 204; solo entonces se limpia este teléfono.
 */
export function DeleteAccountSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { user, deleteAccount } = useSession();
  const toast = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [ownerBlocked, setOwnerBlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matches = username.trim().toLowerCase() === (user?.username ?? '\u0000');
  const ready = matches && password.length > 0;

  function reset() {
    setUsername('');
    setPassword('');
    setPasswordError(undefined);
    setOwnerBlocked(false);
    setError(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setPasswordError(undefined);
    setOwnerBlocked(false);
    setError(null);
    try {
      await deleteAccount(password);
      toast(t('account.delete.done'));
    } catch (caught) {
      setBusy(false);
      if (caught instanceof ApiError && caught.code === 'INVALID_CREDENTIALS') setPasswordError(t('account.error.password'));
      else if (caught instanceof ApiError && caught.code === 'OWNER_TRANSFER_REQUIRED') setOwnerBlocked(true);
      else setError(caught instanceof ApiError && caught.code !== 'NETWORK' ? apiErrorMessage(caught) : t('account.delete.error'));
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (!next) reset();
        onOpenChange(next);
      }}
      title={t('account.delete.title')}
      description={t('account.delete.body')}
    >
      <form onSubmit={onSubmit} noValidate>
        {ownerBlocked ? (
          <Notice tone="danger">
            <span>{t('account.delete.owner')}</span>{' '}
            <Link to="/admin" className="sync-link">
              {t('account.delete.transfer')}
            </Link>
          </Notice>
        ) : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <TextField
          label={t('account.delete.confirmLabel')}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          hint={t('account.delete.confirmHint')}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <PasswordField label={t('auth.field.password')} value={password} onChange={(e) => setPassword(e.target.value)} error={passwordError} hint={t('account.delete.password.hint')} autoComplete="current-password" />
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          <Button type="submit" variant="danger" busy={busy} disabled={!ready}>
            {t('account.delete.cta')}
          </Button>
          <Button variant="secondary" size="m" onClick={() => { reset(); onOpenChange(false); }}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

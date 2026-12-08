import { type FormEvent, useEffect, useState } from 'react';
import { ApiError } from '../../api/client.ts';
import { apiErrorMessage } from '../../api/errors.ts';
import { Button } from '../../components/ui/Button.tsx';
import { PasswordField } from '../../components/ui/Field.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { t } from '../../i18n/index.ts';
import { useApi, useSession } from '../auth/session.tsx';
import { CopyBox } from './CopyBox.tsx';
import type { AdminUser } from './useAdminData.ts';

interface SheetProps {
  user: AdminUser | null;
  onClose: () => void;
  /** Se llama tras un cambio hecho en el servidor, para recargar las listas. */
  onChanged: () => void;
}

/** Ejecuta una llamada y deja el error dentro de la hoja (que no se cierra). */
function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const run = async <T,>(action: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true);
    setError(null);
    try {
      return await action();
    } catch (e) {
      setError(e);
      return undefined;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run, reset: () => setError(null) };
}

/** Restablecer la clave de otra persona: el contrato exige la contraseña del dueño (`confirmPasswordRequest`). */
export function ResetPasswordSheet({ user, onClose, onChanged }: SheetProps) {
  const api = useApi();
  const { busy, error, run, reset } = useAction();
  const [temporary, setTemporary] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  useEffect(() => {
    setTemporary(null);
    setPassword('');
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir otra persona
  }, [user]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!user || busy) return;
    if (password.length === 0) return void run(() => Promise.reject(new ApiError('INVALID_CREDENTIALS', 401)));
    const result = await run(() => api.admin.resetPassword(user.id, { password }));
    if (result) {
      setPassword('');
      setTemporary(result.temporaryPassword);
      onChanged();
    }
  }

  const passwordError = error instanceof ApiError && error.code === 'INVALID_CREDENTIALS' ? t('account.error.password') : undefined;

  return (
    <Sheet open={user !== null} onOpenChange={(open) => !open && onClose()} title={t('admin.reset.title')}>
      {temporary ? (
        <>
          <p className="muted">{t('admin.reset.shown')}</p>
          <CopyBox text={temporary} testId="temp-password" />
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          <p className="muted">{t('admin.reset.body')}</p>
          <PasswordField
            label={t('auth.field.password')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={passwordError}
            hint={t('account.delete.password.hint')}
            autoComplete="current-password"
          />
          {error && !passwordError ? <Notice tone="danger">{apiErrorMessage(error)}</Notice> : null}
          <div style={{ marginTop: 'var(--s4)' }}>
            <Button type="submit" busy={busy}>
              {t('admin.reset.cta')}
            </Button>
          </div>
        </form>
      )}
      <div style={{ marginTop: 'var(--s3)' }}>
        <Button variant="secondary" size="m" onClick={onClose}>
          {temporary ? t('common.close') : t('common.cancel')}
        </Button>
      </div>
    </Sheet>
  );
}

export function DeactivateSheet({ user, onClose, onChanged }: SheetProps) {
  const api = useApi();
  const { busy, error, run } = useAction();

  async function deactivate() {
    if (!user) return;
    const done = await run(async () => {
      await api.admin.deactivate(user.id);
      return true;
    });
    if (done) {
      onChanged();
      onClose();
    }
  }

  return (
    <Sheet open={user !== null} onOpenChange={(open) => !open && onClose()} title={t('admin.deactivate.title')} description={t('admin.deactivate.body')}>
      {error ? <Notice tone="danger">{apiErrorMessage(error)}</Notice> : null}
      <div className="stack" style={{ marginTop: 'var(--s4)' }}>
        <Button variant="danger" busy={busy} onClick={deactivate}>
          {t('admin.deactivate.cta')}
        </Button>
        <Button variant="secondary" size="m" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      </div>
    </Sheet>
  );
}

/** Traspasar el rol: el contrato exige la contraseña del dueño (`confirmPasswordRequest`). */
export function TransferSheet({ open, candidates, onClose }: { open: boolean; candidates: AdminUser[]; onClose: () => void }) {
  const api = useApi();
  const session = useSession();
  const { busy, error, run, reset } = useAction();
  const [target, setTarget] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (open) {
      setTarget(candidates[0]?.id ?? '');
      setPassword('');
      reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir
  }, [open]);

  async function transfer() {
    if (!target) return;
    if (password.length === 0) return void run(() => Promise.reject(new ApiError('INVALID_CREDENTIALS', 401)));
    const done = await run(async () => {
      await api.admin.transferOwnership(target, { password });
      return true;
    });
    if (done) {
      onClose();
      await session.refresh();
    }
  }

  const passwordError = error instanceof ApiError && error.code === 'INVALID_CREDENTIALS' ? t('account.error.password') : undefined;

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()} title={t('admin.transfer.title')} description={t('admin.transfer.body')}>
      <div className="field">
        <label htmlFor="transfer-target">{t('admin.transfer.pick')}</label>
        <select id="transfer-target" className="in" value={target} onChange={(e) => setTarget(e.target.value)}>
          {candidates.map((u) => (
            <option key={u.id} value={u.id}>
              {u.displayName} (@{u.username})
            </option>
          ))}
        </select>
      </div>
      <PasswordField label={t('auth.field.password')} value={password} onChange={(e) => setPassword(e.target.value)} error={passwordError} autoComplete="current-password" />
      {error && !passwordError ? <Notice tone="danger">{apiErrorMessage(error)}</Notice> : null}
      <div className="stack" style={{ marginTop: 'var(--s4)' }}>
        <Button variant="danger" busy={busy} onClick={transfer}>
          {t('admin.transfer.cta')}
        </Button>
        <Button variant="secondary" size="m" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      </div>
    </Sheet>
  );
}

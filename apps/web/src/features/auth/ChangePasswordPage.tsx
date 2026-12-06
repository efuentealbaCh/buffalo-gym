import { type FormEvent, useState } from 'react';
import { ApiError } from '../../api/client.ts';
import { apiErrorMessage } from '../../api/errors.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { PasswordField } from '../../components/ui/Field.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { useApi, useSession } from './session.tsx';

/** Cambio de contraseña obligatorio (`mustChangePassword`, tras restablecerla el dueño). Flujo mínimo: la pantalla definitiva la diseña `ux`. */
export function ChangePasswordPage() {
  const api = useApi();
  const session = useSession();
  const online = useOnline();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState<{ current?: string; next?: string }>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !online) return;
    setBanner(null);
    const found: typeof errors = {};
    if (current.length === 0) found.current = t('account.error.password');
    if (next.length < 10 || next.length > 128) found.next = t('auth.error.password');
    setErrors(found);
    if (found.current || found.next) return;
    setBusy(true);
    try {
      await api.me.changePassword({ currentPassword: current, newPassword: next });
      await session.refresh();
    } catch (error) {
      setBusy(false);
      if (error instanceof ApiError && error.code === 'INVALID_CREDENTIALS') setErrors({ current: t('account.error.password') });
      else setBanner(apiErrorMessage(error));
    }
  }

  return (
    <main className="screen-pad">
      <PageTitle className="h-l">{t('account.password.title')}</PageTitle>
      <Notice tone="warn" icon="alert">
        {t('error.PASSWORD_CHANGE_REQUIRED')}
      </Notice>
      {banner ? <Notice tone="danger">{banner}</Notice> : null}
      <form onSubmit={onSubmit} noValidate>
        <PasswordField label={t('account.password.current')} value={current} onChange={(e) => setCurrent(e.target.value)} error={errors.current} autoComplete="current-password" />
        <PasswordField label={t('account.password.new')} value={next} onChange={(e) => setNext(e.target.value)} error={errors.next} hint={t('auth.password.rules', { n: 10 })} autoComplete="new-password" />
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          <Button type="submit" busy={busy} disabled={!online}>
            {t('account.password.submit')}
          </Button>
          {!online ? <p className="hint">{t('auth.offline.reason')}</p> : null}
          <Button variant="text" onClick={() => void session.logout()}>
            {t('logout.cta')}
          </Button>
        </div>
      </form>
    </main>
  );
}

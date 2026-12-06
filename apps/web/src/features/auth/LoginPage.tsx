import { Link } from '@tanstack/react-router';
import { type FormEvent, useEffect, useState } from 'react';
import { ApiError } from '../../api/client.ts';
import { apiErrorMessage, throttleMessage } from '../../api/errors.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { PasswordField, TextField } from '../../components/ui/Field.tsx';
import { Logo } from '../../components/ui/Logo.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { useApi, useSession } from './session.tsx';

const WAKING_AFTER_MS = 4000;

function loginErrorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'INVALID_CREDENTIALS') return t('auth.error.credentials');
    if (error.code === 'RATE_LIMITED') return throttleMessage(error);
  }
  return apiErrorMessage(error);
}

export function LoginPage() {
  const session = useSession();
  const api = useApi();
  const online = useOnline();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [waking, setWaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupRequired, setSetupRequired] = useState(false);

  useEffect(() => {
    let alive = true;
    api.auth.status().then(
      (status) => alive && setSetupRequired(status.setupRequired),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [api]);

  // El servidor gratuito puede tardar en despertar: se avisa si la respuesta demora (auth.server.waking).
  useEffect(() => {
    if (!busy) {
      setWaking(false);
      return;
    }
    const timer = setTimeout(() => setWaking(true), WAKING_AFTER_MS);
    return () => clearTimeout(timer);
  }, [busy]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !online) return;
    setError(null);
    setBusy(true);
    try {
      await session.login(username.trim(), password);
    } catch (e) {
      setError(loginErrorText(e));
      setBusy(false);
    }
  }

  return (
    <main className="screen-pad">
      <div className="center stack" style={{ padding: 'var(--s5) 0 var(--s3)' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Logo size={88} />
        </div>
        <PageTitle>{t('auth.login.title')}</PageTitle>
        <p className="muted">{t('auth.login.subtitle')}</p>
      </div>

      {!online || session.offlineFirst ? <Notice tone="warn">{t('auth.offline.first')}</Notice> : null}
      {session.expired ? <Notice tone="warn">{t('sync.expired')}</Notice> : null}
      {waking ? (
        <Notice tone="warn">
          {t('auth.server.waking')}
          <div className="indet" aria-hidden="true">
            <i />
          </div>
        </Notice>
      ) : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <form onSubmit={onSubmit} noValidate className="stack" style={{ marginTop: 'var(--s2)' }}>
        <TextField label={t('auth.field.user')} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <PasswordField label={t('auth.field.password')} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" hint={t('auth.password.forgot')} />
        <div style={{ marginTop: 'var(--s4)' }}>
          <Button type="submit" busy={busy} disabled={!online} aria-describedby={online ? undefined : 'login-offline'}>
            {t('auth.login.submit')}
          </Button>
          {!online ? (
            <p className="hint" id="login-offline">
              {t('auth.offline.reason')}
            </p>
          ) : null}
        </div>
      </form>

      <nav className="stack center" style={{ marginTop: 'var(--s5)' }}>
        <Link to="/registro" className="btn txt">
          {t('auth.login.haveInvite')}
        </Link>
        {setupRequired ? (
          <Link to="/primer-acceso" className="btn txt">
            {t('auth.login.firstOwner')}
          </Link>
        ) : null}
      </nav>
    </main>
  );
}

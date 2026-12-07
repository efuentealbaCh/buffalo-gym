import { Link } from '@tanstack/react-router';
import { type FormEvent, type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CURRENT_LEGAL_VERSIONS } from '@app/shared';
import { ApiError } from '../../api/client.ts';
import { apiErrorMessage, fieldErrors } from '../../api/errors.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { PasswordField, TextField } from '../../components/ui/Field.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { formatDate } from '../../i18n/format.ts';
import { type MessageKey, t } from '../../i18n/index.ts';
import { linkify } from '../../i18n/rich.tsx';
import { useOnline } from '../../pwa/online.ts';
import { useApi, useSession } from './session.tsx';
import { type AccountDraft, type AccountErrors, validateAccount } from './validation.ts';

type Mode = 'invite' | 'owner';

const INVITE_FAILURES: Partial<Record<string, 'invalid' | 'used' | 'expired' | 'revoked' | 'cap'>> = {
  INVITATION_INVALID: 'invalid',
  INVITATION_USED: 'used',
  INVITATION_EXPIRED: 'expired',
  INVITATION_REVOKED: 'revoked',
  ACCOUNT_LIMIT_REACHED: 'cap',
};

const SERVER_FIELD: Record<string, keyof AccountDraft> = { username: 'username', displayName: 'displayName', password: 'password' };

function legalLink(to: '/legal/terminos' | '/legal/privacidad') {
  return (label: string): ReactNode => (
    <Link to={to} target="_blank" rel="noopener">
      {label}
    </Link>
  );
}

/** Alta con invitación (`invite`) o primer acceso del dueño (`owner`); mismas casillas y reglas (CA-04, CA-49). */
export function AccountForm({ mode, initialCode = '' }: { mode: Mode; initialCode?: string }) {
  const session = useSession();
  const api = useApi();
  const online = useOnline();
  const consentId = useId();
  const [draft, setDraft] = useState<AccountDraft>({ displayName: '', username: '', password: '', code: initialCode, terms: false, privacy: false, adult: false });
  const [errors, setErrors] = useState<AccountErrors>({});
  const [inviteFailure, setInviteFailure] = useState<'invalid' | 'used' | 'expired' | 'revoked' | 'cap' | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState<{ state: 'checking' } | { state: 'valid'; from: string; until: string } | null>(null);
  const checked = useRef({ code: '', request: 0 });
  const [versions, setVersions] = useState<{ termsVersion: string; privacyVersion: string }>({
    termsVersion: CURRENT_LEGAL_VERSIONS.terms,
    privacyVersion: CURRENT_LEGAL_VERSIONS.privacy,
  });

  useEffect(() => {
    let alive = true;
    api.auth.status().then(
      (status) => alive && setVersions(status.legal),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [api]);

  /** Revisa la invitación sin consumirla (`POST /auth/invitations/validate`); solo con conexión. */
  const checkInvite = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (mode !== 'invite' || !code || !online || checked.current.code === code) return;
      checked.current = { code, request: checked.current.request + 1 };
      const request = checked.current.request;
      setInvite({ state: 'checking' });
      setInviteFailure(null);
      try {
        const result = await api.invitations.validate(code);
        if (checked.current.request !== request) return;
        setInvite({ state: 'valid', from: result.invitedBy.displayName, until: result.expiresAt });
      } catch (error) {
        if (checked.current.request !== request) return;
        setInvite(null);
        const failure = error instanceof ApiError ? INVITE_FAILURES[error.code] : undefined;
        // Un fallo de red o un 429 no dicen nada de la invitación: se revisa de nuevo al enviar.
        if (failure) setInviteFailure(failure);
        else checked.current = { ...checked.current, code: '' };
      }
    },
    [api, mode, online],
  );

  useEffect(() => {
    void checkInvite(initialCode);
  }, [checkInvite, initialCode]);

  const set = <K extends keyof AccountDraft>(key: K, value: AccountDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !online) return;
    setBanner(null);
    setInviteFailure(null);
    const found = validateAccount(draft, mode);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    const account = {
      username: draft.username.trim().toLowerCase(),
      displayName: draft.displayName.trim(),
      password: draft.password,
      legal: { acceptTerms: true, acceptPrivacy: true, adult: true, ...versions } as const,
    };
    try {
      if (mode === 'invite') await session.register({ invitationCode: draft.code.trim(), ...account });
      else await session.setup({ setupCode: draft.code.trim(), ...account });
      // Con sesión, la ruta pública redirige a Hoy.
    } catch (error) {
      setBusy(false);
      handleError(error);
    }
  }

  function handleError(error: unknown) {
    if (error instanceof ApiError) {
      const failure = INVITE_FAILURES[error.code];
      if (failure && mode === 'invite') return setInviteFailure(failure);
      if (error.code === 'USERNAME_TAKEN') return setErrors({ username: apiErrorMessage(error) });
      if (error.code === 'LEGAL_ACCEPTANCE_REQUIRED') return setBanner(t('auth.error.consent'));
      if (error.code === 'SETUP_CODE_INVALID') return setErrors({ code: apiErrorMessage(error) });
      if (error.code === 'VALIDATION_FAILED') {
        const next: AccountErrors = {};
        const keys = Object.keys(fieldErrors(error));
        // Las claves son la ruta con puntos (`legal.adult`): un fallo de `legal.*` es falta de consentimiento.
        const consent = keys.some((key) => key === 'legal' || key.startsWith('legal.'));
        for (const key of keys) {
          const field = SERVER_FIELD[key];
          if (field) next[field] = field === 'username' ? t('auth.error.username') : field === 'password' ? t('auth.error.password') : t('auth.error.required');
        }
        setErrors(next);
        if (consent) setBanner(t('auth.error.consent'));
        else if (Object.keys(next).length === 0) setBanner(apiErrorMessage(error));
        return;
      }
    }
    setBanner(apiErrorMessage(error));
  }

  const title = t(mode === 'invite' ? 'auth.register.title' : 'auth.setup.title');
  const failureKey = inviteFailure && (`auth.invite.${inviteFailure}` as const);
  const versionLabel = versions.termsVersion === versions.privacyVersion ? versions.termsVersion : `${versions.termsVersion} / ${versions.privacyVersion}`;

  return (
    <main className="screen-pad">
      <div className="top">
        <Link to="/ingresar" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{title}</PageTitle>
        <span />
      </div>

      {!online ? <Notice tone="warn">{t('auth.offline.register')}</Notice> : null}

      {failureKey ? (
        <>
          <Notice tone="danger" title={t(`${failureKey}.title` as MessageKey)}>
            <span>{t(`${failureKey}.body` as MessageKey)}</span>
          </Notice>
          <div style={{ marginTop: 'var(--s4)' }}>
            <Link to="/ingresar" className="btn sec m">
              {t('auth.back.login')}
            </Link>
          </div>
        </>
      ) : null}

      {invite?.state === 'checking' ? (
        <p className="muted" role="status">
          {t('auth.register.checking')}
        </p>
      ) : null}
      {invite?.state === 'valid' ? (
        <section className="card" aria-label={t('auth.invite.from', { nombre: invite.from })}>
          <b>{t('auth.invite.from', { nombre: invite.from })}</b>
          <p className="muted sm">{t('auth.invite.valid', { fecha: formatDate(invite.until) })}</p>
        </section>
      ) : null}

      {banner ? <Notice tone="danger">{banner}</Notice> : null}

      <form onSubmit={onSubmit} noValidate>
        {mode === 'owner' ? <p className="muted" style={{ marginTop: 'var(--s2)' }}>{t('auth.setup.body')}</p> : null}

        <TextField
          label={t(mode === 'invite' ? 'auth.field.invitationCode' : 'auth.field.setupCode')}
          value={draft.code}
          onChange={(e) => set('code', e.target.value)}
          onBlur={(e) => void checkInvite(e.target.value)}
          error={errors.code}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <TextField label={t('auth.field.displayName')} value={draft.displayName} onChange={(e) => set('displayName', e.target.value)} error={errors.displayName} autoComplete="name" maxLength={80} />
        <TextField label={t('auth.field.user')} value={draft.username} onChange={(e) => set('username', e.target.value)} error={errors.username} hint={t('auth.field.user.hint')} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <PasswordField label={t('auth.field.password')} value={draft.password} onChange={(e) => set('password', e.target.value)} error={errors.password} hint={t('auth.password.rules', { n: 10 })} autoComplete="new-password" />

        <fieldset style={{ marginTop: 'var(--s4)' }} aria-describedby={`${consentId}-intro`}>
          <legend className="sr-only">{t("auth.consent.legend")}</legend>
          <p className="hint" id={`${consentId}-intro`} style={{ marginTop: 0 }}>
            {t('legal.register.intro')}
          </p>
          <Checkbox checked={draft.terms} onChange={(e) => set('terms', e.target.checked)} error={errors.terms}>
            {linkify(t('legal.register.terms'), { 'términos de uso': legalLink('/legal/terminos') })}
          </Checkbox>
          <Checkbox checked={draft.privacy} onChange={(e) => set('privacy', e.target.checked)} error={errors.privacy}>
            {linkify(t('legal.register.privacy'), { 'aviso de privacidad': legalLink('/legal/privacidad') })}
          </Checkbox>
          <Checkbox checked={draft.adult} onChange={(e) => set('adult', e.target.checked)} error={errors.adult}>
            {t('legal.register.adult')}
          </Checkbox>
          <p className="hint">{t('legal.register.versions', { v: versionLabel })}</p>
        </fieldset>

        <div style={{ marginTop: 'var(--s4)' }}>
          <Button type="submit" busy={busy} disabled={!online} aria-describedby={online ? undefined : 'account-offline'}>
            {t('auth.register.submit')}
          </Button>
          {!online ? (
            <p className="hint" id="account-offline">
              {t('auth.offline.reason')}
            </p>
          ) : null}
        </div>
      </form>
    </main>
  );
}

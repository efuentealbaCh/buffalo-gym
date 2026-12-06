import { Link } from '@tanstack/react-router';
import { type FormEvent, type ReactNode, useState } from 'react';
import { apiErrorMessage } from '../../api/errors.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { t } from '../../i18n/index.ts';
import { linkify } from '../../i18n/rich.tsx';
import { useOnline } from '../../pwa/online.ts';
import { useApi, useSession } from './session.tsx';

const link = (to: '/legal/terminos' | '/legal/privacidad') => (label: string): ReactNode => (
  <Link to={to} target="_blank" rel="noopener">
    {label}
  </Link>
);

/** Bloqueo cuando `GET /me` trae `legal.pending` (docs/legal/consentimientos.md §2). */
export function LegalUpdatePage() {
  const api = useApi();
  const session = useSession();
  const online = useOnline();
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [errors, setErrors] = useState<{ terms?: string; privacy?: string }>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const versions = session.legal;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !online || !versions) return;
    setBanner(null);
    const found = { ...(terms ? {} : { terms: t('legal.register.error.terms') }), ...(privacy ? {} : { privacy: t('legal.register.error.privacy') }) };
    setErrors(found);
    if (found.terms || found.privacy) return;
    setBusy(true);
    try {
      await api.me.acceptLegal({ termsVersion: versions.termsVersion, privacyVersion: versions.privacyVersion });
      await session.refresh();
    } catch (error) {
      setBusy(false);
      setBanner(apiErrorMessage(error));
      if (error && typeof error === 'object' && 'code' in error && error.code === 'LEGAL_VERSION_MISMATCH') await session.refresh();
    }
  }

  return (
    <main className="screen-pad">
      <PageTitle className="h-l">{t('legal.update.title')}</PageTitle>
      <p className="muted" style={{ marginTop: 'var(--s3)' }}>
        {t('legal.update.body')}
      </p>
      {banner ? <Notice tone="danger">{banner}</Notice> : null}
      <form onSubmit={onSubmit} noValidate style={{ marginTop: 'var(--s4)' }}>
        <Checkbox checked={terms} onChange={(e) => setTerms(e.target.checked)} error={errors.terms}>
          {linkify(t('legal.update.terms', { v: versions?.termsVersion ?? '' }), { 'términos de uso': link('/legal/terminos') })}
        </Checkbox>
        <Checkbox checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} error={errors.privacy}>
          {linkify(t('legal.update.privacy', { v: versions?.privacyVersion ?? '' }), { 'aviso de privacidad': link('/legal/privacidad') })}
        </Checkbox>
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          <Button type="submit" busy={busy} disabled={!online}>
            {t('legal.update.accept')}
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

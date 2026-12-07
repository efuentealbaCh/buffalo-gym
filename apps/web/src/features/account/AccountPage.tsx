import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, ChevronRight, FileText, LogOut, ShieldCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { apiErrorMessage } from '../../api/errors.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { t } from '../../i18n/index.ts';
import { useSession } from '../auth/session.tsx';
import { UnitSelector } from '../user-data/UnitSelector.tsx';
import { ThemeSelector } from '../theme/ThemeProvider.tsx';

/** Cuenta y ajustes. 16a: rol, apariencia, administración, términos, privacidad y cierre de sesión; 16c agrega unidades, dispositivos, exportar y borrar. */
export function AccountPage() {
  const { user, logout } = useSession();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onLogout() {
    setBusy(true);
    setError(null);
    try {
      await logout();
      void navigate({ to: '/ingresar', replace: true });
    } catch (e) {
      setBusy(false);
      setError(apiErrorMessage(e));
    }
  }

  return (
    <div>
      <div className="top">
        <Link to="/" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{t('account.title')}</PageTitle>
        <span />
      </div>

      <section className="card" aria-label={user?.displayName}>
        <div className="between">
          <span>
            <b>{user?.displayName}</b>
            <span className="muted sm" style={{ display: 'block' }}>
              @{user?.username}
            </span>
          </span>
          <span className={user?.role === 'owner' ? 'tag pr' : 'tag'}>{t(user?.role === 'owner' ? 'account.role.owner' : 'account.role.member')}</span>
        </div>
      </section>

      <section className="card" style={{ marginTop: 'var(--s4)' }}>
        <ThemeSelector />
      </section>

      <section className="card" style={{ marginTop: 'var(--s4)' }}>
        <UnitSelector />
      </section>

      <section className="card" style={{ marginTop: 'var(--s4)' }}>
        <ul>
          {user?.role === 'owner' ? (
            <li>
              <Link to="/admin" className="menu-row">
                <Users aria-hidden="true" />
                <span>
                  <b>{t('admin.title')}</b>
                </span>
                <ChevronRight aria-hidden="true" />
              </Link>
            </li>
          ) : null}
          <li>
            <Link to="/legal/privacidad" className="menu-row">
              <ShieldCheck aria-hidden="true" />
              <span>
                <b>{t('privacy.settings.title')}</b>
                <small>{t('account.privacy.sub')}</small>
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link to="/legal/terminos" className="menu-row">
              <FileText aria-hidden="true" />
              <span>
                <b>{t('account.legal.terms')}</b>
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </section>

      <section className="card" style={{ marginTop: 'var(--s4)' }}>
        <h2 className="lbl">{t('account.session')}</h2>
        <button type="button" className="menu-row" onClick={() => setConfirming(true)}>
          <LogOut aria-hidden="true" />
          <span>
            <b>{t('account.logout')}</b>
          </span>
          <span />
        </button>
      </section>

      <Sheet open={confirming} onOpenChange={(open) => !busy && setConfirming(open)} title={t('logout.title')} description={t('logout.body')}>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          <Button busy={busy} onClick={onLogout}>
            {t('logout.cta')}
          </Button>
          <Button variant="secondary" size="m" onClick={() => setConfirming(false)}>
            {t('common.cancel')}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

import { Link } from '@tanstack/react-router';
import { ArrowLeft, ChevronRight, Dumbbell, Download, FileText, Info, Laptop, LogOut, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import { useState } from 'react';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { useSession } from '../auth/session.tsx';
import { ThemeSelector } from '../theme/ThemeProvider.tsx';
import { UnitSelector } from '../user-data/UnitSelector.tsx';
import { useSettings } from '../user-data/useSettings.ts';
import { SavedDemosCard } from '../execution/SavedDemosCard.tsx';
import { DeleteAccountSheet } from './DeleteAccountSheet.tsx';
import { ExportSheet } from './ExportSheet.tsx';
import { LogoutSheet } from './LogoutSheet.tsx';

/** Cuenta y ajustes: apariencia, unidad, «Mi gimnasio», instalación, dispositivos, mis datos, sesión y borrar la cuenta. */
export function AccountPage() {
  const { user } = useSession();
  const { update, locked } = useSettings();
  const online = useOnline();
  const [exporting, setExporting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [deleting, setDeleting] = useState(false);

  return (
    <div>
      <div className="top">
        <Link to="/" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{t('account.title')}</PageTitle>
        <span />
      </div>

      {online ? null : <Notice tone="warn">{t('account.offline')}</Notice>}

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
        <ThemeSelector disabled={locked} onSelect={(theme) => void update({ theme })} />
      </section>

      <section className="card" style={{ marginTop: 'var(--s4)' }}>
        <UnitSelector />
      </section>

      <section className="card" style={{ marginTop: 'var(--s4)' }}>
        <ul>
          <li>
            <Link to="/ejercicios" search={{ gym: 1 }} className="menu-row">
              <Dumbbell aria-hidden="true" />
              <span>
                <b>{t('account.myGym')}</b>
                <small>{t('account.myGym.sub')}</small>
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link to="/amigos" className="menu-row">
              <UserPlus aria-hidden="true" />
              <span>
                <b>{t('friends.title')}</b>
                <small>{t('progress.friends.body')}</small>
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link to="/instalar" className="menu-row">
              <Download aria-hidden="true" />
              <span>
                <b>{t('account.install')}</b>
                <small>{t('account.install.sub')}</small>
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link to="/cuenta/dispositivos" className="menu-row">
              <Laptop aria-hidden="true" />
              <span>
                <b>{t('devices.title')}</b>
                <small>{t('account.devices.link.sub')}</small>
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </section>

      <SavedDemosCard />

      <section className="card" id="exportar" style={{ marginTop: 'var(--s4)' }}>
        <h2 className="lbl">{t('account.data')}</h2>
        <button type="button" className="menu-row" onClick={() => setExporting(true)}>
          <Download aria-hidden="true" />
          <span>
            <b>{t('account.export')}</b>
            <small>{t('account.export.sub')}</small>
          </span>
          <ChevronRight aria-hidden="true" />
        </button>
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
            <Link to="/cuenta/creditos" className="menu-row">
              <Info aria-hidden="true" />
              <span>
                <b>{t('account.credits')}</b>
                <small>{t('account.credits.sub')}</small>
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
        <button type="button" className="menu-row" onClick={() => setLoggingOut(true)}>
          <LogOut aria-hidden="true" />
          <span>
            <b>{t('account.logout')}</b>
          </span>
          <span />
        </button>
        <button
          type="button"
          className="menu-row danger-row"
          aria-disabled={online ? undefined : true}
          aria-describedby={online ? undefined : 'delete-offline'}
          onClick={() => online && setDeleting(true)}
        >
          <Trash2 aria-hidden="true" />
          <span>
            <b>{t('account.delete')}</b>
            <small>{t('account.delete.sub')}</small>
          </span>
          <span />
        </button>
        {online ? null : (
          <p className="hint" id="delete-offline">
            {t('account.delete.offline')}
          </p>
        )}
      </section>

      <ExportSheet open={exporting} onOpenChange={setExporting} />
      <LogoutSheet open={loggingOut} onOpenChange={setLoggingOut} />
      <DeleteAccountSheet open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}

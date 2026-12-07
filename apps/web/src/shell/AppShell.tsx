import { Link, Outlet, useRouterState } from '@tanstack/react-router';
import { Dumbbell, Home, ListChecks, TrendingUp } from 'lucide-react';
import { t } from '../i18n/index.ts';
import { SyncStatusBar } from '../features/sync-status/SyncStatusBar.tsx';
import { UpdateBanner } from '../pwa/UpdateBanner.tsx';

const TABS = [
  { to: '/', label: 'nav.today', Icon: Home },
  { to: '/ejercicios', label: 'nav.exercises', Icon: Dumbbell },
  { to: '/rutinas', label: 'nav.routines', Icon: ListChecks },
  { to: '/progreso', label: 'nav.progress', Icon: TrendingUp },
] as const;

/** Shell con sesión: barra inferior en móvil y riel lateral desde 860 px. 4 destinos fijos (sistema de diseño §8.11). */
export function AppShell() {
  // Durante la sesión activa no hay barra de pestañas (sistema de diseño §8.11).
  const inSession = useRouterState({ select: (state) => state.location.pathname.startsWith('/sesion') });
  return (
    <div className="app">
      <a className="skip-link" href="#main">
        {t('shell.skip')}
      </a>
      {inSession ? null : (
        <nav className="tabbar" aria-label={t('nav.label')}>
          {TABS.map(({ to, label, Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === '/' }}>
              <Icon aria-hidden="true" />
              {t(label)}
            </Link>
          ))}
        </nav>
      )}
      <div className="app-content">
        <UpdateBanner />
        <SyncStatusBar />
        <main id="main" className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

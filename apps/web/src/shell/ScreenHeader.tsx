import { Link } from '@tanstack/react-router';
import { UserRound } from 'lucide-react';
import { PageTitle } from '../app/PageTitle.tsx';
import { t } from '../i18n/index.ts';

/** Título de pantalla de pestaña con el acceso a Cuenta (el icono de perfil de Hoy, UX §3). */
export function ScreenHeader({ title }: { title: string }) {
  return (
    <div className="shell-top">
      <PageTitle className="h-l">{title}</PageTitle>
      <Link to="/cuenta" className="ib" aria-label={t('account.title')}>
        <UserRound aria-hidden="true" />
      </Link>
    </div>
  );
}

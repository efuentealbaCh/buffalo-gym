import { t } from '../i18n/index.ts';
import { useSession } from '../features/auth/session.tsx';
import { ScreenHeader } from './ScreenHeader.tsx';

/** Hoy: en 16a solo el saludo; 16b agrega la próxima rutina y la sesión. */
export function HomePage() {
  const { user } = useSession();
  return <ScreenHeader title={t('home.greeting', { nombre: user?.displayName ?? '' })} />;
}

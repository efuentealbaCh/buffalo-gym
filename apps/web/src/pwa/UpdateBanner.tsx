import { useLiveQuery } from 'dexie-react-hooks';
import { Button } from '../components/ui/Button.tsx';
import { findActiveWorkout } from '../features/workout/workout.ts';
import { useUserData } from '../features/user-data/UserData.tsx';
import { t } from '../i18n/index.ts';
import { applyUpdate, useUpdateAvailable } from './update.ts';

export function UpdateBanner() {
  const available = useUpdateAvailable();
  const { db } = useUserData();
  // Recargar con una sesión abierta corta el registro de series: el aviso espera a que termine (B5).
  const inWorkout = useLiveQuery(async () => (await findActiveWorkout(db)) !== undefined, [db]);
  if (!available || inWorkout !== false) return null;
  return (
    <div className="update-banner" role="status">
      <span>{t('pwa.update.title')}</span>
      <Button size="s" variant="secondary" onClick={applyUpdate}>
        {t('pwa.update.cta')}
      </Button>
    </div>
  );
}

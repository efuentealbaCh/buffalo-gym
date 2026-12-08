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
  const show = available && inWorkout === false;
  // La región vive siempre en la página (vacía se oculta con :empty): así el lector de pantalla anuncia el aviso al aparecer (M5).
  return (
    <div className="update-banner" role="status" data-region="update">
      {show ? (
        <>
          <span>{t('pwa.update.title')}</span>
          <Button size="s" variant="secondary" onClick={applyUpdate}>
            {t('pwa.update.cta')}
          </Button>
        </>
      ) : null}
    </div>
  );
}

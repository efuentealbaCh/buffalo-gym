import { Button } from '../components/ui/Button.tsx';
import { t } from '../i18n/index.ts';
import { applyUpdate, useUpdateAvailable } from './update.ts';

export function UpdateBanner() {
  const available = useUpdateAvailable();
  if (!available) return null;
  return (
    <div className="update-banner" role="status">
      <span>{t('pwa.update.title')}</span>
      <Button size="s" variant="secondary" onClick={applyUpdate}>
        {t('pwa.update.cta')}
      </Button>
    </div>
  );
}

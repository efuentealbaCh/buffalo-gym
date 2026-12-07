import { Link } from '@tanstack/react-router';
import { Download } from 'lucide-react';
import { readEnv } from '../../device/detect.ts';
import { installTarget } from '../../device/install.ts';
import { t } from '../../i18n/index.ts';
import { isInstallGuideDismissed } from '../../pwa/install-dismiss.ts';

/** Banda de Hoy: invita a instalar la app salvo que ya esté instalada o se haya descartado (CA-67, CA-68). */
export function InstallBanner() {
  if (installTarget(readEnv()) === 'installed' || isInstallGuideDismissed(localStorage)) return null;
  return (
    <section className="card install-banner" aria-label={t('install.banner.title')}>
      <Download aria-hidden="true" />
      <div>
        <b>{t('install.banner.title')}</b>
        <p className="muted sm">{t('install.banner.body')}</p>
      </div>
      <Link to="/instalar" className="btn sec s">
        {t('install.banner.cta')}
      </Link>
    </section>
  );
}

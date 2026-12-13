import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { PageTitle } from '../../app/PageTitle.tsx';
import { t } from '../../i18n/index.ts';
import { useCatalog } from '../catalog/CatalogProvider.tsx';
import { AnimationCreditsNote } from '../execution/animation/AnimationCreditsNote.tsx';
import { MediaCreditsSection } from '../execution/MediaCreditsSection.tsx';

/** Créditos (CA-11): lo propio de la app y la atribución y licencia de cada fuente del catálogo, también sin red. */
export function CreditsPage() {
  const { sources } = useCatalog();
  return (
    <div className="stack-l">
      <div className="top">
        <Link to="/cuenta" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{t('account.credits')}</PageTitle>
        <span />
      </div>
      <p>{t('credits.own')}</p>
      <p>{t('credits.map')}</p>
      <p>{t('credits.tips')}</p>
      <AnimationCreditsNote />
      <MediaCreditsSection />
      {sources.length === 0 ? (
        <p className="muted">{t('credits.pending')}</p>
      ) : (
        <ul className="stack-l">
          {sources.map((source) => (
            <li key={source.id} className="card">
              <h2 className="h-s">{source.name}</h2>
              <p>{source.attributionText}</p>
              <p className="muted">{t('credits.license', { licencia: source.licenseName })}</p>
              {source.attributionUrl ? (
                <p>
                  <a href={source.attributionUrl} target="_blank" rel="noreferrer">
                    {t('credits.source.link')}
                  </a>
                </p>
              ) : null}
              {source.licenseUrl ? (
                <p>
                  <a href={source.licenseUrl} target="_blank" rel="noreferrer">
                    {t('credits.license.link')}
                  </a>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

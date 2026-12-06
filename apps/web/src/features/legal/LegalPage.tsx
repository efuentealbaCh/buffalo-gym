import { CURRENT_LEGAL_VERSIONS } from '@app/shared';
import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { t } from '../../i18n/index.ts';
import privacySource from '../../../../../docs/legal/aviso-de-privacidad.md?raw';
import termsSource from '../../../../../docs/legal/terminos-de-uso.md?raw';
import { Markdown, extractFullVersion } from './markdown.tsx';

const DOCUMENTS = {
  terms: { title: 'legal.page.terms', source: termsSource, version: CURRENT_LEGAL_VERSIONS.terms },
  privacy: { title: 'legal.page.privacy', source: privacySource, version: CURRENT_LEGAL_VERSIONS.privacy },
} as const;

/**
 * Términos y aviso de privacidad: el texto sale de `docs/legal/` (única fuente). Es un borrador sin
 * revisión humana (CA-85): se muestra marcado como tal hasta que `legal` y una persona lo aprueben.
 */
export function LegalPage({ document: id }: { document: keyof typeof DOCUMENTS }) {
  const doc = DOCUMENTS[id];
  return (
    <main className="screen-pad">
      <div className="top">
        <Link to="/" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{t(doc.title)}</PageTitle>
        <span />
      </div>
      <Notice tone="warn" icon="alert">
        <span>{t('legal.page.draft')}</span> <span className="num">{t('legal.page.version', { v: doc.version })}</span>
      </Notice>
      <Markdown source={extractFullVersion(doc.source)} />
    </main>
  );
}

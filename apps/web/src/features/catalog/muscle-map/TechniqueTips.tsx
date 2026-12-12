import { techniqueTipsOf } from '@app/shared';
import { Notice } from '../../../components/ui/Notice.tsx';
import { t } from '../../../i18n/index.ts';

/**
 * Consejos de técnica (HU-24, CA-97 a CA-101, CA-108). Solo los ejercicios del catálogo tienen consejos:
 * en uno propio no se muestra nada, ni siquiera el aviso de vacío.
 */
export function TechniqueTips({ instructions, source }: { instructions: readonly string[]; source: 'catalog' | 'custom' }) {
  if (source === 'custom') return null;
  const tips = techniqueTipsOf(instructions);
  if (!tips) return <p className="muted">{t('ficha.tips.empty')}</p>;
  return (
    <section className="tips">
      <h2 className="h-s">{t('ficha.tips.title')}</h2>
      <div>
        <h3>{t('ficha.tips.start')}</h3>
        <p>{tips.startPosition}</p>
      </div>
      <div>
        <h3>{t('ficha.tips.move')}</h3>
        <p>{tips.execution}</p>
      </div>
      <div>
        <h3>{t('ficha.tips.mistakes')}</h3>
        <p>{tips.commonMistakes}</p>
      </div>
      <div>
        <h3>{t('ficha.tips.breath')}</h3>
        <p>{tips.breathing}</p>
      </div>
      <Notice>{t('ficha.tips.notice')}</Notice>
    </section>
  );
}

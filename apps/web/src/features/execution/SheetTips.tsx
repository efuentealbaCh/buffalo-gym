import { techniqueTipsOf } from '@app/shared';
import { Notice } from '../../components/ui/Notice.tsx';
import { t } from '../../i18n/index.ts';
import { OrientativeNotice } from './OrientativeNotice.tsx';

/** Pestaña «Consejos»: la alternativa en texto de la animación (1.1.1). Aviso orientativo antes de los bloques. */
export function SheetTips({ instructions, noDemo }: { instructions: readonly string[]; noDemo: boolean }) {
  const tips = techniqueTipsOf(instructions);
  return (
    <div className="exec-tips">
      {noDemo ? (
        <Notice title={t('execution.nodemo.title')}>
          <span>{t('execution.nodemo.body')}</span>
        </Notice>
      ) : null}
      {tips ? (
        <>
          <OrientativeNotice />
          <h3 className="lbl">{t('ficha.tips.start')}</h3>
          <p>{tips.startPosition}</p>
          <h3 className="lbl">{t('ficha.tips.move')}</h3>
          <p>{tips.execution}</p>
          <h3 className="lbl">{t('ficha.tips.mistakes')}</h3>
          <p>{tips.commonMistakes}</p>
          <h3 className="lbl">{t('ficha.tips.breath')}</h3>
          <p>{tips.breathing}</p>
        </>
      ) : (
        <p className="muted">{t('ficha.tips.empty')}</p>
      )}
    </div>
  );
}

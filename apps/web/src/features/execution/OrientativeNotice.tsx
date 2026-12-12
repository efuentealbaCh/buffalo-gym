import { Info } from 'lucide-react';
import { t } from '../../i18n/index.ts';

/** Aviso «orientativo» de legal (D-EJ-L06): texto fijo, sin región en vivo para no anunciarlo cada vez. */
export function OrientativeNotice() {
  return (
    <div className="notice">
      <Info size={22} aria-hidden="true" />
      <p>{t('execution.notice')}</p>
    </div>
  );
}

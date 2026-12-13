import type { ResolvedAnimation } from '@app/shared';
import { Info } from 'lucide-react';
import { t } from '../../../i18n/index.ts';

/** Texto de crédito de una animación propia: lo elige `author` del patrón (ADR 0016 D5; legal §4.1). Sin enlaces: no hay terceros. */
export function animationCreditText(author: ResolvedAnimation['author']): string {
  return t(author === 'ai-assistant' ? 'execution.credit.ai' : 'execution.credit.own');
}

/** Crédito siempre visible bajo los controles y bajo el póster. Sale del bundle: se ve sin conexión. */
export function AnimationCredit({ author }: { author: ResolvedAnimation['author'] }) {
  return (
    <div className="exec-credit">
      <Info size={18} aria-hidden="true" />
      <p>{animationCreditText(author)}</p>
    </div>
  );
}

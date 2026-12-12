import type { ExecutionMedia } from '@app/shared';
import { Info } from 'lucide-react';
import { creditLinks, creditText } from './credit.ts';

/** Crédito siempre visible bajo los controles y bajo el póster. Sale del manifiesto del bundle: se ve sin conexión. */
export function ExecutionCredit({ media }: { media: ExecutionMedia }) {
  return (
    <div className="exec-credit">
      <Info size={18} aria-hidden="true" />
      <p>
        <span>{creditText(media)}</span>{' '}
        <span className="exec-credit-links">
          {creditLinks(media.credit).map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          ))}
        </span>
      </p>
    </div>
  );
}

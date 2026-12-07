import type { BodyPart } from '@app/shared';
import { t } from '../../i18n/index.ts';
import abs from '../../assets/illustrations/abs.svg';
import arms from '../../assets/illustrations/arms.svg';
import back from '../../assets/illustrations/back.svg';
import cardio from '../../assets/illustrations/cardio.svg';
import chest from '../../assets/illustrations/chest.svg';
import fullBody from '../../assets/illustrations/full_body.svg';
import legs from '../../assets/illustrations/legs.svg';
import shoulders from '../../assets/illustrations/shoulders.svg';

const ART: Record<BodyPart, string> = { abs, arms, back, cardio, chest, full_body: fullBody, legs, shoulders };

/** Ilustración genérica por parte del cuerpo (CA-73). En listas es decorativa (el nombre va al lado); en la ficha lleva texto alternativo. */
export function BodyArt({ bodyPart, size = 'list' }: { bodyPart: BodyPart; size?: 'list' | 'large' }) {
  const large = size === 'large';
  return (
    <img
      className={large ? 'art-large' : 'art-thumb'}
      src={ART[bodyPart]}
      alt={large ? t(`exercise.art.alt.${bodyPart}`) : ''}
      width={large ? 236 : 56}
      height={large ? 177 : 42}
      loading="lazy"
    />
  );
}

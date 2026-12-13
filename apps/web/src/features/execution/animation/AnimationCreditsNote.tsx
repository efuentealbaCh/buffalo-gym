import { t } from '../../../i18n/index.ts';
import { useAnimationLibrary } from './library.ts';

/**
 * Créditos › animaciones propias (ADR 0016 D5): una línea por tipo de autoría, solo si hay animaciones activas.
 * `credits.animations` dice «hechas con un asistente de IA», así que solo sale si algún patrón activo lo es; los hechos por personas
 * llevan `execution.credit.own`. Sin enlaces: no hay material de terceros.
 */
export function AnimationCreditsNote() {
  const loaded = useAnimationLibrary();
  if (!loaded || loaded.index.size === 0) return null;
  const authors = new Set([...loaded.index.values()].map((animation) => animation.author));
  return (
    <>
      {authors.has('ai-assistant') ? <p>{t('credits.animations')}</p> : null}
      {authors.has('human') ? <p>{t('execution.credit.own')}</p> : null}
    </>
  );
}

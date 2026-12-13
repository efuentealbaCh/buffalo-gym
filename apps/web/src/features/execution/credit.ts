import type { MediaCredit } from '@app/shared';
import { t } from '../../i18n/index.ts';
import type { MessageKey } from '../../i18n/es-CL.ts';
import type { DemoMedia } from './availability.ts';

const noTrailingDot = (text: string) => text.replace(/\.$/u, '');

/** Las poses de Everkinetic se acreditan por su fuente, no por la licencia declarada ni por tener o no clip. */
export const POSES_SOURCE_ID = 'everkinetic';

/**
 * Fórmula de crédito (dictamen de legal §4.1): por fuente si es Everkinetic y, en los demás casos, por la licencia
 * del crédito (dominio público, CC BY-SA o CC BY).
 */
export function creditText(media: Pick<DemoMedia, 'nameEn' | 'sourceId' | 'credit'> & { clip?: unknown }): string {
  const { credit, sourceId, nameEn } = media;
  const suffix = media.clip ? '' : '.noclip';
  const vars = { autor: credit.author, titulo: credit.title ?? nameEn, licencia: credit.licenseName, cambios: noTrailingDot(credit.changes) };
  if (sourceId === POSES_SOURCE_ID) return t('execution.credit.poses', vars);
  if (credit.licenseName === 'Public domain') return t('execution.credit.cdc', vars);
  if (credit.licenseName.startsWith('CC BY-SA')) return t(`execution.credit.bysa${suffix}` as MessageKey, vars);
  return t(`execution.credit.by${suffix}` as MessageKey, vars);
}

const isHttps = (href: string) => {
  try {
    return new URL(href).protocol === 'https:';
  } catch {
    return false;
  }
};

/** Enlaces «Fuente · Licencia»: la licencia solo si el crédito la trae (el dominio público no). */
export function creditLinks(credit: MediaCredit): { label: string; href: string }[] {
  const [source = 'Fuente', license = 'Licencia'] = t('execution.credit.links').split(' · ');
  const links = [{ label: source, href: credit.originUrl }, ...(credit.licenseUrl ? [{ label: license, href: credit.licenseUrl }] : [])];
  return links.filter((link) => isHttps(link.href));
}

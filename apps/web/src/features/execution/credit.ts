import type { ExecutionMedia, MediaCredit } from '@app/shared';
import { t } from '../../i18n/index.ts';

const noTrailingDot = (text: string) => text.replace(/\.$/u, '');

/** Fórmula de crédito según el origen (dictamen de legal §4.1). Un ejercicio con clip toma sus poses del mismo clip (R5). */
export function creditText(media: Pick<ExecutionMedia, 'nameEn' | 'clip' | 'credit'>): string {
  const { credit, clip, nameEn } = media;
  const vars = { autor: credit.author, titulo: credit.title ?? nameEn, licencia: credit.licenseName, cambios: noTrailingDot(credit.changes) };
  if (!clip) return t('execution.credit.poses', vars);
  if (credit.licenseName === 'Public domain') return t('execution.credit.cdc', vars);
  if (credit.licenseName.startsWith('CC BY-SA')) return t('execution.credit.bysa', vars);
  return t('execution.credit.by', vars);
}

/** Enlaces «Fuente · Licencia»: la licencia solo si el crédito la trae (el dominio público no). */
export function creditLinks(credit: MediaCredit): { label: string; href: string }[] {
  const [source = 'Fuente', license = 'Licencia'] = t('execution.credit.links').split(' · ');
  return [{ label: source, href: credit.originUrl }, ...(credit.licenseUrl ? [{ label: license, href: credit.licenseUrl }] : [])];
}

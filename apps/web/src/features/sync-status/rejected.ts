/** Texto es-CL del motivo de un cambio rechazado (errores-api.md, «Sincronización»). */
import type { SyncEntity } from '@app/shared';
import { type MessageKey, t } from '../../i18n/index.ts';
import type { RejectedRow } from '../../local-db/user-db.ts';

const SYNC_CODES = ['VALIDATION_FAILED', 'NOT_FOUND', 'PARENT_NOT_FOUND', 'EXERCISE_NOT_FOUND', 'LIMIT_EXCEEDED'] as const;

export function entityLabel(entity: SyncEntity): string {
  return t(`sync.entity.${entity}` as MessageKey);
}

export function rejectedReason(row: Pick<RejectedRow, 'code' | 'details'>): string {
  const max = typeof row.details?.max === 'number' ? row.details.max : undefined;
  if (row.code === 'LIMIT_EXCEEDED' && max !== undefined) {
    if (row.details?.limit === 'customExercises') return t('exercise.error.limit', { n: max });
    if (row.details?.limit === 'routines') return t('routines.error.limit', { n: max });
  }
  const code = (SYNC_CODES as readonly string[]).includes(row.code) ? row.code : 'VALIDATION_FAILED';
  return t(`error.sync.${code}` as MessageKey);
}

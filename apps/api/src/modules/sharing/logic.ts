import type { PutSharingRequest, ShareCategory } from '@app/shared';

/** Par ordenado de la conexion (`CHECK user_a < user_b`). Los uuid van en minusculas, igual que en Postgres. */
export function orderPair(x: string, y: string): { userA: string; userB: string } {
  return x < y ? { userA: x, userB: y } : { userA: y, userB: x };
}

export interface SharingDiff {
  grantsAdded: ShareCategory[];
  grantsRemoved: ShareCategory[];
  hidden: string[];
  shown: string[];
}

const CATEGORIES = ['records', 'consistency'] as const satisfies readonly ShareCategory[];

/** Diferencia entre lo que concedo hoy y el estado pedido; alimenta el registro de consentimiento (CA-59). */
export function diffSharing(current: PutSharingRequest, next: PutSharingRequest): SharingDiff {
  const before = new Set(current.hiddenExerciseIds);
  const after = new Set(next.hiddenExerciseIds);
  return {
    grantsAdded: CATEGORIES.filter((c) => next[c] && !current[c]),
    grantsRemoved: CATEGORIES.filter((c) => current[c] && !next[c]),
    hidden: [...after].filter((id) => !before.has(id)),
    shown: [...before].filter((id) => !after.has(id)),
  };
}

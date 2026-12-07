/**
 * UNICO lector de datos de otra persona (ADR 0009, NF-08). Cada consulta lleva en el mismo SQL:
 * la conexion activa del par, ambas cuentas activas, el permiso (`share_grants`) que concede el
 * dueno de los datos y los ejercicios que oculta. No hay copias ni cache: revocar tiene efecto en
 * la consulta siguiente. El resto de la API solo lee datos del `userId` de la sesion.
 *
 * Devuelve `null` cuando la conexion no es legible para quien mira (inexistente, ajena, pendiente
 * o con una cuenta desactivada): el llamador responde NOT_FOUND, igual que un recurso inexistente.
 * Si la conexion es legible pero el permiso no esta concedido, devuelve `shared: false` sin datos.
 */
import { CONSISTENCY_TIME_ZONE, type RecordSetInput, type WeightUnit } from '@app/shared';
import type { Queryable } from '../../auth/queryable.ts';

export interface SetRow {
  is_warmup: boolean;
  weight_value: string | null;
  weight_unit: WeightUnit | null;
  reps: number | null;
  duration_s: number | null;
  distance_m: string | null;
  done_at: Date | null;
}

/** Fila de `workout_sets` -> entrada de `summarizeRecords`. */
export function toRecordSet(row: SetRow): RecordSetInput {
  return {
    isWarmup: row.is_warmup,
    doneAt: row.done_at?.toISOString() ?? null,
    weight: row.weight_value !== null && row.weight_unit !== null ? { amount: Number(row.weight_value), unit: row.weight_unit } : null,
    reps: row.reps,
    durationS: row.duration_s,
    distanceM: row.distance_m === null ? null : Number(row.distance_m),
  };
}

export interface PeerRecords {
  shared: boolean;
  sets: RecordSetInput[];
}

/** Series hechas y sin calentamiento de `exerciseId` (del catalogo) de la contraparte, si concedio `records`. */
export async function readPeerRecordSets(
  sql: Queryable,
  viewerId: string,
  connectionId: string,
  exerciseId: string,
): Promise<PeerRecords | null> {
  const rows = await sql<(SetRow & { shared: boolean })[]>`
    SELECT (g.owner_id IS NOT NULL) AS shared,
           s.is_warmup, s.weight_value, s.weight_unit, s.reps, s.duration_s, s.distance_m, s.done_at
    FROM connections c
    JOIN users ua ON ua.id = c.user_a AND ua.status = 'active'
    JOIN users ub ON ub.id = c.user_b AND ub.status = 'active'
    LEFT JOIN share_grants g
      ON g.connection_id = c.id AND g.category = 'records'
     AND g.owner_id = CASE WHEN c.user_a = ${viewerId} THEN c.user_b ELSE c.user_a END
    LEFT JOIN workout_exercises we
      ON we.user_id = g.owner_id AND we.exercise_id = ${exerciseId} AND we.exercise_source = 'catalog' AND we.deleted_at IS NULL
     AND NOT EXISTS (
           SELECT 1 FROM share_hidden_exercises h
           WHERE h.connection_id = c.id AND h.owner_id = g.owner_id AND h.exercise_id = ${exerciseId})
    LEFT JOIN workouts w ON w.id = we.workout_id AND w.user_id = we.user_id AND w.deleted_at IS NULL
    LEFT JOIN workout_sets s
      ON s.workout_exercise_id = we.id AND s.user_id = we.user_id AND w.id IS NOT NULL
     AND s.deleted_at IS NULL AND s.done_at IS NOT NULL AND NOT s.is_warmup
    WHERE c.id = ${connectionId} AND c.status = 'active' AND (c.user_a = ${viewerId} OR c.user_b = ${viewerId})`;
  const first = rows[0];
  if (!first) return null;
  return { shared: first.shared, sets: rows.filter((r) => r.done_at !== null).map(toRecordSet) };
}

export interface PeerSessions {
  shared: boolean;
  startedAt: Date[];
}

/**
 * Inicio de las sesiones terminadas de la contraparte desde el lunes `since` (fecha local de
 * Santiago), si concedio `consistency`. Solo instantes: el llamador los reduce a conteos por semana.
 */
export async function readPeerSessionStarts(
  sql: Queryable,
  viewerId: string,
  connectionId: string,
  since: string,
): Promise<PeerSessions | null> {
  const rows = await sql<{ shared: boolean; started_at: Date | null }[]>`
    SELECT (g.owner_id IS NOT NULL) AS shared, w.started_at
    FROM connections c
    JOIN users ua ON ua.id = c.user_a AND ua.status = 'active'
    JOIN users ub ON ub.id = c.user_b AND ub.status = 'active'
    LEFT JOIN share_grants g
      ON g.connection_id = c.id AND g.category = 'consistency'
     AND g.owner_id = CASE WHEN c.user_a = ${viewerId} THEN c.user_b ELSE c.user_a END
    LEFT JOIN workouts w
      ON w.user_id = g.owner_id AND w.status = 'finished' AND w.deleted_at IS NULL
     AND w.started_at >= (${since}::date)::timestamp AT TIME ZONE ${CONSISTENCY_TIME_ZONE}
    WHERE c.id = ${connectionId} AND c.status = 'active' AND (c.user_a = ${viewerId} OR c.user_b = ${viewerId})`;
  const first = rows[0];
  if (!first) return null;
  return { shared: first.shared, startedAt: rows.flatMap((r) => (r.started_at ? [r.started_at] : [])) };
}

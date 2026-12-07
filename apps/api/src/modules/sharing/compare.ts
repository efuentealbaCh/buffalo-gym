import {
  CONSISTENCY_TIME_ZONE,
  CONSISTENCY_WEEKS,
  recentWeekStarts,
  sessionsPerWeek,
  summarizeRecords,
  type CompareConsistencyResponse,
  type CompareExerciseResponse,
  type RecordSummary,
  type TrackingType,
} from '@app/shared';
import type { AccountDeps } from '../../auth/deps.ts';
import { ApiError } from '../../auth/errors.ts';
import { readPeerRecordSets, readPeerSessionStarts, toRecordSet, type SetRow } from './access.ts';

const orNull = (summary: RecordSummary): RecordSummary | null => (Object.keys(summary).length === 0 ? null : summary);

/**
 * `GET /compare/:connectionId/exercises/:exerciseId` (CA-52, CA-53). Solo ejercicios del catalogo:
 * los propios nunca se comparten. Lo propio se lee por `user_id`; lo ajeno, solo por `access.ts`.
 */
export async function compareExercise(
  deps: AccountDeps,
  viewerId: string,
  connectionId: string,
  exerciseId: string,
): Promise<CompareExerciseResponse> {
  const [exercise] = await deps.sql<{ tracking_type: TrackingType }[]>`
    SELECT tracking_type FROM catalog_exercises WHERE id = ${exerciseId}`;
  if (!exercise) throw new ApiError('NOT_FOUND');
  const peer = await readPeerRecordSets(deps.sql, viewerId, connectionId, exerciseId);
  if (!peer) throw new ApiError('NOT_FOUND');
  const mine = await deps.sql<SetRow[]>`
    SELECT s.is_warmup, s.weight_value, s.weight_unit, s.reps, s.duration_s, s.distance_m, s.done_at
    FROM workout_exercises we
    JOIN workouts w ON w.id = we.workout_id AND w.user_id = we.user_id AND w.deleted_at IS NULL
    JOIN workout_sets s ON s.workout_exercise_id = we.id AND s.user_id = we.user_id
                       AND s.deleted_at IS NULL AND s.done_at IS NOT NULL AND NOT s.is_warmup
    WHERE we.user_id = ${viewerId} AND we.exercise_id = ${exerciseId} AND we.exercise_source = 'catalog' AND we.deleted_at IS NULL`;
  const type = exercise.tracking_type;
  return {
    exerciseId,
    trackingType: type,
    me: orNull(summarizeRecords(type, mine.map(toRecordSet))),
    peer: { shared: peer.shared, record: peer.shared ? orNull(summarizeRecords(type, peer.sets)) : null },
  };
}

/** `GET /compare/:connectionId/consistency` (CA-53): sesiones terminadas por semana, 4 semanas. */
export async function compareConsistency(
  deps: AccountDeps,
  viewerId: string,
  connectionId: string,
): Promise<CompareConsistencyResponse> {
  const now = deps.now();
  const [oldest] = recentWeekStarts(now, CONSISTENCY_WEEKS);
  if (!oldest) throw new ApiError('INTERNAL');
  const peer = await readPeerSessionStarts(deps.sql, viewerId, connectionId, oldest);
  if (!peer) throw new ApiError('NOT_FOUND');
  const mine = await deps.sql<{ started_at: Date }[]>`
    SELECT started_at FROM workouts
    WHERE user_id = ${viewerId} AND status = 'finished' AND deleted_at IS NULL
      AND started_at >= (${oldest}::date)::timestamp AT TIME ZONE ${CONSISTENCY_TIME_ZONE}`;
  const mineWeeks = sessionsPerWeek(mine.map((r) => r.started_at), now);
  const peerWeeks = peer.shared ? sessionsPerWeek(peer.startedAt, now) : null;
  return {
    weeks: mineWeeks.map((week, i) => ({ weekStart: week.weekStart, me: week.count, peer: peerWeeks?.[i]?.count ?? null })),
    peerShared: peer.shared,
  };
}

/** Rutas simuladas de conexiones, permisos y comparación (ADR 0009). Solo pruebas y E2E. */
import {
  type ErrorCode,
  type PutSharingRequest,
  type RecordSetInput,
  type TrackingType,
  ackNoticesRequestSchema,
  createConnectionRequestSchema,
  putSharingRequestSchema,
  recentWeekStarts,
  sessionsPerWeek,
  summarizeRecords,
} from '@app/shared';
import type { z } from 'zod';
import { MOCK_CATALOG } from './catalog-fixture.ts';

interface Connection {
  id: string;
  /** `a` pidió la conexión; `b` la recibe. */
  a: string;
  b: string;
  active: boolean;
  createdAt: string;
  acceptedAt?: string;
  sharing: Record<string, PutSharingRequest>;
}

interface LogEntry {
  userId: string;
  peerId: string;
  event: string;
  category?: 'records' | 'consistency';
  exerciseId?: string;
  at: string;
}

export interface MockSharing {
  connections: Connection[];
  notices: { id: number; userId: string; peerName: string; at: string }[];
  log: LogEntry[];
}

export const emptySharing = (): MockSharing => ({ connections: [], notices: [], log: [] });

interface User {
  id: string;
  username: string;
  displayName: string;
  status: 'active' | 'disabled';
}

interface Context {
  state: () => {
    users: User[];
    rows: { userId: string; entity: string; id: string; deleted: boolean; data?: Record<string, unknown> }[];
    sharing: MockSharing;
  };
  currentUser: () => User;
  parse: <S extends z.ZodType>(schema: S, body: unknown) => z.output<S>;
  fail: (code: ErrorCode) => Error;
  now: () => number;
}

type Route = [string, RegExp, (body: unknown, params: string[]) => { status: number; body?: unknown }];

const nothing = (): PutSharingRequest => ({ records: false, consistency: false, hiddenExerciseIds: [] });

export function sharingRoutes({ state, currentUser, parse, fail, now }: Context): Route[] {
  const at = () => new Date(now()).toISOString();
  const peerOf = (c: Connection, me: string) => (c.a === me ? c.b : c.a);
  const nameOf = (id: string) => state().users.find((u) => u.id === id)?.displayName;
  const log = (userId: string, peerId: string, event: string, extra: Partial<LogEntry> = {}) =>
    state().sharing.log.push({ userId, peerId, event, at: at(), ...extra });

  const mineOr404 = (id: string | undefined, me: string) => {
    const found = state().sharing.connections.find((c) => c.id === id && (c.a === me || c.b === me));
    if (!found) throw fail('NOT_FOUND');
    return found;
  };
  const activeOr404 = (id: string | undefined, me: string) => {
    const found = mineOr404(id, me);
    if (!found.active) throw fail('NOT_FOUND');
    return found;
  };

  const view = (c: Connection, me: string) => {
    const peer = peerOf(c, me);
    const theirs = c.sharing[peer] ?? nothing();
    return {
      id: c.id,
      peer: { id: peer, displayName: nameOf(peer) ?? '' },
      status: c.active ? 'active' : c.a === me ? 'pending_outgoing' : 'pending_incoming',
      createdAt: c.createdAt,
      ...(c.active
        ? { acceptedAt: c.acceptedAt, mine: c.sharing[me] ?? nothing(), theirs: { records: theirs.records, consistency: theirs.consistency } }
        : {}),
    };
  };

  const rows = (userId: string, entity: string) =>
    state().rows.filter((r) => r.userId === userId && r.entity === entity && !r.deleted).map((r) => r.data ?? {});
  const finished = (userId: string) => rows(userId, 'workout').filter((w) => w.status === 'finished');

  const record = (userId: string, exerciseId: string, type: TrackingType) => {
    const workouts = new Set(finished(userId).map((w) => w.id));
    const entries = new Set(
      rows(userId, 'workoutExercise').filter((e) => e.exerciseId === exerciseId && workouts.has(e.workoutId)).map((e) => e.id),
    );
    const sets = rows(userId, 'workoutSet').filter((s) => entries.has(s.workoutExerciseId)) as unknown as RecordSetInput[];
    const summary = summarizeRecords(type, sets);
    return Object.keys(summary).length === 0 ? null : summary;
  };

  const ok = (body: unknown, status = 200) => ({ status, body });
  const noContent = () => ({ status: 204 });

  return [
    ['GET', /^\/connections$/, () => {
      const me = currentUser().id;
      const { connections, notices } = state().sharing;
      return ok({
        connections: connections.filter((c) => c.a === me || c.b === me).map((c) => view(c, me)),
        notices: notices.filter((n) => n.userId === me).map((n) => ({ id: n.id, kind: 'connection_ended', peerDisplayName: n.peerName, at: n.at })),
      });
    }],
    ['POST', /^\/connections$/, (raw) => {
      const me = currentUser();
      const { username } = parse(createConnectionRequestSchema, raw);
      const peer = state().users.find((u) => u.username === username && u.status === 'active');
      if (!peer) throw fail('NOT_FOUND');
      if (peer.id === me.id) throw fail('VALIDATION_FAILED');
      if (state().sharing.connections.some((c) => [c.a, c.b].includes(me.id) && [c.a, c.b].includes(peer.id))) throw fail('CONNECTION_EXISTS');
      const connection: Connection = { id: crypto.randomUUID(), a: me.id, b: peer.id, active: false, createdAt: at(), sharing: {} };
      state().sharing.connections.push(connection);
      log(me.id, peer.id, 'connection_requested');
      return ok({ connection: view(connection, me.id) }, 201);
    }],
    ['POST', /^\/connections\/notices\/ack$/, (raw) => {
      const me = currentUser().id;
      const { ids } = parse(ackNoticesRequestSchema, raw);
      state().sharing.notices = state().sharing.notices.filter((n) => n.userId !== me || !ids.includes(n.id));
      return noContent();
    }],
    ['POST', /^\/connections\/([^/]+)\/accept$/, (_b, [id]) => {
      const me = currentUser().id;
      const connection = mineOr404(id, me);
      if (connection.active || connection.b !== me) throw fail('NOT_FOUND');
      connection.active = true;
      connection.acceptedAt = at();
      log(me, connection.a, 'connection_accepted');
      log(connection.a, me, 'connection_accepted');
      return ok({ connection: view(connection, me) });
    }],
    ['DELETE', /^\/connections\/([^/]+)$/, (_b, [id]) => {
      const me = currentUser();
      const connection = mineOr404(id, me.id);
      const peer = peerOf(connection, me.id);
      const { sharing } = state();
      sharing.connections = sharing.connections.filter((c) => c !== connection);
      if (connection.active) {
        log(me.id, peer, 'connection_revoked');
        log(peer, me.id, 'connection_ended');
        sharing.notices.push({ id: sharing.log.length, userId: peer, peerName: me.displayName, at: at() });
      } else log(me.id, peer, connection.a === me.id ? 'connection_cancelled' : 'connection_declined');
      return noContent();
    }],
    ['PUT', /^\/connections\/([^/]+)\/sharing$/, (raw, [id]) => {
      const me = currentUser().id;
      const next = parse(putSharingRequestSchema, raw);
      const connection = activeOr404(id, me);
      const peer = peerOf(connection, me);
      const before = connection.sharing[me] ?? nothing();
      for (const category of ['records', 'consistency'] as const) {
        if (before[category] !== next[category]) log(me, peer, next[category] ? 'grant_added' : 'grant_removed', { category });
      }
      for (const exerciseId of next.hiddenExerciseIds) if (!before.hiddenExerciseIds.includes(exerciseId)) log(me, peer, 'exercise_hidden', { exerciseId });
      for (const exerciseId of before.hiddenExerciseIds) if (!next.hiddenExerciseIds.includes(exerciseId)) log(me, peer, 'exercise_shown', { exerciseId });
      connection.sharing[me] = next;
      return ok({ mine: next });
    }],
    ['GET', /^\/compare\/([^/]+)\/exercises\/([^/]+)$/, (_b, [id, exerciseId]) => {
      const me = currentUser().id;
      const connection = activeOr404(id, me);
      const exercise = MOCK_CATALOG.exercises.find((e) => e.id === exerciseId);
      if (!exercise) throw fail('NOT_FOUND');
      const peer = peerOf(connection, me);
      const grant = connection.sharing[peer] ?? nothing();
      const visible = grant.records && !grant.hiddenExerciseIds.includes(exercise.id);
      return ok({
        exerciseId: exercise.id,
        trackingType: exercise.trackingType,
        me: record(me, exercise.id, exercise.trackingType),
        peer: { shared: grant.records, record: visible ? record(peer, exercise.id, exercise.trackingType) : null },
      });
    }],
    ['GET', /^\/compare\/([^/]+)\/consistency$/, (_b, [id]) => {
      const me = currentUser().id;
      const connection = activeOr404(id, me);
      const peer = peerOf(connection, me);
      const shared = connection.sharing[peer]?.consistency ?? false;
      const today = new Date(now());
      const counts = (userId: string) => sessionsPerWeek(finished(userId).map((w) => String(w.startedAt)), today);
      const mine = counts(me);
      const theirs = counts(peer);
      return ok({
        weeks: recentWeekStarts(today).map((weekStart, i) => ({ weekStart, me: mine[i]?.count ?? 0, peer: shared ? (theirs[i]?.count ?? 0) : null })),
        peerShared: shared,
      });
    }],
    ['GET', /^\/me\/sharing-log$/, () => {
      const me = currentUser().id;
      return ok(
        state().sharing.log.filter((e) => e.userId === me).map(({ userId: _userId, peerId, ...entry }) => {
          const displayName = nameOf(peerId);
          return { ...entry, counterpart: displayName === undefined ? null : { displayName } };
        }),
      );
    }],
  ];
}

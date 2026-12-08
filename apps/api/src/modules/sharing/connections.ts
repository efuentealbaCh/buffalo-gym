import type { Connection, ConnectionListResponse, PutSharingRequest, ShareCategory } from '@app/shared';
import type { AccountDeps } from '../../auth/deps.ts';
import { ApiError } from '../../auth/errors.ts';
import type { Queryable } from '../../auth/queryable.ts';
import { diffSharing, orderPair } from './logic.ts';

interface ConnectionRow {
  id: string;
  user_a: string;
  user_b: string;
  requested_by: string;
  status: 'pending' | 'active';
  created_at: Date;
  accepted_at: Date | null;
  peer_id: string;
  peer_display_name: string;
}

/*
 * Orden de candados: la regla unica esta en `admin/connections.ts`. Aqui, toda transaccion bloquea primero
 * las dos cuentas del par `FOR SHARE` en una sola sentencia `ORDER BY id` (espera a una desactivacion,
 * borrado o traspaso en curso), despues vuelve a leer la conexion y solo entonces escribe en
 * `connections` y `share_*`, cuyas FK ya no tienen que esperar nada.
 */

/** Bloquea las cuentas activas del par y devuelve cuantas hay (las desactivadas no se bloquean). */
async function lockActiveUsers(tx: Queryable, ids: string[]): Promise<number> {
  const rows = await tx<{ id: string }[]>`SELECT id FROM users WHERE id = ANY(${ids}::uuid[]) AND status = 'active' ORDER BY id FOR SHARE`;
  return rows.length;
}

/** Bloquea las cuentas del par que existan, sin mirar su estado: revocar sigue funcionando con una desactivada. */
async function lockUsers(tx: Queryable, ids: string[]): Promise<void> {
  await tx`SELECT id FROM users WHERE id = ANY(${ids}::uuid[]) ORDER BY id FOR SHARE`;
}

/**
 * Tope de acumulacion del registro de consentimiento (S-03): solo se inserta, asi que sin tope una persona
 * podria llenarlo pidiendo y cancelando conexiones o alternando permisos. Se aplica a lo que AMPLIA lo
 * compartido o crea conexiones; dejar de compartir, ocultar, rechazar y revocar nunca se bloquean.
 */
async function assertShareEventsCapacity(tx: Queryable, deps: AccountDeps, userId: string): Promise<void> {
  const [row] = await tx<{ n: number }[]>`SELECT count(*)::int AS n FROM share_events WHERE user_id = ${userId}`;
  if ((row?.n ?? 0) >= deps.config.volume.shareEvents) throw new ApiError('RATE_LIMITED');
}

const NO_SHARING: PutSharingRequest = { records: false, consistency: false, hiddenExerciseIds: [] };

/** Conexiones de `userId` con su contraparte activa; con `onlyId`, una sola. Nunca devuelve las de otras personas. */
async function selectConnections(sql: Queryable, userId: string, onlyId?: string): Promise<ConnectionRow[]> {
  return sql<ConnectionRow[]>`
    SELECT c.id, c.user_a, c.user_b, c.requested_by, c.status, c.created_at, c.accepted_at,
           p.id AS peer_id, p.display_name AS peer_display_name
    FROM connections c
    JOIN users p ON p.id = CASE WHEN c.user_a = ${userId} THEN c.user_b ELSE c.user_a END AND p.status = 'active'
    WHERE (c.user_a = ${userId} OR c.user_b = ${userId}) ${onlyId === undefined ? sql`` : sql`AND c.id = ${onlyId}`}
    ORDER BY c.created_at ASC, c.id ASC`;
}

/** Lo que concede cada lado en las conexiones activas dadas. `hidden` solo lo de `userId`: nunca los ocultos ajenos. */
async function loadSharing(sql: Queryable, userId: string, connectionIds: string[]) {
  const mine = new Map<string, PutSharingRequest>();
  const theirs = new Map<string, { records: boolean; consistency: boolean }>();
  if (connectionIds.length === 0) return { mine, theirs };
  const grants = await sql<{ connection_id: string; owner_id: string; category: ShareCategory }[]>`
    SELECT g.connection_id, g.owner_id, g.category
    FROM share_grants g
    JOIN connections c ON c.id = g.connection_id
    WHERE g.connection_id = ANY(${connectionIds}::uuid[]) AND (c.user_a = ${userId} OR c.user_b = ${userId})`;
  const hidden = await sql<{ connection_id: string; exercise_id: string }[]>`
    SELECT connection_id, exercise_id FROM share_hidden_exercises
    WHERE connection_id = ANY(${connectionIds}::uuid[]) AND owner_id = ${userId}
    ORDER BY hidden_at ASC, exercise_id ASC`;
  for (const id of connectionIds) {
    mine.set(id, { ...NO_SHARING, hiddenExerciseIds: [] });
    theirs.set(id, { records: false, consistency: false });
  }
  for (const g of grants) {
    const target = g.owner_id === userId ? mine.get(g.connection_id) : theirs.get(g.connection_id);
    if (target) target[g.category] = true;
  }
  for (const h of hidden) mine.get(h.connection_id)?.hiddenExerciseIds.push(h.exercise_id);
  return { mine, theirs };
}

function toConnection(
  row: ConnectionRow,
  userId: string,
  sharing: Awaited<ReturnType<typeof loadSharing>>,
): Connection {
  const base = { id: row.id, peer: { id: row.peer_id, displayName: row.peer_display_name }, createdAt: row.created_at.toISOString() };
  if (row.status === 'pending') {
    return { ...base, status: row.requested_by === userId ? 'pending_outgoing' : 'pending_incoming' };
  }
  return {
    ...base,
    status: 'active',
    acceptedAt: (row.accepted_at as Date).toISOString(),
    mine: sharing.mine.get(row.id) ?? NO_SHARING,
    theirs: sharing.theirs.get(row.id) ?? { records: false, consistency: false },
  };
}

async function getConnection(sql: Queryable, userId: string, id: string): Promise<Connection> {
  const [row] = await selectConnections(sql, userId, id);
  if (!row) throw new ApiError('NOT_FOUND');
  return toConnection(row, userId, await loadSharing(sql, userId, row.status === 'active' ? [row.id] : []));
}

/** `GET /connections`: mis conexiones y mis avisos sin ver. */
export async function listConnections(deps: AccountDeps, userId: string): Promise<ConnectionListResponse> {
  const rows = await selectConnections(deps.sql, userId);
  const sharing = await loadSharing(deps.sql, userId, rows.filter((r) => r.status === 'active').map((r) => r.id));
  const notices = await deps.sql<{ id: string; peer_display_name: string | null; created_at: Date }[]>`
    SELECT e.id, u.display_name AS peer_display_name, e.created_at
    FROM share_events e
    LEFT JOIN users u ON u.id = e.counterpart_id
    WHERE e.user_id = ${userId} AND e.event = 'connection_ended' AND e.seen_at IS NULL
    ORDER BY e.id ASC`;
  return {
    connections: rows.map((row) => toConnection(row, userId, sharing)),
    notices: notices.map((n) => ({
      id: Number(n.id),
      kind: 'connection_ended' as const,
      peerDisplayName: n.peer_display_name,
      at: n.created_at.toISOString(),
    })),
  };
}

/** `POST /connections`: solicitud por nombre de usuario exacto (sin directorio). Uno mismo es VALIDATION_FAILED. */
export async function requestConnection(deps: AccountDeps, userId: string, username: string): Promise<Connection> {
  return deps.sql.begin(async (tx) => {
    const [target] = await tx<{ id: string }[]>`SELECT id FROM users WHERE username = ${username} AND status = 'active'`;
    if (!target) throw new ApiError('NOT_FOUND');
    if (target.id === userId) throw new ApiError('VALIDATION_FAILED', { details: { fieldErrors: { username: ['No puedes conectarte contigo'] } } });
    // Una desactivacion o borrado en curso termina antes de crear la conexion (o esta se crea antes y la operacion la borra).
    if ((await lockActiveUsers(tx, [userId, target.id])) !== 2) throw new ApiError('NOT_FOUND');
    const { userA, userB } = orderPair(userId, target.id);
    const [created] = await tx<{ id: string }[]>`
      INSERT INTO connections (user_a, user_b, requested_by, status, created_at)
      VALUES (${userA}, ${userB}, ${userId}, 'pending', ${deps.now()})
      ON CONFLICT (user_a, user_b) DO NOTHING
      RETURNING id`;
    if (!created) throw new ApiError('CONNECTION_EXISTS');
    await assertShareEventsCapacity(tx, deps, userId); // si falla, la transaccion deshace la conexion recien creada
    await tx`
      INSERT INTO share_events (user_id, counterpart_id, event, created_at)
      VALUES (${userId}, ${target.id}, 'connection_requested', ${deps.now()})`;
    return getConnection(tx, userId, created.id);
  });
}

/** `POST /connections/:id/accept`: solo quien recibe la solicitud. Queda activa y sin nada compartido (CA-54). */
export async function acceptConnection(deps: AccountDeps, userId: string, id: string): Promise<Connection> {
  return deps.sql.begin(async (tx) => {
    const [pending] = await tx<{ user_a: string; user_b: string }[]>`
      SELECT user_a, user_b FROM connections
      WHERE id = ${id} AND status = 'pending' AND requested_by <> ${userId} AND (user_a = ${userId} OR user_b = ${userId})`;
    if (!pending) throw new ApiError('NOT_FOUND');
    // Primero users (por id), luego la conexion; una desactivacion o borrado simultaneo espera o gana.
    await lockActiveUsers(tx, [pending.user_a, pending.user_b]);
    const [accepted] = await tx<{ requested_by: string }[]>`
      UPDATE connections c SET status = 'active', accepted_at = ${deps.now()}
      WHERE c.id = ${id} AND c.status = 'pending' AND c.requested_by <> ${userId}
        AND (c.user_a = ${userId} OR c.user_b = ${userId})
        AND (SELECT count(*) FROM users u WHERE u.id IN (c.user_a, c.user_b) AND u.status = 'active') = 2
      RETURNING c.requested_by`;
    if (!accepted) throw new ApiError('NOT_FOUND');
    const now = deps.now();
    await tx`
      INSERT INTO share_events (user_id, counterpart_id, event, created_at)
      VALUES (${userId}, ${accepted.requested_by}, 'connection_accepted', ${now}),
             (${accepted.requested_by}, ${userId}, 'connection_accepted', ${now})`;
    return getConnection(tx, userId, id);
  });
}

/**
 * `DELETE /connections/:id`: rechazar, cancelar o revocar (CA-55). El borrado se lleva los permisos en
 * cascada; al revocar una conexion activa, la otra persona recibe el aviso neutro `connection_ended`.
 */
export async function endConnection(deps: AccountDeps, userId: string, id: string): Promise<void> {
  await deps.sql.begin(async (tx) => {
    const [pair] = await tx<{ user_a: string; user_b: string }[]>`
      SELECT user_a, user_b FROM connections WHERE id = ${id} AND (user_a = ${userId} OR user_b = ${userId})`;
    if (!pair) throw new ApiError('NOT_FOUND');
    // Cuentas antes que la conexion: el aviso en share_events pide FOR KEY SHARE sobre ambas (FK).
    await lockUsers(tx, [pair.user_a, pair.user_b]);
    // El DELETE vuelve a leer la conexion: si una desactivacion o borrado ya la termino, es NOT_FOUND.
    const [gone] = await tx<{ status: 'pending' | 'active'; requested_by: string; user_a: string; user_b: string }[]>`
      DELETE FROM connections
      WHERE id = ${id} AND (user_a = ${userId} OR user_b = ${userId})
      RETURNING status, requested_by, user_a, user_b`;
    if (!gone) throw new ApiError('NOT_FOUND');
    const peerId = gone.user_a === userId ? gone.user_b : gone.user_a;
    const now = deps.now();
    if (gone.status === 'active') {
      await tx`
        INSERT INTO share_events (user_id, counterpart_id, event, created_at)
        VALUES (${userId}, ${peerId}, 'connection_revoked', ${now}),
               (${peerId}, ${userId}, 'connection_ended', ${now})`;
    } else {
      const event = gone.requested_by === userId ? 'connection_cancelled' : 'connection_declined';
      await tx`INSERT INTO share_events (user_id, counterpart_id, event, created_at) VALUES (${userId}, ${peerId}, ${event}, ${now})`;
    }
  });
}

/**
 * `PUT /connections/:id/sharing`: reemplaza el estado completo de lo que YO concedo (CA-54). Primero se leen
 * los dos usuarios del par sin candado, se bloquean con `FOR SHARE` (por id: esperan a una desactivacion o
 * borrado de cuenta) y despues la conexion con `FOR NO KEY UPDATE`, que serializa dos PUT del mismo par y
 * hace esperar a una revocacion simultanea (el DELETE lo necesita) sin bloquear las FK de los permisos.
 */
export async function putSharing(
  deps: AccountDeps,
  userId: string,
  id: string,
  request: PutSharingRequest,
): Promise<{ mine: PutSharingRequest }> {
  const next: PutSharingRequest = { ...request, hiddenExerciseIds: [...new Set(request.hiddenExerciseIds.map((x) => x.toLowerCase()))] };
  return deps.sql.begin(async (tx) => {
    const [pair] = await tx<{ user_a: string; user_b: string }[]>`
      SELECT user_a, user_b FROM connections WHERE id = ${id} AND (user_a = ${userId} OR user_b = ${userId})`;
    if (!pair) throw new ApiError('NOT_FOUND');
    await lockActiveUsers(tx, [pair.user_a, pair.user_b]);
    const [conn] = await tx<{ id: string; user_a: string; user_b: string }[]>`
      SELECT c.id, c.user_a, c.user_b FROM connections c
      WHERE c.id = ${id} AND c.status = 'active' AND (c.user_a = ${userId} OR c.user_b = ${userId})
        AND (SELECT count(*) FROM users u WHERE u.id IN (c.user_a, c.user_b) AND u.status = 'active') = 2
      FOR NO KEY UPDATE OF c`;
    if (!conn) throw new ApiError('NOT_FOUND');
    if (next.hiddenExerciseIds.length > 0) {
      const found = await tx<{ id: string }[]>`SELECT id FROM catalog_exercises WHERE id = ANY(${next.hiddenExerciseIds}::uuid[])`;
      if (found.length !== next.hiddenExerciseIds.length) throw new ApiError('EXERCISE_NOT_FOUND');
    }
    const peerId = conn.user_a === userId ? conn.user_b : conn.user_a;
    const { mine } = await loadSharing(tx, userId, [id]);
    const current = mine.get(id) ?? NO_SHARING;
    const diff = diffSharing(current, next);
    if (diff.grantsAdded.length > 0 || diff.shown.length > 0) await assertShareEventsCapacity(tx, deps, userId);
    const now = deps.now();

    for (const category of diff.grantsAdded) {
      await tx`
        INSERT INTO share_grants (connection_id, user_a, user_b, owner_id, category, granted_at)
        VALUES (${id}, ${conn.user_a}, ${conn.user_b}, ${userId}, ${category}, ${now})`;
    }
    if (diff.grantsRemoved.length > 0) {
      await tx`DELETE FROM share_grants WHERE connection_id = ${id} AND owner_id = ${userId} AND category = ANY(${diff.grantsRemoved})`;
    }
    for (const exerciseId of diff.hidden) {
      await tx`
        INSERT INTO share_hidden_exercises (connection_id, user_a, user_b, owner_id, exercise_id, hidden_at)
        VALUES (${id}, ${conn.user_a}, ${conn.user_b}, ${userId}, ${exerciseId}, ${now})`;
    }
    if (diff.shown.length > 0) {
      await tx`DELETE FROM share_hidden_exercises WHERE connection_id = ${id} AND owner_id = ${userId} AND exercise_id = ANY(${diff.shown}::uuid[])`;
    }

    const events = [
      ...diff.grantsAdded.map((category) => ({ event: 'grant_added', category, exerciseId: null })),
      ...diff.grantsRemoved.map((category) => ({ event: 'grant_removed', category, exerciseId: null })),
      ...diff.hidden.map((exerciseId) => ({ event: 'exercise_hidden', category: null, exerciseId })),
      ...diff.shown.map((exerciseId) => ({ event: 'exercise_shown', category: null, exerciseId })),
    ];
    for (const e of events) {
      await tx`
        INSERT INTO share_events (user_id, counterpart_id, event, category, exercise_id, created_at)
        VALUES (${userId}, ${peerId}, ${e.event}, ${e.category}, ${e.exerciseId}, ${now})`;
    }
    return { mine: next };
  });
}

/** `POST /connections/notices/ack`: marca como vistos solo MIS avisos. */
export async function ackNotices(deps: AccountDeps, userId: string, ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  await deps.sql`
    UPDATE share_events SET seen_at = ${deps.now()}
    WHERE user_id = ${userId} AND event = 'connection_ended' AND seen_at IS NULL AND id = ANY(${ids}::bigint[])`;
}

/** `GET /me/sharing-log` (CA-59): mi registro de consentimiento, con el nombre actual de la contraparte. */
export async function sharingLog(deps: AccountDeps, userId: string) {
  const rows = await deps.sql<
    { event: string; category: ShareCategory | null; exercise_id: string | null; display_name: string | null; created_at: Date }[]
  >`
    SELECT e.event, e.category, e.exercise_id, u.display_name, e.created_at
    FROM share_events e
    LEFT JOIN users u ON u.id = e.counterpart_id
    WHERE e.user_id = ${userId}
    ORDER BY e.id ASC`;
  return rows.map((r) => ({
    event: r.event,
    ...(r.category ? { category: r.category } : {}),
    ...(r.exercise_id ? { exerciseId: r.exercise_id } : {}),
    counterpart: r.display_name === null ? null : { displayName: r.display_name },
    at: r.created_at.toISOString(),
  }));
}

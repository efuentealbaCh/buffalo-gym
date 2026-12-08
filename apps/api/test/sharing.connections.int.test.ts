/** Conexiones, permisos y registro de consentimiento (ADR 0009, CA-51, CA-54, CA-55, CA-58, CA-59). */
import {
  connectionListResponseSchema,
  connectionResponseSchema,
  putSharingResponseSchema,
  sharingLogResponseSchema,
} from '@app/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  Client,
  freshDb,
  memberClient,
  ownerClient,
  PASSWORD,
  startApp,
  startPostgres,
  stopPostgres,
  type PgHarness,
  type TestApp,
} from './auth.helpers.ts';
import { hashPassword } from '../src/auth/passwords.ts';
import { connect, NOW, RATE_OFF, share, userIdOf } from './sharing.helpers.ts';
import { seedCatalog, uuid, type SeededCatalog } from './sync.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let a: Client; // dueno, "dueno"
let b: Client; // "ana"
let c: Client; // "carla"
let aId: string;
let bId: string;
let catalog: SeededCatalog;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
afterEach(() => app.close());

beforeEach(async () => {
  app = await startApp(await freshDb(pg), { rateLimit: RATE_OFF });
  app.clock.now = NOW;
  a = await ownerClient(app);
  b = await memberClient(app, a, 'ana', 'Ana');
  c = await memberClient(app, a, 'carla', 'Carla');
  aId = await userIdOf(a);
  bId = await userIdOf(b);
  catalog = await seedCatalog(app.sql);
});

const list = async (client: Client) => connectionListResponseSchema.parse((await client.get('/connections')).body);

describe('sesion y cabeceras', () => {
  it('todas las rutas exigen sesion', async () => {
    const anon = new Client(app);
    const id = uuid();
    const calls = [
      anon.get('/connections'),
      anon.post('/connections', { username: 'ana' }),
      anon.post(`/connections/${id}/accept`),
      anon.delete(`/connections/${id}`),
      anon.request('PUT', `/connections/${id}/sharing`, { body: { records: true, consistency: true, hiddenExerciseIds: [] } }),
      anon.post('/connections/notices/ack', { ids: [1] }),
      anon.get('/me/sharing-log'),
    ];
    for (const res of await Promise.all(calls)) expect(res.status).toBe(401);
  });

  it('las respuestas llevan no-store', async () => {
    const res = await a.get('/connections');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const created = await a.post('/connections', { username: 'ana' });
    expect(created.headers.get('cache-control')).toBe('no-store');
    expect((await a.get('/me/sharing-log')).headers.get('cache-control')).toBe('no-store');
  });
});

describe('POST /connections: tope de solicitudes por minuto (S-15)', () => {
  it('tras el tope responde 429 con Retry-After (cuenten o no los intentos fallidos) y no afecta a otras personas ni a la lectura', async () => {
    app.config.connectionRequestsPerMin = 3;
    // 2 intentos por nombres que no existen y 1 real: el sondeo de nombres consume cupo igual que una solicitud valida.
    expect((await a.post('/connections', { username: 'nadie-1' })).status).toBe(404);
    expect((await a.post('/connections', { username: 'nadie-2' })).status).toBe(404);
    expect((await a.post('/connections', { username: 'ana' })).status).toBe(201);
    const blocked = await a.post('/connections', { username: 'nadie-3' });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(Number(blocked.headers.get('retry-after'))).toBeLessThanOrEqual(60);
    // Con el cupo agotado tampoco se distingue un nombre real de uno inexistente.
    expect((await a.post('/connections', { username: 'carla' })).status).toBe(429);
    // Otra persona conserva su cupo; leer y aceptar no cuentan.
    expect((await b.post('/connections', { username: 'carla' })).status).toBe(201);
    expect((await a.get('/connections')).status).toBe(200);
    // La ventana es de 60 s: pasado el minuto, A vuelve a poder pedir.
    app.clock.now = new Date(NOW.getTime() + 61_000);
    expect((await a.post('/connections', { username: 'carla' })).status).toBe(201);
  });

  it('con el valor por defecto (10/min) el uso normal no se ve afectado', async () => {
    expect(app.config.connectionRequestsPerMin).toBe(10);
    expect((await a.post('/connections', { username: 'ana' })).status).toBe(201);
    expect((await a.post('/connections', { username: 'carla' })).status).toBe(201);
    expect((await a.post('/connections', { username: 'ana' })).body.error.code).toBe('CONNECTION_EXISTS');
  });
});

describe('POST /connections (CA-51)', () => {
  it('crea una solicitud pendiente: A la ve saliente y B entrante, sin datos de entrenamiento', async () => {
    const res = await a.post('/connections', { username: 'ana' });
    expect(res.status).toBe(201);
    const { connection } = connectionResponseSchema.parse(res.body);
    expect(connection).toMatchObject({ status: 'pending_outgoing', peer: { id: bId, displayName: 'Ana' } });
    expect(connection.mine).toBeUndefined();
    expect(connection.theirs).toBeUndefined();
    expect((await list(a)).connections[0]).toMatchObject({ id: connection.id, status: 'pending_outgoing' });
    expect((await list(b)).connections[0]).toMatchObject({ id: connection.id, status: 'pending_incoming', peer: { id: aId, displayName: 'Dueño' } });
    expect((await list(c)).connections).toEqual([]);
  });

  it('el nombre de usuario no distingue mayusculas', async () => {
    expect((await a.post('/connections', { username: 'ANA' })).status).toBe(201);
  });

  it('un usuario inexistente o desactivado es NOT_FOUND', async () => {
    expect((await a.post('/connections', { username: 'nadie' })).body.error.code).toBe('NOT_FOUND');
    expect((await a.post(`/admin/users/${bId}/deactivate`)).status).toBe(204);
    const res = await a.post('/connections', { username: 'ana' });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('no se puede conectar con uno mismo ni con un nombre mal formado', async () => {
    const self = await a.post('/connections', { username: 'dueno' });
    expect(self.status).toBe(400);
    expect(self.body.error.code).toBe('VALIDATION_FAILED');
    expect((await a.post('/connections', { username: 'a' })).status).toBe(400);
    expect((await a.post('/connections', {})).status).toBe(400);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
  });

  it('una segunda solicitud, en cualquier sentido, es CONNECTION_EXISTS 409', async () => {
    expect((await a.post('/connections', { username: 'ana' })).status).toBe(201);
    const same = await a.post('/connections', { username: 'ana' });
    expect(same.status).toBe(409);
    expect(same.body.error.code).toBe('CONNECTION_EXISTS');
    expect((await b.post('/connections', { username: 'dueno' })).body.error.code).toBe('CONNECTION_EXISTS');
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(1);
  });

  it('solicitudes simultaneas del mismo par dejan una sola conexion', async () => {
    const results = await Promise.all([a.post('/connections', { username: 'ana' }), b.post('/connections', { username: 'dueno' })]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(1);
  });
});

describe('POST /connections/:id/accept (CA-51, CA-54)', () => {
  it('solo quien recibe la solicitud puede aceptar; queda activa y sin nada compartido', async () => {
    const id = (await a.post('/connections', { username: 'ana' })).body.connection.id as string;
    expect((await a.post(`/connections/${id}/accept`)).status).toBe(404); // quien la pidio
    expect((await c.post(`/connections/${id}/accept`)).status).toBe(404); // un tercero
    expect((await b.post(`/connections/${uuid()}/accept`)).status).toBe(404);
    expect((await list(b)).connections[0]?.status).toBe('pending_incoming');

    const res = await b.post(`/connections/${id}/accept`);
    expect(res.status).toBe(200);
    const { connection } = connectionResponseSchema.parse(res.body);
    expect(connection).toMatchObject({
      id,
      status: 'active',
      peer: { id: aId },
      mine: { records: false, consistency: false, hiddenExerciseIds: [] },
      theirs: { records: false, consistency: false },
    });
    expect(connection.acceptedAt).toBeDefined();
    expect(await app.sql`SELECT 1 FROM share_grants`).toHaveLength(0);
    expect((await list(a)).connections[0]).toMatchObject({ status: 'active', peer: { id: bId } });
  });

  it('aceptar de nuevo una conexion ya activa es NOT_FOUND', async () => {
    const id = await connect(a, b, 'ana');
    expect((await b.post(`/connections/${id}/accept`)).status).toBe(404);
    expect((await a.post(`/connections/${id}/accept`)).status).toBe(404);
  });

  it('un id que no es uuid es VALIDATION_FAILED', async () => {
    expect((await b.post('/connections/xyz/accept')).status).toBe(400);
  });
});

describe('DELETE /connections/:id (CA-51, CA-55)', () => {
  it('rechazar: quien recibe la solicitud la borra, nadie ve nada y no hay aviso para el otro', async () => {
    const id = (await a.post('/connections', { username: 'ana' })).body.connection.id as string;
    expect((await b.delete(`/connections/${id}`)).status).toBe(204);
    expect((await list(a)).connections).toEqual([]);
    expect((await list(a)).notices).toEqual([]);
    expect((await list(b)).connections).toEqual([]);
    const log = await app.sql`SELECT user_id, event FROM share_events ORDER BY id`;
    expect(log.map((r) => r.event)).toEqual(['connection_requested', 'connection_declined']);
  });

  it('cancelar: quien la pidio puede retirarla, y despues se puede pedir de nuevo', async () => {
    const id = (await a.post('/connections', { username: 'ana' })).body.connection.id as string;
    expect((await a.delete(`/connections/${id}`)).status).toBe(204);
    expect((await app.sql`SELECT event FROM share_events WHERE user_id = ${aId} ORDER BY id`).map((r) => r.event)).toEqual([
      'connection_requested',
      'connection_cancelled',
    ]);
    expect((await a.post('/connections', { username: 'ana' })).status).toBe(201);
  });

  it('un tercero o un id inexistente reciben NOT_FOUND y la conexion sigue intacta', async () => {
    const id = await connect(a, b, 'ana');
    await share(a, id, { records: true });
    expect((await c.delete(`/connections/${id}`)).status).toBe(404);
    expect((await a.delete(`/connections/${uuid()}`)).status).toBe(404);
    expect(await app.sql`SELECT 1 FROM connections WHERE id = ${id}`).toHaveLength(1);
    expect(await app.sql`SELECT 1 FROM share_grants`).toHaveLength(1);
  });

  it('revocar una conexion activa borra permisos y avisa de forma neutra a la otra persona', async () => {
    const id = await connect(a, b, 'ana');
    await share(a, id, { records: true, consistency: true, hiddenExerciseIds: [catalog.bench] });
    await share(b, id, { records: true });
    expect((await b.delete(`/connections/${id}`)).status).toBe(204);

    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM share_grants`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM share_hidden_exercises`).toHaveLength(0);
    expect((await list(b)).connections).toEqual([]);
    const { connections, notices } = await list(a);
    expect(connections).toEqual([]);
    expect(notices).toEqual([{ id: expect.any(Number), kind: 'connection_ended', peerDisplayName: 'Ana', at: expect.any(String) }]);
    expect((await list(b)).notices).toEqual([]); // quien revoca no recibe aviso
  });

  it('revocar y revocar otra vez: la segunda es NOT_FOUND', async () => {
    const id = await connect(a, b, 'ana');
    expect((await a.delete(`/connections/${id}`)).status).toBe(204);
    expect((await a.delete(`/connections/${id}`)).status).toBe(404);
  });
});

describe('avisos (POST /connections/notices/ack)', () => {
  it('marcar como visto quita el aviso; los ids ajenos o inexistentes se ignoran', async () => {
    const id = await connect(a, b, 'ana');
    await b.delete(`/connections/${id}`);
    const [notice] = (await list(a)).notices;
    expect(notice).toBeDefined();
    // carla intenta marcar el aviso de A
    expect((await c.post('/connections/notices/ack', { ids: [notice?.id] })).status).toBe(204);
    expect((await list(a)).notices).toHaveLength(1);
    expect((await a.post('/connections/notices/ack', { ids: [notice?.id, 999_999] })).status).toBe(204);
    expect((await list(a)).notices).toEqual([]);
  });

  it('valida el cuerpo', async () => {
    expect((await a.post('/connections/notices/ack', { ids: ['x'] })).status).toBe(400);
    expect((await a.post('/connections/notices/ack', {})).status).toBe(400);
  });
});

describe('PUT /connections/:id/sharing (CA-54)', () => {
  it('en una conexion pendiente o ajena es NOT_FOUND', async () => {
    const id = (await a.post('/connections', { username: 'ana' })).body.connection.id as string;
    const body = { records: true, consistency: false, hiddenExerciseIds: [] };
    expect((await a.request('PUT', `/connections/${id}/sharing`, { body })).status).toBe(404);
    expect((await b.request('PUT', `/connections/${id}/sharing`, { body })).status).toBe(404);
    await b.post(`/connections/${id}/accept`);
    expect((await c.request('PUT', `/connections/${id}/sharing`, { body })).status).toBe(404);
    expect(await app.sql`SELECT 1 FROM share_grants`).toHaveLength(0);
  });

  it('reemplaza el estado completo, es idempotente y cada persona solo cambia lo suyo', async () => {
    const id = await connect(a, b, 'ana');
    const first = await share(a, id, { records: true, hiddenExerciseIds: [catalog.bench, catalog.bench] });
    putSharingResponseSchema.parse(first);
    expect(first.mine).toEqual({ records: true, consistency: false, hiddenExerciseIds: [catalog.bench] });
    expect(await share(a, id, { records: true, hiddenExerciseIds: [catalog.bench] })).toEqual(first);
    expect(await app.sql`SELECT 1 FROM share_grants`).toHaveLength(1);

    // B ve lo que A le concede, pero no sus ejercicios ocultos; lo propio de B sigue en blanco
    const { connections } = await list(b);
    expect(connections[0]).toMatchObject({ theirs: { records: true, consistency: false }, mine: { records: false, hiddenExerciseIds: [] } });
    expect(JSON.stringify(connections[0])).not.toContain(catalog.bench);
    expect((await list(a)).connections[0]?.mine).toEqual(first.mine);

    // pasar a otro estado quita lo que sobra
    const second = await share(a, id, { consistency: true });
    expect(second.mine).toEqual({ records: false, consistency: true, hiddenExerciseIds: [] });
    expect(await app.sql`SELECT category FROM share_grants`).toEqual([{ category: 'consistency' }]);
    expect(await app.sql`SELECT 1 FROM share_hidden_exercises`).toHaveLength(0);
  });

  it('rechaza ejercicios que no son del catalogo (EXERCISE_NOT_FOUND) sin cambiar nada', async () => {
    const id = await connect(a, b, 'ana');
    await share(a, id, { records: true });
    const res = await a.request('PUT', `/connections/${id}/sharing`, {
      body: { records: false, consistency: true, hiddenExerciseIds: [catalog.bench, uuid()] },
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('EXERCISE_NOT_FOUND');
    expect((await list(a)).connections[0]?.mine).toEqual({ records: true, consistency: false, hiddenExerciseIds: [] });
  });

  it('valida el cuerpo y el tope de 300 ejercicios ocultos', async () => {
    const id = await connect(a, b, 'ana');
    const put = (body: unknown) => a.request('PUT', `/connections/${id}/sharing`, { body });
    expect((await put({ records: true })).status).toBe(400);
    expect((await put({ records: 'si', consistency: false, hiddenExerciseIds: [] })).status).toBe(400);
    expect((await put({ records: true, consistency: false, hiddenExerciseIds: ['x'] })).status).toBe(400);
    const tooMany = Array.from({ length: 301 }, () => uuid());
    expect((await put({ records: true, consistency: false, hiddenExerciseIds: tooMany })).status).toBe(400);
  });

  it('acepta exactamente 300 ejercicios ocultos', async () => {
    const id = await connect(a, b, 'ana');
    const rows = Array.from({ length: 300 }, (_, i) => ({ key: `ex-${i}`, name: `Ejercicio ${i}` }));
    const ids: string[] = [];
    for (const r of rows) {
      const [row] = await app.sql<{ id: string }[]>`
        INSERT INTO catalog_exercises (source_id, source_key, name, body_part, primary_muscle, equipment, tracking_type, version_id)
        VALUES ('own', ${r.key}, ${r.name}, 'chest', 'pectorals', ARRAY['barbell'], 'weight_reps', ${catalog.version}) RETURNING id`;
      ids.push(row?.id as string);
    }
    const res = await share(a, id, { hiddenExerciseIds: ids });
    expect(res.mine.hiddenExerciseIds).toHaveLength(300);
  });

  it('registra solo los cambios en el registro de consentimiento (CA-59)', async () => {
    const id = await connect(a, b, 'ana');
    await share(a, id, { records: true, hiddenExerciseIds: [catalog.bench] });
    await share(a, id, { records: true, hiddenExerciseIds: [catalog.bench] }); // sin cambios: sin eventos nuevos
    await share(a, id, { consistency: true, hiddenExerciseIds: [] });
    const events = await app.sql`
      SELECT event, category, exercise_id FROM share_events WHERE user_id = ${aId} AND event LIKE ANY (ARRAY['grant%','exercise%']) ORDER BY id`;
    expect(events.map((e) => [e.event, e.category, e.exercise_id])).toEqual([
      ['grant_added', 'records', null],
      ['exercise_hidden', null, catalog.bench],
      ['grant_added', 'consistency', null],
      ['grant_removed', 'records', null],
      ['exercise_shown', null, catalog.bench],
    ]);
    // lo que concede A no aparece en el registro de B
    expect(await app.sql`SELECT 1 FROM share_events WHERE user_id = ${bId} AND event LIKE 'grant%'`).toHaveLength(0);
  });

  it('un cambio de permisos simultaneo con una revocacion nunca da 500 ni deja permisos huerfanos', async () => {
    for (let i = 0; i < 5; i++) {
      const id = await connect(a, b, 'ana');
      const [put, del] = await Promise.all([
        a.request('PUT', `/connections/${id}/sharing`, { body: { records: true, consistency: true, hiddenExerciseIds: [catalog.bench] } }),
        b.delete(`/connections/${id}`),
      ]);
      expect([200, 404]).toContain(put.status);
      expect(del.status).toBe(204);
      expect(await app.sql`SELECT 1 FROM share_grants`).toHaveLength(0);
      expect(await app.sql`SELECT 1 FROM share_hidden_exercises`).toHaveLength(0);
    }
  });
});

describe('PUT sharing: concurrencia e identificadores', () => {
  it('dos PUT identicos simultaneos dan 200 y 200, una fila y un solo evento', async () => {
    const body = { records: true, consistency: false, hiddenExerciseIds: [catalog.bench] };
    for (let i = 0; i < 8; i++) {
      const id = await connect(a, b, 'ana');
      const res = await Promise.all([
        a.request('PUT', `/connections/${id}/sharing`, { body }),
        a.request('PUT', `/connections/${id}/sharing`, { body }),
      ]);
      expect(res.map((r) => r.status)).toEqual([200, 200]);
      expect(await app.sql`SELECT 1 FROM share_grants WHERE connection_id = ${id}`).toHaveLength(1);
      expect(await app.sql`SELECT 1 FROM share_hidden_exercises WHERE connection_id = ${id}`).toHaveLength(1);
      await b.delete(`/connections/${id}`);
    }
    expect(await app.sql`SELECT 1 FROM share_events WHERE user_id = ${aId} AND event = 'grant_added'`).toHaveLength(8);
    expect(await app.sql`SELECT 1 FROM share_events WHERE user_id = ${aId} AND event = 'exercise_hidden'`).toHaveLength(8);
  });

  it('los uuid en mayusculas se normalizan: repetir la peticion es idempotente y [X, x] se deduplica', async () => {
    const id = await connect(a, b, 'ana');
    const upper = catalog.bench.toUpperCase();
    const put = () => a.request('PUT', `/connections/${id}/sharing`, { body: { records: true, consistency: false, hiddenExerciseIds: [upper, catalog.bench] } });
    const first = await put();
    expect(first.status).toBe(200);
    expect(first.body.mine.hiddenExerciseIds).toEqual([catalog.bench]);
    const second = await put();
    expect(second.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect(await app.sql`SELECT 1 FROM share_hidden_exercises`).toHaveLength(1);
    expect(await app.sql`SELECT 1 FROM share_events WHERE event = 'exercise_hidden'`).toHaveLength(1);
    // volver a mostrarlo (lista vacia) borra la fila y deja el evento
    const shown = await a.request('PUT', `/connections/${id}/sharing`, { body: { records: true, consistency: false, hiddenExerciseIds: [] } });
    expect(shown.body.mine.hiddenExerciseIds).toEqual([]);
    expect(await app.sql`SELECT 1 FROM share_hidden_exercises`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM share_events WHERE event = 'exercise_shown' AND exercise_id = ${catalog.bench}`).toHaveLength(1);
  });
});

/**
 * Una transaccion de prueba que bloquea la fila de `userId` (`FOR UPDATE`) hasta `release`. Sirve para
 * encolar peticiones reales detras de ella en un orden conocido: al soltarla, Postgres entrega la fila
 * a la primera que llego, y las demas siguen esperando con lo que ya tenian bloqueado.
 */
async function holdUserRow(userId: string) {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  let locked!: () => void;
  const hasLock = new Promise<void>((r) => (locked = r));
  const tx = app.sql.begin(async (t) => {
    await t`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    locked();
    await gate;
  });
  await hasLock;
  return { release: async () => { release(); await tx; } };
}

/** Espera a que al menos `n` consultas esten bloqueadas esperando un candado. */
async function waitForBlockedQueries(n = 1): Promise<void> {
  const deadline = Date.now() + 5_000;
  while (Date.now() < deadline) {
    const [row] = await app.sql<{ n: number }[]>`SELECT count(*)::int AS n FROM pg_stat_activity WHERE wait_event_type = 'Lock' AND datname = current_database()`;
    if ((row?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`no quedaron ${n} peticiones esperando un candado`);
}

/**
 * La desactivacion real (`POST /admin/users/:id/deactivate`) en curso: queda en cola detras de una fila
 * bloqueada de `userId`; lo que se lance despues espera detras de ella. `finish` la deja terminar.
 */
async function deactivationInFlight(userId: string) {
  const hold = await holdUserRow(userId);
  const deactivation = a.post(`/admin/users/${userId}/deactivate`);
  await waitForBlockedQueries(1);
  return {
    finish: async () => {
      await hold.release();
      expect((await deactivation).status).toBe(204);
    },
  };
}

/** El mayor uuid v4 posible: mayor que el id de cualquier dueno (orden de candados conocido en el traspaso). */
const MAX_UUID = 'ffffffff-ffff-4fff-bfff-ffffffffffff';

/** Un miembro con id `MAX_UUID`, creado por SQL con clave real, que entra por la API. */
async function memberAfterOwner(): Promise<{ client: Client; id: string; username: string }> {
  const username = 'mayor';
  await app.sql`
    INSERT INTO users (id, username, display_name, password_hash, role, adult_declared_at)
    VALUES (${MAX_UUID}, ${username}, 'Mayor', ${await hashPassword(PASSWORD)}, 'member', now())`;
  const client = new Client(app);
  const login = await client.login(username);
  expect(login.status).toBe(200);
  return { client, id: MAX_UUID, username };
}

describe('carreras con la desactivacion real de una cuenta', () => {
  it('pedir conexion a quien se esta desactivando espera y termina en NOT_FOUND, sin conexion huerfana', async () => {
    const inFlight = await deactivationInFlight(bId);
    const pending = a.post('/connections', { username: 'ana' });
    await waitForBlockedQueries(2);
    await inFlight.finish();
    expect((await pending).status).toBe(404);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
  });

  it('aceptar mientras la otra parte se desactiva espera y termina en NOT_FOUND, sin conexion activa', async () => {
    const id = (await a.post('/connections', { username: 'ana' })).body.connection.id as string;
    const inFlight = await deactivationInFlight(bId);
    const pending = b.post(`/connections/${id}/accept`);
    await waitForBlockedQueries(2);
    await inFlight.finish();
    expect((await pending).status).toBe(404);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
  });

  it('cambiar permisos mientras la otra parte se desactiva espera y termina en NOT_FOUND', async () => {
    const id = await connect(a, b, 'ana');
    const inFlight = await deactivationInFlight(bId);
    const pending = a.request('PUT', `/connections/${id}/sharing`, { body: { records: true, consistency: false, hiddenExerciseIds: [] } });
    await waitForBlockedQueries(2);
    await inFlight.finish();
    expect((await pending).status).toBe(404);
    expect(await app.sql`SELECT 1 FROM share_grants`).toHaveLength(0);
  });

  it('pedir una conexion mientras quien pide se desactiva espera y termina en NOT_FOUND', async () => {
    const inFlight = await deactivationInFlight(bId);
    const pending = b.post('/connections', { username: 'carla' });
    await waitForBlockedQueries(2);
    await inFlight.finish();
    expect((await pending).status).toBe(404);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
  });

  it('revocar mientras la otra parte se desactiva no da deadlock: la desactivacion gana y revocar es NOT_FOUND', async () => {
    const id = await connect(a, b, 'ana');
    const inFlight = await deactivationInFlight(bId);
    const pending = a.delete(`/connections/${id}`);
    await waitForBlockedQueries(2);
    await inFlight.finish();
    expect((await pending).status).toBe(404);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
    // el aviso neutro llega una sola vez, el de la desactivacion
    expect(await app.sql`SELECT 1 FROM share_events WHERE user_id = ${aId} AND event = 'connection_ended'`).toHaveLength(1);
  });

  it('desactivar a una persona mientras su contraparte borra su cuenta no da deadlock', async () => {
    const cId = await userIdOf(c);
    await connect(b, c, 'carla');
    const inFlight = await deactivationInFlight(bId);
    const deleting = c.delete('/me', { password: PASSWORD });
    await waitForBlockedQueries(2);
    await inFlight.finish();
    expect((await deleting).status).toBe(204);
    expect(await app.sql`SELECT 1 FROM users WHERE id = ${cId}`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
  });
});

describe('carreras al terminar cuentas conectadas', () => {
  it('revocar mientras la otra parte borra su cuenta no da deadlock: el borrado gana y revocar es NOT_FOUND', async () => {
    const id = await connect(a, b, 'ana');
    const hold = await holdUserRow(bId);
    const deleting = b.delete('/me', { password: PASSWORD });
    await waitForBlockedQueries(1);
    const revoking = a.delete(`/connections/${id}`);
    await waitForBlockedQueries(2);
    await hold.release();
    expect((await deleting).status).toBe(204);
    expect((await revoking).status).toBe(404);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
  });

  it('dos personas conectadas borran su cuenta a la vez: ambas 204, sin deadlock', async () => {
    const cId = await userIdOf(c);
    await connect(b, c, 'carla');
    const hold = await holdUserRow(bId);
    const first = b.delete('/me', { password: PASSWORD });
    await waitForBlockedQueries(1);
    const second = c.delete('/me', { password: PASSWORD });
    await waitForBlockedQueries(2);
    await hold.release();
    expect([(await first).status, (await second).status]).toEqual([204, 204]);
    expect(await app.sql`SELECT 1 FROM users WHERE id IN (${bId}, ${cId})`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM connections`).toHaveLength(0);
  });

  it('traspasar el rol a quien, conectado con el dueno, borra su cuenta a la vez no da deadlock', async () => {
    const target = await memberAfterOwner();
    await connect(a, target.client, target.username);
    const hold = await holdUserRow(target.id);
    const deleting = target.client.delete('/me', { password: PASSWORD });
    await waitForBlockedQueries(1);
    const transfer = a.post(`/admin/users/${target.id}/transfer-ownership`, { password: PASSWORD });
    await waitForBlockedQueries(2);
    await hold.release();
    expect((await deleting).status).toBe(204);
    expect((await transfer).status).toBe(404);
    expect(await app.sql`SELECT id FROM users WHERE role = 'owner'`).toEqual([{ id: aId }]);
  });

  it('aceptar y borrar la propia cuenta a la vez nunca dan 500 ni dejan conexiones', async () => {
    for (let i = 0; i < 6; i++) {
      const member = await memberClient(app, a, `temp${i}`, `Temp ${i}`);
      const memberId = await userIdOf(member);
      const id = (await a.post('/connections', { username: `temp${i}` })).body.connection.id as string;
      const [accept, del] = await Promise.all([member.post(`/connections/${id}/accept`), member.delete('/me', { password: PASSWORD })]);
      expect([200, 404]).toContain(accept.status);
      expect(del.status).toBe(204);
      expect(await app.sql`SELECT 1 FROM connections WHERE user_a = ${memberId} OR user_b = ${memberId}`).toHaveLength(0);
    }
  });
});

describe('GET /connections: aislamiento', () => {
  it('cada persona solo ve sus conexiones; un tercero no ve las ajenas ni sus avisos', async () => {
    const ab = await connect(a, b, 'ana');
    await a.post('/connections', { username: 'carla' }); // pendiente A -> C
    await b.delete(`/connections/${ab}`);
    expect((await list(a)).connections.map((x) => x.peer.displayName)).toEqual(['Carla']);
    expect((await list(a)).notices).toHaveLength(1);
    expect((await list(b)).connections).toEqual([]);
    expect((await list(b)).notices).toEqual([]);
    expect((await list(c)).connections.map((x) => x.status)).toEqual(['pending_incoming']);
    expect((await list(c)).notices).toEqual([]);
  });

  it('el aviso muestra null si la otra persona borro su cuenta', async () => {
    const id = await connect(a, b, 'ana');
    expect(id).toBeDefined();
    await a.post(`/admin/users/${bId}/deactivate`);
    await a.request('DELETE', `/admin/users/${bId}`, { body: { password: PASSWORD } });
    expect((await list(a)).notices).toEqual([{ id: expect.any(Number), kind: 'connection_ended', peerDisplayName: null, at: expect.any(String) }]);
    expect((await list(a)).connections).toEqual([]);
  });
});

describe('GET /me/sharing-log (CA-59)', () => {
  it('devuelve el registro propio con el nombre actual de la contraparte, y nunca el de otras personas', async () => {
    const id = await connect(a, b, 'ana');
    await share(a, id, { records: true, hiddenExerciseIds: [catalog.bench] });
    await b.delete(`/connections/${id}`);
    const res = await a.get('/me/sharing-log');
    expect(res.status).toBe(200);
    const log = sharingLogResponseSchema.parse(res.body);
    expect(log.map((e) => e.event)).toEqual([
      'connection_requested',
      'connection_accepted',
      'grant_added',
      'exercise_hidden',
      'connection_ended',
    ]);
    expect(log.every((e) => e.counterpart?.displayName === 'Ana')).toBe(true);
    expect(log[2]).toMatchObject({ category: 'records' });
    expect(log[3]).toMatchObject({ exerciseId: catalog.bench });
    const bLog = sharingLogResponseSchema.parse((await b.get('/me/sharing-log')).body);
    expect(bLog.map((e) => e.event)).toEqual(['connection_accepted', 'connection_revoked']);
    expect(bLog.every((e) => e.counterpart?.displayName === 'Dueño')).toBe(true);
    expect(sharingLogResponseSchema.parse((await c.get('/me/sharing-log')).body)).toEqual([]);
  });

  it('si la contraparte borro su cuenta, counterpart es null y el registro se conserva', async () => {
    const id = await connect(a, b, 'ana');
    expect(id).toBeDefined();
    await a.post(`/admin/users/${bId}/deactivate`);
    await a.request('DELETE', `/admin/users/${bId}`, { body: { password: PASSWORD } });
    const log = sharingLogResponseSchema.parse((await a.get('/me/sharing-log')).body);
    expect(log.length).toBeGreaterThan(0);
    expect(log.every((e) => e.counterpart === null)).toBe(true);
  });
});

describe('limite de abuso', () => {
  it('las rutas de conexiones cuentan en el limite de peticiones por usuario (429)', async () => {
    await app.close();
    app = await startApp(await freshDb(pg), { rateLimit: { userPerMin: 5, ipPerMin: 100_000, authIpPerMin: 100_000 } });
    const owner = await ownerClient(app);
    const statuses: number[] = [];
    for (let i = 0; i < 8; i++) statuses.push((await owner.post('/connections', { username: 'nadie' })).status);
    expect(statuses.slice(0, 4)).toEqual([404, 404, 404, 404]);
    expect(statuses.at(-1)).toBe(429);
  });
});

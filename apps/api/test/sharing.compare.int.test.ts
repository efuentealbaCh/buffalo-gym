/**
 * Matriz NF-08 del ADR 0009: lo que A ve de B depende del consentimiento vigente de B, calculado
 * en cada consulta (CA-52 a CA-56, CA-58). 11 casos por endpoint de lectura ajena.
 */
import {
  compareConsistencyResponseSchema,
  compareExerciseResponseSchema,
  recordSummarySchema,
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
import { connect, NOW, RATE_OFF, seedWorkout, share, userIdOf } from './sharing.helpers.ts';
import {
  customExerciseData,
  pushOk,
  remove,
  routineData,
  seedCatalog,
  upsert,
  uuid,
  type SeededCatalog,
} from './sync.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let a: Client; // quien mira
let b: Client; // dueno de los datos
let c: Client; // un tercero
let bId: string;
let catalog: SeededCatalog;
let customId: string;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
afterEach(() => app.close());

const SECRETS = ['Nombre secreto del ejercicio propio', '"amount":777', 'nota secreta de B', 'alias secreto', 'sesion secreta', 'Rutina secreta de B', 'Press propio de B'];

beforeEach(async () => {
  app = await startApp(await freshDb(pg), { rateLimit: RATE_OFF });
  app.clock.now = NOW;
  a = await ownerClient(app);
  b = await memberClient(app, a, 'ana', 'Ana');
  c = await memberClient(app, a, 'carla', 'Carla');
  bId = await userIdOf(b);
  catalog = await seedCatalog(app.sql);
  customId = uuid();

  // Datos de A (lo que ve como "me")
  await seedWorkout(a, { exerciseId: catalog.bench, startedAt: '2026-12-02T12:00:00.000Z', sets: [{ weight: { amount: 90, unit: 'kg' }, reps: 5 }] });
  await seedWorkout(a, { exerciseId: catalog.bench, startedAt: '2026-11-25T12:00:00.000Z' });

  // Datos de B
  await pushOk(b, [
    upsert('customExercise', customId, customExerciseData(customId, { name: 'Press propio de B' })),
    upsert('exercisePref', catalog.bench, { exerciseId: catalog.bench, exerciseSource: 'catalog', favorite: true, note: 'nota secreta de B', aliases: ['alias secreto'] }),
    upsert('routine', uuid(), routineData(uuid(), [], { name: 'Rutina secreta de B' })),
  ]);
  await seedWorkout(b, {
    exerciseId: catalog.bench,
    startedAt: '2026-12-01T12:00:00.000Z', // semana del 30-nov
    notes: 'sesion secreta',
    sets: [
      { weight: { amount: 60, unit: 'kg' }, reps: 10, isWarmup: true }, // calentamiento: no cuenta
      { weight: { amount: 100, unit: 'kg' }, reps: 5 },
      { weight: { amount: 100, unit: 'kg' }, reps: 8 },
      { weight: { amount: 120, unit: 'kg' }, reps: 3 },
      { weight: { amount: 225, unit: 'lb' }, reps: 2 },
      { weight: { amount: 200, unit: 'kg' }, reps: 1, done: false }, // no hecha: no cuenta
    ],
  });
  const second = await seedWorkout(b, { exerciseId: catalog.bench, startedAt: '2026-12-03T12:00:00.000Z', sets: [{ weight: { amount: 300, unit: 'kg' }, reps: 1 }] });
  await pushOk(b, [remove('workoutSet', second.setIds[0] as string)]); // serie borrada: no cuenta
  const deleted = await seedWorkout(b, { exerciseId: catalog.bench, startedAt: '2026-12-04T12:00:00.000Z', sets: [{ weight: { amount: 400, unit: 'kg' }, reps: 1 }] });
  await pushOk(b, [remove('workout', deleted.workoutId)]); // sesion borrada: no cuenta
  await seedWorkout(b, {
    exerciseId: customId,
    exerciseSource: 'custom',
    exerciseName: 'Nombre secreto del ejercicio propio',
    startedAt: '2026-11-26T12:00:00.000Z',
    sets: [{ weight: { amount: 777, unit: 'kg' }, reps: 1 }],
  }); // propio
  await seedWorkout(b, { exerciseId: catalog.squat, startedAt: '2026-11-24T12:00:00.000Z', sets: [{ weight: { amount: 140, unit: 'kg' }, reps: 4 }] });
  await seedWorkout(b, { exerciseId: catalog.squat, startedAt: '2026-12-05T12:00:00.000Z', status: 'active', sets: [] }); // sin terminar: no es constancia
  await seedWorkout(b, { exerciseId: catalog.squat, startedAt: '2026-11-17T02:30:00.000Z' }); // 16-nov 23:30 en Santiago: semana del 16
  await seedWorkout(b, { exerciseId: catalog.squat, startedAt: '2026-11-16T02:30:00.000Z' }); // 15-nov 23:30 (domingo): semana del 9
  await seedWorkout(b, { exerciseId: catalog.squat, startedAt: '2026-11-08T14:00:00.000Z' }); // fuera de las 4 semanas
});

const B_BENCH = {
  bestWeight: { weight: { amount: 120, unit: 'kg' }, reps: 3 },
  repsByWeight: [
    { weight: { amount: 120, unit: 'kg' }, reps: 3 },
    { weight: { amount: 225, unit: 'lb' }, reps: 2 },
    { weight: { amount: 100, unit: 'kg' }, reps: 8 },
  ],
};
const A_BENCH = {
  bestWeight: { weight: { amount: 90, unit: 'kg' }, reps: 5 },
  repsByWeight: [{ weight: { amount: 90, unit: 'kg' }, reps: 5 }],
};
const exercisePath = (conn: string, ex: string) => `/compare/${conn}/exercises/${ex}`;
const consistencyPath = (conn: string) => `/compare/${conn}/consistency`;
const WEEKS = ['2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];

async function exerciseOf(client: Client, conn: string, ex: string) {
  const res = await client.get(exercisePath(conn, ex));
  expect(res.status).toBe(200);
  expect(res.headers.get('cache-control')).toBe('no-store');
  return compareExerciseResponseSchema.parse(res.body);
}
async function consistencyOf(client: Client, conn: string) {
  const res = await client.get(consistencyPath(conn));
  expect(res.status).toBe(200);
  expect(res.headers.get('cache-control')).toBe('no-store');
  return compareConsistencyResponseSchema.parse(res.body);
}
const expectNotFound = (res: { status: number; body: any }) => {
  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('NOT_FOUND');
};

describe('1. sin conexion', () => {
  it('ambos endpoints responden como un recurso inexistente', async () => {
    expectNotFound(await a.get(exercisePath(uuid(), catalog.bench)));
    expectNotFound(await a.get(consistencyPath(uuid())));
    expect((await a.get('/compare/no-uuid/consistency')).status).toBe(400);
  });
  it('exigen sesion', async () => {
    expect((await new Client(app).get(consistencyPath(uuid()))).status).toBe(401);
    expect((await new Client(app).get(exercisePath(uuid(), catalog.bench))).status).toBe(401);
  });
});

describe('2. conexion pendiente', () => {
  it('ninguna de las dos partes ve nada, ni siquiera lo propio', async () => {
    const id = (await a.post('/connections', { username: 'ana' })).body.connection.id as string;
    for (const client of [a, b]) {
      expectNotFound(await client.get(exercisePath(id, catalog.bench)));
      expectNotFound(await client.get(consistencyPath(id)));
    }
  });
});

describe('3. conexion activa sin permisos (CA-54: por defecto no se comparte nada)', () => {
  it('ejercicio: peer.shared=false y sin record; me si se ve', async () => {
    const id = await connect(a, b, 'ana');
    const res = await exerciseOf(a, id, catalog.bench);
    expect(res).toEqual({ exerciseId: catalog.bench, trackingType: 'weight_reps', me: A_BENCH, peer: { shared: false, record: null } });
  });
  it('constancia: peerShared=false y peer null en las 4 semanas', async () => {
    const id = await connect(a, b, 'ana');
    const res = await consistencyOf(a, id);
    expect(res.peerShared).toBe(false);
    expect(res.weeks.map((w) => w.weekStart)).toEqual(WEEKS);
    expect(res.weeks.every((w) => w.peer === null)).toBe(true);
    expect(res.weeks.map((w) => w.me)).toEqual([0, 0, 1, 1]);
  });
});

describe('4. con "records" (CA-52, CA-56)', () => {
  it('A ve el record de B: mayor peso y reps por peso, sin calentamientos, en la unidad ingresada', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true });
    const res = await exerciseOf(a, id, catalog.bench);
    expect(res.peer).toEqual({ shared: true, record: B_BENCH });
    expect(res.me).toEqual(A_BENCH);
  });

  it('el record ajeno no lleva fechas, ids ni nada fuera de RecordSummary, y nada de B se filtra', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, consistency: true });
    const bodies = [(await a.get(exercisePath(id, catalog.bench))).body, (await a.get(consistencyPath(id))).body, (await a.get('/connections')).body];
    for (const body of bodies) {
      const text = JSON.stringify(body);
      for (const secret of SECRETS) expect(text).not.toContain(secret);
      expect(text).not.toContain(customId);
      expect(text).not.toMatch(/2026-12-0[1-5]T|doneAt|startedAt|notes|aliases|bodyWeight/);
    }
    const peer = (await a.get(exercisePath(id, catalog.bench))).body.peer.record;
    expect(Object.keys(peer).sort()).toEqual(['bestWeight', 'repsByWeight']);
    expect(recordSummarySchema.strict().safeParse(peer).success).toBe(true);
  });

  it('el permiso es del dueno: lo que A concede no deja ver a A los datos de B', async () => {
    const id = await connect(a, b, 'ana');
    await share(a, id, { records: true, consistency: true }); // A concede, B no
    const res = await exerciseOf(a, id, catalog.bench);
    expect(res.peer).toEqual({ shared: false, record: null });
    // y B si ve lo que A concedio
    expect((await exerciseOf(b, id, catalog.bench)).peer).toEqual({ shared: true, record: A_BENCH });
  });

  it('"records" no abre "constancia" y al reves', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true });
    expect((await consistencyOf(a, id)).peerShared).toBe(false);
    await share(b, id, { consistency: true });
    expect((await exerciseOf(a, id, catalog.bench)).peer).toEqual({ shared: false, record: null });
  });

  it('un ejercicio que B nunca registro: record null con shared=true', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true });
    const [other] = await app.sql<{ id: string }[]>`SELECT id FROM catalog_exercises WHERE id = ${catalog.retired}`;
    const res = await exerciseOf(a, id, other?.id as string);
    expect(res.peer).toEqual({ shared: true, record: null });
  });

  it('otros tipos de registro: reps y tiempo', async () => {
    const id = await connect(a, b, 'ana');
    const [row] = await app.sql<{ id: string }[]>`
      INSERT INTO catalog_exercises (source_id, source_key, name, body_part, primary_muscle, equipment, tracking_type, version_id)
      VALUES ('own', 'plank', 'Plancha', 'abs', 'abs', ARRAY['body_weight'], 'time', ${catalog.version}) RETURNING id`;
    const plank = row?.id as string;
    await seedWorkout(b, { exerciseId: plank, startedAt: '2026-12-01T09:00:00.000Z', trackingType: 'time', sets: [{ weight: null, reps: null, durationS: 45 }, { weight: null, reps: null, durationS: 90 }] });
    await share(b, id, { records: true });
    const res = await exerciseOf(a, id, plank);
    expect(res.trackingType).toBe('time');
    expect(res.peer).toEqual({ shared: true, record: { bestDurationS: 90 } });
    expect(res.me).toBeNull();
  });
});

describe('5. con "consistency" (CA-53)', () => {
  it('A ve las sesiones terminadas por semana de B, de lunes a domingo en Santiago', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { consistency: true });
    const res = await consistencyOf(a, id);
    expect(res.peerShared).toBe(true);
    // semana 9-nov: la del domingo 23:30; 16-nov: la del lunes 23:30; 23-nov: squat del 24 y la sesion con ejercicio propio del 26; 30-nov: 1-dic y 3-dic (la del 4 esta borrada, la del 5 sigue activa)
    expect(res.weeks).toEqual([
      { weekStart: '2026-11-09', me: 0, peer: 1 },
      { weekStart: '2026-11-16', me: 0, peer: 1 },
      { weekStart: '2026-11-23', me: 1, peer: 2 },
      { weekStart: '2026-11-30', me: 1, peer: 2 },
    ]);
  });

  it('solo trae conteos: sin fechas de sesiones concretas, ejercicios ni notas', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { consistency: true });
    const body = (await a.get(consistencyPath(id))).body;
    expect(Object.keys(body).sort()).toEqual(['peerShared', 'weeks']);
    for (const w of body.weeks) expect(Object.keys(w).sort()).toEqual(['me', 'peer', 'weekStart']);
  });

  it('cambia con el reloj: una semana despues la ventana avanza', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { consistency: true });
    app.clock.now = new Date(NOW.getTime() + 7 * 86_400_000);
    const res = await consistencyOf(a, id);
    expect(res.weeks.map((w) => w.weekStart)).toEqual(['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07']);
  });
});

describe('6. ejercicio oculto (CA-53)', () => {
  it('es indistinguible de uno que B nunca registro', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, hiddenExerciseIds: [catalog.bench] });
    const hidden = await exerciseOf(a, id, catalog.bench);
    expect(hidden.peer).toEqual({ shared: true, record: null });
    const never = await exerciseOf(a, id, catalog.retired);
    expect(never.peer).toEqual(hidden.peer);
    // lo oculto no afecta a los demas ejercicios
    expect((await exerciseOf(a, id, catalog.squat)).peer.record).toEqual({
      bestWeight: { weight: { amount: 140, unit: 'kg' }, reps: 4 },
      repsByWeight: [{ weight: { amount: 140, unit: 'kg' }, reps: 4 }],
    });
  });

  it('mostrar de nuevo el ejercicio lo devuelve en la siguiente consulta', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, hiddenExerciseIds: [catalog.bench] });
    await share(b, id, { records: true });
    expect((await exerciseOf(a, id, catalog.bench)).peer.record).toEqual(B_BENCH);
  });

  it('lo que oculta A no afecta a lo que A ve de B', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true });
    await share(a, id, { records: true, hiddenExerciseIds: [catalog.bench] });
    expect((await exerciseOf(a, id, catalog.bench)).peer.record).toEqual(B_BENCH);
    expect((await exerciseOf(b, id, catalog.bench)).peer).toEqual({ shared: true, record: null });
  });
});

describe('7. revocada (CA-55): efecto inmediato', () => {
  it('al revocar la conexion, la siguiente consulta ya es NOT_FOUND', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, consistency: true });
    expect((await exerciseOf(a, id, catalog.bench)).peer.shared).toBe(true);
    expect((await b.delete(`/connections/${id}`)).status).toBe(204);
    expectNotFound(await a.get(exercisePath(id, catalog.bench)));
    expectNotFound(await a.get(consistencyPath(id)));
    expectNotFound(await b.get(consistencyPath(id)));
  });

  it('al apagar una categoria, esa deja de verse y la otra sigue', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, consistency: true });
    await share(b, id, { records: false, consistency: true });
    expect((await exerciseOf(a, id, catalog.bench)).peer).toEqual({ shared: false, record: null });
    expect((await consistencyOf(a, id)).peerShared).toBe(true);
    await share(b, id, { records: false, consistency: false });
    expect((await consistencyOf(a, id)).weeks.every((w) => w.peer === null)).toBe(true);
  });

  it('revocar y reconectar no devuelve permisos viejos', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, consistency: true });
    await a.delete(`/connections/${id}`);
    const again = await connect(a, b, 'ana');
    expect(again).not.toBe(id);
    expect((await exerciseOf(a, again, catalog.bench)).peer).toEqual({ shared: false, record: null });
    expect((await consistencyOf(a, again)).peerShared).toBe(false);
  });
});

describe('8. contraparte desactivada o borrada (CA-58)', () => {
  it('desactivada: A deja de ver a B de inmediato', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, consistency: true });
    expect((await a.post(`/admin/users/${bId}/deactivate`)).status).toBe(204);
    expectNotFound(await a.get(exercisePath(id, catalog.bench)));
    expectNotFound(await a.get(consistencyPath(id)));
  });

  it('borrada: tambien, y no queda nada', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, consistency: true });
    await a.post(`/admin/users/${bId}/deactivate`);
    expect((await a.request('DELETE', `/admin/users/${bId}`, { body: { password: PASSWORD } })).status).toBe(204);
    expectNotFound(await a.get(exercisePath(id, catalog.bench)));
    expectNotFound(await a.get(consistencyPath(id)));
  });

  it('defensa en profundidad: aunque la fila de conexion sobreviviera, un usuario desactivado no se lee', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, consistency: true });
    await app.sql`UPDATE users SET status = 'disabled', disabled_at = now() WHERE id = ${bId}`;
    expectNotFound(await a.get(exercisePath(id, catalog.bench)));
    expectNotFound(await a.get(consistencyPath(id)));
  });
});

describe('9. connectionId de otra pareja', () => {
  it('C no puede usar la conexion A-B, ni A la B-C ni la A-C pendiente', async () => {
    const ab = await connect(a, b, 'ana');
    await share(b, ab, { records: true, consistency: true });
    await share(a, ab, { records: true, consistency: true });
    expectNotFound(await c.get(exercisePath(ab, catalog.bench)));
    expectNotFound(await c.get(consistencyPath(ab)));

    const bc = await connect(b, c, 'carla');
    await share(c, bc, { records: true, consistency: true });
    expectNotFound(await a.get(exercisePath(bc, catalog.bench)));
    expectNotFound(await a.get(consistencyPath(bc)));
  });

  it('con conexiones A-B y A-C, cada id solo da los datos de su contraparte', async () => {
    const ab = await connect(a, b, 'ana');
    const ac = await connect(a, c, 'carla');
    await share(b, ab, { records: true });
    await share(c, ac, { records: true });
    await seedWorkout(c, { exerciseId: catalog.bench, startedAt: '2026-12-02T10:00:00.000Z', sets: [{ weight: { amount: 55, unit: 'kg' }, reps: 12 }] });
    expect((await exerciseOf(a, ab, catalog.bench)).peer.record).toEqual(B_BENCH);
    expect((await exerciseOf(a, ac, catalog.bench)).peer.record).toEqual({
      bestWeight: { weight: { amount: 55, unit: 'kg' }, reps: 12 },
      repsByWeight: [{ weight: { amount: 55, unit: 'kg' }, reps: 12 }],
    });
  });
});

describe('10. ejercicios propios nunca aparecen', () => {
  it('pedir el id de un ejercicio propio de B es NOT_FOUND, incluso con records concedido', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, consistency: true });
    expectNotFound(await a.get(exercisePath(id, customId)));
    expectNotFound(await a.get(exercisePath(id, uuid())));
  });

  it('ocultar un ejercicio propio no es posible (EXERCISE_NOT_FOUND) y tampoco aparece en la lista', async () => {
    const id = await connect(a, b, 'ana');
    const res = await b.request('PUT', `/connections/${id}/sharing`, { body: { records: true, consistency: false, hiddenExerciseIds: [customId] } });
    expect(res.body.error.code).toBe('EXERCISE_NOT_FOUND');
  });
});

describe('10b. la sesion con ejercicio propio solo cuenta como sesion', () => {
  it('ni su peso ni su nombre salen en ninguna respuesta, y en los records del catalogo no suma', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, consistency: true });
    const bodies = [
      (await a.get('/connections')).body,
      (await a.get(consistencyPath(id))).body,
      (await a.get('/me/sharing-log')).body,
      ...(await Promise.all([catalog.bench, catalog.squat, catalog.retired].map(async (ex) => (await a.get(exercisePath(id, ex))).body))),
    ];
    const text = JSON.stringify(bodies);
    expect(text).not.toContain('Nombre secreto del ejercicio propio');
    expect(text).not.toContain('"amount":777');
    // Semana del 23-nov: squat del 24 + la sesion propia del 26, contada solo como sesion terminada.
    expect((await consistencyOf(a, id)).weeks.find((w) => w.weekStart === '2026-11-23')?.peer).toBe(2);
    expect((await exerciseOf(a, id, catalog.bench)).peer.record).toEqual(B_BENCH);
  });
});

describe('11. peso corporal, notas y limites', () => {
  it('nada de B fuera de records y constancia llega a A en ningun endpoint de lectura', async () => {
    const id = await connect(a, b, 'ana');
    await share(b, id, { records: true, consistency: true });
    const all = JSON.stringify([
      (await a.get('/connections')).body,
      (await a.get(exercisePath(id, catalog.bench))).body,
      (await a.get(consistencyPath(id))).body,
      (await a.get('/me/sharing-log')).body,
    ]);
    for (const secret of SECRETS) expect(all).not.toContain(secret);
  });

  it('las consultas de comparacion cuentan en el limite por usuario (429)', async () => {
    await app.close();
    app = await startApp(await freshDb(pg), { rateLimit: { userPerMin: 6, ipPerMin: 100_000, authIpPerMin: 100_000 } });
    const owner = await ownerClient(app);
    const statuses: number[] = [];
    for (let i = 0; i < 9; i++) statuses.push((await owner.get(consistencyPath(uuid()))).status);
    expect(statuses[0]).toBe(404);
    expect(statuses.at(-1)).toBe(429);
  });
});

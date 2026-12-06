import { catalogResponseSchema } from '@app/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client, freshDb, ownerClient, startApp, startPostgres, stopPostgres, type PgHarness, type TestApp } from './auth.helpers.ts';
import { seedCatalog, type SeededCatalog } from './sync.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let owner: Client;
let catalog: SeededCatalog;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));
beforeEach(async () => {
  app = await startApp(await freshDb(pg));
  owner = await ownerClient(app);
});
afterEach(() => app.close());

async function conditional(etag: string) {
  const headers = { 'if-none-match': etag };
  return owner.request('GET', '/catalog', { headers });
}

describe('GET /catalog', () => {
  it('exige sesion', async () => {
    expect((await new Client(app).get('/catalog')).status).toBe(401);
  });

  it('devuelve version, fuentes y ejercicios segun el contrato, con ETag y Cache-Control privado', async () => {
    catalog = await seedCatalog(app.sql);
    const res = await owner.get('/catalog');
    expect(res.status).toBe(200);
    const body = catalogResponseSchema.parse(res.body);
    expect(body.version).toBe(catalog.version);
    expect(body.sources).toEqual([
      {
        id: 'own',
        name: 'Lista propia de Buffalo Gym',
        licenseName: 'Apache-2.0',
        licenseUrl: null,
        attributionText: 'Nombres escritos para Buffalo Gym',
        attributionUrl: null,
      },
    ]);
    expect(body.exercises.map((e) => e.name)).toEqual(['Press de banca con barra', 'Press antiguo', 'Sentadilla con barra']);
    expect(res.headers.get('etag')).toBe(`"${catalog.version}"`);
    expect(res.headers.get('cache-control')).toBe('private, no-cache');
  });

  it('incluye los retirados con su reemplazo, y omite lo que no tiene (nameEn, replacedBy)', async () => {
    catalog = await seedCatalog(app.sql);
    await app.sql`UPDATE catalog_exercises SET name_en = NULL WHERE id = ${catalog.squat}`;
    const body = (await owner.get('/catalog')).body;
    const retired = body.exercises.find((e: { id: string }) => e.id === catalog.retired);
    expect(retired).toMatchObject({ status: 'retired', replacedBy: catalog.bench });
    const squat = body.exercises.find((e: { id: string }) => e.id === catalog.squat);
    expect(squat).not.toHaveProperty('nameEn');
    expect(squat).not.toHaveProperty('replacedBy');
    expect(squat).toMatchObject({ sourceId: 'own', bodyPart: 'chest', trackingType: 'weight_reps', isCore: true, instructions: [], aliases: ['alias de Sentadilla con barra'] });
  });

  it('con If-None-Match igual responde 304 sin cuerpo; con otra version, 200', async () => {
    catalog = await seedCatalog(app.sql);
    const hit = await conditional(`"${catalog.version}"`);
    expect(hit.status).toBe(304);
    expect(hit.body).toBeNull();
    expect(hit.headers.get('etag')).toBe(`"${catalog.version}"`);
    expect((await conditional('"999"')).status).toBe(200);
  });

  it('una version nueva cambia el ETag', async () => {
    catalog = await seedCatalog(app.sql);
    const [next] = await app.sql<{ id: number }[]>`INSERT INTO catalog_versions (source_id, report) VALUES ('own', '{}') RETURNING id`;
    const res = await conditional(`"${catalog.version}"`);
    expect(res.status).toBe(200);
    expect(res.body.version).toBe(next?.id);
    expect(res.headers.get('etag')).toBe(`"${next?.id}"`);
  });

  it('sin catalogo importado responde 404 NOT_FOUND con el sobre de error', async () => {
    const res = await owner.get('/catalog');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

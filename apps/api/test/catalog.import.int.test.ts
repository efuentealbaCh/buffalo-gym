import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { importCatalog } from '../src/catalog-import/core/apply.ts';
import { runCheck, type CheckResult } from '../src/catalog-import/core/pipeline.ts';
import { ownAdapter } from '../src/catalog-import/sources/own.ts';
import { validateCatalogInDb } from '../src/catalog-import/validate-db.ts';
import { createDb, type Sql } from '../src/db/client.ts';
import { migrate } from '../src/db/migrate.ts';

const REPO_ROOT = resolve(import.meta.dirname, '../../..');
const HEADER = 'nombre;nombre_en;parte_cuerpo;musculo_principal;equipamiento;alias\n';
const OV_HEADER = 'nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado\n';
const RP_HEADER = 'clave_vieja;clave_nueva\n';
const TC_HEADER = 'nombre_en;posicion_inicial;ejecucion;errores_comunes;respiracion;revisado\n';
const TIPS = ['Apoya los pies.', 'Baja con control.', 'Evita rebotar.', 'Exhala al subir.'];
const tipsRow = (nameEn: string, reviewed: string, parts: string[] = TIPS) => `${nameEn};${parts.join(';')};${reviewed}\n`;
const ROWS = {
  bench: 'Press de banca con barra;Barbell bench press;pecho;pectoral;barra|banco;banca\n',
  pushup: 'Flexiones;Push-up;pecho;pectoral;peso corporal;\n',
  pullup: 'Dominadas;Pull-up;espalda;dorsal ancho;barra de dominadas;\n',
};

let container: StartedPostgreSqlContainer;
let admin: Sql;
const opened: Sql[] = [];
const dirs: string[] = [];
let dbCounter = 0;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:18-alpine').start();
  admin = createDb(container.getConnectionUri(), { max: 1 });
});

afterAll(async () => {
  await Promise.all(opened.map((s) => s.end({ timeout: 5 })));
  await admin?.end({ timeout: 5 });
  await container?.stop();
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

async function freshDb(max = 4): Promise<Sql> {
  const name = `cat_${++dbCounter}`;
  await admin.unsafe(`CREATE DATABASE ${name}`);
  const url = new URL(container.getConnectionUri());
  url.pathname = `/${name}`;
  const sql = createDb(url.toString(), { max });
  opened.push(sql);
  await migrate(sql);
  return sql;
}

/** Corre `read -> validate` sobre archivos de prueba (minimo de publicables en 1). */
async function check(csv: string, extra: { overrides?: string; replacements?: string; technique?: string } = {}): Promise<CheckResult> {
  const dir = mkdtempSync(join(tmpdir(), 'bg-catalog-int-'));
  dirs.push(dir);
  writeFileSync(join(dir, 'a.csv'), csv);
  writeFileSync(join(dir, 'o.csv'), extra.overrides ?? OV_HEADER);
  writeFileSync(join(dir, 'r.csv'), extra.replacements ?? RP_HEADER);
  writeFileSync(join(dir, 't.csv'), extra.technique ?? TC_HEADER);
  return runCheck({
    adapter: ownAdapter, sourcePath: join(dir, 'a.csv'), overridesPath: join(dir, 'o.csv'),
    replacementsPath: join(dir, 'r.csv'), techniquePath: join(dir, 't.csv'), minPublishable: 1,
  });
}

function realCheck(): Promise<CheckResult> {
  return runCheck({
    adapter: ownAdapter,
    sourcePath: join(REPO_ROOT, 'catalog/own/nombres-ejercicios.csv'),
    overridesPath: join(REPO_ROOT, 'catalog/own/overrides.csv'),
    replacementsPath: join(REPO_ROOT, 'catalog/own/reemplazos.csv'),
    techniquePath: join(REPO_ROOT, 'catalog/own/tecnica.csv'),
  });
}

async function snapshot(sql: Sql) {
  return sql`SELECT source_key, id, name, status, replaced_by, version_id FROM catalog_exercises ORDER BY source_key`;
}

describe('importacion de la lista propia real (CA-74, CA-38)', () => {
  it('carga las 285 filas, con fuente y version, y validate pasa', async () => {
    const sql = await freshDb();
    const result = await importCatalog(sql, ownAdapter, await realCheck());
    expect(result.summary).toMatchObject({ inserted: 285, updated: 0, retired: 0, unchanged: 0, dryRun: false, publishedAfter: 285 });

    const [counts] = await sql<{ total: number; distinct_keys: number; distinct_names: number }[]>`
      SELECT count(*)::int AS total, count(DISTINCT source_key)::int AS distinct_keys, count(DISTINCT name)::int AS distinct_names
      FROM catalog_exercises WHERE status = 'published' AND source_id = 'own'`;
    expect(counts).toEqual({ total: 285, distinct_keys: 285, distinct_names: 285 });

    const sources = await sql`SELECT id, name, license_name, attribution_text, redistributable, last_imported_at FROM catalog_sources`;
    expect(sources).toHaveLength(1);
    expect(sources[0]).toMatchObject({ id: 'own', license_name: 'Apache-2.0', redistributable: true });
    expect(sources[0]?.last_imported_at).toBeInstanceOf(Date);
    const versions = await sql<{ id: number; report: { valid: number } }[]>`SELECT id, report FROM catalog_versions`;
    expect(versions).toHaveLength(1);
    expect(versions[0]?.report.valid).toBe(285);

    const [bench] = await sql`SELECT * FROM catalog_exercises WHERE source_key = 'barbell-bench-press'`;
    expect(bench).toMatchObject({
      name: 'Press de banca con barra', name_en: 'Barbell bench press', body_part: 'chest', primary_muscle: 'pectorals',
      equipment: ['barbell', 'bench'], aliases: ['banca', 'press plano', 'bench'], tracking_type: 'weight_reps',
      instructions: [], is_core: true, secondary_muscles: ['front_delts', 'triceps'], status: 'published',
    });
    // Los 10 consejos del repositorio estan sin revisar: ninguno se publica.
    const [withTips] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM catalog_exercises WHERE cardinality(instructions) > 0`;
    expect(withTips?.n).toBe(0);

    const validation = await validateCatalogInDb(sql);
    expect(validation.ok).toBe(true);
    expect(validation.published).toBe(285);
    expect(validation.rules.find((r) => r.id === 'CAT-03')?.status).toBe('phase2');
  });

  it('es idempotente: la segunda carga no cambia filas, ids ni version (CA-42)', async () => {
    const sql = await freshDb();
    const check1 = await realCheck();
    await importCatalog(sql, ownAdapter, check1);
    const before = await snapshot(sql);
    const second = await importCatalog(sql, ownAdapter, await realCheck());
    expect(second.summary).toMatchObject({ inserted: 0, updated: 0, retired: 0, unchanged: 285, versionId: null });
    expect(await snapshot(sql)).toEqual(before);
    const [v] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM catalog_versions`;
    expect(v?.n).toBe(1);
  });

  it('dos cargas simultaneas no duplican ni fallan', async () => {
    const sql = await freshDb(6);
    const [a, b] = await Promise.all([
      importCatalog(sql, ownAdapter, await realCheck()),
      importCatalog(sql, ownAdapter, await realCheck()),
    ]);
    expect(a.summary.inserted + b.summary.inserted).toBe(285);
    const [n] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM catalog_exercises`;
    expect(n?.n).toBe(285);
  });
});

describe('importacion y datos de usuarios (CAT-07)', () => {
  it('cargar de nuevo o cambiar el catalogo no altera nada del usuario ni los ids', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench + ROWS.pushup));
    const [bench] = await sql<{ id: string }[]>`SELECT id FROM catalog_exercises WHERE source_key = 'barbell-bench-press'`;
    const [user] = await sql<{ id: string }[]>`
      INSERT INTO users (username, display_name, password_hash, role, adult_declared_at)
      VALUES ('dueno', 'Dueno', 'x', 'owner', now()) RETURNING id`;
    await sql`
      INSERT INTO exercise_prefs (user_id, exercise_id, exercise_source, favorite, note, aliases, client_updated_at, seq)
      VALUES (${user!.id}, ${bench!.id}, 'catalog', true, 'mi nota', ${['mi alias']}, now(), 0)`;
    await sql`
      INSERT INTO custom_exercises (id, user_id, name, body_part, primary_muscle, equipment, tracking_type, client_updated_at, seq)
      VALUES (gen_random_uuid(), ${user!.id}, 'Mi ejercicio', 'arms', 'biceps', ${['dumbbell']}, 'weight_reps', now(), 0)`;
    const userTables = async () => ({
      users: await sql`SELECT * FROM users ORDER BY id`,
      prefs: await sql`SELECT user_id, exercise_id, favorite, note, aliases, seq, updated_at FROM exercise_prefs`,
      custom: await sql`SELECT id, name, seq, updated_at FROM custom_exercises`,
    });
    const before = await userTables();

    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench + ROWS.pushup));
    expect(await userTables()).toEqual(before);

    // Cambia el nombre en espanol y retira otro ejercicio: los ids siguen y lo del usuario no cambia.
    const renamed = ROWS.bench.replace('Press de banca con barra', 'Press banca con barra');
    await importCatalog(sql, ownAdapter, await check(HEADER + renamed + ROWS.pullup));
    expect(await userTables()).toEqual(before);
    const [after] = await sql<{ id: string; name: string }[]>`SELECT id, name FROM catalog_exercises WHERE source_key = 'barbell-bench-press'`;
    expect(after).toEqual({ id: bench!.id, name: 'Press banca con barra' });
  });
});

describe('cambios del catalogo en el tiempo', () => {
  it('nueva fila, cambio de campo y version nueva solo cuando hay cambios', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench));
    const second = await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench.replace(';banca\n', ';banca plana\n') + ROWS.pushup));
    expect(second.summary).toMatchObject({ inserted: 1, updated: 1, retired: 0, unchanged: 0, versionId: 2 });
    const [bench] = await sql`SELECT aliases, version_id FROM catalog_exercises WHERE source_key = 'barbell-bench-press'`;
    expect(bench).toMatchObject({ aliases: ['banca plana'], version_id: 2 });
  });

  it('lo que desaparece de la fuente se retira, no se borra, y vuelve a publicarse si reaparece', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench + ROWS.pushup));
    const gone = await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench));
    expect(gone.summary.retired).toBe(1);
    const [row] = await sql`SELECT status, replaced_by FROM catalog_exercises WHERE source_key = 'push-up'`;
    expect(row).toMatchObject({ status: 'retired', replaced_by: null });
    const back = await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench + ROWS.pushup));
    expect(back.summary.updated).toBe(1);
    const [again] = await sql`SELECT status FROM catalog_exercises WHERE source_key = 'push-up'`;
    expect(again?.status).toBe('published');
  });

  it('reemplazos.csv retira la clave vieja y la apunta a la nueva (replaced_by)', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench + ROWS.pushup));
    const renamed = ROWS.pushup.replace('Push-up', 'Push up');
    const checked = await check(HEADER + ROWS.bench + renamed.replace('Push up', 'Press-up'), { replacements: `${RP_HEADER}push-up;press-up\n` });
    expect(checked.rejected).toEqual([]);
    await importCatalog(sql, ownAdapter, checked);
    const rows = await sql<{ source_key: string; status: string; replaced_by: string | null; id: string }[]>`
      SELECT source_key, status, replaced_by, id FROM catalog_exercises ORDER BY source_key`;
    const old = rows.find((r) => r.source_key === 'push-up');
    const neu = rows.find((r) => r.source_key === 'press-up');
    expect(old).toMatchObject({ status: 'retired', replaced_by: neu?.id });
    expect(neu?.status).toBe('published');
  });

  it('con filas rechazadas aplica las validas, informa y no retira nada', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench + ROWS.pushup));
    const bad = 'Dominadas;Pull-up;cuello;dorsal ancho;barra de dominadas;\n';
    const checked = await check(HEADER + ROWS.bench.replace(';banca\n', ';banca2\n') + bad);
    expect(checked.rejected).toEqual([expect.objectContaining({ row: 3, field: 'parte_cuerpo' })]);
    const result = await importCatalog(sql, ownAdapter, checked);
    expect(result.summary).toMatchObject({ updated: 1, retired: 0, retirementSkipped: true });
    const [push] = await sql`SELECT status FROM catalog_exercises WHERE source_key = 'push-up'`;
    expect(push?.status).toBe('published');
    expect(result.report.rejected).toHaveLength(1);
  });

  it('aplica overrides: tipo de registro, nucleo y secundarios', async () => {
    const sql = await freshDb();
    const checked = await check(HEADER + ROWS.pushup, { overrides: `${OV_HEADER}Push-up;reps;si;triceps|deltoides anterior;si\n` });
    await importCatalog(sql, ownAdapter, checked);
    const [row] = await sql`SELECT tracking_type, is_core, secondary_muscles, text_reviewed FROM catalog_exercises`;
    expect(row).toEqual({ tracking_type: 'reps', is_core: true, secondary_muscles: ['triceps', 'front_delts'], text_reviewed: true });
  });

  it('la simulacion (--dry-run) no escribe nada, ni la fuente', async () => {
    const sql = await freshDb();
    const result = await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench), { dryRun: true });
    expect(result.summary).toMatchObject({ dryRun: true, inserted: 1, versionId: null });
    const [n] = await sql<{ e: number; s: number; v: number }[]>`
      SELECT (SELECT count(*) FROM catalog_exercises)::int AS e, (SELECT count(*) FROM catalog_sources)::int AS s,
             (SELECT count(*) FROM catalog_versions)::int AS v`;
    expect(n).toEqual({ e: 0, s: 0, v: 0 });
  });

  it('no importa una fuente sin filas validas (no retira todo por error)', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench));
    await expect(importCatalog(sql, ownAdapter, await check(HEADER))).rejects.toThrowError(/ninguna fila valida/);
    const [n] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM catalog_exercises WHERE status = 'published'`;
    expect(n?.n).toBe(1);
  });
});

describe('validateCatalogInDb', () => {
  it('falla CAT-01 con la base vacia o con menos del minimo', async () => {
    const sql = await freshDb();
    const empty = await validateCatalogInDb(sql);
    expect(empty.ok).toBe(false);
    expect(empty.rules.find((r) => r.id === 'CAT-01')?.status).toBe('fail');
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench));
    expect((await validateCatalogInDb(sql, 1)).ok).toBe(true);
    expect((await validateCatalogInDb(sql, 2)).ok).toBe(false);
  });

  it('falla CAT-06 si una fuente perdio su licencia', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench));
    await sql`UPDATE catalog_sources SET license_name = ' '`;
    const result = await validateCatalogInDb(sql, 1);
    expect(result.rules.find((r) => r.id === 'CAT-06')?.status).toBe('fail');
    expect(result.ok).toBe(false);
  });

  it('no cuenta los retirados como publicados', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench + ROWS.pushup));
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench));
    const result = await validateCatalogInDb(sql, 1);
    expect(result).toMatchObject({ published: 1, retired: 1 });
  });
});

describe('consejos de tecnica (CA-103, D1 del ADR 0014)', () => {
  it('revisado=si llega a instructions con version nueva; repetir la carga no cambia nada', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench));
    const technique = TC_HEADER + tipsRow('Barbell bench press', 'si');
    const second = await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench, { technique }));
    expect(second.summary).toMatchObject({ inserted: 0, updated: 1, versionId: 2 });
    const [row] = await sql`SELECT instructions FROM catalog_exercises WHERE source_key = 'barbell-bench-press'`;
    expect(row?.instructions).toEqual(TIPS);
    const before = await snapshot(sql);
    const third = await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench, { technique }));
    expect(third.summary).toMatchObject({ updated: 0, unchanged: 1, versionId: null });
    expect(await snapshot(sql)).toEqual(before);
    expect(third.report.technique).toMatchObject({ published: 1, pendingReview: 0 });
  });

  it('revisado=no no publica y marcar revisado=no despues retira los consejos', async () => {
    const sql = await freshDb();
    const draft = await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench, { technique: TC_HEADER + tipsRow('Barbell bench press', 'no') }));
    expect(draft.summary.versionId).toBe(1);
    const [none] = await sql`SELECT instructions FROM catalog_exercises`;
    expect(none?.instructions).toEqual([]);
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench, { technique: TC_HEADER + tipsRow('Barbell bench press', 'si') }));
    const withdrawn = await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench, { technique: TC_HEADER + tipsRow('Barbell bench press', 'no') }));
    expect(withdrawn.summary).toMatchObject({ updated: 1, versionId: 3 });
    const [after] = await sql`SELECT instructions FROM catalog_exercises`;
    expect(after?.instructions).toEqual([]);
  });

  it('una fila revisada invalida rechaza el ejercicio: conserva lo que tenia y no retira nada', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench + ROWS.pushup, { technique: TC_HEADER + tipsRow('Barbell bench press', 'si') }));
    const bad = TC_HEADER + tipsRow('Barbell bench press', 'si', ['Sin punto final', TIPS[1]!, TIPS[2]!, TIPS[3]!]);
    const checked = await check(HEADER + ROWS.bench.replace(';banca\n', ';banca2\n') + ROWS.pushup, { technique: bad });
    expect(checked.ok).toBe(false);
    expect(checked.rejected).toEqual(expect.arrayContaining([expect.objectContaining({ file: 'tecnica.csv', row: 2, field: 'posicion_inicial' })]));
    const result = await importCatalog(sql, ownAdapter, checked);
    expect(result.summary.retirementSkipped).toBe(true);
    const [bench] = await sql`SELECT instructions, aliases FROM catalog_exercises WHERE source_key = 'barbell-bench-press'`;
    expect(bench?.instructions).toEqual(TIPS);
    expect(bench?.aliases).toEqual(['banca']);
  });

  it('cargar consejos no altera nada del usuario (CAT-07)', async () => {
    const sql = await freshDb();
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench));
    const [bench] = await sql<{ id: string }[]>`SELECT id FROM catalog_exercises WHERE source_key = 'barbell-bench-press'`;
    const [user] = await sql<{ id: string }[]>`
      INSERT INTO users (username, display_name, password_hash, role, adult_declared_at)
      VALUES ('dueno', 'Dueno', 'x', 'owner', now()) RETURNING id`;
    await sql`
      INSERT INTO exercise_prefs (user_id, exercise_id, exercise_source, favorite, note, aliases, client_updated_at, seq)
      VALUES (${user!.id}, ${bench!.id}, 'catalog', true, 'mi nota', ${['mi alias']}, now(), 0)`;
    const userTables = async () => ({
      users: await sql`SELECT * FROM users ORDER BY id`,
      prefs: await sql`SELECT user_id, exercise_id, favorite, note, aliases, seq, updated_at FROM exercise_prefs`,
    });
    const before = await userTables();
    const technique = TC_HEADER + tipsRow('Barbell bench press', 'si');
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench, { technique }));
    await importCatalog(sql, ownAdapter, await check(HEADER + ROWS.bench, { technique }));
    expect(await userTables()).toEqual(before);
    const [same] = await sql<{ id: string }[]>`SELECT id FROM catalog_exercises WHERE source_key = 'barbell-bench-press'`;
    expect(same?.id).toBe(bench!.id);
  });
});

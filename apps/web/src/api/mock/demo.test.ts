import { ENTITY_DATA_SCHEMAS, type SyncEntity } from '@app/shared';
import { describe, expect, it } from 'vitest';
import { createApiClient } from '../client.ts';
import { MOCK_CATALOG } from './catalog-fixture.ts';
import { DEMO_FRIEND_USERNAME, DEMO_PASSWORD, DEMO_USERNAME } from './demo.ts';
import { createMockApi } from './index.ts';

const NOW = Date.parse('2026-12-09T15:00:00.000Z');
const WEEK = 7 * 24 * 3600 * 1000;
const DEVICE = { formFactor: 'phone', os: 'android', appMode: 'browser' } as const;
const BENCH = MOCK_CATALOG.exercises[0]!.id;

type Api = ReturnType<typeof createApiClient>;
type Row = Record<string, unknown>;

async function demoSession(username = DEMO_USERNAME) {
  const mock = createMockApi({ demo: true, now: () => NOW });
  const api = createApiClient({ fetch: mock.fetch });
  await api.auth.login({ username, password: DEMO_PASSWORD, device: DEVICE });
  return { mock, api };
}

/** Lee todas las páginas de /sync/pull. */
async function pullAll(api: Api) {
  const changes = [];
  let cursor = 0;
  for (;;) {
    const page = await api.sync.pull({ cursor, limit: 200 });
    changes.push(...page.changes);
    cursor = page.cursor;
    if (!page.hasMore) return changes;
  }
}

const rowsOf = (changes: Awaited<ReturnType<typeof pullAll>>, entity: string) =>
  changes.filter((c) => c.entity === entity && !c.deleted).map((c) => c.data as Row);

describe('datos de demostración de la API simulada', () => {
  it('sin la opción explícita no hay usuarios ni datos (las fixtures de pruebas no cambian)', async () => {
    const api = createApiClient({ fetch: createMockApi({ now: () => NOW }).fetch });
    expect((await api.auth.status()).setupRequired).toBe(true);
  });

  it('con la opción ya no pide primer acceso y se entra con la cuenta de demostración', async () => {
    const { api } = await demoSession();
    expect((await api.me.get()).user.username).toBe(DEMO_USERNAME);
    expect((await api.auth.status()).setupRequired).toBe(false);
  });

  it('todas las filas cumplen los esquemas del contrato de sincronización', async () => {
    const { api } = await demoSession();
    const changes = await pullAll(api);
    expect(changes.length).toBeGreaterThan(0);
    for (const change of changes) {
      const parsed = ENTITY_DATA_SCHEMAS[change.entity as SyncEntity].safeParse(change.data);
      expect(parsed.success, `${change.entity} ${change.id}`).toBe(true);
    }
  });

  it('trae 3 rutinas y unas 12 semanas de sesiones terminadas, sin fechas futuras', async () => {
    const { api } = await demoSession();
    const changes = await pullAll(api);
    const routines = rowsOf(changes, 'routine');
    const workouts = rowsOf(changes, 'workout');
    expect(routines).toHaveLength(3);
    expect(workouts.every((w) => w.status === 'finished')).toBe(true);
    const starts = workouts.map((w) => Date.parse(String(w.startedAt)));
    expect(Math.max(...starts)).toBeLessThanOrEqual(NOW);
    expect(Math.min(...starts)).toBeLessThan(NOW - 11 * WEEK);
    expect(new Set(starts.map((t) => Math.floor((NOW - t) / WEEK))).size).toBeGreaterThanOrEqual(11);
    expect(workouts.length).toBeGreaterThanOrEqual(30);
    const routineIds = new Set(routines.map((r) => r.id));
    expect(workouts.every((w) => routineIds.has(w.routineId))).toBe(true);
    const entryIds = new Set(rowsOf(changes, 'workoutExercise').map((e) => e.id));
    expect(rowsOf(changes, 'workoutSet').every((s) => entryIds.has(s.workoutExerciseId))).toBe(true);
  });

  it('la progresión es creíble: el mejor peso del press de banca sube sin saltos irreales', async () => {
    const { api } = await demoSession();
    const changes = await pullAll(api);
    const startOf = new Map(rowsOf(changes, 'workout').map((w) => [w.id, Date.parse(String(w.startedAt))]));
    const benchEntries = new Map(
      rowsOf(changes, 'workoutExercise').filter((e) => e.exerciseId === BENCH).map((e) => [e.id, startOf.get(e.workoutId)!]),
    );
    const sets = rowsOf(changes, 'workoutSet');
    const best = (from: number, to: number) =>
      Math.max(
        ...sets
          .filter((s) => {
            const at = benchEntries.get(s.workoutExerciseId as string);
            return at !== undefined && at >= from && at < to && s.isWarmup === false;
          })
          .map((s) => (s.weight as { amount: number }).amount),
      );
    const early = best(NOW - 12 * WEEK, NOW - 9 * WEEK);
    const late = best(NOW - 3 * WEEK, NOW + 1);
    expect(early).toBeGreaterThan(0);
    expect(late).toBeGreaterThan(early);
    expect(late - early).toBeLessThanOrEqual(30);
  });

  it('el amigo comparte récords y constancia, y ambos tienen datos en Comparar', async () => {
    const { api } = await demoSession();
    const { connections } = await api.connections.list();
    expect(connections).toHaveLength(1);
    const conn = connections[0]!;
    expect(conn.status).toBe('active');
    expect(conn.peer.displayName).not.toBe('');
    expect(conn.theirs).toEqual({ records: true, consistency: true });
    const cmp = await api.compare.exercise(conn.id, BENCH);
    expect(cmp.me?.bestWeight).toBeDefined();
    expect(cmp.peer.shared).toBe(true);
    expect(cmp.peer.record?.bestWeight).toBeDefined();
    const consistency = await api.compare.consistency(conn.id);
    expect(consistency.peerShared).toBe(true);
    expect(consistency.weeks.some((w) => w.me > 0)).toBe(true);
    expect(consistency.weeks.some((w) => (w.peer ?? 0) > 0)).toBe(true);
  });

  it('el amigo también entra y ve la conexión con la cuenta demo', async () => {
    const { api } = await demoSession(DEMO_FRIEND_USERNAME);
    const { connections } = await api.connections.list();
    expect(connections).toHaveLength(1);
    expect(connections[0]!.status).toBe('active');
  });

  it('es determinista: dos instancias generan los mismos datos', async () => {
    const a = await pullAll((await demoSession()).api);
    const b = await pullAll((await demoSession()).api);
    expect(b).toEqual(a);
  });

  it('con almacenamiento persistido no vuelve a sembrar ni duplica filas', async () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    const login = async () => {
      const api = createApiClient({ fetch: createMockApi({ demo: true, now: () => NOW, storage }).fetch });
      await api.auth.login({ username: DEMO_USERNAME, password: DEMO_PASSWORD, device: DEVICE });
      return api;
    };
    const count = (await pullAll(await login())).length;
    expect((await pullAll(await login())).length).toBe(count);
  });
});

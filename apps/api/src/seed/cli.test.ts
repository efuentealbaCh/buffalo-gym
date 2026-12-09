import { describe, expect, it, vi } from 'vitest';
import type { Sql } from '../db/client.ts';
import { run, type CliDeps } from './cli.ts';

const PASSWORD = 'clave-de-demo-solo-para-test';
const LOCAL_ENV = { DATABASE_URL: 'postgres://buffalo:x@localhost:5432/buffalo', SEED_DEMO_PASSWORD: PASSWORD };

function harness(env: NodeJS.ProcessEnv) {
  const out: string[] = [];
  const err: string[] = [];
  const openDb = vi.fn<NonNullable<CliDeps['openDb']>>(() => {
    throw new Error('no debia abrir la base');
  });
  const deps: CliDeps = { io: { stdout: (t) => void out.push(t), stderr: (t) => void err.push(t) }, env, openDb };
  return { deps, out, err, openDb };
}

describe('pnpm seed:demo (sin base)', () => {
  it('se niega con NODE_ENV=production sin abrir la base', async () => {
    const h = harness({ ...LOCAL_ENV, NODE_ENV: 'production' });
    expect(await run([], h.deps)).toBe(1);
    expect(h.err.join('')).toMatch(/production/);
    expect(h.openDb).not.toHaveBeenCalled();
  });

  it('se niega si el host de DATABASE_URL no es local, sin abrir la base y sin imprimir la URL ni la clave', async () => {
    const h = harness({ DATABASE_URL: 'postgres://u:pw-secreta@db.neon.tech/neondb', SEED_DEMO_PASSWORD: PASSWORD });
    expect(await run([], h.deps)).toBe(1);
    const text = h.out.join('') + h.err.join('');
    expect(text).toMatch(/no es local/);
    expect(text).not.toContain('neon');
    expect(text).not.toContain('pw-secreta');
    expect(text).not.toContain(PASSWORD);
    expect(h.openDb).not.toHaveBeenCalled();
  });

  it('exige SEED_DEMO_PASSWORD y no abre la base', async () => {
    const h = harness({ DATABASE_URL: LOCAL_ENV.DATABASE_URL });
    expect(await run([], h.deps)).toBe(1);
    expect(h.err.join('')).toMatch(/SEED_DEMO_PASSWORD/);
    expect(h.openDb).not.toHaveBeenCalled();
  });

  it('un argumento desconocido da el uso y exit 2; acepta el -- que deja pnpm', async () => {
    const h = harness(LOCAL_ENV);
    expect(await run(['borrar-todo'], h.deps)).toBe(2);
    expect(h.err.join('')).toMatch(/Uso: pnpm seed:demo/);
    expect(h.openDb).not.toHaveBeenCalled();
  });

  it('un fallo inesperado de la base se informa sin su mensaje, con exit 1 y cerrando la conexion', async () => {
    const end = vi.fn(async () => undefined);
    const h = harness(LOCAL_ENV);
    // Una funcion (como `sql`) cuyas consultas fallan con un mensaje que no debe llegar a la persona.
    const failing = new Proxy(Object.assign(() => undefined, { end }) as unknown as Sql, {
      apply() {
        throw new Error('detalle-interno-con-datos');
      },
    });
    h.deps.openDb = () => failing;
    expect(await run(['--'], h.deps)).toBe(1);
    expect(h.err.join('')).toMatch(/Falló el seed/);
    expect(h.err.join('')).not.toContain('detalle-interno');
    expect(end).toHaveBeenCalledOnce();
  });
});

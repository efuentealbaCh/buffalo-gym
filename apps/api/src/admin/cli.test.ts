import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';
import type { Sql } from '../db/client.ts';
import { parseCliArgs, readPasswordFromStream, run, type CliIo } from './cli.ts';

describe('parseCliArgs', () => {
  it('acepta el separador -- que pnpm deja pasar', () => {
    expect(parseCliArgs(['--', 'reset-password', 'dueno'])).toEqual({ command: 'reset-password', username: 'dueno' });
    expect(parseCliArgs(['reset-password', 'Dueno'])).toEqual({ command: 'reset-password', username: 'dueno' });
  });

  it('rechaza comandos desconocidos o sin usuario', () => {
    expect(parseCliArgs([])).toBeNull();
    expect(parseCliArgs(['reset-password'])).toBeNull();
    expect(parseCliArgs(['borrar-todo', 'x'])).toBeNull();
    expect(parseCliArgs(['reset-password', 'a', 'b'])).toBeNull();
  });
});

describe('readPasswordFromStream', () => {
  it('lee la primera linea de stdin sin el salto de linea', async () => {
    const input = new PassThrough();
    const pending = readPasswordFromStream(input);
    input.end('mi-clave-nueva-123\notra\n');
    expect(await pending).toBe('mi-clave-nueva-123');
  });

  it('acepta una clave sin salto final y quita el retorno de carro', async () => {
    const input = new PassThrough();
    const pending = readPasswordFromStream(input);
    input.end('clave-sin-salto-1\r');
    expect(await pending).toBe('clave-sin-salto-1');
  });
});

function fakeIo(password: string) {
  const out: string[] = [];
  const err: string[] = [];
  const io: CliIo = {
    stdout: (text) => void out.push(text),
    stderr: (text) => void err.push(text),
    readPassword: async () => password,
  };
  return { io, out, err };
}

describe('run', () => {
  it('sin DATABASE_URL falla con un mensaje claro y no pide la clave', async () => {
    const { io, err } = fakeIo('una-clave-valida-1');
    const code = await run(['reset-password', 'dueno'], { io, env: {}, openDb: () => { throw new Error('no debe abrirse'); } });
    expect(code).toBe(1);
    expect(err.join('')).toMatch(/DATABASE_URL/);
  });

  it('muestra el uso con exit 2 si los argumentos no son validos', async () => {
    const { io, err } = fakeIo('x');
    expect(await run(['hola'], { io, env: { DATABASE_URL: 'postgres://x' }, openDb: () => ({}) as Sql })).toBe(2);
    expect(err.join('')).toMatch(/Uso: pnpm admin -- reset-password <usuario>/);
  });

  it('rechaza una clave fuera de 10 a 128 caracteres sin repetirla y sin abrir la base', async () => {
    const { io, err, out } = fakeIo('corta');
    const code = await run(['reset-password', 'dueno'], { io, env: { DATABASE_URL: 'postgres://x' }, openDb: () => { throw new Error('no debe abrirse'); } });
    expect(code).toBe(1);
    expect(err.join('')).toMatch(/entre 10 y 128/);
    expect(err.join('') + out.join('')).not.toContain('corta');
  });
});

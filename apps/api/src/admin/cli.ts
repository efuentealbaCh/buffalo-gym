import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { passwordSchema } from '@app/shared';
import { createDb, type Sql } from '../db/client.ts';
import { resetOwnerPassword } from './reset-password.ts';

export interface CliIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  /** Lee la clave nueva sin mostrarla (TTY) o desde stdin (pipe). */
  readPassword: () => Promise<string>;
}

export interface CliDeps {
  io: CliIo;
  env: NodeJS.ProcessEnv;
  openDb?: (databaseUrl: string) => Sql;
  /** Las pruebas comparten su conexion: no se cierra al terminar. */
  keepOpen?: boolean;
}

const USAGE = 'Uso: pnpm admin -- reset-password <usuario>\n';

export function parseCliArgs(argv: string[]): { command: 'reset-password'; username: string } | null {
  const args = argv[0] === '--' ? argv.slice(1) : argv;
  if (args.length !== 2 || args[0] !== 'reset-password' || !args[1]) return null;
  return { command: 'reset-password', username: args[1].toLowerCase() };
}

/** Primera linea de un stream (stdin en pipe). */
export function readPasswordFromStream(input: NodeJS.ReadableStream): Promise<string> {
  return new Promise((resolve, reject) => {
    const rl = createInterface({ input, terminal: false });
    let done = false;
    rl.once('line', (line) => {
      done = true;
      rl.close();
      resolve(line.replace(/\r$/, ''));
    });
    rl.once('close', () => {
      if (!done) resolve('');
    });
    input.once('error', reject);
  });
}

/** En una terminal pide la clave dos veces sin mostrarla; en un pipe lee una linea. */
export async function readPasswordInteractive(): Promise<string> {
  if (!process.stdin.isTTY) return readPasswordFromStream(process.stdin);
  const ask = (prompt: string) =>
    new Promise<string>((resolve) => {
      process.stderr.write(prompt);
      const stdin = process.stdin;
      let value = '';
      stdin.setRawMode(true);
      stdin.resume();
      stdin.setEncoding('utf8');
      const onData = (chunk: string) => {
        for (const ch of chunk) {
          if (ch === '\r' || ch === '\n' || ch === '\u0004') {
            stdin.setRawMode(false);
            stdin.pause();
            stdin.off('data', onData);
            process.stderr.write('\n');
            resolve(value);
            return;
          }
          if (ch === '\u0003') {
            stdin.setRawMode(false);
            process.stderr.write('\n');
            process.exit(130);
          }
          if (ch === '\u007f') value = Array.from(value).slice(0, -1).join(''); // por punto de codigo: no parte un emoji
          else value += ch;
        }
      };
      stdin.on('data', onData);
    });
  const first = await ask('Nueva contraseña: ');
  const second = await ask('Repite la contraseña: ');
  return first === second ? first : '\u0000mismatch';
}

/** Ejecuta un comando y devuelve el codigo de salida. Nunca imprime la clave. */
export async function run(argv: string[], deps: CliDeps): Promise<number> {
  const { io, env } = deps;
  const args = parseCliArgs(argv);
  if (!args) {
    io.stderr(USAGE);
    return 2;
  }
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) {
    io.stderr('Falta DATABASE_URL en el entorno (o en el archivo .env).\n');
    return 1;
  }

  const password = await io.readPassword();
  if (password === '\u0000mismatch') {
    io.stderr('Las contraseñas no coinciden. No se cambió nada.\n');
    return 1;
  }
  if (!passwordSchema.safeParse(password).success) {
    io.stderr('La contraseña debe tener entre 10 y 128 caracteres. No se cambió nada.\n');
    return 1;
  }

  const sql = (deps.openDb ?? ((url) => createDb(url, { max: 1 })))(databaseUrl);
  try {
    const result = await resetOwnerPassword(sql, { username: args.username, newPassword: password, now: new Date() });
    if (result === 'not_found') {
      io.stderr(`No existe el usuario «${args.username}».\n`);
      return 1;
    }
    if (result === 'not_owner') {
      io.stderr(`«${args.username}» no es el dueño. Para un miembro, restablece su contraseña desde Administración.\n`);
      return 1;
    }
    io.stdout(`Contraseña restablecida. Se cerraron las sesiones de «${args.username}».\n`);
    return 0;
  } catch {
    io.stderr('No se pudo restablecer la contraseña. Revisa DATABASE_URL y que la base responda.\n');
    return 1;
  } finally {
    if (!deps.keepOpen) await sql.end({ timeout: 5 });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const code = await run(process.argv.slice(2), {
    io: {
      stdout: (text) => void process.stdout.write(text),
      stderr: (text) => void process.stderr.write(text),
      readPassword: readPasswordInteractive,
    },
    env: process.env,
  });
  process.exit(code);
}

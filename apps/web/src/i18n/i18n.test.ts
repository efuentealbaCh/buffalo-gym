import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ERROR_CODES } from '@app/shared';
import { describe, expect, it } from 'vitest';
import { docsMessages, messages, provisionalMessages } from './es-CL.ts';
import { errorKey, t } from './index.ts';

const repoRoot = path.resolve(process.cwd(), '../..');

function readTable(file: string): Map<string, string> {
  const rows = new Map<string, string>();
  for (const line of readFileSync(path.join(repoRoot, file), 'utf8').split('\n')) {
    const match = line.match(/^\| `([^`]+)` \| (.*?) \|/);
    // Sin trim: `routines.copySuffix` lleva un espacio delante.
    if (match?.[1] && match[2]) rows.set(match[1], match[2]);
  }
  return rows;
}

describe('textos de la interfaz', () => {
  const docs = new Map([
    ...readTable('docs/ux/textos/textos-es-CL.md'),
    ...readTable('docs/ux/textos/errores-api.md'),
    ...readTable('docs/ux/textos/ficha-visual.md'),
    ...readTable('docs/ux/textos/ejecucion.md'),
    ...readTable('docs/legal/consentimientos.md'),
    ...readTable('docs/legal/aviso-de-privacidad.md'),
  ]);

  it('cada clave de docsMessages existe en las tablas de redactor-ux o legal con el mismo texto', () => {
    // La tabla legal usa marcadores con tilde o espacio; `t()` solo reconoce `\w`. Se normalizan aquí.
    const normalized = (value: string | undefined) => value?.replace('{categoría}', '{categoria}').replace('{tu nombre}', '{tuNombre}');
    for (const [key, text] of Object.entries(docsMessages)) {
      expect(normalized(docs.get(key)), key).toBe(text);
    }
  });

  it('las claves provisionales no existen aún en las tablas (si existen, pasan a docsMessages)', () => {
    for (const key of Object.keys(provisionalMessages)) {
      expect(docs.has(key), key).toBe(false);
    }
  });

  it('todo código de error de la API tiene un texto, o cae en error.INTERNAL', () => {
    for (const code of ERROR_CODES) {
      expect(errorKey(code) in messages, code).toBe(true);
    }
    expect(errorKey('NO_EXISTE')).toBe('error.INTERNAL');
  });
});

describe('t()', () => {
  it('reemplaza variables', () => {
    expect(t('auth.password.rules', { n: 10 })).toBe('Mínimo 10 caracteres.');
  });

  it('elige la forma singular o plural según n', () => {
    expect(t('admin.user.meta', { usuario: 'ana', fecha: '01-01-2026', n: 1 })).toBe('@ana · alta 01-01-2026 · 1 dispositivo');
    expect(t('admin.user.meta', { usuario: 'ana', fecha: '01-01-2026', n: 3 })).toBe('@ana · alta 01-01-2026 · 3 dispositivos');
  });
});

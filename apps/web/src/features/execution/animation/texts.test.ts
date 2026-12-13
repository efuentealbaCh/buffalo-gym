import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { animationMessages } from '../../../i18n/es-CL.ts';

const file = path.resolve(process.cwd(), '../../docs/ux/textos/animaciones.md');
const table = new Map<string, string>();
for (const line of readFileSync(file, 'utf8').split('\n')) {
  const match = line.match(/^\| `([^`]+)` \| (.*?) \|/u);
  if (match?.[1] && match[2]) table.set(match[1], match[2]);
}

describe('textos de las animaciones propias', () => {
  it.each(Object.entries(animationMessages))('«%s» coincide con docs/ux/textos/animaciones.md', (key, text) => {
    expect(table.get(key)).toBe(text);
  });

  it('la etiqueta de posición cabe en 16 caracteres y la fase también', () => {
    for (const key of ['execution.pose.n', 'execution.phase.concentric', 'execution.phase.eccentric', 'execution.phase.isometric', 'execution.phase.rest'] as const) {
      expect(animationMessages[key].replace('{n}', '4').length, key).toBeLessThanOrEqual(16);
    }
  });

  it('el crédito dice «con un asistente de IA», no «generada con IA» (legal §4.1)', () => {
    expect(animationMessages['execution.credit.ai']).toContain('con un asistente de IA');
    expect(JSON.stringify(animationMessages)).not.toMatch(/generad[ao]s? con IA/u);
  });
});

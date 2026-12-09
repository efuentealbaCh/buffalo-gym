import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CLI = fileURLToPath(new URL('./cli.ts', import.meta.url));
function run(...args: string[]) {
  const { DATABASE_URL: _omitted, ...env } = process.env;
  return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env });
}

// Cada caso arranca un proceso Node real que carga TypeScript: con la maquina cargada pasa de los 5 s por defecto.
describe('cli del catalogo', { timeout: 30_000 }, () => {
  it('check sobre la lista propia termina en 0 y muestra el conteo', () => {
    const result = run('check');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('filas leidas: 285 | validas: 285 | rechazadas: 0');
    expect(result.stdout).toContain('CAT-01 [OK]');
    expect(result.stdout).toContain('CAT-03 [fase 2]');
  });
  it('acepta el separador -- que agrega pnpm', () => {
    expect(run('--', 'check', '--source', 'own').status).toBe(0);
  });
  it('una fuente desconocida falla con un mensaje claro, sin traza', () => {
    const result = run('check', '--source', 'nada');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Fuente desconocida "nada"');
    expect(result.stderr).not.toContain('at ');
  });
  it('un comando desconocido muestra el uso y sale con 2', () => {
    const result = run('borrar');
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('Uso:');
  });
  it('import sin DATABASE_URL falla con mensaje claro', () => {
    const result = run('import');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Falta DATABASE_URL');
  });
});

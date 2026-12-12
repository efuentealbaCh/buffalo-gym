import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { ownAdapter } from '../sources/own.ts';
import { assertReadablePath, runCheck } from './pipeline.ts';
import { CatalogFileError, type SourceAdapter } from './types.ts';

const REPO_ROOT = resolve(import.meta.dirname, '../../../../..');
const dirs: string[] = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

function tmp(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'bg-catalog-'));
  dirs.push(dir);
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}
const HEADER = 'nombre;nombre_en;parte_cuerpo;musculo_principal;equipamiento;alias\n';
const ROW_A = 'Press de banca con barra;Barbell bench press;pecho;pectoral;barra|banco;banca\n';
const ROW_B = 'Flexiones;Push-up;pecho;pectoral;peso corporal;\n';

describe('runCheck con la lista propia real (CA-74)', () => {
  it('acepta las 285 filas sin rechazos ni duplicados', async () => {
    const result = await runCheck({
      adapter: ownAdapter,
      sourcePath: join(REPO_ROOT, 'catalog/own/nombres-ejercicios.csv'),
      overridesPath: join(REPO_ROOT, 'catalog/own/overrides.csv'),
      replacementsPath: join(REPO_ROOT, 'catalog/own/reemplazos.csv'),
    });
    expect(result.rejected).toEqual([]);
    expect(result.rowsRead).toBe(285);
    expect(result.candidates).toHaveLength(285);
    expect(new Set(result.candidates.map((c) => c.sourceKey)).size).toBe(285);
    expect(new Set(result.candidates.map((c) => c.name)).size).toBe(285);
    expect(result.ok).toBe(true);
    expect(result.rules.find((r) => r.id === 'CAT-01')).toMatchObject({ status: 'pass' });
    expect(result.rules.find((r) => r.id === 'CAT-03')).toMatchObject({ status: 'phase2' });
    expect(result.coverage).toHaveLength(8);
  });
});

describe('runCheck con archivos de prueba', () => {
  it('informa cada rechazo con fila y campo, y falla aunque haya filas validas', async () => {
    const dir = tmp({ 'a.csv': `${HEADER}${ROW_A}Flexiones;Push-up;cuello;pectoral;peso corporal;\n` });
    const result = await runCheck({ adapter: ownAdapter, sourcePath: join(dir, 'a.csv'), minPublishable: 1 });
    expect(result.candidates).toHaveLength(1);
    expect(result.rejected).toEqual([expect.objectContaining({ row: 3, field: 'parte_cuerpo', value: 'cuello' })]);
    expect(result.ok).toBe(false);
  });
  it('falla CAT-01 si hay menos ejercicios publicables que el minimo', async () => {
    const dir = tmp({ 'a.csv': `${HEADER}${ROW_A}` });
    const result = await runCheck({ adapter: ownAdapter, sourcePath: join(dir, 'a.csv') });
    expect(result.rules.find((r) => r.id === 'CAT-01')).toMatchObject({ status: 'fail' });
    expect(result.ok).toBe(false);
  });
  it('un archivo con cabecera distinta falla completo', async () => {
    const dir = tmp({ 'a.csv': 'nombre;otro\nx;y\n' });
    await expect(runCheck({ adapter: ownAdapter, sourcePath: join(dir, 'a.csv') })).rejects.toThrowError(CatalogFileError);
  });
  it('un archivo inexistente falla con un mensaje claro', async () => {
    await expect(runCheck({ adapter: ownAdapter, sourcePath: '/no/existe.csv' })).rejects.toThrowError(/no se pudo leer/);
  });
  it('aplica overrides y reemplazos, y los incluye en el resultado', async () => {
    const dir = tmp({
      'a.csv': `${HEADER}${ROW_A}${ROW_B}`,
      'overrides.csv': 'nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado\nPush-up;reps;si;triceps;si\n',
      'reemplazos.csv': 'clave_vieja;clave_nueva\nold-push-up;push-up\n',
    });
    const result = await runCheck({
      adapter: ownAdapter,
      sourcePath: join(dir, 'a.csv'),
      overridesPath: join(dir, 'overrides.csv'),
      replacementsPath: join(dir, 'reemplazos.csv'),
      minPublishable: 2,
    });
    expect(result.ok).toBe(true);
    expect(result.candidates.find((c) => c.sourceKey === 'push-up')).toMatchObject({ trackingType: 'reps', isCore: true, secondaryMuscles: ['triceps'], textReviewed: true });
    expect(result.replacements).toEqual([{ oldKey: 'old-push-up', newKey: 'push-up', row: 2 }]);
    expect(result.suspects.repsOnly).toEqual([]);
  });
  it('el override invalido y el reemplazo invalido se reportan y hacen fallar', async () => {
    const dir = tmp({
      'a.csv': `${HEADER}${ROW_A}`,
      'overrides.csv': 'nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado\nBarbell bench press;lento;;;\n',
      'reemplazos.csv': 'clave_vieja;clave_nueva\nx-key;no-existe\n',
    });
    const result = await runCheck({
      adapter: ownAdapter, sourcePath: join(dir, 'a.csv'), overridesPath: join(dir, 'overrides.csv'),
      replacementsPath: join(dir, 'reemplazos.csv'), minPublishable: 1,
    });
    expect(result.ok).toBe(false);
    expect(result.candidates).toEqual([]);
    expect(result.rejected.map((r) => `${r.file}:${r.row}:${r.field}`)).toEqual(
      expect.arrayContaining(['overrides.csv:2:tipo_registro', 'reemplazos.csv:2:clave_nueva']),
    );
  });
  it('sin overrides ni reemplazos en disco funciona igual (archivos opcionales)', async () => {
    const dir = tmp({ 'a.csv': `${HEADER}${ROW_A}` });
    const result = await runCheck({
      adapter: ownAdapter, sourcePath: join(dir, 'a.csv'), overridesPath: join(dir, 'nada.csv'),
      replacementsPath: join(dir, 'nada2.csv'), minPublishable: 1,
    });
    expect(result.ok).toBe(true);
  });
});

describe('runCheck: mapa muscular y consejos (CA-91, CA-92, CA-102)', () => {
  const TIPS = 'Apoya los pies.;Baja con control.;Evita rebotar.;Exhala al subir.';
  const THEADER = 'nombre_en;posicion_inicial;ejecucion;errores_comunes;respiracion;revisado\n';
  const OVR = 'nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado\n';

  it('agrega CA-91 (pass), CA-92 e CA-102 (info) con el informe del mapa', async () => {
    const dir = tmp({ 'a.csv': `${HEADER}${ROW_A}${ROW_B}Trote;Jog;cardio;sistema cardiovascular;ninguno;\n` });
    const result = await runCheck({ adapter: ownAdapter, sourcePath: join(dir, 'a.csv'), minPublishable: 1 });
    expect(result.rules.find((r) => r.id === 'CA-91')).toMatchObject({ status: 'pass', detail: '34 de 34 codigos con region o no dibujables' });
    expect(result.rules.find((r) => r.id === 'CA-92')).toMatchObject({ status: 'info', detail: expect.stringContaining('2 con mapa resaltado, 1 no dibujables') });
    expect(result.rules.find((r) => r.id === 'CA-102')).toMatchObject({ status: 'info' });
    expect(result.muscleMap).toMatchObject({ total: 3, highlighted: 2, notDrawable: 1 });
  });

  it('publica solo revisado=si y cuenta pendientes y cobertura', async () => {
    const dir = tmp({
      'a.csv': `${HEADER}${ROW_A}${ROW_B}`,
      'overrides.csv': `${OVR}Push-up;;si;;\n`,
      'tecnica.csv': `${THEADER}Barbell bench press;${TIPS};si\nPush-up;${TIPS};no\n`,
    });
    const result = await runCheck({
      adapter: ownAdapter, sourcePath: join(dir, 'a.csv'), overridesPath: join(dir, 'overrides.csv'),
      techniquePath: join(dir, 'tecnica.csv'), minPublishable: 2,
    });
    expect(result.rejected).toEqual([]);
    expect(result.candidates.find((c) => c.sourceKey === 'barbell-bench-press')?.instructions).toHaveLength(4);
    expect(result.candidates.find((c) => c.sourceKey === 'push-up')?.instructions).toEqual([]);
    expect(result.technique).toMatchObject({
      rowsRead: 2, published: 1, pendingReview: 1, coveragePct: 50, provenance: 'own',
      core: { total: 1, withTips: 0, missing: ['Flexiones'] },
    });
    expect(result.rules.find((r) => r.id === 'CA-102')).toMatchObject({ status: 'info', detail: expect.stringContaining('50,0 %') });
  });

  it('CA-102 falla con techniqueRequiredForCore y nucleo sin consejos', async () => {
    const dir = tmp({ 'a.csv': `${HEADER}${ROW_B}`, 'overrides.csv': `${OVR}Push-up;;si;;\n` });
    const base = { adapter: ownAdapter, sourcePath: join(dir, 'a.csv'), overridesPath: join(dir, 'overrides.csv'), minPublishable: 1 };
    const off = await runCheck(base);
    expect(off.rules.find((r) => r.id === 'CA-102')?.status).toBe('info');
    expect(off.ok).toBe(true);
    const on = await runCheck({ ...base, techniqueRequiredForCore: true });
    expect(on.rules.find((r) => r.id === 'CA-102')?.status).toBe('fail');
    expect(on.ok).toBe(false);
  });

  it('un consejo revisado=si invalido rechaza el ejercicio y falla CAT-08', async () => {
    const dir = tmp({ 'a.csv': `${HEADER}${ROW_A}`, 'tecnica.csv': `${THEADER}Barbell bench press;sin punto;b.;c.;d.;si\n` });
    const result = await runCheck({ adapter: ownAdapter, sourcePath: join(dir, 'a.csv'), techniquePath: join(dir, 'tecnica.csv'), minPublishable: 1 });
    expect(result.ok).toBe(false);
    expect(result.candidates).toEqual([]);
    expect(result.rejected.map((r) => `${r.file}:${r.row}:${r.field}`)).toContain('tecnica.csv:2:posicion_inicial');
  });

  it('revisado=no invalido solo advierte y no falla', async () => {
    const dir = tmp({ 'a.csv': `${HEADER}${ROW_A}`, 'tecnica.csv': `${THEADER}Barbell bench press;sin punto;b.;c.;d.;no\n` });
    const result = await runCheck({ adapter: ownAdapter, sourcePath: join(dir, 'a.csv'), techniquePath: join(dir, 'tecnica.csv'), minPublishable: 1 });
    expect(result.ok).toBe(true);
    expect(result.technique.draftWarnings).toEqual([expect.objectContaining({ file: 'tecnica.csv', row: 2, field: 'posicion_inicial' })]);
  });
});

describe('assertReadablePath (fuente no redistribuible)', () => {
  const restricted = { ...ownAdapter, meta: { ...ownAdapter.meta, redistributable: false } } as SourceAdapter;
  it('rechaza una ruta dentro del repo fuera de data/', () => {
    expect(() => assertReadablePath(restricted, join(REPO_ROOT, 'catalog/own/x.csv'), REPO_ROOT)).toThrowError(CatalogFileError);
  });
  it('acepta data/ y rutas fuera del repo', () => {
    expect(() => assertReadablePath(restricted, join(REPO_ROOT, 'data/repdb/x.csv'), REPO_ROOT)).not.toThrow();
    expect(() => assertReadablePath(restricted, '/tmp/otra/x.csv', REPO_ROOT)).not.toThrow();
  });
  it('una fuente redistribuible puede leer del repo', () => {
    expect(() => assertReadablePath(ownAdapter, join(REPO_ROOT, 'catalog/own/x.csv'), REPO_ROOT)).not.toThrow();
  });
  it('no se deja engañar por ../ para escapar de data/', () => {
    expect(() => assertReadablePath(restricted, join(REPO_ROOT, 'data/../catalog/x.csv'), REPO_ROOT)).toThrowError(CatalogFileError);
  });
});

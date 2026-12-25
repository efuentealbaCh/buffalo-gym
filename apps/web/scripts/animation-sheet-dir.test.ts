import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { sheetOutDir } from './animation-sheet-dir.ts';

const repo = path.resolve('/repo');
const base = path.join(repo, 'docs/ux/animaciones/antes-despues');

describe('sheetOutDir', () => {
  it('sin argumento escribe en despues/', () => {
    assert.equal(sheetOutDir(repo, undefined), path.join(base, 'despues'));
  });

  it('acepta una carpeta relativa al repositorio o absoluta', () => {
    assert.equal(sheetOutDir(repo, 'tmp/hojas'), path.join(repo, 'tmp/hojas'));
    assert.equal(sheetOutDir(repo, '/tmp/hojas'), path.resolve('/tmp/hojas'));
  });

  it('rechaza antes/ y cualquier carpeta dentro de ella', () => {
    for (const arg of ['docs/ux/animaciones/antes-despues/antes', 'docs/ux/animaciones/antes-despues/antes/', path.join(base, 'antes/sub'), 'docs/ux/animaciones/antes-despues/despues/../antes']) {
      assert.throws(() => sheetOutDir(repo, arg), /antes/u, arg);
    }
  });

  it('no confunde carpetas hermanas con nombre parecido', () => {
    assert.equal(sheetOutDir(repo, path.join(base, 'antes-2')), path.join(base, 'antes-2'));
  });
});

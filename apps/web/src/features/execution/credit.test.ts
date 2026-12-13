import { describe, expect, it } from 'vitest';
import { demoMediaOf } from './availability.ts';
import { creditText } from './credit.ts';
import { makeManifest } from './test-utils.ts';

const clip = new Uint8Array(900).fill(3);
const media = (item: Parameters<typeof makeManifest>[0][number]) => {
  const { manifest } = makeManifest([item]);
  return demoMediaOf(manifest, item.nameEn)!;
};

describe('fórmula de crédito', () => {
  it('la fuente everkinetic usa la fórmula de las poses, sea cual sea la licencia declarada', () => {
    expect(creditText(media({ nameEn: 'Row', sourceId: 'everkinetic', licenseName: 'CC BY 4.0' }))).toMatch(/^Ilustraciones: Everkinetic · «Obra Row» · CC BY-SA 4\.0/u);
  });

  it('un ejercicio sin clip de otra fuente NO se acredita como Everkinetic: sigue su licencia', () => {
    const text = creditText(media({ nameEn: 'Row', sourceId: 'otra-fuente', licenseName: 'CC BY-SA 4.0' }));
    expect(text).not.toContain('Everkinetic');
    expect(text).toContain('La versión modificada tiene la misma licencia.');
  });

  it('con clip: dominio público usa la del CDC, CC BY-SA la de misma licencia y CC BY la simple', () => {
    expect(creditText(media({ nameEn: 'Row', clip, licenseName: 'Public domain' }))).toMatch(/^Fuente: CDC/u);
    expect(creditText(media({ nameEn: 'Row', clip, licenseName: 'CC BY-SA 4.0' }))).toContain('misma licencia');
    expect(creditText(media({ nameEn: 'Row', clip, licenseName: 'CC BY 4.0' }))).toMatch(/^Vídeo: Autor 0 · «Obra Row» · CC BY 4\.0 · Cambios/u);
  });

  it('sin clip y fuera de Everkinetic no dice «Vídeo»', () => {
    for (const licenseName of ['CC BY 4.0', 'CC BY-SA 4.0'] as const) {
      const text = creditText(media({ nameEn: 'Row', sourceId: 'otra-fuente', licenseName }));
      expect(text).not.toContain('Vídeo');
      expect(text).toContain(licenseName);
    }
  });

  it('demoMediaOf trae la fuente del ejercicio activo y null si no hay medio', () => {
    const { manifest } = makeManifest([{ nameEn: 'Row', clip }]);
    expect(demoMediaOf(manifest, 'Row')?.sourceId).toBe('bg-media');
    expect(demoMediaOf(manifest, 'Nope')).toBeNull();
    expect(demoMediaOf(manifest, undefined)).toBeNull();
  });
});

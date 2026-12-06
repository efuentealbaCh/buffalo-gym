import { describe, expect, it } from 'vitest';
import { CURRENT_LEGAL_VERSIONS, LEGAL_DOCUMENT_IDS, LEGAL_VERSION_MAX_LENGTH, legalVersionSchema } from './legal.ts';

describe('legal', () => {
  it('la versión vigente es el borrador 1.0-borrador (docs/legal)', () => {
    expect(CURRENT_LEGAL_VERSIONS).toEqual({ terms: '1.0-borrador', privacy: '1.0-borrador' });
  });

  it('los documentos legales tienen sus ids', () => {
    expect(LEGAL_DOCUMENT_IDS).toEqual(['terms', 'privacy', 'age-declaration', 'sharing-consent']);
  });

  it('la versión cumple el CHECK de la base (1 a 20 caracteres)', () => {
    expect(LEGAL_VERSION_MAX_LENGTH).toBe(20);
    expect(legalVersionSchema.safeParse(CURRENT_LEGAL_VERSIONS.terms).success).toBe(true);
    expect(legalVersionSchema.safeParse('').success).toBe(false);
    expect(legalVersionSchema.safeParse('x'.repeat(21)).success).toBe(false);
  });
});

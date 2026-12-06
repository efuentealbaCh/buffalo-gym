/**
 * Versión vigente de los textos legales (`docs/legal/`). Es un borrador sin revisión humana:
 * no se muestra a una persona real hasta que `legal` y una persona lo aprueben (CA-85).
 */
import { z } from 'zod';

export const LEGAL_VERSION_MAX_LENGTH = 20; // CHECK de legal_acceptances.version
export const legalVersionSchema = z.string().min(1).max(LEGAL_VERSION_MAX_LENGTH);

export const CURRENT_LEGAL_VERSIONS = {
  terms: '1.0-borrador',
  privacy: '1.0-borrador',
} as const;

/** Ids de documento de `docs/legal/README.md`. Solo `terms` y `privacy` se aceptan con versión. */
export const LEGAL_DOCUMENT_IDS = ['terms', 'privacy', 'age-declaration', 'sharing-consent'] as const;
export type LegalDocumentId = (typeof LEGAL_DOCUMENT_IDS)[number];

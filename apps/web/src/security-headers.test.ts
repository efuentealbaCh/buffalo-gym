import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseHeadersFile, previewSecurityHeaders } from '../security-headers.ts';

describe('cabeceras de seguridad', () => {
  it('parsea el bloque /* de public/_headers', () => {
    const parsed = parseHeadersFile('# c\n/*\n  A: uno\n  B: dos: tres\n\n/assets/*\n  C: x\n');
    expect(parsed).toEqual({ A: 'uno', B: 'dos: tres' });
  });

  it('vite preview/E2E sirve exactamente la CSP de producción (_headers)', () => {
    const file = readFileSync(path.join(process.cwd(), 'public/_headers'), 'utf8');
    const csp = /Content-Security-Policy: (.+)/.exec(file)?.[1];
    expect(csp).toBeTruthy();
    expect(previewSecurityHeaders()['Content-Security-Policy']).toBe(csp);
  });

  it('la CSP no abre nada más allá de self y no usa unsafe-*', () => {
    const csp = previewSecurityHeaders()['Content-Security-Policy'] ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toMatch(/unsafe-|\*|https?:/);
  });
});

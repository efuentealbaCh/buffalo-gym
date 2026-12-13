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

  it('la CSP restringe los envíos de formularios al propio origen', () => {
    const csp = previewSecurityHeaders()['Content-Security-Policy'] ?? '';
    expect(csp).toContain("form-action 'self'");
  });

  it('desactiva las funciones del navegador que la app no usa (Permissions-Policy)', () => {
    const policy = previewSecurityHeaders()['Permissions-Policy'] ?? '';
    for (const feature of ['camera', 'microphone', 'geolocation', 'payment', 'usb']) expect(policy).toContain(`${feature}=()`);
    expect(policy).not.toMatch(/=\*|=\(\*\)/);
  });

  it('aísla el contexto de navegación (Cross-Origin-Opener-Policy: same-origin)', () => {
    expect(previewSecurityHeaders()['Cross-Origin-Opener-Policy']).toBe('same-origin');
  });

  // ADR 0015 D4: «Ver ejecución» sirve los medios del mismo origen; la CSP no cambia y no hay embeds de terceros.
  it('la CSP no permite frames ni medios de terceros (sin frame-src, sin media-src con hosts ni https:)', () => {
    const csp = previewSecurityHeaders()['Content-Security-Policy'] ?? '';
    expect(csp).not.toContain('frame-src');
    expect(csp).not.toMatch(/media-src[^;]*(https?:|\*)/);
    expect(csp).not.toContain('https:');
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('Referrer-Policy sigue en no-referrer', () => {
    expect(previewSecurityHeaders()['Referrer-Policy']).toBe('no-referrer');
  });

  it('_headers no envía x-bg-sw-store: si llegara, el service worker guardaría clips sin pasar por el tope de la app', () => {
    const file = readFileSync(path.join(process.cwd(), 'public/_headers'), 'utf8');
    expect(file.toLowerCase()).not.toContain('x-bg-sw-store');
  });
});

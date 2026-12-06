/** Datos ficticios para las pruebas de esquemas (no se exporta desde el paquete). */
export const ID_1 = '3f2b8c1e-5a4d-4e6f-8a9b-1c2d3e4f5a6b';
export const ID_2 = '9b1d4a7c-2e3f-4c5d-9a8b-7c6d5e4f3a2b';
export const ID_3 = 'c4d5e6f7-1a2b-4c3d-8e9f-0a1b2c3d4e5f';
export const NOW = '2026-12-06T21:14:03.120Z';

export const device = { formFactor: 'phone', os: 'android', osMajor: 15, appMode: 'installed_pwa' } as const;
export const legal = {
  acceptTerms: true,
  acceptPrivacy: true,
  adult: true,
  termsVersion: '1.0-borrador',
  privacyVersion: '1.0-borrador',
} as const;
export const user = {
  id: ID_1,
  username: 'ana',
  displayName: 'Ana',
  role: 'owner',
  mustChangePassword: false,
} as const;

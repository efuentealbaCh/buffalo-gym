import { describe, expect, it } from 'vitest';
import { deviceListResponseSchema, deviceSchema, patchDeviceRequestSchema, patchDeviceResponseSchema } from './devices.ts';
import { ID_1, NOW } from './fixtures.ts';

const row = {
  id: ID_1,
  name: 'Mi teléfono',
  formFactor: 'phone',
  os: 'android',
  osMajor: 15,
  appMode: 'installed_pwa',
  userCorrected: false,
  lastSeenAt: NOW,
  lastPushAt: null,
  lastPullAt: NOW,
  pendingCount: 0,
  hasSession: true,
  current: true,
};

describe('dispositivos (ADR 0011)', () => {
  it('GET /devices: lista con campos nulos permitidos', () => {
    expect(deviceListResponseSchema.safeParse([row, { ...row, osMajor: null }]).success).toBe(true);
    expect(deviceSchema.safeParse({ ...row, pendingCount: -1 }).success).toBe(false);
    expect(deviceSchema.safeParse({ ...row, current: undefined }).success).toBe(false);
  });

  it('PATCH /devices/:id: al menos un campo, valores válidos', () => {
    expect(patchDeviceRequestSchema.safeParse({}).success).toBe(false);
    expect(patchDeviceRequestSchema.safeParse({ name: 'Tablet' }).success).toBe(true);
    expect(patchDeviceRequestSchema.safeParse({ appMode: 'browser' }).success).toBe(true);
    expect(patchDeviceRequestSchema.safeParse({ os: 'ipados', osMajor: 18 }).success).toBe(true);
    expect(patchDeviceRequestSchema.safeParse({ name: '' }).success).toBe(false);
    expect(patchDeviceRequestSchema.safeParse({ formFactor: 'watch' }).success).toBe(false);
    expect(patchDeviceResponseSchema.safeParse({ device: row }).success).toBe(true);
  });
});

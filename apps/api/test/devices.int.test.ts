import { deviceListResponseSchema, patchDeviceResponseSchema } from '@app/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  Client,
  DEVICE,
  freshDb,
  memberClient,
  ownerClient,
  startApp,
  startPostgres,
  stopPostgres,
  type PgHarness,
  type TestApp,
} from './auth.helpers.ts';

let pg: PgHarness;
let app: TestApp;
let owner: Client;

beforeAll(async () => {
  pg = await startPostgres();
}, 120_000);
afterAll(() => stopPostgres(pg));

beforeEach(async () => {
  app = await startApp(await freshDb(pg));
  owner = await ownerClient(app);
});
afterEach(() => app.close());

/** Un segundo dispositivo de la misma persona (otra sesion). */
async function secondDevice(username = 'dueno', device: Record<string, unknown> = { formFactor: 'tablet', os: 'ipados', appMode: 'installed_pwa' }) {
  const other = new Client(app);
  const res = await other.login(username, undefined, device);
  expect(res.status).toBe(200);
  return { client: other, deviceId: res.body.deviceId as string };
}

describe('GET /devices (CA-71)', () => {
  it('exige sesion', async () => {
    const res = await new Client(app).get('/devices');
    expect(res.status).toBe(401);
  });

  it('lista los dispositivos propios con el actual marcado, y cumple el contrato', async () => {
    const { deviceId } = await secondDevice();
    const res = await owner.get('/devices');
    expect(res.status).toBe(200);
    const list = deviceListResponseSchema.parse(res.body);
    expect(list).toHaveLength(2);
    const current = list.find((d) => d.current);
    expect(current).toMatchObject({ formFactor: 'phone', os: 'android', appMode: 'browser', hasSession: true, pendingCount: 0 });
    expect(list.find((d) => d.id === deviceId)).toMatchObject({ current: false, os: 'ipados', hasSession: true });
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('un dispositivo sin sesion vigente sale con hasSession=false', async () => {
    const { deviceId } = await secondDevice();
    await app.sql`DELETE FROM auth_sessions WHERE device_id = ${deviceId}`;
    const list = (await owner.get('/devices')).body as { id: string; hasSession: boolean }[];
    expect(list.find((d) => d.id === deviceId)?.hasSession).toBe(false);
    // Una sesion vencida tampoco cuenta.
    const again = await secondDevice();
    await app.sql`UPDATE auth_sessions SET expires_at = ${new Date(app.clock.now.getTime() - 1000)} WHERE device_id = ${again.deviceId}`;
    const list2 = (await owner.get('/devices')).body as { id: string; hasSession: boolean }[];
    expect(list2.find((d) => d.id === again.deviceId)?.hasSession).toBe(false);
  });

  it('nunca lista dispositivos de otra persona', async () => {
    await memberClient(app, owner);
    const list = (await owner.get('/devices')).body as unknown[];
    expect(list).toHaveLength(1);
  });
});

describe('PATCH /devices/:id (CA-70)', () => {
  it('corregir nombre, tipo o sistema marca userCorrected y devuelve el dispositivo', async () => {
    const { deviceId } = await secondDevice('dueno', { formFactor: 'desktop', os: 'macos', appMode: 'browser' });
    const res = await owner.patch(`/devices/${deviceId}`, { name: 'iPad de casa', formFactor: 'tablet', os: 'ipados', osMajor: 18 });
    expect(res.status).toBe(200);
    const { device } = patchDeviceResponseSchema.parse(res.body);
    expect(device).toMatchObject({ id: deviceId, name: 'iPad de casa', formFactor: 'tablet', os: 'ipados', osMajor: 18, userCorrected: true });
  });

  it('cambiar solo appMode no marca userCorrected', async () => {
    const { deviceId } = await secondDevice();
    const res = await owner.patch(`/devices/${deviceId}`, { appMode: 'browser' });
    expect(res.status).toBe(200);
    expect(res.body.device).toMatchObject({ appMode: 'browser', userCorrected: false });
  });

  it('una correccion manual sobrevive al reingreso del mismo dispositivo (el cliente deja de sobrescribirla)', async () => {
    const { client, deviceId } = await secondDevice('dueno', { formFactor: 'desktop', os: 'macos', appMode: 'browser' });
    await owner.patch(`/devices/${deviceId}`, { formFactor: 'tablet', os: 'ipados' });
    const res = await client.login('dueno', undefined, { id: deviceId, formFactor: 'desktop', os: 'macos', appMode: 'installed_pwa' });
    expect(res.status).toBe(200);
    const [row] = await app.sql`SELECT form_factor, os, app_mode FROM devices WHERE id = ${deviceId}`;
    expect(row).toMatchObject({ form_factor: 'tablet', os: 'ipados', app_mode: 'installed_pwa' });
  });

  it('rechaza un cuerpo vacio, campos invalidos y ids mal formados', async () => {
    const { deviceId } = await secondDevice();
    const empty = await owner.patch(`/devices/${deviceId}`, {});
    expect(empty.status).toBe(400);
    expect(empty.body.error.code).toBe('VALIDATION_FAILED');
    expect((await owner.patch(`/devices/${deviceId}`, { os: 'beos' })).status).toBe(400);
    expect((await owner.patch(`/devices/${deviceId}`, { name: 'x'.repeat(41) })).status).toBe(400);
    expect((await owner.patch('/devices/no-es-uuid', { name: 'a' })).status).toBe(400);
  });

  it('un dispositivo ajeno o inexistente responde NOT_FOUND y no cambia nada', async () => {
    const member = await memberClient(app, owner);
    const memberDevice = (await member.get('/devices')).body[0].id as string;
    const res = await owner.patch(`/devices/${memberDevice}`, { name: 'robado' });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    const [row] = await app.sql`SELECT name, user_corrected FROM devices WHERE id = ${memberDevice}`;
    expect(row?.name).not.toBe('robado');
    expect(row?.user_corrected).toBe(false);
    expect((await owner.patch('/devices/3f2b8c1e-5a4d-4e6f-8a9b-1c2d3e4f5a6b', { name: 'a' })).status).toBe(404);
  });
});

describe('DELETE /devices/:id (RD-02)', () => {
  it('borra el dispositivo y su sesion; ese equipo queda sin sesion', async () => {
    const { client, deviceId } = await secondDevice();
    const res = await owner.delete(`/devices/${deviceId}`);
    expect(res.status).toBe(204);
    expect(await app.sql`SELECT 1 FROM devices WHERE id = ${deviceId}`).toHaveLength(0);
    expect(await app.sql`SELECT 1 FROM auth_sessions WHERE device_id = ${deviceId}`).toHaveLength(0);
    expect((await client.get('/me')).status).toBe(401);
    expect((await owner.get('/me')).status).toBe(200);
  });

  it('el dispositivo actual no se puede quitar: 409 CANNOT_REMOVE_CURRENT_DEVICE', async () => {
    const current = (await owner.get('/me')).body.deviceId as string;
    const res = await owner.delete(`/devices/${current}`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CANNOT_REMOVE_CURRENT_DEVICE');
    expect(await app.sql`SELECT 1 FROM devices WHERE id = ${current}`).toHaveLength(1);
  });

  it('uno ajeno o inexistente es NOT_FOUND y no se toca', async () => {
    const member = await memberClient(app, owner);
    const memberDevice = (await member.get('/devices')).body[0].id as string;
    const res = await owner.delete(`/devices/${memberDevice}`);
    expect(res.status).toBe(404);
    expect(await app.sql`SELECT 1 FROM devices WHERE id = ${memberDevice}`).toHaveLength(1);
    expect((await member.get('/me')).status).toBe(200);
    expect((await owner.delete('/devices/3f2b8c1e-5a4d-4e6f-8a9b-1c2d3e4f5a6b')).status).toBe(404);
  });
});

describe('DEVICE_LIMIT_REACHED al ingresar con el tope de dispositivos', () => {
  it('con deviceLimit 2 y ambos con sesion, el ingreso del tercero es 409 y quitar uno desde Mis dispositivos lo libera', async () => {
    await app.close();
    app = await startApp(await freshDb(pg), { deviceLimit: 2 });
    owner = await ownerClient(app);
    const { deviceId } = await secondDevice();
    const blocked = await new Client(app).login('dueno', undefined, { ...DEVICE, formFactor: 'desktop' });
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('DEVICE_LIMIT_REACHED');
    // El rechazo no deja rastro: siguen exactamente los 2 dispositivos del tope y ninguna sesion del tercero.
    expect(await app.sql`SELECT 1 FROM devices`).toHaveLength(2);
    expect(await app.sql`SELECT 1 FROM auth_sessions`).toHaveLength(2);
    expect((await owner.delete(`/devices/${deviceId}`)).status).toBe(204);
    expect((await new Client(app).login('dueno', undefined, { ...DEVICE, formFactor: 'desktop' })).status).toBe(200);
  });
});

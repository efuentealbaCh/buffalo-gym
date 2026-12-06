import type { Device, PatchDeviceRequest } from '@app/shared';
import type { AccountDeps } from '../../auth/deps.ts';
import { ApiError } from '../../auth/errors.ts';

interface DeviceRow {
  id: string;
  name: string;
  form_factor: Device['formFactor'];
  os: Device['os'];
  os_major: number | null;
  app_mode: Device['appMode'];
  user_corrected: boolean;
  last_seen_at: Date;
  last_push_at: Date | null;
  last_pull_at: Date | null;
  pending_count: number;
  has_session: boolean;
}

function toDevice(row: DeviceRow, currentDeviceId: string): Device {
  return {
    id: row.id,
    name: row.name,
    formFactor: row.form_factor,
    os: row.os,
    osMajor: row.os_major,
    appMode: row.app_mode,
    userCorrected: row.user_corrected,
    lastSeenAt: row.last_seen_at.toISOString(),
    lastPushAt: row.last_push_at?.toISOString() ?? null,
    lastPullAt: row.last_pull_at?.toISOString() ?? null,
    pendingCount: row.pending_count,
    hasSession: row.has_session,
    current: row.id === currentDeviceId,
  };
}

/** `has_session`: el dispositivo tiene una sesion que no ha caducado (ADR 0011). */
async function selectDevices(deps: AccountDeps, userId: string, onlyId?: string): Promise<DeviceRow[]> {
  const now = deps.now();
  return deps.sql<DeviceRow[]>`
    SELECT d.id, d.name, d.form_factor, d.os, d.os_major, d.app_mode, d.user_corrected,
           d.last_seen_at, d.last_push_at, d.last_pull_at, d.pending_count,
           EXISTS (SELECT 1 FROM auth_sessions s WHERE s.device_id = d.id AND s.expires_at > ${now}) AS has_session
    FROM devices d
    WHERE d.user_id = ${userId} ${onlyId === undefined ? deps.sql`` : deps.sql`AND d.id = ${onlyId}`}
    ORDER BY d.created_at ASC, d.id ASC`;
}

/** `GET /devices` (CA-71): solo los dispositivos de la persona. */
export async function listDevices(deps: AccountDeps, userId: string, currentDeviceId: string): Promise<Device[]> {
  return (await selectDevices(deps, userId)).map((row) => toDevice(row, currentDeviceId));
}

/**
 * `PATCH /devices/:id` (CA-70). Cambiar algo distinto de `appMode` marca `user_corrected`: desde
 * entonces el cliente deja de sobrescribir esos campos con lo detectado. Uno ajeno es NOT_FOUND.
 */
export async function patchDevice(
  deps: AccountDeps,
  userId: string,
  currentDeviceId: string,
  id: string,
  patch: PatchDeviceRequest,
): Promise<Device> {
  const corrects = patch.name !== undefined || patch.formFactor !== undefined || patch.os !== undefined || patch.osMajor !== undefined;
  const updated = await deps.sql<{ id: string }[]>`
    UPDATE devices SET
      name        = COALESCE(${patch.name ?? null}, name),
      form_factor = COALESCE(${patch.formFactor ?? null}, form_factor),
      os          = COALESCE(${patch.os ?? null}, os),
      os_major    = COALESCE(${patch.osMajor ?? null}, os_major),
      app_mode    = COALESCE(${patch.appMode ?? null}, app_mode),
      user_corrected = user_corrected OR ${corrects}
    WHERE id = ${id} AND user_id = ${userId}
    RETURNING id`;
  if (updated.length === 0) throw new ApiError('NOT_FOUND');
  const [row] = await selectDevices(deps, userId, id);
  if (!row) throw new ApiError('NOT_FOUND');
  return toDevice(row, currentDeviceId);
}

/**
 * `DELETE /devices/:id` (RD-02): borra el dispositivo y su sesion (cascada). Ese equipo vera
 * «sesion caducada» y conserva sus pendientes; no se borra nada a distancia. El actual no se quita.
 */
export async function removeDevice(deps: AccountDeps, userId: string, currentDeviceId: string, id: string): Promise<void> {
  if (id === currentDeviceId) {
    const own = await deps.sql`SELECT 1 FROM devices WHERE id = ${id} AND user_id = ${userId}`;
    if (own.length > 0) throw new ApiError('CANNOT_REMOVE_CURRENT_DEVICE');
  }
  const deleted = await deps.sql`DELETE FROM devices WHERE id = ${id} AND user_id = ${userId} RETURNING id`;
  if (deleted.length === 0) throw new ApiError('NOT_FOUND');
}

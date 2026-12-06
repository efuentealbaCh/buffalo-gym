import type { DeviceInput } from '@app/shared';
import type { Queryable } from './queryable.ts';
import { ApiError } from './errors.ts';

const OS_LABEL: Record<DeviceInput['os'], string> = {
  android: 'Android',
  ios: 'iPhone',
  ipados: 'iPad',
  windows: 'Windows',
  macos: 'Mac',
  linux: 'Linux',
  chromeos: 'ChromeOS',
  other: 'Dispositivo',
};
const FORM_LABEL: Record<DeviceInput['formFactor'], string> = {
  phone: 'teléfono',
  tablet: 'tablet',
  desktop: 'computador',
  unknown: '',
};

/** Nombre por defecto cuando el cliente no manda uno: «Android · teléfono». */
export function defaultDeviceName(input: DeviceInput): string {
  const form = FORM_LABEL[input.formFactor];
  return (form ? `${OS_LABEL[input.os]} · ${form}` : OS_LABEL[input.os]).slice(0, 40);
}

/**
 * Alta o reutilizacion del dispositivo al ingresar (ADR 0011). Va dentro de la transaccion del
 * ingreso. Un `id` que no es de esta persona se ignora y se crea uno nuevo. Si la persona ya
 * tiene `limit` dispositivos, se borran primero los que no tienen sesion vigente, del mas
 * antiguo al mas reciente; si no basta, `DEVICE_LIMIT_REACHED`.
 */
export async function registerDevice(
  tx: Queryable,
  input: { userId: string; device: DeviceInput; now: Date; limit: number },
): Promise<string> {
  const { userId, device, now, limit } = input;
  // Serializa los ingresos simultaneos de la misma persona para que el tope no se pase.
  await tx`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;

  if (device.id) {
    const existing = await tx<{ id: string; user_corrected: boolean }[]>`
      SELECT id, user_corrected FROM devices WHERE id = ${device.id} AND user_id = ${userId}`;
    const found = existing[0];
    if (found) {
      if (found.user_corrected) {
        // La correccion manual manda (CA-70): solo `appMode` se sigue actualizando solo.
        await tx`UPDATE devices SET app_mode = ${device.appMode}, last_seen_at = ${now} WHERE id = ${found.id}`;
      } else {
        await tx`
          UPDATE devices
          SET name = ${device.name ?? defaultDeviceName(device)}, form_factor = ${device.formFactor}, os = ${device.os},
              os_major = ${device.osMajor ?? null}, app_mode = ${device.appMode}, last_seen_at = ${now}
          WHERE id = ${found.id}`;
      }
      return found.id;
    }
  }

  const [counted] = await tx<{ total: number }[]>`SELECT count(*)::int AS total FROM devices WHERE user_id = ${userId}`;
  const total = counted?.total ?? 0;
  if (total >= limit) {
    const excess = total - limit + 1;
    await tx`
      DELETE FROM devices WHERE id IN (
        SELECT d.id FROM devices d
        LEFT JOIN auth_sessions s ON s.device_id = d.id AND s.expires_at > ${now}
        WHERE d.user_id = ${userId} AND s.id IS NULL
        ORDER BY d.last_seen_at ASC
        LIMIT ${excess})`;
    const [left] = await tx<{ remaining: number }[]>`SELECT count(*)::int AS remaining FROM devices WHERE user_id = ${userId}`;
    if ((left?.remaining ?? 0) >= limit) throw new ApiError('DEVICE_LIMIT_REACHED');
  }

  const [created] = await tx<{ id: string }[]>`
    INSERT INTO devices (user_id, name, form_factor, os, os_major, app_mode, created_at, last_seen_at)
    VALUES (${userId}, ${device.name ?? defaultDeviceName(device)}, ${device.formFactor}, ${device.os},
            ${device.osMajor ?? null}, ${device.appMode}, ${now}, ${now})
    RETURNING id`;
  return (created as { id: string }).id;
}

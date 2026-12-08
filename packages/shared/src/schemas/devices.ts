/** Dispositivos (ADR 0011). */
import { z } from 'zod';
import { isoDateTimeSchema, textSchema, uuidSchema } from './common.ts';

export const formFactorSchema = z.enum(['phone', 'tablet', 'desktop', 'unknown']);
export const deviceOsSchema = z.enum(['android', 'ios', 'ipados', 'windows', 'macos', 'linux', 'chromeos', 'other']);
export const appModeSchema = z.enum(['browser', 'installed_pwa', 'desktop_app']);

const deviceNameSchema = textSchema.min(1).max(40);
const osMajorSchema = z.number().int().min(0).max(999);

/** `deviceInput` del contrato: lo que declara el cliente al ingresar o registrarse. */
export const deviceInputSchema = z.object({
  id: uuidSchema.optional(),
  name: deviceNameSchema.optional(),
  formFactor: formFactorSchema,
  os: deviceOsSchema,
  osMajor: osMajorSchema.optional(),
  appMode: appModeSchema,
});
export type DeviceInput = z.infer<typeof deviceInputSchema>;

/** Elemento de `GET /devices`. */
export const deviceSchema = z.object({
  id: uuidSchema,
  name: deviceNameSchema,
  formFactor: formFactorSchema,
  os: deviceOsSchema,
  osMajor: osMajorSchema.nullable(),
  appMode: appModeSchema,
  userCorrected: z.boolean(),
  lastSeenAt: isoDateTimeSchema,
  lastPushAt: isoDateTimeSchema.nullable(),
  lastPullAt: isoDateTimeSchema.nullable(),
  pendingCount: z.number().int().min(0),
  hasSession: z.boolean(),
  current: z.boolean(),
});
export type Device = z.infer<typeof deviceSchema>;

export const deviceListResponseSchema = z.array(deviceSchema);

/** `PATCH /devices/:id`: al menos un campo. */
export const patchDeviceRequestSchema = z
  .object({
    name: deviceNameSchema.optional(),
    formFactor: formFactorSchema.optional(),
    os: deviceOsSchema.optional(),
    osMajor: osMajorSchema.optional(),
    appMode: appModeSchema.optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: 'Indica al menos un campo',
  });
export type PatchDeviceRequest = z.infer<typeof patchDeviceRequestSchema>;

export const patchDeviceResponseSchema = z.object({ device: deviceSchema });

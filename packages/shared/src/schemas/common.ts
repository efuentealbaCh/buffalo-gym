/** Piezas de esquema compartidas por las rutas del contrato (docs/architecture.md, «Contrato de API»). */
import { z } from 'zod';
import { isValidWeight } from '../domain/units.ts';

export const uuidSchema = z.uuid();
/** Instante ISO 8601 en UTC, por ejemplo `2026-12-06T21:14:03.120Z`. */
export const isoDateTimeSchema = z.iso.datetime();
/** Fecha local `aaaa-mm-dd`. */
export const isoDateSchema = z.iso.date();

/** Parámetro de ruta `:id`. */
export const idParamsSchema = z.object({ id: uuidSchema });

export const userRoleSchema = z.enum(['owner', 'member']);
export const userStatusSchema = z.enum(['active', 'disabled']);

/** 3 a 30 caracteres `[a-z0-9._-]`; no distingue mayúsculas y se guarda en minúsculas. */
export const usernameSchema = z
  .string()
  .min(3)
  .max(30)
  .regex(/^[A-Za-z0-9._-]+$/) // sin /iu: el plegado de mayúsculas aceptaba ſ y K (signo Kelvin)
  .transform((value) => value.toLowerCase());
/** Texto libre que llega a la base: Postgres no admite el byte nulo (daría 500 en vez de 400). */
export const textSchema = z.string().refine((value) => !value.includes('\u0000'), { message: 'Carácter no permitido' });
export const displayNameSchema = textSchema.min(1).max(40);
/** Contraseña nueva: 10 a 128 caracteres. */
export const passwordSchema = z.string().min(10).max(128);
/** Contraseña que se verifica contra la guardada: sin largo mínimo, para no revelar reglas. */
export const currentPasswordSchema = z.string().min(1).max(128);

export const weightUnitSchema = z.enum(['kg', 'lb']);

/** `{amount, unit}`: mayor que 0, decimales por unidad (2 kg, 1 lb) y tope (CA-66). El servidor nunca recibe kg calculados. */
export const weightSchema = z
  .object({ amount: z.number(), unit: weightUnitSchema })
  .refine(isValidWeight, { message: 'Peso inválido: decimales, rango o tope por unidad' });

/** Límites por usuario (CA-48). */
export const userLimitsSchema = z.object({
  customExercises: z.number().int().positive(),
  routines: z.number().int().positive(),
  noteChars: z.number().int().positive(),
});

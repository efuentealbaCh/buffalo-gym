import { z } from 'zod';

/** Respuesta de GET /api/healthz (no toca la base). */
export const healthzResponseSchema = z.object({ status: z.literal('ok') });
export type HealthzResponse = z.infer<typeof healthzResponseSchema>;

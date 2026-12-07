/** Conexiones, permisos y comparación (ADR 0009). Todas las respuestas van con `no-store`. */
import { z } from 'zod';
import { recordSummarySchema } from '../domain/records.ts';
import { trackingTypeSchema } from '../taxonomy.ts';
import { displayNameSchema, isoDateSchema, isoDateTimeSchema, usernameSchema, uuidSchema } from './common.ts';

export const MAX_HIDDEN_EXERCISES = 300;
export const SHARE_CATEGORIES = ['records', 'consistency'] as const;
export const shareCategorySchema = z.enum(SHARE_CATEGORIES);
export type ShareCategory = z.infer<typeof shareCategorySchema>;

export const connectionStatusSchema = z.enum(['pending_incoming', 'pending_outgoing', 'active']);

/** Lo que yo concedo; reemplaza el estado completo. */
export const putSharingRequestSchema = z.object({
  records: z.boolean(),
  consistency: z.boolean(),
  hiddenExerciseIds: z.array(uuidSchema).max(MAX_HIDDEN_EXERCISES),
});
export type PutSharingRequest = z.infer<typeof putSharingRequestSchema>;
export const putSharingResponseSchema = z.object({ mine: putSharingRequestSchema });

/** Lo que la otra persona me concede: nunca revela sus ejercicios ocultos. */
const theirsSchema = z.object({ records: z.boolean(), consistency: z.boolean() });

export const connectionSchema = z
  .object({
    id: uuidSchema,
    peer: z.object({ id: uuidSchema, displayName: displayNameSchema }),
    status: connectionStatusSchema,
    createdAt: isoDateTimeSchema,
    acceptedAt: isoDateTimeSchema.optional(),
    mine: putSharingRequestSchema.optional(),
    theirs: theirsSchema.optional(),
  })
  .refine((c) =>
      c.status === 'active' ? c.mine !== undefined && c.theirs !== undefined : c.mine === undefined && c.theirs === undefined, {
    message: '`mine` y `theirs` aparecen solo si la conexión está activa',
    path: ['status'],
  });
export type Connection = z.infer<typeof connectionSchema>;

export const connectionNoticeSchema = z.object({
  id: z.number().int().positive(),
  kind: z.literal('connection_ended'),
  /** `null` si la otra persona borró su cuenta. */
  peerDisplayName: z.string().nullable(),
  at: isoDateTimeSchema,
});

export const connectionListResponseSchema = z.object({
  connections: z.array(connectionSchema),
  notices: z.array(connectionNoticeSchema),
});
export type ConnectionListResponse = z.infer<typeof connectionListResponseSchema>;

/** Se conecta por nombre de usuario exacto, sin directorio (AQ-01). */
export const createConnectionRequestSchema = z.object({ username: usernameSchema });
export const connectionResponseSchema = z.object({ connection: connectionSchema });

export const ackNoticesRequestSchema = z.object({ ids: z.array(z.number().int().positive()).max(100) });

/** `GET /compare/:connectionId/exercises/:exerciseId`. El récord ajeno va sin fechas (AQ-03). */
export const compareExerciseResponseSchema = z.object({
  exerciseId: uuidSchema,
  trackingType: trackingTypeSchema,
  me: recordSummarySchema.nullable(),
  peer: z
    .object({ shared: z.boolean(), record: recordSummarySchema.nullable() })
    .refine((peer) => peer.shared || peer.record === null, { message: 'Sin permiso no hay récord ajeno' }),
});
export type CompareExerciseResponse = z.infer<typeof compareExerciseResponseSchema>;

export const compareParamsSchema = z.object({ connectionId: uuidSchema, exerciseId: uuidSchema });
export const compareConsistencyParamsSchema = z.object({ connectionId: uuidSchema });

/** 4 semanas de lunes a domingo en America/Santiago. */
export const compareConsistencyResponseSchema = z.object({
  weeks: z
    .array(
      z.object({
        weekStart: isoDateSchema,
        me: z.number().int().min(0),
        peer: z.number().int().min(0).nullable(),
      }),
    )
    .length(4),
  peerShared: z.boolean(),
});
export type CompareConsistencyResponse = z.infer<typeof compareConsistencyResponseSchema>;

export const shareEventSchema = z.enum([
  'connection_requested',
  'connection_accepted',
  'connection_declined',
  'connection_cancelled',
  'connection_revoked',
  'connection_ended',
  'grant_added',
  'grant_removed',
  'exercise_hidden',
  'exercise_shown',
]);

/** `GET /me/sharing-log` (CA-59). `counterpart` es null si esa persona borró su cuenta. */
export const sharingLogResponseSchema = z.array(
  z.object({
    event: shareEventSchema,
    category: shareCategorySchema.optional(),
    exerciseId: uuidSchema.optional(),
    counterpart: z.object({ displayName: z.string() }).nullable(),
    at: isoDateTimeSchema,
  }),
);

/** Sincronización (ADR 0006): `POST /sync/push` y `GET /sync/pull`. */
import { z } from 'zod';
import { syncRejectCodeSchema } from '../errors.ts';
import { ENTITY_DATA_SCHEMAS, syncEntitySchema, type SyncEntity } from './entities.ts';
import { isoDateTimeSchema, uuidSchema } from './common.ts';

export const MAX_PUSH_MUTATIONS = 500;
export const MAX_PUSH_BYTES = 1_000_000;
export const DEFAULT_PULL_LIMIT = 500;
export const MAX_PULL_LIMIT = 1000;

export const mutationOpSchema = z.enum(['upsert', 'delete']);

/**
 * Sobre de una mutación. `data` no se valida aquí: una mutación inválida se rechaza sola
 * (`VALIDATION_FAILED`) sin tumbar el lote; se valida con `validateMutation`.
 */
export const mutationEnvelopeSchema = z.object({
  mutationId: uuidSchema,
  entity: syncEntitySchema,
  op: mutationOpSchema,
  /** exercisePref: `exerciseId`; userSettings: el `userId`. */
  id: uuidSchema,
  clientUpdatedAt: isoDateTimeSchema,
  data: z.unknown().optional(),
});
export type MutationEnvelope = z.infer<typeof mutationEnvelopeSchema>;

export const pushRequestSchema = z.object({ mutations: z.array(mutationEnvelopeSchema).max(MAX_PUSH_MUTATIONS) });
export type PushRequest = z.infer<typeof pushRequestSchema>;

export type ValidatedMutation =
  | { mutationId: string; entity: SyncEntity; op: 'delete'; id: string; clientUpdatedAt: string }
  | { mutationId: string; entity: SyncEntity; op: 'upsert'; id: string; clientUpdatedAt: string; data: Record<string, unknown> };

/** Id de sincronización que debe llevar `data` (userSettings no lo lleva: es el `userId` de la sesión). */
function dataIdField(entity: SyncEntity): 'id' | 'exerciseId' | null {
  if (entity === 'userSettings') return null;
  return entity === 'exercisePref' ? 'exerciseId' : 'id';
}

/** Entidades de una fila por clave natural que no se borran: «quitar» es un upsert con valores por defecto. */
const NON_DELETABLE: ReadonlySet<SyncEntity> = new Set<SyncEntity>(['exercisePref', 'userSettings']);

/** Valida `data` según la entidad y que su id coincida con el de la mutación. Un delete ignora `data`; exercisePref y userSettings no admiten delete. */
export function validateMutation(
  mutation: MutationEnvelope,
): { ok: true; mutation: ValidatedMutation } | { ok: false; fieldErrors: string[] } {
  const { data: _data, ...head } = mutation;
  if (mutation.op === 'delete') {
    if (NON_DELETABLE.has(mutation.entity)) return { ok: false, fieldErrors: ['op'] };
    return { ok: true, mutation: { ...head, op: 'delete' } };
  }
  const parsed = ENTITY_DATA_SCHEMAS[mutation.entity].safeParse(mutation.data);
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.issues.map((issue) => issue.path.join('.') || 'data') };
  const data = parsed.data as Record<string, unknown>;
  const field = dataIdField(mutation.entity);
  if (field !== null && data[field] !== mutation.id) return { ok: false, fieldErrors: [`data.${field}`] };
  return { ok: true, mutation: { ...head, op: 'upsert', data } };
}

export const mutationStatusSchema = z.enum(['applied', 'duplicate', 'stale', 'rejected']);

export const mutationResultSchema = z
  .object({
    mutationId: uuidSchema,
    status: mutationStatusSchema,
    /** Solo con `rejected`. */
    code: syncRejectCodeSchema.optional(),
    /** Por ejemplo `{limit: "customExercises", max: 200}` con `LIMIT_EXCEEDED`. */
    details: z.record(z.string(), z.unknown()).optional(),
  })
  .refine((result) => (result.status === 'rejected') === (result.code !== undefined), {
    message: '`code` va solo con status rejected, y siempre con él',
    path: ['code'],
  });
export type MutationResult = z.infer<typeof mutationResultSchema>;

export const pushResponseSchema = z.object({ results: z.array(mutationResultSchema) });
export type PushResponse = z.infer<typeof pushResponseSchema>;

const countSchema = z.coerce.number().int().min(0);
/** Tope realista de mutaciones pendientes de un dispositivo; evita valores que desbordan el `int` de la base. */
export const MAX_PENDING_COUNT = 100_000;

/** Query string de `GET /sync/pull`. */
export const pullQuerySchema = z.object({
  cursor: countSchema.default(0),
  limit: z.coerce.number().int().min(1).max(MAX_PULL_LIMIT).default(DEFAULT_PULL_LIMIT),
  /** Mutaciones pendientes del dispositivo (para `pending_count`). */
  pending: countSchema.max(MAX_PENDING_COUNT).optional(),
});
export type PullQuery = z.infer<typeof pullQuerySchema>;

export const pullChangeSchema = z
  .object({
    entity: syncEntitySchema,
    id: uuidSchema,
    seq: z.number().int().positive(),
    deleted: z.boolean(),
    data: z.unknown().optional(),
  })
  .superRefine((change, ctx) => {
    if (change.deleted) return;
    const parsed = ENTITY_DATA_SCHEMAS[change.entity].safeParse(change.data);
    if (!parsed.success) ctx.addIssue({ code: 'custom', path: ['data'], message: 'Un cambio vivo lleva `data` válida' });
  });
export type PullChange = z.infer<typeof pullChangeSchema>;

export const pullResponseSchema = z.object({
  changes: z.array(pullChangeSchema),
  cursor: z.number().int().min(0),
  hasMore: z.boolean(),
  /** 0: aún no hay catálogo importado (el cliente no descarga nada). */
  catalogVersion: z.number().int().min(0),
});
export type PullResponse = z.infer<typeof pullResponseSchema>;

import type { Queryable } from '../auth/queryable.ts';

/**
 * Termina todas las conexiones de una persona al desactivarla o borrarla (ADR 0009, CA-55, CA-58).
 * Cada contraparte de una conexion activa recibe el aviso neutro `connection_ended`; el borrado en
 * cascada se lleva los permisos. Al borrar la cuenta, `counterpart_id` pasa solo a NULL (FK).
 */
export async function endConnections(tx: Queryable, userId: string): Promise<void> {
  await tx`
    INSERT INTO share_events (user_id, counterpart_id, event)
    SELECT CASE WHEN c.user_a = ${userId} THEN c.user_b ELSE c.user_a END, ${userId}, 'connection_ended'
    FROM connections c
    WHERE c.status = 'active' AND (c.user_a = ${userId} OR c.user_b = ${userId})`;
  await tx`DELETE FROM connections WHERE user_a = ${userId} OR user_b = ${userId}`;
}

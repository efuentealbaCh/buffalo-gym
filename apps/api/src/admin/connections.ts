import type { Queryable } from '../auth/queryable.ts';

/**
 * ORDEN DE CANDADOS ENTRE CUENTAS Y CONEXIONES (regla unica de la API; cualquier cambio la respeta).
 *
 * Cuentan tambien los candados implicitos: insertar en `connections` o `share_events` pide `FOR KEY SHARE`
 * sobre las filas de `users` que referencia (FK), y en `share_grants`/`share_hidden_exercises` sobre la
 * fila de `connections`. Borrar una fila de `users` es `FOR UPDATE` sobre ella y arrastra sus conexiones.
 *
 * 1. Terminar o traspasar cuentas: `lockAccountTermination` como PRIMERA sentencia de la transaccion.
 *    La toman desactivar, borrar (administracion), borrar la propia cuenta (`DELETE /me`) y traspasar el
 *    rol de dueno: son las unicas que bloquean una cuenta `FOR UPDATE` y despues esperan filas de OTRAS
 *    cuentas (las contrapartes via la FK de `share_events`, o la otra cuenta del traspaso). Al ir en fila
 *    india no pueden esperarse en ciclo entre si. Son operaciones raras: serializarlas no cuesta.
 * 2. Despues, las filas de `users`: la propia `FOR UPDATE` (terminar) o el par `ORDER BY id` en una sola
 *    sentencia (`FOR UPDATE` al traspasar, `FOR SHARE` en `modules/sharing`, sin filtrar por estado al
 *    revocar). Unica excepcion: `endConnections` pide `FOR KEY SHARE` sobre las contrapartes sin orden;
 *    es seguro porque, fuera de las del punto 1, quien tiene una fila de `users` en un modo que choca
 *    con `FOR KEY SHARE` (`FOR UPDATE`: restablecer clave, reactivar, dispositivos, invitaciones) bloquea
 *    una sola cuenta y no espera nada mas de `users`, `connections` ni `share_*`.
 *    `POST /sync/push` toma, tras su advisory por usuario, la propia fila `FOR KEY SHARE` antes de tocar
 *    ninguna otra: terminar la cuenta espera a que el push confirme (y un push posterior ve que ya no
 *    existe o esta desactivada). Pedida recien por la FK, con filas de sincronizacion ya bloqueadas, daba deadlock.
 * 3. Recien entonces `connections` (leer de nuevo tras el candado; `FOR NO KEY UPDATE`, `UPDATE` o
 *    `DELETE`) y al final `share_grants`, `share_hidden_exercises` y `share_events`, cuyas FK piden
 *    candados que la transaccion ya tiene por los pasos 2 y 3: no agregan esperas nuevas.
 *
 * Ninguna transaccion toma dos candados advisory distintos (registro, sincronizacion, catalogo,
 * migraciones y este), asi que entre ellos tampoco hay ciclos.
 */
const ACCOUNT_TERMINATION_LOCK = 'buffalo-gym:account-termination';

/** Paso 1 de la regla de arriba: serializa desactivar, borrar cuentas y traspasar el rol de dueno. */
export async function lockAccountTermination(tx: Queryable): Promise<void> {
  await tx`SELECT pg_advisory_xact_lock(hashtextextended(${ACCOUNT_TERMINATION_LOCK}, 0))`;
}

/**
 * Termina todas las conexiones de una persona al desactivarla o borrarla (ADR 0009, CA-55, CA-58).
 * Cada contraparte de una conexion activa recibe el aviso neutro `connection_ended`; el borrado en
 * cascada se lleva los permisos. Al borrar la cuenta, `counterpart_id` pasa solo a NULL (FK).
 * Exige que la transaccion ya tenga `lockAccountTermination` y la cuenta `FOR UPDATE` (ver arriba).
 */
export async function endConnections(tx: Queryable, userId: string): Promise<void> {
  await tx`
    INSERT INTO share_events (user_id, counterpart_id, event)
    SELECT CASE WHEN c.user_a = ${userId} THEN c.user_b ELSE c.user_a END, ${userId}, 'connection_ended'
    FROM connections c
    WHERE c.status = 'active' AND (c.user_a = ${userId} OR c.user_b = ${userId})`;
  await tx`DELETE FROM connections WHERE user_a = ${userId} OR user_b = ${userId}`;
}

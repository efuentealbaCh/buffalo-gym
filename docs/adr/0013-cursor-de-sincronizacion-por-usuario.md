# 0013. Cursor de sincronización por usuario (hallazgo S-04)

- Estado: **Propuesto.** El usuario autorizó el 2026-12-08 corregir S-04 con la migración aditiva `0003`, **solo en la base local** (nada se despliega). Este diseño necesita ✅arquitectura antes de implementarse.
- Fecha: 2026-12-08
- Revisa: [ADR 0006](0006-offline-first-y-sincronizacion.md) (pull, cursor y restauración). El resto del ADR 0006 sigue vigente.
- Entradas: hallazgo S-04 de la auditoría de seguridad; `apps/api/src/db/migrations/0001_init.sql`; `apps/api/src/modules/sync/{pull,push,entities}.ts`; `infra/scripts/restore.sh` (versión de `fix/infra-audit`, ya en `origin/develop`); `apps/web/src/sync/engine.ts`.

## Contexto

`seq`, la columna de las 7 tablas sincronizables, sale de la secuencia **global** `change_seq` (trigger `bg_touch_sync_row`). Cualquier miembro puede deducir la actividad de los demás por dos vías:

1. **Huecos entre sus propios `seq`.** Si el miembro escribe dos filas y entre ellas aparece un salto de 40, otras personas hicieron unos 40 cambios en ese intervalo. Con escrituras propias periódicas (o tocando su propia fila de ajustes), obtiene cuándo y cuánto escribe el resto.
2. **El reinicio del cursor como oráculo.** `effectiveCursor` (`pull.ts`) compara el `cursor` recibido con `change_seq`: si es mayor, lee desde 0. Probando cursores (búsqueda binaria), un miembro lee el valor global de la secuencia **sin escribir nada**.

Restricciones: migración aditiva en la transacción única del runner (checksum, sin `CONCURRENTLY`); el cliente ya adopta siempre el cursor devuelto (`engine.ts`), así que no debe cambiar; `fix/api-audit` (S-03, límites) y `fix/infra-audit` (`restore.sh`) se integran antes.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Contador por usuario en la tabla `user_sync_state`, incrementado por el mismo trigger con `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` (elegida)** | No se puede saltar: toda escritura en las 7 tablas recibe su `seq`, venga de la API, de una prueba o de un script de operación. El candado de la fila del contador serializa por usuario hasta el COMMIT (refuerza el advisory). Un savepoint revertido devuelve su incremento. Cero cambios en `entities.ts` | Una fila más actualizada por cada escritura (≤ 100 por lápida en cascada, sin efecto con 10 personas). El trigger ahora escribe en otra tabla |
| B. Contador por usuario asignado en la capa de sincronización (`entities.ts`), con UPSERT bajo el candado advisory, pasando `seq` explícito en cada INSERT/UPDATE | El SQL de la base queda como está | Hay que tocar los 7 upserts y las 3 lápidas en cascada, y el trigger tendría que aceptar un `seq` de fuera (hoy lo ignora a propósito). Cualquier escritura nueva que olvide asignarlo rompe el cursor en silencio |

## Decisión

Se elige la opción A.

### Modelo de datos

```sql
CREATE TABLE user_sync_state (                     -- un contador de cambios por usuario
  user_id  uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  last_seq bigint NOT NULL CHECK (last_seq >= 0)   -- último seq emitido para ese usuario
);
```

- **Invariante:** para cada usuario, `last_seq ≥ max(seq)` de sus filas en las 7 tablas, y cada `seq` nuevo es mayor que todos los anteriores del mismo usuario. Ningún valor depende de lo que hagan otras personas.
- Un usuario sin fila aún no tiene cambios: el pull lo trata como `last_seq = 0`; su primer cambio crea la fila con 1.
- Se borra con la cuenta (`ON DELETE CASCADE`, I-1). No hace falta otro índice: la clave primaria basta.
- **Índices de las 7 tablas: sin cambios.** Ya son `(user_id, seq)` (`<tabla>_user_seq`), que es justo lo que necesita el pull. No se pasan a `UNIQUE`: la unicidad que importa es entre las 7 tablas del usuario y ningún índice la expresa; la garantiza el contador y la comprueban las pruebas.
- `change_seq` **se conserva sin uso** (con un comentario) para poder revertir con una migración correctiva. Se elimina en una migración posterior, cuando nada la cite (ver Pendientes).

### Trigger

```sql
CREATE OR REPLACE FUNCTION bg_touch_sync_row() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'una fila sincronizable no cambia de usuario' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO user_sync_state AS s (user_id, last_seq) VALUES (NEW.user_id, 1)
  ON CONFLICT (user_id) DO UPDATE SET last_seq = s.last_seq + 1
  RETURNING s.last_seq INTO NEW.seq;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
```

- Sigue ignorando el `seq` que mande quien escribe.
- La guarda de `user_id` protege el invariante (hoy ningún camino cambia el dueño de una fila). Con `check_violation` (clase 23), si alguna vez ocurriera dentro de un push, `push.ts` lo convierte en `VALIDATION_FAILED` y no en un 500.
- **`seq` no es denso, y no hace falta que lo sea.** En `INSERT ... ON CONFLICT DO UPDATE`, PostgreSQL dispara el `BEFORE INSERT` antes de detectar el conflicto y luego el `BEFORE UPDATE`: un upsert que actualiza consume 2 valores, y uno `stale` (el `WHERE` no deja escribir) consume 1 sin escribir. Esos huecos solo dependen de operaciones **del mismo usuario**, así que no revelan nada ajeno. Comprobado en PostgreSQL 18.7 (ver Verificación).
- Un intento de A sobre un id de B nunca toca el contador de B: el `BEFORE INSERT` incrementa el de `NEW.user_id` (A), el `WHERE user_id = A` impide el `BEFORE UPDATE` de la fila de B, y el savepoint del `NOT_FOUND` revierte el incremento de A.
- **Candados:** la fila de `user_sync_state` se bloquea al final de cada escritura, después de `pg_advisory_xact_lock` del usuario, de `users FOR KEY SHARE` y de las filas de datos, y solo la toman escrituras del mismo usuario. El borrado de la cuenta la elimina en cascada después de bloquear `users`, que un push ya tiene en `FOR KEY SHARE`: el orden de `admin/connections.ts` no cambia. La regla del ADR 0006 sigue en pie: **toda escritura del servidor en tablas sincronizables de un usuario toma el candado de ese usuario.**

### Pull (`GET /sync/pull`)

- Contrato **sin cambios**: mismos parámetros, misma respuesta y los mismos errores. Cambia el significado de `seq` y `cursor`: ahora son la posición en el contador del propio usuario.
- **Cursor mayor que el contador:** `effectiveCursor` lee `SELECT last_seq FROM user_sync_state WHERE user_id = $sesión` (0 si no hay fila) **dentro de la misma transacción `REPEATABLE READ`**, y ya no lee `change_seq`. Si `cursor > last_seq`, lee desde 0. Así el oráculo solo informa del propio contador.
- La instantánea única sigue siendo necesaria: los cambios y `last_seq` se confirman juntos, y el pull los ve en el mismo estado.
- Orden y paginación iguales (`ORDER BY seq`, `limit + 1`, `hasMore`). Como el contador serializa por usuario, un `seq` menor nunca se confirma después de uno mayor: el cursor no se salta filas.

### Renumeración de las filas existentes (backfill)

Para cada usuario: `seq nuevo = M + rango`, donde `M` es el mayor `seq` global que ya tenía y `rango` va de 1 a N en el orden del `seq` global actual. `last_seq = M + N`.

- **Determinista:** el `seq` global es único entre las 7 tablas (una sola secuencia). La migración lo comprueba y aborta si encuentra un valor repetido.
- **Por qué no se numera desde 1:** el cursor que guarda un dispositivo es un `seq` global ya visto, así que `cursor ≤ M`. Si se numerara desde 1 y el usuario tuviera más filas que su cursor, el pull pediría `seq > cursor` y se **saltaría** las filas renumeradas con número entre su rango anterior y el cursor. Con el desplazamiento `M`, todas las filas renumeradas quedan por encima de cualquier cursor legítimo: cada dispositivo las descarga **una vez más** (idempotente: el cliente aplica cada cambio salvo que tenga uno más nuevo en el outbox) y sigue por el contador nuevo.
- **No filtra nada nuevo:** `M` es un `seq` que el usuario ya recibió. Las filas quedan consecutivas (`M+1..M+N`), así que también desaparecen los huecos históricos.
- Se hace con el trigger desactivado (`ALTER TABLE ... DISABLE/ENABLE TRIGGER`, dentro de la transacción), para no reescribir `updated_at` ni consumir el contador.
- Un usuario sin filas no recibe fila en `user_sync_state`.

### Compatibilidad del cliente, `packages/shared` y la web

- **`packages/shared`: sin cambios.** `pullQuerySchema.cursor` (entero ≥ 0) y `PullChange.seq` (número) siguen valiendo. El contador por usuario no se acerca a `Number.MAX_SAFE_INTEGER`.
- **`apps/web/src/sync/engine.ts`: sin cambios.** Ya adopta siempre el cursor devuelto, también si es menor, y vuelve a 0 tras un `stale`.
- **`apps/web/src/api/mock/index.ts`: cambio recomendado** (paridad con el servidor): `state.seq` global pasa a un contador por usuario (`Record<userId, number>`), y la regla `cursor > contador → 0` usa el del usuario de la sesión. Ajustar `mock.test.ts`. No afecta a producción.
- Las E2E con la API real no deberían notar nada: el primer pull tras migrar vuelve a traer todo una vez.

### `applied_mutations`, lápidas y límites

- **`applied_mutations`: sin cambios.** La idempotencia es por `mutationId` y no usa `seq`. Un `duplicate` no escribe, así que no consume contador; la purga global de 30 días no toca las tablas sincronizables.
- **Lápidas: sin cambios de semántica.** Una lápida es un `UPDATE` y recibe `seq` del contador del dueño, igual que cada hijo de una cascada. Siguen sin purgarse (CA-72).
- **Límites (S-03, `LIMIT_*` de `fix/api-audit`): sin interacción.** Los topes se comprueban antes de escribir. Un `LIMIT_EXCEEDED` revierte el savepoint y también el incremento. El crecimiento del contador queda acotado por esos topes y por `RATE_LIMIT_USER_PER_MIN`. El `limit` del pull (1..1000) no cambia.

### Restauración de respaldos (`infra/scripts/restore.sh`)

El problema es el mismo de antes, pero **por usuario**: si el contador de un usuario retrocede por debajo del cursor de uno de sus dispositivos, las escrituras nuevas reutilizan números ya vistos y ese dispositivo se las salta para siempre.

Cambios para `devops`, sobre la versión ya integrada (`--seq-margin`, `DELETE FROM auth_sessions` y API detenida):

1. **Antes de restaurar**, anotar el contador de cada usuario: `SELECT user_id, last_seq FROM user_sync_state` si la tabla existe. Si el destino aún no tiene `0003` pero sí las 7 tablas, se anota `max(seq)` por usuario en ellas. Validar cada par (`uuid`, entero) antes de usarlo en SQL.
2. `pg_restore` como hoy.
3. **Asegurar el esquema ≥ 0003** antes del ajuste: ejecutar las migraciones (`pnpm db:migrate`) contra la misma `DATABASE_URL`. El runner es idempotente. Así un respaldo anterior a `0003` restaurado en una base vacía se renumera antes del ajuste.
4. **Ajuste, en una transacción** (sustituye al `setval` de `change_seq`):

   ```sql
   CREATE TEMP TABLE bg_seq_before (user_id uuid PRIMARY KEY, last_seq bigint NOT NULL) ON COMMIT DROP;
   INSERT INTO bg_seq_before SELECT * FROM (VALUES (NULL::uuid, NULL::bigint) /* , ('<uuid>'::uuid, <n>::bigint) ... */) v(user_id, last_seq)
     WHERE v.user_id IS NOT NULL;
   INSERT INTO user_sync_state (user_id, last_seq)
   SELECT u.id, GREATEST(COALESCE(s.last_seq, 0), COALESCE(b.last_seq, 0)) + <margen>
   FROM users u
   LEFT JOIN user_sync_state s ON s.user_id = u.id
   LEFT JOIN bg_seq_before b ON b.user_id = u.id
   WHERE s.user_id IS NOT NULL OR b.user_id IS NOT NULL
   ON CONFLICT (user_id) DO UPDATE SET last_seq = EXCLUDED.last_seq;
   DELETE FROM auth_sessions;
   ```

   - El `GREATEST` es **por usuario**: no hay un máximo común que revele la actividad del más activo.
   - `--seq-margin=N` se mantiene: es obligatorio cuando no hay valores anteriores (destino vacío o nuevo) y 0 por defecto cuando los hay. Se suma igual a todos, así que no revela nada de nadie.
   - Ya no hace falta `setval` de `change_seq`.
5. **Respaldo anterior a `0003` sobre una base que ya tiene `0003`:** `pg_restore --clean` **falla y no cambia nada**, porque la FK de `user_sync_state` impide borrar `users` (comprobado). La salida es la recomendada hoy: restaurar en una base vacía. El script puede detectar el caso antes (`pg_restore --list` sin `TABLE public user_sync_state` y destino con la tabla) y explicarlo.

«Tocar todas las filas» para que todos los dispositivos reciban el estado restaurado (`UPDATE <tabla> SET client_updated_at = client_updated_at`) sigue valiendo **después** del ajuste: el trigger da a cada fila un `seq` nuevo del contador de su dueño.

### Reversión

- Las migraciones solo avanzan (`docs/operations.md`). La API anterior no arranca con `0003` aplicada (el runner se detiene: «La base tiene la migración 0003, que no existe en el código»).
- Volver atrás es una migración correctiva `0004`: restaurar el cuerpo anterior de `bg_touch_sync_row` (`nextval('change_seq')`) y `setval('change_seq', GREATEST(last_value, (SELECT coalesce(max(last_seq), 0) FROM user_sync_state)))`, para que los `seq` globales nuevos queden por encima de todos los cursores. `user_sync_state` puede quedar sin uso. Por eso `0003` no borra `change_seq`.

## Borrador SQL de `0003_user_sync_seq.sql` (lo escribe `dba`)

Probado sobre PostgreSQL 18.7 (contenedor desechable) con `0001` y `0002` reales y datos ficticios (ver Verificación). `dba` ajusta la sintaxis; lo vinculante son la tabla, el invariante, el orden de la renumeración y el trigger.

```sql
-- 0003_user_sync_seq: contador de cambios POR USUARIO para el cursor de /sync/pull (ADR 0013, hallazgo S-04).
-- Antes, seq salia de la secuencia global change_seq: los huecos entre los seq propios dejaban ver cuando
-- y cuanto escribian los demas. Ahora cada usuario tiene su contador en user_sync_state.
-- Aditiva: crea una tabla, reemplaza el cuerpo de la funcion del trigger y renumera seq de las 7 tablas.
-- change_seq se conserva sin uso: una migracion correctiva puede volver a ella (ADR 0013, "Reversion").
-- Corre dentro de la transaccion unica del runner: sin CONCURRENTLY.

CREATE TABLE user_sync_state (                                                        -- un contador de cambios por usuario
  user_id  uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  last_seq bigint NOT NULL CHECK (last_seq >= 0)                                      -- ultimo seq emitido para ese usuario
);

-- 1. Mapa determinista: por usuario, seq nuevo = M + 1..N en el orden del seq global actual, donde M es el
--    mayor seq global que ya tenia el usuario. Todo cursor legitimo anterior es <= M, asi que queda por
--    debajo de TODAS las filas renumeradas: cada dispositivo las vuelve a bajar una vez y no se salta ninguna.
CREATE TEMP TABLE bg_seq_map ON COMMIT DROP AS
WITH r AS (
  SELECT user_id, seq FROM custom_exercises
  UNION ALL SELECT user_id, seq FROM exercise_prefs
  UNION ALL SELECT user_id, seq FROM user_settings
  UNION ALL SELECT user_id, seq FROM routines
  UNION ALL SELECT user_id, seq FROM workouts
  UNION ALL SELECT user_id, seq FROM workout_exercises
  UNION ALL SELECT user_id, seq FROM workout_sets
)
SELECT user_id, seq AS old_seq,
       max(seq) OVER (PARTITION BY user_id) + row_number() OVER (PARTITION BY user_id ORDER BY seq) AS new_seq
FROM r;

-- El seq global es unico entre las 7 tablas (una sola secuencia). Si no lo fuera, el mapa seria ambiguo: se aborta.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM bg_seq_map GROUP BY old_seq HAVING count(*) > 1) THEN
    RAISE EXCEPTION '0003: seq repetido entre filas sincronizables; no se puede renumerar de forma determinista';
  END IF;
END $$;

-- 2. Renumerar sin disparar el trigger (si no, el trigger pisaria seq y updated_at).
ALTER TABLE custom_exercises  DISABLE TRIGGER custom_exercises_touch;
ALTER TABLE exercise_prefs    DISABLE TRIGGER exercise_prefs_touch;
ALTER TABLE user_settings     DISABLE TRIGGER user_settings_touch;
ALTER TABLE routines          DISABLE TRIGGER routines_touch;
ALTER TABLE workouts          DISABLE TRIGGER workouts_touch;
ALTER TABLE workout_exercises DISABLE TRIGGER workout_exercises_touch;
ALTER TABLE workout_sets      DISABLE TRIGGER workout_sets_touch;

UPDATE custom_exercises  t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE exercise_prefs    t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE user_settings     t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE routines          t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE workouts          t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE workout_exercises t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE workout_sets      t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;

ALTER TABLE custom_exercises  ENABLE TRIGGER custom_exercises_touch;
ALTER TABLE exercise_prefs    ENABLE TRIGGER exercise_prefs_touch;
ALTER TABLE user_settings     ENABLE TRIGGER user_settings_touch;
ALTER TABLE routines          ENABLE TRIGGER routines_touch;
ALTER TABLE workouts          ENABLE TRIGGER workouts_touch;
ALTER TABLE workout_exercises ENABLE TRIGGER workout_exercises_touch;
ALTER TABLE workout_sets      ENABLE TRIGGER workout_sets_touch;

-- 3. Estado inicial de cada contador: el mayor seq renumerado del usuario. Quien no tiene filas no tiene
--    fila aqui: su primer cambio la crea con 1, y el pull lo trata como 0.
INSERT INTO user_sync_state (user_id, last_seq)
SELECT user_id, max(new_seq) FROM bg_seq_map GROUP BY user_id;

-- 4. El trigger toma el siguiente valor del contador del usuario (UPSERT ... RETURNING). El candado de la
--    fila de user_sync_state dura hasta el COMMIT: dos escrituras del mismo usuario se serializan aunque
--    alguien olvidara el candado advisory, y un savepoint revertido devuelve tambien su incremento.
CREATE OR REPLACE FUNCTION bg_touch_sync_row() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'una fila sincronizable no cambia de usuario' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO user_sync_state AS s (user_id, last_seq) VALUES (NEW.user_id, 1)
  ON CONFLICT (user_id) DO UPDATE SET last_seq = s.last_seq + 1
  RETURNING s.last_seq INTO NEW.seq;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

COMMENT ON SEQUENCE change_seq IS 'Sin uso desde 0003 (ADR 0013). Se conserva para poder revertir con una migracion correctiva.';
```

### Verificación del borrador (2026-12-08)

En un contenedor desechable `postgres:18-alpine` (18.7), con `0001_init.sql` y `0002_invitation_code_hint.sql` del repositorio y 3 usuarios ficticios (A y B escriben intercalados, con una actualización, una lápida y un hueco de secuencia; C no escribe):

| Caso | Resultado |
|---|---|
| Antes de `0003`: `seq` de A = 4, 8, 10; de B = 3, 5, 9, 11 | Huecos que delatan a B |
| Después: A = 11, 12, 13 (`last_seq` 13); B = 12..15 (`last_seq` 15); C sin fila | `M + 1..N`, en el orden original |
| B escribe 5 filas y luego A 1 | A recibe 14 (no depende de B) |
| Primer cambio de C, y luego un INSERT con `seq = -1` | 1 y 2 (se ignora el `seq` enviado) |
| Upsert `ON CONFLICT` que actualiza / que no escribe (`stale`) | Consume 2 / 1 del contador propio |
| Savepoint revertido | El contador no cambia |
| `UPDATE` que cambia `user_id` | Error `check_violation` |
| Borrar la cuenta de B | Su fila de `user_sync_state` desaparece |
| Respaldo anterior a `0003` restaurado con `--clean` sobre la base migrada | `pg_restore` falla por la FK y la base queda intacta |
| Respaldo anterior a `0003` en base vacía, luego `0003` y ajuste con margen 1000 sin valores previos | A 1013, B 1015 |
| Respaldo posterior a `0003`, A escribe 3 veces (17→20), se restaura (A vuelve a 17) y se ajusta con margen 0 | A queda en 20 y su siguiente cambio recibe 21 |

No se verificó en este paso: el código de la API, la concurrencia real entre dos conexiones (la cubren las pruebas del plan) ni Neon.

## Pruebas que deben existir

`backend` (integración, `apps/api/test/`) y `qa` (bordes y E2E):

1. **Indistinguibilidad (la propiedad de S-04).** El mismo guion de A (pushes y pulls) se ejecuta dos veces sobre bases nuevas: una sin actividad de B y otra con B escribiendo entre cada paso de A (incluidas lápidas en cascada y mutaciones rechazadas). Las respuestas de pull de A (`seq` de cada cambio, `cursor`, `hasMore`) son **idénticas**.
2. **Oráculo del cursor cerrado.** Con `cursor = last_seq(A)` no hay reinicio; con `last_seq(A) + 1` sí, haya escrito B 0 o 1000 cambios. Un usuario sin cambios con `cursor = 1` recibe `cursor: 0`.
3. **Los intentos de A no tocan a B.** Upsert y delete de A sobre ids de B (`NOT_FOUND`) dejan `last_seq(B)` igual.
4. **Dos usuarios concurrentes.** Pushes simultáneos de A y B (`Promise.all`, varios lotes): sin deadlocks ni errores, y cada uno pagina su pull completo sin saltos ni repetidos.
5. **El mismo usuario desde dos dispositivos a la vez.** Se serializan; los `seq` de A son únicos entre las 7 tablas (consulta `UNION ALL`) y un pull paginado con `limit` pequeño recoge todas las filas.
6. **Contador y savepoints.** Un lote con una mutación rechazada en medio no deja hueco atribuible a esa mutación; un `duplicate` no consume contador.
7. **Esquema.** `user_sync_state` aparece en `EXPECTED_TABLES` con su FK `ON DELETE CASCADE` (I-1: borrar la cuenta no deja fila); el trigger ignora el `seq` enviado; el `UPDATE` de `user_id` falla; los `seq` de un usuario crecen entre tablas. Reemplaza «asigna seq creciente desde change_seq, común a todas las tablas» (`db.schema.int.test.ts`).
8. **Migración `0003`** (`db.migrate.int.test.ts`, como el caso de `0002`): base con `0001` y `0002`, filas intercaladas de dos usuarios y una lápida, y luego `0003`. Cada usuario queda con `M + 1..N` en el orden anterior, `last_seq = M + N` y `updated_at` sin cambios. Un cursor anterior `C ≤ M` recibe todas sus filas. Dos bases iguales dan el mismo resultado.
9. **Restauración** (`devops`, script o prueba manual documentada): los dos casos de restauración de la tabla de Verificación y el `--clean` de un respaldo anterior a `0003` que falla sin tocar nada.

## Plan por pasos

Rama `feature/sync-user-seq` (base `develop`, después de integrar `fix/api-audit` y `fix/infra-audit`). Cada agente en su worktree.

| Paso | Agente | Archivos | Terminado cuando | Verificación | Paralelo |
|---|---|---|---|---|---|
| 1 | `dba` | `apps/api/src/db/migrations/0003_user_sync_seq.sql` (nuevo); `apps/api/test/db.schema.int.test.ts` (prueba 7) y `apps/api/test/db.migrate.int.test.ts` (prueba 8; las listas `['0001', '0002']` pasan a incluir `'0003'`) | `0003` aplica sobre una base vacía y sobre una con datos de `0002`; las pruebas 7 y 8 están en verde | `pnpm db:up && pnpm --filter @app/api test:int -- db` | Primero (lo demás depende de esto) |
| 2 | `backend` | `apps/api/src/modules/sync/pull.ts` (`effectiveCursor` lee `user_sync_state` del usuario y no `change_seq`); comentarios de `push.ts` (`lockUserSync`); pruebas 1 a 6 en `apps/api/test/sync.pull.int.test.ts` y `sync.isolation.int.test.ts` (el título «los seq son globales…» cambia) y nuevas en `apps/api/test/sync.seq-isolation.int.test.ts` | Pruebas 1 a 6 en verde y sin `change_seq` en `apps/api/src` (salvo comentarios históricos) | `pnpm typecheck && pnpm --filter @app/api test && pnpm test:int` | Tras 1. En paralelo con 3 y 4 |
| 3 | `devops` | `infra/scripts/restore.sh` (pasos 1 a 5 de «Restauración»); `docs/operations.md`, sección de restauración | Prueba 9 hecha en local y documentada; el script sin `setval` de `change_seq` | Restaurar en local los 2 casos con `pnpm db:restore ... --yes [--seq-margin=N]` y consultar `user_sync_state` | Tras 1. En paralelo con 2 y 4 |
| 4 | `frontend` | `apps/web/src/api/mock/index.ts` y `apps/web/src/api/mock/mock.test.ts` (contador por usuario en el mock) | El mock reproduce la regla por usuario; `engine.ts` sin cambios | `pnpm --filter @app/web test` | Opcional; en paralelo con 2 y 3 |
| 5 | `qa` | Pruebas de borde que falten y la E2E con API real (`apps/web/e2e-real`): un dispositivo con cursor anterior a `0003` vuelve a descargar una vez y no pierde nada | Todo en verde; informe de qué se ejercitó | `pnpm test && pnpm test:int && pnpm --filter @app/web test:e2e:real` | Tras 2 (y 3 si toca restauración) |
| 6 | `reviewer` + `seguridad` | Solo lectura | S-04 cerrado: ni huecos ni oráculo; zonas de escritura respetadas | Informe | Tras 5 |

`packages/shared`: sin cambios. `apps/web/src/sync/*`: sin cambios.

## Consecuencias

- **A favor:** cierra las dos vías de S-04 (huecos y oráculo) sin tocar el contrato, el cliente ni `entities.ts`. El orden por usuario ya no depende solo de la disciplina del candado advisory: la fila del contador también serializa.
- **En contra:** una escritura extra por fila sincronizable; cada dispositivo vuelve a descargar todas sus filas una vez tras `0003` (unos pocos MB como mucho); `restore.sh` necesita un ajuste por usuario en lugar de un `setval`.
- `seq` deja de ser comparable entre usuarios. Nada lo compara hoy, y no debe hacerlo.
- `change_seq` queda como objeto sin uso hasta una migración que la elimine.

## Riesgos y decisiones del usuario

| Punto | Recomendación |
|---|---|
| Renumerar (`M + 1..N`) en vez de conservar los `seq` actuales | Renumerar: borra los huecos históricos a cambio de una descarga completa por dispositivo. Conservarlos evitaría esa descarga, pero los huecos ya escritos seguirían en los datos de cada persona |
| `restore.sh` ejecuta `pnpm db:migrate` antes del ajuste | Sí: un respaldo anterior a `0003` en una base vacía queda bien sin pasos a mano. La alternativa es abortar con instrucciones |
| Eliminar `change_seq` | En una migración posterior, cuando `restore.sh` y las pruebas ya no la citen y no haga falta revertir |
| Producción | Nada se despliega. Aplicar `0003` en Neon requiere ✅producción |

## Revisar si

Aparece otra escritura del servidor en las tablas sincronizables fuera de `entities.ts`, se agregan tablas sincronizables (necesitan el mismo trigger) o se necesita sincronizar datos compartidos entre personas.

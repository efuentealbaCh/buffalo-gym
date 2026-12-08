# 0006. Offline-first con IndexedDB, outbox y sincronización por cursor y por dispositivo

- Estado: **Aprobado** (✅arquitectura, 2026-12-06).
- Fecha: 2026-12-05. Revisado el 2026-12-06. Cambios:
  - estado de sincronización por dispositivo (ADR 0011);
  - intervalo ajustado a 10 usuarios (ADR 0003);
  - límites de abuso;
  - lápidas en cascada y sin purga;
  - unidades (ADR 0010);
  - los datos de otras personas nunca entran al dispositivo (ADR 0009);
  - (paso 15b, decisión del usuario del 2026-12-06) `exercisePref` y `userSettings` no admiten `delete`; además se documentan el reinicio del cursor, `catalogVersion` 0, el tope de `pending` y la purga de `applied_mutations` tal como están en el código.
  - (2026-12-08, hallazgo S-04, **propuesto**) `seq` sale de un contador por usuario y no de `change_seq`; el reinicio del cursor y la restauración cambian en consecuencia: ver [ADR 0013](0013-cursor-de-sincronizacion-por-usuario.md), que manda sobre este en esos puntos.
- Entradas: requisitos HU-10, HU-17, CA-18 a CA-35, CA-48, CA-57, CA-71, CA-72, NF-02, NF-03 y RC-12; [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)

## Contexto

Registrar sin señal es Must (P-04). Las exigencias:

- Una serie debe quedar registrada en menos de 200 ms sin esperar al servidor, y la API puede tardar 1 minuto en despertar.
- No se puede perder ninguna serie: ni con reintentos, ni con varios dispositivos, ni con uno que vuelve tras 14 días sin conectar (CA-72).
- Con 10 usuarios, la frecuencia de sincronización afecta las horas de cómputo de Neon y las peticiones del Worker (ADR 0003).

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Local-first propio: IndexedDB (Dexie) como fuente de la UI, outbox de mutaciones idempotentes y pull por cursor (elegida)** | Se controla y se prueba entero. No necesita servicios extra. Basta con LWW por fila, porque cada serie es una fila | Hay que escribir el motor (pocos cientos de líneas) y probarlo bien |
| B. Motor de sincronización de terceros (PowerSync, ElectricSQL, Replicache o similar) | Resuelve conflictos y reactividad | Servicio o licencia extra, más infraestructura de la que cabe gratis y una dependencia estructural para 10 usuarios |

## Decisión

**Almacenamiento local:** `dexie` + `dexie-react-hooks` (`useLiveQuery`). Las bases de datos están descritas en la [arquitectura](../architecture.md#modelo-de-datos-dispositivo).

**PWA:** `vite-plugin-pwa` (Workbox, `generateSW`):

- Precachea el shell, las fuentes y las ilustraciones genéricas por parte del cuerpo (ADR 0007).
- `navigateFallback` excluye `/api/`, y **no se cachea nada de `/api/*`**.
- `registerType: "prompt"`: si hay una versión nueva, la app avisa y se aplica al recargar, nunca durante una sesión activa. Lo mismo vale dentro de Electron (CA-82).
- El manifest usa `display: standalone`, `theme_color` y `background_color` `#1A1412`, e íconos del logo C.

**Escritura:** toda acción del usuario escribe la fila y agrega una mutación al `outbox` en una sola transacción de Dexie, con `id = crypto.randomUUID()` y `clientUpdatedAt = now`. Borrar una sesión o un ejercicio de sesión pone lápidas también a sus hijos, en la misma transacción.

**Ciclo de sincronización (push, luego pull):**

| Disparador | Cuándo |
|---|---|
| Apertura | Al abrir la app y al volver a verla (`visibilitychange`) |
| Red | Con el evento `online` |
| Escritura | 2 s después de cada escritura, agrupadas en un ciclo como máximo cada 10 s |
| Periódico | Cada **5 min** mientras la app esté visible (antes, 60 s) |

- Si falla, reintenta con backoff exponencial de hasta 5 min.
- Cada petición tiene un timeout de 90 s.
- `navigator.locks` asegura un solo ciclo entre pestañas.
- Los intervalos son constantes de `apps/web/src/sync/config.ts` (ADR 0003, vigilancia de Neon).

**Push** (`POST /api/sync/push`, hasta 500 mutaciones y 1 MB). El dispositivo sale de la sesión: el cuerpo no lo declara. El servidor:

1. Toma `pg_advisory_xact_lock` por usuario.
2. Procesa cada mutación en un savepoint:

   | Resultado | Cuándo |
   |---|---|
   | `duplicate` | El `mutationId` ya se había visto (`applied_mutations`) |
   | `rejected` | Falla zod, la propiedad, las referencias o un límite, o es un `delete` sobre `exercisePref` o `userSettings`. Códigos: `VALIDATION_FAILED`, `NOT_FOUND`, `PARENT_NOT_FOUND`, `EXERCISE_NOT_FOUND` y `LIMIT_EXCEEDED` |
   | `applied` o `stale` | Upsert condicionado: `WHERE t.user_id = $user AND t.deleted_at IS NULL AND t.client_updated_at <= $incoming`. Si no aplica, `stale` |

3. Una lápida de padre (`workout`, `workoutExercise`) también pone lápida a sus hijos, en la misma transacción.
4. Si `clientUpdatedAt` supera la hora del servidor en más de 5 min, se recorta a la hora del servidor. Así un reloj adelantado no gana para siempre.
5. Actualiza `devices.last_push_at`.

El cliente:

- Borra del outbox lo que vuelve `applied`, `duplicate` o `stale`.
- Pasa lo `rejected` a la tabla `rejected`: se cuenta en el indicador, se muestra con su motivo (por ejemplo, el límite de CA-48) y se puede exportar o descartar a mano. Nunca se pierde en silencio.

**Pull** (`GET /api/sync/pull?cursor=&limit=&pending=`):

- Devuelve las filas del usuario con `seq > cursor`, incluidas las lápidas. Un trigger asigna `seq` desde la secuencia global `change_seq` en cada INSERT o UPDATE (desde `0003`, desde el contador del usuario: ADR 0013).
- Como las escrituras de un usuario se serializan con su candado, sus `seq` se confirman en orden y el cursor no se salta filas. Regla: **toda escritura del servidor en tablas sincronizables de un usuario toma el candado de ese usuario.**
- Las 7 tablas se leen en una sola transacción `REPEATABLE READ` de solo lectura: con una sola instantánea, un push que confirma entre la lectura de dos tablas no puede hacer que el cursor se salte una fila.
- `pending` (outbox restante, 0 a 100 000) se guarda en `devices.pending_count`, junto con `last_pull_at` (CA-71). El tope impide que un valor fuera del rango de `int` convierta el pull en un error 500.
- **Un cursor mayor que la secuencia vuelve a 0.** Si el `cursor` supera el último valor emitido por `change_seq`, no puede ser legítimo (por ejemplo, se restauró un respaldo): el pull lee desde 0 y el cliente adopta el cursor que recibe, aunque sea menor. Es solo una red de seguridad: tras restaurar, la operación hace `setval` para que la secuencia no retroceda (ver [Respaldo](../architecture.md#entornos-y-hosting)). Desde `0003` la comparación es con el contador del usuario y el ajuste tras restaurar es por usuario (ADR 0013).
- El cliente aplica cada cambio, salvo que tenga en el outbox una mutación más nueva para ese `id`.

**Retención:**

- Las lápidas **no se purgan** en el MVP (son pocas filas). Un dispositivo que vuelve tras 14 días o más recibe todo (CA-72).
- `applied_mutations` se purga a los 30 días: cada push borra primero, de forma global (de todos los usuarios, con el índice `applied_mutations_age` y `FOR UPDATE SKIP LOCKED` para no esperar ni chocar con otro push), las filas de más de 30 días. Es seguro: un upsert repetido con el mismo `id` y `clientUpdatedAt` es idempotente, y una lápida siempre gana.

**Catálogo:** si `catalogVersion` del pull supera la versión local, la app descarga `GET /api/catalog` (con ETag) y reemplaza `bg-catalog`. `catalogVersion` vale 0 mientras no se haya importado ningún catálogo; entonces la app no descarga nada (y `GET /api/catalog` respondería 404).

**Conflictos:** gana la última escritura por fila, según `clientUpdatedAt`, y una lápida gana a cualquier escritura posterior.

- Las series, los ejercicios de una sesión y las sesiones son filas independientes, así que dos dispositivos no se pisan (CA-30).
- Una rutina se sincroniza como documento (`items jsonb`). Si se edita a la vez en dos dispositivos, gana la edición más reciente.
- `user_settings` es una fila: unidad, tema, equipamiento y «Mi gimnasio».

**Sin `delete` en `exercisePref` ni `userSettings`** (decisión del usuario del 2026-12-06):

- Su id de sincronización es fijo: el `exerciseId` en `exercisePref` y el `userId` en `userSettings`. No hay forma de crear otra fila para el mismo ejercicio o la misma persona.
- Como una lápida gana a cualquier escritura posterior, una lápida en esas filas bloquearía para siempre los upserts siguientes: volver a marcar un favorito o cambiar un ajuste respondería `stale` y se perdería **en silencio**.
- Por eso el servidor rechaza un `delete` sobre ellas con `VALIDATION_FAILED`, y el cliente nunca lo envía.
- «Quitar» una preferencia es un `upsert` con los valores por defecto (`favorite: false`, `note: null`, `aliases: []`). Restablecer los ajustes es un `upsert` con `kg`, `dark`, sin equipamiento y «Mi gimnasio» apagado.
- Al borrar un ejercicio propio, su `exercisePref` (si existe) queda como está. No estorba: nada lo muestra sin el ejercicio, y se borra con la cuenta.

**Datos ajenos (ADR 0009):** la sincronización solo trae datos del propio usuario. Las conexiones y la comparación se consultan en línea, con `Cache-Control: no-store`, y no se escriben en IndexedDB (CA-57).

**Resguardo (RC-12, CA-31):** la primera vez se llama a `navigator.storage.persist()` y se guarda el resultado. Si hay pendientes y `lastSuccessAt` tiene más de 7 días, aparece un aviso con acceso directo a exportar. En iOS se muestra además el aviso de CA-69 (ADR 0011).

**Exportar (CA-36, CA-59):** el cliente genera un JSON con los datos propios de IndexedDB y un CSV de series. Los pesos van según el ADR 0010.

- Con conexión, añade `GET /api/me/sharing-log` y `GET /api/devices`.
- Sin conexión, exporta lo local e indica en el archivo que el registro de compartidos no se incluyó.
- Si hay pendientes, avisa antes.

**Sesión activa y temporizador (CA-22, CA-25):** la sesión activa vive en IndexedDB. El descanso guarda `restEndsAt`, un instante absoluto, y se recalcula al volver (`visibilitychange`), con un desfase de 1 s como máximo.

**Dónde está la autoridad:** el servidor valida y decide toda escritura. Los cálculos que solo derivan lecturas son funciones puras de `packages/shared/src/domain`, probadas una sola vez:

- récords;
- «la última vez»;
- orden de «Mis ejercicios»;
- filtro «Mi gimnasio»;
- búsqueda sin tildes;
- conversión de unidades.

El cliente los ejecuta para funcionar sin conexión, y el servidor reutiliza `records.ts` y `units.ts` para comparar (ADR 0009). Es una excepción explícita a la regla de los estándares de «un único lugar autoritativo en el servidor», limitada a lecturas derivadas.

## Consecuencias

- Dependencias nuevas en la web: `dexie` y `dexie-react-hooks`. De build: `vite-plugin-pwa` con Workbox (la 2.0.0 admite Vite 8).
- La búsqueda corre en memoria sobre el catálogo local, con claves normalizadas (`NFD`, sin diacríticos, en minúsculas). No hace falta un motor de búsqueda (NF-03).
- Las pruebas críticas son E2E:
  - `context.setOffline`;
  - cierre forzado (contexto nuevo sobre el mismo almacenamiento);
  - dos contextos como dos dispositivos;
  - reintentos con respuestas perdidas;
  - un dispositivo con cursor viejo (CA-27 a CA-30, CA-72, NF-02).
- LWW usa el reloj del dispositivo, recortado a 5 min en el futuro. Un reloj atrasado puede hacer que gane una edición más antigua de la misma fila. Se acepta: hay una persona por cuenta.
- Sin `delete` en `exercisePref` ni `userSettings`:
  - a favor: no hay pérdidas silenciosas por lápidas en filas de id fijo, y la regla «una lápida siempre gana» sigue siendo simple y sin excepciones;
  - en contra: una preferencia «quitada» sigue siendo una fila (con valores por defecto) en el servidor y en el dispositivo. Son como mucho una por ejercicio usado, así que el volumen no importa;
  - el cliente (16c) debe traducir «quitar» a un upsert; un `delete` enviado por error queda en `rejected`, visible, no perdido.
- Restaurar un respaldo exige `setval` de `change_seq` (nota de operación en la arquitectura); desde `0003`, el ajuste por usuario de `user_sync_state` (ADR 0013). El reinicio del cursor a 0 no lo sustituye.

## Revisar si

Se observan conflictos reales de rutinas, el cómputo de Neon supera el 70 % (ADR 0003) o hacen falta datos ajenos sin conexión.

## Fuentes

- Versiones en npm (consultadas el 2026-12-06): `dexie` 4.4.7, `dexie-react-hooks` 4.4.0 y `vite-plugin-pwa` 2.0.0 con peer `vite ^8`.
- `useLiveQuery`: [Dexie, tutorial de React](https://dexie.org/docs/Tutorial/React).

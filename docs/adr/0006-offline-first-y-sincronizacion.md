# 0006. Offline-first con IndexedDB, outbox y sincronización por cursor y por dispositivo

- Estado: **Propuesto**, pendiente de ✅arquitectura.
- Fecha: 2026-12-05. Revisado el 2026-12-06. Cambios:
  - estado de sincronización por dispositivo (ADR 0011);
  - intervalo ajustado a 10 usuarios (ADR 0003);
  - límites de abuso;
  - lápidas en cascada y sin purga;
  - unidades (ADR 0010);
  - los datos de otras personas nunca entran al dispositivo (ADR 0009).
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
   | `rejected` | Falla zod, la propiedad, las referencias o un límite. Códigos: `VALIDATION_FAILED`, `NOT_FOUND`, `PARENT_NOT_FOUND`, `EXERCISE_NOT_FOUND` y `LIMIT_EXCEEDED` |
   | `applied` o `stale` | Upsert condicionado: `WHERE t.user_id = $user AND t.deleted_at IS NULL AND t.client_updated_at <= $incoming`. Si no aplica, `stale` |

3. Una lápida de padre (`workout`, `workoutExercise`) también pone lápida a sus hijos, en la misma transacción.
4. Si `clientUpdatedAt` supera la hora del servidor en más de 5 min, se recorta a la hora del servidor. Así un reloj adelantado no gana para siempre.
5. Actualiza `devices.last_push_at`.

El cliente:

- Borra del outbox lo que vuelve `applied`, `duplicate` o `stale`.
- Pasa lo `rejected` a la tabla `rejected`: se cuenta en el indicador, se muestra con su motivo (por ejemplo, el límite de CA-48) y se puede exportar o descartar a mano. Nunca se pierde en silencio.

**Pull** (`GET /api/sync/pull?cursor=&limit=&pending=`):

- Devuelve las filas del usuario con `seq > cursor`, incluidas las lápidas. Un trigger asigna `seq` desde la secuencia global `change_seq` en cada INSERT o UPDATE.
- Como las escrituras de un usuario se serializan con su candado, sus `seq` se confirman en orden y el cursor no se salta filas. Regla: **toda escritura del servidor en tablas sincronizables de un usuario toma el candado de ese usuario.**
- `pending` (outbox restante) se guarda en `devices.pending_count`, junto con `last_pull_at` (CA-71).
- El cliente aplica cada cambio, salvo que tenga en el outbox una mutación más nueva para ese `id`.

**Retención:**

- Las lápidas **no se purgan** en el MVP (son pocas filas). Un dispositivo que vuelve tras 14 días o más recibe todo (CA-72).
- `applied_mutations` se purga a los 30 días. Es seguro: un upsert repetido con el mismo `id` y `clientUpdatedAt` es idempotente, y una lápida siempre gana.

**Catálogo:** si `catalogVersion` del pull supera la versión local, la app descarga `GET /api/catalog` (con ETag) y reemplaza `bg-catalog`.

**Conflictos:** gana la última escritura por fila, según `clientUpdatedAt`, y una lápida gana a cualquier escritura posterior.

- Las series, los ejercicios de una sesión y las sesiones son filas independientes, así que dos dispositivos no se pisan (CA-30).
- Una rutina se sincroniza como documento (`items jsonb`). Si se edita a la vez en dos dispositivos, gana la edición más reciente.
- `user_settings` es una fila: unidad, tema, equipamiento y «Mi gimnasio».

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

## Revisar si

Se observan conflictos reales de rutinas, el cómputo de Neon supera el 70 % (ADR 0003) o hacen falta datos ajenos sin conexión.

## Fuentes

- Versiones en npm (consultadas el 2026-12-06): `dexie` 4.4.7, `dexie-react-hooks` 4.4.0 y `vite-plugin-pwa` 2.0.0 con peer `vite ^8`.
- `useLiveQuery`: [Dexie, tutorial de React](https://dexie.org/docs/Tutorial/React).

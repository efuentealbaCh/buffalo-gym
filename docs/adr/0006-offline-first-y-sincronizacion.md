# 0006. Offline-first con IndexedDB, outbox y sincronización por cursor

- Estado: **Propuesto (PROVISIONAL)**. Pendiente de ✅requisitos y ✅arquitectura.
- Fecha: 2026-12-05
- Entradas: requisitos HU-10, CA-18 a CA-35, NF-02, NF-03 y RC-12; [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/) (EX-5 de la investigación)

## Contexto

Registrar sin señal es un requisito Must (P-04). Una serie debe quedar registrada en menos de 200 ms sin esperar al servidor, y la API puede tardar 1 minuto en despertar. No puede perderse ninguna serie, ni con reintentos ni con dos dispositivos.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Local-first propio: IndexedDB (Dexie) como fuente de la UI, outbox de mutaciones idempotentes y pull por cursor (elegida)** | Se controla y se prueba entero; no necesita servicios extra; basta con LWW por fila porque cada serie es una fila | Hay que escribir el motor (pocos cientos de líneas) y probarlo bien |
| B. Motor de sincronización de terceros (PowerSync, ElectricSQL, Replicache o similar) | Resuelve conflictos y reactividad | Servicio o licencia extra, más infraestructura de la que cabe gratis, y dependencia estructural con 2 usuarios |

## Decisión

**Almacenamiento local:** `dexie` + `dexie-react-hooks`. Dexie es un envoltorio de IndexedDB con índices, transacciones y consultas reactivas (`useLiveQuery`). Gracias a eso no se necesita TanStack Query ni un estado global aparte. Ver las bases de datos en [arquitectura](../architecture.md#modelo-de-datos-dispositivo).

**PWA:** `vite-plugin-pwa` (Workbox, `generateSW`) hace el precache del shell con hashes de Vite, aplica `navigateFallback` con `/api/` en la lista de exclusión, guarda en `CacheFirst` las imágenes de `/api/catalog/images/*` y no cachea el resto de `/api`. Las actualizaciones se aplican al recargar, con un aviso para que no se corte una sesión activa. El manifest usa `display: standalone` e íconos 192, 512 y maskable (molde de Munch Mate).

**Escritura:** toda acción del usuario hace, en una sola transacción Dexie, dos cosas: escribe la fila (con `id = crypto.randomUUID()` y `clientUpdatedAt = now`) y agrega una mutación al `outbox`. La UI se actualiza por `useLiveQuery`.

**Ciclo de sincronización:** primero push y después pull. Se dispara al abrir la app, con el evento `online`, 2 s después de cada escritura y cada 60 s mientras la app está visible. Si falla, reintenta con backoff exponencial hasta 5 min. Cada petición tiene un timeout de 90 s por el arranque en frío. `navigator.locks` garantiza un solo ciclo entre pestañas.

- **Push:** envía el outbox en orden, en lotes de hasta 500. El servidor procesa cada mutación en un savepoint, bajo un candado advisory por usuario:
  - `mutationId` ya visto: `duplicate`.
  - Validación zod, propiedad y referencias fallidas: `rejected` con su código.
  - En otro caso, aplica un upsert condicionado: `WHERE t.user_id = $user AND t.deleted_at IS NULL AND t.client_updated_at <= $incoming`. Si no aplica, responde `stale`.

  El cliente borra del outbox lo que vuelve `applied`, `duplicate` o `stale`. Lo `rejected` pasa a la tabla `rejected`, se cuenta en el indicador y se puede exportar: nunca se pierde en silencio.
- **Pull:** `GET /api/sync/pull?cursor=` devuelve las filas del usuario con `seq > cursor`, incluidas las lápidas. Un trigger asigna `seq` desde la secuencia global `change_seq` en cada INSERT/UPDATE. Como las escrituras de un usuario se serializan con su candado, sus `seq` se confirman en orden y el cursor no salta filas. El cliente aplica cada cambio salvo que tenga en el outbox una mutación más nueva para ese `id`.
- **Catálogo:** si `catalogVersion` del pull supera la versión local, descarga `GET /api/catalog` (con ETag) y reemplaza `bg-catalog`. Después precarga las imágenes de los ejercicios que aparecen en rutinas (CA-32).

**Conflictos:** gana la última escritura por fila según `clientUpdatedAt`, y una lápida gana a cualquier escritura posterior. Las series, los ejercicios de una sesión y las sesiones son filas independientes, así que dos dispositivos que registran a la vez no se pisan (CA-30). Una rutina se sincroniza como documento (`items jsonb`): si se edita a la vez en dos dispositivos, gana la edición más reciente. Es aceptable con 1 persona por cuenta.

**Resguardo (RC-12, CA-31):** la primera vez se llama a `navigator.storage.persist()` y se guarda el resultado. Si hay pendientes y `lastSuccessAt` tiene más de 7 días, aparece un aviso con acceso directo a exportar.

**Sesión activa y temporizador (CA-22, CA-25):** la sesión activa vive en IndexedDB. El descanso guarda `restEndsAt` (un instante absoluto) y la cuenta regresiva se recalcula al volver (`visibilitychange`), así el desfase no supera 1 s. No hay aviso en segundo plano.

**Dónde está la autoridad:** el servidor valida y decide toda escritura. Los cálculos que solo derivan lecturas (récords sin calentamientos, «la última vez», orden de «Mis ejercicios», filtro «Mi gimnasio», búsqueda sin tildes) son funciones puras de `packages/shared/src/domain`, probadas una sola vez y ejecutadas en el cliente porque deben funcionar sin conexión. Es una excepción explícita a «un único lugar autoritativo en el servidor» de los estándares, limitada a lecturas derivadas.

## Consecuencias

- Dos dependencias nuevas en la web (`dexie`, `dexie-react-hooks`) y una de build (`vite-plugin-pwa` con Workbox). La versión 2.0.0 declara compatibilidad con Vite 8.
- La búsqueda corre en memoria sobre el catálogo local (unos 1.000 elementos), con claves normalizadas (`NFD`, sin diacríticos, en minúsculas). No hace falta un motor de búsqueda (NF-03).
- Las pruebas críticas son E2E con `context.setOffline`, cierre forzado (nuevo contexto sobre el mismo almacenamiento), dos contextos como dos dispositivos y reintentos con respuestas perdidas (CA-27 a CA-30, NF-02).
- LWW según el reloj del dispositivo: un reloj desfasado puede hacer que gane una edición más antigua de la misma fila. Se acepta con 1 persona por cuenta.

## Revisar si

Aparece la comparación con el amigo (RC-01), que exige leer datos de otro usuario y cambia el modelo de pull, o se observan conflictos reales de rutinas.

## Fuentes (consultadas el 2026-12-05)

- Versiones en npm: `dexie` 4.4.7, `dexie-react-hooks` 4.4.0, `vite-plugin-pwa` 2.0.0 con peer `vite ^8.0.0` (`npm view`).
- Compatibilidad con Vite 8 añadida en vite-plugin-pwa 1.3.0: [notas de la versión](https://newreleases.io/project/npm/vite-plugin-pwa/release/1.3.0).
- `useLiveQuery`: [Dexie, tutorial de React](https://dexie.org/docs/Tutorial/React).

# Arquitectura

> **PROVISIONAL.** Pendiente de ✅requisitos y ✅arquitectura. Se basa en el borrador de [requisitos del MVP](requisitos/buffalo-gym-mvp.md) (2026-12-05) y en la investigación de [stack y hosting](investigacion/stack-y-hosting.md), [contenido de ejercicios](investigacion/contenido-ejercicios.md) y [funciones de openGym](investigacion/opengym-funcionalidades.md). Nada de esto está implementado. Cuando una pregunta no tenía respuesta, se eligió la opción por defecto y quedó anotada en [Preguntas abiertas](#preguntas-abiertas).

Decisiones registradas (todas **Propuestas**):

| ADR | Decisión |
|---|---|
| [0001](adr/0001-stack-recortado.md) | Stack de Munch Mate recortado |
| [0002](adr/0002-pwa-sin-electron.md) | Solo PWA, sin Electron en el repositorio |
| [0003](adr/0003-hosting-gratuito.md) | Cloudflare (web) + Render Free (API) + Neon Free (base) |
| [0004](adr/0004-sesion-mismo-origen.md) | Sesión con cookie en el mismo origen gracias a un proxy `/api/*` |
| [0005](adr/0005-autenticacion-dos-cuentas.md) | Cuentas con contraseña, invitación, tope de 2 y aislamiento |
| [0006](adr/0006-offline-first-y-sincronizacion.md) | Offline-first con IndexedDB, outbox y sincronización por cursor |
| [0007](adr/0007-catalogo-e-importador.md) | Catálogo: importador independiente de la fuente y datos de terceros fuera del repo |

## Resumen

- Una PWA en React que siempre lee y escribe en **IndexedDB**, en el teléfono. El servidor sirve para respaldar, sincronizar entre dispositivos y entregar el catálogo. Así, abrir la app, registrar una serie o terminar una sesión nunca espera a la red ni a una API dormida (NF-02, NF-03, NF-10).
- La API es una sola en Express, con PostgreSQL. No hay colas, tiempo real, almacenamiento S3 ni workers.
- La web y la API se publican en dominios gratuitos distintos, pero el navegador solo ve **un origen**: un Worker de Cloudflare sirve los estáticos y reenvía `/api/*` a Render. Por eso la cookie de sesión es de primera parte y funciona en Safari (ADR 0004).
- El catálogo se carga con un **importador de línea de comandos** que admite varias fuentes mediante adaptadores. Los datos de terceros con licencia restrictiva no entran al repositorio. El servidor los sirve solo a usuarios con sesión (ADR 0007).

## Componentes y límites

```text
Teléfono o navegador (mismo origen: https://<app>.workers.dev)
├─ PWA React (apps/web)
│   ├─ UI: lee y escribe solo en IndexedDB (Dexie, useLiveQuery)
│   ├─ Motor de sincronización: outbox -> POST /api/sync/push ; GET /api/sync/pull?cursor
│   └─ Service worker (Workbox): shell precacheado, imágenes del catálogo en caché
│
Cloudflare Worker con static assets (apps/web/worker)
├─ Rutas que no son /api/* -> estáticos (fallback SPA)
└─ /api/* -> fetch a la API, con cabecera secreta de proxy e IP del cliente
│
API Express (apps/api) en Render Free, Ohio
├─ auth, invitations, account   (cuentas y sesión)
├─ catalog                      (catálogo e imágenes, solo con sesión)
├─ sync                         (push/pull de datos del usuario)
└─ health                       (sin tocar la base)
│
PostgreSQL (Neon Free, aws-us-east-2; local: Docker postgres:18-alpine)

Importador de catálogo (CLI en apps/api, se ejecuta en la máquina del dueño)
└─ data/<fuente>/ (fuera del repo) o catalog/own/ (en el repo) -> PostgreSQL
```

| Componente | Responsabilidad | No hace |
|---|---|---|
| `apps/web` | UI, almacenamiento local, sincronización, cálculos derivados (récords, «la última vez», orden de «Mis ejercicios», filtro «Mi gimnasio»), exportación | Decidir propiedad o validez final de un dato |
| `apps/web/worker` | Servir estáticos y reenviar `/api/*`. No tiene lógica de negocio | Guardar estado |
| `apps/api` | Autenticación, autorización, validación autoritativa de escrituras, aislamiento por usuario, idempotencia, catálogo | Calcular vistas para la UI; tiempo real |
| `packages/shared` | Esquemas zod de contratos y entidades, listas cerradas (músculos, equipamiento, tipos de registro), funciones puras del dominio | Acceso a red o base |
| Importador | Leer una fuente, mapear, validar (CAT-01 a CAT-08), aplicar e informar | Tocar datos de usuarios |
| PostgreSQL | Fuente de verdad del servidor | Lógica de negocio. Solo tiene constraints y un trigger de secuencia |

### Límites y reglas transversales

- **Aislamiento:** toda consulta de datos personales se filtra con el `user_id` de la sesión. Un identificador enviado por el cliente no da acceso. Las tablas hijas llevan `user_id` con una FK compuesta hacia el padre, así que la base impide mezclar datos de dos usuarios. Si un recurso es de otro usuario, la respuesta es la misma que si no existiera (CA-06).
- **Dónde está la autoridad:** el servidor decide qué escritura se acepta (propiedad, rangos, referencias). Los cálculos que solo derivan lecturas (récords, «la última vez», orden y filtros) son funciones puras de `packages/shared` que corren en el cliente, porque deben funcionar sin conexión (CA-35). Es una excepción a [los estándares](../CODING_STANDARDS.md) y queda registrada en ADR 0006.
- **Nombres en código** (el glosario usa «Sesión» para el entrenamiento):

  | Término del dominio | Identificador en código |
  |---|---|
  | Sesión (entrenamiento) | `workout` |
  | Sesión de autenticación | `auth_session` |
  | Ejercicio del catálogo / propio | `catalog_exercise` / `custom_exercise` |
  | Serie | `workout_set` |
  | Rutina | `routine` |
  | Dueño / miembro | `owner` / `member` |
  | Lista núcleo | `is_core` |

- **Errores:** `{"error":{"code":"STABLE_CODE","message":"texto técnico en inglés","details"?:{...}}}`. La UI traduce el `code` a español de Chile (textos de `redactor-ux`). La API nunca devuelve stack traces.
- **Logs:** Pino en stdout, sin contraseñas, tokens, cookies ni cuerpos de sincronización.
- **Hora:** se guarda en UTC (`timestamptz`) y se muestra en `America/Santiago` (NF-05).

## Stack

Detalle y justificación en [ADR 0001](adr/0001-stack-recortado.md). Versiones vigentes en npm el 2026-12-05; `devops` las fija en el lockfile.

| Capa | Pieza | Origen |
|---|---|---|
| Base | Node 24 LTS (`.nvmrc`), pnpm workspaces (`packageManager` fijado), TypeScript estricto con `noUncheckedIndexedAccess` | Munch Mate |
| Web | React 19, Vite 8, TanStack Router (rutas por archivo, sin Start ni SSR), Tailwind 4, Base UI + shadcn, lucide-react, react-hook-form, sonner | Munch Mate |
| Web, nuevo | `dexie` + `dexie-react-hooks` (IndexedDB), `vite-plugin-pwa` (Workbox; la versión 2.0.0 admite Vite 8) | Nuevo, justificado en ADR 0006 |
| API | Express 5, zod 4, `postgres` 3.4.x (postgres.js, sin ORM), argon2, cookie-parser, pino + pino-http | Munch Mate |
| Contratos | `packages/shared` en ESM (zod) | Munch Mate, que lo tiene en CommonJS |
| Pruebas | Vitest en todo el monorepo, Testcontainers (Postgres real) e integración con `fetch` contra `app.listen(0)`, Playwright con viewport móvil | Munch Mate, unificado en Vitest |
| Hosting | Cloudflare Workers static assets + Worker proxy (wrangler), Render Free (runtime Node nativo, `render.yaml`), Neon Free | ADR 0003 |

Se quita: TanStack Start/Nitro, Socket.IO, BullMQ/ioredis/Valkey, workers, Garage/S3, multer/sharp, Caddy/Traefik, Mailpit/nodemailer, web-push, pdfkit, qrcode, mapas, three, Electron y print agent, class-validator/transformer, effect, Jest, supertest, dotenv (se usa `node --env-file-if-exists`) y jsonwebtoken (las sesiones son opacas).

## Estructura de archivos prevista

```text
buffalo-gym/
├─ package.json                  # scripts raíz (ver Comandos)
├─ pnpm-workspace.yaml           # apps/*, packages/*; allowBuilds: argon2
├─ .nvmrc  .editorconfig  tsconfig.base.json
├─ .env.example                  # sin secretos reales
├─ compose.yaml                  # solo postgres:18-alpine para desarrollo
├─ render.yaml                   # blueprint de la API (preparado, no desplegado)
├─ catalog/
│  ├─ own/exercises/*.json       # contenido propio (plan B y ejercicios propios del proyecto)
│  ├─ own/images/*.webp
│  └─ overrides.json             # solo datos propios: is_core, alias, nombre chileno, revisado
├─ data/                         # IGNORADO por git: fuentes de terceros, overrides derivados, informes
├─ backups/                      # IGNORADO por git
├─ infra/scripts/                # env-init.sh, backup.sh, restore.sh
├─ packages/shared/src/
│  ├─ taxonomy.ts                # músculos, partes del cuerpo, equipamiento, tipos de registro (código + etiqueta es-CL)
│  ├─ errors.ts                  # códigos de error estables
│  ├─ schemas/                   # auth.ts, catalog.ts, entities.ts, sync.ts
│  └─ domain/                    # normalize.ts, records.ts, last-time.ts, gym-filter.ts, exercise-order.ts (+ *.test.ts)
├─ apps/api/
│  ├─ src/main.ts  app.ts
│  ├─ src/config/env.ts          # validación zod del entorno
│  ├─ src/http/                  # errors.ts, routes.ts, middleware (auth, origin, proxy, rate limit)
│  ├─ src/db/                    # client.ts, migrate.ts, migrations/0001_init.sql
│  ├─ src/modules/               # auth/, invitations/, account/, catalog/, sync/, health/
│  ├─ src/catalog-import/        # cli.ts, core/ (validate, plan, apply, report), sources/ (own.ts, repdb.ts, *.mapping.ts)
│  ├─ src/admin/cli.ts           # reset-password, list-users
│  └─ test/                      # *.int.test.ts con Testcontainers
└─ apps/web/
   ├─ index.html  vite.config.ts  wrangler.jsonc
   ├─ worker/index.ts            # proxy /api/* (solo producción)
   ├─ public/                    # íconos del logo elegido, _headers (CSP y seguridad)
   ├─ src/main.tsx  router.tsx  routes/
   ├─ src/components/ui/         # shadcn
   ├─ src/features/              # auth, catalog, routines, workout, history, account, sync-status
   ├─ src/local-db/              # meta-db.ts, catalog-db.ts, user-db.ts
   ├─ src/sync/                  # engine.ts, outbox.ts, apply-pull.ts
   ├─ src/pwa/                   # registro del SW, persist(), aviso de 7 días
   └─ e2e/                       # Playwright
```

## Modelo de datos (servidor)

Es una propuesta para `dba`, que escribe `0001_init.sql`. Las migraciones solo agregan cambios.

### Cuentas

| Tabla | Columnas clave | Restricciones e índices |
|---|---|---|
| `users` | `id uuid` PK, `username text`, `display_name text`, `password_hash text`, `role text` (`owner`/`member`), `created_at`, `password_changed_at` | Índice único `lower(username)`. Índice único parcial `((true)) where role='owner'` (un solo dueño). El tope de 2 se aplica en la transacción de registro (ADR 0005) |
| `auth_sessions` | `id uuid` PK, `user_id` FK cascade, `token_hash bytea`, `created_at`, `last_used_at`, `expires_at` | Único `token_hash`; índice `user_id` |
| `invitations` | `id`, `code_hash bytea`, `created_by` FK cascade, `created_at`, `expires_at`, `used_at`, `used_by` FK set null | Único `code_hash` |
| `login_attempts` | `id bigserial`, `username_key text`, `ip inet`, `attempted_at` | Índices `(username_key, attempted_at)` y `(ip, attempted_at)`. Se purga lo que tenga más de 1 día |

### Catálogo (común a todos)

| Tabla | Columnas clave | Restricciones e índices |
|---|---|---|
| `catalog_sources` | `id text` PK (`own`, `repdb`, ...), `name`, `license_name`, `license_url`, `attribution_text`, `attribution_url`, `redistributable bool`, `source_version`, `last_imported_at` | |
| `catalog_versions` | `id serial` PK (versión del catálogo), `source_id`, `created_at`, `report jsonb` | La versión vigente es el mayor `id` |
| `catalog_images` | `id uuid` PK, `sha256 bytea`, `content_type`, `bytes bytea`, `width`, `height`, `byte_size` | Único `sha256`; `content_type` en webp/png/jpeg; `byte_size <= 300 KB` |
| `catalog_exercises` | `id uuid` PK estable, `source_id` FK, `source_key text`, `name`, `name_en`, `aliases text[]`, `primary_muscle`, `secondary_muscles text[]`, `body_part`, `equipment text[]`, `tracking_type`, `instructions text[]`, `image_id` FK null, `image_alt`, `is_core`, `text_reviewed`, `status` (`published`/`retired`), `replaced_by uuid` null, `version_id` FK, `updated_at` | Único `(source_id, source_key)`. CHECK `cardinality(instructions) >= 3` y `cardinality(equipment) >= 1` si está publicado. Los códigos de músculo y equipamiento se validan con zod contra `taxonomy.ts` |

Un ejercicio del catálogo nunca se borra: se marca `retired`, con `replaced_by` opcional. Así las referencias de rutinas e historial siguen siendo válidas (CAT-07).

### Datos del usuario (sincronizables)

Columnas comunes a las 7 tablas: `id uuid` PK generado en el cliente, `user_id uuid not null` FK a `users` **ON DELETE CASCADE**, `client_updated_at timestamptz` (para decidir quién gana), `created_at`, `updated_at`, `deleted_at` (lápida), `seq bigint not null` (asignado por trigger desde la secuencia global `change_seq` en cada INSERT/UPDATE). Índice `(user_id, seq)` en todas. Cada padre tiene `unique (id, user_id)` y cada hijo una FK compuesta `(parent_id, user_id)`.

| Tabla | Columnas propias | Notas |
|---|---|---|
| `custom_exercises` | `name`, `primary_muscle`, `secondary_muscles text[]`, `body_part`, `equipment text[]`, `tracking_type`, `instructions text[]` (puede ir vacío) | Solo lo ve su dueño (CA-12) |
| `exercise_prefs` | PK `(user_id, exercise_id)`; `exercise_source` (`catalog`/`custom`), `favorite bool`, `note text` (≤ 500), `aliases text[]` (≤ 10 de hasta 40 caracteres) | El id de sincronización es `exercise_id`. Cubre RP-02, RP-03 y RP-04 |
| `user_settings` | PK `user_id`; `equipment text[]`, `my_gym_enabled bool` | Una fila por usuario (RP-01) |
| `routines` | `name`, `notes`, `position int`, `items jsonb` | `items` es un arreglo validado con zod: `{id, exerciseId, exerciseSource, sets 1..20, reps?, durationS?, distanceM?, restS 0..900, note?}`. La rutina se sincroniza como un documento |
| `workouts` | `routine_id uuid` null (sin FK; solo informativo), `routine_name` (copia), `started_at`, `ended_at`, `status` (`active`/`finished`), `notes` | Descartar una sesión equivale a borrarla con lápida |
| `workout_exercises` | `workout_id` (FK compuesta, cascade), `position`, `exercise_id`, `exercise_source`, `exercise_name` (copia), `tracking_type` (copia), `rest_s`, `target jsonb` | Las copias hacen que editar la rutina o el catálogo no altere el pasado (CA-17) |
| `workout_sets` | `workout_exercise_id` (FK compuesta, cascade), `position`, `is_warmup`, `weight_kg numeric(6,2)`, `reps int`, `duration_s int`, `distance_m numeric(9,2)`, `done_at` | CHECK `>= 0` y topes razonables (`reps <= 1000`, `weight_kg <= 1000`). Cada serie es una fila: dos dispositivos no se pisan (CA-30) |

Tabla técnica: `applied_mutations` con PK `(user_id, mutation_id)`, `applied_at` y `status`. Da la idempotencia del push (CA-27) y se purga a los 30 días.

`exercise_id` no tiene FK porque puede apuntar al catálogo o a un ejercicio propio. La API valida en cada escritura que exista y que sea visible para ese usuario. Alternativa para `dba`: dos columnas nulas con FK y `CHECK num_nonnulls(...) = 1`.

Estimación de tamaño: catálogo de unos 700 ejercicios con unas 1.200 imágenes de 30 a 50 KB, entre 40 y 60 MB en `catalog_images`. Los datos de dos usuarios pesan menos de 10 MB al año. Todo cabe en el 1 GB de Neon Free.

## Modelo de datos (dispositivo)

Detalle en [ADR 0006](adr/0006-offline-first-y-sincronizacion.md).

| Base IndexedDB | Contenido | Ciclo de vida |
|---|---|---|
| `bg-meta` | `currentUser` (id, username, displayName, role), `deviceId` | Se limpia al cerrar sesión |
| `bg-catalog` | `exercises` (índices `primaryMuscle`, `bodyPart`, `*equipment`), `sources`, `meta.version` | Compartida en el dispositivo: no contiene datos personales |
| `bg-user-<userId>` | Espejo de las 7 tablas (índices `workoutExercises.exerciseId`, `workoutSets.workoutExerciseId`, `workouts.startedAt`), `outbox` (autoincremental), `rejected`, `syncState` (`cursor`, `lastSuccessAt`), `ui` (sesión activa, `restEndsAt`) | Se borra al cerrar sesión (después del aviso si hay pendientes) y al borrar la cuenta (CA-07, CA-29, CA-37) |

Cache Storage del service worker: `app-shell` (precache de Workbox) y `catalog-images` (CacheFirst, máximo 1.500 entradas). Las imágenes de los ejercicios que aparecen en rutinas se precargan después de cada pull (CA-32). Las demás se guardan cuando se ven. El resto de `/api/*` nunca pasa por caché.

## Contrato de API

Base `/api`, JSON en UTF-8. Las rutas marcadas «sesión» exigen la cookie `bg_session`. En producción también exigen la cabecera del proxy (ADR 0004). Los esquemas zod viven en `packages/shared/src/schemas` y son el contrato ejecutable.

Errores comunes: `VALIDATION_FAILED` 400 (con `details.fieldErrors`), `UNAUTHENTICATED` 401, `FORBIDDEN` 403, `ORIGIN_NOT_ALLOWED` 403, `NOT_FOUND` 404, `PAYLOAD_TOO_LARGE` 413, `RATE_LIMITED` 429 (`Retry-After`), `INTERNAL` 500.

### Salud y cuentas

| Método y ruta | Acceso | Request | Response | Errores específicos |
|---|---|---|---|---|
| `GET /healthz` | público | | 200 `{status:"ok", version}`, sin consultar la base | |
| `GET /auth/status` | público | | 200 `{setupRequired: boolean}` | |
| `POST /auth/setup` | público, solo sin usuarios | `{setupCode, username, displayName, password}` | 201 `{user}` + cookie | `SETUP_ALREADY_DONE` 409, `SETUP_CODE_INVALID` 403 |
| `POST /auth/register` | público | `{invitationCode, username, displayName, password}` | 201 `{user}` + cookie | `INVITATION_INVALID` 400, `INVITATION_USED` 409, `INVITATION_EXPIRED` 410, `ACCOUNT_LIMIT_REACHED` 409, `USERNAME_TAKEN` 409 |
| `POST /auth/login` | público | `{username, password}` | 200 `{user}` + cookie | `INVALID_CREDENTIALS` 401 (no distingue si la cuenta existe), `RATE_LIMITED` 429 |
| `POST /auth/logout` | sesión | | 204, borra la cookie | |
| `GET /me` | sesión | | 200 `{id, username, displayName, role}` | |
| `PATCH /me` | sesión | `{displayName}` | 200 `{user}` | |
| `POST /me/password` | sesión | `{currentPassword, newPassword}` | 204; cierra las demás sesiones | `INVALID_CREDENTIALS` 401 |
| `DELETE /me` | sesión | `{password}` | 204; borra en cascada todo lo del usuario | `INVALID_CREDENTIALS` 401 |
| `POST /invitations` | sesión, `owner` | `{}` | 201 `{id, code, expiresAt}` (el código solo se muestra esta vez; vence en 7 días) | `ACCOUNT_LIMIT_REACHED` 409 |
| `GET /invitations` | sesión, `owner` | | 200 `[{id, createdAt, expiresAt, usedAt}]` | |
| `DELETE /invitations/:id` | sesión, `owner` | | 204 | `NOT_FOUND` 404 |

`user` = `{id, username, displayName, role}`. Reglas de entrada: `username` de 3 a 30 caracteres `[a-z0-9._-]`, sin distinguir mayúsculas; `displayName` de 1 a 40; `password` de 10 a 128 caracteres.

### Catálogo

| Método y ruta | Acceso | Response |
|---|---|---|
| `GET /catalog` | sesión | 200 `{version, sources:[{id, name, licenseName, licenseUrl, attributionText, attributionUrl}], exercises:[CatalogExercise]}`. `ETag: "<version>"`; con `If-None-Match` igual, 304. `Cache-Control: private, no-cache` |
| `GET /catalog/images/:id` | sesión | Bytes de la imagen. `Cache-Control: private, max-age=31536000, immutable`. 404 si no existe |

`CatalogExercise` = `{id, sourceId, name, nameEn?, aliases[], primaryMuscle, secondaryMuscles[], bodyPart, equipment[], trackingType, instructions[], imageId?, imageAlt?, isCore, status, replacedBy?}`.

### Sincronización

`POST /sync/push` (sesión). Admite hasta 500 mutaciones y 1 MB.

```json
{
  "deviceId": "uuid",
  "mutations": [
    {
      "mutationId": "uuid",
      "entity": "customExercise | exercisePref | userSettings | routine | workout | workoutExercise | workoutSet",
      "op": "upsert | delete",
      "id": "uuid",
      "clientUpdatedAt": "2026-12-05T21:14:03.120Z",
      "data": { "...fila completa, sin userId ni seq; se omite en delete": true }
    }
  ]
}
```

Response 200:

```json
{
  "results": [
    { "mutationId": "uuid", "status": "applied | duplicate | stale | rejected", "code": "solo si rejected: VALIDATION_FAILED | NOT_FOUND | PARENT_NOT_FOUND | EXERCISE_NOT_FOUND" }
  ]
}
```

`GET /sync/pull?cursor=<int>&limit=<1..1000, por defecto 500>` (sesión). Response 200:

```json
{
  "changes": [
    { "entity": "workoutSet", "id": "uuid", "seq": 1234, "deleted": false, "data": { } }
  ],
  "cursor": 1234,
  "hasMore": false,
  "catalogVersion": 3
}
```

Semántica (detalle en ADR 0006):

- Las mutaciones se aplican en orden, cada una dentro de un savepoint, bajo `pg_advisory_xact_lock` por usuario. Una mutación rechazada no aborta el lote.
- `duplicate`: ese `mutationId` ya se había aplicado. `stale`: el servidor tiene un `client_updated_at` más nuevo, así que la mutación se ignora y el cliente recibirá la versión ganadora en el pull. `rejected`: el cliente la mueve a `rejected`, la muestra y nunca la descarta en silencio (CA-28).
- Si el `id` pertenece a otro usuario, la mutación se rechaza con `NOT_FOUND` y no cambia nada (CA-06).
- Una lápida (`deleted_at`) gana a cualquier upsert posterior de la misma fila.

Exportar (CA-36) no tiene endpoint: el cliente genera el JSON y el CSV desde IndexedDB y avisa si hay cambios sin sincronizar. Restablecer la contraseña olvidada (P-21) es un comando de administración, no un endpoint.

## Seguridad

- Contraseñas con argon2id (m = 19 MiB, t = 2, p = 1, parámetros mínimos de OWASP). Nunca aparecen en logs.
- Sesión opaca: un token aleatorio de 32 bytes en la cookie `bg_session` (`HttpOnly; Secure; SameSite=Lax; Path=/api`, 180 días, renovación deslizante como máximo una vez al día). En la base se guarda solo su SHA-256.
- CSRF: cookie SameSite=Lax, comprobación de `Origin` contra `PUBLIC_ORIGIN` en métodos que no son seguros (patrón `OriginGuard` de Munch Mate) y `Content-Type: application/json` obligatorio.
- Freno de ingreso (NF-09): con 10 fallos por `username` en 15 minutos o 50 por IP, responde 429 sin verificar la contraseña. Los usuarios inexistentes también cuentan, y se calcula un hash ficticio para igualar tiempos.
- Producción: la API rechaza las peticiones que no traen `X-Proxy-Secret` (salvo `/api/healthz`). La IP del cliente se toma solo de la cabecera que pone el Worker.
- Cabeceras desde `public/_headers`: CSP `default-src 'self'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`.
- Sin analítica ni rastreadores (NF-12).

## Entornos y hosting

| Entorno | Web | API | Base | Origen único |
|---|---|---|---|---|
| Local | `vite` en `:5173` | `node` en `:3000` | Docker `postgres:18-alpine` en `:5432` | Proxy de Vite `/api` → `:3000` |
| Prueba en teléfono | Android: `chrome://inspect` con reenvío de puerto (localhost es contexto seguro). iPhone: HTTPS local con certificado de mkcert instalado en el equipo | igual | igual | igual |
| Producción (preparada, **no desplegada**) | Cloudflare Workers static assets `<app>.workers.dev` | Render Free, Ohio, runtime Node | Neon Free, `aws-us-east-2` | Worker con `run_worker_first: ["/api/*"]` |

Variables de entorno (`.env.example`): `DATABASE_URL`, `PORT`, `PUBLIC_ORIGIN`, `SETUP_CODE`, `PROXY_SECRET` (solo producción), `MAX_ACCOUNTS=2`, `SESSION_TTL_DAYS=180`, `LOG_LEVEL`, `NODE_ENV`. En el Worker: `API_ORIGIN` y el secreto `PROXY_SECRET`.

Migraciones: en producción se aplican al arrancar la API (`migrate && start`), con un candado advisory como en Munch Mate. Render Free no ofrece un comando previo al despliegue (supuesto; `devops` lo confirma).

Respaldo (NF-11): `pnpm db:backup` corre `pg_dump -Fc` desde la imagen Docker de Postgres 18 y guarda el archivo en `backups/`. `pnpm db:restore <archivo>` hace `pg_restore --clean --no-owner`. Se prueba una vez en local. Los respaldos contienen datos de terceros y personales: nunca se versionan ni se suben a lugares públicos.

## Comandos previstos

`devops` los crea. Hasta entonces, ninguno existe.

| Comando | Qué hace |
|---|---|
| `pnpm install` | Instala el monorepo (Node 24, pnpm fijado en `packageManager`) |
| `pnpm env:init` | Crea `.env` desde `.env.example` con `SETUP_CODE` aleatorio |
| `pnpm db:up` / `pnpm db:down` | Levanta o detiene Postgres local (Docker Compose) |
| `pnpm db:migrate` | Aplica las migraciones pendientes |
| `pnpm catalog:import -- --source own` | Importa el catálogo propio de `catalog/own/` |
| `pnpm catalog:import -- --source repdb --path data/repdb [--dry-run]` | Importa una fuente de terceros desde fuera del repo |
| `pnpm catalog:validate` | Comprueba CAT-01, CAT-03, CAT-05 y CAT-06 sobre la base. Termina con código ≠ 0 si alguna falla (CA-40) |
| `pnpm dev` | Construye `shared` y arranca API y web en modo watch |
| `pnpm typecheck` | `tsc --noEmit` en todos los paquetes |
| `pnpm test` | Pruebas unitarias con Vitest |
| `pnpm test:int` | Integración de la API con Postgres real (Testcontainers; requiere Docker) |
| `pnpm test:e2e` | Playwright: flujo principal en viewport móvil, incluido el modo sin conexión |
| `pnpm build` | Construye `shared`, la API (`tsc`) y la web (Vite + SW) |
| `pnpm db:backup` / `pnpm db:restore <archivo>` | Respaldo y restauración (NF-11) |
| `pnpm admin -- reset-password <usuario>` | Restablece una contraseña (P-21) y cierra sus sesiones |
| `pnpm --filter @app/<paquete> exec vitest run <archivo>` | Ejecuta un archivo de prueba |

## Plan por pasos

Encaja con los pasos 13 a 22 de [tareas](tareas/buffalo-gym-mvp.md). El plan vigente ejecuta del 13 al 16 en serie, sin worktrees. La columna «Paralelo» indica lo que *podría* ir en paralelo si se habilitaran worktrees.

| # | Agente | Paso | Archivos | Terminado cuando | Verificación | Paralelo |
|---|---|---|---|---|---|---|
| A1 | `devops` | Base del monorepo | raíz, `compose.yaml`, `infra/scripts/env-init.sh`, esqueletos de `apps/api` (solo `/api/healthz`), `apps/web`, `packages/shared`; agregar `data/` y `backups/` a `.gitignore` | Instala, compila y la web responde `/api/healthz` vía el proxy de Vite | `pnpm install && pnpm typecheck && pnpm test && pnpm db:up && pnpm dev`, luego `curl -s localhost:5173/api/healthz` | No |
| A2 | `dba` | Runner de migraciones y `0001_init.sql` | `apps/api/src/db/**` | Aplica sobre una base vacía. Una prueba demuestra que la FK compuesta impide un hijo con otro `user_id` y que `seq` crece | `pnpm db:migrate && pnpm --filter @app/api test:int` | No (después de A1) |
| A3 | `backend` | Contratos y dominio compartidos | `packages/shared/**` | Esquemas de todas las rutas y entidades; `normalize`, récords, «la última vez», orden y filtro «Mi gimnasio» con pruebas | `pnpm --filter @app/shared test` | Con A2 |
| A4 | `backend` | Cuentas: setup, invitación, ingreso, freno, `me`, borrado, guardas de origen y proxy, CLI de admin | `apps/api/src/modules/{auth,invitations,account}`, `src/http/**`, `src/admin/**` | CA-03 a CA-06 y NF-09 con pruebas de integración | `pnpm --filter @app/api test:int` | No |
| A5 | `backend` | Importador (núcleo + adaptador `own`) y endpoints de catálogo | `apps/api/src/catalog-import/**`, `src/modules/catalog/**`, `catalog/own/` (unos 5 ejercicios de ejemplo, propios) | Importar dos veces no duplica (CA-42); informe de rechazados (CAT-08); `GET /catalog` con ETag | `pnpm catalog:import -- --source own` dos veces, `pnpm catalog:validate`, `test:int` | Con A6 si hay worktrees |
| A6 | `backend` | Sincronización push/pull | `apps/api/src/modules/sync/**` | Idempotencia (CA-27), LWW, lápidas y matriz de acceso cruzado para las 7 entidades (NF-08) | `pnpm --filter @app/api test:int` | Con A5 |
| A7 | `frontend` | Shell, rutas, PWA, IndexedDB, pantallas de cuenta | `apps/web/src/{routes,local-db,pwa,features/auth}`, `vite.config.ts` | Instalable en Chrome (CA-01), funciona sin red después del primer ingreso | `pnpm --filter @app/web test && pnpm --filter @app/web build`; Lighthouse/Playwright | Tras A3 y el sistema de diseño (paso 11), en paralelo con A4 a A6 |
| A8 | `frontend` | Catálogo, ficha, créditos y personalización | `src/features/catalog/**` | CA-08 a CA-15; búsqueda bajo 500 ms con 1.000 ejercicios (NF-03) | Vitest + Playwright | Tras A7 |
| A9 | `frontend` | Rutinas, sesión, temporizador, récords e historial | `src/features/{routines,workout,history}/**` | CA-16 a CA-25 y CA-33 a CA-35, sin red | Vitest + Playwright | Tras A7 |
| A10 | `frontend` | Motor de sincronización, indicador de pendientes, `persist()`, aviso de 7 días, cierre de sesión, exportar y borrar | `src/sync/**`, `src/features/{account,sync-status}/**` | CA-26 a CA-32, CA-36 y CA-37 | Playwright con `context.setOffline` | Tras A6 y A7 |
| A11 | `backend` | Adaptador de la fuente elegida (RepDB u otra) y su mapeo | `apps/api/src/catalog-import/sources/<fuente>*.ts` | Carga local completa con un informe que cumple CAT-01, CAT-03, CAT-05 y CAT-06 | `pnpm catalog:import -- --source <fuente> --path data/<fuente> && pnpm catalog:validate` | Con A6 a A10, una vez que `investigador` y `legal` cierren P-01 |
| A12 | `qa` | E2E y casos borde: NF-02 (sesión completa en modo avión, cierre forzado y reconexión), dos dispositivos (CA-30), dos usuarios en un mismo teléfono (CA-07) | `apps/web/e2e/**`, `apps/api/test/**` | Suite en verde | `pnpm test && pnpm test:int && pnpm test:e2e` | No |
| A13 | `accesibilidad`, `reviewer`, `seguridad` | Auditorías | solo lectura | Sin hallazgos críticos ni altos abiertos | Informes | Entre sí, en paralelo |
| A14 | `devops` (high) | Hosting preparado sin desplegar: `wrangler.jsonc`, `worker/index.ts`, `_headers`, `render.yaml`, `backup.sh` y `restore.sh` | archivos de infraestructura | Respaldo y restauración probados en local (NF-11); `wrangler deploy --dry-run` sin errores; nada desplegado | `pnpm db:backup && pnpm db:restore …`; `pnpm --filter @app/web exec wrangler deploy --dry-run` | Con A13 |
| A15 | `documentador` | `operations.md`, README, línea de stack en `AGENTS.md`, comandos en la skill de verificación, `NOTICE.md` (atribuciones) | docs | Las docs coinciden con los comandos reales | Seguir `verify-buffalo-gym` | No |

## Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| La licencia de RepDB no permite servir los datos en una PWA, guardarlos sin conexión o tenerlos en una base y sus respaldos | Sin catálogo principal | El importador no depende de la fuente; plan B `own` u otra fuente abierta (ADR 0007). No se escribe el adaptador hasta cerrar P-01 |
| Bugs de sincronización: duplicados, pérdidas o conflictos | Se pierden series | Ids generados en el cliente, `mutationId` idempotente, una fila por serie, lápidas y pruebas de CA-27 a CA-30 y NF-02 |
| iOS desaloja IndexedDB | Se pierden datos no sincronizados | `persist()`, sincronizar después de cada escritura, aviso a los 7 días, exportación (RC-12) |
| Arranque en frío de Render (~1 min) y latencia Chile–EE. UU. | El ingreso o la primera sincronización son lentos | Offline-first; el ingreso muestra «Conectando con el servidor, puede tardar hasta un minuto»; timeout de 90 s |
| Cambian los planes gratuitos (Render, Neon, Cloudflare) | Hay que migrar | Cada pieza se puede reemplazar (Express estándar, Postgres estándar, SPA estática); respaldo exportable |
| El Worker tiene 10 ms de CPU por petición en el plan gratuito | El proxy falla | Solo reenvía el stream sin leer el cuerpo; esperar la red no cuenta como CPU según la documentación de Cloudflare. Hay que comprobarlo en la prueba desechable |
| Cloudflare pide tarjeta (no verificado) | Incumple P-13 | Alternativa: Netlify u otro host estático con rewrite de proxy a una URL externa (no verificado) |
| La validación de referencias `exercise_id` queda en la aplicación y no en la base | Pueden quedar referencias inválidas | Pruebas de integración; los ejercicios del catálogo nunca se borran; copias del nombre |

## Preguntas abiertas

Ninguna detiene este borrador. Cada una tiene su valor por defecto.

| ID | Pregunta | Por defecto | Quién |
|---|---|---|---|
| AQ-01 | ¿La licencia de RepDB permite servir el catálogo en la PWA, guardarlo sin conexión y tenerlo en la base y en los respaldos? | Se supone que sí, servido solo a usuarios con sesión; si no, plan B | `investigador`, `legal` |
| AQ-02 | ¿El repositorio será público? (P-02) | Sí. Los datos de terceros van en `data/`, ignorado por git | usuario |
| AQ-03 | ¿Cloudflare deja crear la cuenta y usar Workers sin tarjeta? | Se supone que sí; `devops` lo verifica | `devops` |
| AQ-04 | ¿Qué región usar? | Render Ohio + Neon `aws-us-east-2` (deben ser la misma) | usuario |
| AQ-05 | ¿Puede el dueño borrar su cuenta si existe la del amigo? | Sí. La otra cuenta sigue, pero nadie puede invitar hasta un nuevo setup manual | usuario, `legal` |
| AQ-06 | ¿Cómo se prueba la instalación en iPhone (CA-02)? | mkcert con la CA instalada en el iPhone. Un túnel temporal (`cloudflared`) exige aprobación porque expone el equipo | usuario |
| AQ-07 | ¿Con qué licencia se publica el contenido propio del catálogo (plan B)? | La misma del repo (Apache-2.0) | `legal` |
| AQ-08 | ¿Las imágenes van en Postgres (bytea) o en un almacenamiento de objetos? | En Postgres: un solo almacén y respaldo, servidas con sesión | `dba` |
| AQ-09 | ¿Se aplican las migraciones al arrancar en producción? | Sí, con candado advisory | `devops` |
| AQ-10 | ¿La sesión dura 180 días con renovación deslizante? | Sí, porque es una app offline de uso semanal | `seguridad` |
| AQ-11 | ¿LWW por reloj del dispositivo? | Sí. Un desfase de reloj puede hacer perder una edición concurrente de la misma fila (no de series distintas) | usuario |
| AQ-12 | ¿Exportar desde el cliente en vez de un endpoint? | Sí, desde el cliente | `legal` (derecho de acceso) |
| AQ-13 | ¿El identificador de la cuenta es un nombre de usuario, sin correo? | Sí (NF-12, sin correo en el MVP) | usuario |
| AQ-14 | ¿postgres.js 3.4.x (como en Munch Mate) o 4.x (salió en noviembre de 2026)? | 3.4.x | `devops` |
| AQ-15 | ¿Se aprueban las dependencias nuevas `dexie`, `dexie-react-hooks` y `vite-plugin-pwa`? | Sí (ADR 0006) | usuario |
| AQ-16 | ¿Las imágenes de terceros se redimensionan al importar? | No, se aceptan si pesan 300 KB o menos; si hace falta, `sharp` solo como dependencia de desarrollo del importador | `backend` |

La puesta en marcha y la operación están en [operations.md](operations.md).

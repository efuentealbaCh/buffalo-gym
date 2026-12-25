# Arquitectura

- **Estado: Aprobado (✅arquitectura dada por el usuario el 2026-12-06, incluido el esquema inicial solo en la base local).** Es la versión final, que reemplaza el borrador PROVISIONAL del 2026-12-05. Nada está implementado.
- Fecha: 2026-12-06.
- Base:
  - los [requisitos aprobados del MVP](requisitos/buffalo-gym-mvp.md) (✅requisitos del 2026-12-06, con sus [decisiones](requisitos/buffalo-gym-mvp.md#decisiones-del-usuario));
  - la investigación de [stack y hosting](investigacion/stack-y-hosting.md) y de [contenido](investigacion/contenido-ejercicios.md);
  - la [UX](ux/buffalo-gym-mvp.md), el [sistema de diseño Brasa](ux/sistema-diseno.md) y el [logo](marketing/marca/logo.md).
- **La aprobación de este documento incluye el OK al [esquema inicial](#esquema-inicial).** Ese OK sirve solo para aplicarlo en la base **local**. Cualquier cambio posterior del esquema vuelve a pedirse.
- Lo que no tenía respuesta se resolvió con un valor por defecto, anotado en [Preguntas abiertas](#preguntas-abiertas).
- **Cambios posteriores a la aprobación** (2026-12-06, paso 15b, con decisiones del usuario de esa fecha):
  - migración `0002_invitation_code_hint.sql`: columna `invitations.code_hint`, autorizada por el usuario;
  - `exercisePref` y `userSettings` no admiten `delete` (ADR 0006);
  - contrato completado según el código: `POST /auth/invitations/validate`, `codeHint`, `catalogVersion` 0 y 404 del catálogo, cursor que vuelve a 0, tope de `pending`, purga de `applied_mutations` y `setval` tras restaurar (hallazgos 3 y 6 de la revisión de 15b).
- **Cambio propuesto del 2026-12-08** (hallazgo S-04; el usuario autorizó la migración `0003` solo en local; diseño aprobado el 2026-12-08): `seq` pasa de la secuencia global `change_seq` a un **contador por usuario** (`user_sync_state`), para que nadie deduzca la actividad ajena por los huecos de su cursor ni por el reinicio del cursor ([ADR 0013](adr/0013-cursor-de-sincronizacion-por-usuario.md)). Contrato de API sin cambios.
- **Cambio propuesto del 2026-12-12** (ficha visual; ✅requisitos dado, **✅arquitectura pendiente**; [ADR 0014](adr/0014-ficha-visual-mapa-consejos-imagenes.md)):
  - mapa muscular propio en la ficha, con la tabla músculo → región en `packages/shared/src/muscle-map.ts`;
  - consejos de técnica en la columna existente `instructions` (tupla de 4 desde `catalog/own/tecnica.csv`). **Sin migración:** el `CHECK` actual (`0 o ≥ 3`) admite 4. Tampoco cambia la versión de Dexie;
  - informe CA-92 dentro de `catalog:check`;
  - fase 2 provisional (sujeta a `legal`): imágenes de Everkinetic como estáticos del mismo origen con caché en tiempo de ejecución, sin tablas ni endpoint.
- **Cambio aceptado el 2026-12-25, «Ver ejecución»** (decisiones del usuario del 2026-12-12; **✅arquitectura dada el 2026-12-25**; [ADR 0015](adr/0015-ver-ejecucion.md)). Revisa la fase 2 del ADR 0014:
  - botón «Ver ejecución» en la ficha, la rutina y la sesión, con la hoja «Cómo se hace»;
  - dos poses de Everkinetic alternadas y un núcleo de 20 a 30 clips abiertos recomprimidos (MP4 H.264, ~300 KB). Solo ejercicios musculares: 264 elegibles de 285;
  - manifiesto de medios versionado en la web, con su contrato en `packages/shared/src/exercise-media.ts`. Los archivos se descargan al compilar desde commits fijos con sha256 (`pnpm media:fetch`); los clips procesados viven en un repo público aparte (punto de control);
  - cachés `exercise-media-img-v1` (Workbox, 300 entradas) y `exercise-media-clip-v1` (la escribe solo la app, tope de 30 MB, la SW la sirve con rangos), y ajuste «Guardar demostraciones» en `localStorage`;
  - **sin migración, sin cambio de API, de Dexie ni de CSP, y sin dependencias nuevas.**
- **Cambio aceptado el 2026-12-25, animaciones propias** (decisión del usuario del 2026-12-12; **✅arquitectura dada el 2026-12-25**; [ADR 0016](adr/0016-animaciones-propias-por-patron.md)). Revisa en parte el 0015:
  - figura vectorial propia con un esqueleto 2D (ángulos anatómicos por fotograma clave), organizada en 30 patrones de movimiento con montajes de equipo; cubre 261 de los 264 elegibles;
  - contrato y motor puros en `packages/shared/src/exercise-animation{,-engine}.ts`; datos en `apps/web/src/assets/exercise-animation/patterns/*.json`, precacheados dentro del JS;
  - reproductor SVG con `requestAnimationFrame`, pausa, movimiento reducido y mapa muscular compacto sincronizado por fase;
  - en la hoja «Cómo se hace», la animación propia es la fuente principal y las poses y clips del 0015 quedan de reserva;
  - **sin migración, sin cambio de API, Dexie, CSP, service worker ni dependencias.**

## Decisiones

| ADR | Decisión | Estado |
|---|---|---|
| [0001](adr/0001-stack-recortado.md) | Stack de Munch Mate recortado (+ Dexie, PWA y fuentes Barlow) | Propuesto |
| [0002](adr/0002-pwa-sin-electron.md) | Solo PWA, sin Electron | **Reemplazado por 0008** |
| [0003](adr/0003-hosting-gratuito.md) | Cloudflare + Render Free + Neon Free, con capacidad calculada para 10 usuarios | Propuesto |
| [0004](adr/0004-sesion-mismo-origen.md) | Cookie de sesión en el mismo origen mediante el proxy `/api/*` | Propuesto |
| [0005](adr/0005-autenticacion-dos-cuentas.md) | Contraseña, invitaciones, roles dueño/miembro, tope configurable y límites de abuso | Propuesto |
| [0006](adr/0006-offline-first-y-sincronizacion.md) | Offline-first: IndexedDB, outbox y sincronización por cursor y por dispositivo | Propuesto |
| [0007](adr/0007-catalogo-e-importador.md) | Importador independiente de la fuente; fase 1 con el CSV propio y su taxonomía. Instrucciones e imágenes revisadas por 0014 | Propuesto |
| [0008](adr/0008-escritorio-electron-envoltorio-url.md) | App de escritorio Electron: envoltorio fino que carga la PWA publicada (Should) | Propuesto |
| [0009](adr/0009-comparacion-consentimiento-y-aislamiento.md) | Comparación entre personas: conexiones, permisos revocables y consultas en línea | Propuesto |
| [0010](adr/0010-unidades-kg-lb.md) | kg/lb: se guarda lo ingresado y el kg canónico exacto | Propuesto |
| [0011](adr/0011-dispositivos.md) | Dispositivos por usuario ligados a la sesión, sin huellas | Propuesto |
| [0012](adr/0012-repo-publico-gitflow-y-ci.md) | Repositorio público, gitflow, conventional commits y CI | Propuesto |
| [0013](adr/0013-cursor-de-sincronizacion-por-usuario.md) | Cursor de sincronización por usuario: contador `user_sync_state` en lugar de `change_seq` (S-04). Revisa el pull y la restauración del 0006 | Aprobado |
| [0014](adr/0014-ficha-visual-mapa-consejos-imagenes.md) | Ficha visual: mapa muscular propio (`muscle-map.ts` y SVG con `data-region`), consejos en `instructions` desde `tecnica.csv` sin migración, informe CA-92 y (fase 2, provisional) imágenes Everkinetic como estáticos con caché limitada. Revisa el 0007 | Propuesto |
| [0015](adr/0015-ver-ejecucion.md) | «Ver ejecución»: poses de Everkinetic y clips abiertos recomprimidos como estáticos del mismo origen; manifiesto de medios con contrato en `shared`; caché de clips escrita por la app con tope en bytes y servida con rangos; sin migración ni cambio de CSP. Revisa la D5 del 0014 | Aceptado |
| [0016](adr/0016-animaciones-propias-por-patron.md) | Animaciones de ejecución propias por patrón: rig 2D con ángulos por fotograma clave, contrato y motor en `shared`, JSON por patrón en la web (precache), SVG con `requestAnimationFrame` y mapa sincronizado por fase; fuente principal de la hoja, con poses y clips del 0015 de reserva. Revisa en parte el 0015 | Aceptado |

## Resumen

- **La app nunca espera a la red para lo diario.** La PWA en React siempre lee y escribe en **IndexedDB**, en el dispositivo. El servidor respalda, sincroniza entre los dispositivos de una misma persona, entrega el catálogo y resuelve lo que solo tiene sentido en línea: cuentas, administración y comparación (NF-02, NF-03, NF-10).
- **Una API y una base.** Hay una sola API Express con PostgreSQL: sin colas, sin tiempo real, sin S3 y sin workers. Hasta unas 10 cuentas por invitación, con un dueño que administra.
- **Un solo origen para el navegador.** Un Worker de Cloudflare sirve los estáticos y reenvía `/api/*` a Render, así que la cookie de sesión es de primera parte también en Safari (ADR 0004).
- **El catálogo de la fase 1** son los 285 nombres propios de `catalog/own/nombres-ejercicios.csv`. Lo carga un importador de línea de comandos y lleva una ilustración genérica por parte del cuerpo (ADR 0007).
- **Comparar entre personas es en línea.** Se pide en el momento, con permisos por categoría revocables, y **nunca deja datos ajenos en el dispositivo** (ADR 0009).
- **Pesos sin deriva.** Se guarda el valor tal como se ingresó (kg o lb), y el kg canónico se calcula de forma exacta (ADR 0010).
- **La app de escritorio es opcional (Should).** Envuelve la web publicada y no duplica lógica. No existe en el repositorio hasta que se aborde (ADR 0008).

## Componentes y límites

```text
Teléfono, navegador o app de escritorio (mismo origen: https://<app>.workers.dev)
├─ PWA React (apps/web)
│   ├─ UI: lee y escribe solo datos propios en IndexedDB (Dexie, useLiveQuery)
│   ├─ Vistas en línea: administración, conexiones y comparación (fetch, sin caché ni IndexedDB)
│   ├─ Motor de sincronización: outbox -> POST /api/sync/push ; GET /api/sync/pull?cursor
│   └─ Service worker (Workbox): shell, fuentes, ilustraciones y mapa muscular (dentro del JS) precacheados; /api/* nunca se cachea
│       [fase 2, ADR 0014: /exercise-images/* en caché de ejecución exercise-images-v1, máx. 120 entradas, sin precache]
│       [aceptado, ADR 0015 (reemplaza la línea anterior): /exercise-media/*.{png,webp} en exercise-media-img-v1 (300 entradas);
│        /exercise-media/*.mp4 servidos con rangos desde exercise-media-clip-v1, que solo escribe la app (tope 30 MB); sin precache]
├─ (Should) apps/desktop: ventana Electron que carga la misma URL; sin lógica propia
│
Cloudflare Worker con static assets (apps/web/worker)
├─ Rutas que no son /api/* -> estáticos (fallback SPA, gratis e ilimitados)
└─ /api/* -> fetch a la API, con X-Proxy-Secret y X-Client-IP
│
API Express (apps/api) en Render Free, Ohio
├─ auth, invitations, account, admin, devices  (cuentas, roles, sesión, dispositivos)
├─ catalog                                     (catálogo, solo con sesión)
├─ sync                                        (push/pull de datos propios)
├─ sharing                                     (conexiones, permisos y comparación; único lector de datos ajenos)
└─ health                                      (sin tocar la base)
│
PostgreSQL (Neon Free, aws-us-east-2; local: Docker postgres:18-alpine)

Importador del catálogo (CLI en apps/api, en la máquina del dueño)
└─ catalog/own/*.csv (en el repo; incluye tecnica.csv, ADR 0014) [fuente no redistribuible: data/<fuente>/, fuera del repo] -> PostgreSQL

Imágenes de ejecución (fase 2, provisional, ADR 0014; sin tablas ni API)
└─ manifiesto en apps/web (versionado) -> pnpm images:fetch (commit fijo + sha256) -> apps/web/public/exercise-images/ (ignorado por git) -> estáticos

Medios de «Ver ejecución» (aceptado, ADR 0015; reemplaza el bloque anterior; sin tablas ni API)
└─ apps/web/src/assets/exercise-media/exercise-media.manifest.json (versionado; contrato en packages/shared/src/exercise-media.ts)
   -> pnpm media:fetch (commit fijo + sha256) desde everkinetic/data (poses sin modificar) y buffalo-gym-media (clips procesados, repo público aparte)
   -> apps/web/public/exercise-media/ (ignorado por git) -> estáticos del mismo origen

Animaciones propias de «Ver ejecución» (aceptado, ADR 0016; fuente principal de la hoja; sin tablas, API ni red)
└─ apps/web/src/assets/exercise-animation/patterns/*.json (versionado; contrato y motor en packages/shared/src/exercise-animation*.ts)
   -> chunk JS diferido (precacheado por **/*.js) -> SVG animado en el cliente
```

| Componente | Responsabilidad | No hace |
|---|---|---|
| `apps/web` | UI, almacenamiento local, sincronización, cálculos derivados (récords, «la última vez», orden, «Mi gimnasio», unidades), detección de dispositivo, exportación | Decidir la propiedad o validez final de un dato; guardar datos ajenos |
| `apps/web/worker` | Servir estáticos y reenviar `/api/*` | Lógica de negocio; guardar estado |
| `apps/api` | Autenticación, roles, validación autoritativa de escrituras, aislamiento, idempotencia, límites, catálogo, permisos de compartir y cálculo de la comparación | Vistas de la UI; tiempo real |
| `apps/desktop` (Should) | Ventana, políticas de navegación y permisos, empaquetado | Pantallas, lógica de negocio, IPC |
| `packages/shared` | Esquemas zod de contratos, taxonomía, versiones legales, códigos de error y funciones puras del dominio (también `records.ts` y `units.ts`, que usa la API). Desde el ADR 0014, también la tabla músculo → región (`muscle-map.ts`, con `exerciseMap()`) y los límites de los consejos (`technique.ts`). Con el ADR 0015 (aceptado), también el contrato del manifiesto de medios y la regla de alcance (`exercise-media.ts`). Con el ADR 0016 (aceptado), también el contrato de las animaciones propias, los largos del esqueleto (`ANIMATION_RIG`) y su motor puro (`exercise-animation*.ts`) | Red o base de datos; geometría del dibujo (vive en `apps/web/src/assets/muscle-map/`) |
| Importador | Leer una fuente, mapear a la taxonomía, validar (CAT-01 a CAT-09), aplicar e informar. Desde el ADR 0014, también los consejos de `tecnica.csv` (CA-97, CA-98) y el informe de mapa y consejos (CA-91, CA-92, CA-102) | Tocar datos de usuarios |
| PostgreSQL | Fuente de verdad del servidor | Lógica de negocio. Solo tiene restricciones, FK compuestas y un trigger de `seq` |

### Reglas transversales

- **Aislamiento:**
  - Toda consulta de datos personales se filtra con el `user_id` de la sesión. Un identificador que envía el cliente no da acceso.
  - Las tablas hijas llevan FK compuestas `(parent_id, user_id)`, así que la base impide mezclar datos de dos personas.
  - Un recurso ajeno responde igual que uno inexistente (CA-06).
  - **Los datos de otra persona solo se leen desde `modules/sharing/access`**, con el permiso dentro del mismo SQL (ADR 0009).
- **Autoridad:**
  - El servidor decide qué escritura se acepta.
  - Las lecturas derivadas son funciones puras de `packages/shared` que corren en el cliente sin conexión, y la API reutiliza `records.ts` y `units.ts` para comparar. Es una excepción registrada en el ADR 0006 a la regla de [los estándares](../CODING_STANDARDS.md).
- **Pesos:** solo `units.ts` convierte, con aritmética entera exacta. No se usan flotantes ni `toFixed` para pesos (ADR 0010).
- **Errores:**
  - Formato: `{"error":{"code":"STABLE_CODE","message":"texto técnico en inglés","details"?:{...}}}`.
  - La UI traduce el `code` a español de Chile, con textos de `redactor-ux`. Nunca se devuelven stack traces.
- **Logs:** Pino en stdout. Nunca registran contraseñas, tokens, cookies, cuerpos de sincronización ni datos de comparación.
- **Hora:** se guarda en UTC (`timestamptz`). Se muestra y se agrupa por semanas de lunes a domingo en `America/Santiago` (NF-05).
- **Nombres en código:**

  | Término del dominio | Identificador |
  |---|---|
  | Sesión (entrenamiento) / serie / rutina | `workout` / `workout_set` / `routine` |
  | Sesión de autenticación | `auth_session` |
  | Ejercicio del catálogo / propio | `catalog_exercise` / `custom_exercise` |
  | Dueño / miembro / tope de cuentas | `owner` / `member` / `max_accounts` |
  | Conexión / categoría compartida / permiso | `connection` / `records`, `consistency` / `share_grant` |
  | Dispositivo / modo | `device` / `app_mode` (`browser`, `installed_pwa`, `desktop_app`) |
  | Unidad canónica | `weight_kg` (base) y `nanoKg` (cliente) |
  | Lista núcleo / ilustración genérica | `is_core` / ilustración por `body_part` |
  | Mapa muscular / región / vista (ADR 0014) | `muscle map` (`MUSCLE_MAP`, `exerciseMap`) / `data-region="<id-kebab>"` / `front`, `back` |
  | Consejos de técnica (ADR 0014) | `instructions`: `[]` o `[startPosition, execution, commonMistakes, breathing]` (`TechniqueTips`) |
  | App de escritorio | `apps/desktop` (envoltorio) |

## Stack

El detalle está en el [ADR 0001](adr/0001-stack-recortado.md). Las versiones son las vigentes en npm el 2026-12-06; `devops` las fija en el lockfile.

| Capa | Pieza |
|---|---|
| Base | Node 24 LTS (`.nvmrc`), pnpm workspaces (`packageManager` fijado), TypeScript 6.0.x estricto con `noUncheckedIndexedAccess` |
| Web | React 19, Vite 8, TanStack Router (rutas por archivo, SPA), Tailwind 4, Base UI + shadcn, lucide-react, react-hook-form y sonner |
| Web, piezas nuevas | `dexie` + `dexie-react-hooks`, `vite-plugin-pwa` (ADR 0006) y `@fontsource/barlow` + `@fontsource/barlow-condensed` (AQ-15) |
| API | Express 5, zod 4, `postgres` 3.4.10 (sin ORM), argon2, cookie-parser y pino + pino-http. Límite de peticiones propio, sin dependencia |
| Contratos | `packages/shared`, en ESM |
| Pruebas | Vitest en todo; Testcontainers con Postgres real e integración con `fetch` contra `app.listen(0)`; Playwright con viewport móvil, Chromium y WebKit |
| Hosting (preparado, sin desplegar) | Cloudflare Workers static assets + Worker proxy (wrangler), Render Free (`render.yaml`) y Neon Free (ADR 0003) |
| Escritorio (Should) | `electron` 45.x y `electron-builder` 26.x, solo en `apps/desktop` (ADR 0008) |
| CI | GitHub Actions con scripts propios (ADR 0012) |

## Identidad visual (dirección A «Brasa», logo C)

Afecta solo a `apps/web` y al ícono de `apps/desktop`. La fuente de verdad es el [sistema de diseño](ux/sistema-diseno.md) de `ux` (paso 11 de [tareas](tareas/buffalo-gym-mvp.md)) y su prototipo navegable. `frontend` lo implementa así:

- **Tokens:** las variables CSS de `:root` (oscuro) y `[data-theme="light"]` (claro) del sistema de diseño se copian a `apps/web/src/styles/theme.css` y se exponen a Tailwind 4 con `@theme`. Los componentes solo usan `var(--token)`.
- **Tema:** el oscuro va por defecto (CA-76). El claro y «seguir al sistema» se eligen en Ajustes (decisión del usuario del 2026-12-06: los tres modos desde el inicio; con «sistema» se usa `prefers-color-scheme`). La elección se guarda en `user_settings.theme`, que se sincroniza con el resto de los ajustes (ADR 0006), y se aplica con `data-theme` en `<html>`.
- **Tipografías:** Barlow Condensed (títulos y cifras, `tabular-nums`) y Barlow (texto). Ambas tienen licencia OFL-1.1, se sirven desde la app con el subconjunto latino y nunca desde Google Fonts (NF-12, AQ-15).
- **Íconos** a partir de `docs/marketing/marca/logo-c-barra-*.svg`:

  | Uso | Archivo |
  |---|---|
  | Cabecera y favicon de 32 y 48 px | `favicon.svg` |
  | Favicon de 16 px | La propuesta «C-16» de `ux`, si `marketing` la adopta (CA-75) |
  | Íconos de la PWA | `icons/icon-192.png` e `icons/icon-512.png` (`any`, con esquinas) y `icons/icon-maskable-512.png` |
  | iPhone | `icons/apple-touch-icon-180.png`, sin transparencias |

  - Se exportan una vez y se versionan; no se agrega un generador como dependencia.
  - `theme_color` y `background_color`: `#1A1412`.
- **Ilustraciones genéricas:** 8 SVG propios, uno por parte del cuerpo, en `apps/web/src/assets/illustrations/` (ADR 0007). Con el ADR 0014 (propuesto), en la ficha las reemplaza el mapa muscular y en las listas se mantienen (D-FV-07).
- **Mapa muscular (ADR 0014, propuesto):** `apps/web/src/assets/muscle-map/{front,back}.svg` son copias exactas de `docs/ux/mapa-muscular/mapa-{frontal,posterior}.svg`.
  - Tienen 16 regiones frontales y 14 posteriores, cada una un `<g class="r" data-region="<id>">` con los ids de `regiones.md` de `ux`.
  - Pesan 40 960 bytes o menos entre los dos (hoy 10 347) y se importan con `?raw`.
  - Se convierten en elementos React con lista blanca y sin `innerHTML`. Su `<style>` en línea no se aplica, porque la CSP lo bloquea: las reglas se copian a `apps/web/src/styles/` con tokens `--mm-*` por `data-theme`.

## Estructura de archivos prevista

```text
buffalo-gym/
├─ package.json  pnpm-workspace.yaml  .nvmrc  .editorconfig  tsconfig.base.json
├─ .env.example                       # solo marcadores, nunca valores reales
├─ compose.yaml                       # solo postgres:18-alpine para desarrollo
├─ render.yaml                        # blueprint de la API (preparado, no desplegado)
├─ .github/workflows/ci.yml           # ADR 0012 (desktop.yml cuando exista apps/desktop)
├─ catalog/
│  ├─ README.md                       # formato y reglas (sin nombre_en editable)
│  └─ own/
│     ├─ nombres-ejercicios.csv       # EXISTE: 285 filas, fuente de la fase 1
│     ├─ overrides.csv                # nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado
│     ├─ reemplazos.csv               # clave_vieja;clave_nueva (vacío al inicio)
│     └─ tecnica.csv                  # ADR 0014: nombre_en;posicion_inicial;ejecucion;errores_comunes;respiracion;revisado
├─ data/  backups/                    # IGNORADOS por git
├─ infra/scripts/                     # env-init.sh, backup.sh, restore.sh, check-repo-hygiene.sh, check-commits.sh
├─ packages/shared/src/
│  ├─ taxonomy.ts                     # partes del cuerpo, músculos, equipamiento, tipos de registro (código + etiqueta es-CL)
│  ├─ muscle-map.ts  technique.ts     # ADR 0014: músculo -> región/vista y exerciseMap(); límites y tupla de consejos (CA-98)
│  ├─ legal.ts  desktop.ts  errors.ts # versiones legales, DESKTOP_MIN_VERSION y token UA, códigos de error
│  ├─ schemas/                        # auth, admin, devices, catalog, entities, sync, sharing
│  └─ domain/                         # normalize, records, last-time, gym-filter, exercise-order, units, consistency (+ *.test.ts)
├─ apps/api/
│  ├─ src/main.ts  app.ts  config/env.ts
│  ├─ src/http/                       # errors, routes, middleware/ (session, require-owner, password-change, origin, proxy, rate-limit)
│  ├─ src/db/                         # client.ts, migrate.ts, migrations/{0001_init,0002_invitation_code_hint,0003_user_sync_seq}.sql
│  ├─ src/modules/                    # auth, invitations, account, admin, devices, catalog, sync, sharing (access.ts, connections.ts, compare.ts), health
│  ├─ src/catalog-import/             # cli.ts, core/ (validate, plan, apply, report; ADR 0014: technique, visual-report), sources/ (own.ts, own.mapping.ts)
│  ├─ src/admin/cli.ts                # reset-password del dueño (recuperación de emergencia)
│  └─ test/                           # *.int.test.ts con Testcontainers
├─ apps/web/
│  ├─ index.html  vite.config.ts  wrangler.jsonc
│  ├─ worker/index.ts                 # proxy /api/* (solo producción)
│  ├─ public/                         # favicon.svg, icons/, _headers (CSP y seguridad); [fase 2] exercise-images/ IGNORADO por git
│  ├─ scripts/                        # [fase 2, ADR 0014] fetch-exercise-images.ts (commit fijo + sha256)
│  ├─ src/main.tsx  router.tsx  routes/
│  ├─ src/styles/theme.css  src/assets/{illustrations,muscle-map,fonts?}/   # muscle-map/{front,back}.svg (ADR 0014)
│  │                                  # [fase 2] src/assets/exercise-images/everkinetic.manifest.json
│  ├─ src/components/ui/              # shadcn
│  ├─ src/features/                   # auth, legal, install-guide, catalog (+ muscle-map/, [fase 2] images/), routines, workout, history, account, devices, admin, sharing, sync-status
│  ├─ src/device/detect.ts            # ADR 0011
│  ├─ src/api/client.ts               # fetch tipado para las vistas en línea
│  ├─ src/local-db/  src/sync/  src/pwa/
│  └─ e2e/                            # Playwright
└─ apps/desktop/                      # NO se crea en el MVP; solo al abordar RE-01 (ADR 0008)
   ├─ package.json  electron-builder.yml  build/icon.png
   └─ src/main.ts  policy.ts (+ test)  offline.html
```

## Esquema inicial

Esta es la referencia de `0001_init.sql`, que escribe `dba` para **PostgreSQL 18**, con lo que agregan las migraciones posteriores. Lo vinculante son los nombres, tipos, claves, restricciones e índices; la sintaxis exacta la ajusta `dba`.

- Las migraciones solo agregan cambios.
- Migraciones posteriores a `0001_init.sql`:

  | Migración | Cambio | Autorización |
  |---|---|---|
  | `0002_invitation_code_hint.sql` | `ALTER TABLE invitations ADD COLUMN code_hint ...` (nullable, sin valor por defecto: no reescribe la tabla) | Usuario, 2026-12-06 (solo local; Neon requiere ✅producción) |
  | `0003_user_sync_seq.sql` | Tabla `user_sync_state`, nuevo cuerpo de `bg_touch_sync_row` (contador por usuario) y renumeración determinista de `seq` en las 7 tablas; `change_seq` queda sin uso. Borrador en el [ADR 0013](adr/0013-cursor-de-sincronizacion-por-usuario.md#borrador-sql-de-0003_user_sync_seqsql-lo-escribe-dba) | Usuario, 2026-12-08, S-04 (solo local; Neon requiere ✅producción) |
- No hace falta ninguna extensión: `gen_random_uuid()` es nativa.
- Se aplica **solo en local** con la ✅arquitectura. Neon requiere ✅producción.

### Cuentas, administración y dispositivos

```sql
CREATE TABLE users (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username             text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9._-]{3,30}$'),  -- se guarda en minúsculas
  display_name         text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 40),
  password_hash        text NOT NULL,                                                   -- argon2id
  role                 text NOT NULL CHECK (role IN ('owner','member')),
  status               text NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  must_change_password boolean NOT NULL DEFAULT false,
  adult_declared_at    timestamptz NOT NULL,                                            -- CA-49
  created_at           timestamptz NOT NULL DEFAULT now(),
  password_changed_at  timestamptz NOT NULL DEFAULT now(),
  disabled_at          timestamptz,
  CHECK ((status = 'disabled') = (disabled_at IS NOT NULL)),
  CHECK (NOT (role = 'owner' AND status = 'disabled'))
);
CREATE UNIQUE INDEX users_one_owner ON users ((true)) WHERE role = 'owner';            -- un solo dueño

CREATE TABLE app_settings (                                                           -- fila única
  id           boolean PRIMARY KEY DEFAULT true CHECK (id),
  max_accounts int NOT NULL DEFAULT 10 CHECK (max_accounts BETWEEN 1 AND 50),           -- tope configurable (CA-43)
  updated_at   timestamptz NOT NULL DEFAULT now(),
  updated_by   uuid REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE legal_acceptances (
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document    text NOT NULL CHECK (document IN ('terms','privacy')),
  version     text NOT NULL CHECK (char_length(version) BETWEEN 1 AND 20),
  accepted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, document, version)
);

CREATE TABLE invitations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash  bytea NOT NULL UNIQUE,                                                     -- SHA-256 de un código de 128 bits
  code_hint  text CHECK (char_length(code_hint) BETWEEN 1 AND 8),                       -- 0002: últimos caracteres del código (hoy 4), solo para
                                                                                        -- mostrarlo recortado al dueño; NULL en las previas a 0002
  created_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  used_by    uuid REFERENCES users(id) ON DELETE SET NULL,
  revoked_at timestamptz,
  CHECK (expires_at > created_at),
  CHECK (used_at IS NULL OR revoked_at IS NULL),
  CHECK (used_by IS NULL OR used_at IS NOT NULL)
);
CREATE INDEX invitations_pending ON invitations (created_by) WHERE used_at IS NULL AND revoked_at IS NULL;

CREATE TABLE devices (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name           text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  form_factor    text NOT NULL CHECK (form_factor IN ('phone','tablet','desktop','unknown')),
  os             text NOT NULL CHECK (os IN ('android','ios','ipados','windows','macos','linux','chromeos','other')),
  os_major       int CHECK (os_major BETWEEN 0 AND 999),
  app_mode       text NOT NULL CHECK (app_mode IN ('browser','installed_pwa','desktop_app')),
  user_corrected boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now(),
  last_seen_at   timestamptz NOT NULL DEFAULT now(),
  last_push_at   timestamptz,
  last_pull_at   timestamptz,
  pending_count  int NOT NULL DEFAULT 0 CHECK (pending_count >= 0),
  UNIQUE (id, user_id)
);
CREATE INDEX devices_user ON devices (user_id);

CREATE TABLE auth_sessions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id    uuid NOT NULL UNIQUE,                                                    -- una sesión por dispositivo
  token_hash   bytea NOT NULL UNIQUE,                                                   -- SHA-256 del token de la cookie
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL,
  FOREIGN KEY (device_id, user_id) REFERENCES devices (id, user_id) ON DELETE CASCADE   -- el dispositivo es del mismo usuario
);
CREATE INDEX auth_sessions_user ON auth_sessions (user_id);

CREATE TABLE login_attempts (                                                         -- se purga lo que tenga más de 1 día
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username_key text NOT NULL,
  ip           inet,
  attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_user ON login_attempts (username_key, attempted_at);
CREATE INDEX login_attempts_ip   ON login_attempts (ip, attempted_at);
```

### Catálogo (común a todos)

```sql
CREATE TABLE catalog_sources (
  id               text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{2,30}$'),                   -- 'own'; en la fase 2 quizá 'repdb'
  name             text NOT NULL,
  license_name     text NOT NULL,
  license_url      text,
  attribution_text text NOT NULL,
  attribution_url  text,
  redistributable  boolean NOT NULL,
  source_version   text,
  last_imported_at timestamptz
);

CREATE TABLE catalog_versions (                                                       -- la versión vigente es el mayor id
  id         int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_id  text NOT NULL REFERENCES catalog_sources(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  report     jsonb NOT NULL
);

CREATE TABLE catalog_exercises (                                                      -- nunca se borra; se retira
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),                       -- estable (CAT-07)
  source_id         text NOT NULL REFERENCES catalog_sources(id),
  source_key        text NOT NULL CHECK (source_key ~ '^[a-z0-9-]{2,100}$'),          -- slug de nombre_en
  name              text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  name_en           text CHECK (char_length(name_en) <= 80),
  aliases           text[] NOT NULL DEFAULT '{}' CHECK (cardinality(aliases) <= 20),
  body_part         text NOT NULL CHECK (body_part IN ('chest','back','shoulders','arms','legs','abs','full_body','cardio')),
  primary_muscle    text NOT NULL,                                                    -- código de taxonomy.ts (validado con zod)
  secondary_muscles text[] NOT NULL DEFAULT '{}',
  equipment         text[] NOT NULL CHECK (cardinality(equipment) >= 1),
  tracking_type     text NOT NULL CHECK (tracking_type IN ('weight_reps','reps','time','distance_time')),
  instructions      text[] NOT NULL DEFAULT '{}' CHECK (cardinality(instructions) = 0 OR cardinality(instructions) >= 3),
  is_core           boolean NOT NULL DEFAULT false,
  text_reviewed     boolean NOT NULL DEFAULT false,
  status            text NOT NULL DEFAULT 'published' CHECK (status IN ('published','retired')),
  replaced_by       uuid REFERENCES catalog_exercises(id),
  version_id        int NOT NULL REFERENCES catalog_versions(id),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_id, source_key),
  CHECK (replaced_by IS NULL OR status = 'retired')
);
```

En la fase 1 no hay tablas de imágenes. **Con el ADR 0014 (propuesto), la fase 2 tampoco las tiene:** las imágenes de Everkinetic son estáticos de la web con un manifiesto versionado. Esto reemplaza la «migración aditiva» que preveía el ADR 0007 para RepDB.

**`instructions` (ADR 0014, propuesto):** guarda los consejos de técnica como tupla `[posición inicial, ejecución, errores comunes, respiración]`, solo si la fila de `catalog/own/tecnica.csv` tiene `revisado=si`; si no, `{}`. El `CHECK (cardinality(instructions) = 0 OR cardinality(instructions) >= 3)` de `0001_init.sql` ya admite 4 elementos, así que **no hay migración**. Los límites de CA-98 los valida zod (`packages/shared/src/technique.ts`) al importar.

### Datos propios sincronizables

**Columnas comunes**, marcadas `/* sync */` en las 7 tablas:

```sql
client_updated_at timestamptz NOT NULL,     -- decide la última escritura (recortado a +5 min)
created_at        timestamptz NOT NULL DEFAULT now(),
updated_at        timestamptz NOT NULL DEFAULT now(),
deleted_at        timestamptz,              -- lápida; no se purga en el MVP
seq               bigint NOT NULL           -- lo asigna el trigger desde el contador del usuario (0003)
```

**Contador por usuario y trigger** de esas 7 tablas (desde `0003`, [ADR 0013](adr/0013-cursor-de-sincronizacion-por-usuario.md)). En `0001`, `seq` salía de la secuencia global `change_seq`; los huecos dejaban ver la actividad ajena (S-04). `change_seq` sigue existiendo, sin uso, para poder revertir con una migración correctiva.

```sql
CREATE TABLE user_sync_state (                     -- 0003: un contador de cambios por usuario
  user_id  uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  last_seq bigint NOT NULL CHECK (last_seq >= 0)   -- último seq emitido; sin fila = 0
);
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
-- Para cada tabla T (desde 0001, sin cambios):
--   CREATE TRIGGER T_touch BEFORE INSERT OR UPDATE ON T FOR EACH ROW EXECUTE FUNCTION bg_touch_sync_row();
--   CREATE INDEX T_user_seq ON T (user_id, seq);
```

- **Invariante:** los `seq` de un usuario crecen en las 7 tablas y no dependen de lo que escriban otras personas. No son densos: un upsert que actualiza consume 2 valores y uno `stale`, 1, siempre del propio usuario.
- La fila del contador queda bloqueada hasta el COMMIT: serializa las escrituras de un mismo usuario además del candado advisory, y un savepoint revertido devuelve su incremento.
- `0003` renumera las filas existentes de forma determinista (`M + 1..N` por usuario, en el orden del `seq` global anterior, con `M` el mayor `seq` que ya tenía): todo cursor anterior queda por debajo y cada dispositivo vuelve a descargar sus filas una vez, sin saltarse ninguna.

**Tablas:**

```sql
CREATE TABLE custom_exercises (
  id                uuid PRIMARY KEY,                                                 -- generado en el cliente
  user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name              text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  body_part         text NOT NULL CHECK (body_part IN ('chest','back','shoulders','arms','legs','abs','full_body','cardio')),
  primary_muscle    text NOT NULL,
  secondary_muscles text[] NOT NULL DEFAULT '{}',
  equipment         text[] NOT NULL CHECK (cardinality(equipment) >= 1),
  tracking_type     text NOT NULL CHECK (tracking_type IN ('weight_reps','reps','time','distance_time')),
  /* sync */
  UNIQUE (id, user_id)
);

CREATE TABLE exercise_prefs (                                                         -- favorito, nota y alias (RP-02 a RP-04)
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id     uuid NOT NULL,                                                      -- id de sincronización de esta entidad
  exercise_source text NOT NULL CHECK (exercise_source IN ('catalog','custom')),
  favorite        boolean NOT NULL DEFAULT false,
  note            text CHECK (char_length(note) <= 4000),                             -- la API aplica LIMIT_NOTE_CHARS (1000)
  aliases         text[] NOT NULL DEFAULT '{}' CHECK (cardinality(aliases) <= 10),
  /* sync */
  PRIMARY KEY (user_id, exercise_id)
);

CREATE TABLE user_settings (                                                          -- una fila por usuario; su id de sincronización es user_id
  user_id        uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weight_unit    text NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg','lb')),       -- CA-60
  theme          text NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark','light','system')),      -- sistema de diseño §8
  equipment      text[] NOT NULL DEFAULT '{}',                                        -- «Mi gimnasio» (RP-01)
  my_gym_enabled boolean NOT NULL DEFAULT false,
  /* sync */
);

CREATE TABLE routines (                                                               -- se sincroniza como documento
  id       uuid PRIMARY KEY,
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name     text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  notes    text CHECK (char_length(notes) <= 4000),
  position int NOT NULL DEFAULT 0,
  items    jsonb NOT NULL DEFAULT '[]'
           CHECK (CASE WHEN jsonb_typeof(items) = 'array' THEN jsonb_array_length(items) <= 50 ELSE false END),
  /* sync */
  UNIQUE (id, user_id)
);

CREATE TABLE workouts (
  id           uuid PRIMARY KEY,
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  routine_id   uuid,                                                                  -- informativo, sin FK
  routine_name text CHECK (char_length(routine_name) <= 60),                          -- copia
  started_at   timestamptz NOT NULL,
  ended_at     timestamptz,
  status       text NOT NULL CHECK (status IN ('active','finished')),
  notes        text CHECK (char_length(notes) <= 4000),
  /* sync */
  UNIQUE (id, user_id),
  CHECK (ended_at IS NULL OR ended_at >= started_at),
  CHECK (status = 'active' OR ended_at IS NOT NULL)
);
CREATE INDEX workouts_user_started ON workouts (user_id, started_at) WHERE deleted_at IS NULL;   -- constancia

CREATE TABLE workout_exercises (
  id              uuid PRIMARY KEY,
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workout_id      uuid NOT NULL,
  position        int NOT NULL CHECK (position BETWEEN 0 AND 99),
  exercise_id     uuid NOT NULL,                                                      -- catálogo o propio; sin FK (ver nota)
  exercise_source text NOT NULL CHECK (exercise_source IN ('catalog','custom')),
  exercise_name   text NOT NULL,                                                      -- copia: el pasado no cambia (CA-17)
  tracking_type   text NOT NULL CHECK (tracking_type IN ('weight_reps','reps','time','distance_time')),
  rest_s          int CHECK (rest_s BETWEEN 0 AND 900),
  target          jsonb,
  /* sync */
  UNIQUE (id, user_id),
  FOREIGN KEY (workout_id, user_id) REFERENCES workouts (id, user_id) ON DELETE CASCADE
);
CREATE INDEX workout_exercises_parent ON workout_exercises (workout_id, user_id);
CREATE INDEX workout_exercises_user_exercise ON workout_exercises (user_id, exercise_id) WHERE deleted_at IS NULL;  -- récords y comparación

CREATE TABLE workout_sets (                                                           -- una fila por serie (CA-30)
  id                  uuid PRIMARY KEY,
  user_id             uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workout_exercise_id uuid NOT NULL,
  position            int NOT NULL CHECK (position BETWEEN 0 AND 99),
  is_warmup           boolean NOT NULL DEFAULT false,
  weight_value        numeric(6,2) CHECK (weight_value > 0),                          -- tal como se ingresó (ADR 0010)
  weight_unit         text CHECK (weight_unit IN ('kg','lb')),
  weight_kg           numeric GENERATED ALWAYS AS (
                        CASE weight_unit WHEN 'kg' THEN weight_value
                                         WHEN 'lb' THEN weight_value * 0.45359237 END) STORED,  -- exacto; STORED explícito (PG 18 usa VIRTUAL por defecto)
  reps                int CHECK (reps BETWEEN 0 AND 1000),
  duration_s          int CHECK (duration_s BETWEEN 0 AND 86400),
  distance_m          numeric(9,2) CHECK (distance_m BETWEEN 0 AND 1000000),
  done_at             timestamptz,                                                    -- solo las hechas cuentan para récords
  /* sync */
  UNIQUE (id, user_id),
  FOREIGN KEY (workout_exercise_id, user_id) REFERENCES workout_exercises (id, user_id) ON DELETE CASCADE,
  CHECK ((weight_value IS NULL) = (weight_unit IS NULL)),
  CHECK (weight_unit IS DISTINCT FROM 'kg' OR weight_value <= 1000),
  CHECK (weight_unit IS DISTINCT FROM 'lb' OR (weight_value <= 2204.6 AND weight_value = trunc(weight_value, 1)))
);
CREATE INDEX workout_sets_parent ON workout_sets (workout_exercise_id, user_id);

CREATE TABLE applied_mutations (                                                      -- idempotencia del push; se purga a los 30 días
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mutation_id uuid NOT NULL,
  status      text NOT NULL CHECK (status IN ('applied','stale','rejected')),
  code        text,                                                                   -- motivo si fue rechazada (se repite al reintentar)
  applied_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, mutation_id)
);
CREATE INDEX applied_mutations_age ON applied_mutations (applied_at);
```

`exercise_prefs` y `user_settings` llevan `deleted_at` porque es una columna común, pero **la API nunca la llena**: esas dos entidades no admiten `delete` (ADR 0006). Su id de sincronización es fijo (el ejercicio o el usuario), así que una lápida bloquearía para siempre los upserts posteriores de esa fila.

### Compartir entre personas (ADR 0009)

```sql
CREATE TABLE connections (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL,
  status       text NOT NULL CHECK (status IN ('pending','active')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  accepted_at  timestamptz,
  CHECK (user_a < user_b),                                                            -- par ordenado: una conexión por par
  CHECK (requested_by = user_a OR requested_by = user_b),
  CHECK ((status = 'active') = (accepted_at IS NOT NULL)),
  UNIQUE (user_a, user_b),
  UNIQUE (id, user_a, user_b, status)                                                 -- destino de las FK de permisos
);
CREATE INDEX connections_user_b ON connections (user_b);

CREATE TABLE share_grants (                                                           -- qué concede owner_id en la conexión
  connection_id     uuid NOT NULL,
  user_a            uuid NOT NULL,
  user_b            uuid NOT NULL,
  connection_status text NOT NULL DEFAULT 'active' CHECK (connection_status = 'active'),
  owner_id          uuid NOT NULL,
  category          text NOT NULL CHECK (category IN ('records','consistency')),
  granted_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (connection_id, owner_id, category),
  FOREIGN KEY (connection_id, user_a, user_b, connection_status)
    REFERENCES connections (id, user_a, user_b, status) ON DELETE CASCADE,            -- solo en conexiones activas y del mismo par
  CHECK (owner_id = user_a OR owner_id = user_b)
);

CREATE TABLE share_hidden_exercises (                                                 -- ejercicios del catálogo que owner_id oculta
  connection_id     uuid NOT NULL,
  user_a            uuid NOT NULL,
  user_b            uuid NOT NULL,
  connection_status text NOT NULL DEFAULT 'active' CHECK (connection_status = 'active'),
  owner_id          uuid NOT NULL,
  exercise_id       uuid NOT NULL REFERENCES catalog_exercises(id),
  hidden_at         timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (connection_id, owner_id, exercise_id),
  FOREIGN KEY (connection_id, user_a, user_b, connection_status)
    REFERENCES connections (id, user_a, user_b, status) ON DELETE CASCADE,
  CHECK (owner_id = user_a OR owner_id = user_b)
);

CREATE TABLE share_events (                                                           -- registro de consentimiento, solo inserción (más seen_at)
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,                -- dueño del registro
  counterpart_id uuid REFERENCES users(id) ON DELETE SET NULL,                        -- «una persona» si se borró
  event          text NOT NULL CHECK (event IN ('connection_requested','connection_accepted','connection_declined',
                   'connection_cancelled','connection_revoked','connection_ended','grant_added','grant_removed',
                   'exercise_hidden','exercise_shown')),
  category       text CHECK (category IN ('records','consistency')),
  exercise_id    uuid,
  created_at     timestamptz NOT NULL DEFAULT now(),
  seen_at        timestamptz                                                          -- avisos de connection_ended
);
CREATE INDEX share_events_user ON share_events (user_id, created_at);
```

### Restricciones de aislamiento (resumen comprobable)

| # | Garantía | Mecanismo | Prueba (paso 14 y siguientes) |
|---|---|---|---|
| I-1 | Todo dato personal tiene dueño y se borra con su cuenta | `user_id NOT NULL REFERENCES users ON DELETE CASCADE` | Borrar un usuario no deja filas suyas |
| I-2 | Un hijo no puede colgar del padre de otra persona | FK compuestas `(parent_id, user_id)` en `workout_exercises`, `workout_sets` y `auth_sessions` | Insertar con otro `user_id` falla |
| I-3 | Un upsert no puede pisar filas ajenas | `ON CONFLICT (id) DO UPDATE ... WHERE t.user_id = $sesión`; si no aplica, `NOT_FOUND` | Matriz de acceso cruzado de las 7 entidades (NF-08) |
| I-4 | Un permiso de compartir solo existe dentro de una conexión activa y para alguien del par | FK a `(id, user_a, user_b, status)` con `connection_status = 'active'` y `CHECK owner_id IN (user_a, user_b)` | Un permiso con un tercero o en una conexión pendiente falla |
| I-5 | Revocar borra todos los permisos | `ON DELETE CASCADE` desde `connections` | Revocar y consultar da `shared: false` |
| I-6 | Un solo dueño | Índice único parcial `users_one_owner` | Un segundo `owner` falla |
| I-7 | El tope de cuentas no se supera | Transacción con candado advisory al registrar o reactivar (no es un CHECK, porque compara filas) | Dos registros concurrentes con el tope a 1 de distancia: solo uno entra |
| I-8 | Referencias a ejercicios válidas y visibles | La API valida `exercise_id`: un ejercicio del catálogo existente, o uno propio del mismo usuario. Sin FK, porque es polimórfico | Prueba con un ejercicio propio de otra persona: `EXERCISE_NOT_FOUND` |
| I-9 | La sincronización no revela la actividad ajena (S-04) | `seq` sale del contador del propio usuario (`user_sync_state`), y el reinicio del cursor compara con ese contador, no con una secuencia global (ADR 0013) | El mismo guion de A con y sin escrituras de B da respuestas de pull idénticas |

## Modelo de datos (dispositivo)

Detalle en el [ADR 0006](adr/0006-offline-first-y-sincronizacion.md).

| Almacén | Contenido | Ciclo de vida |
|---|---|---|
| IndexedDB `bg-meta` | `currentUser` (id, username, displayName, role), `deviceId` y `limits` | Se borra al cerrar sesión. Si la sesión solo caduca, se conserva |
| IndexedDB `bg-catalog` | `exercises` (índices `bodyPart`, `primaryMuscle`, `*equipment`), `sources` y `meta.version` | Compartida en el dispositivo; no contiene datos personales |
| IndexedDB `bg-user-<userId>` | Espejo de las 7 tablas propias, `outbox`, `rejected`, `syncState` (`cursor`, `lastSuccessAt`) y `ui` (sesión activa, `restEndsAt`) | Se borra al cerrar sesión (tras avisar si hay pendientes) y al borrar la cuenta (CA-07, CA-29, CA-37) |
| `localStorage` | `bg.installGuideDismissedUntil`; aceptado con el ADR 0015: `bg.execution.saveDemos` (`'1'` por defecto, a confirmar) | Por dispositivo; no es un dato personal y no se sincroniza |
| Cache Storage | `app-shell` (precache de Workbox: shell, fuentes, ilustraciones y mapa muscular dentro del JS) | `/api/*` nunca se cachea |
| Cache Storage (fase 2, ADR 0014) | `exercise-images-v1`: imágenes de ejecución en caché de ejecución, `CacheFirst`, máximo 120 entradas (unos 12 MB), 180 días y `purgeOnQuotaError` | Se descarta la menos pedida. Al arrancar se borra lo que el manifiesto ya no tiene activo. Nada depende de que la imagen esté guardada (CA-107) |
| Cache Storage (aceptado, ADR 0015; reemplaza la fila anterior) | `exercise-media-img-v1`: poses y fotogramas, `CacheFirst` de Workbox, 300 entradas de ≤ 100 KB, 180 días y `purgeOnQuotaError`. `exercise-media-clip-v1`: clips MP4 completos que guarda solo la app (fetch, sha256 y `put`), con tope de 30 MB y desalojo FIFO; la SW los sirve con `rangeRequests` y nunca escribe en ella | No es un dato personal: no se borra al cerrar sesión. «Borrar demostraciones» vacía las dos. Al arrancar se poda lo retirado. La biblioteca completa está acotada a 25 MB (NF-04). Nada depende de que un medio esté guardado (CA-107) |

**Nunca se guardan en el dispositivo:** datos de otras personas, la lista de conexiones ni las comparaciones (ADR 0009).

## Contrato de API

**Convenciones:**

- Base `/api`, JSON en UTF-8. Los esquemas zod de `packages/shared/src/schemas` son el contrato ejecutable.
- «Sesión» exige la cookie `bg_session` y, en producción, la cabecera del proxy (ADR 0004).
- «Dueño» exige además `role = owner`. Un miembro recibe 403 `FORBIDDEN`.
- Con `mustChangePassword`, toda ruta salvo `GET /me`, `POST /me/password` y `POST /auth/logout` responde 403 `PASSWORD_CHANGE_REQUIRED`.

**Errores comunes:**

| Código | HTTP |
|---|---|
| `VALIDATION_FAILED` (con `details.fieldErrors`) | 400 |
| `UNAUTHENTICATED` | 401 |
| `FORBIDDEN` | 403 |
| `ORIGIN_NOT_ALLOWED` | 403 |
| `PASSWORD_CHANGE_REQUIRED` | 403 |
| `NOT_FOUND` | 404 |
| `PAYLOAD_TOO_LARGE` | 413 |
| `RATE_LIMITED` (con `Retry-After`) | 429 |
| `INTERNAL` | 500 |

**Tipos que se repiten:**

| Tipo | Forma |
|---|---|
| `user` | `{id, username, displayName, role, mustChangePassword}` |
| `deviceInput` | `{id?, name?, formFactor, os, osMajor?, appMode}` |
| `legalInput` | `{acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion, privacyVersion}` |
| `weight` | `{amount, unit: "kg" \| "lb"}` |

**Reglas de entrada:**

| Campo | Regla |
|---|---|
| `username` | 3 a 30 caracteres `[a-z0-9._-]`, sin distinguir mayúsculas |
| `displayName` | 1 a 40 caracteres |
| `password` | 10 a 128 caracteres |

### Salud, ingreso y cuenta propia

| Método y ruta | Acceso | Request | Response | Errores específicos |
|---|---|---|---|---|
| `GET /healthz` | público | | 200 `{status:"ok", version}`, sin consultar la base | |
| `GET /auth/status` | público | | 200 `{setupRequired, legal:{termsVersion, privacyVersion}}` | |
| `POST /auth/setup` | público, solo sin usuarios | `{setupCode, username, displayName, password, legal, device}` | 201 `{user, deviceId}` + cookie | `SETUP_ALREADY_DONE` 409, `SETUP_CODE_INVALID` 403, `LEGAL_ACCEPTANCE_REQUIRED` 400 |
| `POST /auth/register` | público | `{invitationCode, username, displayName, password, legal, device}` | 201 `{user, deviceId}` + cookie | `INVITATION_INVALID` 400, `INVITATION_USED` 409, `INVITATION_EXPIRED` 410, `INVITATION_REVOKED` 410, `ACCOUNT_LIMIT_REACHED` 409, `USERNAME_TAKEN` 409, `LEGAL_ACCEPTANCE_REQUIRED` 400 |
| `POST /auth/invitations/validate` | público. Comparte con el registro (y el resto de `/auth/*`) el cupo de 20/min por IP | `{invitationCode}` (1 a 200 caracteres; se recortan los espacios de los extremos) | 200 `{invitedBy:{displayName}, expiresAt}`. No consume la invitación | Los mismos de la invitación en el registro: `INVITATION_INVALID` 400, `INVITATION_USED` 409, `INVITATION_EXPIRED` 410, `INVITATION_REVOKED` 410; además `ACCOUNT_LIMIT_REACHED` 409 y `RATE_LIMITED` 429 |
| `POST /auth/login` | público | `{username, password, device}` | 200 `{user, deviceId}` + cookie | `INVALID_CREDENTIALS` 401 (no distingue si la cuenta existe), `ACCOUNT_DISABLED` 403 (solo con la contraseña correcta), `DEVICE_LIMIT_REACHED` 409, `RATE_LIMITED` 429 |
| `POST /auth/logout` | sesión | | 204. Borra la sesión, el dispositivo y la cookie | |
| `GET /me` | sesión | | 200 `{user, deviceId, limits:{customExercises, routines, noteChars}, legal:{termsVersion, privacyVersion, pending}}` | |
| `PATCH /me` | sesión | `{displayName}` | 200 `{user}` | |
| `POST /me/password` | sesión | `{currentPassword, newPassword}` | 204. Revoca las demás sesiones y quita `mustChangePassword` | `INVALID_CREDENTIALS` 401 |
| `POST /me/legal/accept` | sesión | `{termsVersion, privacyVersion}` | 204 | `LEGAL_VERSION_MISMATCH` 409 |
| `DELETE /me` | sesión | `{password}` | 204. Borra todo lo del usuario y termina sus conexiones con aviso (CA-37, CA-58) | `INVALID_CREDENTIALS` 401, `OWNER_TRANSFER_REQUIRED` 409 |
| `GET /me/sharing-log` | sesión | | 200 `[{event, category?, exerciseId?, counterpart:{displayName} \| null, at}]` (CA-59) | |

### Dispositivos (ADR 0011)

| Método y ruta | Acceso | Request | Response | Errores |
|---|---|---|---|---|
| `GET /devices` | sesión | | 200 `[{id, name, formFactor, os, osMajor, appMode, userCorrected, lastSeenAt, lastPushAt, lastPullAt, pendingCount, hasSession, current}]` | |
| `PATCH /devices/:id` | sesión | `{name?, formFactor?, os?, osMajor?, appMode?}` | 200 `{device}`. Si cambia algo distinto de `appMode`, marca `userCorrected` (CA-70) | `NOT_FOUND` |
| `DELETE /devices/:id` | sesión (Should, RD-02) | | 204. Borra el dispositivo y su sesión | `NOT_FOUND`, `CANNOT_REMOVE_CURRENT_DEVICE` 409 |

### Administración (dueño)

| Método y ruta | Request | Response | Errores |
|---|---|---|---|
| `GET /admin/users` | | 200 `[{id, username, displayName, role, status, createdAt, deviceCount}]`. Sin datos de entrenamiento (CA-46) | |
| `GET /admin/settings` | | 200 `{maxAccounts, activeAccounts, pendingInvitations, limits}` | |
| `PATCH /admin/settings` | `{maxAccounts}` (1..50) | 200 `{maxAccounts}` | `VALIDATION_FAILED` |
| `POST /admin/users/:id/reset-password` | `{password}` (la clave actual del dueño) | 200 `{temporaryPassword}`, que se muestra una sola vez. Borra las sesiones de esa persona (CA-47). Con el mismo freno de intentos que el ingreso (S-01, S-07) | `NOT_FOUND`, `FORBIDDEN` (sobre sí mismo), `INVALID_CREDENTIALS` 401, `RATE_LIMITED` 429 |
| `POST /admin/users/:id/deactivate` | | 204. Borra sus sesiones y conexiones y conserva los datos | `NOT_FOUND`, `FORBIDDEN` (sobre sí mismo) |
| `POST /admin/users/:id/reactivate` | | 204 | `NOT_FOUND`, `ACCOUNT_LIMIT_REACHED` 409 |
| `DELETE /admin/users/:id` | `{password}` | 204. Solo sobre cuentas desactivadas | `ACCOUNT_NOT_DISABLED` 409, `INVALID_CREDENTIALS` 401 |
| `POST /admin/users/:id/transfer-ownership` | `{password}` | 204 | `ACCOUNT_DISABLED` 409, `INVALID_CREDENTIALS` 401 |
| `POST /invitations` | `{}` | 201 `{id, code, expiresAt}`. El código solo se muestra esta vez | `ACCOUNT_LIMIT_REACHED` 409, `INVITATION_LIMIT_REACHED` 409 |
| `GET /invitations` | | 200 `[{id, createdAt, expiresAt, status, codeHint, usedBy:{displayName} \| null}]`, de la más nueva a la más vieja. `status`: `pending`, `used`, `expired` o `revoked`. `codeHint`: los últimos 4 caracteres del código (el contrato y la columna admiten de 1 a 8), para mostrarlo recortado; `null` en las invitaciones creadas antes de la migración 0002. Nunca se devuelve el código completo | |
| `DELETE /invitations/:id` | | 204, revoca (CA-44) | `NOT_FOUND`, `INVITATION_USED` 409 |

### Catálogo

| Método y ruta | Acceso | Response | Errores |
|---|---|---|---|
| `GET /catalog` | sesión | 200 `{version, sources:[{id, name, licenseName, licenseUrl, attributionText, attributionUrl}], exercises:[CatalogExercise]}`. Lleva `ETag: "<version>"`; con un `If-None-Match` igual, responde 304. `Cache-Control: private, no-cache` | `NOT_FOUND` 404 si aún no se importó ningún catálogo (versión 0) |

`CatalogExercise` = `{id, sourceId, name, nameEn?, aliases[], bodyPart, primaryMuscle, secondaryMuscles[], equipment[], trackingType, instructions[], isCore, status, replacedBy?}`.

- Con el ADR 0014 (propuesto), `instructions` es `[]` o exactamente 4 textos de 1 a 1000 caracteres (`catalogInstructionsSchema`). Es compatible con los clientes que validan «0 o ≥ 3».
- No hay endpoint de imágenes, ni en la fase 1 ni en la fase 2.

### Sincronización (ADR 0006)

`POST /sync/push` (sesión). Admite hasta 500 mutaciones y 1 MB. El dispositivo se toma de la sesión.

```json
{
  "mutations": [
    {
      "mutationId": "uuid",
      "entity": "customExercise | exercisePref | userSettings | routine | workout | workoutExercise | workoutSet",
      "op": "upsert | delete (exercisePref y userSettings: solo upsert)",
      "id": "uuid (exercisePref: exerciseId; userSettings: userId)",
      "clientUpdatedAt": "2026-12-06T21:14:03.120Z",
      "data": { "...fila completa sin userId ni seq; workoutSet.weight = {amount, unit} | null; se omite en delete": true }
    }
  ]
}
```

Response 200:

```json
{
  "results": [
    {
      "mutationId": "uuid",
      "status": "applied | duplicate | stale | rejected",
      "code": "solo si rejected: VALIDATION_FAILED | NOT_FOUND | PARENT_NOT_FOUND | EXERCISE_NOT_FOUND | LIMIT_EXCEEDED",
      "details": { "limit": "customExercises", "max": 200 }
    }
  ]
}
```

`GET /sync/pull?cursor=<int ≥ 0, por defecto 0>&limit=<1..1000, por defecto 500>&pending=<0..100000, opcional>` (sesión). Un parámetro fuera de rango responde 400 `VALIDATION_FAILED` a toda la petición. Response 200:

```json
{
  "changes": [ { "entity": "workoutSet", "id": "uuid", "seq": 1234, "deleted": false, "data": { } } ],
  "cursor": 1234,
  "hasMore": false,
  "catalogVersion": 1
}
```

**Semántica:**

- Candado advisory por usuario y un savepoint por mutación. Una mutación rechazada no aborta el lote.
- Una lápida gana a cualquier upsert posterior de la misma fila. La lápida de un padre se aplica también a sus hijos.
- Si el `id` es de otra persona, la mutación responde `NOT_FOUND` y nada cambia (CA-06). En `userSettings`, un `id` distinto del usuario de la sesión también responde `NOT_FOUND`.
- **`exercisePref` y `userSettings` no se borran:** un `delete` sobre ellas se rechaza con `VALIDATION_FAILED`. «Quitar» una preferencia (o restablecer los ajustes) es un `upsert` con los valores por defecto: `{favorite:false, note:null, aliases:[]}` para `exercisePref`; `{weightUnit:"kg", theme:"dark", equipment:[], myGymEnabled:false}` para `userSettings` (ADR 0006).
- Si se reintenta una mutación ya rechazada, se repite su `rejected` con el mismo código. Con `LIMIT_EXCEEDED`, `details` se recalcula desde la mutación reenviada.
- Idempotencia: al empezar cada push se borran las filas de `applied_mutations` de **todos los usuarios** con más de 30 días (purga global con el índice `applied_mutations_age` y `FOR UPDATE SKIP LOCKED`).
- `seq` y `cursor` son posiciones en el **contador del propio usuario** (`user_sync_state`, ADR 0013), no en una secuencia global: no se pueden comparar entre personas ni revelan la actividad ajena.
- El pull lee las 7 tablas y `user_sync_state` en una sola transacción `REPEATABLE READ` de solo lectura (una sola instantánea) y devuelve los cambios ordenados por `seq`.
- **Cursor mayor que el contador:** si `cursor` supera el `last_seq` del usuario de la sesión (0 si aún no tiene cambios; por ejemplo, tras restaurar un respaldo), el pull lee desde 0 y devuelve el cursor correspondiente, que puede ser **menor** que el enviado. El cliente adopta siempre el `cursor` de la respuesta. El pull no lee `change_seq`.
- Sin cambios, `cursor` vuelve igual al enviado (o 0 si se reinició).
- `catalogVersion` es el mayor id de `catalog_versions`, y **vale 0 si aún no hay catálogo**: en ese caso el cliente no descarga nada, y `GET /catalog` respondería 404.
- El pull actualiza `last_pull_at` del dispositivo, y `pending_count` solo si llega `pending`.

### Conexiones y comparación (ADR 0009)

Todas las rutas requieren sesión, responden con `Cache-Control: no-store` y el cliente no las guarda. No hay directorio de personas: se conecta por nombre de usuario exacto (S-01 de la UX).

| Método y ruta | Request | Response | Errores |
|---|---|---|---|
| `GET /connections` | | 200 `{connections:[{id, peer:{id, displayName}, status, createdAt, acceptedAt?, mine?:{records, consistency, hiddenExerciseIds[]}, theirs?:{records, consistency}}], notices:[{id, kind:"connection_ended", peerDisplayName \| null, at}]}`. `status` puede ser `pending_incoming`, `pending_outgoing` o `active`. `mine` y `theirs` aparecen solo si la conexión está activa | |
| `POST /connections` | `{username}` | 201 `{connection}` | `NOT_FOUND` (no existe o no está activo), `CONNECTION_EXISTS` 409, `VALIDATION_FAILED` (uno mismo) |
| `POST /connections/:id/accept` | | 200 `{connection}`. Queda activa y sin nada compartido (CA-51, CA-54) | `NOT_FOUND` (no es para mí o no está pendiente) |
| `DELETE /connections/:id` | | 204. Sirve para rechazar, cancelar o revocar; en el último caso, avisa a la otra persona (CA-55) | `NOT_FOUND` |
| `PUT /connections/:id/sharing` | `{records: bool, consistency: bool, hiddenExerciseIds: uuid[] (≤ 300, del catálogo)}` | 200 `{mine}`. Reemplaza el estado completo y registra `share_events` | `NOT_FOUND`, `EXERCISE_NOT_FOUND` 400 |
| `POST /connections/notices/ack` | `{ids: number[]}` | 204 | |
| `GET /compare/:connectionId/exercises/:exerciseId` | | 200 `{exerciseId, trackingType, me: RecordSummary \| null, peer: {shared: bool, record: RecordSummary \| null}}`. El récord ajeno va sin fechas (AQ-03) | `NOT_FOUND` (conexión inexistente, ajena o pendiente; ejercicio que no es del catálogo) |
| `GET /compare/:connectionId/consistency` | | 200 `{weeks:[{weekStart:"aaaa-mm-dd", me, peer: number \| null}], peerShared: bool}`: 4 semanas de lunes a domingo, en America/Santiago | `NOT_FOUND` |

`RecordSummary` lo define `packages/shared/src/domain/records.ts`:

- Contiene `{bestWeight?:{weight, reps}, repsByWeight?:[{weight, reps}] (hasta 10, de mayor a menor peso), bestReps?, bestDurationS?, bestDistanceM?}`, según el tipo de registro.
- Excluye calentamientos (CA-34, CA-52).

Comportamiento implementado en `apps/api/src/modules/sharing` (15e):

- **Quién ve qué:** A ve de B solo lo que B concedió (el permiso es de quien da los datos, sin reciprocidad obligatoria), mientras la conexión esté activa y las dos cuentas activas. Todo se evalúa en el SQL de cada consulta (`access.ts`, único lector de datos ajenos); no hay caché ni copias, así que revocar o apagar una categoría vale desde la consulta siguiente.
- **`POST /connections`:** el nombre se compara sin distinguir mayúsculas; un par solo tiene una conexión, en cualquier sentido y estado (`CONNECTION_EXISTS`, también ante solicitudes simultáneas). Quien recibe la solicitud es quien puede aceptarla; quien la pidió solo puede cancelarla.
- **`DELETE /connections/:id`:** lo puede pedir cualquiera de las dos personas del par. Un tercero o un id inexistente reciben `NOT_FOUND`. Solo la revocación de una conexión activa genera el aviso `connection_ended` para la otra persona; rechazar o cancelar no avisa.
- **`PUT /connections/:id/sharing`:** quita duplicados de `hiddenExerciseIds`, exige ejercicios del catálogo (los retirados valen; uno propio o inexistente es `EXERCISE_NOT_FOUND`) y solo registra en `share_events` lo que cambió, por lo que repetir la misma petición no crea eventos. Bloquea primero las dos cuentas (`FOR SHARE`, `ORDER BY id`) y después la conexión (`FOR NO KEY UPDATE`): una revocación simultánea espera y la respuesta es 200 o `NOT_FOUND`, nunca 500.
- **Orden de candados:** la regla única (terminar o traspasar cuentas con candado advisory, luego `users` por id, luego `connections` y `share_*`) está en el comentario central de `apps/api/src/admin/connections.ts`.
- **`GET /me/sharing-log`:** `share_events` propios, del más antiguo al más reciente. `counterpart` es `null` si esa persona borró su cuenta. Aceptar registra `connection_accepted` en ambas personas; rechazar, `connection_declined`; cancelar, `connection_cancelled`; revocar, `connection_revoked` (quien revoca) y `connection_ended` (la otra).
- **`GET /compare/.../consistency`:** cuenta sesiones con `status = 'finished'` y sin borrar, por `started_at`, en las últimas 4 semanas de lunes a domingo (America/Santiago). Una sesión sin terminar no cuenta.
- **Límites:** `/connections`, `/compare` y `/me/sharing-log` cuentan en el límite por usuario existente (`RATE_LIMIT_USER_PER_MIN`, 429 `RATE_LIMITED`). El tope de conexiones por usuario es implícito: un par solo admite una conexión, y el máximo de cuentas acota los pares posibles. `POST /connections` tiene además su propio tope por usuario y minuto, `RATE_LIMIT_CONNECTION_REQUESTS_PER_MIN` (10 por defecto; S-15, frena el sondeo de nombres de usuario).

## Seguridad

- **Contraseñas:** argon2id (m = 19 MiB, t = 2, p = 1). Nunca aparecen en logs. La clave temporal del restablecimiento tiene 16 caracteres aleatorios, se muestra una sola vez y obliga a cambiarla.
- **Sesión:**
  - Token opaco de 32 bytes en la cookie `bg_session`: `HttpOnly; Secure; SameSite=Lax; Path=/api`, 180 días, renovación deslizante como máximo una vez al día.
  - En la base se guarda su SHA-256, unido a un dispositivo.
- **CSRF:** `SameSite=Lax`, `Origin` igual a `PUBLIC_ORIGIN` en los métodos que no son seguros, y `Content-Type: application/json` obligatorio.
- **Freno y límites (NF-09):**
  - Freno de ingreso en la base: 10 fallos por usuario en 15 min o 50 por IP. Los usuarios inexistentes cuentan, con un hash ficticio para igualar tiempos.
  - Límite de peticiones en memoria (60/min por usuario, 300/min por IP y 20/min por IP en `/auth/*`), configurable (ADR 0005).
- **Roles:** `requireOwner` en `/admin/*` e `/invitations*`. El dueño no ve datos de entrenamiento ajenos desde la app.
- **Compartir:** solo lee `modules/sharing/access`, con el permiso en el mismo SQL. Las respuestas de ese módulo llevan `no-store`, y su matriz de pruebas es obligatoria (NF-08).
- **Producción:**
  - La API rechaza las peticiones sin `X-Proxy-Secret`, salvo `/api/healthz`.
  - La IP del cliente se toma solo de `X-Client-IP`, que pone el Worker.
  - La conexión a Neon es directa y con TLS.
- **Cabeceras** (`public/_headers`):
  - CSP: `default-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'`. La ficha visual (ADR 0014) **no la cambia**: el mapa va dentro del JS y las imágenes de la fase 2 se sirven desde el mismo origen. En la fase 2 solo se agrega `Cache-Control: immutable` para `/exercise-images/*`. «Ver ejecución» (ADR 0015, aceptado) **tampoco la cambia**: `media-src` y `frame-src` caen en `default-src 'self'`, así que el `<video>` del mismo origen funciona y cualquier iframe de terceros queda bloqueado; no se usan URL `blob:` para vídeo. Solo agrega `Cache-Control: immutable` para `/exercise-media/*` (en lugar de `/exercise-images/*`), y una prueba comprueba que la CSP no tiene `frame-src` ni hosts externos.
  - `Referrer-Policy: no-referrer` y `X-Content-Type-Options: nosniff`.
  - `Permissions-Policy` desactiva accelerómetro, cámara, geolocalización, giroscopio, magnetómetro, micrófono, pagos, serie y USB.
  - `Cross-Origin-Opener-Policy: same-origin`.
- **Sesión entre pestañas:** la pestaña que entra, sale o cambia de cuenta avisa por `BroadcastChannel` (`bg-session`). Las demás pestañas cierran su base local de esa cuenta (IndexedDB) sin reabrirla. Si la base se borra en otra pestaña, la sesión se resincroniza.
- **Escritorio (Should):** `contextIsolation`, `sandbox`, sin `nodeIntegration`, sin preload ni IPC, navegación limitada al origen, permisos denegados y fuses (ADR 0008).
- **Repositorio público:** reglas de higiene, escaneo de secretos y datos ficticios en las pruebas (ADR 0012).
- **Privacidad:** sin analítica ni rastreadores (NF-12). Las fuentes se sirven desde la app.

## Entornos y hosting

| Entorno | Web | API | Base | Origen único |
|---|---|---|---|---|
| Local | `vite` en `:5173` | `node` en `:3000` | Docker `postgres:18-alpine` en `:5432` | Proxy de Vite `/api` → `:3000` |
| Prueba en teléfono | Android: `chrome://inspect` con reenvío de puerto (`localhost` es un contexto seguro). iPhone: HTTPS local con un certificado de mkcert instalado en el equipo (AQ-05) | igual | igual | igual |
| Escritorio en desarrollo (Should) | `pnpm --filter @app/desktop dev` carga `http://localhost:5173` | igual | igual | igual |
| Producción (preparada, **no desplegada**) | Cloudflare Workers static assets, `<app>.workers.dev` | Render Free, Ohio | Neon Free, `aws-us-east-2`, 0,25 CU | Worker con `run_worker_first: ["/api/*"]` |

**Variables de entorno.** `.env.example` lleva solo marcadores:

| Dónde | Variables |
|---|---|
| API | `DATABASE_URL`, `PORT`, `PUBLIC_ORIGIN`, `SETUP_CODE`, `PROXY_SECRET` (solo producción), `DEFAULT_MAX_ACCOUNTS=10`, `INVITATION_TTL_DAYS=7`, `SESSION_TTL_DAYS=180`, `LIMIT_CUSTOM_EXERCISES=200`, `LIMIT_ROUTINES=100`, `LIMIT_NOTE_CHARS=1000`, `LIMIT_PENDING_INVITATIONS=5`, `LIMIT_DEVICES=10`, `LIMIT_WORKOUTS=20000`, `LIMIT_EXERCISES_PER_WORKOUT=100`, `LIMIT_SETS_PER_EXERCISE=100`, `LIMIT_SHARE_EVENTS=5000` (topes de volumen por persona, S-03), `RATE_LIMIT_USER_PER_MIN=60`, `RATE_LIMIT_IP_PER_MIN=300`, `RATE_LIMIT_AUTH_IP_PER_MIN=20`, `RATE_LIMIT_CONNECTION_REQUESTS_PER_MIN=10` (S-15), `LOG_LEVEL`, `NODE_ENV` |
| Worker | `API_ORIGIN` y el secreto `PROXY_SECRET` (en local, en `.dev.vars`, ignorado) |
| Escritorio (al construir) | `BG_DESKTOP_START_URL` |

**Migraciones:** en producción se aplican al arrancar la API (`migrate && start`), con un candado advisory (AQ-07).

**Respaldo (NF-11):**

- `pnpm db:backup` corre `pg_dump -Fc` desde la imagen de Postgres 18 y deja el archivo en `backups/`, que está ignorado.
- `pnpm db:restore <archivo>` corre `pg_restore --clean --if-exists --single-transaction --no-owner --no-acl`.
- **Tras restaurar, el contador de ningún usuario debe retroceder** (hallazgo 6 de la revisión de 15b; desde `0003` el contador es por usuario, ADR 0013). El respaldo trae el `last_seq` que tenía cada usuario al respaldar, que puede ser menor que los cursores que ya tienen sus dispositivos. Si nuevas escrituras lo hacen pasar de nuevo por esos valores, un dispositivo con un cursor alto se salta esos cambios para siempre. `restore.sh` lo hace así (detalle en el ADR 0013):
  0. Detener la API mientras dura todo el procedimiento: estos pasos escriben sin el candado por usuario.
  1. Antes de restaurar, anotar `user_id, last_seq` de `user_sync_state` (si el destino es anterior a `0003`, `max(seq)` por usuario en las 7 tablas).
  2. Restaurar y aplicar las migraciones pendientes (`pnpm db:migrate`), para que el ajuste siempre encuentre `user_sync_state`.
  3. En una transacción: dejar cada usuario en `GREATEST(valor restaurado, valor anotado) + margen` y vaciar `auth_sessions`. El margen (`--seq-margin`) es obligatorio si no hay valores anotados (destino vacío) y 0 por defecto si los hay.
  - Un respaldo anterior a `0003` no se puede restaurar con `--clean` sobre una base que ya tiene `0003`: `pg_restore` falla sin cambiar nada (la FK de `user_sync_state` impide borrar `users`). Se restaura en una base vacía.
  - El reinicio automático del pull (cursor mayor que el contador → lee desde 0) es solo una red de seguridad si se olvida el paso 3: deja de proteger en cuanto el contador alcanza el cursor del dispositivo.
  - Con el contador hacia adelante, los dispositivos no vuelven a descargar el estado restaurado, y las filas que se perdieron con la restauración no se reenvían (ya salieron del outbox). Para que todos reciban el estado restaurado, tras el paso 3 se puede tocar cada fila de las 7 tablas (`UPDATE <tabla> SET client_updated_at = client_updated_at;`) para que el trigger les dé un `seq` nuevo del contador de su dueño.
- Se prueba una vez en local. Los respaldos contienen datos personales de terceros: nunca se versionan ni se suben a lugares públicos.

## Flujo git y CI

El detalle está en el [ADR 0012](adr/0012-repo-publico-gitflow-y-ci.md).

- **Ramas (gitflow):** `main` (versiones con tag `vX.Y.Z`), `develop` (integración), `feature/*`, `release/X.Y.Z` y `hotfix/X.Y.Z`. Siempre por PR con la CI en verde y merge commit.
- **Commits:** Conventional Commits 1.0.0 (`feat(sync): ...`), con resumen en inglés de hasta 72 caracteres. `!` o `BREAKING CHANGE:` marcan un cambio incompatible.
- **CI (GitHub Actions):**

  | Job | Qué hace |
  |---|---|
  | `hygiene` | Archivos prohibidos y formato de commits. Corre siempre |
  | `check` | `typecheck`, `test`, `catalog:check` y `build` |
  | `integration` | Testcontainers |
  | `e2e` | Playwright |
  | `desktop` | Solo cuando exista `apps/desktop` |

  Sin despliegue y sin publicar.
- **Lo que hacen los agentes:** commit, push, merge, tag y release los confirma siempre el usuario. Los agentes solo proponen los comandos.

## Comandos previstos

Los crea `devops`; hasta entonces no existe ninguno.

| Comando | Qué hace |
|---|---|
| `pnpm install` | Instala el monorepo (Node 24 y pnpm fijados) |
| `pnpm env:init` | Crea `.env` desde `.env.example`, con un `SETUP_CODE` aleatorio |
| `pnpm db:up` / `pnpm db:down` | Levanta o detiene el Postgres local (Docker Compose) |
| `pnpm db:migrate` | Aplica las migraciones pendientes |
| `pnpm catalog:check` | Valida el CSV propio, el mapeo y las reglas CAT sin base. Termina con código distinto de 0 si algo se rechaza (también en la CI). Con el ADR 0014 valida además `tecnica.csv` (CA-97, CA-98) e informa el mapa y los consejos (CA-91, CA-92, CA-102) |
| `pnpm images:fetch [--check]` | (Fase 2, provisional, ADR 0014) Valida el manifiesto de imágenes y descarga los PNG del commit fijo, comprobando su sha256, a `apps/web/public/exercise-images/` (ignorado). Con `--check`, no usa la red |
| `pnpm catalog:import -- --source own [--dry-run]` | Importa `catalog/own/` a la base y deja el informe en `data/reports/` |
| `pnpm catalog:validate` | Mide CAT-01, CAT-04, CAT-05 y CAT-06 sobre la base. CAT-03 aparece como «fase 2» (CA-40) |
| `pnpm dev` | Construye `shared` y arranca la API y la web en modo watch |
| `pnpm typecheck` | `tsc --noEmit` en todos los paquetes |
| `pnpm test` | Pruebas unitarias con Vitest |
| `pnpm test:int` | Integración de la API con Postgres real (Testcontainers; requiere Docker) |
| `pnpm test:e2e` | Playwright: flujos en viewport móvil, incluido el modo sin conexión |
| `pnpm build` | Construye `shared`, la API (`tsc`) y la web (Vite y service worker) |
| `pnpm check:repo` | `check-repo-hygiene.sh` y `check-commits.sh` (los mismos de la CI) |
| `pnpm db:backup` / `pnpm db:restore <archivo>` | Respaldo y restauración (NF-11) |
| `pnpm admin -- reset-password <usuario>` | Recuperación de emergencia del dueño. Cierra sus sesiones |
| `pnpm --filter @app/<paquete> exec vitest run <archivo>` | Ejecuta un solo archivo de prueba |
| `pnpm --filter @app/desktop dev` / `dist` | (Should) Abre el envoltorio contra local o empaqueta para el sistema actual |

## Plan por pasos

**Objetivo:** el MVP funcionando en local, con el hosting preparado y sin desplegar.

**Terminado (feature):** tests en verde, revisión aprobada y docs actualizadas.

**Numeración:** los pasos usan los mismos números que el [tablero de tareas](tareas/buffalo-gym-mvp.md), para que haya una sola lista. Hay tres ajustes técnicos, que `scrum` refleja en el paso 12:

- Se agrega **14a** (contratos y dominio compartidos).
- **15c** (unidades) y **15d** (dispositivos y sincronización) se reparten en 14, 14a, 15a y 15b, porque no tienen módulo propio en la API.
- Las unidades y el historial pasan a **16b**, porque la sesión los necesita (CA-20, CA-35). La detección de dispositivo y la guía de instalación pasan a **16a**, porque el ingreso envía el descriptor del dispositivo.

**Ramas:** las del tablero (`feature/*` desde `develop`). Los commits y fusiones los confirma el usuario.

**Paralelismo:** el plan vigente va en serie dentro del backend y dentro del frontend. La columna «Paralelo» dice qué **podría** ir en paralelo con worktrees en `.worktrees/` y zonas de escritura disjuntas.

### Prerrequisitos (otros agentes; no los ejecuta este plan)

| # (tablero) | Agente | Entrega | Bloquea |
|---|---|---|---|
| 11 | `ux` | [Sistema de diseño](ux/sistema-diseno.md) y prototipo (entregados el 2026-12-06). Pendiente: 8 ilustraciones genéricas, pantalla «Mi gimnasio», favicon «C-16» (que debe adoptar `marketing`) y confirmación del borrado de cuenta con contraseña (AQ-25) | 16a a 16d |
| 11b | `redactor-ux` | Textos es-CL, incluidos los de todos los `code` de error de este documento | 16a a 16d |
| 11c | `legal` (con revisión humana; falta el OK del usuario para incluirlo) | Términos, aviso de privacidad (datos del dispositivo, conexión por nombre de usuario, acceso técnico del dueño, datos fuera de Chile) y consentimiento para comparar, con su versión | Invitar a la primera persona. Para desarrollar en local basta un borrador versionado `0-draft` |
| - | Usuario | Revisar los sospechosos de tipo de registro y la lista núcleo de `overrides.csv` (CAT-02) | Cerrar CA-41. No bloquea 14b |

### Pasos del MVP

| # | Agente | Paso | Archivos | Depende de | Terminado cuando | Verificación | Paralelo |
|---|---|---|---|---|---|---|---|
| 13 | `devops` | Base del monorepo, CI e higiene. `apps/desktop` queda **reservado en este documento, sin crear** (ADR 0008) | Raíz (`package.json`, `pnpm-workspace.yaml`, `.nvmrc`, `.editorconfig`, `tsconfig.base.json`, `.env.example`, `compose.yaml`), adiciones a `.gitignore` (ADR 0012), `infra/scripts/{env-init,check-repo-hygiene,check-commits}.sh`, `.github/workflows/ci.yml`, esqueletos de `apps/api` (solo `/api/healthz`), `apps/web` y `packages/shared` | ✅arquitectura | Se instala y compila; `/api/healthz` responde a través del proxy de Vite; `check:repo` pasa sobre el repositorio actual y falla en un clon desechable con un `.env` agregado al índice | `pnpm install && pnpm typecheck && pnpm test && pnpm check:repo && pnpm db:up && pnpm dev`, luego `curl -s localhost:5173/api/healthz` | No |
| 14 | `dba` | Runner de migraciones y `0001_init.sql` según el [esquema inicial](#esquema-inicial) | `apps/api/src/db/**`, `apps/api/test/db.*.int.test.ts` | 13 | Se aplica sobre una base vacía. Pruebas de I-1 a I-6, del trigger `seq`, de `weight_kg` (135 lb = 61,23496995), del rechazo de lb con 2 decimales y de `user_a < user_b` | `pnpm db:migrate && pnpm --filter @app/api test:int -- db` | Con 14a |
| 14a | `backend` | Contratos y dominio compartidos | `packages/shared/**` | 13 | Esquemas de todas las rutas de este documento; `taxonomy.ts` completa (ADR 0007); `units.ts` con los ejemplos de CA-61 a CA-66; `records.ts` (CA-34, CA-35, CA-63); `normalize`, `gym-filter`, `exercise-order`, `last-time` y `consistency` con pruebas | `pnpm --filter @app/shared test && pnpm typecheck` | Con 14 |
| 14b | `backend` | Importador (núcleo, `own`, mapeo y overrides) y `GET /catalog` | `apps/api/src/catalog-import/**`, `src/modules/catalog/**`, `catalog/own/{overrides,reemplazos}.csv`, `catalog/README.md` | 14, 14a | `catalog:check` acepta las 285 filas o informa cada rechazo con su motivo (CA-74); importar dos veces no duplica (CA-42); el informe lista los sospechosos de tipo de registro; `GET /catalog` con ETag y 304 | `pnpm catalog:check && pnpm catalog:import -- --source own` (dos veces) `&& pnpm catalog:validate && pnpm --filter @app/api test:int -- catalog` | Con 15a (con worktrees) |
| 15a | `backend` | Cuentas, roles, administración, invitaciones, aceptación legal y límites. **Alta y reutilización de dispositivos en el ingreso** (parte de 15d). Guardas de origen, proxy y cambio de contraseña. CLI de admin | `apps/api/src/modules/{auth,invitations,account,admin,devices}/**`, `src/http/**`, `src/admin/**` | 14, 14a | CA-03 a CA-07, CA-43 a CA-47, CA-49 (servidor), NF-09 y la parte de servidor del ADR 0011, con pruebas de integración. Incluye I-7 (concurrencia del tope) y la matriz de miembro contra rutas de dueño | `pnpm --filter @app/api test:int -- auth admin devices` | Con 14b |
| 15b | `backend` | Sincronización push/pull de las 7 entidades (personalización, ajustes con unidad y tema, rutinas, sesiones e historial). Estado por dispositivo (resto de 15d). Validación de pesos por unidad (resto de 15c) | `apps/api/src/modules/sync/**` | 15a, 14b | CA-27 a CA-30, CA-48 (`LIMIT_EXCEEDED` sin bloquear el resto), CA-72 (cursor viejo), CA-66 en el servidor, lápidas en cascada, recorte de reloj, I-3 en las 7 entidades y la regla de candado por usuario | `pnpm --filter @app/api test:int -- sync` | No |
| 15c, 15d | - | Absorbidos por 14, 14a, 15a y 15b (ver arriba) | - | - | - | - | - |
| 15e | `backend` | Conexiones, permisos, comparación y registro de consentimiento | `apps/api/src/modules/sharing/**` | 15b | CA-51 a CA-59 en el servidor y la matriz NF-08 del ADR 0009 (11 casos) | `pnpm --filter @app/api test:int -- sharing` | No |
| 16a | `frontend` | Shell, tokens y temas Brasa, PWA (manifest e íconos del logo C), IndexedDB, ingreso y registro con términos, administración del dueño, detección de dispositivo, guía de instalación y aviso de iOS | `apps/web/src/{routes,styles,local-db,pwa,device,api,features/{auth,legal,admin,install-guide}}`, `apps/web/public/**`, `vite.config.ts` | 14a, 15a, 11, 11b | CA-01, CA-43 a CA-47 (UI), CA-49, CA-67 a CA-69, CA-75 y CA-76; tabla de user agents para `detect.ts`; funciona sin red tras el primer ingreso | `pnpm --filter @app/web test && pnpm --filter @app/web build`; Playwright de instalabilidad | Con 15b y 15e |
| 16b | `frontend` | Catálogo, ficha, créditos e ilustraciones; personalización; rutinas; sesión y temporizador; **unidades kg/lb**; récords e historial (todo local) | `src/features/{catalog,routines,workout,history}/**`, `src/assets/illustrations/**` | 16a, 14b | CA-08 a CA-25, CA-33 a CA-35, CA-60 a CA-66 y CA-73, sin red; búsqueda por debajo de 500 ms con 1.000 ejercicios (NF-03) | Vitest + Playwright | No |
| 16c | `frontend` | Motor de sincronización, indicador, `persist()`, aviso de 7 días, cierre de sesión, «Mis dispositivos», exportar y borrar | `src/sync/**`, `src/features/{account,devices,sync-status}/**` | 16b, 15b | CA-26 a CA-32, CA-36, CA-37 y CA-70 a CA-72 | Playwright con `context.setOffline` y dos contextos | Con 16d |
| 16d | `frontend` | Conexiones y comparación | `src/features/sharing/**` | 16a, 15e | CA-51 a CA-59 en la UI; sin datos ajenos en IndexedDB (lo verifica una prueba que inspecciona las bases) | Vitest + Playwright con dos usuarios | Con 16c |
| 17 | `qa` | E2E y casos borde | `apps/web/e2e/**`, `apps/api/test/**` | 16c, 16d | Suite en verde, con estos casos: NF-02 (modo avión, cierre forzado y reconexión); dos usuarios en un teléfono (CA-07); dos dispositivos y uno 14 días sin conectar (CA-30, CA-72); revocación con dos contextos (CA-55); deriva kg/lb (CA-61 a CA-64); tope concurrente (CA-43) | `pnpm test && pnpm test:int && pnpm test:e2e` | No |
| 18, 20, 21 | `accesibilidad`, `reviewer`, `seguridad` | Auditorías. `reviewer` comprueba las zonas de escritura; `seguridad` revisa auth, compartir, límites, CSP e higiene del repositorio | Solo lectura | 17 | Sin hallazgos críticos ni altos abiertos | Informes | Entre sí, si el usuario lo acepta; el tablero las tiene en serie |
| 19 | `devops` (esfuerzo high) | Hosting preparado sin desplegar | `apps/web/wrangler.jsonc`, `apps/web/worker/index.ts`, `public/_headers`, `render.yaml`, `infra/scripts/{backup,restore}.sh` | 17 | Respaldo y restauración probados en local (NF-11); `wrangler deploy --dry-run` sin errores; nada desplegado | `pnpm db:backup && pnpm db:restore backups/<archivo>`; `pnpm --filter @app/web exec wrangler deploy --dry-run` | Con 18 |
| 22 | `documentador` | `operations.md`, README, línea de stack en `AGENTS.md`, comandos en `verify-buffalo-gym`, `GLOSSARY.md`, `domain.md` y `NOTICE.md` (fuentes Barlow OFL y lista propia) | docs | 18 a 21 | Las docs coinciden con los comandos reales | Seguir `verify-buffalo-gym` | No |

### Paso 24, después del MVP: app de escritorio (Should, RE-01, ADR 0008)

| # | Agente | Paso | Archivos | Terminado cuando | Verificación |
|---|---|---|---|---|---|
| 24a | `frontend` | Envoltorio Electron | `apps/desktop/src/**`, `apps/desktop/package.json`; en la web, solo la lectura del token y el aviso `DESKTOP_MIN_VERSION` | `policy.ts` con pruebas; abre local, bloquea la navegación externa y deniega permisos (CA-78, CA-80, CA-81) | `pnpm --filter @app/desktop test && pnpm --filter @app/desktop dev` |
| 24b | `devops` | Empaquetado, fuses y matriz de CI | `apps/desktop/electron-builder.yml`, `build/icon.png`, `.github/workflows/desktop.yml` | Hay artefactos de Windows, Linux y macOS en la CI; el procedimiento sin firma está documentado (CA-77) | Ejecución manual del workflow |
| 24c | `qa` + `seguridad` | Humo en los 3 sistemas y revisión del checklist de Electron | Lista de humo y solo lectura | CA-79 y CA-82 verificados contra una URL publicada, o anotados como pendientes de ✅producción | Informe |

### Ficha visual (ADR 0014, propuesto; numeración del [tablero de la ficha](tareas/ficha-visual-ejercicios.md))

Las zonas de escritura, los contratos exactos y la verificación están en el [ADR 0014](adr/0014-ficha-visual-mapa-consejos-imagenes.md#zonas-de-escritura-y-secuencia). En resumen:

1. **11a** `backend`: contratos de `packages/shared` (`muscle-map.ts`, `technique.ts` y `instructions` en `schemas/catalog.ts`). Va primero.
2. **11b** `backend` (importador, `catalog/own/`) y **12** `frontend` (`apps/web/src/features/catalog/**`, mapa y Créditos) van en paralelo sobre 11a.
3. **13** `backend` va después de 11.
4. Fase 2, provisional: 21 → (22 ∥ 23), tras el dictamen de `legal` y su propia ✅arquitectura.

No hay ningún paso de `dba`: no hay migración (C1 no aplica).

### Ver ejecución (ADR 0015, aceptado; numeración EJ-*)

Las zonas de escritura, los contratos y la verificación están en el [ADR 0015](adr/0015-ver-ejecucion.md#plan-de-implementación). Absorbe los pasos 20 a 23 (fase 2) de la ficha. En resumen:

1. **PC-1** (usuario): ✅arquitectura, alojamiento de clips (repo aparte o carpeta en este repo) y valor por defecto de «Guardar demostraciones».
2. **EJ-1** `backend`: `packages/shared/src/exercise-media.ts`. Va primero.
3. En paralelo, sobre EJ-1:
   - **EJ-2a** `integraciones`: `apps/web/scripts/**` y el manifiesto;
   - **EJ-3** `devops`: `.gitignore`, higiene, CI, `media:fetch` y `_headers`;
   - **EJ-4** `frontend`: `features/execution/**`, las pantallas que integran el botón, `vite.config.ts` y `pwa/**`. Necesita además el paso 12 de la ficha.
4. **EJ-L** `legal` corre en paralelo y bloquea la entrada de archivos de terceros. **EJ-2b** (clips en el repo de medios) va tras la revisión humana de `legal`, la creación del repo por el usuario y los consejos del núcleo.
5. **EJ-5** `qa`; después, auditorías y `documentador`.

Sin pasos de `dba`: no hay migración.

### Puntos de control humano

1. **✅arquitectura** (este documento y los ADR 0001 y 0003 a 0012), que incluye el OK al esquema inicial **solo en local**.
2. Cualquier cambio de esquema posterior al paso 14 vuelve al usuario. Autorizados hasta ahora: `0002_invitation_code_hint.sql` (2026-12-06) y `0003_user_sync_seq.sql` (2026-12-08, S-04, solo local; su diseño, el ADR 0013, espera ✅arquitectura).
3. Antes de invitar a una persona real: textos de `legal` aprobados por una persona (11c).
4. **✅producción** antes de cualquier despliegue (fuera del alcance del MVP), de la carga en Neon o de publicar instaladores.
5. Commit, push, merge, tag y release: siempre con la confirmación del usuario.

Roles que el plan omite: `mobile` (no hay app nativa), `integraciones` (no hay terceros ni pagos), `datos-ia` (no hay analítica ni LLM), `performance` (NF-03 se mide en 16b y 17) y los de negocio.

## Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Un error en el módulo de compartir expone datos ajenos | Alto (terceros, NF-13) | Un único módulo lector con el permiso dentro del SQL, FK compuestas en los permisos, `no-store`, nada en IndexedDB, matriz de 11 casos y revisión de `seguridad` |
| Errores de sincronización entre dispositivos: duplicados, pérdidas o conflictos | Se pierden series | Ids del cliente, `mutationId` idempotente, una fila por serie, lápidas en cascada sin purga, candado por usuario, recorte de reloj y E2E de CA-27 a CA-30, CA-72 y NF-02 |
| Horas de cómputo de Neon con 10 personas (~51 % en el peor caso) | La API queda sin base hasta el mes siguiente; la app sigue sin conexión | 0,25 CU fijo, sincronización cada 5 min, vigilancia tras el primer mes y alargar el intervalo si pasa del 70 % (ADR 0003) |
| iOS borra IndexedDB | Se pierden datos no sincronizados | `persist()`, sincronizar tras cada escritura, aviso a los 7 días, aviso de iOS (CA-69) y exportación |
| Deriva al convertir kg/lb | Récords o historial alterados | Se guarda lo ingresado, el kg exacto lo calcula la base y la aritmética es entera en `units.ts`, con pruebas (ADR 0010) |
| Se invita a terceros antes de tener los textos legales o con la Ley 21.719 sin revisar | Incumplimiento | Punto de control 3; aceptación versionada (`legal_acceptances`) que se puede volver a pedir |
| Arranque en frío de Render (~1 min) y latencia Chile–EE. UU. | Ingreso, administración y comparación lentos | Offline-first, mensaje «Conectando con el servidor», timeout de 90 s |
| El límite de peticiones en memoria se reinicia al dormir la API | Algo más de margen tras un reinicio | El freno de ingreso vive en la base. Se acepta con una sola instancia |
| Filtración de secretos o datos en el repositorio público | Alto e irreversible en el historial | `.gitignore`, `check-repo-hygiene.sh`, escaneo de secretos de GitHub, datos ficticios, rotación inmediata (ADR 0012) |
| `nombre_en` editado en el CSV | Cambia la clave y el ejercicio se retira | Regla «no se edita», `reemplazos.csv` y `replaced_by`; las rutinas guardan una copia del nombre |
| Tipo de registro por defecto equivocado (peso en ejercicios de tiempo o de peso corporal) | Registro incómodo | Informe de sospechosos, revisión del usuario (prerrequisitos del plan) y `overrides.csv` |
| Electron: mantenimiento cada 8 semanas, sin firma, inútil sin despliegue | Chromium sin parches, avisos de SmartScreen y Gatekeeper | Should fuera del MVP, `DESKTOP_MIN_VERSION`, Dependabot, artefactos de CI y documentación (ADR 0008) |
| Cambian los planes gratuitos | Hay que migrar | Piezas estándar y reemplazables, respaldo exportable |
| El Worker tiene 10 ms de CPU por petición | Falla el proxy | Reenvía el stream sin leer el cuerpo; se mide en la prueba desechable |
| Cloudflare pide tarjeta (no verificado) | Incumple P-13 | Alternativa: un host estático con rewrite de proxy (no verificado) |
| `exercise_id` sin FK | Referencias inválidas | Validación en la API (I-8), catálogo que nunca se borra y copia del nombre |
| El MVP creció (comparación, administración, unidades, dispositivos) | Más plazo | `scrum` vuelve a estimar; el orden de 15a a 16d entrega primero el uso diario |

## Preguntas abiertas

Ninguna detiene el trabajo. Cada una tiene su valor por defecto, que se aplica si no hay respuesta.

| ID | Pregunta | Por defecto | Quién |
|---|---|---|---|
| AQ-01 | ¿Se conecta escribiendo el nombre de usuario exacto o eligiendo de un directorio del grupo? | Nombre de usuario exacto, sin directorio (coincide con S-01 de la UX). Revela si un nombre existe; se acepta en un grupo pequeño con límite de peticiones | usuario, `legal` |
| AQ-02 | ¿Los ejercicios solo de peso corporal van por defecto como «reps»? | Sin override, `weight_reps` como dice el requisito. El informe y `overrides.csv` proponen «reps» para que el usuario lo revise | usuario |
| AQ-03 | ¿La comparación muestra la fecha del récord de la otra persona? | No (minimización, CA-56) | usuario, `legal` |
| AQ-04 | ¿Qué región? | Render Ohio + Neon `aws-us-east-2` | usuario |
| AQ-05 | ¿Cómo se prueba la instalación en iPhone (CA-02)? | mkcert con la CA instalada en el iPhone. Un túnel (`cloudflared`) exige aprobación porque expone el equipo | usuario |
| AQ-06 | ¿Con qué licencia se publica la lista propia? | Apache-2.0, la del repositorio | `legal` |
| AQ-07 | ¿Las migraciones se aplican al arrancar en producción? | Sí, con candado advisory | `devops` |
| AQ-08 | ¿Sincronizar cada 5 min con la app visible (antes, 60 s)? | Sí, por el cómputo de Neon. Tras cada escritura sigue siendo inmediato | usuario |
| AQ-09 | ¿Sesión de 180 días con renovación deslizante para terceros? | Sí: es una app offline de uso semanal, se revoca por dispositivo y al cambiar la contraseña | `seguridad` |
| AQ-10 | ¿LWW por el reloj del dispositivo, recortado a +5 min? | Sí | usuario |
| AQ-11 | ¿Exportar desde el cliente, con el registro de compartidos solo si hay conexión? | Sí; sin conexión, el archivo lo indica | `legal` |
| AQ-12 | ¿Las cuentas se identifican con nombre de usuario, sin correo? | Sí (NF-12) | usuario |
| AQ-13 | ¿postgres.js 3.4.10 y TypeScript 6.0.x (como Munch Mate) en vez de 4.2.0 y 7.0.2? | Sí; las versiones nuevas se evalúan aparte | `devops` |
| AQ-14 | ¿Se aprueban `dexie`, `dexie-react-hooks` y `vite-plugin-pwa`? | Sí (ADR 0006) | usuario |
| AQ-15 | ¿Fuentes Barlow con `@fontsource/*` (2 dependencias npm, OFL-1.1, subconjunto latino incluido) o WOFF2 copiados con su licencia (propuesta S-07 de la UX)? | `@fontsource/*`: versionadas y con la licencia dentro del paquete. Ambas cumplen NF-12 | usuario |
| AQ-16 | ¿Tope duro de 50 cuentas en la base? | Sí, como protección del plan gratuito | usuario |
| AQ-17 | ¿Linter o formateador? | Ninguno en el MVP: `tsc` estricto y `.editorconfig` | usuario, `devops` |
| AQ-18 | Al borrar una cuenta, ¿se conservan sus eventos en el registro de consentimiento de los demás? | Sí, sin nombre (`counterpart_id = NULL`) | `legal` |
| AQ-19 | ¿Escritorio sin firma y sin auto-actualización del envoltorio en la primera iteración? | Sí, con el aviso `DESKTOP_MIN_VERSION` | usuario |
| AQ-20 | ¿Cloudflare deja usar Workers sin tarjeta? | Se supone que sí; `devops` lo verifica antes de desplegar | `devops` |
| AQ-21 | ¿La app de escritorio entra en el MVP (P-26)? | No, es Should y va justo después | usuario |
| AQ-22 | ¿Las invitaciones pendientes siguen valiendo tras traspasar el rol de dueño? | Sí | usuario |
| AQ-23 | ¿Tema claro? | Resuelta por el usuario (2026-12-06): oscuro, claro y «seguir al sistema» desde el inicio; oscuro por defecto; guardado en `user_settings.theme` (`dark`/`light`/`system`) | usuario, `ux` |
| AQ-24 | ¿Distancias en metros, sin millas? | Sí (P-22 solo habla de peso) | usuario |
| AQ-25 | ¿Borrar la cuenta se confirma escribiendo el nombre de usuario (S-08 de la UX) o con la contraseña? | La API exige la **contraseña** (volver a autenticarse antes de una acción irreversible). `ux` ajusta la hoja de confirmación | `ux`, `seguridad` |

La puesta en marcha y la operación estarán en [operations.md](operations.md) (paso 22).

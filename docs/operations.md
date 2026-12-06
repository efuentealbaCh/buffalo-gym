# Desarrollo y operación

Pendiente: ver [observaciones pendientes](pending.md).

## Desarrollo local
Pendiente: ver [observaciones pendientes](pending.md).

## Publicación y recuperación

**Estado: preparado, no desplegado.** Nada se ha creado en Cloudflare, Render ni Neon. Desplegar exige la aprobación ✅producción del usuario y sus cuentas (ADR 0003; AQ-20: confirmar que Cloudflare no pide tarjeta, P-13). Esta sección es el procedimiento para cuando decida hacerlo.

### Qué hay preparado

| Archivo | Qué es |
|---|---|
| `render.yaml` | Blueprint de la API: runtime Node nativo (sin Dockerfile), plan Free, Ohio, health check `/api/healthz`, `autoDeployTrigger: "off"` (cada despliegue lo dispara una persona) |
| `infra/scripts/start-api.sh` | `migrate && start`: migra con candado advisory (AQ-07) y deja a Node como proceso principal. Si migrar falla, la API no arranca y el despliegue falla; la versión anterior sigue sirviendo |
| `apps/api/package.json` (`build`) | Compila con `tsc` y copia `src/db/migrations/*.sql` a `dist/db/migrations` (`tsc` no copia los `.sql`) |
| `apps/web/wrangler.jsonc` | Worker con static assets de `apps/web/dist`, fallback SPA y `run_worker_first: ["/api/*"]` |
| `apps/web/worker/index.ts` | Reenvía `/api/*` a Render con `X-Proxy-Secret` y `X-Client-IP`; borra esas cabeceras si vienen del cliente. Falla cerrado (503) si falta el secreto o `API_ORIGIN` sigue siendo el marcador. Sus pruebas: `node --test "apps/web/worker/*.test.ts"` (parte de `pnpm test`) |
| `apps/web/public/_headers` | CSP, `Referrer-Policy`, `nosniff` y caché larga para `/assets/*` |
| `infra/scripts/{backup,restore,db-common}.sh` | `pnpm db:backup` y `pnpm db:restore` |
| `infra/scripts/smoke-prod.sh` | `pnpm smoke:prod`: producción simulada (base vacía, `migrate && start`, `/api/healthz`, SIGTERM). Corre también en la CI (job `smoke`) |

### Variables y secretos

Los secretos nunca van al repositorio ni a `.env.example` (solo marcadores).

| Variable | Dónde se configura | Secreto |
|---|---|---|
| `DATABASE_URL` (Neon, conexión **directa**, `?sslmode=require`) | Render (pedida al crear el Blueprint) | Sí |
| `SETUP_CODE`, `PROXY_SECRET` | Render (pedidas al crear el Blueprint). `PROXY_SECRET` también en el Worker con `wrangler secret put` y con **el mismo valor** | Sí |
| `PUBLIC_ORIGIN` (`https://<app>.<subdominio>.workers.dev`) | Render | No |
| `NODE_ENV`, `NODE_VERSION`, `LOG_LEVEL`, `LIMIT_*`, `RATE_LIMIT_*`, `DEFAULT_MAX_ACCOUNTS`, `INVITATION_TTL_DAYS`, `SESSION_TTL_DAYS` | `render.yaml` | No |
| `API_ORIGIN` | `apps/web/wrangler.jsonc` (`vars`) | No |

### Comprobaciones previas (locales, sin credenciales)

```bash
pnpm install --frozen-lockfile
pnpm typecheck && pnpm test && pnpm build
pnpm hosting:check            # wrangler deploy --dry-run: valida wrangler.jsonc y empaqueta el Worker
pnpm db:up && pnpm smoke:prod # migrate && start sobre una base VACÍA + /api/healthz
```

`smoke:prod` solo corre contra una base local, y falla si la base ya tiene el esquema (comprueba que migra desde cero). Para repetirla: `pnpm db:down` y `pnpm db:up` con el volumen vacío, o `DROP SCHEMA public CASCADE; CREATE SCHEMA public;` en la base local.

### Primer despliegue (requiere ✅producción y las cuentas del usuario)

1. Crear las cuentas gratuitas (Cloudflare, Render, Neon) sin tarjeta. Si Cloudflare la pide, parar y consultar al usuario (ADR 0003, «Revisar si»).
2. Cloudflare: `pnpm --filter @app/web exec wrangler login` y registrar el subdominio `workers.dev`. Con él se conoce el origen público `https://buffalo-gym.<subdominio>.workers.dev`.
3. Neon: proyecto en `aws-us-east-2`, con la misma versión mayor de Postgres que la local si está disponible, y cómputo máximo de **0,25 CU** (panel). Copiar la cadena de conexión **directa** (no la del pooler) con `sslmode=require`.
4. Generar `SETUP_CODE` y `PROXY_SECRET` (`openssl rand -hex 32`) y guardarlos en un gestor de contraseñas.
5. Render: *New > Blueprint* apuntando al repositorio (el `render.yaml` debe estar en la rama que se conecte). Rellenar `DATABASE_URL`, `PUBLIC_ORIGIN`, `SETUP_CODE` y `PROXY_SECRET`. El primer arranque aplica `0001_init.sql` y deja `/api/healthz` en 200. Anotar la URL pública del servicio.
6. Worker: escribir esa URL en `API_ORIGIN` de `apps/web/wrangler.jsonc`, fijar el secreto (`wrangler secret put PROXY_SECRET`, con el valor del paso 4) y publicar con `pnpm build && pnpm --filter @app/web exec wrangler deploy`.
7. Verificar: `curl https://<app>.<subdominio>.workers.dev/api/healthz` (200) y abrir la PWA.
8. Crear la cuenta del dueño con `SETUP_CODE` y cargar el catálogo desde la máquina del dueño (`DATABASE_URL` de Neon; es una escritura en producción y necesita ✅producción): `pnpm catalog:import -- --source own`.
9. Prueba desechable del ADR 0003: medir arranque en frío y latencia desde Chile, y las CU-h por sesión real.
10. Hacer un respaldo (abajo) y guardarlo antes de invitar a nadie.

### Despliegues posteriores

- **API:** *Manual Deploy* en Render (no hay despliegue automático). Con una migración nueva, hacer antes un respaldo. Las migraciones solo agregan cambios, así que la versión anterior del código sigue funcionando con el esquema nuevo.
- **Web:** `pnpm build && pnpm --filter @app/web exec wrangler deploy`.
- Si un cambio de API y web va junto, publicar primero la API.

### Rollback

- **API (código):** en Render, *Deploys* y *Rollback* a la versión anterior. No revierte la base.
- **Web:** `pnpm --filter @app/web exec wrangler rollback`, o volver a publicar el commit anterior.
- **Base:** no hay migraciones «down». Una migración que falla se revierte sola (transacción única con candado advisory) y la API no arranca. Si una migración aplicada con éxito resulta mala, la salida es una migración correctiva nueva; si hubo daño en los datos, restaurar el último respaldo (se pierde lo escrito desde entonces; la PWA reenvía lo pendiente al sincronizar).

### Respaldo (NF-11)

```bash
pnpm db:backup               # backups/buffalo-<UTC>.dump, formato custom, permisos 600
pnpm db:backup mi-archivo.dump
```

- Corre `pg_dump -Fc` desde la imagen `postgres:18-alpine` (variable `PG_IMAGE` para cambiarla) contra `DATABASE_URL`: el Postgres local o Neon. Solo lee. Necesita Docker y red de host (Linux).
- Comprueba que el archivo se puede leer y que tiene tablas antes de darlo por bueno, y no sobrescribe un respaldo existente.
- `backups/` está ignorado por git (y `*.dump` también). Los respaldos contienen datos personales de terceros: no se versionan, no se suben a lugares públicos y, si se guardan fuera de este equipo, que sea cifrados.
- Cuándo: antes de cada despliegue con migración, tras el primer alta de usuarios y de forma periódica (por ejemplo, semanal). Contra Neon (`DATABASE_URL=<directa> pnpm db:backup`) es una operación sobre producción y despierta el cómputo: requiere ✅producción.

### Restauración

```bash
pnpm db:restore backups/buffalo-<UTC>.dump          # pide escribir el nombre de la base
pnpm db:restore backups/buffalo-<UTC>.dump --yes    # sin preguntar (scripts)
```

- **Destructivo:** `pg_restore --clean --if-exists --single-transaction --no-owner --no-acl`. Reemplaza las tablas del respaldo; si algo falla, la transacción se revierte y la base queda como estaba. Lo que la base tenga y el respaldo no, se conserva.
- Para recuperarse de un desastre, lo mejor es restaurar en una base **vacía** (un proyecto o branch nuevo de Neon) y apuntar `DATABASE_URL` de Render a ella.
- Contra una base que no es local exige además `ALLOW_REMOTE_RESTORE=1`. Es infraestructura viva: solo con ✅producción.
- Tras restaurar un respaldo de un esquema anterior, la API aplica las migraciones pendientes al arrancar (o `pnpm db:migrate`). El `schema_migrations` restaurado impide re-aplicar o alterar las ya hechas.
- Probado en local (2026-12-06): respaldo con datos ficticios, borrado, restauración sobre la misma base y sobre una base vacía; con confirmación equivocada, sin terminal, con archivo corrupto y con destino remoto, el script se detiene sin tocar nada. No probado contra Neon.

### Primer acceso lento (P-15)

La API gratuita de Render se duerme a los 15 min sin tráfico y tarda cerca de 1 min en despertar; Neon se suspende a los 5 min sin consultas y despierta con la primera. La PWA registra sin conexión y no lo nota; sí lo notan el ingreso, la administración, la comparación y la primera sincronización (timeout de 90 s y mensaje «Conectando con el servidor»). `/api/healthz` no toca la base, así que despertar la API no gasta cómputo de Neon. No se usa pinger (ADR 0003). Si una petición tarda más de 90 s: reintentar y revisar los logs en Render.

### Vigilancia

Tras el primer mes con personas reales, revisar las horas de cómputo de Neon en su panel. Si pasan del 70 %, alargar el intervalo de sincronización (ADR 0003). Si Render o Neon agotan su cupo gratuito suspenden el servicio, y la PWA sigue registrando sin conexión.

### Lo que no se ha podido probar sin cuentas

Que Cloudflare no exija tarjeta, el build de Render con su Node y pnpm reales, el `wrangler deploy` real, la conexión TLS a Neon, la latencia y el arranque en frío, y los límites de los planes. Lo demás se probó en local (ver «Comprobaciones previas»).

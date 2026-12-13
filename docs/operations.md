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
| `DATABASE_URL` (Neon, conexión **directa**, `?sslmode=verify-full`; ver «TLS hacia la base») | Render (pedida al crear el Blueprint) | Sí |
| `SETUP_CODE` (≥ 16 caracteres), `PROXY_SECRET` (≥ 32 caracteres) | Render (pedidas al crear el Blueprint). `PROXY_SECRET` también en el Worker con `wrangler secret put` y con **el mismo valor**. La API los exige así en producción; `openssl rand -hex 32` da 64 | Sí |
| `PUBLIC_ORIGIN` (`https://<app>.<subdominio>.workers.dev`; en producción debe ser **https**) | Render | No |
| `NODE_ENV`, `NODE_VERSION`, `LOG_LEVEL`, `LIMIT_*` (incluidos `LIMIT_WORKOUTS`, `LIMIT_EXERCISES_PER_WORKOUT`, `LIMIT_SETS_PER_EXERCISE` y `LIMIT_SHARE_EVENTS`, topes de volumen de S-03), `RATE_LIMIT_*` (incluida `RATE_LIMIT_CONNECTION_REQUESTS_PER_MIN`, 10 por defecto, S-15), `DEFAULT_MAX_ACCOUNTS`, `INVITATION_TTL_DAYS`, `SESSION_TTL_DAYS` | `render.yaml` | No |
| `API_ORIGIN` | `apps/web/wrangler.jsonc` (`vars`) | No |

### Comprobaciones previas (locales, sin credenciales)

```bash
pnpm install --frozen-lockfile
pnpm typecheck && pnpm test && pnpm build
pnpm hosting:check            # wrangler deploy --dry-run: valida wrangler.jsonc y empaqueta el Worker
pnpm db:up && pnpm smoke:prod # migrate && start sobre una base VACÍA + /api/healthz
```

`smoke:prod` solo corre contra una base local, y falla si la base ya tiene el esquema (comprueba que migra desde cero). Para repetirla: `pnpm db:down` y `pnpm db:up` con el volumen vacío, o `DROP SCHEMA public CASCADE; CREATE SCHEMA public;` en la base local.

### Medios de «Ver ejecución» antes de publicar (S-01, S-03)

`apps/web/public/exercise-media/` no se versiona. Si `exercise-media.manifest.json` tiene ítems activos, antes de `pnpm build` y del despliegue de la web:

```bash
pnpm media:fetch                      # descarga y verifica sha256 de lo activo
pnpm media:fetch -- --check-files     # valida el manifiesto y falla (código 1) si falta algún archivo activo o LICENSES.txt
```

Con el manifiesto vacío ambos pasan sin descargar nada. `--check` sigue validando sin red ni archivos (es lo que corre el CI). `--out` debe terminar en `exercise-media`; la descarga solo borra medios con nombre `<slug>.<hash12>.(png|webp|mp4)`, temporales `.*.tmp` y `LICENSES.txt`, y deja intacto cualquier otro archivo o carpeta (los informa como «ajenos intactos»).

### Primer despliegue (requiere ✅producción y las cuentas del usuario)

1. Crear las cuentas gratuitas (Cloudflare, Render, Neon) sin tarjeta. Si Cloudflare la pide, parar y consultar al usuario (ADR 0003, «Revisar si»).
2. Cloudflare: `pnpm --filter @app/web exec wrangler login` y registrar el subdominio `workers.dev`. Con él se conoce el origen público `https://buffalo-gym.<subdominio>.workers.dev`.
3. Neon: proyecto en `aws-us-east-2`, con la misma versión mayor de Postgres que la local si está disponible, y cómputo máximo de **0,25 CU** (panel). Copiar la cadena de conexión **directa** (no la del pooler) y cambiar `sslmode=require` por `sslmode=verify-full` (sin `channel_binding` en esta URL; ver «TLS hacia la base»).
4. Generar `SETUP_CODE` y `PROXY_SECRET` (`openssl rand -hex 32`; la API exige ≥ 16 y ≥ 32 caracteres) y guardarlos en un gestor de contraseñas.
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

### TLS hacia la base (S-05)

- `sslmode=require` **cifra pero no verifica** el certificado ni el nombre del servidor: quien se interponga en la red podría suplantar a Neon. El driver de la API (`postgres` 3.4) con `require` desactiva la validación (`rejectUnauthorized: false`; comprobado en local contra un servidor con un certificado no confiable). Por eso la URL de producción lleva `sslmode=verify-full`: el driver valida la cadena contra las CA de Node (Neon usa una CA pública) y el nombre del host.
- `channel_binding=require` **no** va en la `DATABASE_URL` de la API: el driver envía los parámetros desconocidos de la URL al servidor como parámetros de sesión y la conexión fallaría. Los scripts de respaldo sí lo exigen (variable `PGCHANNELBINDING=require` solo hacia bases remotas; `PG_CHANNEL_BINDING=prefer` lo relaja si el servidor no lo soporta) y validan con `PGSSLROOTCERT=system` (CA del sistema de la imagen; `PG_SSLROOTCERT=<ruta>` para una CA propia).
- `backup.sh` y `restore.sh` se niegan a conectar con una base remota si la URL no lleva `sslmode=verify-full`.
- Probado en local (2026-12-08) con un Postgres 18 con TLS y una CA propia: `require` rechazado por los scripts; `verify-full` sin la CA falla («certificate verify failed»); con la CA funciona; un host fuera del certificado falla («does not match host name»); el respaldo con `channel_binding=require` sobre SCRAM funciona. **No probado contra Neon** (validación con su CA pública y channel binding con su proxy): primera comprobación al desplegar.

### Respaldo (NF-11)

```bash
pnpm db:backup               # backups/buffalo-<UTC>.dump, formato custom, permisos 600
pnpm db:backup mi-archivo.dump
```

- Corre `pg_dump -Fc` desde la imagen `postgres:18-alpine` (variable `PG_IMAGE` para cambiarla) contra `DATABASE_URL`: el Postgres local o Neon. Solo lee. Necesita Docker y red de host (Linux).
- Comprueba que el archivo se puede leer y que tiene tablas antes de darlo por bueno, y no sobrescribe un respaldo existente.
- `backups/` está ignorado por git (y `*.dump` también). Los respaldos contienen datos personales de terceros, **van sin cifrar** (`pg_dump` no cifra y el script no lo hace) y contienen hashes de contraseña y tokens de sesión: no se versionan, no se suben a lugares públicos y, si se guardan fuera de este equipo, se cifran antes (por ejemplo `age -p` o `gpg -c`) o van a un disco cifrado. Se guardan con permisos 600 en una carpeta 700.
- Cuándo: antes de cada despliegue con migración, tras el primer alta de usuarios y de forma periódica (por ejemplo, semanal). Contra Neon (`DATABASE_URL=<directa> pnpm db:backup`) es una operación sobre producción y despierta el cómputo: requiere ✅producción.

### Restauración

```bash
pnpm db:restore backups/buffalo-<UTC>.dump          # pide escribir el nombre de la base
pnpm db:restore backups/buffalo-<UTC>.dump --yes    # sin preguntar (scripts)
```

- **Destructivo:** `pg_restore --clean --if-exists --single-transaction --no-owner --no-acl`. Reemplaza las tablas del respaldo; si algo falla, la transacción se revierte y la base queda como estaba. Lo que la base tenga y el respaldo no, se conserva.
- Para recuperarse de un desastre, lo mejor es restaurar en una base **vacía** (un proyecto o branch nuevo de Neon) y apuntar `DATABASE_URL` de Render a ella. **Detener la API antes** de restaurar.
- Contra una base que no es local exige además `ALLOW_REMOTE_RESTORE=1` y `sslmode=verify-full`. Es infraestructura viva: solo con ✅producción.
- **Cursor de sincronización por usuario (`user_sync_state`, ADR 0013):** cada usuario tiene su contador (`user_sync_state.last_seq`) y `change_seq` ya no se usa. Si el contador de un usuario bajara por debajo del cursor de uno de sus dispositivos, sus cambios nuevos reutilizarían números ya vistos y ese dispositivo se los saltaría. El script, en este orden:
  1. **Antes** de restaurar anota `last_seq` de cada usuario del destino (si el destino aún no tiene `0003` pero sí las 7 tablas sincronizables, anota `max(seq)` por usuario). Valida cada par (uuid, entero) antes de usarlo en SQL.
  2. Restaura (`pg_restore`) y vacía `auth_sessions` de inmediato.
  3. Ejecuta `pnpm db:migrate` sobre la misma `DATABASE_URL`: un respaldo anterior a `0003` queda renumerado **antes** del ajuste. Por eso `pnpm db:restore` necesita `pnpm install` hecho (es el único script de respaldo que lo exige).
  4. En una transacción deja, **por usuario**, `last_seq = GREATEST(anotado, restaurado) + margen` y vuelve a vaciar `auth_sessions`. El máximo es por usuario (no hay un valor común que delate al más activo) y el margen se suma igual a todos.
  - **Destino nuevo o sin contadores** (base vacía, o sin ningún `last_seq` anotado): no hay valor previo que respetar y el cursor de los clientes pudo llegar a lo escrito desde el respaldo. Hay que pasar `--seq-margin=N` con un N mayor que ese número de cambios por usuario (p. ej. `--seq-margin=1000000`); sin él, el script se detiene (código 2) sin tocar nada. Con `0` se acepta explícitamente que no hay clientes. Con margen > 0 también se crea el contador de los usuarios que aún no tenían cambios en el respaldo.
  - Si hay usuarios sin valor anotado y el margen es 0 (cuentas que el destino no tenía), el script avisa: quedan en el valor del respaldo.
  - **Respaldo anterior a `0003` sobre una base que ya tiene `0003`:** `pg_restore --clean` fallaría (la clave foránea de `user_sync_state` impide borrar `users`). El script lo detecta antes de tocar nada y se detiene (código 1): hay que restaurar en una base **vacía** con `--seq-margin=N`.
  - Si fallan la migración o el ajuste, los datos ya están restaurados y `auth_sessions` ya está vacía: el script lo dice, imprime el SQL del ajuste y pide **no arrancar la API** hasta completar `pnpm db:migrate` y ese SQL.
- **Sesiones:** tras restaurar se vacía `auth_sessions`: el respaldo revive sesiones que pudieron revocarse y todas las personas deben volver a iniciar sesión (los dispositivos se conservan).
- **Lo que revive un respaldo (S-12):** contraseñas antiguas (quien la cambió después del respaldo vuelve a la anterior), cuentas ya borradas o deshabilitadas, invitaciones ya usadas o revocadas, y todo dato borrado después. Tras restaurar, reaplicar las bajas y cambios de clave hechos desde el respaldo (puede haber una obligación legal de borrado ante la solicitud de una persona) y avisar a quien corresponda. Por eso conviene llevar un registro de las bajas entre respaldos.
- Con un respaldo de un esquema anterior, el script ya aplica las migraciones pendientes (paso 3 de arriba); no hay que repetirlo. El `schema_migrations` restaurado impide re-aplicar o alterar las ya hechas. Si el respaldo trae una migración que este código no tiene, `db:migrate` se detiene y la API tampoco arrancaría.
- Probado en local (2026-12-08, Postgres 18 desechable en el puerto 55432, datos ficticios de dos usuarios, ADR 0013): respaldo con A en 5 y B en 2; tras escribir A hasta 8 y B hasta 3, restaurar sobre la misma base dejó los contadores en 8 y 3 (filas vueltas a 5 y 2), sin sesiones, y la siguiente escritura recibió 9 y 4; con `--seq-margin=100` quedaron en 109 y 104. Un respaldo posterior a `0003` sobre una base vacía sin margen se detuvo (código 2) y con `--seq-margin=1000` dejó 1109, 1104 y 1000 (usuario sin cambios). Un respaldo anterior a `0003` sobre una base vacía con `--seq-margin=1000` se renumeró (`M + 1..N`) y quedó en `M + N + 1000`; sobre una base anterior a `0003` con escrituras posteriores respetó el mayor `seq` anotado. Un respaldo anterior a `0003` sobre una base con `0003`, con confirmación equivocada, sin terminal, con archivo corrupto o inexistente, con destino remoto sin permiso, sin `verify-full`, con `--seq-margin` inválido y sobre un destino con solo parte de las tablas: el script se detiene sin tocar nada. Con un respaldo que trae una migración desconocida, la migración falla y el script deja `auth_sessions` vacía, imprime el SQL y sale con código 1. No probado contra Neon, ni el fallo del propio ajuste tras migrar (solo se imprime el mismo SQL).

#### Migración `0003` y `change_seq` (ADR 0013)

- `0003` **renumera los cursores** de las 7 tablas sincronizables (por usuario, `M + 1..N` en el orden anterior, con `M` el mayor `seq` que ya tenía): tras aplicarla, **cada dispositivo vuelve a descargar sus datos una vez** (idempotente) y sigue por el contador nuevo. Es esperable, no un fallo. Aplicarla en Neon es una operación sobre producción: requiere ✅producción, y conviene un respaldo antes.
- `change_seq` queda **sin uso** (con un comentario en la base) hasta una migración correctiva `0004` que la elimine o que revierta el contador por usuario (ADR 0013, «Reversión»). Ningún script la lee ni la modifica.
- La API anterior a `0003` no arranca con `0003` aplicada («La base tiene la migración 0003, que no existe en el código»): si hay que volver atrás, es con esa migración correctiva, no con un rollback del código.

### Primer acceso lento (P-15)

La API gratuita de Render se duerme a los 15 min sin tráfico y tarda cerca de 1 min en despertar; Neon se suspende a los 5 min sin consultas y despierta con la primera. La PWA registra sin conexión y no lo nota; sí lo notan el ingreso, la administración, la comparación y la primera sincronización (timeout de 90 s y mensaje «Conectando con el servidor»). `/api/healthz` no toca la base, así que despertar la API no gasta cómputo de Neon. No se usa pinger (ADR 0003). Si una petición tarda más de 90 s: reintentar y revisar los logs en Render.

### Cuota de Workers (S-16)

El Worker pasa **todas** las peticiones `/api/*` (`run_worker_first`) y cada una cuenta contra la cuota del plan Free: 100.000 peticiones al día y 10 ms de CPU por petición (ADR 0003; verificar los valores vigentes en el panel de Cloudflare). Los estáticos de la PWA no cuentan. Riesgos:

- El consumo normal es bajo (~600/día con 10 personas, < 1 %), pero **cualquiera** que conozca la URL pública puede enviar peticiones a `/api/*` (también sin sesión y con respuestas 401/429): el límite de tasa vive en la API, después del Worker, y no protege la cuota. Un bucle o un bot puede agotar las 100.000 en minutos.
- Al agotarla, Cloudflare responde con error a las peticiones al Worker (código 1027) hasta que la cuota se reinicia a las 00:00 UTC. La PWA sigue cargando y registrando sin conexión, pero no sincroniza, no inicia sesión ni administra hasta el reinicio.
- Vigilar en el panel (Workers y Pages > buffalo-gym > Metrics) el número de peticiones por día; revisar tras el primer mes y ante cualquier aviso de cuota.
- Mitigación si ocurre: una regla de límite de tasa o de bloqueo en el WAF de Cloudflare para `/api/*` (comprobar qué incluye el plan gratuito), desplegar un Worker con tope propio, o pasar al plan Workers de pago. No se ha implementado ninguna: es una decisión del usuario.

### Vigilancia

Tras el primer mes con personas reales, revisar las horas de cómputo de Neon en su panel. Si pasan del 70 %, alargar el intervalo de sincronización (ADR 0003). Si Render o Neon agotan su cupo gratuito suspenden el servicio, y la PWA sigue registrando sin conexión.

### Lo que no se ha podido probar sin cuentas

Que Cloudflare no exija tarjeta, el build de Render con su Node y pnpm reales, el `wrangler deploy` real, la conexión TLS a Neon, la latencia y el arranque en frío, y los límites de los planes. Lo demás se probó en local (ver «Comprobaciones previas»).

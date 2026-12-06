# Stack heredable de Munch Mate y hosting gratuito para Buffalo Gym

- Fecha de la investigación y de consulta de todas las fuentes: 2026-12-05
- Informa: qué heredar del stack (pm / arquitecto) y dónde alojar frontend, backend y base de datos.
- No decide alcance ni arquitectura.

## Resumen

- De Munch Mate conviene heredar el núcleo (Node 24, pnpm, TypeScript estricto, React + Vite, Express, PostgreSQL, Zod, Pino) y las convenciones. Valkey/BullMQ, Socket.IO, Garage, Traefik/Caddy, workers, mapas, 3D y Electron no tienen un caso de uso conocido en un gimnasio personal.
- Electron sí sirve como base de algunas herramientas de desarrollo front (Responsively App, React DevTools standalone), pero se usan como programas aparte. No requiere añadirlo al repo.
- Combinación sin tarjeta que mejor encaja (a validar): estáticos en Cloudflare + API en Render Free + Neon, API y base en la misma región de EE. UU. Coste: arranque en frío de la API de cerca de 1 minuto.
- Si se acepta registrar tarjeta: Cloud Run (Santiago o São Paulo) + Neon (São Paulo) acerca el backend a Chile.
- No sirven para datos duraderos: Postgres gratis de Render (caduca a los 30 días).

## Supuestos por defecto

| ID | Supuesto | Cómo validarlo |
|---|---|---|
| SU-01 | Uso personal, no comercial, 1-2 usuarios, desde Chile | Confirmar con el usuario |
| SU-02 | Funciones: rutinas, registro de series e historial, imágenes de ejercicios. Sin pagos, delivery, mesas ni impresión | `pm` |
| SU-03 | Se prefiere no registrar tarjeta | Confirmar con el usuario |
| SU-04 | La señal en el gimnasio puede ser mala, así que el modo offline importa | Probar cobertura en el gimnasio; `pm` |
| SU-05 | Catálogo de ejercicios de cientos de imágenes como máximo (menos de 1 GB) | Contar el catálogo y el peso medio |
| SU-06 | Basta una SPA estática; no se necesita SSR (no hay páginas públicas que indexar) | `arquitecto` |
| SU-07 | Se reutiliza TypeScript/Node y no se cambia de lenguaje | Usuario / `arquitecto` |

## Hechos

### A. Inventario de Munch Mate

Fuente: clon local de solo lectura (`package.json` de raíz, apps y packages, `pnpm-workspace.yaml`, `compose*.yaml`, `infra/`, `.github/`, `docs/`, `AGENTS.md`, `CODING_STANDARDS.md`, `DESIGN.md`). Las versiones son las declaradas en los manifiestos (con `^` o `~` donde corresponde), no las resueltas en el lockfile.

La columna «¿Gimnasio?» es un juicio del investigador basado en SU-01 a SU-07, no un hecho.

#### Base y paquetes

| Pieza (versión) | Propósito | ¿Gimnasio? | Por qué |
|---|---|---|---|
| Node `>=24` (`.nvmrc` 24; imagen `24.21.0-alpine`) | Runtime | Sí | Base común de web y API |
| pnpm 12.9.1 con workspaces | Gestor y monorepo | Sí | Web + API + tipos compartidos |
| TypeScript `~6.0.3`, `strict`, `noUncheckedIndexedAccess` | Tipado | Sí | Barato desde el día 1 |
| `@app/types` (CommonJS) | Contratos compartidos | Sí | Evita duplicar contratos. El formato CommonJS obliga a un ajuste en Vite (`ssr.external`, `optimizeDeps`) |
| `@app/utils` | Lógica compartida | Después | Solo si hay lógica usada por dos consumidores |

#### Web (`apps/web`)

| Pieza (versión) | Propósito | ¿Gimnasio? | Por qué |
|---|---|---|---|
| React `^19.3.0`, react-dom | UI | Sí | |
| Vite `^8.3.8`, `@vitejs/plugin-react ^6.3.0` | Build | Sí | |
| TanStack Router `^1.170.46` | Rutas | Sí | Sirve también sin SSR |
| TanStack Start `^1.169.7` + Nitro `3.0.261103-rc` | SSR y server functions | No | SU-06. SSR añade un servidor Node para la web; Nitro está en versión rc |
| Tailwind `^4.3.3`, `@tailwindcss/vite`, tw-animate-css `^1.4.0` | Estilos | Sí | |
| Base UI `^1.9.0`, shadcn `^4.21.2`, class-variance-authority `^0.7.1`, cn `^0.4.0`, lucide-react `^1.52.0` | Componentes e íconos | Sí | Mismo sistema de componentes |
| react-hook-form `^7.89.0`, `@hookform/resolvers ^5.9.1` | Formularios | Sí | Registro de series y rutinas |
| Zod `^4.6.5` | Validación | Sí | Compartible entre web y API |
| sonner `^2.0.8` | Avisos | Sí, opcional | |
| `@tanstack/charts 1.5.0` | Gráficos | Después | Útil si hay gráficas de progreso |
| qrcode `^1.5.4` | QR de mesas y documentos | No | Sin mesas |
| maplibre-gl `6.11.2`, pmtiles `4.5.0`, `@protomaps/basemaps 5.7.2` | Mapas autoalojados | No | Sin delivery |
| three `0.186.1` | Plano 3D del local | No | |
| socket.io-client `^4.8.4` | Tiempo real | No | 1-2 usuarios sin vistas colaborativas conocidas |
| Vitest `^5.0.3` | Tests unitarios | Sí | |
| Playwright `^1.63.0` | E2E y capturas | Sí, acotado | Un flujo principal en viewport móvil |
| `manifest.webmanifest` + `sw.js` escrito a mano | PWA | Parcial | El manifest (`standalone`, íconos 192/512/maskable) es un buen molde. El `sw.js` solo gestiona push: sin `fetch` ni caché, no hay offline |

#### API y workers

| Pieza (versión) | Propósito | ¿Gimnasio? | Por qué |
|---|---|---|---|
| Express `^5.2.1` | HTTP | Sí | |
| effect `4.1.5` | Efectos, capas y runtime | Opcional | Curva de aprendizaje y dependencia estructural; heredar solo si se quiere el mismo estilo |
| postgres `3.4.9` + migraciones SQL propias (`0001`-`0008`) | Acceso a datos | Sí | Sin ORM; migraciones solo aditivas |
| Zod `^4.6.5` | Validación | Sí | |
| class-validator `^0.15.1`, class-transformer `^0.5.1`, reflect-metadata `^0.2.2` | DTOs con decoradores | No | Duplica el papel de Zod |
| argon2 `^0.45.1`, jsonwebtoken `^9.0.3`, cookie-parser `^1.4.7` | Auth con cookies HTTP-only | Sí, si hay auth propia | Depende de la decisión de auth |
| multer `^2.0.2`, sharp `^0.35.5` | Subida y re-codificado de imágenes | Solo si se suben fotos | Con catálogo fijo se pueden optimizar en el build |
| `@aws-sdk/client-s3 ^3.1146.0` | Almacenamiento S3 | Solo si hay subidas | |
| pino `^10.4.0`, pino-http, pino-pretty | Logs | Sí | |
| dotenv `^17.4.2`, dotenv-expand | Entorno | Opcional | Node 24 ya lee `.env` con `--env-file` (verificar si basta la expansión) |
| socket.io `4.8.3`, `@socket.io/redis-adapter`, `redis-emitter` | Tiempo real | No | |
| BullMQ `^6.3.11`, ioredis `^6.0.0` | Colas, rate limit y caché sobre Valkey | No | Sin trabajos pesados; el rate limit de una instancia puede ir en memoria |
| App `workers` | Proceso de trabajos | No | |
| nodemailer `^10.0.15` | Correo | No por ahora | Solo si hay verificación o recuperación por correo |
| pdfkit `^0.20.2` | PDF | No | |
| web-push `3.6.7` (VAPID) | Notificaciones | Después | Solo si se piden recordatorios |
| Jest `^30.5.2`, ts-jest, supertest `^7.3.1` | Tests API | Decidir | Conviven Jest (API) y Vitest (web); en un repo nuevo basta uno (propuesta: Vitest) |
| testcontainers `^12.2.0` (+ postgresql) | Integración con servicios reales | Sí | Postgres real en tests; requiere Docker |
| mongodb `^7.8.0` (dev) | Importador de datos antiguos | No | |
| tsc-watch `^7.2.0` | Recarga en desarrollo | Opcional | |

#### Print agent (`apps/print-agent`)

| Pieza (versión) | Propósito | ¿Gimnasio? |
|---|---|---|
| socket.io-client, cliente ESC/POS, impresión USB y de red | Imprimir comandas en impresoras térmicas | No |
| esbuild `^0.28.2`, postject `1.0.0-alpha.6`, resedit `^3.1.0` | Empaquetar el agente como `.exe` con Node SEA | No |
| electron `45.4.1`, electron-builder `26.18.0` | Panel de escritorio Windows portable | No |
| Scripts de firma de código y workflow `print-agent.yml` (`windows-latest`) | Release del `.exe` | No |

#### Infraestructura y proceso

| Pieza | Propósito | ¿Gimnasio? | Por qué |
|---|---|---|---|
| PostgreSQL `18.7-alpine` | Datos | Sí | |
| Valkey `8.1.10` | Colas, tiempo real, rate limit, caché | No | |
| Garage `v2.4.1` | Almacenamiento S3 autoalojado | No | Operación y respaldo propios |
| Caddy `2.11.7`, Traefik (externo) | Proxy y TLS | No | El hosting gestionado da TLS |
| Mailpit `v1.31.4` | Correo de prueba | No | |
| `compose.yaml` + `.dev` / `.prod` / `.local` | Entornos | Solo dev con Postgres | |
| `infra/docker/backend.Dockerfile` (multi-stage, `pnpm deploy --prod`, usuario `node`) | Imagen de API | Sí, como patrón | Sirve en Render, Cloud Run, etc. |
| `infra/docker/web.Dockerfile` | Imagen SSR | No | SU-06 |
| `infra/scripts` (`env-init`, `smoke`, `backup`) | Operación | Adaptar `env-init` y respaldo | El resto (`garage-*`, `maps-init`, demo, `platform-admin`) no aplica |
| GitHub Actions: checks + despliegue SSH a VPS | CI/CD | Sí los checks; no el despliegue SSH | |
| Carriles `developer` / `developer-demo` y skill `port` | Demo separada | No | Sin demo |
| React Doctor (`pnpm dlx react-doctor@latest ... --scope changed`) | Revisión de React | Sí | |

### Electron en Munch Mate

- `src/desktop.ts` abre una `BrowserWindow` (1280x800) que carga la web ya desplegada. No contiene UI propia.
- Endurecimiento: `contextIsolation`, `sandbox`, `nodeIntegration: false`, instancia única, navegación limitada al origen del servidor, lista de permisos (portapapeles, notificaciones, geolocalización) y enlaces externos HTTPS en el navegador.
- Si el equipo está vinculado, ejecuta el agente de impresión dentro del mismo proceso mientras la ventana está abierta.
- La impresión directa no depende de Electron: existe además un ejecutable Node SEA sin ventana (`munchmate-impresora.exe`, cerca de 90 MB según su README). El motivo declarado del agente es imprimir sin el diálogo del navegador en impresoras USB y de red. Electron añade el «Panel de escritorio» sobre ese agente.
- Se construye como portable de Windows (`build:desktop`). El README declara el `.exe` del agente sin firmar, con avisos de SmartScreen.
- El README y los scripts leídos no muestran ningún uso de Electron como herramienta de desarrollo front.

### ¿Aporta Electron a una PWA?

| Uso | Evidencia | Qué implica |
|---|---|---|
| Envoltorio de escritorio | Chrome y Edge instalan PWAs en Linux, Windows, macOS y ChromeOS en ventana propia [S23]. En iOS se añade desde el menú compartir; en Android, Chrome y Samsung Internet generan WebAPK [S23] | La PWA ya cubre la ventana de escritorio. Electron no llega a iOS ni Android |
| Ver varios tamaños a la vez | Responsively App es un navegador libre basado en Electron: varios viewports a la vez, interacción replicada, DevTools y capturas [S24] | **Sí hay un uso real de desarrollo front.** Es un programa que se instala; no es dependencia del proyecto |
| Depurar React fuera del navegador de escritorio | El paquete `react-devtools` es una app Electron para Safari, navegadores móviles, webviews y React Native [S25] | **Uso real**, puntual. Se ejecuta aparte y se conecta con un script solo en desarrollo |
| Emulación y pruebas automáticas | Playwright emula dispositivo, viewport, táctil, geolocalización, permisos, modo oscuro y offline, sin necesitar Electron [S26] | Ya está en el stack de Munch Mate |
| Probar una app Electron | El soporte de Electron en Playwright es experimental [S27] | Si se envuelve la app, aparece una superficie de pruebas adicional |

Costos de mantener un envoltorio Electron propio:

- Nueva versión mayor cada 8 semanas; solo se soportan las 3 últimas estables [S28].
- La seguridad del empaquetado es responsabilidad del desarrollador; arrastra Chromium y Node y conviene seguir la última versión [S29].
- Distribución: build por sistema operativo, y firma para evitar avisos (README del print agent).

Lectura del investigador: la apreciación del usuario es correcta si se refiere a herramientas hechas con Electron. No encontré evidencia de que añadir Electron al repo de una PWA mejore su desarrollo front. Solo se justificaría con una necesidad que la web no cubra (por ejemplo hardware local, como la impresión en Munch Mate), y no hay ninguna conocida en el gimnasio.

### Convenciones y estructura que convendría heredar

- `AGENTS.md` corto que enlaza glosario, estándares, `docs/` y skill de verificación (Buffalo Gym ya tiene el esqueleto).
- Monorepo `apps/` + `packages/` + `infra/`; en Buffalo Gym bastaría `apps/web`, `apps/api`, `packages/types`.
- `engines`, `packageManager`, `.nvmrc`, `.editorconfig` (LF, 2 espacios), `tsconfig.base.json` estricto, `allowBuilds` explícito en pnpm.
- Secretos desde el entorno; `.env.example` y un script `env:init`.
- Validación en el borde, errores con códigos estables, logs Pino en stdout, cierre ordenado con `SIGTERM`.
- Reglas de negocio con un único lugar autoritativo en el servidor; escrituras dependientes atómicas.
- Aislamiento de datos: acotar cada consulta por el usuario autenticado (equivalente al `restaurant_id`); un ID enviado por el cliente no da acceso.
- Migraciones solo aditivas.
- Tests: unitarios de lógica, integración con Postgres real (Testcontainers) y verificación visual en móvil y escritorio.
- De `DESIGN.md`: teléfono primero (390 px), objetivos táctiles de al menos 40 px, tokens semánticos, tema claro/oscuro/sistema, fuente del sistema, carga/vacío/error como estados distintos, estados no solo por color, sin animaciones en bucle, `tabular-nums` en cifras, español de Chile.
- `paths-filter.yml` para no correr CI en cambios solo de documentación.

### Qué se puede quitar

1. Electron, electron-builder, print agent completo, esbuild/postject/resedit y firma de código.
2. App `workers`, BullMQ, ioredis, Valkey.
3. Socket.IO (server, cliente, adapter, emitter).
4. Garage, Traefik, Caddy, Mailpit.
5. TanStack Start SSR, Nitro, `web.Dockerfile`.
6. MapLibre, PMTiles, Protomaps, three.
7. qrcode, pdfkit, nodemailer, web-push (este último puede volver si hay recordatorios).
8. class-validator, class-transformer, reflect-metadata y decoradores.
9. mongodb y el importador.
10. multer, sharp y el SDK S3 mientras no haya subida de fotos.
11. Despliegue SSH a VPS, carriles demo, skill `port`, scripts de demo, mapas y plataforma.
12. Opcionales: effect, Jest (si se unifica en Vitest), dotenv.

### B. Hosting gratuito

#### Frontend (SPA/PWA estática)

| Candidato | Límites gratis | Suspensión | Tarjeta | Cercanía a Chile | HTTPS / SPA / cabeceras |
|---|---|---|---|---|---|
| Cloudflare Pages o Workers static assets | Pages: 500 builds/mes, 1 simultáneo, 20.000 archivos, 25 MiB por archivo [S1]. Workers: 100.000 peticiones/día cuando se invoca código [S2]; servir estáticos sin invocarlo no se factura como Worker [S3] | Ninguna descrita en las páginas consultadas | No verificado | CDN global; PoP en Chile no verificado | `_headers` hasta 100 reglas [S1][S4]; fallback SPA con `not_found_handling` [S3]; HTTPS no verificado en fuente consultada |
| Netlify Free | 300 créditos/mes con tope duro; deploy de producción 15, GB de ancho de banda 20, 10.000 peticiones 2 [S5][S6]. Equivale a 20 deploys/mes si no hubiera otro consumo | Comportamiento al agotar créditos no descrito en lo consultado | No indicada [S5][S6] | No verificado | `_headers` o `netlify.toml` [S7] (solo resultado de búsqueda) |
| Vercel Hobby | 100 GB de transferencia, 1 M peticiones CDN, 100 deploys/día [S8][S9] | Puede pausar el equipo si excede; en general esperar 30 días [S9] | No indicada [S8] | Región de cómputo São Paulo (`gru1`) [S10] | Restricción de uso comercial: no confirmada en el texto obtenido |
| Render Static Site | Workspace Hobby: 5 GB de ancho de banda y 500 min de build/mes [S13], compartidos con los servicios [S11] | No se describe suspensión por inactividad; sin tarjeta, al agotar ancho de banda se suspenden servicios gratis [S11] | Opcional según [S11]; al registrarla hay un cargo reembolsable de 1 USD [S13] | CDN global [S14] | HTTPS automático; cabeceras y reescrituras configurables [S14] |

Node 24 y Postgres no aplican a esta capa (Node 24 en build de Vercel disponible; por defecto 26.x [S15]).

#### Backend (API Node)

| Candidato | Límites gratis | Suspensión / frío | Tarjeta | Región más cercana | Node 24 / Postgres |
|---|---|---|---|---|---|
| Render Free web service | 0,1 CPU, 512 MB; 750 h/mes por workspace (un mes tiene como máximo 744 h); disco efímero [S11] | Duerme a los 15 min sin tráfico; despertar cerca de 1 min [S11] | Opcional [S11] | Sin Sudamérica: Oregon, Ohio, Virginia, Frankfurt, Singapur [S12] | Sí: 24.22.1 por defecto en servicios nuevos; fijar con `.nvmrc` y rango con tope [S16]. Conecta a Postgres externo |
| Google Cloud Run | 2 M peticiones, 180.000 vCPU-s, 360.000 GB-s, 1 GB de salida desde Norteamérica; Artifact Registry 0,5 GB [S17] | Escala a cero; arranque en frío al llegar una petición; instancias ociosas hasta 15 min [S18] | Sí: requiere cuenta de facturación; la prueba exige tarjeta [S17] | Santiago `southamerica-west1` y São Paulo, ambas Tier 2 [S19] | Node 24 soportado [S20]. Sin Postgres gratis incluido en lo consultado |
| Northflank Developer Sandbox | 2 servicios, 2 jobs, 1 base; cómputo «limitado» [S21] | No duerme [S21] | Sí, obligatoria [S21] | No listada [S21] | No verificado (por contenedor sería esperable) |
| Oracle Cloud Always Free (VM, no PaaS) | Ampere A1: 2 OCPU y 12 GB; 2 micro AMD; 200 GB de bloque [S30] | Sin frío; puede reclamar instancias ociosas 7 días (CPU, red y memoria bajo 20 %) [S30] | Sí en general [S32] (resultado de búsqueda) | Santiago y Valparaíso [S31]; una sola región suscrita en cuentas gratis [S31] | Instalación propia; administrar SO, TLS y respaldos |

Contradicción sobre Oracle: [S30] indica 2 OCPU/12 GB; un resultado de búsqueda de una página de Oracle sin fecha [S32] indica 4 OCPU/24 GB. Doy prioridad a la documentación.

Descartados o dudosos:

- **Koyeb**: la documentación aún describe una instancia gratis (512 MB, 0,1 vCPU, Frankfurt o Washington, duerme tras 1 h) [S33], pero la página de precios no lista cómputo gratis y parte en Pro a 29 USD/mes [S34]. Fuentes de terceros dicen que se retiró para cuentas nuevas en febrero de 2026 [S35].
- **Fly.io**: «1 USD de crédito sin tarjeta y 5 USD de uso al mes al añadirla»; todas las organizaciones requieren tarjeta [S36]. Hay región São Paulo, no Santiago [S37]. La misma fuente contiene frases difíciles de conciliar sobre la tarjeta: confirmar al registrarse.
- **Cloudflare Workers como API**: 10 ms de CPU por petición y 128 MB en el plan gratis [S2]. No es un runtime Node 24; hashing de contraseñas y `sharp` probablemente no encajen (supuesto).

#### Base de datos (PostgreSQL)

| Candidato | Límites gratis | Suspensión | Caducidad / respaldo | Tarjeta | Región | Versión |
|---|---|---|---|---|---|---|
| Neon Free | 1 GB por proyecto (20 GB total), 100 CU-h/proyecto/mes, 100 proyectos, 5 GB de salida [S38] | A los 5 min; reanuda con la siguiente consulta [S38], en cientos de ms [S39]. Al agotar CU-h o salida, se suspende hasta el próximo periodo [S38] | Permanente; historial de 6 h y 1 snapshot manual [S38] | No [S38] | São Paulo `aws-sa-east-1`; también us-east [S40] | 14 a 19; 18 por defecto [S41] |
| Supabase Free | 500 MB, 5 GB de salida, 2 proyectos activos [S42] | Pausa tras 1 semana con poca actividad; reanudar es manual [S43] | Restaurable hasta 1 año [S43]; sin backups automáticos [S42] | No indicada en [S42] | São Paulo `sa-east-1` [S44] | 17 es el valor por defecto según búsqueda; 18 no confirmado [S45]. En Free la conexión directa es solo IPv6; el pooler es IPv4 [S46] |
| Aiven Free PostgreSQL | 1 GB disco, 1 GB RAM, 1 CPU, 20 conexiones; backups incluidos [S47] | Puede apagar servicios sin actividad, con aviso; se reencienden [S47][S48] | Sin límite de tiempo [S48] | No [S48][S49] | No listada; Aiven puede cambiar proveedor o región [S47] | No indicada |
| Render Free Postgres | 1 GB, una activa [S11] | - | **Caduca a los 30 días**, 14 de gracia y se borra; sin backups [S11] | Opcional | Sin Sudamérica [S12] | - |

Contradicción sobre Neon: páginas antiguas de terceros citan 0,5 GB por proyecto; uso la página oficial de precios (1 GB) [S38].

#### Imágenes de ejercicios

| Opción | Límites gratis | Tarjeta | Cercanía | Notas |
|---|---|---|---|---|
| Dentro del frontend estático | Los del hosting; en Cloudflare, 20.000 archivos y 25 MiB por archivo [S1] | La del hosting | CDN | Sin servicio ni credenciales extra; añadir imágenes exige redeploy. Encaja con SU-05 y con precache offline |
| Cloudflare R2 | 10 GB-mes, 1 M operaciones A, 10 M B, salida gratis [S50] | Requiere pasar un checkout [S51]; terceros dicen que pide medio de pago (no confirmado) | Sin pista de ubicación en Sudamérica [S52] | API S3 |
| Supabase Storage | 1 GB, 50 MB por archivo, 5 GB de salida [S42] | No indicada | São Paulo [S44] | Se pausa con el proyecto (supuesto) |
| Cloudinary Free | 25 créditos/mes; 1 crédito = 1 GB almacenado, 1 GB de ancho de banda o 1.000 transformaciones [S53] | No [S53] | No verificado | Redimensiona al vuelo |

Neon ofrece 5 GB de objetos [S38], pero no en São Paulo [S40]. El almacenamiento gratis de Google Cloud Storage solo aplica en 3 regiones de EE. UU. [S17].

### Combinaciones posibles (comparación, no decisión)

| Combinación | A favor | En contra |
|---|---|---|
| **A.** Cloudflare estático + Render Free (Virginia u Ohio) + Neon (us-east) + imágenes estáticas | Tarjeta no obligatoria en Render ni Neon (Cloudflare sin verificar); sin caducidad de datos | Cerca de 1 min de frío en la API; latencia Chile-EE. UU. |
| **B.** Cloudflare estático + Cloud Run (Santiago/São Paulo) + Neon (São Paulo) | Backend y datos en Sudamérica; contenedor estándar | Tarjeta y riesgo de cargos; salida gratis solo desde Norteamérica |
| **C.** Estático + API en Render + Supabase (datos, storage) | Storage y base juntos | Pausa semanal con reanudación manual (unas vacaciones bastan); API sin región sudamericana |

Recomendación del investigador: evaluar primero A, porque cumple SU-03 y no pierde datos por calendario. Pasar a B si el frío o la latencia resultan inaceptables en una prueba real y el usuario acepta registrar tarjeta. La API y la base deben quedar en la misma región.

Cálculo a vigilar: si algo consulta la base de forma continua (health check que toca la BD, cola sobre Postgres, pinger anti-sueño), Neon no escala a cero. Con un cómputo de 0,25 CU activo 730 h serían unas 183 CU-h, sobre las 100 incluidas (el mínimo de 0,25 CU es supuesto no verificado en esta sesión).

## Supuestos (sin respaldo suficiente)

Además de SU-01 a SU-07:

| ID | Supuesto | Cómo validarlo |
|---|---|---|
| SU-08 | Con frontend y API en dominios gratuitos distintos, las cookies de sesión serían entre sitios y los navegadores podrían bloquearlas. Munch Mate asume mismo origen | Prototipo en Safari iOS; alternativas: dominio propio con subdominios o reescritura/proxy desde el frontend (`arquitecto`) |
| SU-09 | El plan gratis de Cloud Run aplica en Santiago como descuento a precio Tier 1 | Solo visto en resumen de búsqueda de [S54]; la página no se pudo extraer. Revisar en navegador |
| SU-10 | Una PWA offline-first oculta casi todo el frío de la API | Prototipo con la API dormida |
| SU-11 | La región de São Paulo o Santiago mejora de forma perceptible frente a us-east | Medir latencia desde la red del usuario |
| SU-12 | `argon2` y `sharp` funcionan en la imagen de contenedor del proveedor elegido con 512 MB y 0,1 CPU | Despliegue de prueba |

## Preguntas abiertas (sin respuesta)

1. ¿Registrar tarjeta es aceptable? (por defecto: no)
2. ¿Los usuarios subirán fotos propias o basta un catálogo fijo? (por defecto: catálogo fijo en el repo)
3. ¿Se necesita registrar entrenamientos sin conexión? (por defecto: sí)
4. ¿Habrá dominio propio? Afecta a cookies y cabeceras (por defecto: no)
5. ¿Es aceptable esperar cerca de 1 minuto en el primer acceso? (por defecto: sí, si la PWA funciona offline)
6. ¿De dónde salen las imágenes de ejercicios y con qué licencia? No investigado.
7. No hallé en lo consultado: si Cloudflare, Netlify, Vercel o Supabase exigen tarjeta; PoP de Cloudflare en Chile; HTTPS en fuente primaria para Cloudflare, Netlify y Vercel; región del Sandbox de Northflank; región y versión de Postgres de Aiven Free.
8. Residencia y protección de datos si se guardan datos corporales o de salud: revisar con `legal`.

## Confianza

| Bloque | Confianza | Motivo |
|---|---|---|
| Inventario Munch Mate | Alta en nombres, versiones y propósito de lo leído; media en «¿gimnasio?» | Depende de SU-01 a SU-07; no revisé todo el código ni el lockfile |
| Electron | Media-alta | Fuentes primarias de Electron, Playwright y web.dev; Responsively y react-devtools vía búsqueda |
| Límites de Render, Neon, Supabase | Alta | Páginas oficiales |
| Cloud Run, Oracle, Aiven, Northflank | Media | Huecos de región, tarjeta o precios |
| Koyeb, Fly.io, R2 (tarjeta), Netlify | Baja-media | Fuentes contradictorias o incompletas |

## Fuentes (consultadas el 2026-12-05)

| ID | Título | URL |
|---|---|---|
| S1 | Cloudflare Pages: Limits | https://developers.cloudflare.com/pages/platform/limits/ |
| S2 | Cloudflare Workers: Limits | https://developers.cloudflare.com/workers/platform/limits/ |
| S3 | Cloudflare: Single Page Application routing | https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/ |
| S4 | Cloudflare: Static assets headers | https://developers.cloudflare.com/workers/static-assets/headers/ |
| S5 | Netlify Pricing | https://www.netlify.com/pricing/ |
| S6 | Netlify: Credit-based pricing plans | https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/ |
| S7 | Netlify: Custom headers (vía búsqueda; la carga directa falló) | https://docs.netlify.com/manage/routing/headers/ |
| S8 | Vercel Hobby Plan | https://vercel.com/docs/plans/hobby |
| S9 | Vercel Fair Use Guidelines | https://vercel.com/docs/limits/fair-use-guidelines |
| S10 | Vercel: Global network and regions | https://vercel.com/docs/regions |
| S11 | Render: Deploy for Free | https://render.com/docs/free |
| S12 | Render: Regions | https://render.com/docs/regions |
| S13 | Render Pricing | https://render.com/pricing |
| S14 | Render: Static Sites | https://render.com/docs/static-sites |
| S15 | Vercel: Supported Node.js versions | https://vercel.com/docs/functions/runtimes/node-js/node-js-versions |
| S16 | Render: Setting your Node.js version | https://render.com/docs/node-version |
| S17 | Google Cloud Free Program | https://docs.cloud.google.com/free/docs/free-cloud-features |
| S18 | Cloud Run: About instance autoscaling | https://docs.cloud.google.com/run/docs/about-instance-autoscaling |
| S19 | Cloud Run locations | https://docs.cloud.google.com/run/docs/locations |
| S20 | Cloud Run: Node.js runtime | https://docs.cloud.google.com/run/docs/runtimes/nodejs |
| S21 | Northflank Pricing | https://northflank.com/pricing |
| S23 | web.dev: PWA installation | https://web.dev/learn/pwa/installation |
| S24 | Responsively App (repositorio oficial, hallado vía búsqueda) | https://github.com/responsively-org/responsively-app |
| S25 | react-devtools (npm, vía búsqueda) | https://npmjs.com/package/react-devtools |
| S26 | Playwright: Emulation | https://playwright.dev/docs/emulation |
| S27 | Playwright: Electron | https://playwright.dev/docs/api/class-electron |
| S28 | Electron: Release timelines | https://www.electronjs.org/docs/latest/tutorial/electron-timelines |
| S29 | Electron: Security | https://www.electronjs.org/docs/latest/tutorial/security |
| S30 | Oracle: Always Free Resources | https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm |
| S31 | Oracle: Regions and Availability Domains | https://docs.oracle.com/en-us/iaas/Content/General/Concepts/regions.htm |
| S32 | OCI Cloud Free Tier FAQ y developer.oracle.com/free (vía búsqueda) | https://www.oracle.com/cloud/free/faq/ y https://developer.oracle.com/free.html |
| S33 | Koyeb: Instances reference | https://www.koyeb.com/docs/reference/instances |
| S34 | Koyeb Pricing | https://www.koyeb.com/pricing |
| S35 | Koyeb Pricing, agregador de terceros | https://agentdeals.dev/vendor/koyeb |
| S36 | Fly.io Pricing | https://docs.fly.io/about/pricing |
| S37 | Fly.io Regions | https://docs.fly.io/reference/regions |
| S38 | Neon Pricing | https://neon.com/pricing |
| S39 | Neon: Connection latency | https://neon.com/docs/connect/connection-latency |
| S40 | Neon: Regions | https://neon.com/docs/introduction/regions |
| S41 | Neon: Postgres version policy | https://neon.com/docs/postgresql/postgres-version-policy |
| S42 | Supabase Pricing | https://supabase.com/pricing |
| S43 | Supabase: Free project pausing | https://supabase.com/docs/guides/platform/free-project-pausing |
| S44 | Supabase: Regions | https://supabase.com/docs/guides/platform/regions |
| S45 | Supabase Changelog (vía búsqueda) | https://supabase.com/changelog?tags=database |
| S46 | Supabase: Connecting to Postgres | https://supabase.com/docs/guides/database/connecting-to-postgres |
| S47 | Aiven: PostgreSQL free tier | https://aiven.io/docs/products/postgresql/concepts/pg-free-tier |
| S48 | Aiven: Free plan | https://aiven.io/docs/platform/concepts/free-plan |
| S49 | Aiven: Free PostgreSQL database | https://aiven.io/free-postgresql-database |
| S50 | Cloudflare R2 Pricing | https://developers.cloudflare.com/r2/pricing/ |
| S51 | Cloudflare R2: Get started | https://developers.cloudflare.com/r2/get-started/ |
| S52 | Cloudflare R2: Data location | https://developers.cloudflare.com/r2/reference/data-location/ |
| S53 | Cloudinary Pricing | https://cloudinary.com/pricing |
| S54 | Cloud Run pricing (solo vía búsqueda) | https://cloud.google.com/run/pricing |

## Siguiente paso recomendado

1. Usuario: responder las preguntas abiertas 1 a 5.
2. `pm`: definir alcance (en especial offline y fotos propias).
3. `arquitecto`: decidir stack y hosting, resolviendo SU-08 (mismo origen) antes de diseñar la autenticación.
4. Antes de fijar proveedor: prueba desplegada desechable que mida frío y latencia desde Chile.

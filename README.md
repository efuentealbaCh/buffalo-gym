# Buffalo Gym

Aplicación web instalable (PWA) para registrar entrenamientos de gimnasio, **con o sin señal**. Pensada para un grupo privado de unas 10 personas: se entra solo por invitación, cada quien ve sus datos y decide qué compartir.

> **Estado al 2026-12-08:** MVP construido y probado en local; las auditorías de accesibilidad, código y seguridad ya se corrigieron. **No está desplegado.** Los textos legales son borradores y no se debe invitar a personas reales todavía.
>
> **Uso:** proyecto personal y de uso por invitación. No es un servicio abierto al público ni tiene registro libre.
>
> **Hosting:** la configuración para Cloudflare, Render y Neon está preparada (`render.yaml`, `apps/web/wrangler.jsonc`), pero **nada está desplegado**. Publicar exige aprobación explícita.

## Qué puedes hacer hoy

| Área | Funciones |
|---|---|
| Cuentas | Primer acceso del dueño con código de instalación, registro por enlace de invitación, ingreso y cierre de sesión, cambio de contraseña, aceptación de términos |
| Ejercicios | Catálogo de 285 ejercicios en español, búsqueda y filtros, ficha, favoritos, alias, notas, ejercicios propios y "Mi gimnasio" |
| Rutinas | Crear, editar, eliminar y deshacer; objetivos por ejercicio |
| Entrenamiento | Sesión desde una rutina o libre, serie a serie, lo que hiciste la vez anterior, calentamiento, temporizador de descanso, notas |
| Sin conexión | Registrar todo sin señal; se sincroniza solo al volver la red, con estado visible |
| Progreso | Historial, corrección de sesiones pasadas y récords |
| Amigos | Solicitar y aceptar conexiones, elegir qué compartir (récords y constancia), ocultar ejercicios, comparar, ver el registro de lo compartido y revocar |
| Preferencias | Kilos o libras, tema claro, oscuro o del sistema, sincronizados entre dispositivos |
| Dispositivos | Ver, renombrar y quitar dispositivos; guía de instalación para Android y iPhone |
| Tus datos | Exportar a archivo y borrar la cuenta |
| Administración (dueño) | Invitaciones, tope de cuentas, restablecer contraseña, desactivar, reactivar, eliminar y traspasar el rol de dueño |

## Pantallas

<p><img src="docs/img/inicio.png" width="23%" alt="Inicio"> <img src="docs/img/sesion.png" width="23%" alt="Sesión de entrenamiento"> <img src="docs/img/ejercicios.png" width="23%" alt="Catálogo"> <img src="docs/img/comparar.png" width="23%" alt="Comparación"></p>

Capturas con datos ficticios y la API simulada (catálogo reducido de ejemplo).

## Casos de uso

```mermaid
flowchart LR
  M(["👤 Miembro"])
  D(["👤 Dueño"])
  A(["👤 Amigo conectado"])
  O(["🛠 Operador del servidor"])

  subgraph BG["Buffalo Gym"]
    direction TB
    U1([Registrarse con invitación])
    U2([Buscar y personalizar ejercicios])
    U3([Crear rutinas])
    U4([Registrar sesión sin señal])
    U5([Ver historial y récords])
    U6([Exportar o borrar mis datos])
    U7([Compartir y comparar])
    U8([Gestionar mis dispositivos])
    U9([Invitar personas])
    U10([Administrar cuentas])
    U11([Importar catálogo y respaldar])
    U12([Restablecer clave del dueño])
  end

  M --- U1 & U2 & U3 & U4 & U5 & U6 & U7 & U8
  D --- U9 & U10
  D -. "también es miembro" .-> M
  A --- U7
  O --- U11 & U12
```

## Flujos principales

### De la invitación al primer entrenamiento

```mermaid
flowchart TD
  I[Dueño crea una invitación] --> L[Envía el enlace]
  L --> V{¿Enlace vigente y sin usar?}
  V -- No --> X[Se informa el motivo]
  V -- Sí --> R[Crea cuenta, declara mayoría de edad y acepta términos]
  R --> H[Hoy]
  H --> C[Se descarga el catálogo]
  C --> RU[Crea una rutina]
  RU --> S[Empieza la sesión]
  S --> SE[Registra series y descansa]
  SE --> F[Termina y guarda en el teléfono]
  F --> N{¿Hay señal?}
  N -- Sí --> SY[Se sincroniza]
  N -- No --> W[Queda pendiente y se envía al volver la señal]
  W --> SY
```

### Sincronización sin conexión

```mermaid
sequenceDiagram
  actor P as Persona
  participant App as PWA
  participant DB as IndexedDB (teléfono)
  participant API
  participant PG as PostgreSQL
  P->>App: Marca "Serie hecha"
  App->>DB: Guarda el dato y su cambio pendiente
  Note over App,DB: Funciona sin red
  App->>API: Al haber señal, envía cambios (push)
  API->>PG: Valida y aplica por usuario
  API-->>App: aplicado, duplicado, desactualizado o rechazado
  App->>API: Pide novedades desde su último punto (pull)
  API-->>App: Cambios de otros dispositivos
  App->>DB: Actualiza la copia local
```

### Compartir y comparar

```mermaid
flowchart LR
  S[Envío solicitud por nombre de usuario] --> AC{¿La acepta?}
  AC -- No --> FIN[No se comparte nada]
  AC -- Sí --> CO[Conectados, sin compartir nada por defecto]
  CO --> E[Cada persona activa récords y/o constancia]
  E --> CMP[Comparación en línea, sin guardar datos ajenos]
  E --> REV[Retirar o terminar cuando quiera]
  REV --> AV[La otra persona deja de ver los datos]
```

Nunca se comparten notas, rutinas, peso corporal ni el detalle de las sesiones.

## Integración de sistemas

### Arquitectura final (preparada, sin desplegar)

```mermaid
flowchart LR
  subgraph T["Teléfono o computador"]
    PWA["PWA React"]
    SW["Service worker<br/>(app disponible sin red)"]
    IDB[("IndexedDB<br/>datos y cambios pendientes")]
    PWA --- SW
    PWA --- IDB
  end
  subgraph CF["Cloudflare Workers"]
    ST["Archivos estáticos"]
    PX["Proxy /api"]
  end
  subgraph RD["Render (Ohio)"]
    API["API Node + Express<br/>sesiones, sync, compartir, admin"]
  end
  subgraph NE["Neon (us-east-2)"]
    PG[("PostgreSQL 18")]
  end
  PWA -- "HTTPS" --> ST
  PWA -- "/api, mismo origen" --> PX
  PX -- "X-Proxy-Secret" --> API
  API --> PG
  OP(["Operador"]) -- "catálogo, respaldo, CLI" --> PG
```

### Desarrollo local (lo que corre hoy)

```mermaid
flowchart LR
  B["Navegador"] --> V["Vite :5173"]
  V -- "proxy /api" --> A["API :3000"]
  A --> P[("PostgreSQL en Docker :5432")]
  SH["packages/shared<br/>contratos y reglas"] -.-> V
  SH -.-> A
```

## Tecnología

| Parte | Tecnología |
|---|---|
| Web | React, TanStack Router, Dexie (IndexedDB), Vite, PWA |
| API | Node 24, Express, argon2, zod |
| Datos | PostgreSQL 18, migraciones propias |
| Contratos compartidos | `packages/shared` (esquemas zod y reglas del dominio) |
| Calidad | Vitest, Testcontainers, Playwright, GitHub Actions |
| Hosting preparado | Cloudflare + Render + Neon (planes gratuitos) |

## Puesta en marcha local

Requisitos: Node 24, pnpm 12 y Docker.

```bash
pnpm install
pnpm env:init        # crea .env con secretos locales (no sobrescribe uno existente)
pnpm db:up           # PostgreSQL en Docker
pnpm db:migrate
pnpm catalog:import
pnpm dev             # web en http://localhost:5173, API en :3000
```

En el primer acceso abre `/primer-acceso` y usa el `SETUP_CODE` de tu archivo `.env` para crear la cuenta del dueño.

- Para trabajar con varios checkouts a la vez, define puertos y nombre distintos antes de `env:init`, por ejemplo `POSTGRES_PORT=5433 WEB_PORT=5174 PORT=3001 COMPOSE_PROJECT_NAME=buffalo-gym-b pnpm env:init`.
- Un solo servidor de Vite por checkout: un segundo `pnpm dev` en el mismo proyecto se rechaza («Found another Vite dev process»).
- Sin API ni base de datos, la web puede arrancar con la API simulada del navegador: `VITE_API_MOCK=1 pnpm --filter @app/web dev`. Está pensada para las pruebas E2E y demostraciones; no sustituye a la API real.
- El catálogo se carga desde `catalog/own/` (datos propios, sin copiar de otras bases). Ver [catálogo](catalog/README.md).

| Comando | Para qué |
|---|---|
| `pnpm typecheck` / `pnpm test` | Tipos y pruebas unitarias |
| `pnpm test:int` / `pnpm test:e2e` | Integración y recorrido en navegador |
| `pnpm build` | Compilación de producción |
| `pnpm admin -- reset-password <usuario>` | Recuperar la clave del dueño |
| `pnpm seed:demo` | Cuentas demo con ~16 semanas de entrenamientos (solo base local; ver abajo) |
| `pnpm db:backup` / `pnpm db:restore` | Respaldo y restauración |

### Datos de demostración

`pnpm seed:demo` crea tres cuentas ficticias (`demo.ana`, `demo.bruno`, `demo.carla`) con 16 semanas de entrenamientos (3 o 4 por semana, calentamientos, notas, una semana de descarga), tres rutinas, favoritos, alias, un ejercicio propio, y una conexión entre Ana y Bruno con récords y constancia compartidos (Ana oculta un ejercicio).

- Necesita el catálogo (`pnpm catalog:import`), el dueño ya creado y `SEED_DEMO_PASSWORD` en `.env` (10 a 128 caracteres; no tiene valor por defecto).
- Es idempotente: los ids son fijos, así que repetirlo no duplica nada. Respeta el tope de cuentas y no toca al dueño ni a otras cuentas; si `demo.*` ya es de otra persona, se detiene sin escribir.
- Se niega con `NODE_ENV=production` o si el host de `DATABASE_URL` no es `localhost`, `127.0.0.1` o `::1`.
- Las 16 semanas terminan el domingo anterior: al repetirlo otra semana no mueve las fechas ya sembradas. Repetirlo también restablece los permisos de compartir de Ana y Bruno.

## Hoja de ruta

| Etapa | Contenido | Estado |
|---|---|---|
| MVP | Todo lo descrito arriba | Construido; en auditorías |
| Cierre del MVP | Correcciones de auditorías y documentación | Pendiente |
| Antes de invitar personas | Revisión humana de textos legales; pruebas en Android e iPhone reales | Pendiente |
| Despliegue | Cuentas en Cloudflare, Render y Neon | Requiere aprobación |
| Fase 2 | App de escritorio (Electron), imágenes e instrucciones de ejercicios | Planificada |
| Más adelante | Gráficos, progresión, calendario, peso corporal | Ideas |

**Fuera de alcance:** pagos, registro abierto, nutrición, GPS, relojes, apps de tienda, notificaciones y subida de fotos o videos.

## Documentación

- [Guía de desarrollo](docs/development-guide.md): enlaza el resto de la documentación.
- [Arquitectura](docs/architecture.md) y [operación](docs/operations.md) (variables de entorno, respaldos, publicación).
- [Observaciones pendientes](docs/pending.md): lo que aún no está decidido o verificado.

## Licencia

Apache-2.0. Ver [LICENSE](LICENSE). Las atribuciones de terceros están en [NOTICE.md](NOTICE.md).

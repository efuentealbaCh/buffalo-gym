# 0003. Hosting gratuito: Cloudflare + Render Free + Neon Free

- Estado: **Propuesto (PROVISIONAL)**. Pendiente de ✅requisitos y ✅arquitectura. Nada se despliega (fuera de alcance del MVP).
- Fecha: 2026-12-05
- Entradas: [stack y hosting, sección B](../investigacion/stack-y-hosting.md#b-hosting-gratuito); requisitos NF-10, P-13, P-14 y P-15

## Contexto

Se piden frontend, backend y base de datos separados, todos en planes gratuitos, sin tarjeta (P-13) ni dominio propio (P-14), y que la base no caduque. Un arranque en frío de hasta 1 minuto es aceptable si la app abre y registra sin el servidor (P-15).

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Cloudflare Workers static assets + Render Free (Ohio) + Neon Free (`aws-us-east-2`) (elegida)** | Ninguna pieza exige tarjeta según la investigación (Cloudflare sin verificar). La base no caduca. Los estáticos van en CDN. El Worker además resuelve el mismo origen (ADR 0004) | La API duerme a los 15 min y despierta en ~1 min. Latencia Chile–EE. UU. |
| B. Cloudflare + Cloud Run (Santiago) + Neon (São Paulo) | Backend y datos cerca de Chile | Exige tarjeta y cuenta de facturación (incumple P-13) |

Descartadas: Postgres gratis de Render (caduca a los 30 días); Supabase Free (se pausa tras una semana con poca actividad y hay que reanudarla a mano); Koyeb y Fly.io (exigen tarjeta o no tienen plan gratuito claro).

## Decisión

- **Web:** Cloudflare Workers con static assets (`apps/web/dist`), `not_found_handling: "single-page-application"` y `run_worker_first: ["/api/*"]`. Servir estáticos no invoca al Worker; solo `/api/*` consume el cupo de peticiones del plan gratuito.
- **API:** Render Free web service con runtime Node nativo (sin Dockerfile) en **Ohio**. Blueprint en `render.yaml`. El health check apunta a `/api/healthz`, que no toca la base.
- **Base:** Neon Free en **`aws-us-east-2`** (Ohio), en la misma zona que la API.
- **Imágenes del catálogo:** en Postgres y servidas por la API con sesión (ADR 0007). No se usa R2 ni Cloudinary.
- No habrá pinger que mantenga despierta la API: gastaría las horas de cómputo de Neon y no hace falta con el modo offline-first.

## Consecuencias

- El primer acceso después de 15 min sin uso tarda ~1 min. La PWA no lo nota, salvo al ingresar o en la primera sincronización (timeout de 90 s y un mensaje).
- Cada pieza se puede reemplazar: Express y Postgres son estándar, y la web es estática.
- Datos fuera de Chile: `legal` debe revisarlo (NF-12).
- Antes de un despliegue real (que requiere ✅producción): prueba desechable para medir el frío y la latencia desde Chile, y confirmar que Cloudflare no exige tarjeta.

## Revisar si

El arranque en frío o la latencia resultan inaceptables en la prueba real y el usuario acepta registrar tarjeta (pasar a B), o cambian las condiciones de los planes gratuitos.

## Fuentes

- Límites de Render, Neon y Cloudflare: [investigación](../investigacion/stack-y-hosting.md) (S1–S3, S11–S12, S38–S41).
- `run_worker_first` con lista de rutas (junio de 2025): [Cloudflare changelog](https://developers.cloudflare.com/changelog/2025-06-17-advanced-routing/), [Worker script routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/). Consultado el 2026-12-05.

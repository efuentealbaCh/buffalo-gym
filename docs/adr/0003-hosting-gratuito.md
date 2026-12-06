# 0003. Hosting gratuito: Cloudflare + Render Free + Neon Free

- Estado: **Propuesto**, pendiente de ✅arquitectura. No se despliega nada: el despliegue queda fuera del alcance del MVP y requiere ✅producción.
- Fecha: 2026-12-05. Revisado el 2026-12-06 para unos 10 usuarios (P-05, NF-10), con los límites de los proveedores vueltos a consultar.
- Entradas: [stack y hosting, sección B](../investigacion/stack-y-hosting.md#b-hosting-gratuito); requisitos NF-03, NF-10, P-13, P-14 y P-15

## Contexto

Se piden frontend, backend y base de datos separados, en planes gratuitos, con estas condiciones:

- Sin tarjeta (P-13) y sin dominio propio (P-14).
- Una base que no caduque.
- Costo 0 USD con hasta 10 usuarios. Con 12 meses de uso (3 sesiones por semana de 20 series cada una), la base debe ocupar menos del 50 % del plan (NF-10).
- Se acepta un arranque en frío de hasta 1 minuto si la app abre y registra sin servidor (P-15).

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Cloudflare Workers static assets + Render Free (Ohio) + Neon Free (`aws-us-east-2`) (elegida)** | Ninguna pieza exige tarjeta (en Cloudflare, falta verificarlo). La base no caduca. Los estáticos salen de la CDN. El Worker además da el mismo origen (ADR 0004) | La API se duerme a los 15 min y tarda cerca de 1 min en despertar. Latencia Chile–EE. UU. Las horas de cómputo de Neon se deben vigilar con 10 personas |
| B. Cloudflare + Cloud Run (Santiago) + Neon (São Paulo) | Backend y datos cerca de Chile | Exige tarjeta y cuenta de facturación (incumple P-13) |

Descartadas:

- Postgres gratis de Render: caduca a los 30 días.
- Supabase Free: se pausa tras una semana con poca actividad y hay que reanudarla a mano.
- Koyeb y Fly.io: exigen tarjeta o no tienen un plan gratuito claro.

## Decisión

- **Web:** Cloudflare Workers con static assets (`apps/web/dist`), `not_found_handling: "single-page-application"` y `run_worker_first: ["/api/*"]`. Los estáticos no invocan al Worker y son gratis e ilimitados; solo `/api/*` gasta el cupo diario.
- **API:** servicio web Free de Render, con el runtime Node nativo (sin Dockerfile), en **Ohio**. Usa un blueprint `render.yaml`. El health check va a `/api/healthz`, que no toca la base.
- **Base:** Neon Free en **`aws-us-east-2`**, la misma zona que la API.
  - Conexión directa, no la del pooler: un solo proceso con un pool de 5 conexiones (`max: 5`). Así los candados advisory por transacción funcionan sin depender del modo del pooler.
  - Cómputo máximo fijado en **0,25 CU** desde el panel, para acotar las horas de cómputo.
- **Catálogo:** en Postgres, servido por la API con sesión (ADR 0007). En la fase 1 no hay imágenes por ejercicio: las ilustraciones genéricas son estáticos de la web.
- **Sin pinger** que mantenga despierta la API: gastaría las horas de Neon y el modo offline-first no lo necesita.

### Capacidad con 10 usuarios

Cálculos propios. Son supuestos hasta medirlos en la prueba desechable.

| Recurso (límite gratuito) | Estimación | Uso del límite |
|---|---|---|
| Neon, almacenamiento (1 GB por proyecto) | 31.200 series al año (10 × 52 × 3 × 20), unos 300 B por fila con índices: ~10 MB. Ejercicios de sesión ~4 MB, sesiones ~1 MB, `applied_mutations` purgada a 30 días ~1 MB, catálogo de 285 filas < 1 MB, base vacía ~30 MB: **< 60 MB/año** | **< 6 %** (NF-10 pide < 50 %) |
| Neon, cómputo (100 CU-h por proyecto al mes; se suspende a los 5 min sin consultas) | Activa mientras alguien sincroniza, más 5 min de cola. Sin solapamiento: 10 × 3 sesiones por semana × (75 + 5) min ≈ 173 h/mes, más aperturas sueltas ≈ 30 h/mes, a 0,25 CU: **~51 CU-h** | **~51 % en el peor caso.** Con personas que entrenan a la misma hora, menos |
| Neon, salida (5 GB) | Consultas pequeñas (KB): < 0,2 GB/mes | < 5 % |
| Render, horas (750 h por workspace al mes) | Un servicio; dormido no consume. Máximo 744 h | ≤ 100 %, nunca se supera |
| Render, salida (incluida en el workspace; la investigación indica 5 GB) | ~300 peticiones por usuario al día × ~5 KB, más el catálogo (~100 KB por dispositivo y versión): **~0,5 GB/mes** | ~10 % |
| Render, memoria (512 MB) | Node ~80 MB + argon2id 19 MiB por ingreso simultáneo | Pico de ~270 MB con 10 ingresos a la vez |
| Cloudflare Workers (100.000 peticiones `/api/*` al día) | Unas 35 a 60 peticiones por usuario al día (sincronizar cada 5 min con la app visible, tras cada escritura y al abrir): **~600/día** | < 1 % |

Al agotar un límite gratuito sin tarjeta, ocurre esto:

- Neon suspende el cómputo hasta el mes siguiente.
- Render suspende los servicios gratuitos.
- El Worker responde 429 en `/api/*`.

En los tres casos la PWA sigue registrando sin conexión, con los pendientes a la vista (ADR 0006).

Vigilancia del cómputo de Neon, que es el límite más cercano:

- `devops` revisa el consumo en el panel de Neon tras el primer mes con personas reales.
- Si pasa del 70 %, se alarga el intervalo de sincronización durante la sesión (de 2 s tras cada escritura a 5 min, y siempre al terminar). Es un cambio de constantes del cliente (ADR 0006).

## Consecuencias

- El primer acceso después de 15 minutos sin uso tarda cerca de 1 minuto. La PWA no lo nota, salvo al ingresar, al comparar, en la administración y en la primera sincronización (timeout de 90 s y un mensaje).
- Cada pieza se puede reemplazar: Express y Postgres son estándar y la web es estática.
- Los datos quedan fuera de Chile: `legal` debe revisarlo (NF-12).
- Antes de desplegar (requiere ✅producción) hay que hacer una prueba desechable:
  - medir el arranque en frío y la latencia desde Chile;
  - confirmar que Cloudflare no exige tarjeta;
  - medir CU-h por sesión real.

## Revisar si

- El arranque en frío o la latencia resultan inaceptables en la prueba real y el usuario acepta registrar una tarjeta (pasar a B).
- El cómputo de Neon supera el 70 % aun con la sincronización espaciada.
- Cambian las condiciones de los planes gratuitos.
- Se suben imágenes por ejercicio (fase 2), lo que exige recalcular la salida de Render.

## Fuentes

- Investigación (consultada el 2026-12-05): [stack y hosting](../investigacion/stack-y-hosting.md), S1 a S3, S11 a S13 y S38 a S41.
- Vueltas a consultar el 2026-12-06:
  - [Neon pricing](https://neon.com/pricing), plan Free: 1 GB por proyecto, 100 CU-h por proyecto al mes, autoescalado de hasta 2 CU, suspensión a los 5 min (no se puede desactivar), 5 GB de salida y sin tarjeta.
  - [Render: Deploy for Free](https://render.com/docs/free): 750 h por workspace al mes, se duerme tras 15 min, ~1 min para despertar, 0,1 CPU y 512 MB. Sin método de pago, exceder la salida suspende los servicios gratuitos. La página no da la cifra de salida incluida.
  - [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/): 100.000 peticiones al día, 10 ms de CPU por petición (sin contar la espera de red) y 128 MB.
  - [Static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/): los estáticos son gratuitos e ilimitados. Con `run_worker_first`, al exceder el cupo se recibe 429.

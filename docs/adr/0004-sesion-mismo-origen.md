# 0004. Sesión con cookie en el mismo origen mediante proxy `/api/*`

- Estado: **Propuesto**, pendiente de ✅arquitectura.
- Fecha: 2026-12-05. Revisado el 2026-12-06: se ajusta a unos 10 usuarios y a la app de escritorio (ADR 0008); la decisión no cambia.
- Entradas: SU-08 de [stack y hosting](../investigacion/stack-y-hosting.md); riesgo del mismo nombre en los [requisitos](../requisitos/buffalo-gym-mvp.md#riesgos)

## Contexto

Sin dominio propio, la web quedaría en `*.workers.dev` y la API en `*.onrender.com`, que son sitios distintos (ambos sufijos están en la Public Suffix List). Una cookie de la API sería de tercero. WebKit bloquea por completo las cookies de tercero desde 2020, y `SameSite=None` no es una excepción. En iPhone, el ingreso fallaría.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Proxy de mismo origen: el Worker que sirve la web reenvía `/api/*` a Render (elegida)** | Cookie de primera parte, `HttpOnly`, `SameSite=Lax`. Mismo esquema en local (proxy de Vite) y en producción. No hace falta CORS | Un salto más; depende del Worker (unas 20 líneas) |
| B. Token bearer en IndexedDB y CORS hacia `onrender.com` | No necesita proxy | El token queda al alcance de JavaScript (si hay XSS, se puede robar la sesión). Hay que mantener CORS y preflights; cada petición paga una ida y vuelta extra con la API fría |

## Decisión

- El Worker (`apps/web/worker/index.ts`) atiende solo `/api/*` (`run_worker_first`). Copia el método, la ruta, la query, el cuerpo como stream y las cabeceras, añade `X-Proxy-Secret` (secreto del Worker) y `X-Client-IP` (de `CF-Connecting-IP`), y hace `fetch` a `API_ORIGIN`. Devuelve la respuesta tal cual, incluido `Set-Cookie`.
- La API en producción rechaza (403) toda petición sin el `X-Proxy-Secret` correcto, salvo `/api/healthz`. Así, quien llame directo a `onrender.com` no puede intentar ingresos. Solo con ese secreto se acepta `X-Client-IP` para el freno por IP.
- Cookie `bg_session`: `HttpOnly; Secure; SameSite=Lax; Path=/api`. En local, `Secure` se omite en `http://localhost`.
- CSRF: `Origin` debe ser igual a `PUBLIC_ORIGIN` en métodos que no son seguros, y `Content-Type: application/json` es obligatorio.
- En local: `server.proxy['/api']` de Vite apunta a `http://localhost:3000`.

## Consecuencias

- El navegador ve un solo origen, así que funciona en Safari iOS sin Storage Access API ni CHIPS.
- El Worker del plan gratuito tiene 10 ms de CPU por petición y no limita el tiempo de espera de red mientras el cliente siga conectado. Reenviar el stream sin leerlo cabe en ese margen, pero hay que medirlo en la prueba desechable.
- Cada llamada a la API consume una invocación de Worker (100.000 al día en el plan gratuito). Con 10 usuarios se estiman unas 600 al día ([ADR 0003](0003-hosting-gratuito.md#capacidad-con-10-usuarios)).
- La IP de `X-Client-IP` alimenta el freno de ingreso y el límite de peticiones por IP (ADR 0005). En un gimnasio, varias personas pueden compartir la IP de la misma red Wi-Fi, así que el límite por IP es más alto que el límite por usuario.
- La app de escritorio carga la misma URL publicada (ADR 0008). Para el navegador de Electron es el mismo origen, así que la cookie y el proxy funcionan sin cambios.

## Revisar si

Hay dominio propio (entonces la API puede ir en un subdominio del mismo sitio) o Cloudflare deja de ser viable (alternativa: un host estático con rewrite de proxy a una URL externa).

## Fuentes (consultadas el 2026-12-05)

- Bloqueo total de cookies de tercero en WebKit y `SameSite=None` sin excepción: [WebKit Bugzilla 236227](https://bugs.webkit.org/show_bug.cgi?id=236227).
- Límites de Workers (CPU y tiempo de espera): [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/).
- `run_worker_first`: [Cloudflare changelog 2025-06-17](https://developers.cloudflare.com/changelog/2025-06-17-advanced-routing/).

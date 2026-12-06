# 0001. Stack de Munch Mate recortado

- Estado: **Propuesto**, pendiente de ✅arquitectura.
- Fecha: 2026-12-05. Revisado el 2026-12-06 con los [requisitos aprobados](../requisitos/buffalo-gym-mvp.md): ~10 usuarios, Electron como Should y fuentes de la dirección «Brasa».
- Entradas: [stack y hosting](../investigacion/stack-y-hosting.md), [UX](../ux/buffalo-gym-mvp.md)

## Contexto

El usuario quiere partir del stack de Munch Mate. Buffalo Gym es una PWA offline-first para unas 10 personas: sin pagos, sin tiempo real, sin subida de archivos y sin SSR. Cada pieza heredada que no se usa cuesta mantenimiento y espacio en el hosting gratuito.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Núcleo de Munch Mate, recortado (elegida)** | Mismas convenciones y piezas conocidas. Una sola herramienta de pruebas. Sin servicios extra | Hay que añadir piezas para el modo offline (IndexedDB y PWA) y para las fuentes de la UI |
| B. Munch Mate completo (Start/SSR, effect, Jest + Vitest, Valkey, Socket.IO) | Igual al otro proyecto | SSR, colas y tiempo real no tienen caso de uso, y no caben en un hosting gratuito sin tarjeta |

## Decisión

**Se mantiene:**

- Base: Node 24, pnpm workspaces, TypeScript estricto.
- Web: React 19, Vite 8, TanStack Router (rutas por archivo, SPA), Tailwind 4, Base UI + shadcn, lucide-react, react-hook-form y sonner.
- API: Express 5, zod 4, postgres.js 3.4.x con migraciones SQL propias, argon2, cookie-parser y Pino.
- Pruebas: Vitest, Testcontainers y Playwright.

**Cambios frente a Munch Mate:**

- Un único `packages/shared`, en **ESM**. Munch Mate tiene `types` en CommonJS y `utils` aparte.
- **Vitest en todo.** Las pruebas de integración usan `fetch` contra `app.listen(0)`, sin Jest ni supertest.
- **Sesión opaca en la base**, sin JWT (ADR 0005).
- **Sin TanStack Query.** La UI lee de IndexedDB con `useLiveQuery`. Las vistas en línea (administración, conexiones, comparación) usan `fetch` con un pequeño cliente tipado por los esquemas de `shared`.
- `node --env-file-if-exists` en vez de dotenv.
- **Límite de peticiones propio:** ventana fija en memoria de unas 30 líneas, sin `express-rate-limit` (ADR 0005).

**Se añade:**

| Pieza | Para qué | Justificación |
|---|---|---|
| `dexie`, `dexie-react-hooks` y `vite-plugin-pwa` | Modo offline | ADR 0006 |
| `@fontsource/barlow` y `@fontsource/barlow-condensed` (OFL-1.1) | Tipografías de la dirección «Brasa», servidas desde la propia app: funcionan sin red y sin terceros (NF-12) | Alternativa: copiar los woff2 con su licencia en `apps/web/src/assets/fonts/`. Decide el usuario (AQ-15) |
| `electron` y `electron-builder` | Solo en `apps/desktop` | ADR 0008, Should. No se instalan durante el MVP |

**Se quita:** TanStack Start/Nitro, Socket.IO, BullMQ, ioredis, Valkey, la app de workers, Garage y el SDK S3, multer y sharp, Caddy y Traefik, Mailpit y nodemailer, web-push, pdfkit, qrcode, MapLibre y PMTiles, three, el agente de impresión, class-validator/transformer/reflect-metadata, effect, Jest y ts-jest, supertest, dotenv, jsonwebtoken y el importador de MongoDB.

## Consecuencias

- Un solo proceso de API y una sola base, que caben en Render Free + Neon Free (ADR 0003).
- `devops` fija en el lockfile las versiones vigentes en npm el 2026-12-06:

  | Paquete | Versión |
  |---|---|
  | vite | 8.4.1 |
  | react | 19.3.1 |
  | @tanstack/react-router | 1.171.0 |
  | tailwindcss | 4.3.5 |
  | express | 5.3.0 |
  | zod | 4.6.7 |
  | argon2 | 0.45.2 |
  | pino | 10.4.0 |
  | vitest | 5.1.2 |
  | @playwright/test | 1.65.2 |
  | testcontainers | 12.2.2 |
  | dexie | 4.4.7 |
  | dexie-react-hooks | 4.4.0 |
  | vite-plugin-pwa | 2.0.0 (peer `vite ^8`) |
  | wrangler | 4.171.0 |
  | @fontsource/barlow y @fontsource/barlow-condensed | 5.3.1 |

- Se conservan dos versiones anteriores a las más recientes:
  - postgres.js **3.4.10** (del 2026-11-30), como Munch Mate. La 4.x (4.0.0 del 2026-10-29; 4.2.0 vigente) se evalúa aparte (AQ-13).
  - TypeScript **6.0.x**, como Munch Mate (6.0.3). La 7.0.2 es la `latest` desde el 2026-07-08 y se evalúa aparte (AQ-13).
- Las pruebas de integración necesitan Docker en local y en la CI.

## Revisar si

Aparece una necesidad de tiempo real, trabajos en segundo plano o subida de fotos (RP-07, Could).

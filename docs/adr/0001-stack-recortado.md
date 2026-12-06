# 0001. Stack de Munch Mate recortado

- Estado: **Propuesto (PROVISIONAL)**. Pendiente de ✅requisitos y ✅arquitectura.
- Fecha: 2026-12-05
- Entradas: [stack y hosting](../investigacion/stack-y-hosting.md), [requisitos MVP](../requisitos/buffalo-gym-mvp.md)

## Contexto

El usuario quiere partir del stack de Munch Mate. Buffalo Gym es una PWA para 1 o 2 personas, offline-first, sin pagos, sin tiempo real, sin subida de archivos y sin SSR. Cada pieza heredada sin uso tiene un costo de mantenimiento y de hosting gratuito.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Núcleo de Munch Mate, recortado (elegida)** | Mismas convenciones y piezas conocidas; una sola herramienta de pruebas; sin servicios extra | Hay que añadir dos piezas para el modo offline (IndexedDB y PWA) |
| B. Munch Mate completo (Start/SSR, effect, Jest + Vitest, Valkey, Socket.IO) | Lo mismo que el otro proyecto | SSR, cola y tiempo real no tienen caso de uso; no caben en hosting gratuito sin tarjeta |

## Decisión

Se mantiene: Node 24, pnpm workspaces, TypeScript estricto, React 19, Vite 8, TanStack Router (rutas por archivo, SPA), Tailwind 4, Base UI + shadcn, lucide-react, react-hook-form, sonner, Express 5, zod 4, postgres.js 3.4.x con migraciones SQL propias, argon2, cookie-parser, Pino, Vitest, Testcontainers y Playwright.

Cambios frente a Munch Mate:

- `packages/shared` único, en **ESM** (Munch Mate tiene `types` en CommonJS y `utils`). Evita los ajustes `ssr.external`/`optimizeDeps` en Vite.
- **Vitest en todo**; las pruebas de integración usan `fetch` contra `app.listen(0)`, sin Jest ni supertest.
- **Sesión opaca en base de datos**, sin JWT (ver ADR 0005).
- **Sin TanStack Query:** la UI lee de IndexedDB con `useLiveQuery`, y la red solo la usa el motor de sincronización y la pantalla de cuenta.
- `node --env-file-if-exists` en vez de dotenv.

Se añade, con justificación en ADR 0006: `dexie`, `dexie-react-hooks` y `vite-plugin-pwa`.

Se quita: TanStack Start/Nitro, Socket.IO, BullMQ/ioredis/Valkey, app de workers, Garage y SDK S3, multer/sharp, Caddy/Traefik, Mailpit/nodemailer, web-push, pdfkit, qrcode, MapLibre/PMTiles, three, Electron y print agent, class-validator/transformer/reflect-metadata, effect, Jest/ts-jest, supertest, dotenv, jsonwebtoken y el importador de MongoDB.

## Consecuencias

- Un solo proceso de API y una base: cabe en Render Free + Neon Free.
- `devops` fija en el lockfile las versiones vigentes en npm el 2026-12-05 (vite 8.4.1, express 5.3.0, zod 4.6.7, vitest 5.1.2, @playwright/test 1.65.2, dexie 4.4.7, vite-plugin-pwa 2.0.0). Se mantiene postgres.js 3.4.x; la 4.x (noviembre de 2026) se evalúa aparte.
- Las pruebas de integración necesitan Docker en local y en CI.

## Revisar si

Aparece una necesidad de tiempo real, trabajos en segundo plano o subida de fotos (RP-07, Could).

# Guía de desarrollo

- [Glosario](../GLOSSARY.md): vocabulario compartido.
- [Estándares de código](../CODING_STANDARDS.md): implementación y revisión.
- [Producto](product.md): actores, funcionalidad y alcance.
- [Reglas del producto](domain.md): invariantes del dominio.
- [Arquitectura](architecture.md): límites entre componentes y servicios.
- [Desarrollo y operación](operations.md): entorno local, publicación y recuperación.
- [Observaciones pendientes](pending.md): preguntas y decisiones por revisar.
- El [README](../README.md) es la entrada general del repositorio.
- [Aviso de terceros](../NOTICE.md): licencias de tipografías e iconos, y datos que no van en el repositorio.

## Comandos de desarrollo y prueba

Desde la raíz, con Node 24 (`.nvmrc`), pnpm 12 y Docker (para la base local y las pruebas de integración).

| Comando | Qué hace | Verificado |
|---|---|---|
| `pnpm test` | Pruebas unitarias de `packages/*`, `apps/*` y `apps/web/worker` | 2026-12-08: shared 187, api 145, web 482 pasaron |
| `pnpm test:int` | Pruebas de integración de la API contra PostgreSQL en Testcontainers (requiere Docker) | 2026-12-08: 463 pasaron |
| `pnpm test:e2e` | Recorrido en navegador (Playwright) contra la API simulada, con `vite build` y `vite preview` en el puerto `E2E_PORT` (4173 por defecto) | 2026-12-08: 38 pasaron |
| `pnpm test:e2e:real` | Recorrido en navegador contra la API real; usa `.env` | No ejecutado en esta revisión |
| `pnpm typecheck` | Tipos de todos los paquetes y del Worker | 2026-12-08: sin errores |
| `pnpm build` | Compilación de producción de shared, api y web | No ejecutado en esta revisión |
| `pnpm check:repo` | Higiene del repositorio público (archivos prohibidos) y formato de los commits | 2026-12-08: OK |

Cada comando de prueba se puede ejecutar también por paquete, por ejemplo `pnpm --filter @app/api test:int`.

Los archivos de prueba son la fuente de verdad de sus escenarios. El mapa de cobertura de `.agents/skills/verify-buffalo-gym/coverage.md` aún dice que no hay pruebas: está desactualizado (ver [pendientes](pending.md)).

### Base local y datos

- `pnpm db:up` y `pnpm db:down` arrancan y paran el PostgreSQL de Docker. Los datos quedan en el volumen `pgdata` del proyecto de Compose.
- `pnpm db:migrate` aplica las migraciones pendientes (`apps/api/src/db/migrations`).
- `pnpm catalog:check` lee y valida el catálogo sin base; `pnpm catalog:import` lo aplica (idempotente; `--dry-run` solo simula) y deja el informe en `data/reports/` (ignorado por git).
- `pnpm db:backup` y `pnpm db:restore <archivo>`: respaldo y restauración. Los respaldos contienen datos personales y van sin cifrar; no se versionan (ver [operación](operations.md)).

### Administración del dueño

- `pnpm admin -- reset-password <usuario>` restablece la clave **de la cuenta del dueño** (solo esa; para los demás miembros, el dueño usa la app). Pide la clave nueva sin mostrarla (en terminal) o por la primera línea de stdin (en pipe), cierra sus sesiones y limpia el freno de ingreso. Necesita `DATABASE_URL`. Código: `apps/api/src/admin/cli.ts` y `reset-password.ts`.

# Mapa de cobertura

Los archivos de prueba son la fuente de verdad de sus escenarios. Comandos: ver [el skill](SKILL.md).

| Área | Pruebas automáticas | Flujo de usuario |
| --- | --- | --- |
| Esquemas y contratos | `packages/shared/src/**/*.test.ts` (`pnpm test`) | - |
| API: auth, admin, dispositivos | `apps/api/test/auth.*`, `admin.*`, `devices.*` (`pnpm test:int`) | `apps/web/e2e/auth.spec.ts` |
| API: sync, catálogo y aislamiento | `apps/api/test/sync.*`, `db.*` (`pnpm test:int`) | `apps/web/e2e/sync.spec.ts`, `multi-tab.spec.ts` |
| API: conexiones y comparación | `apps/api/test/sharing.*` (`pnpm test:int`) | `apps/web/e2e/comparison.spec.ts` |
| Web: catálogo, rutinas y sesión | `apps/web/src/features/**/*.test.tsx` (`pnpm test`) | `apps/web/e2e/catalog-session.spec.ts`, `session-a11y.spec.ts` |
| Web: PWA, tema e instalación | `apps/web/src/pwa`, `device`, `security-headers.test.ts` | `apps/web/e2e/pwa.spec.ts`, `theme.spec.ts` |
| Recorrido completo | - | `apps/web/e2e/mvp-journey.spec.ts` y `apps/web/e2e-real/*` (API real) |
| Infraestructura y respaldo | `bash -n infra/scripts/*.sh`, `pnpm smoke:prod` | - |

No cubierto automáticamente: instalación real en Android e iPhone (CA-01, CA-02) y despliegue.

Este mapa señala puntos de entrada existentes; no afirma que todo esté cubierto en cada ejecución.

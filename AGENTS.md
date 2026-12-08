# Buffalo Gym

Buffalo Gym: PWA offline-first para registrar entrenamientos (monorepo pnpm: `apps/api` Express + Postgres, `apps/web` React + Vite + Dexie, `packages/shared` esquemas zod). Comandos y puesta en marcha en el [README](README.md) y en [la guía de desarrollo](docs/development-guide.md); decisiones abiertas en [observaciones pendientes](docs/pending.md).

- Lee los secretos del entorno; en el repositorio solo van valores de ejemplo documentados.
- Para el vocabulario y las reglas del dominio, lee [el glosario](GLOSSARY.md) y [las reglas del producto](docs/domain.md).
- Para implementar y revisar, consulta [los estándares de código](CODING_STANDARDS.md). Para límites entre componentes u operación, consulta [la arquitectura](docs/architecture.md) o [la operación](docs/operations.md).
- [La guía de desarrollo](docs/development-guide.md) enlaza el resto, incluidas las [observaciones pendientes](docs/pending.md).
- Tras cambiar la aplicación, lee y sigue [verify-buffalo-gym](.agents/skills/verify-buffalo-gym/SKILL.md) para elegir y ejecutar las comprobaciones.

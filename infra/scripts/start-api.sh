#!/usr/bin/env bash
# Arranque de la API en produccion: `migrate && start` (ADR 0003, AQ-07).
# - Las migraciones corren en una transaccion con candado advisory: si fallan, la API NO arranca
#   y el despliegue falla (la version anterior sigue sirviendo).
# - `exec` deja a Node como proceso principal para que reciba SIGTERM y cierre ordenadamente.
# - No lee .env: en produccion el entorno lo pone la plataforma (Render).
# Requiere el build previo: pnpm --filter @app/shared build && pnpm --filter @app/api build
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../../apps/api"

[ -f dist/main.js ] && [ -f dist/db/migrate.js ] || {
  echo "start-api: falta apps/api/dist; ejecuta el build antes (pnpm build)" >&2
  exit 1
}
[ -n "${DATABASE_URL:-}" ] || { echo "start-api: falta DATABASE_URL" >&2; exit 1; }

node dist/db/migrate.js
exec node dist/main.js

#!/usr/bin/env bash
# Prueba de humo de produccion simulada: sobre una base VACIA corre `migrate && start`
# (infra/scripts/start-api.sh), consulta /api/healthz, comprueba que re-migrar no hace nada
# y que la API cierra con SIGTERM. Lo usan la CI y las pruebas locales.
#
# Uso:  DATABASE_URL=postgres://... bash infra/scripts/smoke-prod.sh
# Requiere el build previo (pnpm build). Por seguridad solo corre contra una base local:
# para otra (nunca produccion) hay que poner SMOKE_ALLOW_REMOTE=1.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
: "${DATABASE_URL:?Falta DATABASE_URL}"
port="${SMOKE_PORT:-3999}"

host="$(node -e 'console.log(new URL(process.argv[1]).hostname)' "$DATABASE_URL")"
case "$host" in
  localhost | 127.0.0.1 | '[::1]' | postgres) ;;
  *) [ "${SMOKE_ALLOW_REMOTE:-}" = "1" ] || { echo "smoke-prod: la base no es local ($host); abortado" >&2; exit 1; } ;;
esac

log="$(mktemp)"
pid=""
cleanup() {
  [ -n "$pid" ] && kill "$pid" 2>/dev/null || true
  rm -f "$log"
}
trap cleanup EXIT

export NODE_ENV=production PORT="$port" LOG_LEVEL=info
# En produccion la API exige (ADR 0004): PROXY_SECRET de al menos 32 caracteres, SETUP_CODE de al menos
# 16 y PUBLIC_ORIGIN https. Valores efimeros y ficticios, solo para esta prueba (el origen no se contacta).
export PROXY_SECRET="${PROXY_SECRET:-$(openssl rand -hex 32)}"
export SETUP_CODE="${SETUP_CODE:-$(openssl rand -hex 16)}"
export PUBLIC_ORIGIN="https://smoke.example.invalid"
[ "${#PROXY_SECRET}" -ge 32 ] || { echo "smoke-prod: PROXY_SECRET debe tener al menos 32 caracteres" >&2; exit 1; }

echo "smoke-prod: migrate && start (puerto $port)"
bash "$root/infra/scripts/start-api.sh" >"$log" 2>&1 &
pid=$!

body=""
for _ in $(seq 1 60); do
  if body="$(curl -fsS "http://127.0.0.1:$port/api/healthz" 2>/dev/null)"; then break; fi
  kill -0 "$pid" 2>/dev/null || { echo "smoke-prod: la API termino antes de responder" >&2; cat "$log" >&2; exit 1; }
  sleep 0.5
done
[ -n "$body" ] || { echo "smoke-prod: /api/healthz no respondio en 30 s" >&2; cat "$log" >&2; exit 1; }
echo "smoke-prod: /api/healthz -> $body"
case "$body" in *'"status":"ok"'*) ;; *) echo "smoke-prod: respuesta inesperada" >&2; exit 1 ;; esac

grep -q 'migrations applied' "$log" || { echo "smoke-prod: no se aplicaron migraciones (la base no estaba vacia?)" >&2; cat "$log" >&2; exit 1; }
echo "smoke-prod: migraciones aplicadas sobre la base vacia"

# Segunda corrida: ya esta todo aplicado y el candado no bloquea con la API viva.
(cd "$root/apps/api" && node dist/db/migrate.js) 2>&1 | grep -q 'nothing to migrate' \
  || { echo "smoke-prod: re-migrar no fue idempotente" >&2; exit 1; }
echo "smoke-prod: re-migrar no hace nada (idempotente)"

kill -TERM "$pid"
status=0
wait "$pid" || status=$?
pid=""
[ "$status" -eq 0 ] || { echo "smoke-prod: la API no cerro limpio con SIGTERM (codigo $status)" >&2; cat "$log" >&2; exit 1; }
echo "smoke-prod: cierre limpio con SIGTERM. OK"

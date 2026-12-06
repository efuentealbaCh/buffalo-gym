#!/usr/bin/env bash
# Crea .env desde .env.example con SETUP_CODE y POSTGRES_PASSWORD aleatorios.
# No sobrescribe un .env existente.
# Varios worktrees: define antes PORT, WEB_PORT, POSTGRES_PORT y COMPOSE_PROJECT_NAME
# (por ejemplo `POSTGRES_PORT=5433 WEB_PORT=5174 PORT=3001 pnpm env:init`).
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
example="$root/.env.example"
target="$root/.env"

if [ -e "$target" ]; then
  echo ".env ya existe; no se modifica."
  exit 0
fi
[ -f "$example" ] || { echo "Falta .env.example" >&2; exit 1; }

random_hex() { od -An -N"${1:-16}" -tx1 /dev/urandom | tr -d ' \n'; }

port="${PORT:-3000}"
web_port="${WEB_PORT:-5173}"
pg_port="${POSTGRES_PORT:-5432}"
project="${COMPOSE_PROJECT_NAME:-buffalo-gym}"
pg_password="$(random_hex 16)"
setup_code="$(random_hex 16)"

for value in "$port" "$web_port" "$pg_port"; do
  case "$value" in '' | *[!0-9]*) echo "Puerto invalido: $value" >&2; exit 1 ;; esac
done
case "$project" in *[!a-z0-9_-]* | '') echo "COMPOSE_PROJECT_NAME invalido: $project (usa a-z, 0-9, - y _)" >&2; exit 1 ;; esac

tmp="$(mktemp "$root/.env.XXXXXX")"
trap 'rm -f "$tmp"' EXIT
sed \
  -e "s|^COMPOSE_PROJECT_NAME=.*|COMPOSE_PROJECT_NAME=${project}|" \
  -e "s|^POSTGRES_PORT=.*|POSTGRES_PORT=${pg_port}|" \
  -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=${pg_password}|" \
  -e "s|^PORT=.*|PORT=${port}|" \
  -e "s|^WEB_PORT=.*|WEB_PORT=${web_port}|" \
  -e "s|^DATABASE_URL=.*|DATABASE_URL=postgres://buffalo:${pg_password}@localhost:${pg_port}/buffalo|" \
  -e "s|^PUBLIC_ORIGIN=.*|PUBLIC_ORIGIN=http://localhost:${web_port}|" \
  -e "s|^SETUP_CODE=.*|SETUP_CODE=${setup_code}|" \
  "$example" >"$tmp"
chmod 600 "$tmp"
mv "$tmp" "$target"
trap - EXIT
echo ".env creado (puertos: web ${web_port}, api ${port}, postgres ${pg_port}; proyecto ${project})."

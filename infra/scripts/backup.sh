#!/usr/bin/env bash
# Respaldo de la base con `pg_dump -Fc` (NF-11). Uso: pnpm db:backup [archivo]
# Deja backups/buffalo-<UTC>.dump (carpeta ignorada por git; permisos 600). Contiene datos
# personales y va SIN CIFRAR (pg_dump no cifra): nunca se versiona ni se sube a un lugar publico;
# si sale de este equipo, cifrarlo antes (docs/operations.md).
# Apunta a DATABASE_URL (local o Neon). Solo lee la base; no la modifica.
set -euo pipefail
# shellcheck source=infra/scripts/db-common.sh
source "$(dirname "${BASH_SOURCE[0]}")/db-common.sh"

url="$(bg_database_url)"
read -r host port db < <(bg_db_parts "$url")
bg_require_verified_tls "$url" "$host" || { echo "backup: abortado" >&2; exit 1; }

out="${1:-$BG_ROOT/backups/buffalo-$(date -u +%Y%m%dT%H%M%SZ).dump}"
mkdir -p "$(dirname "$out")"
chmod 700 "$(dirname "$out")" 2>/dev/null || true
[ ! -e "$out" ] || { echo "backup: ya existe $out; no se sobrescribe" >&2; exit 1; }

umask 077
tmp="$out.partial"
trap 'rm -f "$tmp"' EXIT

echo "backup: $host:$port/$db -> $out"
bg_pg "$url" 'pg_dump --format=custom --no-owner --no-acl --dbname="$PGDATABASE"' >"$tmp"

# Un respaldo que no se puede leer no sirve: se comprueba antes de darlo por bueno.
[ -s "$tmp" ] || { echo "backup: el archivo quedo vacio" >&2; exit 1; }
tables="$(bg_pg "$url" 'pg_restore --list' <"$tmp" | grep -c ' TABLE public ' || true)"
[ "$tables" -gt 0 ] || { echo "backup: el respaldo no contiene tablas; no se guarda" >&2; exit 1; }

mv "$tmp" "$out"
trap - EXIT
bytes="$(wc -c <"$out" | tr -d ' ')"
echo "backup: listo ($bytes bytes, $tables tablas). sha256: $(sha256sum "$out" | cut -d' ' -f1)"

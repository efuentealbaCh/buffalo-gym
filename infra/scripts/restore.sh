#!/usr/bin/env bash
# Restaura un respaldo hecho con backup.sh. Uso: pnpm db:restore <archivo.dump> [--yes]
# DESTRUCTIVO: `pg_restore --clean --if-exists --single-transaction` reemplaza las tablas del
# respaldo en la base de DATABASE_URL (si algo falla, la transaccion se revierte y queda como estaba).
# - Pide escribir el nombre de la base para confirmar (o `--yes` en scripts).
# - Contra una base que no es local exige ALLOW_REMOTE_RESTORE=1 (y, en produccion, ✅producción).
# - Lo ideal para recuperar es restaurar en una base vacia (un proyecto o branch nuevo de Neon).
set -euo pipefail
# shellcheck source=infra/scripts/db-common.sh
source "$(dirname "${BASH_SOURCE[0]}")/db-common.sh"

file=""
assume_yes=0
for arg in "$@"; do
  case "$arg" in
    --) ;;
    --yes) assume_yes=1 ;;
    -*) echo "uso: pnpm db:restore <archivo.dump> [--yes]" >&2; exit 2 ;;
    *) [ -z "$file" ] || { echo "uso: pnpm db:restore <archivo.dump> [--yes]" >&2; exit 2; }; file="$arg" ;;
  esac
done
[ -n "$file" ] || { echo "uso: pnpm db:restore <archivo.dump> [--yes]" >&2; exit 2; }
[ -f "$file" ] || { echo "restore: no existe el archivo $file" >&2; exit 1; }

url="$(bg_database_url)"
read -r host port db < <(bg_db_parts "$url")

if ! bg_is_local_host "$host" && [ "${ALLOW_REMOTE_RESTORE:-}" != "1" ]; then
  echo "restore: la base ($host) no es local. Es una operacion sobre infraestructura viva:" >&2
  echo "         requiere aprobacion explicita y ALLOW_REMOTE_RESTORE=1." >&2
  exit 1
fi

bg_pg "$url" 'pg_restore --list >/dev/null' <"$file" || { echo "restore: $file no es un respaldo valido" >&2; exit 1; }

echo "restore: $file -> $host:$port/$db (reemplaza las tablas del respaldo)"
if [ "$assume_yes" -ne 1 ]; then
  [ -t 0 ] || { echo "restore: sin terminal para confirmar; usa --yes" >&2; exit 1; }
  read -r -p "Escribe el nombre de la base ($db) para continuar: " answer
  [ "$answer" = "$db" ] || { echo "restore: cancelado" >&2; exit 1; }
fi

bg_pg "$url" 'pg_restore --clean --if-exists --single-transaction --no-owner --no-acl --exit-on-error --dbname="$PGDATABASE"' <"$file"
echo "restore: listo. Si el respaldo es de una version anterior del esquema, la API aplica las migraciones al arrancar (o pnpm db:migrate)."

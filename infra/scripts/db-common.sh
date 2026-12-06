# Funciones compartidas por backup.sh y restore.sh (se cargan con `source`, no se ejecutan).
# - DATABASE_URL sale del entorno o, si no esta, de la linea DATABASE_URL= del .env de la raiz.
# - pg_dump y pg_restore corren desde la imagen de Postgres 18 (la misma version que la base),
#   con `--network host` (Linux). La URL viaja por la variable PGDATABASE: no queda en la linea de
#   comandos de `docker run` ni en la del proceso del contenedor.
# - Funciona igual contra el Postgres local de compose y contra una base remota (Neon, con
#   `?sslmode=require` en la URL).

BG_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
PG_IMAGE="${PG_IMAGE:-postgres:18-alpine}"

bg_database_url() {
  local url="${DATABASE_URL:-}"
  if [ -z "$url" ] && [ -f "$BG_ROOT/.env" ]; then
    url="$(grep -E '^DATABASE_URL=' "$BG_ROOT/.env" | tail -n 1 | cut -d= -f2- || true)"
    url="${url%\"}"; url="${url#\"}"; url="${url%\'}"; url="${url#\'}"
  fi
  [ -n "$url" ] || { echo "Falta DATABASE_URL (entorno o .env; ver pnpm env:init)" >&2; return 1; }
  case "$url" in postgres://* | postgresql://*) ;; *) echo "DATABASE_URL no es una URL de Postgres" >&2; return 1 ;; esac
  printf '%s' "$url"
}

# Imprime "<host> <puerto> <base>" de la URL (sin usuario ni clave).
bg_db_parts() {
  node -e 'const u = new URL(process.argv[1]); console.log(u.hostname, u.port || "5432", u.pathname.replace(/^\//, ""))' "$1"
}

bg_is_local_host() {
  case "$1" in localhost | 127.0.0.1 | '[::1]' | ::1) return 0 ;; *) return 1 ;; esac
}

# Corre un comando de shell dentro de la imagen de Postgres, con la URL en PGDATABASE.
# Uso: bg_pg <url> '<comando sh>'   (stdin y stdout pasan tal cual)
bg_pg() {
  local url="$1"; shift
  PGDATABASE="$url" PGCONNECT_TIMEOUT=60 \
    docker run --rm -i --network host -e PGDATABASE -e PGCONNECT_TIMEOUT "$PG_IMAGE" sh -c "$1"
}

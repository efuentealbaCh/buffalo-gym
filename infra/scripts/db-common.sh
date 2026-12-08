# Funciones compartidas por backup.sh y restore.sh (se cargan con `source`, no se ejecutan).
# - DATABASE_URL sale del entorno o, si no esta, de la linea DATABASE_URL= del .env de la raiz.
# - pg_dump y pg_restore corren desde la imagen de Postgres 18 (la misma version que la base),
#   con `--network host` (Linux). La URL viaja por la variable PGDATABASE: no queda en la linea de
#   comandos de `docker run` ni en la del proceso del contenedor.
# - Funciona igual contra el Postgres local de compose y contra una base remota (Neon). Contra una
#   base remota la URL debe llevar `?sslmode=verify-full`: `require` cifra pero NO verifica el
#   certificado ni el nombre del servidor (un intermediario podria suplantarlo). Con `verify-full`
#   y `PGSSLROOTCERT=system` el cliente valida contra las CA del sistema de la imagen. Ademas se
#   exige `channel_binding=require` (PGCHANNELBINDING; solo en este script, no en la URL de la API,
#   porque el driver de la API lo enviaria al servidor como parametro de sesion desconocido).
# - Variables opcionales: PG_IMAGE (imagen), PG_SSLROOTCERT (ruta a un archivo CA propio, se monta
#   de solo lectura; sirve para una CA privada o para las pruebas locales con TLS),
#   PG_CHANNEL_BINDING (`require` por omision en remoto; `prefer` si el servidor no lo soporta).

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

# En una base remota exige `sslmode=verify-full` en la URL; si no, aborta sin conectar.
# Uso: bg_require_verified_tls <url> <host>
bg_require_verified_tls() {
  local mode
  bg_is_local_host "$2" && return 0
  mode="$(node -e 'console.log(new URL(process.argv[1]).searchParams.get("sslmode") || "")' "$1")"
  [ "$mode" = "verify-full" ] || {
    echo "La base ($2) es remota: la URL debe llevar ?sslmode=verify-full (hay '${mode:-nada}')." >&2
    echo "'require' cifra pero no verifica el certificado del servidor." >&2
    return 1
  }
}

# Corre un comando de shell dentro de la imagen de Postgres, con la URL en PGDATABASE.
# Uso: bg_pg <url> '<comando sh>'   (stdin y stdout pasan tal cual)
bg_pg() {
  local url="$1"; shift
  local host args=()
  host="$(node -e 'console.log(new URL(process.argv[1]).hostname)' "$url")"
  if ! bg_is_local_host "$host"; then
    # Base remota: validar la cadena de certificados y exigir SCRAM con channel binding.
    export PGCHANNELBINDING="${PG_CHANNEL_BINDING:-require}"
    args+=(-e PGCHANNELBINDING)
    if [ -n "${PG_SSLROOTCERT:-}" ]; then
      [ -f "$PG_SSLROOTCERT" ] || { echo "PG_SSLROOTCERT no existe: $PG_SSLROOTCERT" >&2; return 1; }
      args+=(-v "$(realpath "$PG_SSLROOTCERT"):/certs/root.crt:ro" -e PGSSLROOTCERT=/certs/root.crt)
    else
      args+=(-e PGSSLROOTCERT=system)
    fi
  fi
  PGDATABASE="$url" PGCONNECT_TIMEOUT=60 \
    docker run --rm -i --network host -e PGDATABASE -e PGCONNECT_TIMEOUT ${args[@]+"${args[@]}"} "$PG_IMAGE" sh -c "$1"
}

# Ejecuta SQL (por stdin) con psql en una sola transaccion e imprime solo el resultado.
# Uso: bg_sql <url> '<sql>'   (psql no expande la URL de PGDATABASE; por eso se pasa como argumento)
bg_sql() {
  printf '%s\n' "$2" | bg_pg "$1" 'psql -X -At -q --single-transaction -v ON_ERROR_STOP=1 "$PGDATABASE"'
}

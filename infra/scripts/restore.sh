#!/usr/bin/env bash
# Restaura un respaldo hecho con backup.sh.
# Uso: pnpm db:restore <archivo.dump> [--yes] [--seq-margin=N]
# DESTRUCTIVO: `pg_restore --clean --if-exists --single-transaction` reemplaza las tablas del
# respaldo en la base de DATABASE_URL (si algo falla, la transaccion se revierte y queda como estaba).
# - Pide escribir el nombre de la base para confirmar (o `--yes` en scripts).
# - Contra una base que no es local exige ALLOW_REMOTE_RESTORE=1 (y, en produccion, ✅producción)
#   y `sslmode=verify-full` en la URL.
# - Lo ideal para recuperar es restaurar en una base vacia (un proyecto o branch nuevo de Neon).
# - Detener la API antes de restaurar (si no, escribe mientras se restaura y se cuela entre pasos).
#
# Despues de restaurar, en una sola transaccion:
# 1. change_seq (el cursor de /sync/pull): se anota su valor ANTES y se deja en
#    GREATEST(valor_anotado, valor_restaurado) + margen. Si bajara, los clientes con un cursor
#    mayor no recibirian los cambios nuevos que reutilicen numeros ya vistos. Si el destino es
#    nuevo (sin change_seq, o sin uso), no hay valor previo que respetar: el cursor de los
#    clientes pudo llegar a lo que se escribio en produccion desde el respaldo, y hay que pedir
#    un margen seguro con --seq-margin=N (0 es valido si se sabe que no hay clientes).
# 2. auth_sessions se vacia: el respaldo revive sesiones (tokens) que pudieron revocarse despues.
#    Todas las personas deben volver a iniciar sesion.
# Un respaldo tambien revive contrasenas antiguas y cuentas borradas (docs/operations.md).
set -euo pipefail
# shellcheck source=infra/scripts/db-common.sh
source "$(dirname "${BASH_SOURCE[0]}")/db-common.sh"

usage="uso: pnpm db:restore <archivo.dump> [--yes] [--seq-margin=N]"
file=""
assume_yes=0
margin=""
for arg in "$@"; do
  case "$arg" in
    --) ;;
    --yes) assume_yes=1 ;;
    --seq-margin=*) margin="${arg#--seq-margin=}" ;;
    -*) echo "$usage" >&2; exit 2 ;;
    *) [ -z "$file" ] || { echo "$usage" >&2; exit 2; }; file="$arg" ;;
  esac
done
[ -n "$file" ] || { echo "$usage" >&2; exit 2; }
[ -f "$file" ] || { echo "restore: no existe el archivo $file" >&2; exit 1; }
if [ -n "$margin" ] && ! [[ "$margin" =~ ^[0-9]{1,15}$ ]]; then
  echo "restore: --seq-margin debe ser un entero >= 0 (hasta 15 digitos)" >&2; exit 2
fi

url="$(bg_database_url)"
read -r host port db < <(bg_db_parts "$url")

if ! bg_is_local_host "$host" && [ "${ALLOW_REMOTE_RESTORE:-}" != "1" ]; then
  echo "restore: la base ($host) no es local. Es una operacion sobre infraestructura viva:" >&2
  echo "         requiere aprobacion explicita y ALLOW_REMOTE_RESTORE=1." >&2
  exit 1
fi
bg_require_verified_tls "$url" "$host" || { echo "restore: abortado" >&2; exit 1; }

bg_pg "$url" 'pg_restore --list >/dev/null' <"$file" || { echo "restore: $file no es un respaldo valido" >&2; exit 1; }

# Valor de change_seq en el destino ANTES de restaurar (0 si no existe o nunca se uso).
before=0
has_seq="$(bg_sql "$url" "SELECT to_regclass('public.change_seq') IS NOT NULL")" \
  || { echo "restore: no se pudo consultar el destino" >&2; exit 1; }
if [ "$has_seq" = "t" ]; then
  before="$(bg_sql "$url" "SELECT CASE WHEN is_called THEN last_value ELSE 0 END FROM public.change_seq")" \
    || { echo "restore: no se pudo leer change_seq del destino" >&2; exit 1; }
fi
[[ "$before" =~ ^[0-9]+$ ]] || { echo "restore: change_seq inesperado ('$before')" >&2; exit 1; }
if [ "$before" = "0" ] && [ -z "$margin" ]; then
  echo "restore: el destino no tiene change_seq en uso (base nueva o vacia)." >&2
  echo "         Hay que fijar un margen seguro sobre el valor del respaldo: --seq-margin=N." >&2
  echo "         N debe superar los cambios escritos en produccion desde el respaldo (p. ej. 1000000)." >&2
  echo "         Sin margen, un cliente con un cursor mayor no recibiria los cambios nuevos." >&2
  exit 2
fi
margin="${margin:-0}"

echo "restore: $file -> $host:$port/$db (reemplaza las tablas del respaldo)"
echo "restore: change_seq anotado antes de restaurar: $before (margen: $margin)"
echo "restore: despues se vaciara auth_sessions (todas las personas tendran que iniciar sesion)"
if [ "$assume_yes" -ne 1 ]; then
  [ -t 0 ] || { echo "restore: sin terminal para confirmar; usa --yes" >&2; exit 1; }
  read -r -p "Escribe el nombre de la base ($db) para continuar: " answer
  [ "$answer" = "$db" ] || { echo "restore: cancelado" >&2; exit 1; }
fi

bg_pg "$url" 'pg_restore --clean --if-exists --single-transaction --no-owner --no-acl --exit-on-error --dbname="$PGDATABASE"' <"$file"

# before y margin ya se validaron como enteros: se pueden interpolar.
fixup="SELECT setval('public.change_seq', GREATEST(1, GREATEST($before, CASE WHEN is_called THEN last_value ELSE 0 END) + $margin), true) FROM public.change_seq;
DELETE FROM public.auth_sessions;"
if ! seq_now="$(bg_sql "$url" "$fixup")"; then
  echo "restore: los datos se restauraron pero FALLO el ajuste posterior. NO arrancar la API hasta" >&2
  echo "         ejecutarlo a mano en la base (setval de change_seq >= $before + margen y vaciar auth_sessions):" >&2
  printf '%s\n' "$fixup" >&2
  exit 1
fi
echo "restore: change_seq ahora en $seq_now; auth_sessions vaciada."
echo "restore: listo. Si el respaldo es de una version anterior del esquema, la API aplica las migraciones al arrancar (o pnpm db:migrate)."
echo "restore: ojo, el respaldo revive contrasenas antiguas y cuentas ya borradas; reaplicar las bajas hechas desde entonces (docs/operations.md)."

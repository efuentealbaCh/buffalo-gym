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
# - Necesita `pnpm install` hecho (ejecuta `pnpm db:migrate` despues de restaurar).
#
# Cursor de sincronizacion (ADR 0013): cada usuario tiene su contador en user_sync_state.last_seq
# (desde la migracion 0003; change_seq ya no se usa). Si el contador de un usuario retrocede por
# debajo del cursor de uno de sus dispositivos, sus cambios nuevos reutilizan numeros ya vistos y ese
# dispositivo se los salta. Por eso, en este orden:
# 1. ANTES de restaurar se anota el contador de cada usuario del destino: user_sync_state.last_seq
#    o, si el destino aun no tiene 0003 pero si las 7 tablas, max(seq) por usuario en ellas.
# 2. pg_restore.
# 3. auth_sessions se vacia de inmediato (el respaldo revive sesiones que pudieron revocarse).
# 4. `pnpm db:migrate` sobre la misma base: un respaldo anterior a 0003 se renumera aqui, antes del
#    ajuste. El runner es idempotente.
# 5. Ajuste en una sola transaccion: por usuario, last_seq = GREATEST(anotado, restaurado) + margen,
#    y se vuelve a vaciar auth_sessions. El GREATEST es por usuario: no hay un maximo comun que
#    delate la actividad del mas activo. El margen se suma igual a todos.
#    Si el destino es nuevo (sin valores anotados), el cursor de los clientes pudo llegar a lo que se
#    escribio en produccion desde el respaldo: hay que pedir un margen seguro con --seq-margin=N
#    (0 es valido si se sabe que no hay clientes). Con margen > 0 tambien se crea el contador de los
#    usuarios que aun no tenian cambios en el respaldo (sus clientes pudieron escribir despues).
# Un respaldo anterior a 0003 NO se puede restaurar sobre una base que ya tiene 0003 (la FK de
# user_sync_state impide borrar users): se detecta antes de tocar nada; hay que usar una base vacia.
# Todas las personas deben volver a iniciar sesion. Un respaldo tambien revive contrasenas antiguas
# y cuentas borradas (docs/operations.md).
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

dump_list="$(bg_pg "$url" 'pg_restore --list' <"$file")" || { echo "restore: $file no es un respaldo valido" >&2; exit 1; }

# Las 7 tablas sincronizables (cada una tiene user_id y seq; el trigger bg_touch_sync_row las numera).
seq_tables=(custom_exercises exercise_prefs user_settings routines workouts workout_exercises workout_sets)
exists_expr=""
union_expr=""
for t in "${seq_tables[@]}"; do
  exists_expr+="${exists_expr:+ + }(to_regclass('public.$t') IS NOT NULL)::int"
  union_expr+="${union_expr:+ UNION ALL }SELECT user_id, seq FROM public.$t"
done

# Estado del esquema del destino: state (con 0003), legacy (las 7 tablas, sin 0003), none o partial.
kind="$(bg_sql "$url" "SELECT CASE
  WHEN to_regclass('public.user_sync_state') IS NOT NULL THEN 'state'
  WHEN $exists_expr = ${#seq_tables[@]} THEN 'legacy'
  WHEN $exists_expr = 0 THEN 'none'
  ELSE 'partial' END")" || { echo "restore: no se pudo consultar el destino" >&2; exit 1; }

case "$kind" in
  state)
    # Respaldo anterior a 0003 sobre una base con 0003: la FK de user_sync_state impide borrar users y
    # pg_restore falla (sin cambiar nada). Se avisa antes, con la salida correcta.
    if ! grep -q ' TABLE public user_sync_state ' <<<"$dump_list"; then
      echo "restore: el respaldo es anterior a la migracion 0003 (no tiene user_sync_state) y el destino ya la tiene." >&2
      echo "         pg_restore --clean fallaria (la FK de user_sync_state impide borrar users). Restaura en una base" >&2
      echo "         VACIA (proyecto o branch nuevo) con --seq-margin=N y apunta DATABASE_URL a ella." >&2
      exit 1
    fi
    before_sql="SELECT user_id, last_seq FROM public.user_sync_state ORDER BY user_id" ;;
  legacy) before_sql="SELECT user_id, max(seq) FROM ($union_expr) r GROUP BY user_id ORDER BY user_id" ;;
  none) before_sql="" ;;
  *) echo "restore: el destino tiene solo algunas de las tablas sincronizables ($kind); esquema inesperado, abortado" >&2; exit 1 ;;
esac

# Contador de cada usuario del destino ANTES de restaurar. Cada par (uuid, entero) se valida antes de
# interpolarlo en SQL.
before_rows=""
if [ -n "$before_sql" ]; then
  before_rows="$(bg_sql "$url" "$before_sql")" || { echo "restore: no se pudo leer el contador de sincronizacion del destino" >&2; exit 1; }
fi
before_values=""
n_before=0
while IFS='|' read -r uid val; do
  [ -n "$uid" ] || continue
  if ! [[ "$uid" =~ ^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$ ]] || ! [[ "$val" =~ ^[0-9]{1,18}$ ]]; then
    echo "restore: contador del destino inesperado; abortado sin tocar nada" >&2; exit 1
  fi
  before_values+=", ('$uid'::uuid, $val::bigint)"
  n_before=$((n_before + 1))
done <<<"$before_rows"

if [ "$n_before" -eq 0 ] && [ -z "$margin" ]; then
  echo "restore: el destino no tiene contadores de sincronizacion en uso (base nueva o vacia)." >&2
  echo "         Hay que fijar un margen seguro sobre el valor del respaldo: --seq-margin=N." >&2
  echo "         N debe superar los cambios escritos en produccion desde el respaldo (p. ej. 1000000)." >&2
  echo "         Sin margen, un cliente con un cursor mayor no recibiria los cambios nuevos." >&2
  exit 2
fi
margin="${margin:-0}"

echo "restore: $file -> $host:$port/$db (reemplaza las tablas del respaldo)"
echo "restore: contadores anotados antes de restaurar: $n_before usuario(s) (esquema del destino: $kind; margen: $margin)"
echo "restore: despues se vaciara auth_sessions (todas las personas tendran que iniciar sesion)"
if [ "$assume_yes" -ne 1 ]; then
  [ -t 0 ] || { echo "restore: sin terminal para confirmar; usa --yes" >&2; exit 1; }
  read -r -p "Escribe el nombre de la base ($db) para continuar: " answer
  [ "$answer" = "$db" ] || { echo "restore: cancelado" >&2; exit 1; }
fi

bg_pg "$url" 'pg_restore --clean --if-exists --single-transaction --no-owner --no-acl --exit-on-error --dbname="$PGDATABASE"' <"$file"

# margin y los pares de before_values ya se validaron: se pueden interpolar.
fixup="CREATE TEMP TABLE bg_seq_before (user_id uuid PRIMARY KEY, last_seq bigint NOT NULL) ON COMMIT DROP;
INSERT INTO bg_seq_before SELECT * FROM (VALUES (NULL::uuid, NULL::bigint)$before_values) v(user_id, last_seq) WHERE v.user_id IS NOT NULL;
INSERT INTO public.user_sync_state (user_id, last_seq)
SELECT u.id, GREATEST(COALESCE(s.last_seq, 0), COALESCE(b.last_seq, 0)) + $margin
FROM public.users u
LEFT JOIN public.user_sync_state s ON s.user_id = u.id
LEFT JOIN bg_seq_before b ON b.user_id = u.id
WHERE s.user_id IS NOT NULL OR b.user_id IS NOT NULL OR $margin > 0
ON CONFLICT (user_id) DO UPDATE SET last_seq = EXCLUDED.last_seq;
DO \$\$ BEGIN
  IF EXISTS (SELECT 1 FROM bg_seq_before b JOIN public.user_sync_state s USING (user_id) WHERE s.last_seq < b.last_seq) THEN
    RAISE EXCEPTION 'un contador quedo por debajo del valor anotado';
  END IF;
END \$\$;
DELETE FROM public.auth_sessions;
SELECT (SELECT count(*) FROM public.user_sync_state),
       (SELECT count(*) FROM public.user_sync_state s JOIN bg_seq_before b USING (user_id)),
       (SELECT count(*) FROM public.user_sync_state s WHERE NOT EXISTS (SELECT 1 FROM bg_seq_before b WHERE b.user_id = s.user_id));"
manual_help() {
  echo "         NO arrancar la API hasta completarlo. Con la base restaurada, desde la raiz del repositorio:" >&2
  echo "         1) DATABASE_URL=<la misma> pnpm db:migrate   2) ejecutar este SQL en esa base (una sola transaccion):" >&2
  printf '%s\n' "$fixup" >&2
}

# Fail-safe: si el siguiente paso fallara, ninguna sesion revivida queda valida.
if ! bg_sql "$url" "DELETE FROM public.auth_sessions" >/dev/null; then
  echo "restore: los datos se restauraron pero FALLO el vaciado de auth_sessions." >&2
  manual_help
  exit 1
fi

# NODE_ENV=development: el runner solo necesita DATABASE_URL; en produccion exigiria PROXY_SECRET, etc.
if ! (cd "$BG_ROOT" && DATABASE_URL="$url" NODE_ENV=development pnpm --silent db:migrate); then
  echo "restore: los datos se restauraron pero FALLARON las migraciones." >&2
  manual_help
  exit 1
fi

if ! summary="$(bg_sql "$url" "$fixup")"; then
  echo "restore: los datos se restauraron pero FALLO el ajuste de los contadores de sincronizacion." >&2
  manual_help
  exit 1
fi
IFS='|' read -r n_total n_adjusted n_new <<<"$summary"
echo "restore: contadores de sincronizacion ajustados: $n_total usuario(s) con contador ($n_adjusted con valor anotado del destino, $n_new sin el); auth_sessions vaciada."
if [ "${n_new:-0}" -gt 0 ] && [ "$margin" = "0" ]; then
  echo "restore: AVISO: $n_new usuario(s) no tenian contador en el destino y el margen es 0: quedaron en el valor del respaldo." >&2
  echo "         Si pudieron escribir despues del respaldo, sus dispositivos podrian saltarse cambios; repetir con --seq-margin=N." >&2
fi
echo "restore: listo. Migraciones al dia; change_seq ya no se usa."
echo "restore: ojo, el respaldo revive contrasenas antiguas y cuentas ya borradas; reaplicar las bajas hechas desde entonces (docs/operations.md)."

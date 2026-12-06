#!/usr/bin/env bash
# Valida Conventional Commits 1.0.0 en el asunto de cada commit del rango <base>..HEAD (ADR 0012).
#   check-commits.sh [<base>]
# <base> por omisión: $BASE_REF, o el primero que exista de origin/develop, develop, origin/main, main.
# Si <base> es nulo (000...0) o no existe, se revisa solo HEAD. Los merge commits se aceptan.
set -euo pipefail

types='feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert'
re="^(${types})(\\([a-z0-9._/-]+\\))?!?: [^ ].*[^.]$"
max=72

base="${1:-${BASE_REF:-}}"
if [ -z "$base" ]; then
  for candidate in origin/develop develop origin/main main; do
    if git rev-parse --verify --quiet "$candidate^{commit}" >/dev/null; then base="$candidate"; break; fi
  done
fi

if [ -n "$base" ] && ! [[ "$base" =~ ^0+$ ]] && git rev-parse --verify --quiet "$base^{commit}" >/dev/null; then
  range=("$base..HEAD")
  label="$base..HEAD"
else
  range=(-1 HEAD)
  label="HEAD (sin base)"
fi

fail=0
count=0
while IFS=' ' read -r sha subject; do
  [ -n "$sha" ] || continue
  count=$((count + 1))
  case "$subject" in Merge\ *) continue ;; esac
  if ! [[ "$subject" =~ $re ]]; then
    echo "FORMATO: ${sha:0:9} «$subject»" >&2
    fail=1
  elif [ "${#subject}" -gt "$max" ]; then
    echo "LARGO (${#subject} > $max): ${sha:0:9} «$subject»" >&2
    fail=1
  fi
done < <(git log --format='%H %s' "${range[@]}")

if [ "$fail" -ne 0 ]; then
  echo "check-commits: FALLO. Formato: <tipo>(<ambito>)?(!)?: <resumen en ingles, imperativo, sin punto, <= $max>. Tipos: ${types//|/, }." >&2
  exit 1
fi
echo "check-commits: OK ($count commits en $label)"

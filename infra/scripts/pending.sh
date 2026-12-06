#!/usr/bin/env bash
# Marcador de comandos de pasos futuros del plan (docs/architecture.md).
#   pending.sh <paso> [<nombre>]            -> falla siempre con «pendiente del paso X»
#   pending.sh <paso> <archivo> <cmd> [...]  -> ejecuta <cmd> si <archivo> existe; si no, falla igual
# Cuando el paso crea <archivo>, el comando funciona sin tocar package.json.
set -euo pipefail

step="${1:?uso: pending.sh <paso> [<nombre> | <archivo> <cmd>...]}"
shift

if [ "$#" -ge 2 ] && [ -f "$1" ]; then
  shift
  exec "$@"
fi

echo "pendiente del paso ${step}${1:+ (${1})}" >&2
exit 1

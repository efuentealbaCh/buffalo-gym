#!/usr/bin/env bash
# Falla si el indice de git contiene archivos que no pueden estar en un repo publico (ADR 0012, NF-14).
# Revisa `git ls-files`, es decir, lo versionado o agregado al indice, no el disco.
set -euo pipefail

root="$(git rev-parse --show-toplevel)"
cd "$root"

max_bytes=$((2 * 1024 * 1024))
fail=0
report() { echo "PROHIBIDO: $1 ($2)" >&2; fail=1; }

while IFS= read -r -d '' entry; do
  # entry: "<modo> <blob> <etapa>\t<ruta>"
  meta="${entry%%$'\t'*}"
  path="${entry#*$'\t'}"
  mode="${meta%% *}"
  rest="${meta#* }"
  blob="${rest%% *}"
  lower="${path,,}"
  base="${lower##*/}"

  [ "$mode" = "160000" ] && { report "$path" "submodulo"; continue; }

  case "$base" in
    .env | .env.*) [ "$base" = ".env.example" ] || report "$path" "archivo .env; solo se versiona .env.example" ;;
  esac
  case "$base" in
    .dev.vars) report "$path" "secretos locales de Wrangler" ;;
    *.dump | *.backup | *.sql.gz) report "$path" "respaldo de base de datos" ;;
    *.pem | *.key | *.p12 | *.pfx) report "$path" "clave o certificado" ;;
  esac
  case "/$lower" in
    */.wrangler/*) report "$path" "estado local de Wrangler" ;;
    */coverage/* | */playwright-report/* | */test-results/*) report "$path" "artefacto de pruebas" ;;
    */node_modules/* | */dist/*) report "$path" "dependencias o build" ;;
    */.worktrees/*) report "$path" "worktree de agentes" ;;
  esac
  case "$lower" in
    apps/desktop/release/*) report "$path" "instaladores de escritorio" ;;
    data/* | backups/*) report "$path" "datos o respaldos locales (data/, backups/)" ;;
    apps/web/public/exercise-media/*) report "$path" "medios de ejecucion (ADR 0015 D2): se descargan con pnpm media:fetch, no se versionan" ;;
  esac
  case "$lower" in
    catalog/*)
      if ! [[ "$path" =~ ^catalog/own/[^/]+\.csv$ || "$path" == "catalog/README.md" ]]; then
        report "$path" "catalog/ solo admite own/*.csv y README.md"
      fi
      ;;
  esac

  size="$(git cat-file -s "$blob")"
  if [ "$size" -gt "$max_bytes" ]; then
    report "$path" "pesa $size bytes; el maximo es $max_bytes"
  fi
done < <(git ls-files -z -s)

if [ "$fail" -ne 0 ]; then
  echo "check-repo-hygiene: FALLO. Quita esos archivos del indice (git rm --cached) y, si eran secretos, rota el secreto." >&2
  exit 1
fi
echo "check-repo-hygiene: OK"

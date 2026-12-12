#!/usr/bin/env bash
# Prueba de check-repo-hygiene.sh en un repo temporal: pasa limpio y falla con un archivo bajo
# apps/web/public/exercise-media/ (ADR 0015 D2), aunque este ignorado (git add -f).
set -euo pipefail

script="$(cd "$(dirname "$0")" && pwd)/check-repo-hygiene.sh"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
git init -q .
git config user.email t@example.invalid
git config user.name t
echo ok > README.md
git add README.md

bash "$script" >/dev/null 2>&1 || { echo "FALLO: el repo limpio deberia pasar" >&2; exit 1; }

mkdir -p apps/web/public/exercise-media
echo x > apps/web/public/exercise-media/clip.mp4
git add -f apps/web/public/exercise-media/clip.mp4
if out="$(bash "$script" 2>&1)"; then
  echo "FALLO: un archivo bajo apps/web/public/exercise-media/ deberia fallar" >&2; exit 1
fi
grep -q "exercise-media/clip.mp4" <<<"$out" || { echo "FALLO: el mensaje no nombra el archivo" >&2; exit 1; }

git rm -q --cached apps/web/public/exercise-media/clip.mp4
bash "$script" >/dev/null 2>&1 || { echo "FALLO: sin el archivo deberia pasar" >&2; exit 1; }
echo "check-repo-hygiene.test: OK"

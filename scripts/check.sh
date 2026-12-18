#!/usr/bin/env bash
# Chequeos del admin. Anda en un clon limpio (Linux, Git Bash o una sesión en la nube).
# npm run build revisa tipos y compila. El lint queda afuera hasta que se limpien los errores viejos.
# Corre todo, termina con la lista de lo que falló y sale con error si algo falló.
set -u
cd "$(dirname "$0")/.." || exit 1

failed=()
run() {
  local name="$1"; shift
  echo "== $name"
  if "$@"; then echo "OK  $name"; else echo "MAL $name"; failed+=("$name"); fi
}

if [ ! -d node_modules ]; then
  run "npm ci" npm ci --no-audit --no-fund
fi

run "build" npm run build

if [ ${#failed[@]} -eq 0 ]; then
  echo "Todo en verde."
  exit 0
fi
echo "Fallaron: ${failed[*]}"
exit 1

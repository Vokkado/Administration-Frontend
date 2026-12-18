#!/bin/bash
# .claude/hooks/on-stop.sh — cuando Claude quiere terminar, corre scripts/check.sh.
# Solo en sesiones en la nube: en la compu de cada uno el hook no corre nada.
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 2

# Los chequeos pasan: Claude puede terminar
if bash scripts/check.sh > /tmp/check.log 2>&1 < /dev/null; then
  rm -f /tmp/check.tries; exit 0
fi

# Sigue fallando después de tres intentos: dejamos terminar y avisamos
echo try >> /tmp/check.tries
if [ "$(wc -l < /tmp/check.tries)" -gt 3 ]; then
  rm -f /tmp/check.tries
  echo '{"systemMessage": "scripts/check.sh sigue fallando después de tres intentos"}'
  exit 0
fi

# Le mostramos a Claude qué falló y lo mandamos a arreglarlo
echo "scripts/check.sh falló:" >&2
tail -n 80 /tmp/check.log | tail -c 8000 >&2
echo "Si un chequeo está mal o no podés llegar a algo, no lo esquives: decí qué te frena." >&2
echo "Checks failed"
exit 2

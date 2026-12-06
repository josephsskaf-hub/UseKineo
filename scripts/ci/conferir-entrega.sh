#!/usr/bin/env bash
# KINEO-CI-ENTREGA-0612 [MAIS-RAPIDO-0612 item 2 + TRES-FAIXAS-0612]
# Roda pela CEO (ou revisor) para conferir qualquer SHA candidato em segundos:
#   1. verifica se <sha> contém origin/main e entrega-atual (se a tag/ref existir);
#   2. lista os arquivos tocados (A/M/D) contra origin/main;
#   3. calcula a faixa pelo caminho (scripts/ci/classificar-faixa.mjs — mesma régua do autor);
#   4. imprime o resumo da diferença (--stat) e sai != 0 se faltar base.
#
# Uso:
#   bash scripts/ci/conferir-entrega.sh <sha> [base_ref]
set -euo pipefail

TARGET="${1:-HEAD}"
BASE_REF="${2:-origin/main}"

SHA="$(git rev-parse --verify "${TARGET}^{commit}")"
BASE_SHA="$(git rev-parse --verify "${BASE_REF}^{commit}")"

STATUS_OK=0
if git merge-base --is-ancestor "$BASE_SHA" "$SHA"; then
  CONTEM_MAIN="ok"
else
  CONTEM_MAIN="FALHA"
  STATUS_OK=1
fi

CONTEM_ENTREGA="ausente"
if git rev-parse --verify --quiet entrega-atual^{commit} >/dev/null 2>&1; then
  EA_SHA="$(git rev-parse entrega-atual^{commit})"
  if git merge-base --is-ancestor "$EA_SHA" "$SHA"; then
    CONTEM_ENTREGA="ok ($EA_SHA)"
  else
    CONTEM_ENTREGA="FALHA ($EA_SHA)"
    STATUS_OK=1
  fi
fi

CLASS_OUT="$(node scripts/ci/classificar-faixa.mjs "$BASE_REF" "$SHA")"
FAIXA="$(printf '%s\n' "$CLASS_OUT" | sed -n 's/^FAIXA=//p' | head -n1)"
MOTIVOS="$(printf '%s\n' "$CLASS_OUT" | sed -n 's/^MOTIVO=//p')"

echo "SHA=$SHA"
echo "BASE=$BASE_SHA"
echo "CONTEM_MAIN=$CONTEM_MAIN"
echo "CONTEM_ENTREGA_ATUAL=$CONTEM_ENTREGA"
echo "FAIXA_PELO_CAMINHO=$FAIXA"
if [[ -n "$MOTIVOS" ]]; then
  printf '%s\n' "$MOTIVOS"
fi
echo "── ARQUIVOS TOCADOS ──"
git diff --name-status "$BASE_REF...$SHA"
echo "── DIFERENÇA RESUMIDA ──"
git diff --stat "$BASE_REF...$SHA"

exit "$STATUS_OK"

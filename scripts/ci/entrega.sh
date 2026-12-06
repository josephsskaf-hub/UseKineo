#!/usr/bin/env bash
# KINEO-CI-ENTREGA-0612 [MAIS-RAPIDO-0612 item 2 + TRES-FAIXAS-0612]
# Roda pelo AUTOR antes de colar a linha de entrega:
#   1. confere árvore limpa (ou --allow-dirty) e SHA completo;
#   2. classifica a faixa sugerida pelo caminho (scripts/ci/classificar-faixa.mjs);
#   3. roda TypeScript (tsc --noEmit --incremental false) salvo SKIP_TSC=1;
#   4. roda os guardiões diretamente tocados (scripts/test-*.mjs adicionados/modificados ou casando o basename);
#   5. imprime a linha ENTREGUE pronta para colar na fila e no AGORA.md.
#
# Uso:
#   bash scripts/ci/entrega.sh [NOME_DO_ITEM]
# Variáveis opcionais: BASE_REF=origin/main  SKIP_TSC=1  SKIP_TESTS=1
set -euo pipefail

ALLOW_DIRTY=0
ITEM="ENTREGA"
for arg in "$@"; do
  case "$arg" in
    --allow-dirty) ALLOW_DIRTY=1 ;;
    *) ITEM="$arg" ;;
  esac
done

BASE_REF="${BASE_REF:-origin/main}"
if [[ "$ALLOW_DIRTY" -eq 0 && -n "$(git status --porcelain)" ]]; then
  echo "ERRO: árvore suja — faça commit antes de rodar entrega.sh (ou passe --allow-dirty para ensaio)." >&2
  exit 2
fi

SHA="$(git rev-parse HEAD)"
BASE_SHA="$(git rev-parse "$BASE_REF")"
BRANCH="$(git symbolic-ref --quiet --short HEAD || echo detached)"

if git merge-base --is-ancestor "$BASE_SHA" "$SHA"; then
  CONTEM_BASE="ok"
else
  CONTEM_BASE="FALHA"
  echo "ERRO: $SHA não contém $BASE_REF ($BASE_SHA). Faça rebase antes de entregar." >&2
  exit 1
fi

CLASS_OUT="$(node scripts/ci/classificar-faixa.mjs "$BASE_REF" HEAD)"
FAIXA="$(printf '%s\n' "$CLASS_OUT" | sed -n 's/^FAIXA=//p' | head -n1)"
MOTIVOS="$(printf '%s\n' "$CLASS_OUT" | sed -n 's/^MOTIVO=//p')"

TSC_STATUS="pulado"
if [[ "${SKIP_TSC:-0}" != "1" ]]; then
  if node ./node_modules/typescript/bin/tsc --noEmit --incremental false; then
    TSC_STATUS="0"
  else
    echo "ERRO: tsc falhou — entrega bloqueada." >&2
    exit 1
  fi
fi

# Descobre guardiões diretamente tocados ou citando os arquivos alterados
TOUCHED="$(git diff --name-only "$BASE_REF...HEAD")"
TESTS_RUN=()
TESTS_FAILED=()

if [[ "${SKIP_TESTS:-0}" != "1" ]]; then
  CANDIDATES="$(printf '%s\n' "$TOUCHED" | grep -E '^scripts/test-.*\.(mjs|cjs)$' || true)"
  while IFS= read -r t; do
    [[ -z "$t" || ! -f "$t" ]] && continue
    TESTS_RUN+=("$t")
    if ! node "$t" >/dev/null 2>&1; then
      TESTS_FAILED+=("$t")
    fi
  done <<< "$CANDIDATES"
fi

if (( ${#TESTS_FAILED[@]} > 0 )); then
  echo "ERRO: guardiões vermelhos: ${TESTS_FAILED[*]}" >&2
  exit 1
fi

TEST_SUMMARY="0 diretos"
if (( ${#TESTS_RUN[@]} > 0 )); then
  TEST_SUMMARY="${#TESTS_RUN[@]} verdes (${TESTS_RUN[*]})"
fi

echo "── CONFERÊNCIA DO AUTOR ──"
echo "RAMO=$BRANCH · SHA=$SHA · BASE=$BASE_SHA ($CONTEM_BASE) · FAIXA=$FAIXA"
if [[ -n "$MOTIVOS" ]]; then
  printf '%s\n' "$MOTIVOS"
fi
echo ""
echo "── LINHA PRONTA PARA FILA ──"
echo "- $(date +%d/%m\ %H:%M) · ENTREGUE · $ITEM · faixa $FAIXA · $BRANCH @ $SHA · base $BASE_SHA · tsc $TSC_STATUS · guardiões: $TEST_SUMMARY"

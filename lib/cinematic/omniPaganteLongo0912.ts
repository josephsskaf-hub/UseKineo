// KINEO-OMNI-PAGANTE-LONGO-0912 [CEO 09/12 "aprovado A + B" · dono 09/12 "todos têm que estar bons" · dono 03/12 sem H3 para cliente]:
// Porta do assinante para os filmes que ainda caíam DIRETO no H3: 36..60 s (45 e 60 s) e o 35 s fora do perfil da porta
// pagante_35s (16:9). Vão para o mesmo despacho em blocos do Gemini Omni Flash 1.2 que a casa usa (3..4 blocos <= 15 s).
//
// Margem medida em 09/12 (custo real do despacho em blocos na fal × crédito cobrado × US$ 0,225 do Starter, o plano mais
// barato, lib/checkoutPricing.ts TIER_PRICES/TIER_CREDITS): 35 s 21 cr US$ 4,73 × US$ 3,21 (+32%) · 45 s 27 cr US$ 6,08 ×
// US$ 4,03 (+34%) · 60 s 35 cr US$ 7,88 × US$ 5,26 (+33%). Nenhuma negativa. Preço e créditos NÃO mudam aqui.
//
// Regras:
//   1. Plano pago ativo lido no servidor (isPayingPlan(planVal), mesma fonte do débito). Grátis e trial ficam como hoje.
//   2. 17..60 s (o multibloco só monta até 60 s). 90 s fica no caminho de hoje (o multibloco não monta 6 blocos).
//   3. Aspecto 9:16 ou 16:9 (os dois que o multibloco monta).
//   4. Standard, sem Estrela (o despacho recusa os outros: lib/cinematic/omniMultiBlocoDespacho0612.ts).
//   5. Narrador. "Characters talk" fica no caminho de hoje: o multibloco lê uma narração só e trocaria as vozes
//      dos personagens por um narrador — filme diferente do pedido.
//   6. Falha: 0 blocos aceitos → caminho de hoje (a reserva atual do cliente), com evento; falha parcial → estorno de 100%
//      (resolverDesfechoDespachoMultiBloco0612). Nunca mistura Omni com outro motor, nunca filme quebrado.
//   7. Casa segue pela via casa_internal (sem mudança). A porta pagante_35s (9:16 narrador 17..35 s) tem prioridade.
//
// Módulo PURO (sem banco, sem rede): guardião scripts/test-omni-pagante-longo-0912.mjs.

export type ModoOmniPaganteLongo0912 = 'off' | 'internal' | 'public'

/** 'off' = origin/main byte a byte · 'internal' = só casa exata · 'public' = todo assinante. Reverter = 'off'. */
export const OMNI_PAGANTE_LONGO_0912: ModoOmniPaganteLongo0912 = 'public' // AUTORIZADO-PUBLIC-PAGANTE-LONGO-0912 [CEO 09/12 "aprovado A + B"] — reverter = 'off'

export const OMNI_PAGANTE_LONGO_0912_VERSAO = 'omni_pagante_longo_0912_v1'
export const OMNI_PAGANTE_LONGO_MIN_SEGUNDOS = 17
export const OMNI_PAGANTE_LONGO_MAX_SEGUNDOS = 60
/** Espelho de OMNI_PAGANTE_35S_MAX_SEGUNDOS (lib/cinematic/omniPagante35s0612.ts), sem importar para não fazer ciclo. */
export const OMNI_PAGANTE_LONGO_TETO_DA_PORTA_35S = 35

export type MotivoBloqueioOmniPaganteLongo0912 =
  | 'chave_off'
  | 'fora_da_casa_internal'
  | 'nao_pagante'
  | 'duracao_fora_17_60'
  | 'aspecto_fora_9_16_16_9'
  | 'nao_standard'
  | 'estrela_ativa'
  | 'voz_personagens'
  | 'territorio_da_porta_35s'

export interface EntradaGateOmniPaganteLongo0912 {
  modo?: ModoOmniPaganteLongo0912
  casaExata: boolean
  paganteAtivo: boolean
  segundosAlvo: number
  aspecto?: string | null
  ehStandard: boolean
  estrelaAtiva: boolean
  modoVoz: 'narrador' | 'personagens'
}

export type DecisaoOmniPaganteLongo0912 =
  | { admitido: true; versao: string }
  | { admitido: false; versao: string; motivo: MotivoBloqueioOmniPaganteLongo0912 }

export function decidirOmniPaganteLongo0912(args: EntradaGateOmniPaganteLongo0912): DecisaoOmniPaganteLongo0912 {
  const v = OMNI_PAGANTE_LONGO_0912_VERSAO
  const modo = args.modo ?? OMNI_PAGANTE_LONGO_0912
  if (modo === 'off') return { admitido: false, versao: v, motivo: 'chave_off' }
  if (modo === 'internal' && args.casaExata !== true) return { admitido: false, versao: v, motivo: 'fora_da_casa_internal' }
  if (args.paganteAtivo !== true) return { admitido: false, versao: v, motivo: 'nao_pagante' }
  const s = args.segundosAlvo
  if (typeof s !== 'number' || !Number.isFinite(s) || s < OMNI_PAGANTE_LONGO_MIN_SEGUNDOS || s > OMNI_PAGANTE_LONGO_MAX_SEGUNDOS) {
    return { admitido: false, versao: v, motivo: 'duracao_fora_17_60' }
  }
  const aspecto = args.aspecto ?? '9:16'
  if (aspecto !== '9:16' && aspecto !== '16:9') return { admitido: false, versao: v, motivo: 'aspecto_fora_9_16_16_9' }
  // [revisor 09/12] 9:16 de 17..35 s é da porta pagante_35s: com a chave dela em 'off' esses filmes voltam ao caminho de hoje (a porta longa não os recolhe).
  if (aspecto === '9:16' && s <= OMNI_PAGANTE_LONGO_TETO_DA_PORTA_35S) return { admitido: false, versao: v, motivo: 'territorio_da_porta_35s' }
  if (args.ehStandard !== true) return { admitido: false, versao: v, motivo: 'nao_standard' }
  if (args.estrelaAtiva === true) return { admitido: false, versao: v, motivo: 'estrela_ativa' }
  if (args.modoVoz !== 'narrador') return { admitido: false, versao: v, motivo: 'voz_personagens' }
  return { admitido: true, versao: v }
}

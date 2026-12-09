// KINEO-OMNI-PAGANTE-35S-0612 [CEO 06/12 13:22 · dono "A recomendação" · ORDEM-TREM-14-0612]:
// Porta dedicada para filmes pagos (plano pago ativo no servidor) de 17..35 s em 9:16 Standard narrado
// irem para o despacho em blocos do Gemini Omni Flash 1.2 (2..3 blocos <= 15 s).
//
// Nasce em 'off' para subir no Trem 14 junto com o conserto de frase (772a73572) sem abrir antes do
// reteste de 35 s da CEO. Virar 1 linha para 'public' quando a CEO liberar.
//
// Regras invioláveis:
//   1. Conta com plano pago ativo no servidor (isPayingPlan(planVal) na mesma leitura do débito — NUNCA do cliente).
//      Conta grátis, trial sem plano pago (*_trial / reverse trial) e pacote avulso sem plano ativo ficam fora.
//   2. Duração pedida acima de 16 s e até 35 s (17..35 s). 15 s, 16 s, 36 s, 60 s, 90 s: byte a byte como hoje.
//   3. Aspecto '9:16' (16:9 fica como hoje).
//   4. Standard (sem Kling, Veo, Sora, Hollywood/H3/H3Max/Omni/S25, sem Estrela).
//   5. Narrador (voice_mode !== 'characters'; "Characters talk" fica como hoje).
//   6. OMNI_MULTIBLOCO_0612 continua 'internal' para a casa (sem regressão).
//   7. Preço intacto (mesmo débito de hoje, nenhum texto de preço em tela).
//   8. Falha:
//      · 0 blocos aceitos na via pagante_35s → segue pelo caminho de hoje (submitAllScenes H3) para o pagante
//        não ficar sem filme, com evento próprio (caiu_no_h3: true).
//      · Parte dos blocos aceita e 1 falha após 1× retry no próprio Gemini → { ids: [], models: [] } →
//        estorno automático de 100% dos créditos e erro claro (nunca mistura Omni com H3).
//
// Módulo PURO (sem banco, sem rede, sem Stripe): 100% testável offline.
import {
  OMNI_MULTIBLOCO_0612,
  omniMultiBlocoLigado,
  type ModoOmniMultiBloco0612,
} from '@/lib/cinematic/omniMultiBloco0612'
import type { DespachoOmniMultiBlocoResultado0612 } from '@/lib/cinematic/omniMultiBlocoDespacho0612'
import { decidirOmniPaganteLongo0912, type ModoOmniPaganteLongo0912 } from '@/lib/cinematic/omniPaganteLongo0912' // KINEO-OMNI-PAGANTE-LONGO-0912

export type ModoOmniPagante35s0612 = 'off' | 'internal' | 'public'

/**
 * Chave de abertura do multi-bloco Gemini Omni (17..35 s · 9:16 · Standard · narrador) para pagantes.
 * 'off' = origin/main byte a byte (padrão de nascimento no Trem 14, antes do reteste de 35 s da CEO).
 * 'internal' = apenas casa exata com plano pago ativo (validação interna da trilha pagante).
 * 'public' = todo cliente com plano pago ativo no servidor (virar esta única linha para liberar).
 */
export const OMNI_MULTIBLOCO_PAGANTE_35S_0612: ModoOmniPagante35s0612 = 'public' // AUTORIZADO-PUBLIC-35S-PAGANTE-0612 [dono 06/12 13:22 + CEO 14:34 · nota 8,2] — reverter = 'off'

export const OMNI_PAGANTE_35S_0612_VERSAO = 'omni_pagante_35s_0612_v1'
export const OMNI_PAGANTE_35S_EVENTO = 'omni_multibloco_pagante_35s_0612'
export const OMNI_PAGANTE_35S_MIN_SEGUNDOS = 17
export const OMNI_PAGANTE_35S_MAX_SEGUNDOS = 35

export type MotivoBloqueioOmniPagante35s0612 =
  | 'chave_off'
  | 'fora_da_casa_internal'
  | 'nao_pagante'
  | 'duracao_fora_17_35'
  | 'aspecto_nao_9_16'
  | 'nao_standard'
  | 'estrela_ativa'
  | 'voz_personagens'

export interface EntradaGateOmniPagante35s0612 {
  modo?: ModoOmniPagante35s0612
  casaExata: boolean
  /** Lido no servidor pela mesma fonte que o débito usa (isPayingPlan(planVal)), nunca do cliente. */
  paganteAtivo: boolean
  segundosAlvo: number
  aspecto?: string | null
  ehStandard: boolean
  estrelaAtiva: boolean
  modoVoz: 'narrador' | 'personagens'
}

export type DecisaoOmniPagante35s0612 =
  | { admitido: true; versao: string; via: 'pagante_35s' }
  | { admitido: false; versao: string; motivo: MotivoBloqueioOmniPagante35s0612 }

/** Avalia as 5 travas obrigatórias + estado da chave OMNI_MULTIBLOCO_PAGANTE_35S_0612. */
export function decidirOmniPagante35s0612(args: EntradaGateOmniPagante35s0612): DecisaoOmniPagante35s0612 {
  const modo = args.modo ?? OMNI_MULTIBLOCO_PAGANTE_35S_0612
  if (modo === 'off') {
    return { admitido: false, versao: OMNI_PAGANTE_35S_0612_VERSAO, motivo: 'chave_off' }
  }
  if (modo === 'internal' && args.casaExata !== true) {
    return { admitido: false, versao: OMNI_PAGANTE_35S_0612_VERSAO, motivo: 'fora_da_casa_internal' }
  }
  if (args.paganteAtivo !== true) {
    return { admitido: false, versao: OMNI_PAGANTE_35S_0612_VERSAO, motivo: 'nao_pagante' }
  }
  if (
    typeof args.segundosAlvo !== 'number' ||
    !Number.isFinite(args.segundosAlvo) ||
    args.segundosAlvo < OMNI_PAGANTE_35S_MIN_SEGUNDOS ||
    args.segundosAlvo > OMNI_PAGANTE_35S_MAX_SEGUNDOS
  ) {
    return { admitido: false, versao: OMNI_PAGANTE_35S_0612_VERSAO, motivo: 'duracao_fora_17_35' }
  }
  if (args.aspecto !== '9:16') {
    return { admitido: false, versao: OMNI_PAGANTE_35S_0612_VERSAO, motivo: 'aspecto_nao_9_16' }
  }
  if (args.ehStandard !== true) {
    return { admitido: false, versao: OMNI_PAGANTE_35S_0612_VERSAO, motivo: 'nao_standard' }
  }
  if (args.estrelaAtiva === true) {
    return { admitido: false, versao: OMNI_PAGANTE_35S_0612_VERSAO, motivo: 'estrela_ativa' }
  }
  if (args.modoVoz !== 'narrador') {
    return { admitido: false, versao: OMNI_PAGANTE_35S_0612_VERSAO, motivo: 'voz_personagens' }
  }
  return { admitido: true, versao: OMNI_PAGANTE_35S_0612_VERSAO, via: 'pagante_35s' }
}

export type ViaMultiBlocoResolvida0612 =
  | {
      ativa: true
      via: 'casa_internal'
      modoDespacho: ModoOmniMultiBloco0612
      fallbackH3EmZeroAceitos: false
      motivoBloqueioPagante: MotivoBloqueioOmniPagante35s0612 | null
    }
  | {
      ativa: true
      via: 'pagante_35s'
      modoDespacho: 'public'
      fallbackH3EmZeroAceitos: true
      motivoBloqueioPagante: null
    }
  | {
      ativa: true
      via: 'pagante_longo_0912' // KINEO-OMNI-PAGANTE-LONGO-0912 — assinante 36..60 s e 35 s em 16:9: Gemini em vez do H3
      modoDespacho: 'public'
      fallbackH3EmZeroAceitos: true
      motivoBloqueioPagante: MotivoBloqueioOmniPagante35s0612
    }
  | {
      ativa: false
      via: null
      modoDespacho: 'off'
      fallbackH3EmZeroAceitos: false
      motivoBloqueioPagante: MotivoBloqueioOmniPagante35s0612
    }

/**
 * Combina a chave da casa (`OMNI_MULTIBLOCO_0612 = 'internal'`) com a chave do pagante
 * (`OMNI_MULTIBLOCO_PAGANTE_35S_0612`). A casa preserva 100% do comportamento atual (16..60 s, 9:16/16:9,
 * nunca cai em H3); pagante externo só entra pela via `pagante_35s` com as 5 travas e fallback seguro em 0 aceitos.
 */
export function resolverViaMultiBloco0612(
  args: EntradaGateOmniPagante35s0612 & { modoCasa?: ModoOmniMultiBloco0612; modoLongo?: ModoOmniPaganteLongo0912 },
): ViaMultiBlocoResolvida0612 {
  const modoCasa = args.modoCasa ?? OMNI_MULTIBLOCO_0612
  const decisaoPagante = decidirOmniPagante35s0612(args)
  if (omniMultiBlocoLigado(modoCasa, args.casaExata)) {
    return {
      ativa: true,
      via: 'casa_internal',
      modoDespacho: modoCasa,
      fallbackH3EmZeroAceitos: false,
      motivoBloqueioPagante: decisaoPagante.admitido ? null : decisaoPagante.motivo,
    }
  }
  if (decisaoPagante.admitido) {
    return {
      ativa: true,
      via: 'pagante_35s',
      modoDespacho: 'public',
      fallbackH3EmZeroAceitos: true,
      motivoBloqueioPagante: null,
    }
  }
  if (decidirOmniPaganteLongo0912({ ...args, modo: args.modoLongo }).admitido) { // [revisor 09/12] `modo` é a chave da porta 35 s; a longa lê só a dela · KINEO-OMNI-PAGANTE-LONGO-0912 — 0 aceitos = caminho de hoje; parcial = estorno
    return {
      ativa: true,
      via: 'pagante_longo_0912',
      modoDespacho: 'public',
      fallbackH3EmZeroAceitos: true,
      motivoBloqueioPagante: decisaoPagante.motivo,
    }
  }
  return {
    ativa: false,
    via: null,
    modoDespacho: 'off',
    fallbackH3EmZeroAceitos: false,
    motivoBloqueioPagante: decisaoPagante.motivo,
  }
}

export type DesfechoEventoOmniPagante35s0612 =
  | 'aceito'
  | 'fallback_h3_zero_aceitos'
  | 'falha_parcial_estornado'
  | 'falha_casa_sem_h3'
  | 'fora_da_trava_h3'

export type AcaoDespachoMultiBloco0612 =
  | {
      acao: 'seguir_hoje'
      desfechoEvento: null
      caiuNoH3: false
    }
  | {
      acao: 'usar_omni'
      ids: string[]
      models: string[]
      desfechoEvento: 'aceito'
      caiuNoH3: false
      blocosAceitos: number
      blocosTotal: number
      custoPrevistoUsd: number
      fallbacksSemRef: number
    }
  | {
      acao: 'fallback_h3'
      desfechoEvento: 'fallback_h3_zero_aceitos'
      caiuNoH3: true
      blocosAceitos: 0
      blocosTotal: number
      custoPrevistoUsd: 0
      motivo: string
    }
  | {
      acao: 'estornar_sem_h3'
      ids: []
      models: []
      desfechoEvento: 'falha_parcial_estornado' | 'falha_casa_sem_h3'
      caiuNoH3: false
      blocosAceitos: number
      blocosTotal: number
      custoPrevistoUsd: 0
      motivo: string
    }

/**
 * Decide o desfecho final após o despacho em blocos do Gemini Omni:
 *   · ok: true → usa os blocos Omni;
 *   · ok: false com 0 blocos aceitos na via pagante_35s → cai com segurança para submitAllScenes (H3) para o pagante não ficar sem filme;
 *   · ok: false com >= 1 bloco aceito (falha parcial) → estorna 100% dos créditos com erro claro (nunca mistura Omni com H3);
 *   · ok: false na via casa_internal → estorna sem H3 (preserva contrato SEM-H3-TOTAL-0612).
 */
export function resolverDesfechoDespachoMultiBloco0612(args: {
  via: ViaMultiBlocoResolvida0612
  despacho: DespachoOmniMultiBlocoResultado0612 | null
}): AcaoDespachoMultiBloco0612 {
  const { via, despacho } = args
  if (!despacho) {
    return { acao: 'seguir_hoje', desfechoEvento: null, caiuNoH3: false }
  }
  if (despacho.ok) {
    return {
      acao: 'usar_omni',
      ids: despacho.ids,
      models: despacho.models,
      desfechoEvento: 'aceito',
      caiuNoH3: false,
      blocosAceitos: despacho.blocosQtd,
      blocosTotal: despacho.blocosQtd,
      custoPrevistoUsd: despacho.custoEstUsd,
      fallbacksSemRef: despacho.fallbacksSemRef,
    }
  }
  const aceitos = despacho.idsAceitos.length
  const total = aceitos + despacho.blocosFalhos.length
  if (aceitos === 0 && via.fallbackH3EmZeroAceitos) {
    return {
      acao: 'fallback_h3',
      desfechoEvento: 'fallback_h3_zero_aceitos',
      caiuNoH3: true,
      blocosAceitos: 0,
      blocosTotal: total,
      custoPrevistoUsd: 0,
      motivo: despacho.motivo,
    }
  }
  return {
    acao: 'estornar_sem_h3',
    ids: [],
    models: [],
    desfechoEvento: aceitos > 0 ? 'falha_parcial_estornado' : 'falha_casa_sem_h3',
    caiuNoH3: false,
    blocosAceitos: aceitos,
    blocosTotal: total,
    custoPrevistoUsd: 0,
    motivo: despacho.motivo,
  }
}

/**
 * Monta metadados limpos do evento `omni_multibloco_pagante_35s_0612` (zero e-mail; conta em 8 caracteres)
 * para medir por dia quantos filmes pagos de 17..35 s saíram no Gemini Omni vs caíram no H3.
 */
export function montarEventoOmniPagante35s0612(args: {
  userId: string
  generationId: string
  duracao: number
  aspecto: string
  plano: string
  via: 'casa_internal' | 'pagante_35s' | 'pagante_longo_0912' | null
  desfecho: DesfechoEventoOmniPagante35s0612
  caiuNoH3: boolean
  blocosAceitos: number
  blocosTotal: number
  custoPrevistoUsd: number
  motivo?: string | null
  fallbacksSemRef?: number
}): Record<string, unknown> {
  return {
    versao: OMNI_PAGANTE_35S_0612_VERSAO,
    conta: String(args.userId ?? '').slice(0, 8),
    generation_id: args.generationId,
    duracao: args.duracao,
    aspecto: args.aspecto,
    plano: args.plano,
    via: args.via,
    desfecho: args.desfecho,
    caiu_no_h3: args.caiuNoH3,
    blocos_aceitos: args.blocosAceitos,
    blocos_total: args.blocosTotal,
    custo_previsto_usd: Math.round(args.custoPrevistoUsd * 100) / 100,
    ...(typeof args.fallbacksSemRef === 'number' ? { fallbacks_sem_ref: args.fallbacksSemRef } : {}),
    ...(args.motivo ? { motivo: args.motivo } : {}),
  }
}

/**
 * Prévia sem gasto para `dry_run: true` na conta da casa: mostra o estado real da chave
 * (`OMNI_MULTIBLOCO_PAGANTE_35S_0612`), o resultado das 5 travas neste pedido e a simulação
 * caso a chave já estivesse em `'public'` para uma conta pagante ativa.
 */
export function montarEnsaioOmniPagante35s0612(args: {
  modo?: ModoOmniPagante35s0612
  casaExata: boolean
  planoServidor: string
  paganteAtivo: boolean
  segundosAlvo: number
  aspecto?: string | null
  ehStandard: boolean
  estrelaAtiva: boolean
  modoVoz: 'narrador' | 'personagens'
  creditos: number
  blocosSegundos?: readonly number[] | null
  custoPrevistoUsd?: number | null
}): Record<string, unknown> | null {
  if (!args.casaExata) return null
  const modo = args.modo ?? OMNI_MULTIBLOCO_PAGANTE_35S_0612
  const decisaoAtual = decidirOmniPagante35s0612({
    modo,
    casaExata: args.casaExata,
    paganteAtivo: args.paganteAtivo,
    segundosAlvo: args.segundosAlvo,
    aspecto: args.aspecto,
    ehStandard: args.ehStandard,
    estrelaAtiva: args.estrelaAtiva,
    modoVoz: args.modoVoz,
  })
  const simulacaoPagantePublic = decidirOmniPagante35s0612({
    modo: 'public',
    casaExata: false,
    paganteAtivo: true,
    segundosAlvo: args.segundosAlvo,
    aspecto: args.aspecto,
    ehStandard: args.ehStandard,
    estrelaAtiva: args.estrelaAtiva,
    modoVoz: args.modoVoz,
  })
  return {
    versao: OMNI_PAGANTE_35S_0612_VERSAO,
    chave: modo,
    chave_casa: OMNI_MULTIBLOCO_0612,
    evento_medicao: OMNI_PAGANTE_35S_EVENTO,
    plano_servidor: args.planoServidor,
    pagante_ativo_servidor: args.paganteAtivo,
    travas: {
      duracao_17_35: args.segundosAlvo >= OMNI_PAGANTE_35S_MIN_SEGUNDOS && args.segundosAlvo <= OMNI_PAGANTE_35S_MAX_SEGUNDOS,
      aspecto_9_16: args.aspecto === '9:16',
      standard_sem_estrela: args.ehStandard && !args.estrelaAtiva,
      narrador: args.modoVoz === 'narrador',
    },
    decisao_atual: decisaoAtual,
    simulacao_pagante_em_public: simulacaoPagantePublic,
    creditos_atuais: args.creditos,
    motor_selo_esperado: 'Gemini Omni Flash 1.2',
    ...(Array.isArray(args.blocosSegundos) ? { blocos_segundos: [...args.blocosSegundos] } : {}),
    ...(typeof args.custoPrevistoUsd === 'number' ? { custo_previsto_usd: args.custoPrevistoUsd } : {}),
  }
}

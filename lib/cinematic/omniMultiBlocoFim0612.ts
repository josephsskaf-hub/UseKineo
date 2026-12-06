// KINEO-OMNI-MULTIBLOCO-FIM-SEM-RECICLAR-0612 [CEO 06/12 13:20 · TESTE-60S-GEMINI-BLOCOS-0612 · DEFEITO 1]:
// No 1º teste de 60 s em 4 blocos Omni (4e1bd0b0), TIKTOK-61 esticou totalDuration para 61,5 s contra
// 59,36 s de imagem útil (4 × (15 - 0,10 - 0,06)), fazendo planCappedClipTimeline reciclar o Bloco 1
// (abertura noturna na rua) nos últimos ~2,5 s depois do desfecho diurno na praia.
//
// Regra (CEO 06/12 13:20):
//   · Em multi-bloco Omni (ehClaimOmniMultiBloco0612 === true), o filme termina no fim da filmagem útil
//     ou no fim da voz, O QUE VIER PRIMEIRO — nunca aplica TIKTOK-61 além dos blocos e nunca recicla o Bloco 1.
//   · Com OMNI_MULTIBLOCO_FIM_SEM_RECICLAR_0612 = false ou em qualquer outro motor (H3, Kling, Veo, Seedance,
//     Avatar, Kineo 1): comportamento 100% byte a byte igual a 2527cb72b (TIKTOK-61 preservado).
//
// Módulo PURO (sem banco, sem rede): 100% testável offline.

/** Chave própria do conserto do fim em multi-bloco Omni. `false` = 2527cb72b byte a byte. */
export const OMNI_MULTIBLOCO_FIM_SEM_RECICLAR_0612: boolean = true
export const OMNI_MULTIBLOCO_FIM_VERSAO = 'omni_multibloco_fim_sem_reciclar_0612_v1'

const floor3 = (v: number): number => Math.floor(v * 1000 + 1e-6) / 1000
const round3 = (v: number): number => Math.round(v * 1000) / 1000

/**
 * Soma exata da imagem útil dos N blocos no buildCreatomateSource (mesma fórmula de
 * planCappedClipTimeline: cada clipe rende max(0.5, floor3(s - trimStart - overlap))).
 */
export function duracaoUtilFilmagemOmni0612(
  clipSeconds: readonly number[] | null | undefined,
  trimStart = 0.1,
  overlap = 0.06,
): number | null {
  if (!Array.isArray(clipSeconds) || clipSeconds.length === 0) return null
  let soma = 0
  for (const s of clipSeconds) {
    if (typeof s !== 'number' || !Number.isFinite(s) || s <= 0.5 || s > 30) return null
    soma += Math.max(0.5, floor3(s - Math.max(0, trimStart) - Math.max(0, overlap)))
  }
  return round3(soma)
}

export interface ResultadoFimOmniMultiBloco0612 {
  versao: string
  totalDuration: number
  bloqueiaTikTok61: boolean
  naoReciclar: boolean
  cortouNaFilmagem: boolean
  utilSegundos: number | null
}

/**
 * Aplica a regra "fim da filmagem útil ou da voz, o que vier primeiro, sem reciclar clipe"
 * exclusivamente para filmes multi-bloco Omni com a chave ligada.
 */
export function limitarFimOmniMultiBloco0612(args: {
  ativo?: boolean
  omniMultiBloco: boolean
  totalDuration: number
  clipSeconds: readonly number[] | null | undefined
  trimStart?: number
  overlap?: number
}): ResultadoFimOmniMultiBloco0612 {
  const ativo = args.ativo ?? OMNI_MULTIBLOCO_FIM_SEM_RECICLAR_0612
  if (!ativo || args.omniMultiBloco !== true) {
    return {
      versao: OMNI_MULTIBLOCO_FIM_VERSAO,
      totalDuration: args.totalDuration,
      bloqueiaTikTok61: false,
      naoReciclar: false,
      cortouNaFilmagem: false,
      utilSegundos: null,
    }
  }
  const util = duracaoUtilFilmagemOmni0612(args.clipSeconds, args.trimStart ?? 0.1, args.overlap ?? 0.06)
  if (util !== null && util > 0 && args.totalDuration > util) {
    return {
      versao: OMNI_MULTIBLOCO_FIM_VERSAO,
      totalDuration: util,
      bloqueiaTikTok61: true,
      naoReciclar: true,
      cortouNaFilmagem: true,
      utilSegundos: util,
    }
  }
  return {
    versao: OMNI_MULTIBLOCO_FIM_VERSAO,
    totalDuration: args.totalDuration,
    bloqueiaTikTok61: true,
    naoReciclar: true,
    cortouNaFilmagem: false,
    utilSegundos: util,
  }
}

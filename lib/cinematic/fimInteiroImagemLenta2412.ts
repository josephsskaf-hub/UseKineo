// KINEO-FIM-INTEIRO-IMAGEM-LENTA-2412 — no filme Gemini em blocos a montagem termina na última imagem (limitarFimOmniMultiBloco0612). A voz
// medida que passa dela é refeita até 1,25 vez mais rápida (KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912); quando nem assim cabe, o fim da fala sumia.
// Desde o conserto de 11/12 é o único caso de corte que sobrou: roteiro lido ao pé da letra, longo demais para a duração pedida.
//
// Regra: a voz manda. Se ela ainda passa da imagem útil, os blocos tocam um pouco mais devagar (`speed` do elemento de vídeo do Creatomate,
// documentado em creatomate.com/llms/media.md: 50 a 200 %) até cobrir a fala mais um respiro. Piso de 80 %. Nenhum bloco volta, nenhuma palavra
// sai e nada novo é gerado. Quando a voz cabe, ou fora do filme em blocos: o mesmo objeto de antes. Módulo puro.

import { VELOCIDADE_DA_CAUDA_2612 } from '@/lib/cinematic/ordemDoFim2612'

export type ModoFimInteiro2412 = 'off' | 'public'
/** 'off' = a montagem de antes, byte a byte (o filme termina na última imagem). */
export const FIM_INTEIRO_IMAGEM_LENTA_2412: ModoFimInteiro2412 = 'public'
export const FIM_INTEIRO_IMAGEM_LENTA_2412_VERSAO = 'fim_inteiro_imagem_lenta_2412_v1'
export const EVENTO_FIM_INTEIRO_2412 = 'multiblock_image_slowed'
/** A imagem nunca toca abaixo desta velocidade. */
export const VELOCIDADE_MINIMA_2412 = 0.8
/** Imagem depois da última palavra. */
export const RESPIRO_2412 = 0.3

const floor3 = (v: number): number => Math.floor(v * 1000 + 1e-6) / 1000

export interface ImagemLenta2412 {
  versao: string
  /** 1 = velocidade normal (nada muda). */
  velocidade: number
  /** Comprimento de cada bloco na linha do tempo já mais lenta; é o que o planejador recebe. */
  clipSeconds: number[]
  totalDuration: number
  /** KINEO-ORDEM-DO-FIM-2612 — segundos ganhos na câmera lenta do último bloco. */
  caudaLenta?: number
  /** false = nem na velocidade mínima a imagem cobre a fala inteira. */
  cobreTudo: boolean
}

/**
 * `vozSegundos` = o fim da fala na linha do tempo. O bloco de `s` segundos, a partir de `trimStart`, rende (s − trimStart) / velocidade na tela;
 * a sobreposição entre blocos sai desse total, então o último quadro pedido nunca passa do fim do arquivo.
 */
export function imagemLentaParaOFim2412(args: {
  modo?: ModoFimInteiro2412
  omniMultiBloco: boolean
  vozSegundos: number
  clipSeconds: readonly number[] | null | undefined
  trimStart?: number
  overlap?: number
  /** Imagem depois da voz; sem ele, o de sempre. KINEO-FOLGA-NO-FIM-2612 manda 0 quando a folga já está em `vozSegundos`. */
  respiro?: number
  /** KINEO-FOLGA-NO-FIM-2612 — a imagem não toca acima disto, mesmo que a voz já caiba: é o que mantém cada bloco entrando na fala dele. */
  velocidadeMaxima?: number
  /** KINEO-ORDEM-DO-FIM-2612 — nem a 80 % a imagem cobre a voz: o último bloco ganha tempo em câmera lenta, até 50 %; sem ele, o filme acaba na última imagem. */
  caudaLenta?: boolean
}): ImagemLenta2412 | null {
  if ((args.modo ?? FIM_INTEIRO_IMAGEM_LENTA_2412) !== 'public' || args.omniMultiBloco !== true) return null
  const clips = args.clipSeconds
  const voz = args.vozSegundos
  if (!Array.isArray(clips) || clips.length === 0 || !clips.every((s) => typeof s === 'number' && Number.isFinite(s) && s > 0.5 && s <= 30)) return null
  if (!Number.isFinite(voz) || voz <= 0) return null
  const trim = Math.max(0, args.trimStart ?? 0.1)
  const overlap = Math.max(0, args.overlap ?? 0.06)
  const filmado = clips.reduce((soma, s) => soma + (s - trim), 0)
  const naTela = (velocidade: number) => clips.map((s) => floor3((s - trim) / velocidade + trim))
  const util = (lista: readonly number[]) => floor3(lista.reduce((soma, s) => soma + Math.max(0.5, floor3(s - trim - overlap)), 0))
  const maxima = args.velocidadeMaxima ?? 1
  if (voz <= util(clips) && !(maxima < 1)) return null // a voz cabe
  const alvo = voz + (args.respiro ?? RESPIRO_2412)
  // milésimo para baixo: o Creatomate recebe a porcentagem com uma casa
  const velocidade = Math.max(VELOCIDADE_MINIMA_2412, Math.min(maxima, Math.floor((filmado / (alvo + clips.length * overlap)) * 1000) / 1000))
  let clipSeconds = naTela(velocidade)
  let cobre = util(clipSeconds), velocidadeFinal = velocidade, cauda = 0
  if (args.caudaLenta === true && cobre < alvo) {
    const deUmaVez = Math.floor((filmado / (alvo + clips.length * overlap)) * 1000) / 1000 // falta tão pouco que um dedo a menos em tudo resolve, sem uma migalha de câmera lenta no fim
    const ultimo = clips[clips.length - 1], maximo = (ultimo - trim) / VELOCIDADE_DA_CAUDA_2612 - (ultimo - trim) / velocidade
    if (deUmaVez >= VELOCIDADE_MINIMA_2412 - 0.01 || alvo - cobre > maximo) { // ou voz muito além (áudio da própria pessoa): todos os blocos abaixo de 80 %, nunca abaixo de 50 %
      velocidadeFinal = Math.max(VELOCIDADE_DA_CAUDA_2612, deUmaVez)
      clipSeconds = naTela(velocidadeFinal)
    } else {
      cauda = Math.ceil((alvo - cobre) * 1000) / 1000
      clipSeconds = clipSeconds.map((s, i) => (i === clips.length - 1 ? Math.round((s + cauda) * 1000) / 1000 : s))
    }
    cobre = util(clipSeconds)
  }
  return {
    versao: FIM_INTEIRO_IMAGEM_LENTA_2412_VERSAO,
    velocidade: velocidadeFinal,
    clipSeconds,
    ...(cauda > 0 ? { caudaLenta: cauda } : {}),
    totalDuration: Math.min(floor3(alvo), cobre),
    cobreTudo: cobre >= voz,
  }
}

/** Lê a velocidade aplicada numa montagem pronta (para o evento da rota). null = imagem na velocidade normal. */
export function velocidadeDaMontagem2412(source: unknown): number | null {
  const elements = (source as { elements?: unknown } | null)?.elements
  if (!Array.isArray(elements)) return null
  for (const e of elements) {
    const speed = (e as { type?: unknown; speed?: unknown } | null)
    if (speed?.type === 'video' && typeof speed.speed === 'string') return Number.parseFloat(speed.speed) / 100
  }
  return null
}

/** KINEO-ORDEM-DO-FIM-2612 — segundos de tela em câmera lenta (50 %) numa montagem pronta, para o evento. */
export function segundosEmCameraLenta2612(source: unknown): number {
  const elements = (source as { elements?: unknown } | null)?.elements
  if (!Array.isArray(elements)) return 0
  return Math.round(elements.reduce((t: number, e) => { const v = e as { type?: unknown; speed?: unknown; duration?: unknown } | null; return v?.type === 'video' && v.speed === '50%' && typeof v.duration === 'number' ? t + v.duration : t }, 0) * 100) / 100
}

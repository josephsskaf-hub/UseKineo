// KINEO-OMNI-16X9-PORTA-0612 [Missão 10x · Item 7a · 06/12]:
// Fecha dois vazamentos diretos para h3_max_turbo mapeados em docs/semana-3/MAPA-H3-E-OMNI-MULTIBLOCO-0612.md:
//   (1) Filmes de 15 s em 16:9 (o schema do Gemini Omni Flash v1.2 aceita '9:16' e '16:9', trialOmni0212.ts:10,
//       mas portaDoFilme15s0212 exigia estritamente '9:16');
//   (2) Falas medidas entre 15,6 s e 30 s (vazamento #1: 15,6-16,4 s arredondando para 16 s + 0512-1846 17 s +
//       0512-1029 19 s) que estouravam K4_TETO_MEDIDO_SEGUNDOS (15,5 s) e caíam no H3 em vez de ir a 2 blocos Omni.
// Módulo PURO (sem rede, sem banco, sem lista de contas). Chaves nascem em 'internal' (OFF = origin/main byte a byte).
import { GEMINI_OMNI_REF_MODEL_0212, GEMINI_OMNI_I2V_MODEL, GEMINI_OMNI_T2V_MODEL } from '@/lib/cinematic/trialOmni0212'
import {
  OMNI_MULTIBLOCO_0612,
  duracoesDosBlocosOmni0612,
  omniMultiBlocoLigado,
  type ModoOmniMultiBloco0612,
} from '@/lib/cinematic/omniMultiBloco0612'
import { segundosComMargemCompose0612 } from '@/lib/cinematic/omniMultiBlocoRota0612'

export type ModoOmni16x9_0612 = 'off' | 'internal' | 'public'
/** 'off' = origin/main byte a byte · 'internal' = só casa exata · 'public' = clientes (decisão CEO + prova paga). */
export const OMNI_16X9_PORTA15S_0612: ModoOmni16x9_0612 = 'internal'
export const OMNI_16X9_PORTA15S_0612_VERSAO = 'omni_16x9_porta15s_0612_v1'

/** Teto medido do bloco único de 15 s (espelho de K4_TETO_MEDIDO_SEGUNDOS em lib/kling4TrialScript.ts). */
export const TETO_BLOCO_UNICO_OMNI_S = 15.5
export const TETO_DESVIO_DOIS_BLOCOS_S = 30

export function omni16x9Ligado0612(modo: ModoOmni16x9_0612 = OMNI_16X9_PORTA15S_0612, casaExata = false): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata === true)
}

/** Retorna '9:16' sempre; '16:9' só com a chave ligada; demais aspectos (1:1, 4:5) sempre null. */
export function aspectoSuportadoNoOmni0612(
  aspecto: string | null | undefined,
  modo: ModoOmni16x9_0612 = OMNI_16X9_PORTA15S_0612,
  casaExata = false,
): '9:16' | '16:9' | null {
  if (aspecto === '9:16') return '9:16'
  if (aspecto === '16:9' && omni16x9Ligado0612(modo, casaExata)) return '16:9'
  return null
}

export interface PedidoOmni15s16x9 {
  versao: string
  model: string
  entrada: {
    prompt: string
    duration: 15
    resolution: '720p'
    aspect_ratio: '16:9'
    image_urls?: string[]
    image_url?: string
  }
}

/** Monta o payload Gemini Omni v1.2 de 15 s em 16:9 (ref/i2v/t2v). OFF ou fora da casa = null. */
export function montarPedidoOmni15s16x9_0612(args: {
  modo?: ModoOmni16x9_0612
  casaExata: boolean
  aspecto: string
  tiros: ReadonlyArray<{ prompt: string; duration: number }>
  referencias?: ReadonlyArray<{ url: string; tipo?: 'humano' | 'animal' | 'criatura'; nome?: string }>
  stillInicialUrl?: string | null
}): PedidoOmni15s16x9 | null {
  const modo = args.modo ?? OMNI_16X9_PORTA15S_0612
  if (aspectoSuportadoNoOmni0612(args.aspecto, modo, args.casaExata) !== '16:9') return null
  if (!Array.isArray(args.tiros) || args.tiros.length < 1 || args.tiros.length > 6) return null
  let total = 0
  const linhas: string[] = []
  for (let i = 0; i < args.tiros.length; i++) {
    const t = args.tiros[i]
    const p = typeof t?.prompt === 'string' ? t.prompt.replace(/\s+/g, ' ').trim() : ''
    if (!Number.isInteger(t?.duration) || t.duration < 1 || !p) return null
    linhas.push(`${total}-${total + t.duration} s (shot ${i + 1}, hard cut): ${p}`)
    total += t.duration
  }
  if (total !== 15) return null

  const refs = (args.referencias ?? []).filter((r) => typeof r?.url === 'string' && /^https:\/\/\S+$/.test(r.url.trim()))
  const still = typeof args.stillInicialUrl === 'string' && /^https:\/\/\S+$/.test(args.stillInicialUrl.trim()) ? args.stillInicialUrl.trim() : null

  const cabecaPartes = [
    `15-second widescreen 16:9 film, ${args.tiros.length} shot${args.tiros.length === 1 ? '' : 's'} with hard cuts. Camera upright, level horizontal horizon.`,
  ]
  if (refs.length > 0) {
    const descRefs = refs.map((r, idx) => {
      const ord = idx === 0 ? 'first' : idx === 1 ? 'second' : `#${idx + 1}`
      const ser = r.tipo === 'animal' ? 'animal' : r.tipo === 'criatura' ? 'character' : 'person'
      const nome = r.nome ? ` (${r.nome.replace(/\s+/g, ' ').trim()})` : ''
      return `the ${ser} in the ${ord} reference image${nome}`
    })
    cabecaPartes.push(`REFERENCES: ${descRefs.join(' and ')}; keep each appearance consistent across every shot.`)
  } else if (still) {
    cabecaPartes.push('The provided image is the first frame of shot 1.')
  }
  const prompt = [cabecaPartes.join(' '), ...linhas].join('\n')
  if (prompt.length > 20_000) return null

  if (refs.length > 0) {
    return {
      versao: OMNI_16X9_PORTA15S_0612_VERSAO,
      model: GEMINI_OMNI_REF_MODEL_0212,
      entrada: { prompt, image_urls: refs.map((r) => r.url.trim()), duration: 15, resolution: '720p', aspect_ratio: '16:9' },
    }
  }
  if (still) {
    return {
      versao: OMNI_16X9_PORTA15S_0612_VERSAO,
      model: GEMINI_OMNI_I2V_MODEL,
      entrada: { prompt, image_url: still, duration: 15, resolution: '720p', aspect_ratio: '16:9' },
    }
  }
  return {
    versao: OMNI_16X9_PORTA15S_0612_VERSAO,
    model: GEMINI_OMNI_T2V_MODEL,
    entrada: { prompt, duration: 15, resolution: '720p', aspect_ratio: '16:9' },
  }
}

export type DecisaoDesvioFalaLonga0612 =
  | { acao: 'caminho_atual' }
  | { acao: 'omni_multibloco'; segundosFala: number; segundosAlvo: number; blocos: number[]; aspecto: '9:16' | '16:9' }

/**
 * Quando a fala medida passa de 15,5 s até 30 s (vazamentos de 16 s e 17–30 s que hoje caem em H3),
 * decide encaminhar ao Gemini Omni em 2 blocos exatos com margem de 0,16 s/bloco para /api/compose.
 * OFF ou fora da casa ou <= 15,5 s ou aspecto fora de 9:16/16:9 = 'caminho_atual' (byte a byte).
 */
export function redirecionarFalaLongaParaMultiBloco0612(args: {
  modo?: ModoOmniMultiBloco0612
  casaExata: boolean
  segundosFala: number
  aspecto?: string | null
}): DecisaoDesvioFalaLonga0612 {
  const modo = args.modo ?? OMNI_MULTIBLOCO_0612
  if (!omniMultiBlocoLigado(modo, args.casaExata)) return { acao: 'caminho_atual' }
  const aspecto: '9:16' | '16:9' | null = !args.aspecto || args.aspecto === '9:16' ? '9:16' : args.aspecto === '16:9' ? '16:9' : null
  if (!aspecto) return { acao: 'caminho_atual' }
  const s = args.segundosFala
  if (typeof s !== 'number' || !Number.isFinite(s) || s <= TETO_BLOCO_UNICO_OMNI_S || s > TETO_DESVIO_DOIS_BLOCOS_S) {
    return { acao: 'caminho_atual' }
  }
  const segundosAlvo = segundosComMargemCompose0612(s)
  const blocos = duracoesDosBlocosOmni0612(segundosAlvo)
  if (!blocos) return { acao: 'caminho_atual' }
  return { acao: 'omni_multibloco', segundosFala: s, segundosAlvo, blocos, aspecto }
}

// KINEO-OMNI-MULTIBLOCO-ROTA-0612 [Missão 10x · Item 8 · 06/12]:
// Ponte pura entre lib/cinematic/omniMultiBloco0612.ts, o ensaio dry_run:true de /api/generate-video-cinematic
// e o contrato ComposeInputs de /api/compose (buildCreatomateSource).
// Chave OMNI_MULTIBLOCO_0612 segue em 'internal': fora de 'internal'+casaExata (ou em 'off', ou duração <= 15 s)
// devolve null — origin/main byte a byte, sem gasto, sem tocar preço ou despacho pago.
import { comHoraNosPlanos2712 } from './horaDoDia2712' // KINEO-HORA-DO-DIA-2712
import { comTextoDaCamera2612 } from './planoDoGemini2612' // KINEO-PLANO-DO-GEMINI-2612
import type { VozMedidaDoLongo2612 } from './corteNaFalaLongo2612' // CORTE-NA-FALA-LONGO-2612
import {
  OMNI_MULTIBLOCO_0612,
  OMNI_MULTIBLOCO_0612_VERSAO,
  montarBlocosOmni0612,
  type CenaParaBlocoOmni0612,
  type ModoOmniMultiBloco0612,
  type PlanoOmniMultiBloco0612,
  type ReferenciaOmni0612,
  type CartoonCast,
} from '@/lib/cinematic/omniMultiBloco0612'

export { OMNI_MULTIBLOCO_0612, OMNI_MULTIBLOCO_0612_VERSAO }

/** Perda real por clipe em lib/compose.ts (CLIP_TRIM_START=0.10 + CLIP_GAP_OVERLAP=0.06 = 0,16 s/bloco). */
export const OMNI_PERDA_POR_BLOCO_COMPOSE_S = 0.16

/** Imagem útil real (s) de uma sequência de blocos no buildCreatomateSource sem reciclar o bloco 1 no fim. */
export function tempoUtilComposeOmni0612(blocos: readonly number[]): number {
  const soma = blocos.reduce((a, b) => a + b, 0)
  return Math.round(Math.max(0, soma - OMNI_PERDA_POR_BLOCO_COMPOSE_S * blocos.length) * 100) / 100
}

/** Duração alvo (s, teto 60) com margem de 0,16 s/bloco para evitar flash de reciclagem do bloco 1 no fim do áudio. */
export function segundosComMargemCompose0612(audioSegundos: number): number {
  if (typeof audioSegundos !== 'number' || !Number.isFinite(audioSegundos) || audioSegundos <= 0) return 0
  const blocosEst = Math.max(1, Math.ceil(audioSegundos / 15))
  return Math.min(60, Math.ceil(audioSegundos + OMNI_PERDA_POR_BLOCO_COMPOSE_S * blocosEst))
}

export interface ContratoComposeOmni0612 {
  versao: string
  quality: 'cinematic_ai'
  duration: number
  aspect: '9:16' | '16:9'
  clipSeconds: number[]
  tempoUtilSegundos: number
  voiceoverScript: string
  kling4TrialEngine: null
  seedanceShortFilm: false
  audioNativoDosClipes: 'muted'
  blocosQtd: number
}

export interface ComposeInputsOmni0612 extends ContratoComposeOmni0612 {
  clipUrls: string[]
  voiceoverUrl: string
  sceneCaptions: string[]
  realAudioDuration: number
}

export interface EnsaioOmniMultiBloco0612 {
  versao: string
  modo: ModoOmniMultiBloco0612
  total_segundos: number
  aspect_ratio: '9:16' | '16:9'
  blocos_qtd: number
  blocos_segundos: number[]
  custo: PlanoOmniMultiBloco0612['custo']
  costura: PlanoOmniMultiBloco0612['costura']
  compose_preview: ContratoComposeOmni0612
  /** CORTE-NA-FALA-LONGO-2612 — presente quando os cortes abaixo vieram da voz medida. */
  corte_na_fala_2612?: PlanoOmniMultiBloco0612['corteNaFala2612']
  /** PARTE-DO-AUTOR-2612 — só no roteiro marcado: quantas partes o autor escreveu e quantas têm plano. */
  partes_do_autor_2612?: PlanoOmniMultiBloco0612['partesDoAutor2612']
  blocos: Array<{
    indice: number
    model: string
    duration: number
    aspect_ratio: '9:16' | '16:9'
    cenas_indices: number[]
    planos_curtos: PlanoOmniMultiBloco0612['blocos'][number]['planosCurtos']
    prompt_chars: number
    prompt_completo?: string
    indices_folhas_2812?: number[]
    tem_referencia: boolean
  }>
}

/** Contrato puro de montagem no /api/compose (buildCreatomateSource): clipes em sequência com volume 0%, voz única e legenda única. */
export function contratoComposeOmniMultiBloco0612(plano: PlanoOmniMultiBloco0612): ContratoComposeOmni0612 {
  const clipSeconds = plano.blocos.map((b) => b.duration)
  return {
    versao: OMNI_MULTIBLOCO_0612_VERSAO,
    quality: 'cinematic_ai',
    duration: plano.totalSegundos,
    aspect: plano.aspectRatio,
    clipSeconds,
    tempoUtilSegundos: tempoUtilComposeOmni0612(clipSeconds),
    voiceoverScript: plano.costura.narracaoCompleta,
    kling4TrialEngine: null,
    seedanceShortFilm: false,
    audioNativoDosClipes: 'muted',
    blocosQtd: plano.blocos.length,
  }
}

/** Preenche os URLs dos N blocos prontos e o MP3 único da narração para passar direto ao buildCreatomateSource. */
export function montagemComposeOmniMultiBloco0612(args: {
  plano: PlanoOmniMultiBloco0612
  clipUrls: readonly string[]
  voiceoverUrl: string
  realAudioDuration?: number
}): ComposeInputsOmni0612 | null {
  const { plano, clipUrls, voiceoverUrl, realAudioDuration } = args
  if (!Array.isArray(clipUrls) || clipUrls.length !== plano.blocos.length) return null
  if (!clipUrls.every((u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))) return null
  if (typeof voiceoverUrl !== 'string' || !/^https?:\/\//i.test(voiceoverUrl.trim())) return null
  const base = contratoComposeOmniMultiBloco0612(plano)
  return {
    ...base,
    clipUrls: clipUrls.map((u) => u.trim()),
    voiceoverUrl: voiceoverUrl.trim(),
    sceneCaptions: plano.blocos.map((b) => b.narracaoDoBloco),
    realAudioDuration:
      typeof realAudioDuration === 'number' && Number.isFinite(realAudioDuration) && realAudioDuration > 0
        ? realAudioDuration
        : plano.totalSegundos,
  }
}

/** Prévia sem gasto para dry_run:true em /api/generate-video-cinematic. Retorna null quando desligada, fora da casa ou fora de 16..60 s. */
export function montarEnsaioOmniMultiBloco0612(args: {
  modo?: ModoOmniMultiBloco0612
  casaExata: boolean
  segundosAlvo: number
  aspecto?: string | null
  cenas: readonly CenaParaBlocoOmni0612[]
  narracaoCompleta: string
  estiloVisual?: string | null
  referencias?: readonly ReferenciaOmni0612[]
  cartoon?: CartoonCast
  guias0812?: boolean
  relatorioComoCliente?: boolean // Autoriza a leitura no ensaio sem interferir nas guias do despacho.
  manualShots?: boolean // KINEO-PLANO-POR-PARTE-2412 — como no envio
  /** CORTE-NA-FALA-LONGO-2612 — a régua e a voz do envio: o ensaio mostra os mesmos cortes que o pedido real teria. */
  palavrasPorSegundo?: number | null
  vozMedida?: VozMedidaDoLongo2612 | null
}): EnsaioOmniMultiBloco0612 | null {
  const modo = args.modo ?? OMNI_MULTIBLOCO_0612
  const guias0812 = args.guias0812 === true
  const plano = montarBlocosOmni0612({
    modo,
    casaExata: args.casaExata,
    segundosAlvo: args.segundosAlvo,
    aspecto: args.aspecto,
    cenas: args.cenas,
    narracaoCompleta: args.narracaoCompleta,
    estiloVisual: args.estiloVisual,
    referencias: args.referencias,
    cartoon: args.cartoon,
    guias0812,
    ...(args.manualShots === undefined ? {} : { manualShots: args.manualShots }),
    palavrasPorSegundo: args.palavrasPorSegundo ?? null, vozMedida: args.vozMedida ?? null, // CORTE-NA-FALA-LONGO-2612
  })
  if (!plano) return null
  return {
    versao: plano.versao,
    modo,
    total_segundos: plano.totalSegundos,
    aspect_ratio: plano.aspectRatio,
    blocos_qtd: plano.blocos.length,
    blocos_segundos: plano.blocos.map((b) => b.duration),
    custo: plano.custo,
    costura: plano.costura,
    compose_preview: contratoComposeOmniMultiBloco0612(plano),
    ...(plano.corteNaFala2612 ? { corte_na_fala_2612: plano.corteNaFala2612 } : {}), // CORTE-NA-FALA-LONGO-2612
    ...(plano.partesDoAutor2612 ? { partes_do_autor_2612: plano.partesDoAutor2612 } : {}), // PARTE-DO-AUTOR-2612
    blocos: plano.blocos.map((b) => ({
      indice: b.indice,
      model: b.model,
      duration: b.duration,
      aspect_ratio: b.aspectRatio,
      cenas_indices: b.cenasIndices,
      planos_curtos: b.trocas2612 ? b.planosCurtos.map((p, i) => ({ ...p, prompt: b.trocas2612!.find((t) => t.plano === i)?.para ?? p.prompt })) : b.planosCurtos, // KINEO-PLANO-DO-GEMINI-2612 — o que a câmera recebe
      ...(b.etiquetasDaHora2712 ? { hora_de_cada_plano: b.etiquetasDaHora2712 } : {}), // KINEO-HORA-DO-DIA-2712 — no fim da linha de cada plano
      prompt_chars: typeof b.input.prompt === 'string' ? comHoraNosPlanos2712(comTextoDaCamera2612(b.input.prompt, b.trocas2612), b.etiquetasDaHora2712).length : 0,
      ...((args.relatorioComoCliente === true || (guias0812 && args.casaExata === true)) && typeof b.input.prompt === 'string' ? { prompt_completo: comHoraNosPlanos2712(comTextoDaCamera2612(b.input.prompt, b.trocas2612), b.etiquetasDaHora2712) } : {}),
      tem_referencia: Array.isArray(b.input.image_urls) && b.input.image_urls.length > 0,
      ...(args.cenas.some((c) => c.semFoto2812?.length) ? { indices_folhas_2812: (args.referencias ?? []).flatMap((r, i) =>
        Array.isArray(b.input.image_urls) && b.input.image_urls.includes(r.url) ? [i] : []) } : {}),
    })),
  }
}

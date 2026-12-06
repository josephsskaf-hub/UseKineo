// KINEO-OMNI-MULTIBLOCO-0612 [Missão 10x · CEO 06/12: levar filmes de 17-31 s e 35/60 s para o Gemini Omni Flash 1.2 em blocos de até 15 s,
// atrás de chave 'internal', com costura visual contínua, voz única e legenda única no /api/compose].
//
// Módulo PURO (sem banco, sem rede, sem lista de contas): a rota decide `casaExata` e passa o booleano.
// Chave desligada ('off') ou fora do escopo ('internal' sem casaExata) = retorna null (origin/main 0982cde96 byte a byte).
// Schema conferido na fal em 02/12 (lib/cinematic/trialOmni0212.ts:11-13):
//   · duration inteiro 3..15 s por bloco
//   · aspect_ratio '9:16' | '16:9'
//   · resolution '720p' → US$ 0,0819/s nos 3 endpoints v1.2 (reference-to-video, image-to-video, text-to-video)
import { GEMINI_OMNI_REF_MODEL_0212, GEMINI_OMNI_I2V_MODEL, GEMINI_OMNI_T2V_MODEL } from '@/lib/cinematic/trialOmni0212'

export type ModoOmniMultiBloco0612 = 'off' | 'internal' | 'public'
/** 'off' = origin/main byte a byte · 'internal' = só conta da casa exata (padrão de nascimento) · 'public' = clientes (decisão CEO + dono). */
export const OMNI_MULTIBLOCO_0612: ModoOmniMultiBloco0612 = 'internal'
export const OMNI_MULTIBLOCO_0612_VERSAO = 'omni_multibloco_0612_v1'

export const OMNI_BLOCO_MIN_SEGUNDOS = 3
export const OMNI_BLOCO_MAX_SEGUNDOS = 15
export const OMNI_MULTIBLOCO_MIN_TOTAL = 16
export const OMNI_MULTIBLOCO_MAX_TOTAL = 60
export const OMNI_PROMPT_MAX_CHARS = 20_000
export const OMNI_SHOT_MAX_CODEPOINTS = 512

/** Tarifa publicada do Gemini Omni Flash 1.2 a 720p (lib/cinematic/geminiNaEsteira2511.ts:31). */
export const OMNI_USD_POR_SEGUNDO_720P = 0.0819
/** Provisão não-vídeo padrão da casa: Creatomate + OpenAI script/TTS/Whisper (lib/kling4PaidPricing.ts:6). */
export const OMNI_CUSTO_NAO_VIDEO_USD = 0.33
/** Custo real de 1 folha FLUX dev reutilizada em todos os blocos (lib/cinematic/criticoStill.ts:29). */
export const OMNI_CUSTO_FOLHA_FLUX_USD = 0.015
/** Referência de créditos para 60 s no Gemini Omni decidida pelo dono (ainda fora do ar). */
export const OMNI_CREDITOS_60S_DONO = 80
/** Receita líquida aproximada por crédito no plano Creator mensal ($19 / 150 cr após Stripe). */
export const OMNI_RECEITA_LIQ_CREATOR_POR_CREDITO_USD = 0.121

export function omniMultiBlocoLigado(modo: ModoOmniMultiBloco0612 = OMNI_MULTIBLOCO_0612, casaExata = false): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata === true)
}

/**
 * Divide `segundosAlvo` (16..60 s) no menor número de blocos de 3..15 s possível, com durações equilibradas:
 *   · 16..30 s → 2 blocos (ex.: 17 → [9, 8], 18 → [9, 9], 19 → [10, 9], 30 → [15, 15])
 *   · 31..45 s → 3 blocos (ex.: 35 → [12, 12, 11], 45 → [15, 15, 15])
 *   · 46..60 s → 4 blocos (ex.: 54 → [14, 14, 13, 13], 60 → [15, 15, 15, 15])
 * Fora de 16..60 s ou inválido → null.
 */
export function duracoesDosBlocosOmni0612(segundosAlvo: number): number[] | null {
  if (typeof segundosAlvo !== 'number' || !Number.isFinite(segundosAlvo)) return null
  const total = Math.ceil(segundosAlvo - 1e-9)
  if (total < OMNI_MULTIBLOCO_MIN_TOTAL || total > OMNI_MULTIBLOCO_MAX_TOTAL) return null
  const blocos = Math.ceil(total / OMNI_BLOCO_MAX_SEGUNDOS)
  const base = Math.floor(total / blocos)
  const resto = total % blocos
  const out = Array.from({ length: blocos }, (_, i) => base + (i < resto ? 1 : 0))
  if (out.some((d) => d < OMNI_BLOCO_MIN_SEGUNDOS || d > OMNI_BLOCO_MAX_SEGUNDOS)) return null
  return out
}

export interface CustoOmniMultiBloco0612 {
  totalSegundos: number
  blocos: number[]
  videoUsd: number
  folhaUsd: number
  naoVideoUsd: number
  totalUsd: number
  creditosEscalaDono80: number
  receitaCreatorMensalUsd: number
  margemCreatorMensalPct: number
}

const arred4 = (n: number) => Math.round(n * 10_000) / 10_000
const arred2 = (n: number) => Math.round(n * 100) / 100

export function custoOmniMultiBloco0612(segundosAlvo: number, opts?: { comFolha?: boolean }): CustoOmniMultiBloco0612 | null {
  const blocos = duracoesDosBlocosOmni0612(segundosAlvo)
  if (!blocos) return null
  const totalSegundos = blocos.reduce((a, b) => a + b, 0)
  const videoUsd = arred4(totalSegundos * OMNI_USD_POR_SEGUNDO_720P)
  const folhaUsd = opts?.comFolha === false ? 0 : OMNI_CUSTO_FOLHA_FLUX_USD
  const naoVideoUsd = OMNI_CUSTO_NAO_VIDEO_USD
  const totalUsd = arred4(videoUsd + folhaUsd + naoVideoUsd)
  const creditosEscalaDono80 = Math.ceil(OMNI_CREDITOS_60S_DONO * (totalSegundos / 60))
  const receitaCreatorMensalUsd = arred2(creditosEscalaDono80 * OMNI_RECEITA_LIQ_CREATOR_POR_CREDITO_USD)
  const margemCreatorMensalPct = receitaCreatorMensalUsd > 0 ? Math.round(((receitaCreatorMensalUsd - totalUsd) / receitaCreatorMensalUsd) * 100) : 0
  return { totalSegundos, blocos, videoUsd, folhaUsd, naoVideoUsd, totalUsd, creditosEscalaDono80, receitaCreatorMensalUsd, margemCreatorMensalPct }
}

export interface CenaParaBlocoOmni0612 {
  prompt: string
  voiceover: string
  seconds?: number
  stillUrl?: string | null
}

export interface ReferenciaOmni0612 {
  url: string
  tipo?: 'humano' | 'animal' | 'criatura'
  descricao?: string
}

export interface PlanoCurtoDoBloco0612 {
  cenaIndice: number
  start: number
  end: number
  prompt: string
}

export interface BlocoOmni0612 {
  indice: number
  totalBlocos: number
  duration: number
  aspectRatio: '9:16' | '16:9'
  model: string
  input: Record<string, unknown>
  cenasIndices: number[]
  planosCurtos: PlanoCurtoDoBloco0612[]
  narracaoDoBloco: string
}

export interface PlanoOmniMultiBloco0612 {
  versao: string
  totalSegundos: number
  aspectRatio: '9:16' | '16:9'
  blocos: BlocoOmni0612[]
  costura: {
    vozUnica: true
    legendaUnica: true
    audioNativoDosClipes: 'muted'
    narracaoCompleta: string
    palavrasTotais: number
    duracaoTotalSegundos: number
    reutilizaMesmaFolha: boolean
    referenciasUrls: string[]
  }
  custo: CustoOmniMultiBloco0612
}

const limpaEspaco = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const palavras = (s: string) => limpaEspaco(s).split(/\s+/u).filter(Boolean)

function cortaNoTeto(texto: string, teto = OMNI_SHOT_MAX_CODEPOINTS): string {
  const limpo = limpaEspaco(texto)
  const cps = Array.from(limpo)
  if (cps.length <= teto) return limpo
  const corte = cps.slice(0, teto).join('')
  const fimFrase = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('! '), corte.lastIndexOf('? '))
  if (fimFrase >= Math.floor(teto * 0.55)) return corte.slice(0, fimFrase + 1).trim()
  const fimEspaco = corte.lastIndexOf(' ')
  return (fimEspaco >= Math.floor(teto * 0.6) ? corte.slice(0, fimEspaco) : corte).replace(/[,;:\s]+$/, '').trim()
}

function traduzirRefsNoTexto(texto: string, qtdRefs: number): string {
  let out = texto
  for (let i = 0; i < qtdRefs; i++) {
    out = out.replace(new RegExp(`@Image${i + 1}\\b`, 'g'), `<IMAGE_REF_${i}>`)
  }
  return out
}

function rotuloRef(ref: ReferenciaOmni0612, idx: number): string {
  const ord = idx === 0 ? 'first' : idx === 1 ? 'second' : `#${idx + 1}`
  const ser = ref.tipo === 'animal' ? 'animal' : ref.tipo === 'criatura' ? 'character' : 'person'
  const desc = limpaEspaco(ref.descricao)
  return `<IMAGE_REF_${idx}> is the ${ser} in the ${ord} reference image${desc ? ` (${cortaNoTeto(desc, 140)})` : ''}`
}

function resumoContextoAnterior(texto: string): string {
  const limpo = limpaEspaco(texto)
  const primeira = /^(.{12,}?[.!?])(?:\s|$)/.exec(limpo)?.[1] ?? limpo
  return cortaNoTeto(primeira, 160)
}

function timestampsInternos(pesos: readonly number[], duracaoBloco: number): Array<{ start: number; end: number }> {
  const n = pesos.length
  if (n === 1) return [{ start: 0, end: duracaoBloco }]
  const soma = pesos.reduce((a, b) => a + b, 0) || n
  const durs = pesos.map((w) => Math.max(1, Math.round((w / soma) * duracaoBloco)))
  let diff = duracaoBloco - durs.reduce((a, b) => a + b, 0)
  while (diff > 0) {
    let maior = 0
    for (let i = 1; i < n; i++) if (pesos[i] > pesos[maior]) maior = i
    durs[maior]++
    diff--
  }
  while (diff < 0) {
    let maior = -1
    for (let i = 0; i < n; i++) if (durs[i] > 1 && (maior < 0 || durs[i] > durs[maior])) maior = i
    if (maior < 0) break
    durs[maior]--
    diff++
  }
  let cursor = 0
  return durs.map((d, i) => {
    const start = cursor
    const end = i === n - 1 ? duracaoBloco : cursor + d
    cursor = end
    return { start, end }
  })
}

/**
 * Agrupa `cenas` em `blocos.length` fatias contíguas ordenadas pelo peso de fala/segundos,
 * garantindo que todas as cenas entrem em ordem e nenhum bloco fique vazio.
 */
function distribuirCenas(cenas: readonly CenaParaBlocoOmni0612[], duracoes: readonly number[]): Array<Array<{ indice: number; cena: CenaParaBlocoOmni0612; peso: number }>> {
  const nBlocos = duracoes.length
  const itens = cenas.map((cena, indice) => ({
    indice,
    cena,
    peso: typeof cena.seconds === 'number' && Number.isFinite(cena.seconds) && cena.seconds > 0
      ? cena.seconds
      : Math.max(1, palavras(cena.voiceover).length),
  }))
  if (itens.length < nBlocos) {
    const expandido = [...itens]
    while (expandido.length < nBlocos) {
      let idxMaior = 0
      for (let i = 1; i < expandido.length; i++) if (expandido[i].peso > expandido[idxMaior].peso) idxMaior = i
      const alvo = expandido[idxMaior]
      const metade = alvo.peso / 2
      const cont: typeof alvo = {
        indice: alvo.indice,
        peso: metade,
        cena: { ...alvo.cena, prompt: `Continuation of the same moment: ${limpaEspaco(alvo.cena.prompt)}`, voiceover: '' },
      }
      expandido[idxMaior] = { ...alvo, peso: metade }
      expandido.splice(idxMaior + 1, 0, cont)
    }
    return expandido.map((item) => [item])
  }
  const totalPeso = itens.reduce((a, b) => a + b.peso, 0)
  const totalDur = duracoes.reduce((a, b) => a + b, 0)
  const grupos: Array<Array<typeof itens[number]>> = []
  let pos = 0
  let acumAlvo = 0
  let acumPeso = 0
  for (let b = 0; b < nBlocos; b++) {
    acumAlvo += (duracoes[b] / totalDur) * totalPeso
    const restantesBlocos = nBlocos - b - 1
    const maxPos = itens.length - restantesBlocos
    const grupo: Array<typeof itens[number]> = []
    if (b === nBlocos - 1) {
      while (pos < itens.length) { grupo.push(itens[pos]); acumPeso += itens[pos].peso; pos++ }
    } else {
      while (pos < maxPos) {
        const atual = itens[pos]
        const distAntes = Math.abs(acumAlvo - acumPeso)
        const distDepois = Math.abs(acumAlvo - (acumPeso + atual.peso))
        if (grupo.length > 0 && distDepois > distAntes) break
        grupo.push(atual)
        acumPeso += atual.peso
        pos++
      }
      if (grupo.length === 0 && pos < maxPos) {
        grupo.push(itens[pos]); acumPeso += itens[pos].peso; pos++
      }
    }
    grupos.push(grupo)
  }
  return grupos
}

export function montarBlocosOmni0612(args: {
  segundosAlvo: number
  aspecto?: string | null
  cenas: readonly CenaParaBlocoOmni0612[]
  narracaoCompleta: string
  estiloVisual?: string | null
  referencias?: readonly ReferenciaOmni0612[]
  modo?: ModoOmniMultiBloco0612
  casaExata?: boolean
}): PlanoOmniMultiBloco0612 | null {
  if (!omniMultiBlocoLigado(args.modo ?? OMNI_MULTIBLOCO_0612, args.casaExata === true)) return null
  const aspect: '9:16' | '16:9' | null = !args.aspecto || args.aspecto === '9:16' ? '9:16' : args.aspecto === '16:9' ? '16:9' : null
  if (!aspect) return null
  const duracoes = duracoesDosBlocosOmni0612(args.segundosAlvo)
  if (!duracoes) return null
  const cenasValidas = (args.cenas ?? []).filter((c) => c && limpaEspaco(c.prompt).length > 0)
  if (cenasValidas.length === 0) return null
  const narracaoCompleta = limpaEspaco(args.narracaoCompleta)
  const todasPalavras = palavras(narracaoCompleta)
  if (todasPalavras.length === 0) return null

  const refs = (args.referencias ?? []).filter((r) => typeof r?.url === 'string' && /^https?:\/\//i.test(r.url.trim()))
  const orientacao = aspect === '16:9' ? 'widescreen 16:9' : 'vertical 9:16'
  const estilo = limpaEspaco(args.estiloVisual)
  const grupos = distribuirCenas(cenasValidas, duracoes)
  const totalSegundos = duracoes.reduce((a, b) => a + b, 0)
  const blocos: BlocoOmni0612[] = []

  let ultimoPromptAnterior = ''
  let palavraCursor = 0

  for (let b = 0; b < duracoes.length; b++) {
    const duracao = duracoes[b]
    const grupo = grupos[b]
    const tempos = timestampsInternos(grupo.map((g) => g.peso), duracao)
    const planosCurtos: PlanoCurtoDoBloco0612[] = grupo.map((g, idx) => ({
      cenaIndice: g.indice,
      start: tempos[idx].start,
      end: tempos[idx].end,
      prompt: cortaNoTeto(traduzirRefsNoTexto(g.cena.prompt, refs.length), OMNI_SHOT_MAX_CODEPOINTS),
    }))

    const fimPalavra = b === duracoes.length - 1
      ? todasPalavras.length
      : Math.min(todasPalavras.length, Math.max(palavraCursor + 1, Math.round(((duracoes.slice(0, b + 1).reduce((x, y) => x + y, 0)) / totalSegundos) * todasPalavras.length)))
    const narracaoDoBloco = todasPalavras.slice(palavraCursor, fimPalavra).join(' ')
    palavraCursor = fimPalavra

    const cabecalhoPartes: string[] = [
      b === 0
        ? `${duracao}-second ${orientacao} film (Part 1 of ${duracoes.length}), ${planosCurtos.length} shot${planosCurtos.length > 1 ? 's' : ''} with hard cuts. Camera upright, level horizontal horizon.`
        : `${duracao}-second ${orientacao} film (Part ${b + 1} of ${duracoes.length} of one continuous film, continuing seamlessly from Part ${b}), ${planosCurtos.length} shot${planosCurtos.length > 1 ? 's' : ''} with hard cuts. Camera upright, level horizontal horizon. Maintain identical visual style, lighting, color grade and character appearance from Part 1.`,
    ]
    if (estilo) cabecalhoPartes.push(`STYLE: ${cortaNoTeto(estilo, 220)}.`)
    if (b > 0 && ultimoPromptAnterior) cabecalhoPartes.push(`CONTINUING IMMEDIATELY AFTER: ${resumoContextoAnterior(ultimoPromptAnterior)}.`)
    if (refs.length > 0) cabecalhoPartes.push(`REFERENCES: ${refs.map((r, idx) => rotuloRef(r, idx)).join('; ')}. Keep each reference's exact appearance across every shot where it appears.`)

    const linhas = planosCurtos.map((pl, idx) => `${pl.start}-${pl.end} s (shot ${idx + 1}, hard cut): ${pl.prompt}`)
    const promptBloco = `${cabecalhoPartes.join(' ')}\n${linhas.join('\n')}`
    if (promptBloco.length > OMNI_PROMPT_MAX_CHARS) return null

    const stillInicial = grupo[0]?.cena.stillUrl && /^https?:\/\//i.test(grupo[0].cena.stillUrl) ? grupo[0].cena.stillUrl : null
    const model = refs.length > 0 ? GEMINI_OMNI_REF_MODEL_0212 : stillInicial ? GEMINI_OMNI_I2V_MODEL : GEMINI_OMNI_T2V_MODEL
    const input: Record<string, unknown> = refs.length > 0
      ? { prompt: promptBloco, reference_image_urls: refs.map((r) => r.url.trim()), aspect_ratio: aspect, resolution: '720p', duration: duracao }
      : stillInicial
        ? { prompt: promptBloco, image_url: stillInicial, aspect_ratio: aspect, resolution: '720p', duration: duracao }
        : { prompt: promptBloco, aspect_ratio: aspect, resolution: '720p', duration: duracao }

    blocos.push({
      indice: b,
      totalBlocos: duracoes.length,
      duration: duracao,
      aspectRatio: aspect,
      model,
      input,
      cenasIndices: Array.from(new Set(planosCurtos.map((p) => p.cenaIndice))),
      planosCurtos,
      narracaoDoBloco,
    })
    ultimoPromptAnterior = planosCurtos[planosCurtos.length - 1]?.prompt ?? ultimoPromptAnterior
  }

  const custo = custoOmniMultiBloco0612(totalSegundos, { comFolha: refs.length > 0 })
  if (!custo) return null

  return {
    versao: OMNI_MULTIBLOCO_0612_VERSAO,
    totalSegundos,
    aspectRatio: aspect,
    blocos,
    costura: {
      vozUnica: true,
      legendaUnica: true,
      audioNativoDosClipes: 'muted',
      narracaoCompleta,
      palavrasTotais: todasPalavras.length,
      duracaoTotalSegundos: totalSegundos,
      reutilizaMesmaFolha: refs.length > 0,
      referenciasUrls: refs.map((r) => r.url.trim()),
    },
    custo,
  }
}

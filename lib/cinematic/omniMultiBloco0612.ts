import { nomeSoDeAssunto2812, outroAgeSemOPersonagem0312, pronomeDePresenca2812 } from '@/lib/cinematic/fichaSoOndeCita3011'
import { isMultiBlockDuration } from '@/lib/standardDurations'
import { directAfterOpening, directNarratedShots, directReturningAction, holdConfirmedResult, independentBeats, repeatedMiddleBeat, restoreObservations, unconfirmedClaim, visualClaims } from '@/lib/cinematic/shotFidelity'
// KINEO-OMNI-MULTIBLOCO-0612 [Missão 10x · CEO 06/12: levar filmes de 17-31 s e 35/60 s para o Gemini Omni Flash 1.2 em blocos de até 15 s,
// atrás de chave 'internal', com costura visual contínua, voz única e legenda única no /api/compose].
//
// Módulo PURO (sem banco, sem rede, sem lista de contas): a rota decide `casaExata` e passa o booleano.
// Chave desligada ('off') ou fora do escopo ('internal' sem casaExata) = retorna null (origin/main 0982cde96 byte a byte).
// Schema conferido na fal em 02/12 (lib/cinematic/trialOmni0212.ts:11-13):
//   · duration inteiro 3..15 s por bloco
//   · aspect_ratio '9:16' | '16:9'
//   · resolution '720p' → US$ 0,0819/s nos 3 endpoints v1.2 (reference-to-video, image-to-video, text-to-video)
import { recurringTraits, blockMemory, memoryForShots, photoContinuity, propMemory, DETAIL_MEMORY_1312, namedCastMemory, namedWardrobe } from './visualMemory'
import { cameraNotes, matchMovement } from './actionFraming'
import { crossingScene, reconcileShots } from './omni15Continuity'
import { horaDoPedaco2712, horaDoPlano2712, horasDoBloco2712, type Hora2712, type HoraDaFrase2712, type HoraDoPlano2712, type QuadroLido2712 } from './horaDoDia2712' // KINEO-HORA-DO-DIA-2712
import { dataDoPedaco2512, trocarCarimbo2512, type FraseDatada2512 } from './epocaPorCena2512' // KINEO-EPOCA-POR-CENA-2512
import { contactDirection } from './propContact'
import { alignLongCartoonBeat, cartoonMedium, catalogGesture } from './cartoonShotContinuity'
import { eixoCurtoKling4 } from './cenaKling4'
import { TETO_DO_PLANO_2612, type TrocaDaCamera2612 } from './planoDoGemini2612' // KINEO-PLANO-DO-GEMINI-2612
import { GEMINI_OMNI_REF_MODEL_0212, GEMINI_OMNI_I2V_MODEL, GEMINI_OMNI_T2V_MODEL } from '@/lib/cinematic/trialOmni0212'
import { escritaEmObjetoNoBloco1112, contagemVazia1112, somaContagem1112, ESCRITA_EM_OBJETO_1112, ESCRITA_EM_OBJETO_1112_VERSAO, type ModoEscritaEmObjeto1112, type ContagemEscrita1112 } from '@/lib/cinematic/escritaEmObjeto1112' // KINEO-ESCRITA-EM-OBJETO-1112
import {
  OMNI_MULTIBLOCO_REF_NATURAL_0812,
  guiaMotorLigado0812,
  traduzirRefsNaturaisOmni0812,
  rotuloRefNaturalOmni0812,
  clausulaVinculoNaturalOmni0812,
  aplicarCabecalhoSemDialogoOmni0812,
  clausulaContinuoBlocoOmni0812,
  sincroniaFalaV1Guia0812,
  clausulaHerancaPersonagensOmni0812,
  type ModosGuias0812,
} from '@/lib/cinematic/motoresGuias0812' // KINEO-MOTORES-GUIAS-0812 — G1, G2, G3, G7 atrás de chaves próprias nascendo 'internal'
import { omniLongoContinuidadeLigada0912, semPontoFinal0912, OMNI_LONGO_CLAUSULA_DESFECHO_0912 } from '@/lib/cinematic/omniLongoContinuidade0912' // KINEO-OMNI-LONGO-CONTINUIDADE-0912
import { ultimaAcao2912 } from '@/lib/cinematic/ultimaAcao2912' // KINEO-ULTIMA-ACAO-2912
import type { ForaDoPlano2912 } from '@/lib/cinematic/quemNoPlanoCurto2912' // QUEM-NO-PLANO-CURTO-2912
import { FALA_X_IMAGEM_BLOCOS_0912, falaXImagemLigada0912, planejarFalaPorBloco0912, type ModoFalaXImagem0912, type PlanoFalado0912 } from '@/lib/cinematic/falaXImagemBlocos0912' // KINEO-FALA-X-IMAGEM-BLOCOS-0912
import { corteNaFalaLongoVale2612, type VozMedidaDoLongo2612 } from '@/lib/cinematic/corteNaFalaLongo2612' // CORTE-NA-FALA-LONGO-2612
import { BLOCO_NA_TROCA_DE_CENA_2812, planejarNaTrocaDeCena2812 } from '@/lib/cinematic/blocoNaTroca2812' // BLOCO-NA-TROCA-DE-CENA-2812
import { quemEstaNoPlano2612, type FichaDoPlano2612 } from './planoFiel2612'
import { parteDoAutorLigada2612, pesosDosOlhares2612, qualParte2612, semOlhares2612 } from '@/lib/cinematic/parteDoAutor2612' // PARTE-DO-AUTOR-2612
import { cortesDeMenorErro2612 } from '@/lib/cinematic/corteNaFala2612' // PARTE-DO-AUTOR-2612
import { semFecho2612 } from '@/lib/cinematic/enquadramento2612' // PARTE-DO-AUTOR-2612
import { cenaComAcaoLigada1112, encaixaComVinculo1112, cabeNoPlano1112, vinculoCurto1112 } from '@/lib/cinematic/cenaComAcao1112' // KINEO-CENA-COM-ACAO-1112
import { omniLongoAcaoPrimeiroLigada0912, acaoAntesDaIdentidade0912, OMNI_LONGO_REGRA_FIGURINO_0912, equipamentoDaParte0912, clausulaEquipamento0912, ultimaFraseNarrada0912, planoFinalComUltimaFrase0912 } from '@/lib/cinematic/omniLongoContinuidade0912' // KINEO-OMNI-LONGO-ACAO-PRIMEIRO-0912

export type ModoOmniMultiBloco0612 = 'off' | 'internal' | 'public'
/** 'off' = origin/main byte a byte · 'internal' = só conta da casa exata (padrão de nascimento) · 'public' = clientes (decisão CEO + dono). */
export const OMNI_MULTIBLOCO_0612: ModoOmniMultiBloco0612 = 'internal'
export const OMNI_MULTIBLOCO_0612_VERSAO = 'omni_multibloco_0612_v1'
/** KINEO-OMNI-MULTIBLOCO-FRASE-0612 [CEO 06/12 13:07 · pós-teste 35 s 2d88af31]: 1 plano por frase de ação + vínculo explícito dos 2 nomes quando a frase cita os dois + corte de ambiente entre blocos. Desligar = false (8752b9430 byte a byte). */
export const OMNI_MULTIBLOCO_PLANO_POR_FRASE_0612: boolean = true
export const OMNI_MULTIBLOCO_FRASE_VERSAO = 'omni_multibloco_frase_0612_v1'
/** KINEO-OMNI-MULTIBLOCO-SINCRONIA-FALA-0612 [CEO 06/12 14:09 · V1 TREM-FIM-E-SINCRONIA-0612]: duração de cada bloco (3..15 s, mesma soma e custo) e de cada plano (piso 3 s) proporcional ao tempo de fala/palavras da frase. Nasce `false` (b1b87a8a8 byte a byte; virar para `true` ao liberar). */
export const OMNI_MULTIBLOCO_SINCRONIA_FALA_0612: boolean = false
export const OMNI_MULTIBLOCO_SINCRONIA_VERSAO = 'omni_multibloco_sincronia_fala_0612_v1'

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

export function custoOmniMultiBloco0612(segundosAlvo: number, opts?: { comFolha?: boolean; /** BLOCO-NA-TROCA-DE-CENA-2812 — os blocos que vão ao motor, quando não são os de tamanho fixo. A soma é a mesma, e o custo também. */ blocos?: readonly number[] }): CustoOmniMultiBloco0612 | null {
  const blocos = opts?.blocos ? [...opts.blocos] : duracoesDosBlocosOmni0612(segundosAlvo)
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
  autor3012?: { partes: string[]; elenco: readonly FichaDoPlano2612[] }
  semFoto2812?: readonly string[]
  /** QUEM-NO-PLANO-CURTO-2912 — a leitura do filme viu gente nesta cena */
  gente2912?: boolean
  prompt: string
  voiceover: string
  seconds?: number
  stillUrl?: string | null
  /** KINEO-PLANO-DO-GEMINI-2612 — o texto maior para a câmera. Não decide nada: o filme é montado com `prompt`, e a troca é o último passo do envio. */
  inteiro?: string | null
  /** KINEO-PLANO-POR-PARTE-2412 — a cena juntou 2+ partes marcadas do roteiro: um plano por parte, na ordem da fala.
   *  PARTE-DO-AUTOR-2612 — `olhar` = mais um plano da parte anterior, que é longa: só entra se couber; `daCena` = o plano é o da própria cena. */
  partes?: ReadonlyArray<{ prompt: string; voiceover: string; inteiro?: string | null; olhar?: number; daCena?: true; /** QUEM-NO-PLANO-CURTO-2912 — quem não está nesta parte; presente (mesmo vazio), vale no lugar do da cena */ semFoto2812?: readonly string[]; gente2912?: boolean }>
  /** KINEO-EPOCA-POR-CENA-2512 — a data de cada frase da cena: o plano de uma frase leva a data dela. Ausente = a da cena em todos. */
  epocaDasFrases?: readonly FraseDatada2512[]
  /** KINEO-HORA-DO-DIA-2712 — a hora do dia de cada frase da cena. Ausente = o cabeçalho não fala de hora, como antes. */
  horaDasFrases?: readonly HoraDaFrase2712[]
  /** KINEO-HORA-DO-DIA-2712 — as descrições do filme, com a hora que cada uma prova (a mesma lista em todas as cenas). */
  quadrosLidos?: readonly QuadroLido2712[] | null
}

export interface ReferenciaOmni0612 {
  url: string
  tipo?: 'humano' | 'animal' | 'criatura'
  descricao?: string
  identityOnly?: boolean
  /** FOTO-SO-DE-QUEM-APARECE-2912 — a foto é de alguém do elenco da história, e não do personagem fixo do desenho: a leitura de quem aparece vale para ela */
  doElenco2912?: boolean
}

// A name alone cannot select a catalog guest. Mia may be a squirrel in this story.
export interface CartoonCast {
  lead?: { name?: string; sheet: string; companions?: ReadonlyMap<string, string> }
  foreground?: string
  editor?: { catalogUrl?: string | null; matches: (lines: readonly string[]) => boolean }
}

/** 3D-ADULTO-2812 — no 3D de gente grande o elenco não se chama desenho. */
export const ELENCO_DO_BLOCO_2812 = (look: string | null | undefined): string => (/lifelike proportions/.test(look ?? '') ? 'CAST' : 'CARTOON CAST')
function cartoonIdentity(cast: CartoonCast, shots: PlanoCurtoDoBloco0612[], look?: string | null): string {
  const names = new Set(shots.flatMap(shot => shot.prompt.match(/[\p{L}\p{M}]+/gu) ?? []))
  const cards = cast.lead ? [cast.lead.sheet] : []
  for (const [name, kind] of cast.lead?.companions ?? []) {
    if (kind && names.has(name)) cards.push(name + ' = ' + kind)
    if (cards.length === 3) break
  }
  return ELENCO_DO_BLOCO_2812(look) + ' (design only, when seen). ' + (cards.length ? cards.join('. ') + '. ' : '') +
    'Match each character’s species, age, face, markings, silhouette, palette, outfit and relative size across cuts. ' +
    'Keep props with their owner until the story changes them. Never merge roles or show a missing friend before the reveal.'
}

export interface PlanoCurtoDoBloco0612 {
  confirmedAction?: true
  confirmedSequenceBeat?: true
  /** PARTE-DO-AUTOR-2612 — o plano é de outra parte da cena, que a foto dela não mostra. */
  foraDaFoto?: true
  /** QUEM-NO-PLANO-CURTO-2912 — quem a leitura tirou deste plano, para a última conferência não devolver */
  leitura2912?: ForaDoPlano2912
  cenaIndice: number
  start: number
  end: number
  prompt: string
}

export interface BlocoOmni0612 {
  semProtagonista?: boolean
  cartoon?: { identity: string; references: string; names: string[] }
  indice: number
  totalBlocos: number
  duration: number
  aspectRatio: '9:16' | '16:9'
  model: string
  input: Record<string, unknown>
  cenasIndices: number[]
  planosCurtos: PlanoCurtoDoBloco0612[]
  /** KINEO-PLANO-DO-GEMINI-2612 — a linha pronta de cada plano e a maior que a substitui no envio. */
  trocas2612?: TrocaDaCamera2612[]
  /** KINEO-HORA-DO-DIA-2712 — a hora de cada plano, quando o bloco mistura horas: entra no fim da linha dele, no último passo do envio. */
  etiquetasDaHora2712?: string[]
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
  /** KINEO-FALA-X-IMAGEM-BLOCOS-0912 — presente só quando a fala montou os blocos (chave ligada e mapa confiável). */
  falaXImagem0912?: { versao: string; palavrasPorSegundo: number; falaTotalSegundos: number; imagemSegundos: number }
  /**
   * CORTE-NA-FALA-LONGO-2612 — presente só quando a voz medida montou os blocos. Só números, para medir o filme pronto pelo registro dele. `cortes` = um por plano: [bloco, segundo pedido no bloco,
   * segundo em que a voz começa a frase no relógio da imagem, 1 = continuação da frase do bloco anterior]. `juntas` = frases que dividem o plano com a vizinha, porque o bloco já tinha cinco.
   */
  corteNaFala2612?: { versao: string; vozMedidaSegundos: number; vozNoFilmeSegundos: number; juntas: number; cortes: Array<[number, number, number, 0 | 1]>; /** BLOCO-NA-TROCA-DE-CENA-2812 — só quando os blocos mudaram de tamanho */ naTroca2812?: { blocosDeAntes: number[]; cortadasAntes: number; cortadas: number } }
  /** PARTE-DO-AUTOR-2612 — só números, para medir pelo registro do filme: quantas partes o autor escreveu, quantas têm plano neste filme e quantos planos a mais as longas ganharam. Só no roteiro marcado. */
  partesDoAutor2612?: { partes: number; comPlano: number; aMais: number }
  /** KINEO-ESCRITA-EM-OBJETO-1112 — presente só quando a regra mexeu em algum plano (chave ligada e escrita na cena). */
  escritaEmObjeto1112?: ContagemEscrita1112 & { versao: string }
}

const limpaEspaco = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const palavras = (s: string) => limpaEspaco(s).split(/\s+/u).filter(Boolean)

/** KINEO-CENA-COM-ACAO-1112 — o teto do plano: a ficha da frente encurta antes do corte pelo fim ('off' = cortaNoTeto puro). */
const cabePlano1112 = (texto: string): string => (cenaComAcaoLigada1112() ? cabeNoPlano1112(texto, OMNI_SHOT_MAX_CODEPOINTS, cortaNoTeto) : cortaNoTeto(texto, OMNI_SHOT_MAX_CODEPOINTS))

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

const ABREV_FIM_FRASE_RE = /\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Sra|St|Capt|Lt|Sgt|Det|Gen|Col)\.$/i
const MIN_PALAVRAS_FRASE_PLANO = 5

/**
 * Quebra uma narração de cena em frases de ação distintas (>= 5 palavras cada),
 * preservando abreviações ("Mr.", "Dr.") e horários ("3:17") e absorvendo fragmentos curtos no vizinho.
 */
export function frasesDeAcaoDaCena0612(voiceover: string): string[] {
  const limpo = limpaEspaco(voiceover)
  if (!limpo) return []
  const brutas: string[] = []
  let inicio = 0
  const re = /[.!?]+(?:\s+|$)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(limpo)) !== null) {
    const fim = m.index + m[0].length
    const pedaco = limpo.slice(inicio, fim).trim()
    if (ABREV_FIM_FRASE_RE.test(pedaco) && fim < limpo.length) continue
    if (pedaco) brutas.push(pedaco)
    inicio = fim
  }
  const resto = limpo.slice(inicio).trim()
  if (resto) brutas.push(resto)
  if (brutas.length <= 1) return brutas
  const fundidas: string[] = []
  for (const f of brutas) {
    if (fundidas.length > 0 && palavras(f).length < MIN_PALAVRAS_FRASE_PLANO) {
      fundidas[fundidas.length - 1] = `${fundidas[fundidas.length - 1]} ${f}`.trim()
    } else {
      fundidas.push(f)
    }
  }
  if (fundidas.length > 1 && palavras(fundidas[0]).length < MIN_PALAVRAS_FRASE_PLANO) {
    fundidas[1] = `${fundidas[0]} ${fundidas[1]}`.trim()
    fundidas.shift()
  }
  return fundidas
}

function escapaRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function nomePrincipalDaRef0612(ref: ReferenciaOmni0612): { completo: string; tokens: string[] } | null {
  const desc = limpaEspaco(ref.descricao)
  if (!desc) return null
  const completo = limpaEspaco(desc.split(/[,;(–—:]/)[0] ?? '')
  if (!completo) return null
  const partes = completo.split(/\s+/).filter((p) => p.length >= 3 && !/^(?:the|old|young|elderly|detective|captain|doctor|watchmaker|engineer|professor|man|woman|boy|girl|dog|cat)$/i.test(p))
  const tokens = Array.from(new Set([completo, ...partes].filter((t) => t.length >= 3)))
  return tokens.length > 0 ? { completo, tokens } : null
}

function textoCitaRef0612(texto: string, ref: ReferenciaOmni0612): boolean {
  const info = nomePrincipalDaRef0612(ref)
  if (!info) return false
  return info.tokens.some((tok) => new RegExp(`\\b${escapaRe(tok)}\\b`, 'i').test(texto))
}

/** NOME-NAO-E-PRESENCA-2812 — citado como quem está na cena: "the evidence in Crane's truck" traz o nome e não traz Crane. */
const citaPresente2812 = (texto: string, ref: ReferenciaOmni0612): boolean => textoCitaRef0612(texto, ref) && !nomeSoDeAssunto2812(texto, { nome: nomePrincipalDaRef0612(ref)?.completo ?? '' })
/** Qualquer sinal de que alguém do elenco está no plano: a ficha, o nome (com ou sem acento) agindo, ou um pronome. */
const semAcento2812 = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '')
const nomeNoTexto2812 = (texto: string, ref: ReferenciaOmni0612): boolean => {
  const t = semAcento2812(texto)
  return (nomePrincipalDaRef0612(ref)?.tokens ?? []).some((k) => new RegExp('(?<![\\p{L}\\p{N}])' + escapaRe(semAcento2812(k)) + '(?![\\p{L}\\p{N}])', 'iu').test(t))
}
/** O plano feito só da frase narrada: aqui o nome pode ser assunto. Na descrição da cena, o nome de qualquer jeito é a pessoa. */
const FRASE_NARRADA_2812_RE = /^\s*Depict this exact action and setting:/i
const soAssunto2812 = (texto: string, ref: ReferenciaOmni0612): boolean => FRASE_NARRADA_2812_RE.test(texto) && nomeSoDeAssunto2812(semAcento2812(texto), { nome: semAcento2812(nomePrincipalDaRef0612(ref)?.completo ?? '') })
const temAlguemDoElenco2812 = (texto: string, refs: readonly ReferenciaOmni0612[]): boolean =>
  /<IMAGE_REF_\d|reference image|Identity:|main character|only person in this shot|protagonist/i.test(texto) || pronomeDePresenca2812(texto) || refs.some((r) => nomeNoTexto2812(texto, r) && !soAssunto2812(texto, r))
const SEM_ELENCO_2812_RE = /No people, no human figures and no faces anywhere in this shot|One rider (?:in riding gear|is on it)|One person paddles it/i
const vetoDaFoto2812 = (r: ReferenciaOmni0612, vetos?: readonly string[]) =>
  (r.doElenco2912 || (!r.identityOnly && (!r.tipo || r.tipo === 'humano'))) && !!vetos?.includes(nomePrincipalDaRef0612(r)?.completo ?? '')
/** QUEM-NO-PLANO-CURTO-2912 — o que a leitura decidiu do plano: o da parte (`ordem` = a posição dela na cena), quando a cena virou mais de um; na cena mostrada inteira, só quem está fora de todas as partes. */
const leituraDoPlano2912 = (cena: CenaParaBlocoOmni0612 | undefined, ordem: number | null): { semFoto2812?: readonly string[]; gente2912?: boolean } => {
  const partes = cena?.partes
  if (!partes?.some((p) => p.semFoto2812)) return cena ?? {}
  if (ordem !== null) return partes[ordem]?.semFoto2812 ? partes[ordem] : cena!
  const [primeira, ...resto] = partes.map((p) => p.semFoto2812 ?? cena!.semFoto2812 ?? [])
  return { semFoto2812: primeira.filter((n) => resto.every((r) => r.includes(n))), gente2912: partes.some((p) => p.gente2912) }
}
/** A frase diz o nome de quem a leitura tirou do plano: feita imagem, ela o traria de volta. */
const nomeiaQuemSaiu2912 = (frase: string | null | undefined, saiu: readonly string[] | undefined): boolean => !!frase && !!saiu?.some((nome) => nomeNoTexto2812(frase, { url: '', tipo: 'humano', descricao: nome }))
function fotosAposLeitor2812<T extends ReferenciaOmni0612>(refs: readonly T[], planos: ReadonlyArray<{ semFoto2812?: readonly string[] }>) {
  return planos.some((p) => p.semFoto2812?.length) ? refs.filter((r) => !planos.every((p) => vetoDaFoto2812(r, p.semFoto2812))) : refs
}
/** FOTO-SO-ONDE-APARECE-2812 — a foto do elenco ia a todos os blocos do filme longo, e o motor punha a pessoa da foto até no plano "No people": um suspeito apareceu no
 *  fim, olhando a árvore. No bloco em que cada plano é sem gente ou é de outras pessoas, sem ninguém do elenco na frase nem na cena, a foto não vai: o bloco nasce da foto da
 *  cena ou do texto. Foto da própria pessoa, elenco sem nome, qualquer plano em dúvida, ou cortes e desenho dirigidos à mão: como antes. */
export function fotosDoBloco2812<T extends ReferenciaOmni0612>(refs: readonly T[], planos: ReadonlyArray<{ texto: string; cena: string; semFoto2812?: readonly string[] }>, dirigido: boolean): readonly T[] {
  refs = fotosAposLeitor2812(refs, planos)
  if (dirigido || !refs.length || !planos.length || refs.some((r) => r.identityOnly || !nomePrincipalDaRef0612(r))) return refs
  // aqui o nome só aparece como assunto ("Crane's jacket"): sai da frase para se ler quem age
  const semNome = (texto: string) => refs.reduce((t, r) => t.replace(new RegExp('(?<![\\p{L}\\p{N}])(?:' + nomePrincipalDaRef0612(r)!.tokens.map((k) => escapaRe(semAcento2812(k))).join('|') + ')(?:[\'’]s)?(?![\\p{L}\\p{N}])', 'giu'), ' '), semAcento2812(texto))
  // "The detective examines the painting", ou só "Detective examines…", pode ser o próprio personagem dito pelo papel. Outra pessoa é grupo no plural ou "a detective"; o resto fica na dúvida
  const papel = /(?<![\p{L}])(?:scientist|arch(?:a)?eologist|researcher|doctor|surgeon|nurse|king|queen|prince|princess|advis[eo]r|counsell?or|minister|guard|soldier|warrior|knight|policem[ae]n|policewom[ae]n|officer|detective|priest|monk|worker|villager|tourist|explorer|student|teacher|pharaoh|emperor|servant|merchant|sailor|pirate|hunter|farmer|engineer|astronaut|pilot|reporter|journalist|captain|professor|watchmaker)(?![\p{L}])/giu
  const podeSerEle = (texto: string) => [...texto.matchAll(papel)].some((m) => !/(?:^|[^\p{L}])(?:an?|another)\s+(?:(?!(?:the|this|that|his|her|their|our|my)\s)[\p{L}-]+\s+){0,2}$/iu.test(texto.slice(Math.max(0, m.index! - 40), m.index!)))
  const deOutros = (texto: string) => !podeSerEle(texto) && refs.every((r) => outroAgeSemOPersonagem0312(semNome(texto), { nome: nomePrincipalDaRef0612(r)!.completo }))
  const foraDaqui = planos.every(({ texto, cena }) => !temAlguemDoElenco2812(texto, refs) && !temAlguemDoElenco2812(cena, refs)
    && (SEM_ELENCO_2812_RE.test(texto) || SEM_ELENCO_2812_RE.test(cena) || deOutros(texto) || deOutros(cena)))
  return foraDaqui ? [] : refs
}

/**
 * Garante que quando a frase/cena cita 1 ou 2 personagens com folha em `refs`,
 * os rótulos `<IMAGE_REF_i>` e nomes aparecem explicitamente em primeiro plano no plano
 * (evitando 2º personagem sumir ou virar vulto desfocado no fundo).
 */
export function vincularReferenciasNoPlano0612(
  promptPlano: string,
  fraseDaCena: string,
  refs: readonly ReferenciaOmni0612[],
  natural0812 = false,
  semFoto2812?: readonly string[],
): string {
  const base = limpaEspaco(promptPlano)
  if (!refs.length || refs[0].identityOnly) return base
  const alvoTexto = `${fraseDaCena} ${base}`
  const citadas: Array<{ idx: number; nome: string }> = []
  for (let i = 0; i < Math.min(2, refs.length); i++) {
    const info = nomePrincipalDaRef0612(refs[i])
    // NOME-NAO-E-PRESENCA-2812 — "the evidence in Crane's truck" cita o nome e não põe Crane na frente do plano dos cientistas
    if (info && !vetoDaFoto2812(refs[i], semFoto2812) && citaPresente2812(alvoTexto, refs[i])) {
      citadas.push({ idx: i, nome: info.completo })
    }
  }
  if (citadas.length === 0) return base
  if (!natural0812) {
    const todasJaMarcadas = citadas.every((c) => base.includes(`<IMAGE_REF_${c.idx}>`))
    if (todasJaMarcadas && citadas.length < 2) return base
  }
  let clausula = ''
  if (natural0812) {
    if (/clearly visible (?:together )?in the foreground/i.test(base)) return base
    clausula = clausulaVinculoNaturalOmni0812(citadas, refs)
  } else if (citadas.length >= 2) {
    if (base.includes('<IMAGE_REF_0>') && base.includes('<IMAGE_REF_1>') && /clearly visible together/i.test(base)) return base
    clausula = `Both ${citadas[0].nome} (<IMAGE_REF_${citadas[0].idx}>) and ${citadas[1].nome} (<IMAGE_REF_${citadas[1].idx}>) clearly visible together in the foreground performing the action.`
  } else {
    clausula = `${citadas[0].nome} (<IMAGE_REF_${citadas[0].idx}>) clearly visible in the foreground.`
  }
  const semBoca = base.replace(/\s*Mouth closed, no speaking\.$/i, '').trim()
  const tinhaBoca = semBoca.length !== base.length
  const cauda = tinhaBoca ? ' Mouth closed, no speaking.' : ''
  // KINEO-CENA-COM-ACAO-1112 [CEO 11/12 19:40] — não cabe: 1º a ficha da frente vira nome + 1 traço, 2º o vínculo encurta, nunca a ação
  if (cenaComAcaoLigada1112()) return encaixaComVinculo1112(semBoca, clausula, cauda, OMNI_SHOT_MAX_CODEPOINTS, cortaNoTeto).texto
  const espacoCorpo = Math.max(80, OMNI_SHOT_MAX_CODEPOINTS - Array.from(clausula).length - Array.from(cauda).length - 2)
  const corpo = cortaNoTeto(semBoca, espacoCorpo).replace(/[.]+$/, '')
  return `${corpo}. ${clausula}${cauda}`
}

// KINEO-PLANO-DO-GEMINI-2612 — a linha maior: o texto inteiro com o MESMO vínculo da linha pronta (ou nenhum, se ela não tem)
const LINHA_DO_PLANO_2612 = /^(\d+(?:\.\d+)?-\d+(?:\.\d+)?\s+s\s+\(shot\s+\d+,\s+hard\s+cut\):\s)(.*)$/u
/** O vínculo que a linha tem, achado pela cláusula exata que o montador gera (inteira ou encurtada), nunca por recorte de frase: "Dr. Rose" tem ponto.
 *  '' = a linha não chama ninguém; null = chama de um jeito que não reconheço, e a linha fica como está. */
function vinculoDaLinha2612(linha: string, refs: readonly ReferenciaOmni0612[], natural0812: boolean): string | null {
  const nomes = refs.slice(0, 2).map((r, idx) => ({ idx, nome: nomePrincipalDaRef0612(r)?.completo ?? '' }))
  for (const citadas of [nomes, nomes.slice(0, 1), nomes.slice(1)]) {
    if (!citadas.length || citadas.some((c) => !c.nome)) continue
    const inteira = vincularReferenciasNoPlano0612('X', citadas.map((c) => c.nome).join(' '), refs, natural0812).replace(/^X\.?\s*/, '') // a cláusula que o próprio montador escreve para estas pessoas
    if (!inteira) continue
    for (const v of [inteira, vinculoCurto1112(inteira)]) if (linha.includes(v)) return v
  }
  return /(?:<IMAGE_REF_\d>|reference image)[\s\S]*clearly visible/.test(linha) ? null : ''
}
const BOCA_2612 = /\s*Mouth closed, no speaking\.\s*$/i
function linhaMaior2612(inteiro: string, pronta: string, refs: readonly ReferenciaOmni0612[], natural0812: boolean, narracao: string, escrita: { modo: ModoEscritaEmObjeto1112; casaExata: boolean }): string | null {
  const vinculo = vinculoDaLinha2612(pronta, refs, natural0812)
  if (vinculo === null) return null
  const preparado = acaoAntesDaIdentidade0912(inteiro, { tirarRoupaComum: refs.length > 0, fichaNoFim: true })
  const corpo = (natural0812 ? traduzirRefsNaturaisOmni0812(preparado, refs, { casaExata: true, modo: 'public' }) : traduzirRefsNoTexto(preparado, refs.length)).replace(BOCA_2612, '').trim()
  const cauda = BOCA_2612.test(pronta) ? ' Mouth closed, no speaking.' : ''
  const linha = encaixaComVinculo1112(corpo, vinculo, cauda, TETO_DO_PLANO_2612, cortaNoTeto).texto
  const m = LINHA_DO_PLANO_2612.exec(escritaEmObjetoNoBloco1112(`0-1 s (shot 1, hard cut): ${linha}`, narracao, { ...escrita, tetoDoPlano: TETO_DO_PLANO_2612 }).prompt)
  const para = m?.[2] ?? ''
  // o vínculo tem de ser o mesmo; senão fica a linha pronta
  return corpo && para && para !== pronta && vinculoDaLinha2612(para, refs, natural0812) === vinculo ? para : null
}

const LUGAR_INTERIOR_RE = /\b(?:inside|workshop|counter|room|cabin|desk|office|hall|lighthouse|library|bedroom|kitchen|corridor|basement|cellar|studio|lab)\b/i
const LUGAR_EXTERIOR_RE = /\b(?:out on|outside|pier|dock|harbor(?!\s+map)|harbour(?!\s+map)|street(?!\s+map)|alley|deck|cliff|beach|ocean|sea(?!\s+chart)|forest|woods|garden|courtyard|rooftop|bridge|road|plaza)\b/i
const TROCA_LUGAR_ABERTURA_RE = /^(?:Out on|Outside|Inside|At the|On the|In the|Across the|Beneath the|Along the)\s+(?:the\s+)?[a-z]+/i

function semPrefixosDeLugar0612(prompt: string): string {
  return limpaEspaco(prompt)
    .replace(/^(?:Period setting:\s*[^.;]+\.\s*)+/i, '')
    .replace(/^(?:(?:Photoreal|3D animated|2D animated)\s+film\.\s*)+/i, '')
    .replace(/^Depict this exact action and setting:\s*/i, '')
    .trim()
}

function mudaDeLugarNoBloco0612(promptNovo: string, promptAnterior: string): boolean {
  if (!promptNovo || !promptAnterior) return false
  const antInt = LUGAR_INTERIOR_RE.test(promptAnterior) && !LUGAR_EXTERIOR_RE.test(promptAnterior)
  const novExt = LUGAR_EXTERIOR_RE.test(promptNovo)
  const antExt = LUGAR_EXTERIOR_RE.test(promptAnterior) && !LUGAR_INTERIOR_RE.test(promptAnterior)
  const novInt = LUGAR_INTERIOR_RE.test(promptNovo)
  if ((antInt && novExt) || (antExt && novInt)) return true
  const novoLimpo = semPrefixosDeLugar0612(promptNovo)
  const antLimpo = semPrefixosDeLugar0612(promptAnterior)
  return TROCA_LUGAR_ABERTURA_RE.test(novoLimpo) && novoLimpo.slice(0, 40).toLowerCase() !== antLimpo.slice(0, 40).toLowerCase()
}

function extrairEpocaEEstilo0612(promptPai: string): string {
  const partes: string[] = []
  const epoca = /Period setting:\s*[^.;]+\./i.exec(promptPai)?.[0]
  if (epoca) partes.push(epoca.trim())
  const meio = /^(?:Photoreal|3D animated|2D animated|Anime|Illustrated|Black and white noir) film\./i.exec(limpaEspaco(promptPai))?.[0]
  if (meio) partes.push(meio.trim())
  return partes.join(' ')
}

/** KINEO-EPOCA-POR-CENA-2512 — o carimbo do plano com a data da frase que ele mostra. Sem datas na cena: o mesmo texto. */
const naDataDaFrase2512 = (prompt: string, cena: CenaParaBlocoOmni0612, frase: string): string =>
  cena.epocaDasFrases?.length ? trocarCarimbo2512(prompt, dataDoPedaco2512(cena.epocaDasFrases, frase)) : prompt

function desdobrarGrupoPorFrase0612(
  grupo: ReadonlyArray<{ indice: number; cena: CenaParaBlocoOmni0612; peso: number }>,
  canDirect: (index: number, phrase: string) => boolean,
  duracaoBloco: number,
  refs: readonly ReferenciaOmni0612[],
  natural0812 = false,
  preparaPlano: (prompt: string) => string = (p) => p, // KINEO-OMNI-LONGO-ACAO-PRIMEIRO-0912 — identidade (padrão) = como antes
  manualShots = false,
  daParte2612 = false, // PARTE-DO-AUTOR-2612 — a chave ligada para esta conta
): Array<{ indice: number; peso: number; prompt: string; ordem?: number; dita?: string; camera?: { nasceu: string; inteiro: string } }> {
  // PARTE-DO-AUTOR-2612 — toda parte do autor cabe: se não há 3 s para cada uma, há 2. O plano a mais da parte longa só entra se todas elas e ele couberem em 3 s.
  const quantas = (soDoAutor: boolean) => grupo.reduce((n, g) => n + Math.max(1, (manualShots ? (soDoAutor ? semOlhares2612(g.cena.partes ?? []) : g.cena.partes ?? []) : []).length), 0)
  const maxPlanosNoBloco = Math.max(grupo.length, Math.floor(duracaoBloco / 3), daParte2612 ? Math.min(quantas(true), Math.floor(duracaoBloco / 2)) : 0), comOlhares = quantas(false) <= Math.floor(duracaoBloco / 3)
  const itens: Array<{ indice: number; peso: number; prompt: string; ordem?: number; /** a fala que este plano mostra (KINEO-HORA-DO-DIA-2712) */ dita?: string; camera?: { nasceu: string; inteiro: string } }> = []
  const comCamera = (prompt: string, inteiro?: string | null) => (inteiro ? { prompt, camera: { nasceu: prompt, inteiro } } : { prompt }) // KINEO-PLANO-DO-GEMINI-2612
  let slotsLivres = Math.max(0, maxPlanosNoBloco - grupo.length)
  for (const g of grupo) {
    // KINEO-PLANO-POR-PARTE-2412 — o roteiro marcado não é dividido por frase, mas a cena que juntou partes mostra a imagem de cada uma quando ela é dita
    const partes = manualShots ? (comOlhares ? g.cena.partes ?? [] : semOlhares2612(g.cena.partes ?? [])) : []
    if (partes.length >= 2 && slotsLivres > 0) {
      const origem = (g.cena.partes ?? []).flatMap((p, k) => (comOlhares || !p.olhar ? [k] : [])) // PARTE-DO-AUTOR-2612 — o número de cada uma na lista da cena
      const qtd = Math.min(partes.length, 1 + slotsLivres)
      slotsLivres -= qtd - 1
      const pesos = pesosDosOlhares2612(partes, partes.map((p) => Math.max(1, palavras(p.voiceover).length))) // PARTE-DO-AUTOR-2612 — sem plano a mais, os mesmos pesos
      const soma = pesos.reduce((a, b) => a + b, 0)
      for (let k = 0; k < qtd; k++) {
        const ultimo = k === qtd - 1
        // sem espaço para todas: as que sobram dividem o último plano, com a imagem da fala mais longa entre elas
        const daVez = ultimo ? pesos.slice(k) : [pesos[k]]
        const parte = partes[k + daVez.indexOf(Math.max(...daVez))]
        const promptParte = preparaPlano(parte.prompt)
        const traduzidoParte = natural0812
          ? traduzirRefsNaturaisOmni0812(promptParte, refs, { casaExata: true, modo: 'public' })
          : traduzirRefsNoTexto(promptParte, refs.length)
        itens.push({ indice: g.indice, peso: g.peso * (daVez.reduce((a, b) => a + b, 0) / soma), ordem: origem[k + daVez.indexOf(Math.max(...daVez))], dita: parte.voiceover, ...comCamera(cabePlano1112(vincularReferenciasNoPlano0612(traduzidoParte, parte.voiceover, refs, natural0812, parte.semFoto2812 ?? g.cena.semFoto2812)), parte.inteiro) })
      }
      continue
    }
    const frases = frasesDeAcaoDaCena0612(g.cena.voiceover)
    const podeDesdobrar = !manualShots && frases.length >= 2 && slotsLivres > 0
    if (!podeDesdobrar) {
      const promptCena = preparaPlano(g.cena.prompt) // KINEO-OMNI-LONGO-ACAO-PRIMEIRO-0912 — a ação antes da ficha, para o teto de 512 não cortar a ação
      const traduzido = natural0812
        ? traduzirRefsNaturaisOmni0812(promptCena, refs, { casaExata: true, modo: 'public' })
        : traduzirRefsNoTexto(promptCena, refs.length)
      const vinculado = vincularReferenciasNoPlano0612(traduzido, g.cena.voiceover, refs, natural0812, g.cena.semFoto2812)
      itens.push({ indice: g.indice, peso: g.peso, dita: g.cena.voiceover, ...comCamera(cabePlano1112(vinculado), g.cena.inteiro) }) // KINEO-CENA-COM-ACAO-1112
      continue
    }
    const qtdPlanos = Math.min(frases.length, 1 + slotsLivres)
    slotsLivres -= qtdPlanos - 1
    const frasesFinais = qtdPlanos === frases.length
      ? frases
      : [...frases.slice(0, qtdPlanos - 1), frases.slice(qtdPlanos - 1).join(' ')]
    const prefixoDaCena = extrairEpocaEEstilo0612(g.cena.prompt)
    const somaPal = frasesFinais.reduce((acc, f) => acc + Math.max(1, palavras(f).length), 0)
    for (const frase of frasesFinais) {
      const prefixo = naDataDaFrase2512(prefixoDaCena, g.cena, frase)
      const pesoFrase = g.peso * (Math.max(1, palavras(frase).length) / somaPal)
      // Keep the cut and its duration, but never direct a question as an event.
      const baseFrase = !canDirect(g.indice, frase) ? naDataDaFrase2512(preparaPlano(g.cena.prompt), g.cena, frase)
        : `${prefixo ? `${prefixo} ` : ''}Depict this exact action and setting: ${frase} Mouth closed, no speaking.`
      const traduzidoFrase = natural0812
        ? traduzirRefsNaturaisOmni0812(baseFrase, refs, { casaExata: true, modo: 'public' })
        : traduzirRefsNoTexto(baseFrase, refs.length)
      const vinculado = vincularReferenciasNoPlano0612(traduzidoFrase, frase, refs, natural0812, g.cena.semFoto2812)
      itens.push({ indice: g.indice, peso: pesoFrase, dita: frase, prompt: cabePlano1112(vinculado) }) // KINEO-CENA-COM-ACAO-1112
    }
  }
  return itens
}

/** KINEO-FALA-X-IMAGEM-BLOCOS-0912 — o texto de um plano falado: o plano da cena quando a cena é uma frase só; senão a própria frase
 * (o mesmo texto do desdobramento por frase); a continuação de uma frase que veio do bloco anterior diz que é o mesmo momento. */
const CONTINUACAO_0912 = 'Continuation of the same moment, same place and same people, the action keeps going:'
/** CORTE-NA-FALA-LONGO-2612 — com a voz medida: o texto da cena vem inteiro depois desta frase, e a de cima, com o mesmo verbo atrás, pedia o gesto outra vez (porta aberta duas vezes). Aqui é o instante depois dele, sem mexer no enquadramento: quem manda na câmera é o texto da cena, e no roteiro marcado é o autor. */
const CONTINUACAO_2612 = 'Continuation of the same moment, same place and same people, a moment later, the gesture already done, any steady motion going on:'
function promptDoPlanoFalado0912(
  cena: CenaParaBlocoOmni0612,
  plano: PlanoFalado0912,
  refs: readonly ReferenciaOmni0612[],
  natural0812: boolean,
  preparaPlano: (prompt: string) => string,
  confirmedSequence: boolean,
  canDirect: (index: number, phrase: string) => boolean,
  medido2612: { marcado: boolean } | null = null, // CORTE-NA-FALA-LONGO-2612 — os cortes vieram da voz medida
): { prompt: string; held?: true; camera?: { nasceu: string; inteiro: string } } {
  const traduz = (t: string) => (natural0812 ? traduzirRefsNaturaisOmni0812(t, refs, { casaExata: true, modo: 'public' }) : traduzirRefsNoTexto(t, refs.length))
  let corpo: string
  // CORTE-NA-FALA-LONGO-2612 — roteiro marcado: vale o plano escrito para esta parte, e a cena nunca é dividida por frase
  const parte2612 = medido2612?.marcado ? (plano.frasesNaCena > 1 ? cena.partes?.[plano.ordem ?? 0] : null) ?? cena : null
  // a frase da continuação entra antes do encaixe no teto: depois dele, o vínculo com a foto e "Mouth closed" caíam no corte
  const abre2612 = medido2612 && plano.continuacao ? `${CONTINUACAO_2612} ` : ''
  if (parte2612) {
    corpo = vincularReferenciasNoPlano0612(traduz(abre2612 + preparaPlano(parte2612.prompt)), parte2612.voiceover, refs, natural0812, parte2612.semFoto2812 ?? cena.semFoto2812)
  } else if (plano.frasesNaCena <= 1 || !canDirect(plano.cena, plano.frase)) {
    corpo = vincularReferenciasNoPlano0612(traduz(naDataDaFrase2512(preparaPlano(cena.prompt), cena, plano.frase)), plano.frase, refs, natural0812, cena.semFoto2812)
    // A spoken phrase can straddle a cut. The second half should see the
    // result, without asking the character to repeat a completed gesture.
    if (confirmedSequence && plano.continuacao && plano.frasesNaCena === 1) {
      const held = holdConfirmedResult(corpo, plano.frase)
      if (held) {
        const prompt = `Continuation of the same moment: ${held}`
        if (Array.from(prompt).length <= OMNI_SHOT_MAX_CODEPOINTS) return { prompt, held: true }
      }
    }
    if (abre2612) corpo = vincularReferenciasNoPlano0612(traduz(abre2612 + naDataDaFrase2512(preparaPlano(cena.prompt), cena, plano.frase)), plano.frase, refs, natural0812, cena.semFoto2812)
  } else {
    const prefixo = naDataDaFrase2512(extrairEpocaEEstilo0612(cena.prompt), cena, plano.frase)
    const baseFrase = `${abre2612}${prefixo ? `${prefixo} ` : ''}${abre2612 ? '' : 'Depict this exact action and setting: '}${plano.frase} Mouth closed, no speaking.`
    corpo = vincularReferenciasNoPlano0612(traduz(baseFrase), plano.frase, refs, natural0812, cena.semFoto2812)
  }
  if (abre2612 && Array.from(corpo).length > OMNI_SHOT_MAX_CODEPOINTS) corpo = encaixaComVinculo1112(corpo.replace(BOCA_2612, ''), '', BOCA_2612.test(corpo) ? ' Mouth closed, no speaking.' : '', OMNI_SHOT_MAX_CODEPOINTS, cortaNoTeto).texto
  const texto = plano.continuacao && !abre2612 ? `${CONTINUACAO_0912} ${corpo}` : corpo
  // CORTE-NA-FALA-LONGO-2612 — o plano que é a cena inteira continua levando a ação inteira à câmera (KINEO-PLANO-DO-GEMINI-2612), como no planejador de antes
  const inteiro2612 = !medido2612 ? null : parte2612 ? parte2612.inteiro : plano.frasesNaCena <= 1 ? cena.inteiro : null
  if (inteiro2612) { const prompt = cabePlano1112(texto); return { prompt, camera: { nasceu: prompt, inteiro: abre2612 + inteiro2612 } } }
  return { prompt: cabePlano1112(texto) } // KINEO-CENA-COM-ACAO-1112
}
export const OMNI_CLAUSULA_TEMPO_DOS_PLANOS_0912 = 'SHOT TIMING: each shot starts exactly at its listed second and holds until the next one, in this order; the timing follows the narration.'

function timestampsInternos(pesos: readonly number[], duracaoBloco: number, pisoSegundos = 1): Array<{ start: number; end: number }> {
  const n = pesos.length
  if (n === 1) return [{ start: 0, end: duracaoBloco }]
  const piso = duracaoBloco >= n * pisoSegundos ? pisoSegundos : 1
  const soma = pesos.reduce((a, b) => a + b, 0) || n
  let durs: number[]
  if (piso > 1) {
    const livre = duracaoBloco - n * piso
    const exatos = pesos.map((w) => piso + (w / soma) * livre)
    durs = exatos.map((v) => Math.max(piso, Math.floor(v)))
    let faltam = duracaoBloco - durs.reduce((a, b) => a + b, 0)
    const restos = exatos.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((a, b) => b.r - a.r)
    for (let k = 0; k < faltam; k++) durs[restos[k % n].i]++
  } else {
    durs = pesos.map((w) => Math.max(1, Math.round((w / soma) * duracaoBloco)))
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
  }
  let cursor = 0
  return durs.map((d, i) => {
    const start = cursor
    const end = i === n - 1 ? duracaoBloco : cursor + d
    cursor = end
    return { start, end }
  })
}

/** PARTE-DO-AUTOR-2612 — sem a voz medida, o plano de poucas palavras ganhava 1 s. Se cabem 2 s para cada um, valem os cortes que menos se afastam da conta das palavras com esse piso; sem plano curto, os tempos de sempre. */
function comPisoDeDois2612(pesos: readonly number[], tempos: Array<{ start: number; end: number }>, duracaoBloco: number): Array<{ start: number; end: number }> {
  if (pesos.length * 2 > duracaoBloco || tempos.every((t) => t.end - t.start >= 2)) return tempos
  const soma = pesos.reduce((a, b) => a + b, 0) || pesos.length
  let dito = 0
  const cortes = cortesDeMenorErro2612(pesos.map((p) => { const ini = (dito * duracaoBloco) / soma; dito += p; return ini }), duracaoBloco, 2)
  return cortes ? cortes.map((c, i) => ({ start: c, end: cortes[i + 1] ?? duracaoBloco })) : tempos
}

/**
 * Ajusta as durações inteiras dos N blocos (cada um em [3..15] s, mesma soma `totalSegundos`,
 * mesmo número de blocos e mesmo custo em US$) proporcionalmente ao peso de fala real de cada bloco.
 */
export function duracoesBlocosPorFala0612(
  pesosGrupos: readonly number[],
  totalSegundos: number,
  pisoPorBloco: readonly number[] | number = OMNI_BLOCO_MIN_SEGUNDOS,
  teto = OMNI_BLOCO_MAX_SEGUNDOS,
): number[] {
  const n = pesosGrupos.length
  if (n === 0) return []
  if (n === 1) return [Math.min(teto, Math.max(OMNI_BLOCO_MIN_SEGUNDOS, totalSegundos))]
  const pisos = typeof pisoPorBloco === 'number'
    ? Array.from({ length: n }, () => Math.min(teto, Math.max(OMNI_BLOCO_MIN_SEGUNDOS, pisoPorBloco)))
    : pisoPorBloco.map((p) => Math.min(teto, Math.max(OMNI_BLOCO_MIN_SEGUNDOS, p)))
  const somaPisos = pisos.reduce((a, b) => a + b, 0)
  const pisosEfetivos = somaPisos <= totalSegundos ? pisos : Array.from({ length: n }, () => OMNI_BLOCO_MIN_SEGUNDOS)
  const somaPesos = pesosGrupos.reduce((a, b) => a + Math.max(0, b), 0)
  if (somaPesos <= 0) {
    return duracoesDosBlocosOmni0612(totalSegundos) ?? Array.from({ length: n }, () => Math.round(totalSegundos / n))
  }
  const exatos = pesosGrupos.map((w, i) => {
    const alvo = (Math.max(0, w) / somaPesos) * totalSegundos
    return Math.min(teto, Math.max(pisosEfetivos[i], alvo))
  })
  const durs = exatos.map((v, i) => Math.min(teto, Math.max(pisosEfetivos[i], Math.round(v))))
  let diff = totalSegundos - durs.reduce((a, b) => a + b, 0)
  let guarda = 0
  while (diff !== 0 && guarda++ < 200) {
    if (diff > 0) {
      let best = -1
      let bestScore = -Infinity
      for (let i = 0; i < n; i++) {
        if (durs[i] >= teto) continue
        const score = (Math.max(0, pesosGrupos[i]) / somaPesos) * totalSegundos - durs[i]
        if (score > bestScore) { bestScore = score; best = i }
      }
      if (best < 0) break
      durs[best]++
      diff--
    } else {
      let best = -1
      let bestScore = Infinity
      for (let i = 0; i < n; i++) {
        if (durs[i] <= pisosEfetivos[i]) continue
        const score = (Math.max(0, pesosGrupos[i]) / somaPesos) * totalSegundos - durs[i]
        if (score < bestScore) { bestScore = score; best = i }
      }
      if (best < 0) break
      durs[best]--
      diff++
    }
  }
  return durs
}

type GroupItem = { indice: number; cena: CenaParaBlocoOmni0612; peso: number; held?: true }

/**
 * Agrupa `cenas` em `blocos.length` fatias contíguas ordenadas pelo peso de fala/segundos,
 * garantindo que todas as cenas entrem em ordem e nenhum bloco fique vazio.
 * Com `OMNI_MULTIBLOCO_SINCRONIA_FALA_0612`, prioriza a contagem real de palavras da fala
 * (em vez de `cena.seconds` fixo do planejador) e respeita o teto de 15 s por bloco.
 */
function distribuirCenas(
  cenas: readonly CenaParaBlocoOmni0612[],
  duracoes: readonly number[],
  usarPesoDeFala = false,
  confirmedSequence = false,
): GroupItem[][] {
  const nBlocos = duracoes.length
  const itens: GroupItem[] = cenas.map((cena, indice) => {
    const pal = palavras(cena.voiceover).length
    const seg = typeof cena.seconds === 'number' && Number.isFinite(cena.seconds) && cena.seconds > 0 ? cena.seconds : 0
    const peso = usarPesoDeFala
      ? (pal > 0 ? pal : Math.max(1, seg))
      : (seg > 0 ? seg : Math.max(1, pal))
    return { indice, cena, peso }
  })
  if (itens.length < nBlocos) {
    const expandido = [...itens]
    while (expandido.length < nBlocos) {
      let idxMaior = 0
      for (let i = 1; i < expandido.length; i++) if (expandido[i].peso > expandido[idxMaior].peso) idxMaior = i
      const alvo = expandido[idxMaior]
      const metade = alvo.peso / 2
      // Repeated splits use the original beat, never an already expanded copy.
      const source = cenas[alvo.indice]
      const held = confirmedSequence ? holdConfirmedResult(source.prompt,source.voiceover) : undefined
      // KINEO-EPOCA-POR-CENA-2512 — a continuação segue a ÚLTIMA frase da cena: numa cena que juntou 1907 e 1942, ela é de 1942
      const ultimaFrase2512 = source.epocaDasFrases?.[source.epocaDasFrases.length - 1]
      const daVez2512 = held ?? alvo.cena.prompt
      const prompt = `Continuation of the same moment: ${limpaEspaco(ultimaFrase2512 ? trocarCarimbo2512(daVez2512, ultimaFrase2512.data) : daVez2512).replace(/^Continuation of the same moment: /, ultimaFrase2512 ? '' : '$&')}`
      const cont: typeof alvo = {
        indice: alvo.indice,
        peso: metade,
        ...(held && Array.from(prompt).length <= OMNI_SHOT_MAX_CODEPOINTS ? { held: true as const } : {}),
        cena: { ...alvo.cena, prompt, inteiro: null, voiceover: '', partes: undefined, ...(ultimaFrase2512 ? { epocaDasFrases: [ultimaFrase2512] } : {}) },
      }
      expandido[idxMaior] = { ...alvo, peso: metade, cena: alvo.cena.partes ? { ...alvo.cena, partes: undefined } : alvo.cena } // KINEO-PLANO-POR-PARTE-2412 — cena esticada em 2 blocos: como antes
      expandido.splice(idxMaior + 1, 0, cont)
    }
    return expandido.map((item) => [item])
  }
  const totalPeso = itens.reduce((a, b) => a + b.peso, 0)
  const totalDur = duracoes.reduce((a, b) => a + b, 0)
  if (usarPesoDeFala && totalPeso > 0 && nBlocos >= 2) {
    // Partição contígua ótima (DP) de M cenas em N blocos minimizando o desvio de tempo entre a fala
    // acumulada e as durações reais dos blocos (cada bloco respeitando teto 15 s e piso 3 s).
    const m = itens.length
    const pref = new Array<number>(m + 1).fill(0)
    for (let i = 0; i < m; i++) pref[i + 1] = pref[i] + itens[i].peso
    const memo = new Map<string, { custo: number; cortes: number[] }>()
    const solve = (pos: number, bloco: number): { custo: number; cortes: number[] } => {
      if (bloco === nBlocos - 1) {
        const pesoGrupo = pref[m] - pref[pos]
        const segIdeal = (pesoGrupo / totalPeso) * totalDur
        const excesso = Math.max(0, segIdeal - OMNI_BLOCO_MAX_SEGUNDOS) * 4 + Math.max(0, OMNI_BLOCO_MIN_SEGUNDOS - segIdeal) * 4
        return { custo: excesso, cortes: [m] }
      }
      const key = `${pos}:${bloco}`
      const hit = memo.get(key)
      if (hit) return hit
      const restantes = nBlocos - bloco - 1
      const maxFim = m - restantes
      let melhor: { custo: number; cortes: number[] } = { custo: Infinity, cortes: [pos + 1] }
      for (let fim = pos + 1; fim <= maxFim; fim++) {
        const pesoGrupo = pref[fim] - pref[pos]
        const segIdeal = (pesoGrupo / totalPeso) * totalDur
        const pesoResto = pref[m] - pref[fim]
        const segResto = (pesoResto / totalPeso) * totalDur
        const excessoBloco = Math.max(0, segIdeal - OMNI_BLOCO_MAX_SEGUNDOS) * 4 + Math.max(0, OMNI_BLOCO_MIN_SEGUNDOS - segIdeal) * 4
        const excessoResto = Math.max(0, segResto - restantes * OMNI_BLOCO_MAX_SEGUNDOS) * 6 + Math.max(0, restantes * OMNI_BLOCO_MIN_SEGUNDOS - segResto) * 4
        // Para 60 s (4×15 s fixos), penaliza desvio contra o acumulado alvo dos blocos
        const desvioFixo = totalDur === nBlocos * OMNI_BLOCO_MAX_SEGUNDOS
          ? Math.abs((pref[fim] / totalPeso) * totalDur - (bloco + 1) * OMNI_BLOCO_MAX_SEGUNDOS)
          : Math.abs(segIdeal - Math.min(OMNI_BLOCO_MAX_SEGUNDOS, Math.max(OMNI_BLOCO_MIN_SEGUNDOS, Math.round(segIdeal)))) * 0.25
        const sub = solve(fim, bloco + 1)
        const custo = excessoBloco + excessoResto + desvioFixo + sub.custo
        if (custo < melhor.custo) melhor = { custo, cortes: [fim, ...sub.cortes] }
      }
      memo.set(key, melhor)
      return melhor
    }
    const { cortes } = solve(0, 0)
    const gruposDp: Array<Array<typeof itens[number]>> = []
    let ini = 0
    for (const fim of cortes) {
      gruposDp.push(itens.slice(ini, fim))
      ini = fim
    }
    return gruposDp
  }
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
  cartoon?: CartoonCast
  manualShots?: boolean
  confirmsSequence?: (lines: readonly string[], scope?: 'motion') => boolean
  privatePair?: boolean
  openingStillOnly?: boolean
  segundosAlvo: number
  aspecto?: string | null
  cenas: readonly CenaParaBlocoOmni0612[]
  narracaoCompleta: string
  estiloVisual?: string | null
  referencias?: readonly ReferenciaOmni0612[]
  modo?: ModoOmniMultiBloco0612
  casaExata?: boolean
  guias0812?: boolean
  modosGuias0812?: ModosGuias0812
  /** KINEO-FALA-X-IMAGEM-BLOCOS-0912 — a régua da voz do filme (pal/s: reguaDoMultiBloco0912). Sem ela, o planejador de antes. */
  palavrasPorSegundo?: number | null
  modoFalaXImagem0912?: ModoFalaXImagem0912
  /** CORTE-NA-FALA-LONGO-2612 — a voz deste filme, gravada e medida antes do vídeo. Vale para todas as contas; ausente (ou se o texto não bate com ela) = cada conta como antes. */
  vozMedida?: VozMedidaDoLongo2612 | null
  /** KINEO-ESCRITA-EM-OBJETO-1112 — nasce 'public'; 'off' = o pedido de antes, byte a byte. */
  modoEscritaEmObjeto1112?: ModoEscritaEmObjeto1112
}): PlanoOmniMultiBloco0612 | null {
  if (!omniMultiBlocoLigado(args.modo ?? OMNI_MULTIBLOCO_0612, args.casaExata === true)) return null
  const aspect: '9:16' | '16:9' | null = !args.aspecto || args.aspecto === '9:16' ? '9:16' : args.aspecto === '16:9' ? '16:9' : null
  if (!aspect) return null
  const duracoesBase = duracoesDosBlocosOmni0612(args.segundosAlvo)
  if (!duracoesBase) return null
  const cenasOriginais = (args.cenas ?? []).filter((c) => c && limpaEspaco(c.prompt).length > 0)
  if (cenasOriginais.length === 0) return null
  const narracaoCompleta = limpaEspaco(args.narracaoCompleta)
  const todasPalavras = palavras(narracaoCompleta)
  if (todasPalavras.length === 0) return null

  // Reconcile before segmentation, not after a sentence is split across blocks.
  // Equal word counts alone do not prove that the script still matches.
  const lines = cenasOriginais.map(c => c.voiceover)
  const sameScript = limpaEspaco(lines.join(' ')) === narracaoCompleta
  const aligned = isMultiBlockDuration(args.segundosAlvo) && sameScript &&
    cenasOriginais.length === args.cenas.length && lines.every(l => typeof l === 'string' && limpaEspaco(l))
  // Evaluate the complete sentence across scene boundaries before a timing
  // cut or the final-shot character limit can strip a question or denial.
  const claims = aligned ? visualClaims(lines.map(limpaEspaco)) : null
  const canDirect = (index: number, phrase: string) =>
    !unconfirmedClaim(phrase) && (!claims || claims[index].includes(limpaEspaco(phrase)))
  const cartoon = isMultiBlockDuration(args.segundosAlvo) ? args.cartoon : undefined
  // Move only the automatic foreground prefix into conditional cast guidance.
  const visuals = cenasOriginais.map(c => cartoon?.foreground
    ? c.prompt.replace(cartoon.foreground.trim(), '').trim() || c.prompt
    : c.prompt)
  const directed = args.manualShots ? visuals : directNarratedShots(visuals, lines, narracaoCompleta,
    !!args.referencias?.length || cenasOriginais.length !== args.cenas.length || cenasOriginais.some(c => !!c.stillUrl))
  const autoCast = aligned && !args.manualShots && !args.referencias?.length && !cenasOriginais.some(c => c.stillUrl)
  const crossing = autoCast ? crossingScene(lines) : -1
  const reconciled = aligned && !args.manualShots ? reconcileShots(directed, lines, autoCast) : directed
  // Apply the same opposite-action protection to every aligned narrated block.
  // Do not redirect authored scenes, character references or a stale script.
  const corrected = aligned && cartoon && !args.manualShots
    ? reconciled.map((shot, i) => {
        const styled = cartoonMedium(shot)
        return cenasOriginais[i].stillUrl || claims?.[i] !== limpaEspaco(lines[i])
          ? styled : alignLongCartoonBeat(styled, lines[i], cartoon.lead?.name)
      })
    : reconciled
  // A reference protects the picture, but does not join a separate closing
  // sentence to the action before it. Only autoCast may redirect the shot.
  const confirmedScript = aligned && args.manualShots === false && args.confirmsSequence?.(lines) === true
  // A verified translation can guide the picture, never the timing or grouping.
  // The voice track and the cut points always come from the final narration.
  const confirmedMotion = confirmedScript || (aligned && args.manualShots === false && args.confirmsSequence?.(lines, 'motion') === true)
  const confirmedPlan = autoCast && confirmedScript
  const confirmedSequence = confirmedPlan && independentBeats(lines) && !unconfirmedClaim(narracaoCompleta)
  // Resolve the plan once so that the next block cannot inherit an invented action.
  const observations = autoCast && confirmedMotion
    ? restoreObservations(corrected, lines, { axis: eixoCurtoKling4, limit: OMNI_SHOT_MAX_CODEPOINTS })
    : undefined
  const afterOpening = confirmedMotion && args.openingStillOnly === true && !cartoon?.editor &&
    !args.referencias?.length && cenasOriginais[0].stillUrl && !cenasOriginais.slice(1).some(c => c.stillUrl)
    ? directAfterOpening(corrected, lines, eixoCurtoKling4) : undefined
  // KINEO-PLANO-DO-GEMINI-2612 — a cena que a casa corrigiu (gesto, observação, desenho) fica com o texto corrigido, sem o maior
  let cenasValidas = cenasOriginais.map((original, i): CenaParaBlocoOmni0612 => {
    const c = original.inteiro && corrected[i] !== original.prompt ? { ...original, inteiro: null } : original
    // Never regenerate shots from stale lines, even when their word count
    // matches. Keep scene order, visual prompts, durations and stills. The
    // fallback below takes its caption windows from the final script.
    if (!sameScript) return { ...c, prompt: corrected[i], voiceover: '', partes: undefined }
    const certa = corrected[i] === c.prompt ? c : { ...c, prompt: corrected[i] }
    // PARTE-DO-AUTOR-2612 — o primeiro plano da parte longa é o da cena; "final moment of the story" fica só no último dos dois
    return certa.partes?.some((p) => p.daCena) ? { ...certa, partes: certa.partes.map((p) => (p.daCena ? { ...p, prompt: semFecho2612(certa.prompt), inteiro: certa.inteiro ? semFecho2612(certa.inteiro) : certa.inteiro } : p)) } : certa
  })

  const refs = (args.referencias ?? []).filter((r) => typeof r?.url === 'string' && /^https?:\/\//i.test(r.url.trim()))
    .map(r => cartoon ? { ...r, tipo: r.tipo ?? 'criatura' as const, identityOnly: true, ...(r.identityOnly || (r.tipo && (r.tipo !== 'humano' || cartoon.lead)) ? {} : { doElenco2912: true }) } : r)
  const orientacao = aspect === '16:9' ? 'widescreen 16:9' : 'vertical 9:16'
  const estilo = limpaEspaco(args.estiloVisual)
  const casa0812 = args.casaExata === true
  const habilitarGuias0812 = args.guias0812 === true
  const modos0812 = args.modosGuias0812 ?? {}
  const refNatural0812 = habilitarGuias0812 && guiaMotorLigado0812(modos0812.g1 ?? OMNI_MULTIBLOCO_REF_NATURAL_0812, casa0812) // KINEO-MOTORES-GUIAS-0812 G1
  const sincroniaAtiva = OMNI_MULTIBLOCO_SINCRONIA_FALA_0612 === true || (habilitarGuias0812 && sincroniaFalaV1Guia0812({ casaExata: casa0812, modo: modos0812.g3 })) // KINEO-MOTORES-GUIAS-0812 G3 (V1)
  const grupos = distribuirCenas(cenasValidas, duracoesBase, sincroniaAtiva, confirmedSequence)
  const totalSegundos = duracoesBase.reduce((a, b) => a + b, 0)
  const pesosDosGrupos = grupos.map((g) => g.reduce((acc, item) => acc + item.peso, 0))
  const duracoes = sincroniaAtiva
    ? duracoesBlocosPorFala0612(
        pesosDosGrupos,
        totalSegundos,
        grupos.map((g) => Math.min(OMNI_BLOCO_MAX_SEGUNDOS, Math.max(OMNI_BLOCO_MIN_SEGUNDOS, g.length * 3))),
      )
    : duracoesBase
  const falasReaisDosGrupos = grupos.map((g) => limpaEspaco(g.map((item) => item.cena.voiceover).filter(Boolean).join(' ')))
  const usarFalaExataDosGrupos =
    sincroniaAtiva &&
    falasReaisDosGrupos.every((f) => f.length > 0) &&
    falasReaisDosGrupos.join(' ') === narracaoCompleta
  const blocos: BlocoOmni0612[] = []
  // KINEO-FALA-X-IMAGEM-BLOCOS-0912 — a fala monta os blocos: palavras pela janela de cada bloco na montagem, plano no segundo da frase
  // CORTE-NA-FALA-LONGO-2612 — com a voz já gravada os instantes são os dela. No roteiro marcado a unidade é a parte do autor: os mesmos planos, na mesma ordem, no segundo da voz
  const partesDoAutor2612 = (vo: string, c: number) => {
    const p = cenasValidas[c]?.partes?.map((x) => limpaEspaco(x.voiceover)) ?? [], junto = p.join(' ')
    return p.length >= 2 && vo.endsWith(junto) ? [vo.slice(0, vo.length - junto.length) + p[0], ...p.slice(1)] : [vo] // a fala escrita antes da 1ª marca fica com a 1ª parte
  }
  // Toda frase, e todo plano que o autor escreveu, continua com a imagem dela: se o bloco não comporta, vêm os blocos de antes. Bloco cheio: duas frases da mesma época dividem um plano; da pergunta,
  // que não tem ação para mostrar, vale o texto da vizinha
  const epoca2612 = (c: number, frase: string) => dataDoPedaco2512(cenasValidas[c]?.epocaDasFrases, frase)
  const juntar2612 = (c: number, a: string, z: string) => (args.manualShots || epoca2612(c, a) !== epoca2612(c, z) ? null : !canDirect(c, z) ? a : !canDirect(c, a) ? z : `${a} ${z}`)
  const pelaVoz2612 = (teto?: number) => args.vozMedida && corteNaFalaLongoVale2612(args.manualShots === true)
    ? planejarNaTrocaDeCena2812({ cenas: cenasValidas, narracaoCompleta, duracoes, palavrasPorSegundo: null, frasesDaCena: args.manualShots ? partesDoAutor2612 : frasesDeAcaoDaCena0612, voz: args.vozMedida, juntar: juntar2612, ...(teto ? { teto } : {}) },
        { minimo: OMNI_BLOCO_MIN_SEGUNDOS, maximo: OMNI_BLOCO_MAX_SEGUNDOS }) // BLOCO-NA-TROCA-DE-CENA-2812
    : null
  let medido2612 = pelaVoz2612()
  const daParte2612 = args.manualShots === true && parteDoAutorLigada2612(args.casaExata === true) // PARTE-DO-AUTOR-2612
  // PARTE-DO-AUTOR-2612 — não coube: saem primeiro os planos a mais das partes longas; depois, um plano por parte até o piso de 2 s cada um, antes de voltar aos blocos sem a voz
  if (!medido2612 && daParte2612) {
    const comOlhares = cenasValidas
    if (cenasValidas.some((c) => c.partes?.some((p) => p.olhar))) {
      cenasValidas = cenasValidas.map((c) => { const p = semOlhares2612(c.partes ?? []); return c.partes ? { ...c, partes: p.length >= 2 ? p : undefined } : c })
      medido2612 = pelaVoz2612()
    }
    medido2612 ??= pelaVoz2612(Math.floor(OMNI_BLOCO_MAX_SEGUNDOS / 2))
    if (!medido2612) cenasValidas = comOlhares
  }
  if (medido2612?.naTroca) duracoes.splice(0, duracoes.length, ...medido2612.blocos.map((b) => b.duracao)) // BLOCO-NA-TROCA-DE-CENA-2812 — daqui em diante valem os blocos que a voz escolheu
  const falaXImagem0912 = medido2612 ?? (!args.manualShots && falaXImagemLigada0912(args.modoFalaXImagem0912 ?? FALA_X_IMAGEM_BLOCOS_0912, args.casaExata === true)
    ? planejarFalaPorBloco0912({ cenas: cenasValidas, narracaoCompleta, duracoes, palavrasPorSegundo: args.palavrasPorSegundo, frasesDaCena: frasesDeAcaoDaCena0612 })
    : null)

  let ultimoPromptAnterior = '', ultimoInteiro2912: string | null = null // KINEO-ULTIMA-ACAO-2912 — o texto maior do mesmo plano
  const continuidade0912 = omniLongoContinuidadeLigada0912(args.casaExata === true) // KINEO-OMNI-LONGO-CONTINUIDADE-0912 — 'internal' = só a casa; cliente byte a byte
  const acaoPrimeiro0912 = omniLongoAcaoPrimeiroLigada0912(args.casaExata === true) // KINEO-OMNI-LONGO-ACAO-PRIMEIRO-0912
  const preparaPlano0912 = acaoPrimeiro0912
    ? (p: string) => acaoAntesDaIdentidade0912(p, { tirarRoupaComum: refs.length > 0 })
    : (p: string) => p
  const visibleObservation = (index: number, prompt: string) => {
    if (!observations?.has(index) && !afterOpening?.has(index)) return false
    const visible = cabePlano1112(preparaPlano0912(corrected[index]))
    return !!visible && (afterOpening?.has(index) || visible.includes(' watches ')) && prompt.includes(visible)
  }
  // Match the original card before it is moved to the end of a shot. Only
  // substitute intact, single-use shots. Split beats must never replay a gesture.
  const gestures = new Map<number, { before: string; after: string }>()
  const last = lines.length - 1
  // A standalone location question ("Where is the key?") is not a denial
  // of an earlier gesture. Keep questions about the action itself protected.
  const asksLocation = aligned && cartoon?.editor && last > 0 && /[.!]$/.test(lines[last-1]) &&
    /^(?:where is the|onde est[áa] [oa]|¿?d[óo]nde est[áa] (?:el|la)) \p{L}+\?$/iu.test(lines[last].trim())
  const editorStory = asksLocation ? lines.slice(0,last) : lines
  const editorLead = aligned && args.manualShots === false && cartoon?.editor?.matches(lines) &&
    !cenasOriginais.some(c => c.stillUrl) && (!args.referencias?.length ||
      (args.referencias.length === 1 && !!cartoon.editor.catalogUrl && args.referencias[0].url === cartoon.editor.catalogUrl &&
        args.referencias[0].descricao === cartoon.lead?.sheet)) &&
    !visuals.some(s => /Keep distinct designs:|@(?:Image|Video|Audio)|<IMAGE_REF_|https?:/i.test(s)) &&
    independentBeats(editorStory) && !unconfirmedClaim(editorStory.join(' ')) ? cartoon.lead : undefined
  const fromEditor = new Map<number, { before: string; after: string }>()
  const middle = confirmedScript && !args.privatePair && !cartoon?.editor && !args.referencias?.length &&
    (autoCast || (args.openingStillOnly === true && cenasOriginais[0].stillUrl && !cenasOriginais.slice(1).some(c => c.stillUrl)))
    ? repeatedMiddleBeat(corrected,lines,eixoCurtoKling4) : undefined
  let memoryChange: typeof middle
  if (confirmedSequence || editorLead || middle) {
    const candidates = [...corrected]
    const confirmed = confirmedSequence && directReturningAction(candidates, lines, autoCast)
    const counts = lines.map(() => 0)
    if (falaXImagem0912) {
      for (const b of falaXImagem0912.blocos) for (const p of b.planos) counts[p.cena]++
    } else {
      for (const group of grupos) for (const p of group) counts[p.indice]++
    }
    candidates.forEach((value, i) => {
      if (counts[i] !== 1 || frasesDeAcaoDaCena0612(lines[i]).length !== 1) return
      if (editorLead && i < editorStory.length) {
        const change = catalogGesture(corrected[i], lines[i], editorLead, eixoCurtoKling4(i))
        if (change) fromEditor.set(i, change)
      }
      const transfer = middle?.index === i && counts[i-1] === 1 && counts[i+1] === 1 ? middle : undefined
      if (transfer) value = transfer.text
      else if (!confirmed || !confirmed.has(i)) return
      const after = preparaPlano0912(value)
      if (Array.from(after).length <= OMNI_SHOT_MAX_CODEPOINTS) {
        gestures.set(i, {before: preparaPlano0912(corrected[i]), after})
        if (transfer) memoryChange = transfer
      }
    })
  }
  // Take the prop colour from the accepted, intact middle shot. An old
  // colour here would suppress the consistency hint across all blocks.
  const memory = aligned ? recurringTraits(cenasValidas.map((c, i) =>
    memoryChange?.index === i ? memoryChange.text : c.prompt), narracaoCompleta, autoCast) : []
  const canBindCast = autoCast && args.manualShots === false && !cartoon?.editor && !cartoon?.lead
  let ending = acaoPrimeiro0912 ? ultimaFraseNarrada0912(frasesDeAcaoDaCena0612(narracaoCompleta)) : null
  // Short phrases merge for timing. An independent closing scene ("She
  // smiles.") must not replay an earlier action just to reach that minimum.
  // This also applies to intact Cartoon shots and protected photo references.
  const independentEnding = confirmedMotion || (aligned && cartoon?.lead && args.manualShots === false)
  if ((independentEnding || canBindCast) && (!falaXImagem0912 || medido2612) && ending && last > 0) { // CORTE-NA-FALA-LONGO-2612 — com a voz medida o fecho do cliente continua o de antes
    const previous = limpaEspaco(lines[last - 1])
    const finalLine = limpaEspaco(lines[last])
    // A single label can end a scene ("locker B. She smiles."). Keep name
    // initials, titles, acronyms and ellipses attached to their continuation.
    const initial = /\b\p{Lu}\.$/u.test(previous) &&
      (/\.\p{Lu}\.$/u.test(previous) || !/^(?:She|He|They|It|Ela|Ele|Ella)\b/.test(finalLine))
    if (ending.endsWith(' ' + finalLine) && /[.!?]$/.test(previous) &&
        !initial && !ABREV_FIM_FRASE_RE.test(previous) && !/(?:\b(?:Jr|vs|etc)\.|\.\.)$/i.test(previous) &&
        (independentEnding || namedWardrobe(visuals,lines,[{cenaIndice:last,prompt:corrected[last]}]))) {
      ending = ultimaFraseNarrada0912(frasesDeAcaoDaCena0612(finalLine))
    }
  }
  // A question in its own final scene must not replay the previous scene.
  // A confirmed response in the same scene remains eligible.
  const closingAllowed = claims
    ? claims[last] === limpaEspaco(lines[last]) || (!!ending && claims[last].toLowerCase().includes(ending.toLowerCase()))
    : !unconfirmedClaim(narracaoCompleta)
  const ultimaFrase0912 = ending && closingAllowed && !unconfirmedClaim(ending) ? ending : null
  let narracaoAnterior0912 = ''
  const heldScenes = new Set<number>()
  let palavraCursor = 0
  const vistas2612 = new Set<string>() // PARTE-DO-AUTOR-2612
  let aMais2612 = 0

  let escrita1112 = contagemVazia1112() // KINEO-ESCRITA-EM-OBJETO-1112
  const ondeParou2712 = new Map<number, { frase: number; depois: number }>() // por cena: a frase do último plano e a seguinte
  // as descrições de cada cena: a de cada parte, no roteiro marcado; senão a da cena
  const cenasDaHora2712 = cenasValidas.map((c) => ({ frases: c.horaDasFrases, descricoes: args.manualShots && (c.partes?.length ?? 0) >= 2 ? c.partes!.map((p) => p.prompt) : [c.prompt] }))
  let horaAnterior2712: Hora2712 | null = null // KINEO-HORA-DO-DIA-2712 — a hora em que o bloco anterior acabou
  for (let b = 0; b < duracoes.length; b++) {
    const duracao = duracoes[b]
    const grupo = grupos[b]
    const falado0912 = falaXImagem0912?.blocos[b] ?? null // KINEO-FALA-X-IMAGEM-BLOCOS-0912
    // Antes de numerar as imagens. No bloco misto, o vínculo continua condicionado à cena.
    const lidos2912 = falado0912?.planos.map((p) => leituraDoPlano2912(cenasValidas[p.cena], args.manualShots && p.frasesNaCena > 1 ? p.ordem ?? 0 : null)) ?? grupo.map((g) => leituraDoPlano2912(cenasValidas[g.indice], null))
    const fotos2812 = fotosAposLeitor2812(refs, lidos2912)
    // a frase que diz o nome de quem saiu não vira plano; as outras, sim: sem elas, o mesmo plano ia duas vezes ao motor
    const dirigir2812 = (i: number, frase: string) => canDirect(i, frase) && !nomeiaQuemSaiu2912(frase, cenasValidas[i]?.semFoto2812)
    const planosExpandidos = falado0912
      ? falado0912.planos.map((pl) => ({
          indice: pl.cena, peso: pl.end - pl.start, dita: pl.frase, segue: pl.continuacao === true, ...(args.manualShots && pl.ordem ? { ordem: pl.ordem } : {}), // PARTE-DO-AUTOR-2612
          ...promptDoPlanoFalado0912(cenasValidas[pl.cena], pl, fotos2812, refNatural0812, preparaPlano0912, confirmedSequence, dirigir2812, medido2612 ? { marcado: args.manualShots === true } : null),
        }))
      : OMNI_MULTIBLOCO_PLANO_POR_FRASE_0612
      ? desdobrarGrupoPorFrase0612(grupo, dirigir2812, duracao, fotos2812, refNatural0812, preparaPlano0912, args.manualShots, daParte2612)
      : grupo.map((g) => ({
          indice: g.indice,
          peso: g.peso, dita: g.cena.voiceover,
          prompt: cabePlano1112( // KINEO-CENA-COM-ACAO-1112
            refNatural0812 ? traduzirRefsNaturaisOmni0812(preparaPlano0912(g.cena.prompt), fotos2812, { casaExata: true, modo: 'public' }) : traduzirRefsNoTexto(preparaPlano0912(g.cena.prompt), fotos2812.length),
          ),
        }))
    // The spoken timeline supersedes the preliminary groups. Retain proof
    // only from the timeline actually used, never from the text of a prompt.
    if (falado0912) {
      for (const p of planosExpandidos) if ('held' in p && p.held) heldScenes.add(p.indice)
    } else {
      for (const p of grupo) if (p.held) heldScenes.add(p.indice)
    }
    // Inspect the actual bounded shot after reference binding and camera
    // direction. Never sacrifice a safety suffix to fit a longer verb.
    const editorShots = new Set<number>()
    for (const p of planosExpandidos) {
      const edit = fromEditor.get(p.indice)
      if (!edit || !p.prompt.includes(edit.before) || p.prompt.indexOf(edit.before) !== p.prompt.lastIndexOf(edit.before)) continue
      const next = p.prompt.replace(edit.before, edit.after)
      if (Array.from(next).length > OMNI_SHOT_MAX_CODEPOINTS) continue
      p.prompt = next
      editorShots.add(p.indice)
    }
    const ultimoPlanoFalaUltimaFrase0912 = !falado0912 || (medido2612 ? !falado0912.planos[falado0912.planos.length - 1]?.continuacao /* CORTE-NA-FALA-LONGO-2612: pela voz o último plano é o da última frase; quando é só a continuação dela, o fecho pediria o gesto outra vez */
      : (falado0912.planos[falado0912.planos.length - 1]?.frase ?? '') === (ultimaFrase0912 ?? '')) // KINEO-FALA-X-IMAGEM-BLOCOS-0912 — voz além da imagem: o último plano fica com a frase que ainda se ouve
    if (!args.manualShots && acaoPrimeiro0912 && duracoes.length > 1 && b === duracoes.length - 1 && planosExpandidos.length > 0 && ultimoPlanoFalaUltimaFrase0912) { // KINEO-OMNI-LONGO-ACAO-PRIMEIRO-0912 — o último plano mostra a última frase
      const ult = planosExpandidos[planosExpandidos.length - 1]
      // A confirmed observation already depicts the last line, including
      // when it was narrated in another language. Do not add a second camera.
      const finalObservation = ult.indice === last && ultimaFrase0912 === limpaEspaco(lines[last]) &&
        visibleObservation(ult.indice, ult.prompt)
      if (!heldScenes.has(ult.indice) && !finalObservation && !editorShots.has(ult.indice) && !nomeiaQuemSaiu2912(ultimaFrase0912, cenasValidas[ult.indice]?.semFoto2812)) {
        ult.prompt = planoFinalComUltimaFrase0912(ult.prompt, ultimaFrase0912, OMNI_SHOT_MAX_CODEPOINTS) // o vínculo da referência e "Mouth closed" ficam; o que não cabe sai do meio
      }
    }
    const porPeso2612 = falado0912 ? [] : timestampsInternos(planosExpandidos.map((g) => g.peso), duracao, sincroniaAtiva ? 3 : 1)
    const tempos = falado0912
      ? falado0912.planos.map((pl) => ({ start: pl.start, end: pl.end })) // KINEO-FALA-X-IMAGEM-BLOCOS-0912 — o segundo em que a frase começa a ser dita
      : daParte2612 ? comPisoDeDois2612(planosExpandidos.map((g) => g.peso), porPeso2612, duracao) : porPeso2612 // PARTE-DO-AUTOR-2612
    // BLOCO-NA-TROCA-DE-CENA-2812 — a divisão original também pode separar duas frases da cena.
    const abertura = medido2612?.blocos[b].planos[0]
    const repeteFoto = BLOCO_NA_TROCA_DE_CENA_2812 === 'public' && abertura && !args.manualShots &&
      (abertura.ordem ?? 0) > 0 && (medido2612?.naTroca || (!args.privatePair && !refs.length &&
        !!cenasValidas[abertura.cena]?.stillUrl && blocos[b - 1]?.planosCurtos[0]?.cenaIndice === abertura.cena))
    const planosCurtos: PlanoCurtoDoBloco0612[] = planosExpandidos.map((g, idx) => {
      // PARTE-DO-AUTOR-2612 — de qual parte do autor é este plano
      const ordem = 'ordem' in g && typeof g.ordem === 'number' ? g.ordem : 0, partes = cenasValidas[g.indice]?.partes, qual = qualParte2612(partes, ordem), fora = (daParte2612 || !!medido2612?.naTroca /* BLOCO-NA-TROCA-DE-CENA-2812 — a virada foi posta no começo desta parte: aberto pela foto da cena, que mostra a parte anterior, o bloco repetia a ação que acabou de passar */) && qual > 0
        || (idx === 0 && repeteFoto)
      vistas2612.add(`${g.indice}:${qual}`); if (partes?.[ordem]?.olhar) aMais2612++
      const lido2912 = falado0912 ? lidos2912[idx] : leituraDoPlano2912(cenasValidas[g.indice], 'ordem' in g ? ordem : null)
      const autor = cenasValidas[g.indice]?.autor3012
      const marca = autor?.partes[qual]
      // Se duas partes viraram um plano só, não trocar as duas pela primeira.
      if (autor && marca && (autor.partes.length === 1 || ('ordem' in g && partes?.length))) {
        const quem = quemEstaNoPlano2612(marca, autor.elenco, [])
        const ausentes = autor.elenco.map(f => f.nome).filter(n => !quem.nomes.includes(n))
        const acao = /[.!?…]$/u.test(marca) ? marca : marca + '.'
        const regra = quem.alguem ? 'Mouth closed, no speaking.' : 'No people, no human figures and no faces anywhere in this shot.'
        const prompt = acao.includes(regra) ? acao : acao + ' ' + regra
        if (prompt.length <= TETO_DO_PLANO_2612) {
          return { cenaIndice: g.indice, start: tempos[idx].start, end: tempos[idx].end, prompt, confirmedAction: true as const,
            foraDaFoto: fora || !g.prompt.includes(marca) ? true as const : undefined, leitura2912: { fora: ausentes, gente: quem.alguem } }
        }
      }
      const shot = { cenaIndice: g.indice, start: tempos[idx].start, end: tempos[idx].end, prompt: g.prompt, ...(fora ? { foraDaFoto: true as const } : {}), ...(lido2912.semFoto2812?.length ? { leitura2912: { fora: lido2912.semFoto2812, gente: lido2912.gente2912 === true } } : {}) }
      // Keep review from reintroducing a gesture on the corrected shot.
      if (editorShots.has(g.indice) || visibleObservation(g.indice, g.prompt)) return { ...shot, confirmedAction: true as const }
      const gesture = gestures.get(g.indice)
      return gesture && gesture.before === g.prompt
        ? { ...shot, prompt: gesture.after, confirmedAction: true as const } : shot
    })

    let narracaoDoBloco: string
    if (falado0912) {
      narracaoDoBloco = falado0912.narracao // KINEO-FALA-X-IMAGEM-BLOCOS-0912 — as palavras ditas na janela do bloco (clip_word_starts)
    } else if (usarFalaExataDosGrupos) {
      narracaoDoBloco = falasReaisDosGrupos[b]
    } else {
      const fimPalavra = b === duracoes.length - 1
        ? todasPalavras.length
        : Math.min(todasPalavras.length, Math.max(palavraCursor + 1, Math.round(((duracoes.slice(0, b + 1).reduce((x, y) => x + y, 0)) / totalSegundos) * todasPalavras.length)))
      narracaoDoBloco = todasPalavras.slice(palavraCursor, fimPalavra).join(' ')
      palavraCursor = fimPalavra
    }

    const cabecalhoPartes: string[] = [
      b === 0
        ? `${duracao}-second ${orientacao} film (Part 1 of ${duracoes.length}), ${planosCurtos.length} shot${planosCurtos.length > 1 ? 's' : ''} with hard cuts. Camera upright, level horizontal horizon.`
        : `${duracao}-second ${orientacao} film (Part ${b + 1} of ${duracoes.length} of one continuous film, continuing seamlessly from Part ${b}), ${planosCurtos.length} shot${planosCurtos.length > 1 ? 's' : ''} with hard cuts. Camera upright, level horizontal horizon. Maintain identical visual style, lighting, color grade and character appearance from Part 1.`,
    ]
    if (falado0912 && planosCurtos.length > 1) cabecalhoPartes.push(OMNI_CLAUSULA_TEMPO_DOS_PLANOS_0912) // KINEO-FALA-X-IMAGEM-BLOCOS-0912
    if (estilo) cabecalhoPartes.push(`STYLE: ${cortaNoTeto(estilo, 420)}.`) // 3D-ADULTO-2812 — com 220 letras a trava chegava cortada ("never mix with."), e a abertura de um filme em 3D saiu em foto
    let etiquetas2712: string[] | null = null
    if (duracoes.length > 1) { // KINEO-HORA-DO-DIA-2712 — o motor não vê o bloco anterior: sem isto a luz é sorteada em cada um
      let descrita2712 = false
      const horas2712 = planosExpandidos.map((g): HoraDoPlano2712 | null => {
        const cena = cenasValidas[g.indice], frases = cena?.horaDasFrases, antes = ondeParou2712.get(g.indice), r = horaDoPedaco2712(frases, g.dita, !antes ? 0 : 'segue' in g && g.segue ? antes.frase : antes.depois)
        if (!frases || !r.hora) return null
        const frase = frases.indexOf(r.hora)
        ondeParou2712.set(g.indice, { frase, depois: r.depois })
        // no plano feito só da frase, a descrição está na foto da cena e vale até a fala, dentro da cena, dizer outra hora
        const soFala = !args.manualShots && canDirect(g.indice, g.dita ?? '') && frases.slice(1, frase + 1).some((f) => f.propria)
        const lida = horaDoPlano2712(cenasDaHora2712, cena.quadrosLidos, { cena: g.indice, descricao: 'ordem' in g && typeof g.ordem === 'number' ? g.ordem : 0, frase, fim: r.fim, soFala })
        if (lida.daDescricao) descrita2712 = true
        return lida.h
      }), diz2712 = horasDoBloco2712(horas2712, b + 1, horaAnterior2712)
      etiquetas2712 = diz2712.etiquetas
      if (diz2712.cabecalho) cabecalhoPartes.push(diz2712.cabecalho)
      if ((diz2712.cabecalho || etiquetas2712 || descrita2712) && b > 0) cabecalhoPartes[0] = cabecalhoPartes[0].replace('visual style, lighting, color grade', 'visual style, color grade') // a luz é a da hora deste bloco, que pode não ser a da Parte 1
      const ultima2712 = horas2712.at(-1) ?? null
      horaAnterior2712 = ultima2712 ? ultima2712.vira ?? ultima2712.hora : null
    }
    // A continuidade é uma peça do cabeçalho. Não cortar o texto depois de juntar o fecho.
    const protagonista = planosCurtos.map(p => cenasValidas[p.cenaIndice]?.autor3012?.elenco.find(f => f.protagonista)?.nome).find(Boolean)
    const semProtagonista = !!protagonista && planosCurtos.every(p => p.leitura2912?.fora.includes(protagonista))
    if (semProtagonista) cabecalhoPartes[0] = cabecalhoPartes[0].replace(' and character appearance from Part 1.', ' from Part 1.')
    if (b > 0 && ultimoPromptAnterior && !semProtagonista) {
      const sufixoLugar = OMNI_MULTIBLOCO_PLANO_POR_FRASE_0612 && mudaDeLugarNoBloco0612(planosCurtos[0]?.prompt ?? '', ultimoPromptAnterior)
        ? ' — HARD CUT TO THE NEW LOCATION IN SHOT 1 BELOW (do not stay in the previous room).'
        : '.'
      const ultima2912 = continuidade0912 ? ultimaAcao2912(ultimoPromptAnterior, { inteiro: ultimoInteiro2912, estilo }) : resumoContextoAnterior(ultimoPromptAnterior) // KINEO-ULTIMA-ACAO-2912 — a última AÇÃO, ou nada: nunca o estilo nem outra frase da casa
      if (ultima2912) cabecalhoPartes.push(`CONTINUING IMMEDIATELY AFTER: ${continuidade0912 ? semPontoFinal0912(ultima2912) : ultima2912}${sufixoLugar}`)
    }
    const refsDoBloco = fotosDoBloco2812(refs, planosCurtos.map((p) => ({ texto: p.prompt, semFoto2812: p.leitura2912?.fora, cena: cenasValidas[p.cenaIndice]?.prompt ?? '' })), !!args.manualShots || !!cartoon?.editor || !!cartoon?.lead) // FOTO-SO-ONDE-APARECE-2812
    // Sem a foto, o resumo da parte anterior também não pode trazer a pessoa pelo nome.
    const antes2812 = refsDoBloco.length === refs.length ? -1 : cabecalhoPartes.findIndex((p) => p.startsWith('CONTINUING IMMEDIATELY AFTER:') && refs.some((r) => nomePrincipalDaRef0612(r)?.tokens.some((k) => semAcento2812(p).toLowerCase().includes(semAcento2812(k).toLowerCase()))))
    if (antes2812 >= 0) cabecalhoPartes.splice(antes2812, 1)
    const cast = cartoon ? {
      identity: cartoonIdentity(cartoon, planosCurtos, estilo),
      references: '',
      names: refsDoBloco.map(r => nomePrincipalDaRef0612(r)?.completo ?? ''),
    } : undefined
    if (cast) cabecalhoPartes.push(cast.identity)
    if (refsDoBloco.length > 0) {
      const listaRefs = refNatural0812
        ? refsDoBloco.map((r, idx) => rotuloRefNaturalOmni0812(r, idx)).join('; ')
        : refsDoBloco.map((r, idx) => rotuloRef(r, idx)).join('; ')
      if (cast) {
        cast.references = 'REFERENCES: ' + listaRefs + '.'
        cabecalhoPartes.push(cast.references)
      } else cabecalhoPartes.push(acaoPrimeiro0912
        ? `REFERENCES: ${listaRefs}. ${OMNI_LONGO_REGRA_FIGURINO_0912}`
        : `REFERENCES: ${listaRefs}. Keep each reference's exact face, age, hair, headwear and outfit identical across every shot where it appears.`)
    }
    if (acaoPrimeiro0912) { // KINEO-OMNI-LONGO-ACAO-PRIMEIRO-0912 — equipamento vestido nesta Parte (o tirado antes sai), com ou sem referência
      const equip0912 = (({ herdado, novo }) => clausulaEquipamento0912(herdado, novo))(equipamentoDaParte0912(narracaoAnterior0912, narracaoDoBloco))
      if (equip0912) cabecalhoPartes.push(equip0912)
      narracaoAnterior0912 = `${narracaoAnterior0912} ${narracaoDoBloco}`
    }
    if (habilitarGuias0812) {
      const continuo0812 = clausulaContinuoBlocoOmni0812(planosCurtos.length, { casaExata: casa0812, modo: modos0812.g3 })
      if (continuo0812) cabecalhoPartes.push(continuo0812)
      const heranca0812 = clausulaHerancaPersonagensOmni0812(refsDoBloco, { casaExata: casa0812, modo: modos0812.g7 })
      if (!cast && heranca0812) cabecalhoPartes.push(heranca0812)
    }

    if (continuidade0912 && duracoes.length > 1 && b === duracoes.length - 1) cabecalhoPartes.push(OMNI_LONGO_CLAUSULA_DESFECHO_0912) // KINEO-OMNI-LONGO-CONTINUIDADE-0912 — desfecho na última Parte
    const cabecalhoFinal = aplicarCabecalhoSemDialogoOmni0812(cabecalhoPartes.join(' '), { casaExata: casa0812, modo: modos0812.g2 }) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112 — G2 fora do 'habilitarGuias0812' (que só a casa recebe)
    const linhas = planosCurtos.map((pl, idx) => `${pl.start}-${pl.end} s (shot ${idx + 1}, hard cut): ${pl.prompt}`)
    // KINEO-ESCRITA-EM-OBJETO-1112 — o texto que o plano manda escrever sai do pedido; objeto de escrita = escrita borrada; texto que a narração pede (até 4 palavras) fica legível
    const planoLongo = planosCurtos.some(p => p.prompt.length > OMNI_SHOT_MAX_CODEPOINTS && cenasValidas[p.cenaIndice]?.autor3012)
    const escritaDoBloco1112 = escritaEmObjetoNoBloco1112(`${cabecalhoFinal}\n${linhas.join('\n')}`, narracaoCompleta, { modo: args.modoEscritaEmObjeto1112 ?? ESCRITA_EM_OBJETO_1112, casaExata: args.casaExata === true, tetoDoPlano: planoLongo ? TETO_DO_PLANO_2612 : OMNI_SHOT_MAX_CODEPOINTS })
    escrita1112 = somaContagem1112(escrita1112, escritaDoBloco1112.contagem)
    // Optional hints must never replace a reference, truncate a shot or trigger fallback.
    const cenaDoStill = planosCurtos[0]?.foraDaFoto ? null /* PARTE-DO-AUTOR-2612 — o bloco começa noutra parte da cena, que a foto não mostra: parte do texto */ : falado0912 ? cenasValidas[falado0912.planos[0]?.cena ?? -1] : grupo[0]?.cena // KINEO-FALA-X-IMAGEM-BLOCOS-0912
    const stillInicial = cenaDoStill?.stillUrl && /^https?:\/\//i.test(cenaDoStill.stillUrl) ? cenaDoStill.stillUrl : null
    const photoDirected = aligned && !args.manualShots && !!(refsDoBloco.length || stillInicial)
    const visibleMemory = photoDirected ? propMemory(memory) : memory
    const design = !aligned || !planosCurtos.length || (DETAIL_MEMORY_1312 === 'internal' && !casa0812)
      ? memoryForShots(visibleMemory, planosCurtos.map(p => p.prompt))
      : blockMemory(visibleMemory, planosCurtos.map(p => p.prompt),
      cenasValidas.map(c => c.voiceover), planosCurtos[0].cenaIndice, planosCurtos[planosCurtos.length - 1].cenaIndice)
    const passage = crossing >= 0 && planosCurtos.some(p => p.cenaIndice === crossing && /\b(?:door|doorway|hatch)\b/i.test(p.prompt))
      ? 'For the crossing, keep the same door open with matching hinges. Pass through the clear gap, never the solid panel. Do not repeat the opening.' : ''
    const hint = [design, passage].filter(Boolean).join(' ')
    const original = escritaDoBloco1112.prompt
    const withMemory = hint && original.length + 1 + hint.length <= OMNI_PROMPT_MAX_CHARS
      ? original.replace('\n', ' ' + hint + '\n') : original
    const camera = autoCast && planosCurtos.length && (!hint || withMemory !== original)
      ? [cameraNotes(planosCurtos.map(p => p.prompt)), matchMovement(cenasValidas.map(c => c.prompt),
          narracaoCompleta, planosCurtos[0].cenaIndice, planosCurtos[planosCurtos.length - 1].cenaIndice)]
          .filter(Boolean).join(' ') : ''
    let promptBloco = camera && withMemory.length + 1 + camera.length <= OMNI_PROMPT_MAX_CHARS
      ? withMemory.replace('\n', ' ' + camera + '\n') : withMemory
    if (promptBloco.length > OMNI_PROMPT_MAX_CHARS) return null
    if (canBindCast) {
      const note = namedCastMemory(visuals,lines,planosCurtos)
      if (note && promptBloco.length + 1 + note.length <= OMNI_PROMPT_MAX_CHARS)
        promptBloco = promptBloco.replace('\n', ' ' + note + '\n')
    }
    if (photoDirected) {
      const note = photoContinuity(planosCurtos.map(p => p.prompt), refsDoBloco.length, narracaoCompleta,
        !refsDoBloco.length && args.manualShots === false && !cartoon?.editor && !cartoon?.lead
          ? planosCurtos.map(p => lines[p.cenaIndice]) : undefined)
      if (note && promptBloco.length + 1 + note.length <= OMNI_PROMPT_MAX_CHARS) {
        // Keep this inside the removable reference clause. A retry without
        // images must never refer to a photograph that was not submitted.
        if (cast?.references) {
          if (promptBloco.split('\n')[0].includes(cast.references)) {
            promptBloco = promptBloco.replace(cast.references, match => match + ' ' + note)
            cast.references += ' ' + note
          }
        } else if (!refsDoBloco.length || promptBloco.split('\n')[0].includes('REFERENCES:')) {
          promptBloco = promptBloco.replace('\n', ' ' + note + '\n')
        }
      }
    }
    // KINEO-PLANO-DO-GEMINI-2612 — o bloco está pronto, como sempre. Aqui só se guarda, por plano que saiu como nasceu, a linha pronta e a linha maior
    const linhasProntas2612 = promptBloco.split('\n').flatMap((linha) => { const m = LINHA_DO_PLANO_2612.exec(linha); return m ? [m[2]] : [] })
    const trocas2612 = linhasProntas2612.length !== planosCurtos.length ? [] : planosExpandidos.flatMap((g, i): TrocaDaCamera2612[] => {
      const camera = (g as { camera?: { nasceu: string; inteiro: string } }).camera
      if (!camera || planosCurtos[i].prompt !== camera.nasceu) return []
      const para = linhaMaior2612(camera.inteiro, linhasProntas2612[i], refsDoBloco, refNatural0812, narracaoCompleta, { modo: args.modoEscritaEmObjeto1112 ?? ESCRITA_EM_OBJETO_1112, casaExata: args.casaExata === true })
      return para ? [{ plano: i, de: linhasProntas2612[i], para }] : []
    })
    const model = refsDoBloco.length > 0 ? GEMINI_OMNI_REF_MODEL_0212 : stillInicial ? GEMINI_OMNI_I2V_MODEL : GEMINI_OMNI_T2V_MODEL
    const input: Record<string, unknown> = refsDoBloco.length > 0
      ? { prompt: promptBloco, image_urls: refsDoBloco.map((r) => r.url.trim()), aspect_ratio: aspect, resolution: '720p', duration: duracao }
      : stillInicial
        ? { prompt: promptBloco, image_url: stillInicial, aspect_ratio: aspect, resolution: '720p', duration: duracao }
        : { prompt: promptBloco, aspect_ratio: aspect, resolution: '720p', duration: duracao }

    blocos.push({
      ...(semProtagonista && { semProtagonista }),
      ...(cast && { cartoon: cast }),
      indice: b,
      totalBlocos: duracoes.length,
      duration: duracao,
      aspectRatio: aspect,
      model,
      input,
      cenasIndices: Array.from(new Set(planosCurtos.map((p) => p.cenaIndice))),
      planosCurtos,
      ...(trocas2612.length ? { trocas2612 } : {}),
      ...(etiquetas2712 ? { etiquetasDaHora2712: etiquetas2712 } : {}),
      narracaoDoBloco,
    })
    ultimoPromptAnterior = planosCurtos[planosCurtos.length - 1]?.prompt ?? ultimoPromptAnterior
    const camera2912 = (planosExpandidos[planosExpandidos.length - 1] as { camera?: { nasceu: string; inteiro: string } } | undefined)?.camera
    ultimoInteiro2912 = camera2912 && camera2912.nasceu === ultimoPromptAnterior ? camera2912.inteiro : null // só do plano que saiu como nasceu
  }

  // Mark both the establishing gesture and its later result for review.
  // The first block was already assembled when the continuation was found.
  if (heldScenes.size) for (const block of blocos) for (const shot of block.planosCurtos) {
    if (heldScenes.has(shot.cenaIndice)) shot.confirmedSequenceBeat = true
  }

  // A scene may be distributed over multiple cuts or even two blocks. Do
  // not replay a gesture or assign it to the wrong half of a split scene.
  if (aligned && !args.manualShots) {
    const appearances = lines.map(() => 0)
    for (const block of blocos) for (const shot of block.planosCurtos) appearances[shot.cenaIndice]++
    for (const block of blocos) {
      const notes = block.planosCurtos.map((p, i) => appearances[p.cenaIndice] === 1 && canDirect(p.cenaIndice, lines[p.cenaIndice])
        ? contactDirection(p.prompt, lines[p.cenaIndice], i + 1) : '').filter(Boolean).join(' ')
      const base = block.input.prompt
      if (notes && typeof base === 'string' && base.length + 1 + notes.length <= OMNI_PROMPT_MAX_CHARS) {
        block.input.prompt = base.replace('\n', ' ' + notes + '\n')
      }
    }
  }
  const custo = custoOmniMultiBloco0612(totalSegundos, { comFolha: refs.length > 0, ...(medido2612?.naTroca ? { blocos: duracoes } : {}) })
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
    ...(Object.values(escrita1112).some((n) => n > 0) ? { escritaEmObjeto1112: { versao: ESCRITA_EM_OBJETO_1112_VERSAO, ...escrita1112 } } : {}), // KINEO-ESCRITA-EM-OBJETO-1112
    ...(medido2612 && args.vozMedida ? { corteNaFala2612: { versao: medido2612.versao, vozMedidaSegundos: args.vozMedida.segundos, vozNoFilmeSegundos: medido2612.falaTotalSegundos, juntas: medido2612.juntas ?? 0, cortes: medido2612.blocos.flatMap((b) => b.planos.map((p): [number, number, number, 0 | 1] => [b.indice, p.start, p.falaInicio, p.continuacao ? 1 : 0])), ...(medido2612.naTroca ? { naTroca2812: medido2612.naTroca } : {}) } } : {}), // CORTE-NA-FALA-LONGO-2612
    ...(args.manualShots ? { partesDoAutor2612: { partes: cenasValidas.reduce((n, c) => n + Math.max(1, semOlhares2612(c.partes ?? []).length), 0), comPlano: vistas2612.size, aMais: aMais2612 } } : {}), // PARTE-DO-AUTOR-2612
    ...(falaXImagem0912 && !medido2612 ? { falaXImagem0912: { versao: falaXImagem0912.versao, palavrasPorSegundo: falaXImagem0912.palavrasPorSegundo, falaTotalSegundos: falaXImagem0912.falaTotalSegundos, imagemSegundos: falaXImagem0912.imagemSegundos } } : {}), // KINEO-FALA-X-IMAGEM-BLOCOS-0912
  }
}

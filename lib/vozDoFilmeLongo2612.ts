// CORTE-NA-FALA-LONGO-2612 — a voz do filme em blocos, gravada e medida ANTES do vídeo, para cada plano começar quando ela começa a frase dele.
//
// O modelo é medirFalaDoKling4Trial, do filme de 15 s: a mesma voz, na mesma chave do cache que o /api/compose lê (a montagem não grava de novo), prazo próprio e nunca lança. O que muda aqui:
//   1. ela é gravada ao lado das fotos das cenas, e só se espera por ela na hora de planejar os blocos;
//   2. no inglês a montagem refaz a voz curta mais devagar e a longa mais depressa, para caber na imagem. Medido em 26/12: refazer às vezes grava OUTRA tomada, e o mesmo texto saiu com 29,5 s numa e 26,8 s na
//      outra; os instantes da primeira não servem para a segunda. Então a voz já fica pronta aqui no ritmo final, com as contas da montagem (a mesma tomada, esticada, sem gravar de novo), e a velocidade vai assinada:
//      a montagem acha essa voz no cache, vê que ela cabe e não refaz nada. Se nem assim ela couber (curta ou longa demais), a montagem gravaria outra: não há o que medir, e os cortes ficam os de antes;
//   3. a voz vai assinada (narration_voice), como no filme de 15 s: sem isso a montagem feita pelo servidor, que não recebe o `vertical`, procurava outra chave e gravava outra tomada.
// Sem voz a tempo, ou com texto que não bate: null, e os blocos são planejados como antes.
import { stripScriptMarkers, salvageScriptNarration } from '@/lib/scriptParser'
import { campoDaVozAssinada, verticalComoOCompose, vozAssinadaDoClaim, vozQueOComposeEscolhe, type VozDoFilmeCurto } from '@/lib/vozDoFilmeCurto'
import type { NarrationLanguage } from '@/lib/textLanguage'
import type { PalavraDaVoz2612 } from '@/lib/cinematic/corteNaFala2612'
import type { VozMedidaDoLongo2612 } from '@/lib/cinematic/corteNaFalaLongo2612'
import { aceleracaoDaVozNoMultiBloco0912, blocosDe0912, imagemUtilDoMultiBloco0912, reguaDoMultiBloco0912 } from '@/lib/cinematic/reguaMultiBloco0912'
import { desaceleracaoDaVoz1112 } from '@/lib/cinematic/vozLentaMultiBloco1112'
import { imagemLentaParaOFim2412 } from '@/lib/cinematic/fimInteiroImagemLenta2412'
import { modoPara2612, vale2612 } from '@/lib/cinematic/chaveCasa2612'
import { aceleracaoNaOrdem2612, ORDEM_DO_FIM_2612 } from '@/lib/cinematic/ordemDoFim2612'
import { FOLGA_NO_FIM_2612, totalComFolga2612, velocidadeQueGuardaAsEntradas2612 } from '@/lib/cinematic/folgaNoFim2612'
import { FIM_DA_VOZ_2612, fimDaVoz2612 } from '@/lib/fimDaVoz2612'
import { notaDaVoz2212 } from '@/lib/vozConferida2212'
import { acelerarPronta2912 } from '@/lib/create/ritmoNarracao2912'

/** Desde que a gravação começou. Um filme de 60 s leva perto de 30 s, e as fotos das cenas levam isso ou mais. */
export const PRAZO_DA_VOZ_LONGA_2612_MS = 60_000
/** Quanto os blocos esperam, no máximo, quando as fotos acabam antes da voz. */
export const ESPERA_DA_VOZ_LONGA_2612_MS = 20_000

interface VozNoFilme2612 { segundos: number; alvoSegundos: number; lingua: string; velocidade: number; persona: number; casa?: boolean; pronta2912?: boolean }

/** O fator de ritmo que a montagem (/api/compose) aplicaria nesta voz: acima de 1 mais depressa, abaixo mais devagar, 1 = fica como está. No filme de cliente fora do inglês ela não mexe; no da casa, em toda língua, a imagem cede antes da voz (KINEO-ORDEM-DO-FIM-2612). */
export function ritmoNaMontagem2612(a: VozNoFilme2612, blocos: readonly number[] | null = null): number {
  const comRegua = reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: a.persona, speed: a.velocidade, language: a.lingua }) !== null, naOrdem = modoPara2612(ORDEM_DO_FIM_2612, a.casa)
  if (!comRegua && naOrdem === 'off') return 1
  const util = imagemUtilDoMultiBloco0912({ segundos: a.alvoSegundos, blocos })
  const ajuste = a.pronta2912 && naOrdem !== 'off' && a.lingua === 'en' ? acelerarPronta2912(a.segundos, a.alvoSegundos) : null
  const rapida = ajuste ?? aceleracaoNaOrdem2612({ vozSegundos: a.segundos, blocos: blocosDe0912({ segundos: a.alvoSegundos, blocos }), modo: naOrdem }) ?? aceleracaoDaVozNoMultiBloco0912({ vozSegundos: a.segundos, imagemUtilSegundos: util })
  if (rapida.precisa) return rapida.fator
  if (!comRegua || a.pronta2912) return 1
  const lenta = desaceleracaoDaVoz1112({ vozSegundos: a.segundos, alvoSegundos: a.alvoSegundos, imagemUtilSegundos: util, velocidadeAtual: a.velocidade, personaSpeed: a.persona })
  return lenta.precisa ? lenta.fator : 1
}

/**
 * Quantos segundos de imagem a voz cobre no filme montado. Se ela passar da imagem, os blocos tocam mais devagar (lib/compose), e um segundo de voz cobre menos imagem.
 * No filme da casa também quando cabe: ele acaba meio segundo depois da voz e, para nenhum bloco entrar atrasado por isso, a imagem cede um pouco (KINEO-FOLGA-NO-FIM-2612).
 * NaN = com esses blocos a montagem ainda mudaria o ritmo da voz, e isso pode ser outra tomada: os instantes desta não servem.
 */
export function vozNaImagem2612(a: VozNoFilme2612, blocos: readonly number[], palavras: readonly PalavraDaVoz2612[] = []): number {
  if (ritmoNaMontagem2612(a, blocos) !== 1) return NaN
  const voz = a.segundos, total = Math.ceil(voz * 10) / 10
  const comFolga = Math.max(a.pronta2912 ? a.alvoSegundos : 0, totalComFolga2612(total, voz, modoPara2612(FOLGA_NO_FIM_2612, a.casa)))
  const lenta = (velocidadeMaxima: number) => imagemLentaParaOFim2412({ omniMultiBloco: true, velocidadeMaxima, vozSegundos: comFolga, clipSeconds: blocos, ...(comFolga > total ? { respiro: 0 } : {}), ...(vale2612(ORDEM_DO_FIM_2612, a.casa) ? { caudaLenta: true } : {}) })?.velocidade ?? 1
  let velocidade = lenta(1)
  // cada bloco entra na primeira palavra dita depois da imagem dos anteriores; mais lenta a imagem, mais tarde essa palavra: duas ou três voltas bastam
  for (let volta = 0; volta < 4 && comFolga > total; volta++) {
    let passou = 0
    const entradas = blocos.map((s, i) => { const de = passou / velocidade; passou += s - 0.16; return i === 0 ? 0 : Math.max(de, palavras.find((p) => p.start >= de)?.start ?? 0) })
    const nova = lenta(velocidadeQueGuardaAsEntradas2612(comFolga, blocos, entradas))
    if (nova === velocidade) break
    velocidade = nova
  }
  return voz * velocidade
}

/** A montagem confere a voz guardada: a fala embolada, e no filme da casa a que perdeu a última palavra, ela grava de novo. Os cortes seriam os de outra tomada. */
export function vozSeraRegravada2612(a: { roteiro: string; palavras: readonly PalavraDaVoz2612[]; segundos: number; lingua: string; casa?: boolean }): boolean {
  const ouvidas = a.palavras.map((w) => ({ word: w.word, start: w.start, end: w.end ?? w.start }))
  return notaDaVoz2212(a.roteiro, ouvidas, a.lingua).estado === 'embolada' || (vale2612(FIM_DA_VOZ_2612, a.casa) && fimDaVoz2612(a.roteiro, ouvidas, a.segundos, a.lingua).estado === 'falta')
}

/** O que a gravação usa (injetável no teste): as funções da voz da montagem. */
export interface DepsDaVozLonga2612 {
  aquecivel: (a: { script: string; speed: number; vertical: string | undefined; language: NarrationLanguage; quality: string; log?: string; genero?: 'male' | 'female' | null }) => { chave: string; produzir: () => Promise<boolean> } | null
  lookup: (chave: string) => Promise<{ audioDuration: number; words?: readonly PalavraDaVoz2612[] } | null>
  /** A velocidade da persona que a TTS aplica (1 na voz Gemini): a montagem a usa para não arrastar a voz. */
  persona: (script: string, vertical: string | undefined, language: NarrationLanguage, genero: 'male' | 'female' | null) => number
}
async function depsDeProducao(): Promise<DepsDaVozLonga2612> {
  const [{ vozClassicaAquecivel }, { lookupCachedVoiceover, velocidadeDaPersonaNaTts1112 }] = await Promise.all([import('@/lib/audioNoCliqueServer'), import('@/lib/compose')])
  return { aquecivel: vozClassicaAquecivel, lookup: lookupCachedVoiceover, persona: (s, v, l, g) => velocidadeDaPersonaNaTts1112(s, v, 'cinematic', l, g) }
}

export interface PedidoDaVozLonga2612 {
  chaveUnica0101?: (chave: string) => void
  /** false = este filme não se corta pela voz medida: nada é gravado e tudo abaixo devolve null. */
  ligada: boolean
  /** O roteiro é falado como está? Sem isto e sem velocidade própria, a montagem o reescreve antes da voz, e não há o que medir. */
  verbatim: boolean
  pronta2912?: boolean
  velocidadeDoRoteiro: unknown
  /** O `vertical` do pedido, que escolhe a voz na montagem. */
  vertical: unknown
  /** A voz já decidida (filme de 15 s), quando existe: é a que vai assinada. */
  voz?: VozDoFilmeCurto | null
  lingua: NarrationLanguage
  qualidade: string
  genero?: 'male' | 'female' | null
  /** A duração pedida, a mesma que a montagem recebe. */
  alvoSegundos: number
  /** A conta exata da casa: na montagem valem as peças do fim do filme. */
  casa?: boolean
  log?: string
}
/** 'ritmo' = curta ou longa demais: nem no ritmo que a montagem pede ela caberia, e a montagem gravaria outra. */
export type EstadoDaVozLonga2612 = 'fora' | 'medida' | 'sem_voz' | 'texto_mudou' | 'prazo' | 'ritmo'
/** Para o registro do filme: só o estado e números, nunca o texto. `ritmo` = a velocidade assinada, quando a voz já foi deixada no ritmo final. */
export interface RelatoDaVozLonga2612 { estado: EstadoDaVozLonga2612; espera_ms: number; voz_segundos: number | null; ritmo: number | null }
/** Os campos do pedido assinado que fazem a montagem falar a voz medida. */
export interface VozAssinadaDoLongo2612 { narration_voice: ReturnType<typeof campoDaVozAssinada>; speed?: number }

const limpa = (t: string) => t.replace(/\s+/gu, ' ').trim()
const falada = (bruto: string) => stripScriptMarkers(bruto) || (bruto.trim() ? salvageScriptNarration(bruto) : '') // ≡ compose
type Medida2612 = { voz: VozMedidaDoLongo2612; ritmo: number | null }

async function gravarEMedir2612(p: PedidoDaVozLonga2612, voz: VozDoFilmeCurto, narracao: string, deps?: DepsDaVozLonga2612): Promise<Medida2612 | 'ritmo' | null> {
  const script = falada(narracao)
  const assinada = script ? vozAssinadaDoClaim({ narration_voice: campoDaVozAssinada(voz), speed: p.velocidadeDoRoteiro }) : null
  if (!assinada) return null
  const s = Number(assinada.speed), explicita = Number.isFinite(s) && s > 0 ? Math.max(0.7, Math.min(1.3, s)) : null // ≡ compose
  if (explicita === null && !p.verbatim) return null
  const d = deps ?? await depsDeProducao(), genero = p.genero ?? null, persona = d.persona(script, assinada.vertical, p.lingua, genero)
  const gravar = async (velocidade: number) => {
    const g = d.aquecivel({ script, speed: velocidade, vertical: assinada.vertical, language: p.lingua, quality: p.qualidade, log: p.log, ...(genero ? { genero } : {}) })
    if (!g || !(await g.produzir())) return null
    let chave = g.chave
    let pronta = await d.lookup(chave)
    if (p.chaveUnica0101) {
      if (!pronta) {
        const { chaveDaReserva2212 } = await import('@/lib/vozGemini2212')
        chave = chaveDaReserva2212(chave)
        pronta = await d.lookup(chave)
      }
      p.chaveUnica0101(chave)
    } // só a chave principal: a voz de reserva não é a que a montagem vai usar
    if (!pronta?.words?.length || !(pronta.audioDuration > 0.5) || vozSeraRegravada2612({ roteiro: script, palavras: pronta.words, segundos: pronta.audioDuration, lingua: p.lingua, casa: p.casa })) return null
    return { palavras: pronta.words, noFilme: { segundos: pronta.audioDuration, alvoSegundos: p.alvoSegundos, lingua: p.lingua, velocidade, persona, casa: p.casa === true, pronta2912: p.pronta2912 } }
  }
  type Gravada = NonNullable<Awaited<ReturnType<typeof gravar>>>
  const medida = (g: Gravada, ritmo: number | null): Medida2612 => ({ voz: { segundos: g.noFilme.segundos, palavras: g.palavras, naImagem: (blocos) => vozNaImagem2612(g.noFilme, blocos, g.palavras) }, ritmo })
  const natural = await gravar(explicita ?? 1)
  if (!natural) return null
  if (p.chaveUnica0101) return medida(natural, null)
  const fator = ritmoNaMontagem2612(natural.noFilme)
  if (fator === 1) return medida(natural, null)
  const ritmo = Math.round(natural.noFilme.velocidade * fator * 1000) / 1000
  // a mesma tomada, esticada: dá para saber antes se ela vai caber, sem gravar à toa
  const noRitmo = ritmoNaMontagem2612({ ...natural.noFilme, segundos: natural.noFilme.segundos / fator, velocidade: ritmo }) === 1 ? await gravar(ritmo) : null
  return noRitmo && ritmoNaMontagem2612(noRitmo.noFilme) === 1 ? medida(noRitmo, ritmo) : 'ritmo'
}

export interface VozDoLongo2612 {
  /** Começa a gravar e segue; quem chamou não espera. */
  comecar: (narracao: string) => void
  /** A voz medida desta narração, ou null (o motivo fica no relato). Se a gravação não começou, começa aqui. Nunca lança. */
  esperar: (narracao: string, esperaMaxMs?: number) => Promise<VozMedidaDoLongo2612 | null>
  relato: () => RelatoDaVozLonga2612
  /** O que o pedido assinado leva para a montagem, pela aba ou pelo servidor, falar a voz medida. null = não foi medida. */
  assinada: () => VozAssinadaDoLongo2612 | null
}

export function abrirVozDoLongo2612(p: PedidoDaVozLonga2612, deps?: DepsDaVozLonga2612): VozDoLongo2612 {
  let curso: { texto: string; desde: number; voz: VozDoFilmeCurto; medida: Promise<Medida2612 | 'ritmo' | null> } | null = null
  let relato: RelatoDaVozLonga2612 = { estado: 'fora', espera_ms: 0, voz_segundos: null, ritmo: null }
  const comecar = (narracao: string) => {
    const texto = limpa(narracao)
    if (!p.ligada || !texto || curso?.texto === texto) return
    const vertical = verticalComoOCompose(p.vertical) ?? null
    const voz = p.voz ?? { ...vozQueOComposeEscolhe({ narration: texto, vertical, tier: 'cinematic', language: p.lingua }), vertical, speedFactor: 1 }
    curso = { texto, desde: Date.now(), voz, medida: gravarEMedir2612(p, voz, narracao, deps).catch((e) => { console.warn('[cinematic] CORTE-NA-FALA-LONGO-2612 voz não medida, os blocos seguem como antes:', e instanceof Error ? e.message : String(e)); return null }) }
  }
  const esperar = async (narracao: string, esperaMaxMs = ESPERA_DA_VOZ_LONGA_2612_MS): Promise<VozMedidaDoLongo2612 | null> => {
    if (!p.ligada) return null
    const mudou = curso !== null && curso.texto !== limpa(narracao)
    comecar(narracao)
    if (!curso) return null
    const inicio = Date.now(), resta = Math.max(0, Math.min(esperaMaxMs, curso.desde + PRAZO_DA_VOZ_LONGA_2612_MS - inicio))
    let relogio: ReturnType<typeof setTimeout> | undefined
    const r = await Promise.race([curso.medida, new Promise<'prazo'>((passou) => { relogio = setTimeout(() => passou('prazo'), resta) })])
    if (relogio !== undefined) clearTimeout(relogio)
    const pronta = typeof r === 'string' ? null : r
    relato = { estado: typeof r === 'string' ? r : pronta ? 'medida' : mudou ? 'texto_mudou' : 'sem_voz', espera_ms: Date.now() - inicio, voz_segundos: pronta ? Math.round(pronta.voz.segundos * 100) / 100 : null, ritmo: pronta?.ritmo ?? null }
    return pronta?.voz ?? null
  }
  return { comecar, esperar, relato: () => relato, assinada: () => (curso && relato.estado === 'medida' ? { narration_voice: campoDaVozAssinada(curso.voz), ...(relato.ritmo !== null ? { speed: relato.ritmo } : {}) } : null) }
}

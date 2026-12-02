// KINEO-FALA-15S-GRATIS-0212 [dono 02/12: "Tudo recomendado"] — o roteiro do filme grátis de 15 s ESCRITO PELO NOSSO ESCRITOR que passa do
// que cabe em 15 s é REESCRITO inteiro, mais curto, para o filme ficar com 15 s no Gemini Omni (que só faz 3 a 15 s).
// Módulo puro: sem rede, sem banco. O escritor (/api/generate-script) injeta a chamada ao modelo e a medida de cada versão.
//
// Onde age (o ponto mínimo): no escritor, DEPOIS da nova tentativa e da apara que ele já faz (KINEO-K4-FAIXA-TETO-0511), e só quando a
// faixa do filme grátis existe (faixaDoKling4ParaOPedido: grátis, 1º filme, 15 s, Seedance/Omni) — os dois fluxos passam por ali:
// (a) script_mode 'ai' no servidor (escreverIdeiaNoServidor chama o mesmo /api/generate-script) e (b) a tela chama o escritor e manda o
// texto. É antes de qualquer imagem: o roteiro novo gera as cenas, os stills e a voz (reescrever depois da medida da voz desalinharia as
// imagens; ali já existe o encaixe KINEO-K4-SEMPRE-0511, que segue como rede de segurança).
//
// A régua (em palavras, porque o escritor não ouve a voz; quem decide no fim continua sendo a voz MEDIDA na rota):
//   · passo = o da faixa: faixa.max é ⌊15,5 s × passo real da voz mais lenta⌋, então passo ≈ (max + 0,5) / 15,5 (en: 32 → 2,10 pal/s);
//   · gatilho: fala estimada acima de 15,5 s (en: 33+ palavras) — a mesma fronteira da medição; dentro da faixa, nada muda;
//   · alvo: 13,8 a 14,5 s, mas NUNCA abaixo do piso da faixa (o piso protege a voz mais rápida e o portão da reserva; na dúvida o filtro
//     não age): en pede 31 palavras (≈ 14,8 s);
//   · adota só dentro da faixa inteira [piso, teto] — a mesma janela em que um roteiro ORIGINAL já fica como está (volta 1 da CEO 02/12:
//     recusar uma reescrita de 32 em en era incoerente com aceitar o original de 32) — e com a estrutura inteira
//     (mesmas seções, frases inteiras, o mesmo PAYOFF com a resposta — a régua da apara). Nada é cortado: é o roteiro inteiro mais enxuto.
//   · no máximo 2 chamadas ao escritor, cada uma com 3 candidatos (n: 3); o laço mede os candidatos na ordem e adota o PRIMEIRO que serve; sem tempo na rota, recusa do modelo ou nenhuma que sirva = o roteiro de antes, byte a byte.
// Interruptor FALA_15S_GRATIS_0212: 'off' = nenhuma linha nova roda (o escritor de antes, byte a byte).
import { orcamentoPorSecao } from '@/lib/kling4TrialScript'

export type ModoFala15sGratis0212 = 'off' | 'on'
export const FALA_15S_GRATIS_0212: ModoFala15sGratis0212 = 'on'
export const FALA_15S_GRATIS_0212_VERSAO = 'fala_15s_gratis_0212_v1'
export const FALA_15S_GRATIS_EVENTO_0212 = 'gratis_fala_reescrita_0212'
export const FALA_15S_SEGUNDOS_DO_FILME = 15
export const FALA_15S_GATILHO_SEGUNDOS = 15.5
export const FALA_15S_ALVO_MIN_SEGUNDOS = 13.8
export const FALA_15S_ALVO_MAX_SEGUNDOS = 14.5
export const FALA_15S_CANDIDATOS_POR_CHAMADA = 3 // volta 1 da CEO 02/12: n: 3 na chamada da reescrita
export const FALA_15S_TENTATIVAS = 2

export interface FaixaDaFala0212 { min: number; max: number }

const faixaValida = (f: FaixaDaFala0212 | null | undefined): f is FaixaDaFala0212 =>
  !!f && Number.isInteger(f.min) && Number.isInteger(f.max) && f.min > 0 && f.max >= f.min

/** Palavras por segundo que a faixa supõe (a voz real mais lenta do 15 s). null = faixa inválida. */
export function passoDaFaixa0212(faixa: FaixaDaFala0212 | null | undefined): number | null {
  return faixaValida(faixa) ? (faixa.max + 0.5) / FALA_15S_GATILHO_SEGUNDOS : null
}

/** Segundos de fala estimados para `palavras` no passo da faixa (2 casas). */
export function segundosEstimados0212(palavras: number, faixa: FaixaDaFala0212 | null | undefined): number | null {
  const passo = passoDaFaixa0212(faixa)
  if (passo === null || !Number.isFinite(palavras) || palavras < 0) return null
  return Math.round((palavras / passo) * 100) / 100
}

/** O orçamento da reescrita: alvo (palavras pedidas ao escritor, o piso em en) e a janela que é adotada = a faixa inteira [min, teto]. */
export function orcamentoDaFala0212(faixa: FaixaDaFala0212): { alvo: number; min: number; teto: number } {
  const passo = passoDaFaixa0212(faixa) as number
  const teto = faixa.max
  const alvo = Math.min(teto, Math.max(faixa.min, Math.floor(FALA_15S_ALVO_MAX_SEGUNDOS * passo + 1e-9)))
  return { alvo, min: faixa.min, teto }
}

/**
 * A reescrita se aplica a ESTE roteiro? Só com o interruptor ligado, faixa do filme grátis (não a do pago), roteiro escrito por nós (não o
 * colado da pessoa), filme de 15 s e fala estimada acima de 15,5 s. Qualquer dúvida (faixa inválida, contagem estranha) = não.
 */
export function reescritaSeAplica0212(a: { modo: ModoFala15sGratis0212; faixaGratis: FaixaDaFala0212 | null | undefined; pago: boolean; colado: boolean; segundosDoFilme: number; palavras: number }): boolean {
  if (a.modo !== 'on' || a.pago || a.colado || a.segundosDoFilme !== FALA_15S_SEGUNDOS_DO_FILME) return false
  if (!faixaValida(a.faixaGratis) || !Number.isInteger(a.palavras) || a.palavras <= 0) return false
  const s = segundosEstimados0212(a.palavras, a.faixaGratis)
  return s !== null && s > FALA_15S_GATILHO_SEGUNDOS
}

/** A versão reescrita fica? Dentro da faixa [piso, teto], com o piso contado como o portão conta, e com a estrutura inteira. */
export function reescritaServe0212(a: { palavras: number; pisoContado: number; estruturaIntacta: boolean; faixa: FaixaDaFala0212 }): boolean {
  if (!a.estruturaIntacta || !faixaValida(a.faixa)) return false
  const o = orcamentoDaFala0212(a.faixa)
  return a.palavras <= o.teto && a.pisoContado >= o.min && a.palavras >= o.min
}

/** O pedido ao escritor: o roteiro INTEIRO de novo, mais curto, com orçamento por seção (o modelo não acerta o total sozinho). */
export function pedidoDaFala0212(a: { palavras: number; secoes: { label: string; words: number }[]; faixa: FaixaDaFala0212; tentativa: number; anterior?: number | null }): string {
  const o = orcamentoDaFala0212(a.faixa)
  const limites = orcamentoPorSecao(a.secoes.map((s) => s.words), o.alvo)
  const orcamento = a.secoes.map((s, i) => `${s.label}: at most ${limites[i]} words`).join('; ')
  const deNovo = a.tentativa > 1 && typeof a.anterior === 'number' ? ` Your last rewrite still had ${a.anterior} spoken words: count again, word by word.` : ''
  return `This film is ONE 15-second shot and this script has ${a.palavras} spoken words: read aloud it runs past 15 seconds. Rewrite the WHOLE script, shorter, so it fits: ${o.alvo} spoken words in total (never fewer than ${o.min}, never more than ${o.teto}). Word budget per section: ${orcamento}.${deNovo} Tell the same story with fewer words: keep the same sections in the same order, the same [Pexels: ...] cues, the hook, and the PAYOFF's last sentence with the same concrete answer. Do not cut the ending off and do not add a fact, a name or a number. Every sentence complete and grammatical. Do not use "..." or em-dashes. Respond with ONLY the script.`
}

export type MotivoDaFala0212 = 'coube' | 'prazo' | 'sem_texto' | 'nao_serve' | 'erro'
export interface RelatoDaFala0212 {
  versao: string
  segundos_antes: number | null
  segundos_depois: number | null
  palavras_antes: number
  palavras_depois: number | null
  tentativas: number
  coube: boolean
  motivo: MotivoDaFala0212
  alvo_palavras: number
  faixa_min: number
  faixa_max: number
  /** Palavras de cada candidato medido, uma lista por chamada (na ordem em que foram medidos; o laço para no 1º que serve). */
  palavras_por_tentativa: number[][]
  /** Quantos candidatos (não vazios) foram MEDIDOS em cada chamada. */
  candidatos_por_tentativa: number[]
}
export interface VersaoMedida0212 { script: string; palavras: number; pisoContado: number; estruturaIntacta: boolean }

/**
 * Até FALA_15S_TENTATIVAS pedidos ao escritor. Devolve o roteiro reescrito só quando uma versão serve; senão `script: null` (o de antes
 * fica). Nunca lança: erro do modelo vira motivo 'erro' no relato.
 */
export async function reescreverFala0212(a: {
  palavras: number
  secoes: { label: string; words: number }[]
  faixa: FaixaDaFala0212
  /** null = sem tempo na rota para mais uma chamada. */
  prazoMs: () => number | null
  /** O escritor: devolve os candidatos crus da chamada (n: 3); vazios são descartados aqui. null/[] = nada. */
  escrever: (pedido: string, prazoMs: number) => Promise<string[] | null>
  /** Fecha e conta a versão como o escritor conta (seções, frases inteiras, revelação). */
  medir: (texto: string) => VersaoMedida0212
}): Promise<{ script: string | null; relato: RelatoDaFala0212 }> {
  const o = orcamentoDaFala0212(a.faixa)
  const relato: RelatoDaFala0212 = {
    versao: FALA_15S_GRATIS_0212_VERSAO, segundos_antes: segundosEstimados0212(a.palavras, a.faixa), segundos_depois: null,
    palavras_antes: a.palavras, palavras_depois: null, tentativas: 0, coube: false, motivo: 'nao_serve', alvo_palavras: o.alvo,
    faixa_min: a.faixa.min, faixa_max: a.faixa.max, palavras_por_tentativa: [], candidatos_por_tentativa: [],
  }
  let anterior: number | null = null
  try {
    for (let t = 1; t <= FALA_15S_TENTATIVAS; t++) {
      const prazo = a.prazoMs()
      if (prazo === null) { relato.motivo = 'prazo'; break }
      relato.tentativas = t
      const brutos = await a.escrever(pedidoDaFala0212({ palavras: a.palavras, secoes: a.secoes, faixa: a.faixa, tentativa: t, anterior }), prazo)
      const textos = (Array.isArray(brutos) ? brutos : []).filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, FALA_15S_CANDIDATOS_POR_CHAMADA)
      const medidas: number[] = []
      relato.palavras_por_tentativa.push(medidas)
      relato.candidatos_por_tentativa.push(0)
      if (!textos.length) { relato.motivo = 'sem_texto'; continue }
      for (const texto of textos) {
        const v = a.medir(texto)
        medidas.push(v.palavras)
        relato.candidatos_por_tentativa[t - 1] = medidas.length
        if (reescritaServe0212({ palavras: v.palavras, pisoContado: v.pisoContado, estruturaIntacta: v.estruturaIntacta, faixa: a.faixa })) {
          Object.assign(relato, { coube: true, motivo: 'coube', palavras_depois: v.palavras, segundos_depois: segundosEstimados0212(v.palavras, a.faixa) })
          return { script: v.script, relato }
        }
      }
      // a 2ª chamada recebe a contagem do candidato mais perto do alvo
      anterior = medidas.reduce((m, w) => (Math.abs(w - o.alvo) < Math.abs(m - o.alvo) ? w : m), medidas[0])
      relato.motivo = 'nao_serve'
    }
  } catch {
    relato.motivo = 'erro'
  }
  return { script: null, relato }
}

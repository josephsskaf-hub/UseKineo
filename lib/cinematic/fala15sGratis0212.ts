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
//   · (volta 2) e FIEL: o PAYOFF é o de antes com frases inteiras a menos, a mesma revelação palavra por palavra, sem negação nova;
//   · no máximo 2 chamadas ao escritor, cada uma com 3 candidatos (n: 3); o laço mede os candidatos na ordem e adota o PRIMEIRO que serve; sem tempo na rota, recusa do modelo ou nenhuma que sirva = o roteiro de antes, byte a byte.
// Interruptor FALA_15S_GRATIS_0212: 'off' = nenhuma linha nova roda (o escritor de antes, byte a byte).
//
// VOLTA 2 (os 3 BLOQUEIA do revisor independente, 02/12):
//   1. Elegibilidade REAL: a faixa do escritor presume a admissão ("admitted: true" em faixaDoKling4ParaOPedido, que NÃO muda). A
//      reescrita só roda com a admissão provada pelo perfil (admissaoDoGratis0212: trial ativo pelo predicado do cobrador, ou cota
//      semanal elegível no país do pedido). 'region_paid_only', conta paga, perfil ilegível = não entra.
//   2. Fidelidade da revelação, determinística: o PAYOFF do candidato é o do roteiro de antes, IGUAL ou reduzido só por frases inteiras,
//      com a última frase (a revelação) palavra por palavra; o candidato não traz negação nem reticências que o de antes não tinha.
//   3. Orçamento do início ao retorno: a reescrita só começa/insiste com FALA_15S_RESERVA_FINAL_MS livres antes dos 60 s; cada chamada
//      tem AbortController + corrida com o prazo (o SDK não corta a leitura tardia do JSON só com `timeout`); o evento novo vai para
//      depois da resposta (waitUntil) ou espera no máximo FALA_15S_TETO_DO_EVENTO_MS.
import { orcamentoPorSecao } from '@/lib/kling4TrialScript'
import { isTrialActive } from '@/lib/reverseTrial'
import { freeWeeklyFilmEligibility } from '@/lib/freeWeeklyFilm'
import { paisDoRequest, REGION_PAID_ONLY_TRIAL_STATUS } from '@/lib/freeFilmPolicy'
import { waitUntilDaRequisicao } from '@/lib/posResposta'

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
/** Volta 2 — o maxDuration da rota do escritor. */
export const FALA_15S_PRAZO_DA_ROTA_MS = 60_000
/** Volta 2 — o que fica livre DEPOIS da reescrita: o evento novo (teto abaixo), o script_written e a resposta. */
export const FALA_15S_RESERVA_FINAL_MS = 8_000
/** Volta 2 — a menor chamada útil (a mesma régua da nova tentativa do escritor). */
export const FALA_15S_MENOR_PRAZO_MS = 10_000
/** Volta 2 — o evento novo nunca segura a resposta mais que isto (sem waitUntil). Evento perdido é aceitável; resposta acima de 60 s, não. */
export const FALA_15S_TETO_DO_EVENTO_MS = 1_500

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

export interface PerfilDaAdmissao0212 { plan?: string | null; has_paid?: boolean | null; trial_status?: string | null; trial_ends_at?: unknown; trial_credits_used?: unknown; created_at?: string | null }

/**
 * Volta 2 (BLOQUEIA 1) — a conta VAI ganhar o filme grátis de 15 s? Espelho conservador da admissão da rota do cinematic
 * (trialActive || freeWeeklyAdmitted). O filme de região fica de fora: 'region_paid_only' nunca entra aqui. Ilegível = não.
 */
export function admissaoDoGratis0212(perfil: PerfilDaAdmissao0212 | null | undefined, cabecalhos: { get(name: string): string | null } | null | undefined, agora: number = Date.now()): boolean {
  try {
    if (!perfil || typeof perfil !== 'object') return false
    if (perfil.trial_status === REGION_PAID_ONLY_TRIAL_STATUS) return false
    if (perfil.has_paid === true) return false
    const plano = typeof perfil.plan === 'string' ? perfil.plan.trim().toLowerCase() : ''
    if (plano !== '' && plano !== 'free') return false
    if (isTrialActive(perfil, agora)) return true
    return freeWeeklyFilmEligibility(perfil, paisDoRequest(cabecalhos), agora) === 'eligible'
  } catch {
    return false
  }
}

/** Tudo menos a admissão: o escritor só lê o perfil quando isto é true (com 'off', nenhuma leitura nova). */
export function reescritaPodeSeAplicar0212(a: { modo: ModoFala15sGratis0212; faixaGratis: FaixaDaFala0212 | null | undefined; pago: boolean; colado: boolean; segundosDoFilme: number; palavras: number }): boolean {
  return reescritaSeAplica0212({ ...a, admitido: true })
}

/**
 * A reescrita se aplica a ESTE roteiro? Só com o interruptor ligado, conta ADMITIDA ao filme grátis (volta 2: `admitido === true`), faixa
 * do filme grátis (não a do pago), roteiro escrito por nós (não o colado da pessoa), filme de 15 s e fala estimada acima de 15,5 s.
 * Qualquer dúvida (faixa inválida, contagem estranha, admissão ilegível) = não.
 */
export function reescritaSeAplica0212(a: { modo: ModoFala15sGratis0212; faixaGratis: FaixaDaFala0212 | null | undefined; pago: boolean; colado: boolean; segundosDoFilme: number; palavras: number; admitido: boolean | null }): boolean {
  if (a.modo !== 'on' || a.pago || a.colado || a.segundosDoFilme !== FALA_15S_SEGUNDOS_DO_FILME) return false
  if (a.admitido !== true) return false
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
export function pedidoDaFala0212(a: { palavras: number; secoes: { label: string; words: number }[]; faixa: FaixaDaFala0212; tentativa: number; anterior?: number | null; revelacao?: string | null }): string {
  const o = orcamentoDaFala0212(a.faixa)
  let limites = orcamentoPorSecao(a.secoes.map((s) => s.words), o.alvo)
  // volta 2: a revelação vai palavra por palavra, então o orçamento do PAYOFF nunca fica abaixo dela (o resto divide o que sobra)
  const rev = typeof a.revelacao === 'string' ? a.revelacao.trim() : ''
  const palavrasDaRev = rev ? rev.split(/\s+/).filter(Boolean).length : 0
  const iPayoff = a.secoes.findIndex((s) => /^PAYOFF/i.test(s.label))
  if (iPayoff >= 0 && palavrasDaRev > limites[iPayoff] && o.alvo - palavrasDaRev >= 3 * (a.secoes.length - 1)) {
    const outros = orcamentoPorSecao(a.secoes.filter((_, i) => i !== iPayoff).map((s) => s.words), o.alvo - palavrasDaRev)
    limites = a.secoes.map((_, i) => (i === iPayoff ? palavrasDaRev : (outros.shift() as number)))
  }
  const orcamento = a.secoes.map((s, i) => `${s.label}: at most ${limites[i]} words`).join('; ')
  const deNovo = a.tentativa > 1 && typeof a.anterior === 'number' ? ` Your last rewrite still had ${a.anterior} spoken words: count again, word by word.` : ''
  const fiel = rev ? ` The PAYOFF's last sentence is the answer and must stay EXACTLY as it is, word for word: "${rev}". In the PAYOFF you may only drop other whole sentences; never reword, negate or contradict what the script already says.` : ''
  return `This film is ONE 15-second shot and this script has ${a.palavras} spoken words: read aloud it runs past 15 seconds. Rewrite the WHOLE script, shorter, so it fits: ${o.alvo} spoken words in total (never fewer than ${o.min}, never more than ${o.teto}). Word budget per section: ${orcamento}.${deNovo} Tell the same story with fewer words: keep the same sections in the same order, the same [Pexels: ...] cues, the hook, and the PAYOFF's last sentence with the same concrete answer.${fiel} Do not cut the ending off and do not add a fact, a name or a number. Every sentence complete and grammatical. Do not use "..." or em-dashes. Respond with ONLY the script.`
}

// ═══ Volta 2 (BLOQUEIA 2) — fidelidade DETERMINÍSTICA ao roteiro de antes ═══
// A régua da apara (aparaGuardaARevelacao) mede palavras em comum e aceita "the water never flooded" no lugar de "the water flooded".
// Aqui não há confiança no modelo: o PAYOFF do candidato é o do roteiro de antes, igual ou com frases INTEIRAS a menos, na mesma ordem,
// e a última frase (a revelação) é a mesma, palavra por palavra (só caixa, espaços, aspas tipográficas e a pontuação final podem mudar).
const CABECALHO_0212 = /^\s*(?:\*\*)?\s*(HOOK|MICRO\s+REWARD(?:\s*#?\s*\d+)?|ESCALATION|RHYTHM|PAYOFF)\b/i
const PREFIXO_0212 = /^\s*(?:\*\*)?\s*(?:HOOK|MICRO\s+REWARD(?:\s*#?\s*\d+)?|ESCALATION|RHYTHM|PAYOFF)\b\s*(?:\([^)\n]*\))?\s*(?:\*\*)?\s*[:.\-–—]?\s*(?:\*\*)?\s*(?:\[[^\]\n]*\]\s*)*/i

function corpoDoPayoff0212(script: string): string | null {
  let dentro = false
  const partes: string[] = []
  for (const linha of String(script ?? '').split(/\r?\n/)) {
    const m = linha.match(CABECALHO_0212)
    if (m) {
      if (dentro) break
      if (/^PAYOFF/i.test(m[1])) { dentro = true; const p = linha.match(PREFIXO_0212); partes.push(linha.slice(p ? p[0].length : 0)) }
      continue
    }
    if (dentro) partes.push(linha)
  }
  if (!dentro) return null
  const corpo = partes.join(' ').replace(/\[[^\]\n]*\]/g, ' ').replace(/\s+/g, ' ').trim()
  return corpo || null
}

/** As frases do PAYOFF (sem pistas [Pexels: ...]). null = sem PAYOFF. */
export function frasesDoPayoff0212(script: string): string[] | null {
  const corpo = corpoDoPayoff0212(script)
  if (!corpo) return null
  const frases = corpo.split(/(?<=[.!?…。！？]["'”’)\]]*)\s+/u).map((f) => f.trim()).filter(Boolean)
  return frases.length ? frases : null
}

/** A revelação = a última frase do PAYOFF, como está escrita. */
export function revelacaoDoRoteiro0212(script: string): string | null {
  const f = frasesDoPayoff0212(script)
  return f ? f[f.length - 1] : null
}

const normalizarFrase0212 = (f: string) => f.normalize('NFC').toLowerCase().replace(/[“”«»„]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').replace(/[\s.!?…。！？"'”’)\]]+$/u, '').trim()

/** O PAYOFF de `depois` é o de `antes` com frases inteiras a menos (mesma ordem) e a MESMA última frase? */
export function revelacaoFiel0212(antes: string, depois: string): boolean {
  const fa = frasesDoPayoff0212(antes), fd = frasesDoPayoff0212(depois)
  if (!fa || !fd) return false
  const na = fa.map(normalizarFrase0212), nd = fd.map(normalizarFrase0212)
  if (!nd[nd.length - 1] || nd[nd.length - 1] !== na[na.length - 1]) return false
  let i = 0
  for (const f of nd) {
    while (i < na.length && na[i] !== f) i++
    if (i >= na.length) return false
    i++
  }
  return true
}

// Negação em en/pt/es/pl/ru (e as contrações do inglês). Um candidato não pode trazer uma negação a mais que o roteiro de antes.
const NEGACOES_0212: ReadonlySet<string> = new Set([
  'not', 'no', 'never', 'none', 'nobody', 'nothing', 'neither', 'nor', 'nowhere', 'without',
  'não', 'nao', 'nunca', 'nem', 'nenhum', 'nenhuma', 'jamais', 'nada', 'ninguém', 'ninguem', 'sem',
  'ni', 'ningún', 'ningun', 'ninguno', 'ninguna', 'jamás', 'nadie', 'sin', 'tampoco',
  'nie', 'nigdy', 'żaden', 'żadna', 'żadne', 'żadnego', 'nic', 'nikt', 'bez', 'ani',
  'не', 'нет', 'никогда', 'ни', 'ничего', 'ничто', 'никто', 'никакой', 'никакая', 'никакое', 'без',
])
function negacoes0212(texto: string): Map<string, number> {
  const contas = new Map<string, number>()
  const tokens = String(texto ?? '').normalize('NFC').toLowerCase().replace(/\[[^\]\n]*\]/g, ' ').replace(/’/g, "'").match(/[\p{L}']+/gu) ?? []
  for (const bruto of tokens) {
    const t = /n't$/.test(bruto) || bruto === 'cannot' ? 'not' : bruto.replace(/^'+|'+$/g, '')
    if (NEGACOES_0212.has(t)) contas.set(t, (contas.get(t) ?? 0) + 1)
  }
  return contas
}
/** O candidato não tem negação que o de antes não tinha (contada palavra a palavra). */
export function semNegacaoNova0212(antes: string, depois: string): boolean {
  const na = negacoes0212(antes)
  for (const [t, n] of negacoes0212(depois)) if (n > (na.get(t) ?? 0)) return false
  return true
}
const reticencias0212 = (t: string) => (String(t ?? '').match(/\.\.\.|…/g) ?? []).length
/** A régua inteira da fidelidade (volta 2): revelação igual, sem negação nova, sem reticências novas (o MENOR do revisor). */
export function fielAoDeAntes0212(antes: string, depois: string): boolean {
  return revelacaoFiel0212(antes, depois) && semNegacaoNova0212(antes, depois) && reticencias0212(depois) <= reticencias0212(antes)
}

// ═══ Volta 2 (BLOQUEIA 3) — orçamento do início ao retorno ═══
/** O prazo de UMA chamada da reescrita: o menor entre o timeout de sempre e o que sobra antes de FALA_15S_RESERVA_FINAL_MS. null = não começa. */
export function prazoDaReescrita0212(decorridoMs: number, timeoutMs: number): number | null {
  const sobra = FALA_15S_PRAZO_DA_ROTA_MS - FALA_15S_RESERVA_FINAL_MS - Math.max(0, Number.isFinite(decorridoMs) ? decorridoMs : Number.POSITIVE_INFINITY)
  const prazo = Math.min(timeoutMs, sobra)
  if (!Number.isFinite(prazo) || prazo < FALA_15S_MENOR_PRAZO_MS) return null
  return Math.floor(prazo)
}

/**
 * Roda `fazer` com cancelamento de verdade: o sinal aborta no prazo E a espera termina no prazo, mesmo que quem chamou ignore o sinal
 * (o SDK 4.104 terminou de ler um JSON tardio com o timer do fetch já limpo). Estouro = rejeita com Error('prazo_0212').
 */
export function comPrazo0212<T>(fazer: (signal: AbortSignal) => Promise<T>, prazoMs: number): Promise<T> {
  const controle = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const prazo = new Promise<never>((_, rejeitar) => {
    timer = setTimeout(() => { try { controle.abort() } catch { /* nada */ } rejeitar(new Error('prazo_0212')) }, Math.max(0, prazoMs))
  })
  let trabalho: Promise<T>
  try { trabalho = Promise.resolve(fazer(controle.signal)) } catch (e) { trabalho = Promise.reject(e) }
  prazo.catch(() => undefined)
  trabalho.catch(() => undefined) // a resposta tardia depois do prazo não vira rejeição solta
  return Promise.race([trabalho, prazo]).finally(() => { if (timer !== undefined) clearTimeout(timer) })
}

/**
 * Grava o evento sem segurar a resposta: com waitUntil, vai para depois da resposta; sem ele, espera no máximo `tetoMs`.
 * Nunca lança. 'adiado' | 'gravado' | 'teto' (a gravação segue correndo; perdê-la é aceitável).
 */
export async function gravarComTeto0212(gravar: () => Promise<unknown>, tetoMs: number = FALA_15S_TETO_DO_EVENTO_MS, adiar: ((p: Promise<unknown>) => void) | null = waitUntilDaRequisicao()): Promise<'adiado' | 'gravado' | 'teto'> {
  let p: Promise<unknown>
  try { p = Promise.resolve(gravar()).catch(() => false) } catch { return 'gravado' }
  if (adiar) { try { adiar(p); return 'adiado' } catch { /* sem contexto: espera com teto */ } }
  let timer: ReturnType<typeof setTimeout> | undefined
  const r = await Promise.race([p.then(() => 'gravado' as const), new Promise<'teto'>((ok) => { timer = setTimeout(() => ok('teto'), Math.max(0, tetoMs)) })])
  if (timer !== undefined) clearTimeout(timer)
  return r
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
  /** Volta 2: candidatos no tamanho certo descartados porque a revelação não é a do roteiro de antes (ou ganhou negação/reticências). */
  recusados_por_fidelidade: number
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
  /** O roteiro de antes (inteiro): a revelação do candidato tem de ser a dele (volta 2). */
  original: string
  /** O escritor: devolve os candidatos crus da chamada (n: 3); vazios são descartados aqui. null/[] = nada. O sinal aborta no prazo (volta 2). */
  escrever: (pedido: string, prazoMs: number, signal: AbortSignal) => Promise<string[] | null>
  /** Fecha e conta a versão como o escritor conta (seções, frases inteiras, revelação). */
  medir: (texto: string) => VersaoMedida0212
}): Promise<{ script: string | null; relato: RelatoDaFala0212 }> {
  const o = orcamentoDaFala0212(a.faixa)
  const relato: RelatoDaFala0212 = {
    versao: FALA_15S_GRATIS_0212_VERSAO, segundos_antes: segundosEstimados0212(a.palavras, a.faixa), segundos_depois: null,
    palavras_antes: a.palavras, palavras_depois: null, tentativas: 0, coube: false, motivo: 'nao_serve', alvo_palavras: o.alvo,
    faixa_min: a.faixa.min, faixa_max: a.faixa.max, palavras_por_tentativa: [], candidatos_por_tentativa: [], recusados_por_fidelidade: 0,
  }
  const revelacao = revelacaoDoRoteiro0212(a.original)
  let anterior: number | null = null
  try {
    for (let t = 1; t <= FALA_15S_TENTATIVAS; t++) {
      const prazo = a.prazoMs()
      if (prazo === null) { relato.motivo = 'prazo'; break }
      relato.tentativas = t
      const pedido = pedidoDaFala0212({ palavras: a.palavras, secoes: a.secoes, faixa: a.faixa, tentativa: t, anterior, revelacao })
      const brutos = await comPrazo0212((signal) => a.escrever(pedido, prazo, signal), prazo)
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
          if (!fielAoDeAntes0212(a.original, v.script)) { relato.recusados_por_fidelidade += 1; continue } // volta 2: revelação trocada/negada = descartado
          Object.assign(relato, { coube: true, motivo: 'coube', palavras_depois: v.palavras, segundos_depois: segundosEstimados0212(v.palavras, a.faixa) })
          return { script: v.script, relato }
        }
      }
      // a 2ª chamada recebe a contagem do candidato mais perto do alvo
      anterior = medidas.reduce((m, w) => (Math.abs(w - o.alvo) < Math.abs(m - o.alvo) ? w : m), medidas[0])
      relato.motivo = 'nao_serve'
    }
  } catch (e) {
    relato.motivo = (e as { message?: unknown } | null)?.message === 'prazo_0212' ? 'prazo' : 'erro'
  }
  return { script: null, relato }
}

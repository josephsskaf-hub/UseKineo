import { ALVO_LUFS_2412, TETO_DBTP_2412 } from '../audioVolume2412'
import type { MedidasWhisper0101 } from '../compose'
import { loudnorm2612, type GuardarAudio2612 } from './volumeDaFala2612'
import { ehModeloGeminiDoGratis } from './trialOmni0212'

type Modo = 'off' | 'internal' | 'public'
export const SOM_DE_CENA_0101: Modo = 'public'
export const somLigado0101 = (casa: boolean, modo: Modo = SOM_DE_CENA_0101) =>
  modo === 'public' || (modo === 'internal' && casa === true)

// Para 30–60 s faltam a origem e a leitura por bloco, o nivelamento entre
// blocos e as emendas no tempo dos cortes, inclusive quando só um bloco cai.
const PRAZO_MS = 12_000
// A leitura leva de 2 a 5 s. Com dois, metade dos filmes ficava sem o som.
const ESPERA_MS = 4_000
// Dez abaixo da voz foi o volume ouvido e escolhido na prova de 01/01.
const ABAIXO_DB = 10
// Cena quieta continua quieta: nunca subir o som original mais do que isto.
// Seis sumia debaixo da música; onze disputava com a voz (escuta de 01/01).
const SUBIDA_MAX_DB = 9
export const ALVO_CALADO_0101 = -18
export const PICO_CALADO_0101 = -1
const PISO_CALADO_0101 = -24

// Calibrado na bancada em 01/01 com clipes nossos: voz de verdade ficou acima de
// -0,46 e frase inventada pelo leitor em cima de barulho, abaixo de -0,71.
const MAX_NO_SPEECH = 0.5
const MIN_LOGPROB = -0.6
const MIN_PALAVRAS = 2
type Intervalo = { de: number; ate: number }
export function vozDeVerdade0101(
  trechos: readonly (Intervalo & Pick<MedidasWhisper0101, 'no_speech' | 'logprob'>)[],
  palavras: readonly (Intervalo & { palavra: string })[],
): boolean {
  let n = 0
  return trechos.some(t => {
    if (!finito(t.no_speech) || t.no_speech < 0 || t.no_speech >= MAX_NO_SPEECH ||
        !finito(t.logprob) || t.logprob <= MIN_LOGPROB || !finito(t.de) || !finito(t.ate) || t.de < 0 || t.ate <= t.de) return false
    for (const p of palavras) {
      // O meio da palavra decide de qual lado da emenda ela fica.
      const meio = (p.de + p.ate) / 2
      if (!finito(meio) || p.de < 0 || p.ate < p.de || meio < t.de || meio >= t.ate) continue
      n += p.palavra.split(/\s+/u).filter(s => /[\p{L}\p{N}]/u.test(s)).length
      if (n >= MIN_PALAVRAS) return true
    }
    return false
  })
}

/** Palavras lidas em cima de barulho. Faltou um número de certeza: vale como voz. */
export const falaInventada0101 = (l?: Leitura) => !!l && l.trechos.length > 0 &&
  l.trechos.every(t => finito(t.no_speech) && finito(t.logprob)) && !vozDeVerdade0101(l.trechos, l.falas)
type Leitura = { trechos: readonly (Parameters<typeof vozDeVerdade0101>[0][number] & { texto?: string })[]; falas: Parameters<typeof vozDeVerdade0101>[1] }

// A confiança de uma fala curta pertence ao trecho que contém as palavras.
// O trecho com menor no_speech no clipe pode ser apenas ruído.
function vozPrincipal(n: number, medidas?: MedidasWhisper0101, leitura?: Leitura) {
  if (!finito(medidas?.logprob) || !finito(medidas.no_speech)) return true
  const voz = (quantas: number, logprob: number, silencio: number) => quantas >= 4
    ? logprob > MIN_LOGPROB && silencio < MAX_NO_SPEECH
    : quantas > 0 && logprob > -0.5 && silencio < 0.3
  if (!leitura?.trechos.length) return voz(n, medidas.logprob, medidas.no_speech)
  if (n >= 4 && voz(n, medidas.logprob, medidas.no_speech)) return true
  const contar = (s: string) => s.split(/\s+/u).filter(p => /[\p{L}\p{N}]/u.test(p)).length
  return leitura.trechos.some(t => {
    if (!finito(t.logprob) || !finito(t.no_speech)) return true
    let quantas = 0
    for (const p of leitura.falas) {
      const meio = (p.de + p.ate) / 2
      if (meio >= t.de && meio < t.ate) quantas += contar(p.palavra)
    }
    return voz(Math.max(quantas, contar(t.texto ?? '')), t.logprob, t.no_speech)
  })
}
type Faixa = { url: string; volume: string }
type Resultado = { motivo: string; faixa?: Faixa; nivel?: number }
type Entradas = {
  principal?: boolean
  clipe: string
  userId: string
  generationId: string
  contar: (url: string, sinal: AbortSignal, medir: (m: MedidasWhisper0101 & Partial<Leitura>) => void) => Promise<number | null>
  guardar: GuardarAudio2612
}
type Origem = {
  response?: Record<string, unknown> | null
  falModels: readonly string[]
  authorizedCompletedUrls: readonly (string | null)[]
}

// O nome histórico da esteira é kling4 mesmo no Omni. Conferir o vencedor
// assinado, não só o motor que aceitou o primeiro pedido.
import { peloModelo0201 } from './motorPadrao0201'
export function clipeComSom0101(c: Origem, urls: readonly string[]): string | null {
  const r = c.response
  const m = r?.kling4_trial as Record<string, unknown> | undefined
  const modelo = peloModelo0201(c.falModels[0])
  const direto = modelo && m?.motor_0201 && m.engine_used === modelo && m.motor_do_clipe === modelo
  const corrida = m?.motor_2912 as { vencedor?: unknown } | undefined
  if (!r || !somLigado0101(r.casa_2612 === true && !r.como_cliente) || r.duration !== 15 ||
      (r.requested_duration ?? 15) !== 15 || r.quality !== 'cinematic_ai' || r.kids_cartoon || r.omni_multibloco_0612 || r.fala_exigida_2412 ||
      m?.som_de_cena_0101 !== true || m.fala_2511 || (!direto && (m.engine_used !== 'kling4' ||
      m.motor_do_clipe !== 'gemini_omni_flash')) || m.fallback_started || m.gemini_queda ||
      (corrida?.vencedor && corrida.vencedor !== 'omni') || (m.clip_duration ?? 15) !== 15 ||
      c.falModels.length !== 1 || (!direto && !ehModeloGeminiDoGratis(c.falModels[0])) ||
      urls.length !== 1 || c.authorizedCompletedUrls.length !== 1 ||
      c.authorizedCompletedUrls[0] !== urls[0] || !/^https:\/\//.test(urls[0])) return null
  return urls[0]
}

// Acrescentar só depois dos ajustes da montagem. A imagem pode ter sido
// desacelerada ou ter uma cauda repetida. Nunca repetir o som da cauda.
function misturar(source: Record<string, unknown>, clipe: string, faixa: Faixa, principal = false): boolean {
  if (!Array.isArray(source.elements)) return false
  const elementos = source.elements
  const video = elementos.find(e => e.type === 'video' && e.source === clipe && e.time === 0)
  if (!video || video.volume !== '0%' || (video.trim_start ?? 0) !== 0 ||
      !Number.isFinite(video.duration) || video.duration < 1 ||
      (principal ? elementos.some(e => e.type === 'audio' && e.track === 4) : !elementos.some(e => e.type === 'audio' && e.track === 4 && e.source)) ||
      elementos.some(e => e.track === 16)) return false
  elementos.push({ type: 'audio', track: 16, time: 0, duration: video.duration, source: faixa.url,
    volume: faixa.volume, loop: false, audio_fade_in: 0.2, audio_fade_out: 0.6,
    ...(video.speed ? { speed: video.speed } : {}) })
  return true
}

const finito = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)

export function iniciarSom0101(a: Entradas) {
  const inicio = Date.now()
  const controle = new AbortController()
  const { signal } = controle
  let lufs: number | null = null, palavras: number | null = null
  let medidas: MedidasWhisper0101 | undefined
  let lida: Leitura | undefined
  let limite = inicio + PRAZO_MS
  const medir = async () => {
    const chave = process.env.FAL_KEY ?? process.env.FAL_API_KEY
    if (!chave) return null
    const res = await loudnorm2612(a.clipe, chave, a.principal ? ALVO_CALADO_0101 : ALVO_LUFS_2412,
      a.principal ? PICO_CALADO_0101 : TETO_DBTP_2412, signal)
    if (!res.ok) return null
    const d = await res.json()
    const s = d?.summary
    if (finito(s?.input_integrated)) lufs = s.input_integrated
    return { origem: d?.audio?.url, pico: s?.input_true_peak, nivel: s?.output_integrated, teto: s?.output_true_peak }
  }
  const ouvir = async () => {
    const n = await a.contar(a.clipe, signal, ({ no_speech, logprob, compressao, trechos, falas }) => {
      medidas = { no_speech, logprob, compressao }
      if (trechos && falas) lida = { trechos, falas }
    })
    if (n !== null && Number.isSafeInteger(n) && n >= 0) palavras = n
    return palavras
  }
  const conferir = async (): Promise<Resultado> => {
    const [som, n] = await Promise.all([medir(), ouvir()])
    if (n === null) return { motivo: 'transcricao' }
    // Sem narrador, um ruído isolado pode ser transcrito como uma palavra.
    if (a.principal && n > 0) {
      if (vozPrincipal(n, medidas, lida)) return { motivo: 'voz' }
    } else if (n >= 2 && !falaInventada0101(lida)) return { motivo: 'voz' }
    if (!som || lufs === null || !finito(som.pico) || typeof som.origem !== 'string' ||
        !/^https:\/\//.test(som.origem)) return { motivo: 'sem_medida' }
    if (lufs <= -60) return { motivo: 'baixo' }
    // Cena quieta com um estalo fica abaixo do alvo: o ganho já sai do nível medido.
    if (!finito(som.nivel) || !finito(som.teto) || som.nivel > ALVO_LUFS_2412 + 2.5 || som.nivel < ALVO_LUFS_2412 - 15 ||
        som.teto > 0 || som.teto < som.nivel) return { motivo: 'nivel_invalido' }
    const ateAlvo = ALVO_LUFS_2412 - som.nivel
    const atePico = TETO_DBTP_2412 - som.teto
    // O limite de subida inclui o ganho já aplicado pelo loudnorm.
    const ganho = a.principal ? Math.min(ALVO_CALADO_0101 - som.nivel, PICO_CALADO_0101 - som.teto,
      lufs + 14 - som.nivel, 20 * Math.log10(2))
      : Math.min(ateAlvo - ABAIXO_DB, atePico - ABAIXO_DB, lufs + SUBIDA_MAX_DB - som.nivel)
    const volume = Math.floor(1000 * 10 ** (ganho / 20)) / 10 + '%'
    const nivel = som.nivel + 20 * Math.log10(parseFloat(volume) / 100)
    if (a.principal && nivel < PISO_CALADO_0101) return { motivo: 'baixo' }
    if (signal.aborted || Date.now() >= limite) return { motivo: 'prazo' }
    const arquivo = await a.guardar({ userId: a.userId, nome: a.generationId + '-som-de-cena',
      origem: som.origem, signal })
    if (!arquivo || !/^https:\/\//.test(arquivo.url) || arquivo.url === som.origem ||
        !finito(arquivo.segundos) || Math.abs(arquivo.segundos - 15) > 0.3) return { motivo: 'arquivo' }
    return { motivo: 'limpo', faixa: { url: arquivo.url, volume }, ...(a.principal && { nivel }) }
  }

  // Um único encerramento, inclusive se o fornecedor ignorar o cancelamento.
  let timer: ReturnType<typeof setTimeout>
  let encurtar: (ms: number) => void
  let terminou = false
  const prazo = new Promise<Resultado>(resolve => {
    encurtar = ms => {
      clearTimeout(timer)
      timer = setTimeout(() => resolve({ motivo: 'prazo' }), ms)
    }
    encurtar(PRAZO_MS)
  })
  const leitura = Promise.race([conferir().catch((): Resultado => ({ motivo: 'falha' })), prazo])
    .then(r => {
      terminou = true
      clearTimeout(timer)
      const fim = Date.now()
      if (fim >= limite || r.motivo === 'prazo') {
        controle.abort()
        r = { motivo: 'prazo' }
      }
      if (r.motivo === 'falha') controle.abort()
      return { ...r, lufs, palavras, medidas, ms: fim - inicio }
    })
  return async (source: Record<string, unknown>) => {
    const agora = Date.now()
    if (!a.principal && !terminou && agora + ESPERA_MS < limite) {
      limite = agora + ESPERA_MS
      encurtar(ESPERA_MS)
    }
    const r = await leitura
    const entrou = !!r.faixa && misturar(source, a.clipe, r.faixa, a.principal)
    return { entrou, motivo: r.faixa && !entrou ? 'montagem' : r.motivo,
      lufs: r.lufs, palavras: r.palavras, ms: r.ms, espera_ms: Date.now() - agora, ...r.medidas,
      ...(entrou && a.principal && { nivel: r.nivel }) }
  }
}

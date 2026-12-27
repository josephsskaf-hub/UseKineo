// VOZ-GEMINI-2212 — a gravação da voz dos filmes. Só servidor. Devolve MP3, como a tts-1-hd, ou null: aí quem chamou usa a voz
// de antes e o filme sai do mesmo jeito. Mudar o ritmo NÃO grava de novo: a mesma tomada é esticada aqui, sem nova cobrança.
import { fal } from '@fal-ai/client'
import { caberNoTempo2612, enxugarPausas2212, gravarMp32212, gravarWav2512, lerWav2212, mudarRitmo2212, type Pcm2212 } from '@/lib/audioPcm2212'
import { nivelarVoz2412, volumeDaVozLigado2412 } from '@/lib/audioVolume2412' // KINEO-VOLUME-DA-VOZ-2412
import { alvoDaFala2612, estiloGemini2212, ritmoGemini2212, VOZ_GEMINI_EVENTO_2212, VOZ_GEMINI_MODELO_2212, vozGemini2212 } from '@/lib/vozGemini2212'
import { alertFalExhausted, looksExhausted } from '@/lib/falAlert'
import { writeServerEvent } from '@/lib/serverEvents'

const TOMADAS_GUARDADAS = 6, FALHA_LEMBRADA_MS = 60_000
/** `passo`: a velocidade própria desta tomada (inglês). Sem ele, a de cada voz. */
type Som = Pcm2212 & { passo?: number }
type Tomada = { audio: Promise<Som>; falhouEm: number | null }
const tomadas = new Map<string, Tomada>()

/** Prazo da fal: as amostras voltaram em 5 a 24 s, conforme o tamanho do texto. */
export const prazoGemini2212 = (letras: number): number => Math.min(75_000, 20_000 + 45 * letras)

async function gravar(texto: string, voz: string, lingua: unknown): Promise<Som> {
  const chave = process.env.FAL_KEY
  if (!chave) throw new Error('sem_chave')
  fal.config({ credentials: chave })
  const r = (await fal.subscribe(VOZ_GEMINI_MODELO_2212, {
    input: { prompt: texto, voice: voz, style_instructions: estiloGemini2212(lingua, texto) }, timeout: prazoGemini2212(texto.length),
  })) as { data?: { audio?: { url?: string } } }
  const url = r?.data?.audio?.url
  if (!url) throw new Error('sem_audio')
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`download_${res.status}`)
  const cru = lerWav2212(Buffer.from(await res.arrayBuffer())), alvo = alvoDaFala2612(texto, lingua)
  const pcm: Som = alvo === null ? enxugarPausas2212(cru) : caberNoTempo2612(cru, alvo)
  const segundos = pcm.amostras.length / pcm.taxa, letras = texto.replace(/\s/g, '').length
  // Fala cortada ou modelo que desandou: fora de 3 a 40 letras por segundo não é narração (as amostras ficaram entre 9 e 16; chinês e japonês, perto de 5).
  if (!(segundos > 0.5) || letras / segundos > 40 || (segundos > 6 && letras / segundos < 2)) throw new Error('duracao_estranha')
  return pcm
}

/** A tomada deste texto nesta voz: a guardada, a que está sendo gravada agora ou uma nova. Falha recente não insiste. */
function tomada(id: string, nova: boolean, fazer: () => Promise<Som>): { audio: Promise<Som>; retomada: boolean } {
  const t = tomadas.get(id)
  if (t && (t.falhouEm !== null ? Date.now() - t.falhouEm < FALHA_LEMBRADA_MS : !nova)) { tomadas.delete(id); tomadas.set(id, t); return { audio: t.audio, retomada: true } }
  const feita: Tomada = { audio: fazer(), falhouEm: null }
  feita.audio.catch(() => {
    feita.falhouEm = Date.now()
    if (t && t.falhouEm === null && tomadas.get(id) === feita) tomadas.set(id, t) // a regravação falhou: a tomada boa de antes continua valendo
  })
  tomadas.delete(id); tomadas.set(id, feita)
  while (tomadas.size > TOMADAS_GUARDADAS) tomadas.delete(tomadas.keys().next().value as string)
  return { audio: feita.audio, retomada: false }
}

export type PedidoDeVoz2212 = {
  texto: string; vozDaCasa: string; velocidade: number; lingua: unknown
  /** Grava de novo mesmo com tomada guardada: a voz conferida saiu embolada. */ novaTomada?: boolean
  /** REDE-DE-JANEIRO-2512 — 'wav': o som como a OpenAI o entrega, sem o ajuste de volume, que quem chamou faz depois de juntar os trechos. */ saida?: 'wav'
  /** Quanto quem chama pode esperar. Passou, a voz é a de antes; a gravação em curso segue e serve à próxima chamada. */ prazoMs?: number
  /** FALA-QUE-CABE-2712 — a fala tem de caber em tantos segundos (o filme grátis de 15 s): se passar, as pausas apertam, e quem pediu fica sabendo. */ caberEm?: number; aoApertar?: () => void
}

/** FALA-QUE-CABE-2712 — passou de `caberEm`: as pausas encurtam só o que falta, até o mínimo que a voz do inglês já usa. Nenhum som é cortado. Ainda não coube: fica com as pausas no mínimo, e quem mede
 *  decide o resto. A tomada com passo próprio (inglês) já passou por isto na gravação e não aperta outra vez. */
function apertarPausas2712(pcm: Som, ritmo: number, caberEm: number | undefined): Som {
  if (caberEm === undefined || pcm.passo !== undefined || !(pcm.amostras.length / pcm.taxa / ritmo > caberEm)) return pcm
  const { amostras, taxa } = caberNoTempo2612(pcm, (caberEm - 0.1) * ritmo, 0.3, 1)
  return { amostras, taxa }
}

export async function narrarComGemini2212(p: PedidoDeVoz2212): Promise<Buffer | null> {
  const inicio = Date.now(), voz = vozGemini2212(p.vozDaCasa)
  const texto = p.texto.replace(/[<>]/g, ' ').replace(/[ \t]{2,}/g, ' ').trim() // <laugh> e parecidos são comandos do modelo
  if (!texto) return null
  let retomada = false, relogio: ReturnType<typeof setTimeout> | undefined
  const anota = (resultado: 'ok' | 'reserva', extra: Record<string, unknown>) => void writeServerEvent({ name: VOZ_GEMINI_EVENTO_2212, path: '/lib/vozGemini2212', metadata: { resultado, voz, lingua: String(p.lingua ?? ''), letras: texto.length, ms: Date.now() - inicio, retomada, ...extra } }).catch(() => false)
  try {
    const t = tomada(JSON.stringify([voz, estiloGemini2212(p.lingua, texto), texto]), p.novaTomada === true, () => gravar(texto, voz, p.lingua))
    retomada = t.retomada
    const tomadaInteira = await (p.prazoMs ? Promise.race([t.audio, new Promise<never>((_, nao) => { relogio = setTimeout(() => nao(new Error('prazo')), p.prazoMs) })]) : t.audio)
    const pcm = apertarPausas2712(tomadaInteira, ritmoGemini2212(voz, p.velocidade, tomadaInteira.passo), p.caberEm) // FALA-QUE-CABE-2712
    if (pcm !== tomadaInteira) p.aoApertar?.()
    if (p.saida === 'wav') { // REDE-DE-JANEIRO-2512
      const passo = ritmoGemini2212(voz, p.velocidade, pcm.passo), cru = mudarRitmo2212(pcm, passo)
      anota('ok', { segundos: Math.round((cru.amostras.length / cru.taxa) * 100) / 100, ritmo: Math.round(passo * 1000) / 1000, saida: 'wav' })
      return gravarWav2512(cru)
    }
    const ritmo = ritmoGemini2212(voz, p.velocidade, pcm.passo), noRitmo = mudarRitmo2212(pcm, ritmo), pronto = volumeDaVozLigado2412() ? nivelarVoz2412(noRitmo) : noRitmo, mp3 = await gravarMp32212(pronto) // KINEO-VOLUME-DA-VOZ-2412
    if (!mp3.length) throw new Error('mp3_vazio')
    anota('ok', { segundos: Math.round((pronto.amostras.length / pronto.taxa) * 100) / 100, ritmo: Math.round(ritmo * 1000) / 1000, ...(pcm === tomadaInteira ? {} : { pausas_tiradas: Math.round((tomadaInteira.amostras.length - pcm.amostras.length) / pcm.taxa * 100) / 100 }) /* FALA-QUE-CABE-2712 */ })
    return mp3
  } catch (e) {
    const motivo = (e instanceof Error ? e.message : String(e)).slice(0, 120)
    console.warn('[voz-gemini] segue a voz de antes:', motivo)
    anota('reserva', { motivo })
    try {
      if (!retomada && looksExhausted(e as Parameters<typeof looksExhausted>[0])) void alertFalExhausted({ source: 'tts_fallback', engine: VOZ_GEMINI_MODELO_2212, userId: null, generationId: null, context: 'a voz dos filmes foi recusada por saldo; os filmes seguem com a voz de antes' }).catch(() => undefined)
    } catch { /* o alarme nunca troca o resultado */ }
    return null
  } finally { if (relogio !== undefined) clearTimeout(relogio) }
}

/** Só para os testes. */
export const esquecerTomadas2212 = (): void => tomadas.clear()

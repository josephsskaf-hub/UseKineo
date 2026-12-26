// REDE-DE-JANEIRO-2512 — quando a voz da OpenAI não existir mais (06/01/2027), quem ainda a chama recebe a mesma fala na voz Gemini, que já narra os filmes fora do inglês
// desde 22/12. Entra no ponto único por onde todas as falas passam (o `audio` de lib/openai.ts): filmes, apresentador, anúncio, avatar e prévia de voz. Só servidor.
import type OpenAI from 'openai'
import { OPENAI_SPEECH_RETIRING_2512 } from '@/lib/aiModels'
import { jaSaiu2512, marcarSaida2512, modeloSaiu2512, REDE_DE_JANEIRO_2512, REDE_DE_JANEIRO_EVENTO_2512, type ModoRede2512 } from '@/lib/modelosDesligados2512'
import { detectNarrationLanguage } from '@/lib/textLanguage'
import { cabeDesvio2512, rastroDoDesvio2512, semCredito2512 } from '@/lib/semCreditoOpenAI2512' // SEM-CREDITO-2512
import { writeServerEvent } from '@/lib/serverEvents'

type Fala = { model?: unknown; voice?: unknown; input?: unknown; speed?: unknown; response_format?: unknown }
type Criar = (corpo: Fala, opcoes?: unknown) => Promise<{ arrayBuffer: () => Promise<ArrayBuffer> }>

const ESCRITAS: ReadonlyArray<readonly [RegExp, string]> = [[/\p{Script=Arabic}/gu, 'ar'], [/\p{Script=Cyrillic}/gu, 'ru'], [/\p{Script=Devanagari}/gu, 'hi'], [/\p{Script=Hebrew}/gu, 'he'], [/\p{Script=Greek}/gu, 'el'], [/[\p{Script=Hiragana}\p{Script=Katakana}]/gu, 'ja'], [/\p{Script=Hangul}/gu, 'ko'], [/\p{Script=Han}/gu, 'zh']]
/** A chamada da voz não diz a língua. A escrita decide; no alfabeto latino, as palavras; na dúvida, inglês. */
export function linguaDaFala2512(texto: string): string {
  const letras = (texto.match(/\p{L}/gu) ?? []).length
  for (const [re, lingua] of ESCRITAS) if (letras && (texto.match(re) ?? []).length > letras * 0.3) return lingua
  return detectNarrationLanguage(texto).language ?? 'en'
}

async function falarPelaGemini(corpo: Fala, prazoMs?: number): Promise<Response | null> {
  const wav = corpo.response_format === 'wav'
  if (typeof corpo.input !== 'string' || (corpo.response_format !== undefined && corpo.response_format !== 'mp3' && !wav)) return null
  const { narrarComGemini2212 } = await import('@/lib/vozGeminiServidor2212')
  const som = await narrarComGemini2212({ texto: corpo.input, vozDaCasa: String(corpo.voice ?? 'onyx'), velocidade: typeof corpo.speed === 'number' ? corpo.speed : 1, lingua: linguaDaFala2512(corpo.input), ...(wav ? { saida: 'wav' as const } : {}), ...(prazoMs ? { prazoMs } : {}) })
  return som ? new Response(new Uint8Array(som), { headers: { 'content-type': wav ? 'audio/wav' : 'audio/mpeg' } }) : null
}

/** O `speech.create` de sempre, com a rede embaixo. A Gemini também falhou: volta o erro ORIGINAL da OpenAI. */
export function comVozReserva2512(criar: Criar, modo: ModoRede2512 = REDE_DE_JANEIRO_2512, falar: (c: Fala, prazoMs?: number) => Promise<unknown> = falarPelaGemini): Criar {
  const erros = new Map<string, unknown>()
  const pelaGemini = async (corpo: Fala, opcoes: unknown): Promise<Awaited<ReturnType<Criar>> | null> => {
    const prazo = (opcoes as { timeout?: unknown } | undefined)?.timeout // o mesmo que quem chamou daria à OpenAI
    return (await falar(corpo, typeof prazo === 'number' && prazo > 0 ? prazo : undefined).catch(() => null)) as Awaited<ReturnType<Criar>> | null
  }
  return async (corpo, opcoes) => {
    const modelo = String(corpo?.model ?? ''), naLista = modo === 'public' && (OPENAI_SPEECH_RETIRING_2512 as readonly string[]).includes(modelo)
    if (!naLista) return criar(corpo, opcoes)
    let erro = erros.get(modelo)
    if (!erro || !jaSaiu2512(modelo)) {
      try { return await criar(corpo, opcoes) } catch (e) {
        // SEM-CREDITO-2512 — a conta da OpenAI zerou: a mesma fala pela Gemini, só desta vez. Ela também falhou: o erro original segue para a voz reserva de sempre.
        if (semCredito2512(e)) {
          if (!cabeDesvio2512('voz')) throw e
          const comecou = Date.now(), som = await pelaGemini(corpo, opcoes)
          void writeServerEvent(rastroDoDesvio2512('voz', modelo, Date.now() - comecou, som !== null)).catch(() => false)
          if (!som) throw e
          return som
        }
        if (!modeloSaiu2512(e, modelo)) throw e
        erro = e; erros.set(modelo, e)
        console.error(`[rede-de-janeiro] a OpenAI recusou a voz ${modelo}: a fala sai pela Gemini`)
        if (marcarSaida2512(modelo)) void writeServerEvent({ name: REDE_DE_JANEIRO_EVENTO_2512, path: '/lib/vozSemOpenAI2512', metadata: { modelo, via: 'voz' } }).catch(() => false)
      }
    }
    const pronta = await pelaGemini(corpo, opcoes)
    if (!pronta) throw erro
    return pronta
  }
}

const memo = new WeakMap<object, OpenAI['audio']>()
/** O `audio` do cliente com `speech.create` protegido; a transcrição e o resto passam intactos. */
export function audioComRede2512(client: OpenAI): OpenAI['audio'] {
  const pronto = memo.get(client)
  if (pronto) return pronto
  const passa = <T extends object>(alvo: T, chave: string, valor: unknown): T => new Proxy(alvo, { get(t, p) { if (p === chave) return valor; const v = Reflect.get(t, p, t) as unknown; return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(t) : v } })
  const speech = client.audio.speech, protegida = passa(speech, 'create', comVozReserva2512(speech.create.bind(speech) as unknown as Criar)), audio = passa(client.audio, 'speech', protegida)
  memo.set(client, audio)
  return audio
}

// SEM-CREDITO-2512 — a conta da OpenAI ficou sem crédito. O roteiro já tinha o caminho reserva (lib/llmFallback.ts, desde 28/09), mas as leituras e os juízes do filme, que chamam
// a OpenAI com `fetch`, e a voz em inglês não: o filme saía sem ninguém conferir personagem, assunto e plano. Aqui, só quando a OpenAI DIZ que o crédito acabou, a mesma leitura
// vai ao MESMO modelo pelo roteador da fal, e a voz sai pela Gemini, que já narra os outros idiomas. Nada fica na memória: a próxima chamada tenta a OpenAI primeiro, porque o
// crédito pode voltar no minuto seguinte. Tráfego (429 de ritmo), chave errada e pedido ruim seguem o caminho de sempre.
import { REDE_DE_JANEIRO_2512, type ModoRede2512 } from '@/lib/modelosDesligados2512'

export const SEM_CREDITO_EVENTO_2512 = 'openai_sem_credito_2512'
export const ROTEADOR_DA_FAL_2512 = 'https://fal.run/openrouter/router/openai/v1/chat/completions'
/** O que a OpenAI diz quando o saldo acaba. */
const ACABOU = /credit_balance_exhausted|insufficient_quota|no credits remaining|exceeded your current quota/i

export function semCredito2512(erro: unknown): boolean {
  const e = erro as { status?: unknown; code?: unknown; message?: unknown; error?: { code?: unknown; message?: unknown } } | null
  return e?.status === 429 && [e.code, e.message, e.error?.code, e.error?.message].some((x) => typeof x === 'string' && ACABOU.test(x))
}

type Fetch = typeof fetch
/** Uma conclusão de verdade: o roteador às vezes responde 200 com o erro no corpo. */
const temResposta = (c: unknown): boolean => {
  const r = c as { error?: unknown; choices?: Array<{ finish_reason?: unknown; message?: { content?: unknown } }> } | null, um = r?.choices?.[0]
  return !!um && (r?.error === undefined || r.error === null) && um.finish_reason !== 'error' && typeof um.message?.content === 'string' && um.message.content.trim() !== ''
}
/** A mesma leitura pelo roteador da fal, no prazo que quem chamou já tinha. null = não deu: vale a resposta original da OpenAI. A chave da OpenAI nunca vai junto. */
export async function leituraPelaFal2512(base: Fetch, pedido: Record<string, unknown>, sinal: AbortSignal | null | undefined, modo: ModoRede2512 = REDE_DE_JANEIRO_2512): Promise<Response | null> {
  const chave = process.env.FAL_KEY
  if (modo !== 'public' || !chave || typeof pedido.model !== 'string') return null
  try {
    const r = await base(ROTEADOR_DA_FAL_2512, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Key ${chave}` }, body: JSON.stringify({ ...pedido, model: 'openai/' + pedido.model }), cache: 'no-store', ...(sinal ? { signal: sinal } : {}) })
    return r.ok && temResposta(await r.clone().json().catch(() => null)) ? r : null
  } catch { return null }
}

/** Teto de desvios por servidor e por hora: a conta parada não pode esvaziar a carteira da fal. Um filme faz de 10 a 15 leituras e uma ou duas falas. */
export const TETO_POR_HORA_2512 = { leitura: 300, voz: 40 } as const
export type ViaDoDesvio2512 = keyof typeof TETO_POR_HORA_2512
const CONTA = Symbol.for('kineo.sem-credito-2512')
/** Uma conta só por processo: a partida do servidor e cada rota são pacotes separados, e cada um teria a sua. */
const desvios = (): Record<ViaDoDesvio2512, number[]> => ((globalThis as unknown as Record<symbol, Record<ViaDoDesvio2512, number[]> | undefined>)[CONTA] ??= { leitura: [], voz: [] })
/** Cabe mais um desvio nesta hora? Se cabe, ele já conta, dê certo ou não. */
export function cabeDesvio2512(via: ViaDoDesvio2512, agora = Date.now()): boolean {
  const d = desvios()[via]
  while (d.length && agora - d[0] >= 3_600_000) d.shift()
  if (d.length >= TETO_POR_HORA_2512[via]) return false
  d.push(agora)
  return true
}
/** O rastro de cada desvio, deu certo ou não: o modelo, por onde, em quanto tempo e quantos houve nesta hora neste servidor. */
export const rastroDoDesvio2512 = (via: ViaDoDesvio2512, modelo: string, ms: number, ok: boolean) =>
  ({ name: SEM_CREDITO_EVENTO_2512, path: '/lib/semCreditoOpenAI2512', metadata: { via, modelo, ms, ok, nesta_hora: desvios()[via].length } })

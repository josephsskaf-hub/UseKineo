// SEM-CREDITO-2512 — a conta da OpenAI ficou sem crédito. O roteiro já tinha o caminho reserva (lib/llmFallback.ts, desde 28/09), mas as leituras e os juízes do filme, que chamam
// a OpenAI com `fetch`, e a voz em inglês não: o filme saía sem ninguém conferir personagem, assunto e plano. Aqui, só quando a OpenAI DIZ que o crédito acabou, a mesma leitura
// vai ao MESMO modelo pelo roteador da fal, e a voz sai pela Gemini, que já narra os outros idiomas. Nada fica na memória: a próxima chamada tenta a OpenAI primeiro, porque o
// crédito pode voltar no minuto seguinte. Tráfego (429 de ritmo), chave errada e pedido ruim seguem o caminho de sempre.
import { REDE_DE_JANEIRO_2512, type ModoRede2512 } from '@/lib/modelosDesligados2512'

export const SEM_CREDITO_EVENTO_2512 = 'openai_sem_credito_2512'
export const ROTEADOR_DA_FAL_2512 = 'https://fal.run/openrouter/router/openai/v1/chat/completions'
/** O que a OpenAI diz quando o saldo acaba. */
const ACABOU = /insufficient_quota|no credits remaining|exceeded your current quota/i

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

let avisou = false
/** Uma vez por servidor: é o rastro de que a conta acabou, com a hora. */
export function primeiroAviso2512(): boolean { const primeiro = !avisou; avisou = true; return primeiro }

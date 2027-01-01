// REDE-DE-JANEIRO-2512 — a OpenAI desliga a voz dos filmes em inglês em 06/01/2027 e os modelos de texto do site em 14/01/2027 (datas em lib/aiModels.ts, conferidas em 25/12).
// Esta é a rede, não a troca: enquanto o modelo de sempre responde, nada muda. Quando ele for recusado por NÃO EXISTIR MAIS, a mesma chamada sai pelo substituto, e as
// próximas deste servidor já vão direto. Falta de crédito, tráfego, chave errada e pedido ruim não são desligamento: seguem o caminho de sempre. Só regras: a rede mora em
// lib/llmFallback.ts (texto) e lib/vozSemOpenAI2512.ts (voz).
import { OPENAI_SHUTDOWN_DATES, OPENAI_SUBSTITUTES_2512 } from '@/lib/aiModels'

export type ModoRede2512 = 'off' | 'public'
/** 'off' = o erro do modelo desligado volta a quem chamou, como antes. */
export const REDE_DE_JANEIRO_2512: ModoRede2512 = 'public'
export const REDE_DE_JANEIRO_EVENTO_2512 = 'modelo_desligado_2512'

export const substitutoDe2512 = (modelo: unknown, modo: ModoRede2512 = REDE_DE_JANEIRO_2512): string | null =>
  modo === 'public' && typeof modelo === 'string' && Object.prototype.hasOwnProperty.call(OPENAI_SUBSTITUTES_2512, modelo) ? OPENAI_SUBSTITUTES_2512[modelo as keyof typeof OPENAI_SUBSTITUTES_2512] : null

/** Este já é um dos modelos que ficam no lugar dos que saem? */
export const ehSubstituto2612 = (modelo: unknown): modelo is string => typeof modelo === 'string' && (Object.values(OPENAI_SUBSTITUTES_2512) as string[]).includes(modelo)

/** O dia que a OpenAI marcou para este modelo já chegou? Um dia de folga, pelo fuso. */
function prazoChegou(modelo: string, agoraMs: number): boolean {
  const dia = (OPENAI_SHUTDOWN_DATES as Readonly<Record<string, string>>)[modelo]
  return dia !== undefined && agoraMs >= Date.parse(dia + 'T00:00:00Z') - 86_400_000
}
/** A frase que só um modelo desligado recebe. */
const DESLIGADO = /model_(?:deprecated|retired|decommissioned)|\bmodels?\b[^\n]{0,160}\b(?:has|have|was|were) (?:been )?(?:deprecated|retired|removed|shut ?down|discontinued|decommissioned|turned off)\b/i
/** A recusa que cita o modelo e não diz por quê: pode ser falta de permissão ou nome errado. Só é desligamento quando o dia marcado chegou. */
const RECUSADO = /model_not_found|\binvalid[_ ]model\b|\bmodels?\b[^\n]{0,160}\b(?:does not exist|do(?:es)? not have access|not found|no longer (?:available|supported|exists))\b/i
/** "This model no longer supports parameter X" fala do pedido, não do modelo. */
const DO_PEDIDO = /\bparameters?\b|\barguments?\b|\bfields?\b|(?:unsupported|invalid|missing)_(?:parameter|value|field)/i
/**
 * O erro diz que ESTE modelo saiu do ar? Antes do dia marcado, só com a frase que não deixa dúvida; do dia em diante, qualquer recusa que cite o modelo, e o 404 do próprio
 * endereço. Trocar sem motivo gastaria na fal e ficaria na memória do servidor, então crédito, tráfego, chave e pedido ruim nunca contam.
 */
export function modeloSaiu2512(erro: unknown, modelo: unknown, agoraMs = Date.now()): boolean {
  const e = erro as { status?: unknown; code?: unknown; message?: unknown; error?: { code?: unknown; message?: unknown } } | null
  if (!e || typeof modelo !== 'string' || (e.status !== 400 && e.status !== 403 && e.status !== 404 && e.status !== 410)) return false
  const dito = [e.code, e.error?.code, e.message, e.error?.message].filter((x) => typeof x === 'string').join(' · ')
  if (DO_PEDIDO.test(dito)) return false
  if (DESLIGADO.test(dito)) return true
  return prazoChegou(modelo, agoraMs) && (e.status === 404 || e.status === 410 || RECUSADO.test(dito))
}

/** O substituto recusou o ÚNICO campo que a rede acrescenta ao pedido. Imagem ruim, texto longo e esquema inválido são de quem chamou, e o erro volta para lá. */
export function campoRecusado2512(erro: unknown): boolean {
  const e = erro as { status?: unknown; message?: unknown; param?: unknown; error?: { message?: unknown; param?: unknown } } | null
  return e?.status === 400 && [e.message, e.param, e.error?.message, e.error?.param].some((x) => typeof x === 'string' && /\breasoning[_. ]effort\b/i.test(x))
}

type Corpo = Record<string, unknown>
/** Os campos que os modelos novos recusam (conferido em 25/12 no catálogo público do OpenRouter); o que resta (mensagens, imagem, formato JSON, esquema) é o mesmo. */
const FORA = ['max_tokens', 'temperature', 'top_p', 'presence_penalty', 'frequency_penalty', 'logit_bias', 'logprobs', 'top_logprobs', 'stop'] as const
/**
 * O mesmo pedido para o substituto. Sem raciocínio, para responder no tempo e no tamanho de antes; `simples` tira também esse campo e dá folga ao tamanho, porque aí o
 * modelo pensa antes de responder e o pensamento conta no limite.
 */
export function corpoDoSubstituto2512(corpo: Corpo, substituto: string, simples = false): Corpo {
  const r: Corpo = { ...corpo, model: substituto }
  const teto = typeof corpo.max_completion_tokens === 'number' ? corpo.max_completion_tokens : typeof corpo.max_tokens === 'number' ? corpo.max_tokens : null
  for (const k of FORA) delete r[k]
  if (ehSubstituto2612(substituto)) delete r.seed
  if (simples) delete r.reasoning_effort
  else r.reasoning_effort = 'none'
  if (teto !== null) r.max_completion_tokens = simples ? Math.max(teto * 4, 4000) : teto
  return r
}

export function variasVersoes3112(p: Corpo): p is Corpo & { n: number } {
  return typeof p.n === 'number' && Number.isSafeInteger(p.n) && p.n > 1 && p.stream !== true
}

type Versao = { model?: string; choices: Array<{ index: number; message?: { content?: string | null } }>; usage?: Corpo }

function somarUso(total: Corpo, uso: Corpo = {}) {
  for (const [campo, valor] of Object.entries(uso)) {
    if (typeof valor === 'number') total[campo] = Number(total[campo] ?? 0) + valor
    else if (valor && typeof valor === 'object' && campo.endsWith('_details')) {
      const detalhes = (total[campo] ??= {}) as Corpo
      somarUso(detalhes, valor as Corpo)
    }
  }
}

/** Mantém a ordem do pedido mesmo quando as respostas chegam fora de ordem. */
export async function pedirVersoes3112({ n, ...uma }: Corpo & { n: number }, enviar: (corpo: Corpo) => Promise<unknown>): Promise<Versao> {
  const voltas = await Promise.allSettled(Array.from({ length: n }, async () => {
    const r = await enviar(uma) as Versao
    if (!Array.isArray(r?.choices) || !r.choices[0]) throw new Error('Resposta sem escolha')
    return r
  }))
  const boas = voltas.flatMap(v => v.status === 'fulfilled' ? [v.value] : [])
  if (!boas.length) throw (voltas[0] as PromiseRejectedResult).reason
  const usage: Corpo = {}
  for (const r of boas) somarUso(usage, r.usage)
  const choices = boas.map((r, index) => ({ ...r.choices[0], index }))
  return { ...boas[0], choices, usage }
}

const sairam = new Set<string>(), soSimples = new Set<string>()
/** O substituto recusou o corpo completo uma vez: daqui em diante, neste servidor, vai logo o simples. */
export const jaPedeSimples2512 = (substituto: string): boolean => soSimples.has(substituto)
export const marcarSimples2512 = (substituto: string): void => { soSimples.add(substituto) }
export const jaSaiu2512 = (modelo: unknown): boolean => typeof modelo === 'string' && sairam.has(modelo)
/** Lembra que o modelo saiu. true = é a primeira vez neste servidor (a hora de avisar). */
export function marcarSaida2512(modelo: string): boolean { if (sairam.has(modelo)) return false; sairam.add(modelo); return true }
/** Só para os testes. */
export const esquecerSaidas2512 = (): void => { sairam.clear(); soSimples.clear() }

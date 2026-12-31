// ESCRITOR-DE-JANEIRO-2512 — em 14/01/2027 a OpenAI desliga o gpt-4o, que escreve os roteiros. A rede (lib/modelosDesligados2512.ts) mantém o site de pé nesse dia; quem escreve
// MELHOR no lugar dele se descobre antes, com as mesmas ideias e juiz que não sabe quem escreveu. Só a conta da casa troca o modelo, por `medir_escritor.modelo`; sem ele, o cliente é o
// mesmo objeto de sempre. Só o pedido ao escritor muda: moderação, voz, prazo e o resto passam intactos.
import { corpoDoSubstituto2512 } from '@/lib/modelosDesligados2512'

export const CANDIDATOS_DE_JANEIRO_2512 = {
  'luna': { modelo: 'gpt-6-luna', esforco: 'none' }, 'luna-low': { modelo: 'gpt-6-luna', esforco: 'low' },
  // 31/12: o Sol deixou de aceitar 'none' na OpenAI. Quem pedir 'sol' recebe o esforço mínimo que ele aceita.
  'sol': { modelo: 'gpt-6.1-sol', esforco: 'low' }, 'sol-low': { modelo: 'gpt-6.1-sol', esforco: 'low' },
} as const
export type CandidatoDeJaneiro2512 = keyof typeof CANDIDATOS_DE_JANEIRO_2512
export const candidatoDeJaneiro2512 = (pedido: unknown): CandidatoDeJaneiro2512 | null =>
  typeof pedido === 'string' && Object.prototype.hasOwnProperty.call(CANDIDATOS_DE_JANEIRO_2512, pedido) ? pedido as CandidatoDeJaneiro2512 : null

export type Corpo = Record<string, unknown>
type Uso = { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
export type Resposta = { choices?: unknown[]; usage?: Uso | null }
export type Opcoes = { timeout?: number; maxRetries?: number } & Record<string, unknown>
export type Criar = (corpo: Corpo, opcoes?: Opcoes) => Promise<Resposta>
export type Cliente = { chat: { completions: { create: Criar } } }

/** O mesmo pedido do escritor para o candidato. Pensando antes de escrever, o pensamento conta no limite: o teto ganha folga. */
export function pedidoDoCandidato2512(corpo: Corpo, qual: CandidatoDeJaneiro2512): Corpo {
  const c = CANDIDATOS_DE_JANEIRO_2512[qual], r = corpoDoSubstituto2512(corpo, c.modelo)
  r.reasoning_effort = c.esforco
  if (c.esforco !== 'none' && typeof r.max_completion_tokens === 'number') r.max_completion_tokens = Math.max(r.max_completion_tokens * 4, 4000)
  return r
}

/** A rota morre aos 60 s. A medida inteira, com a nova tentativa, cabe em 50 s contados do começo dela. */
export const PRAZO_DA_MEDIDA_MS_2512 = 50_000
const somar = (usos: ReadonlyArray<Uso | null | undefined>): Uso => {
  const r = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 }
  for (const u of usos) { r.prompt_tokens += u?.prompt_tokens ?? 0; r.completion_tokens += u?.completion_tokens ?? 0; r.total_tokens += u?.total_tokens ?? 0 }
  return r
}

/** `n` versões viram `n` chamadas lado a lado, porque nem todo modelo novo aceita pedi-las numa só: uma que falhe não derruba as outras, e o uso é a soma de todas. Todas falharam = o erro da primeira. */
export async function pedirAoCandidato2512(deles: { create: Criar }, corpo: Corpo, opcoes: Opcoes | undefined, qual: CandidatoDeJaneiro2512, prazo: number): Promise<Resposta> {
  const { n, ...um } = pedidoDoCandidato2512(corpo, qual), vezes = typeof n === 'number' && n > 1 ? Math.min(n, 5) : 1
  const op = { ...opcoes, timeout: Math.min(opcoes?.timeout ?? 35_000, prazo), maxRetries: 0 }
  const voltas = await Promise.allSettled(Array.from({ length: vezes }, () => deles.create(um, op)))
  const boas = voltas.flatMap((v) => (v.status === 'fulfilled' ? [v.value] : []))
  if (!boas.length) throw (voltas[0] as PromiseRejectedResult).reason
  return { ...boas[0], choices: boas.flatMap((r) => r.choices ?? []), usage: somar(boas.map((r) => r.usage)) }
}

/**
 * O cliente que a rota usa. Sem candidato, é o próprio, o mesmo objeto. Com candidato, só o pedido ao escritor muda, e vai DIRETO à OpenAI (`direto`), sem o plano B da fal.
 */
export function escritorDeJaneiro2512<T extends object>(cliente: T, pedido: unknown, medida: { direto: () => object; inicio: number }): T {
  const qual = candidatoDeJaneiro2512(pedido)
  if (!qual) return cliente
  const doSite = () => (cliente as unknown as Cliente).chat.completions
  const criar: Criar = async (corpo, opcoes) => {
    if (corpo?.model !== 'gpt-4o') return doSite().create(corpo, opcoes)
    const resta = PRAZO_DA_MEDIDA_MS_2512 - (Date.now() - medida.inicio)
    if (resta < 2_000) throw new Error('escritor de janeiro: acabou o prazo da medida')
    return pedirAoCandidato2512((medida.direto() as Cliente).chat.completions, corpo, opcoes, qual, resta)
  }
  return new Proxy(cliente, { get: (alvo, p) => p === 'chat' ? { completions: { create: criar } } : Reflect.get(alvo, p, alvo) })
}

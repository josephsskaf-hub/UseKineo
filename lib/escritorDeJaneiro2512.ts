// ESCRITOR-DE-JANEIRO-2512 — em 14/01/2027 a OpenAI desliga o gpt-4o, que escreve os roteiros. A rede (lib/modelosDesligados2512.ts) mantém o site de pé nesse dia; quem escreve
// MELHOR no lugar dele se descobre antes, com as mesmas ideias e juiz que não sabe quem escreveu. Só a conta da casa troca o modelo, por `medir_escritor.modelo`; sem ele, o cliente é o
// mesmo objeto de sempre. Só o pedido ao escritor muda: moderação, voz, prazo e o resto passam intactos.
import { corpoDoSubstituto2512 } from '@/lib/modelosDesligados2512'

export const CANDIDATOS_DE_JANEIRO_2512 = {
  'luna': { modelo: 'gpt-6-luna', esforco: 'none' }, 'luna-low': { modelo: 'gpt-6-luna', esforco: 'low' },
  'sol': { modelo: 'gpt-6.1-sol', esforco: 'none' }, 'sol-low': { modelo: 'gpt-6.1-sol', esforco: 'low' },
} as const
export type CandidatoDeJaneiro2512 = keyof typeof CANDIDATOS_DE_JANEIRO_2512
export const candidatoDeJaneiro2512 = (pedido: unknown): CandidatoDeJaneiro2512 | null =>
  typeof pedido === 'string' && Object.prototype.hasOwnProperty.call(CANDIDATOS_DE_JANEIRO_2512, pedido) ? pedido as CandidatoDeJaneiro2512 : null

type Corpo = Record<string, unknown>
type Resposta = { choices?: unknown[] }
type Criar = (corpo: Corpo, opcoes?: unknown) => Promise<Resposta>

/** O mesmo pedido do escritor para o candidato. Pensando antes de escrever, o pensamento conta no limite: o teto ganha folga. */
export function pedidoDoCandidato2512(corpo: Corpo, qual: CandidatoDeJaneiro2512): Corpo {
  const c = CANDIDATOS_DE_JANEIRO_2512[qual], r = corpoDoSubstituto2512(corpo, c.modelo)
  r.reasoning_effort = c.esforco
  if (c.esforco !== 'none' && typeof r.max_completion_tokens === 'number') r.max_completion_tokens = Math.max(r.max_completion_tokens * 4, 4000)
  return r
}

/** O cliente que a rota usa. Sem candidato, é o próprio. `n` versões viram `n` chamadas lado a lado: nem todo modelo novo aceita pedi-las numa só, e a comparação não pode depender disso. */
export function escritorDeJaneiro2512<T extends object>(cliente: T, pedido: unknown): T {
  const qual = candidatoDeJaneiro2512(pedido)
  if (!qual) return cliente
  const criar: Criar = async (corpo, opcoes) => {
    const original = (cliente as unknown as { chat: { completions: { create: Criar } } }).chat.completions
    if (corpo?.model !== 'gpt-4o') return original.create(corpo, opcoes)
    const { n, ...um } = pedidoDoCandidato2512(corpo, qual), vezes = typeof n === 'number' && n > 1 ? Math.min(n, 5) : 1
    const respostas = await Promise.all(Array.from({ length: vezes }, () => original.create(um, opcoes)))
    return vezes === 1 ? respostas[0] : { ...respostas[0], choices: respostas.flatMap((r) => r.choices ?? []) }
  }
  return new Proxy(cliente, { get: (alvo, p) => p === 'chat' ? { completions: { create: criar } } : Reflect.get(alvo, p, alvo) })
}

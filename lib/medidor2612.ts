// LEITURAS-DE-JANEIRO-2612 — o medidor: a mesma leitura do filme, direto na OpenAI, sem a rede de janeiro e sem a fal. Com a rede no caminho, o modelo de hoje desligado viraria o
// substituto e a comparação seria dele com ele mesmo; e uma conta sem crédito gastaria a carteira dos vídeos. Anota o modelo que RESPONDEU (o que a OpenAI escreve na resposta) e,
// se não for o pedido, ou se a OpenAI recusou, a comparação não vale. Só a conta da casa: a sonda do admin e o ensaio sem gasto de vídeo da rota do filme.
import { ENDERECO_2512, fetchSemRede2612 } from '@/lib/redeNoFetch2512'
import { candidatoDeJaneiro2512, type CandidatoDeJaneiro2512 } from '@/lib/escritorDeJaneiro2512'

export type QuemMede2612 = 'hoje' | CandidatoDeJaneiro2512
export const quemMede2612 = (v: unknown): QuemMede2612 | null => (v === 'hoje' ? 'hoje' : candidatoDeJaneiro2512(v))
/** `status` null = não respondeu no prazo (conta como lentidão, não como troca). */
export type UsoMedido2612 = { pedido: string; respondeu: string | null; vale: boolean; status: number | null; ms: number; tokens: unknown; bruto: string | null }
/** "gpt-4o-2024-08-06" é o gpt-4o; "gpt-4o-mini-2024-07-18" não é. */
export const mesmoModelo2612 = (pedido: string, respondeu: string | null): boolean => respondeu !== null && respondeu.startsWith(pedido) && /^(?:-\d{4}-\d{2}-\d{2})?$/.test(respondeu.slice(pedido.length))

export interface Medidor2612 { quem: QuemMede2612; usos: UsoMedido2612[]; fetch: typeof fetch; criar: (corpo: object, opcoes: { timeout: number }) => Promise<unknown>; relato: () => { quem: QuemMede2612; comparacao_vale: boolean; usos: UsoMedido2612[] } }
/** null = não pediram medida, ou pediram um modelo fora da lista. */
export function abrirMedidor2612(pedido: unknown, base?: typeof fetch): Medidor2612 | null {
  const quem = quemMede2612(pedido)
  if (!quem) return null
  const usos: UsoMedido2612[] = [], sair = base ?? fetchSemRede2612()
  const medido = (async (u: Parameters<typeof fetch>[0], i?: RequestInit) => {
    const t0 = Date.now(), uso: UsoMedido2612 = { pedido: String((JSON.parse(String(i?.body)) as { model?: unknown }).model), respondeu: null, vale: false, status: null, ms: 0, tokens: null, bruto: null }
    usos.push(uso)
    try {
      const r = await sair(u, i), c = await r.clone().json().catch(() => null) as { model?: unknown; usage?: unknown; choices?: Array<{ message?: { content?: string } }> } | null
      uso.status = r.status; uso.respondeu = typeof c?.model === 'string' ? c.model : null; uso.vale = r.ok && mesmoModelo2612(uso.pedido, uso.respondeu); uso.tokens = c?.usage ?? null; uso.bruto = c?.choices?.[0]?.message?.content ?? null
      return r
    } finally { uso.ms = Date.now() - t0 }
  }) as typeof fetch
  const criar = async (corpo: object, opcoes: { timeout: number }): Promise<unknown> => {
    const r = await medido(ENDERECO_2512, { method: 'POST', signal: AbortSignal.timeout(opcoes.timeout), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ''}` }, body: JSON.stringify(corpo) })
    if (!r.ok) throw new Error(`medida: a OpenAI respondeu ${r.status}`)
    return r.json()
  }
  return { quem, usos, fetch: medido, criar, relato: () => ({ quem, comparacao_vale: usos.some((x) => x.vale) && usos.every((x) => x.vale || x.status === null), usos }) }
}

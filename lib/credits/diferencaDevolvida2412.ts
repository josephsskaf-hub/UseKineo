// KINEO-SOBRA-NO-ESTORNO-2412 — filme encurtado recebe a diferença de preço logo depois do débito (V2-PRECO-DA-DURACAO-ENTREGUE).
// Se ele falhar depois, o estorno devolve o débito inteiro; sem este desconto, a diferença voltaria duas vezes.
import type { SupabaseClient } from '@supabase/supabase-js'

export const DIFERENCA_DEVOLVIDA_EVENTO = 'cinematic_duration_price_adjusted'

/** Quanto deste débito já voltou. Só vale o registro que fecha a conta: cobrado = débito, cobrado − entregue = devolvido. */
export function diferencaJaDevolvida(metadata: unknown, debito: number): number {
  const m = (metadata ?? {}) as { charged?: unknown; delivered_price?: unknown; refunded?: unknown }
  const cobrado = m.charged, entregue = m.delivered_price, voltou = m.refunded
  if (!Number.isSafeInteger(cobrado) || !Number.isSafeInteger(entregue) || !Number.isSafeInteger(voltou)) return 0
  if (cobrado !== debito || (entregue as number) <= 0 || (voltou as number) <= 0) return 0
  return (cobrado as number) - (entregue as number) === voltou ? (voltou as number) : 0
}

/** Chamado só por quem venceu o estorno (valor > 0), uma vez. Devolve o que tirou. Nunca lança: na dúvida, o crédito fica com a pessoa.
 *  O débito ORIGINAL manda: se o banco devolveu menos que ele, a diferença já foi descontada lá dentro (refund_render_credits) e aqui não se tira mais nada. Vários registros
 *  do mesmo filme: só contam os que fecham com esse débito, e, se discordarem, o menor. */
export async function descontarDiferencaDevolvida(db: SupabaseClient, referencia: string, estornado: number): Promise<number> {
  if (!referencia.startsWith('cinematic-') || !(estornado > 0)) return 0
  try {
    const dono = await db.from('credit_debits').select('user_id, amount').eq('render_id', referencia).maybeSingle()
    const { user_id: userId, amount: debito } = (dono.data ?? {}) as { user_id?: unknown; amount?: unknown }
    if (dono.error || typeof userId !== 'string' || !userId || debito !== estornado) return 0
    const lido = await db.from('events').select('metadata').eq('user_id', userId).eq('name', DIFERENCA_DEVOLVIDA_EVENTO)
      .eq('metadata->>billing_reference', referencia).limit(20)
    if (lido.error) { console.error('[refund] diferença não lida, crédito mantido:', lido.error.message); return 0 }
    const provadas = ((lido.data as { metadata?: unknown }[] | null) ?? []).map((r) => diferencaJaDevolvida(r.metadata, estornado)).filter((n) => n > 0)
    if (!provadas.length) return 0
    const diferenca = Math.min(...provadas)
    const { error } = await db.rpc('add_video_credits', { p_user: userId, p_amount: -diferenca })
    if (error) { console.error('[refund] diferença não descontada, crédito mantido:', error.message); return 0 }
    return diferenca
  } catch (e) {
    console.error('[refund] desconto da diferença falhou, crédito mantido:', e instanceof Error ? e.message : String(e))
    return 0
  }
}

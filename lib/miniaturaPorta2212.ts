// KINEO-TRANCA-MINIATURA-2212 — a porta da miniatura (/api/generate-thumbnail).
//
// Cada pedido compra até 3 imagens gpt-image-2 na conta da OpenAI, a mesma que escreve o roteiro e faz a narração de todo filme. Até 22/12/2026
// a rota aceitava pedido SEM login e sem limite nenhum: qualquer robô gastava esse saldo, e saldo zerado para o filme de todo mundo (alerta do
// Kineo Revisor de 17/12). Agora só com conta, e com um teto por conta em 24 h.
//
// A tela também conta (2 por dia no grátis), mas no navegador, onde qualquer um apaga. O teto grátis daqui é o dobro do dela: quem usa a tela
// normalmente nunca esbarra nele, nem na virada do dia. O do pagante é um freio de abuso, longe de qualquer uso de gente.
//
// Sem leitura ou sem gravação do contador, não gasta: a pessoa tenta de novo em um minuto.
import { createClient } from '@supabase/supabase-js'
import { writeServerEvent } from '@/lib/serverEvents'

export const MINIATURA_EVENTO_2212 = 'thumbnail_requested_2212'
export const MINIATURAS_GRATIS_24H_2212 = 4
export const MINIATURAS_PAGANTE_24H_2212 = 100

export type VereditoDaMiniatura2212 = 'pode' | 'limite' | 'sem_contador'

/** Quantos pedidos esta conta fez nas últimas 24 h. null = não deu para ler. */
async function pedidosEm24h(userId: string): Promise<number | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !chave) return null
  try {
    const { count, error } = await createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } })
      .from('events')
      .select('id', { count: 'exact', head: true })
      .eq('name', MINIATURA_EVENTO_2212)
      .eq('user_id', userId)
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    return error || typeof count !== 'number' ? null : count
  } catch {
    return null
  }
}

/** Chamar logo ANTES da primeira imagem paga. Só 'pode' libera o gasto. */
export async function admitirMiniatura2212(pedido: { userId: string; pagante: boolean; imagens: number }): Promise<VereditoDaMiniatura2212> {
  const teto = pedido.pagante ? MINIATURAS_PAGANTE_24H_2212 : MINIATURAS_GRATIS_24H_2212
  const antes = await pedidosEm24h(pedido.userId)
  if (antes === null) return 'sem_contador'
  // Recusa não grava: insistir não empurra a hora de voltar.
  if (antes >= teto) return 'limite'
  // Grava ANTES de gastar e conta de novo: dez pedidos no mesmo segundo leem todos o mesmo "antes", mas só os primeiros `teto` passam aqui.
  const gravou = await writeServerEvent({
    name: MINIATURA_EVENTO_2212,
    userId: pedido.userId,
    metadata: { images: pedido.imagens, paid: pedido.pagante },
  })
  if (!gravou) return 'sem_contador'
  const depois = await pedidosEm24h(pedido.userId)
  if (depois === null) return 'sem_contador'
  return depois > teto ? 'limite' : 'pode'
}

/** A frase que a tela mostra quando a porta não abre. */
export function recusaDaMiniatura2212(veredito: Exclude<VereditoDaMiniatura2212, 'pode'>, pagante: boolean): { status: 429 | 503; error: string } {
  if (veredito === 'sem_contador') return { status: 503, error: 'Could not start right now. Please try again in a minute.' }
  return {
    status: 429,
    error: pagante
      ? 'You have reached the limit of thumbnails for the last 24 hours. Please try again later.'
      : 'Daily free limit reached. Come back tomorrow, or upgrade for more thumbnails.',
  }
}

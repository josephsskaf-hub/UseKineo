// PEDIDO-FECHADO-2412 — lê o registro assinado DESTA geração. Só leitura; sem registro, sem ambiente ou com erro: null, e a rota segue como sempre.
import { createClient } from '@supabase/supabase-js'
import { loadVerifiedCinematicClaim, type CinematicClaim } from '@/lib/cinematic/claim'
import { FALA_GRATIS_EVENTO_2212 } from '@/lib/cinematic/falaLongaGratis2212'
import { falaQueCabeLigada2712 } from '@/lib/cinematic/falaQueCabe2712'
import type { PedidoFechado } from '@/lib/cinematic/pedidoFechado2412'
import { palavrasNoRitmo } from '@/lib/create/falaDoFilmeGratis'

export async function lerPedido2412(userId: string, generationId: string): Promise<CinematicClaim | null> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !secret) return null
    const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
    const lido = await loadVerifiedCinematicClaim({ db, secret, userId, generationId })
    return lido.ok ? lido.claim : null
  } catch { return null }
}

/** FALA-QUE-CABE-2712 — a voz que a recusa DESTE pedido mediu, no passo natural, e quantas palavras cabem nele: quem reconecta recebe o mesmo que teria lido. Só leitura; sem a medida, null. Nunca lança. */
export async function medidaDaRecusa2712(userId: string, generationId: string): Promise<PedidoFechado['fala']> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!falaQueCabeLigada2712() || !url || !secret) return null
    const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data } = await db.from('events').select('metadata').eq('user_id', userId).eq('name', FALA_GRATIS_EVENTO_2212).eq('session_id', generationId).limit(1).maybeSingle()
    const m = (data?.metadata ?? {}) as { segundos?: unknown; palavras?: unknown; velocidade?: unknown; desfecho?: unknown }
    if (m.desfecho !== 'recusada' || typeof m.segundos !== 'number' || !(m.segundos > 15.5)) return null
    return { segundos: m.segundos, palavrasQueCabem: typeof m.palavras === 'number' && (m.velocidade ?? 1) === 1 ? palavrasNoRitmo(m.palavras, m.segundos) : undefined } // velocidade escrita no texto: como na recusa, nenhum número é sugerido
  } catch { return null }
}

// PEDIDO-FECHADO-2412 — lê o registro assinado DESTA geração. Só leitura; sem registro, sem ambiente ou com erro: null, e a rota segue como sempre.
import { createClient } from '@supabase/supabase-js'
import { loadVerifiedCinematicClaim, type CinematicClaim } from '@/lib/cinematic/claim'

export async function lerPedido2412(userId: string, generationId: string): Promise<CinematicClaim | null> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !secret) return null
    const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
    const lido = await loadVerifiedCinematicClaim({ db, secret, userId, generationId })
    return lido.ok ? lido.claim : null
  } catch { return null }
}

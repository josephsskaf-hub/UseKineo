import { createClient } from '@supabase/supabase-js'

// SALDO-DA-MIDIA-2812 — imagem, edição, ampliação e áudio. O débito do banco para em zero e nunca recusa, então a falta de saldo
// se decide aqui, antes de moderar, cobrar e gerar. Sem conseguir ler o saldo, não gera: melhor pedir de novo do que dar de graça.
export async function mediaBalanceRefusal(userId: string, cost: number): Promise<{ status: number; body: { error: string; code: string; balance?: number } } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  const falhou = { status: 503, body: { error: 'That did not work. Please try again.', code: 'debit_failed' } }
  if (!url || !key) return falhou
  try {
    const { data, error } = await createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      .from('profiles').select('video_credits').eq('id', userId).maybeSingle()
    const balance = data?.video_credits
    if (error || typeof balance !== 'number' || !Number.isFinite(balance)) return falhou
    return balance < cost ? { status: 402, body: { error: 'Not enough credits.', code: 'credits', balance } } : null
  } catch { return falhou }
}

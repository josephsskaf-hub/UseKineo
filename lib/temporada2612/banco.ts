import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** TEMPORADA-2612 — o banco lido como servidor. null = sem chave: quem chama recusa, nunca segue sem conferir. */
export function bancoDaTemporada2612(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}

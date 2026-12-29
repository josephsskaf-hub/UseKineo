import { NextResponse } from 'next/server'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { CINEMATIC_CLAIM_EVENT, CINEMATIC_CLAIM_PATH, verifyCinematicClaimRow } from '@/lib/cinematic/claim'
import { falaExigidaNoFilme2412, filmeParadoSemFala2412 } from '@/lib/cinematic/falaPerdida2412'
import { JANELA_SEM_FALA_MS, type FilmeSemFala2412 } from '@/lib/library/filmeSemFala2412'

// KINEO-DIALOGO-VIRA-FALA-2412 — SÓ LEITURA. Os filmes da própria pessoa que pararam porque os personagens não puderam falar, com o crédito já de volta, para a
// Library mostrar a escolha a quem fechou a aba. Sempre pelo user.id da sessão e só com o registro assinado conferido. Qualquer falha = lista vazia.
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function GET() {
  try {
    const { data: { user } } = await createServerSupabase().auth.getUser()
    if (!user) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !secret) return NextResponse.json({ films: [], degraded: true })
    const admin = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await admin.from('events').select('id,name,user_id,path,session_id,metadata,created_at')
      .eq('user_id', user.id).eq('name', CINEMATIC_CLAIM_EVENT).eq('path', CINEMATIC_CLAIM_PATH)
      .eq('metadata->>status', 'released').eq('metadata->response->kling4_trial->gemini_queda->>estado', 'fala_parada')
      .gte('created_at', new Date(Date.now() - JANELA_SEM_FALA_MS).toISOString()).order('created_at', { ascending: false }).limit(3)
    if (error) return NextResponse.json({ films: [], degraded: true })
    const films = (data ?? []).flatMap((row): FilmeSemFala2412[] => {
      const lido = verifyCinematicClaimRow({ row, secret, userId: user.id, generationId: String(row.session_id ?? '') })
      const registro = lido.ok && lido.claim && lido.claim.response?.motivo !== 'conteudo' && filmeParadoSemFala2412(lido.claim) ? falaExigidaNoFilme2412(lido.claim) : null
      return registro ? [{ id: String(row.session_id), ...registro }] : []
    })
    return NextResponse.json({ films })
  } catch (error: unknown) {
    console.error('[renders/sem-fala] unexpected error:', error instanceof Error ? error.message : String(error))
    return NextResponse.json({ films: [], degraded: true })
  }
}

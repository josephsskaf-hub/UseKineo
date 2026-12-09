import { NextResponse } from 'next/server'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { COMPOSE_CLAIM_EVENT, COMPOSE_CLAIM_PATH } from '@/lib/composeClaim'
import { CINEMATIC_CLAIM_EVENT, CINEMATIC_CLAIM_PATH } from '@/lib/cinematic/claim'
import { filmesEmVooDasClaims, JANELA_EM_VOO_MS, type ClaimLida } from '@/lib/renders/emVoo0912'

// KINEO-FILME-PRONTO-0912 [dono 09/12: "a pessoa ir vendo os vídeos dela que estão renderizando"] — SÓ LEITURA.
// Lista os filmes da pessoa que ainda estão renderizando, para a tela de espera mostrar "Also rendering" ao lado do filme
// do palco. Lê as MESMAS fontes da sonda /api/compose/active (claims em `events` e `videos` por render_id), sempre filtrado
// pelo user.id da sessão; não escreve nada, não chama fornecedor. A decisão (o que conta como "em voo") é pura e mora em
// lib/renders/emVoo0912.ts, com guardião. Qualquer falha devolve lista vazia: o painel some, a espera segue igual.

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store' // ver o cabeçalho de /api/compose/active (Data Cache da Vercel em rota só-GET)

export async function GET() {
  try {
    const supabase = createServerSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceKey) return NextResponse.json({ films: [], degraded: true })
    const admin = createAdminClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

    const since = new Date(Date.now() - JANELA_EM_VOO_MS).toISOString()
    const [compose, cinematic, falhas] = await Promise.all([
      admin.from('events').select('metadata, session_id, created_at')
        .eq('user_id', user.id).eq('name', COMPOSE_CLAIM_EVENT).eq('path', COMPOSE_CLAIM_PATH)
        .gte('created_at', since).order('created_at', { ascending: false }).limit(10),
      admin.from('events').select('metadata, session_id, created_at')
        .eq('user_id', user.id).eq('name', CINEMATIC_CLAIM_EVENT).eq('path', CINEMATIC_CLAIM_PATH)
        .gte('created_at', since).order('created_at', { ascending: false }).limit(10),
      admin.from('events').select('metadata, created_at')
        .eq('user_id', user.id).eq('name', 'generation_stage_error')
        .gte('created_at', since).order('created_at', { ascending: false }).limit(20),
    ])
    if (compose.error || cinematic.error) return NextResponse.json({ films: [], degraded: true })

    const composeRows = (compose.data ?? []) as ClaimLida[]
    const renderIds = composeRows
      .map((r) => (r.metadata && typeof r.metadata === 'object' ? (r.metadata as Record<string, unknown>).render_id : null))
      .filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 160)
    let prontos: string[] = []
    if (renderIds.length > 0) {
      const { data, error } = await admin.from('videos').select('render_id').eq('user_id', user.id).in('render_id', renderIds)
      if (error) return NextResponse.json({ films: [], degraded: true })
      prontos = (data ?? []).map((r) => (typeof r.render_id === 'string' ? r.render_id : '')).filter(Boolean)
    }

    const films = filmesEmVooDasClaims({
      compose: composeRows,
      cinematic: (cinematic.data ?? []) as ClaimLida[],
      falhas: falhas.error ? [] : ((falhas.data ?? []) as ClaimLida[]),
      renderIdsProntos: prontos,
    })
    return NextResponse.json({ films })
  } catch (error: unknown) {
    console.error('[renders/in-flight] unexpected error:', error instanceof Error ? error.message : String(error))
    return NextResponse.json({ films: [], degraded: true })
  }
}

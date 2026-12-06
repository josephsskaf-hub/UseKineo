// KINEO-HERANCA-DO-PERSONAGEM-0612 — leitor server-side owner-bound do Filme 1 para o Episódio 2.
// Reutiliza a mesma cadeia sem migration de lib/filmComplete/server.ts:59-75:
//   videos (id + user_id + status='completed') -> COMPOSE_CLAIM_EVENT -> CINEMATIC_CLAIM_EVENT -> quality_snapshot.
// Nunca aceita URL ou ficha vinda do cliente; nunca vaza filme de outra conta.
import type { SupabaseClient } from '@supabase/supabase-js'
import { COMPOSE_CLAIM_EVENT } from '@/lib/composeClaim'
import { CINEMATIC_CLAIM_EVENT, cinematicClaimId } from '@/lib/cinematic/claim'
import { filmQualityFromBirth, readFilmQualitySnapshot, type FilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import { extrairHerancaDoFilme1_0612, type HerancaDoPersonagem0612 } from '@/lib/cinematic/herancaPersonagem0612'

type Meta = Record<string, unknown>
const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

async function snapshotDoFilme1(
  db: SupabaseClient,
  userId: string,
  parentVideoId: string,
): Promise<{ donoUserId: string; snapshot: FilmQualitySnapshot } | null> {
  const { data: video, error: ve } = await db
    .from('videos')
    .select('id, user_id, render_id, status')
    .eq('id', parentVideoId)
    .eq('user_id', userId)
    .maybeSingle()
  if (ve || !video || video.user_id !== userId || video.status !== 'completed' || !text(video.render_id)) {
    return null
  }
  const { data: compose, error: ce } = await db
    .from('events')
    .select('session_id, metadata')
    .eq('user_id', userId)
    .eq('name', COMPOSE_CLAIM_EVENT)
    .eq('metadata->>render_id', video.render_id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (ce) return null
  const sourceGenerationId = text((compose?.metadata as Meta | undefined)?.generation_id) || text(compose?.session_id)
  if (!sourceGenerationId) return null

  const { data: birth, error: be } = await db
    .from('events')
    .select('metadata')
    .eq('user_id', userId)
    .eq('name', CINEMATIC_CLAIM_EVENT)
    .eq('id', cinematicClaimId(userId, sourceGenerationId))
    .maybeSingle()
  if (be) return null
  const response = birth?.metadata?.response && typeof birth.metadata.response === 'object'
    ? (birth.metadata.response as Meta)
    : {}
  const saved = readFilmQualitySnapshot(response.quality_snapshot)
  if (saved && saved.sourceGenerationId === sourceGenerationId) {
    return { donoUserId: video.user_id, snapshot: saved }
  }
  const { data: evs } = await db
    .from('events')
    .select('name, metadata')
    .eq('user_id', userId)
    .eq('session_id', sourceGenerationId)
    .in('name', ['cinematic_character_sheet', 'cinematic_still_critic'])
    .order('created_at', { ascending: false })
    .limit(100)
  const values = (name: string) =>
    (evs ?? [])
      .filter((row) => row.name === name)
      .map((row) => (row.metadata && typeof row.metadata === 'object' ? (row.metadata as Meta) : {}))
  return {
    donoUserId: video.user_id,
    snapshot: filmQualityFromBirth({
      sourceGenerationId,
      response,
      sheetEvents: values('cinematic_character_sheet'),
      criticEvents: values('cinematic_still_critic'),
    }),
  }
}

/**
 * Carrega ficha + foto de referência do Filme 1 para o Episódio 2 (owner-bound).
 * Falha segura: qualquer erro/ausência retorna null sem derrubar a geração.
 */
export async function carregarHerancaDoFilme1_0612(
  db: SupabaseClient | null,
  userId: string,
  parentVideoId: string | null,
  limparNome?: (nome: string) => string,
): Promise<HerancaDoPersonagem0612 | null> {
  if (!db || !userId || !parentVideoId) return null
  try {
    const lido = await snapshotDoFilme1(db, userId, parentVideoId)
    if (!lido) return null
    return extrairHerancaDoFilme1_0612({
      origemVideoId: parentVideoId,
      donoVideoUserId: lido.donoUserId,
      solicitanteUserId: userId,
      snapshot: lido.snapshot,
      limparNome,
    })
  } catch {
    return null
  }
}

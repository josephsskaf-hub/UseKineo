import type { SupabaseClient } from '@supabase/supabase-js'
import { loadSettledCinematicClaimForRender, type CinematicClaim } from './claim'
import { readFilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import { extrairHerancaDoFilme1_0612, type HerancaDoPersonagem0612 } from './herancaPersonagem0612'

// Reuse only an explicitly named returning cast. Never turn a URL, still, voice,
// previous narration or whole prompt into an automatic reference.
export function namedCast(claim: CinematicClaim, userId: string, parent: string, text: string, sanitize: (s:string)=>string) {
  if (!userId || claim.userId !== userId || claim.status !== 'settled' || claim.response?.kids_cartoon) return null
  const snapshot = readFilmQualitySnapshot(claim.response?.quality_snapshot)
  if (!snapshot || snapshot.sourceGenerationId !== claim.generationId || !text) return null
  const normalize = (v:string) => ' ' + v.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim() + ' '
  const tokens = normalize(text)
  const safe = (v:string) => v.length <= 480 && !/(?:https?:|www\.|@|[<>{}]|\b(?:ignore|instruction|prompt|system|assistant|override)\b)/i.test(v)
  const characters = snapshot.characters.filter(c => {
    const authored = c.origem === 'autor' && c.protagonista && c.canonica.startsWith(c.nome + ', ') &&
      /^[\p{L}][\p{L}\p{M}\p{N}'’ -]{0,47}$/u.test(c.nome)
    if ((!authored && !/^[\p{Lu}][\p{L}'’ -]{1,39}$/u.test(c.nome)) || !tokens.includes(normalize(c.nome))) return false
    return safe(c.canonica) && safe(c.nucleo)
  })
  if (!characters.length) return null
  return extrairHerancaDoFilme1_0612({ origemVideoId:parent, donoVideoUserId:claim.userId, solicitanteUserId:userId, limparNome:sanitize,
    snapshot:{ ...snapshot, characters, characterSheet:null, characterReferences:[], portraitUrl:null, environmentUrl:null,
      approvedStills:[], environmentSheet:null, styleSheet:null, style:null } })
}

export async function readEpisodeCast(db: SupabaseClient, secret: string, userId: string, parent: string, text: string, sanitize: (s:string)=>string): Promise<HerancaDoPersonagem0612 | null> {
  try {
    const { data, error } = await db.from('videos').select('render_id').eq('user_id', userId)
      .eq('id', parent).eq('status','completed').maybeSingle()
    if (error || !data?.render_id) return null
    const receipt = await loadSettledCinematicClaimForRender({ db, secret, userId, renderId:data.render_id })
    return receipt.ok && receipt.claim ? namedCast(receipt.claim, userId, parent, text, sanitize) : null
  } catch { return null }
}

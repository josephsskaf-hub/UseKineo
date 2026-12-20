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
  // A mention of "Sol Maior" is not also a cue to import "Sol". Resolve
  // complete names first and reject ambiguous cards before deduplication.
  let tokens = normalize(text)
  const names = snapshot.characters.map(c=>normalize(c.nome))
  const returning = new Set<string>()
  for (const name of [...names].sort((a,b)=>b.length-a.length)) {
    if (!name.trim() || !tokens.includes(name)) continue
    if (names.indexOf(name) !== names.lastIndexOf(name)) return null
    returning.add(name)
    // normalize keeps only letters, numbers and spaces. Leave the trailing
    // space for the next mention in e.g. "Sol Maior, Sol Maior!".
    tokens = tokens.replace(new RegExp(name.slice(0,-1)+'(?= )','gu'),' |')
  }
  const safe = (v:string) => v.length <= 480 && !/(?:https?:|www\.|@|[<>{}]|\b(?:ignore|instruction|prompt|system|assistant|override)\b)/i.test(v)
  const characters = snapshot.characters.filter(c => {
    const authored = c.origem === 'autor' && c.protagonista && c.canonica.startsWith(c.nome + ', ') &&
      /^[\p{L}][\p{L}\p{M}\p{N}'’ -]{0,47}$/u.test(c.nome)
    if ((!authored && !/^[\p{Lu}][\p{L}'’ -]{1,39}$/u.test(c.nome)) || !returning.has(normalize(c.nome))) return false
    return safe(c.canonica) && safe(c.nucleo)
  })
  const cleaned = characters.map(c=>normalize(sanitize(c.nome)))
  if (!characters.length || cleaned.some(n=>!n.trim()) || new Set(cleaned).size !== cleaned.length) return null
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

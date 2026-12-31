import type { SupabaseClient } from '@supabase/supabase-js'
import { loadSettledCinematicClaimForRender, type CinematicClaim } from './claim'
import { readFilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import { extrairHerancaDoFilme1_0612, lerSeriesParentVideoId0612, type HerancaDoPersonagem0612 } from './herancaPersonagem0612'
import { claimForEpisode, episodeWasDialogue } from '@/lib/library/episodeLookServer'
import { dizFilhote2412, especieDaFicha2412 } from './bichoFala2412'
import { semTamanhoDeBicho2812 } from './quemFala2512'
import { adultoProvado2511, pareceMenor2511, semMedidaDeEstilo2412 } from './referenciaUnica2411'
import { emojiDeCrianca2412, idadePorOutroCaminho2412, podeSerMenor2412 } from './dialogoVira2412'
import type { Elenco3012, Ficha3012 } from './elencoDaDupla3012'
import type { FichaDePersonagem } from './folhaDePersonagem'

// Require an age marker. A time span in the story ("one month of rent") is not an age.
const shortAge = /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)[\s-]+(?:months?|weeks?|days?)[\s-]+old\b/i
// The card itself says adult, right after the name. A nearby adult does not count.
const adultCard = /^[^,;]+,\s+(?:an?|the)\s+(?:adult|retired|elderly|middle-aged)\b/i
function minorCard(card: FichaDePersonagem) {
  const f = semMedidaDeEstilo2412(card) // the "3D" of the film's look is not an age
  const text = [f.nome, f.nucleo, f.canonica].join(', ')
  return pareceMenor2511(f) || dizFilhote2412(semTamanhoDeBicho2812(f.canonica)) || dizFilhote2412(f.nucleo) ||
    emojiDeCrianca2412(text) || idadePorOutroCaminho2412(text) || shortAge.test(text) ||
    (f.tipo === 'humano' && !adultoProvado2511(f) && podeSerMenor2412(adultCard.test(f.canonica) ? f.canonica.split(';').slice(1).join(';') : text)) // the adult mark covers who the character is; the anchors after it are still read
}

// The film signs its anchors and its look after the first semicolon. Who the character is comes before it.
const who = (f: FichaDePersonagem) => f.canonica.split(';')[0].trim()

/** A signed talking film has one card per speaker. No stills, portraits or scene text. */
export function dialoguePair(claim: CinematicClaim, userId: string) {
  if (!userId || claim.userId !== userId || claim.status !== 'settled') return null
  const snapshot = readFilmQualitySnapshot(claim.response?.quality_snapshot)
  if (!snapshot || snapshot.sourceGenerationId !== claim.generationId) return null
  const cast = snapshot.characters
  // A narrated film can still establish age. Check every card before selecting speakers.
  if (cast.some(minorCard)) return 'minor'
  if (!episodeWasDialogue(claim)) return null
  if (cast.length > 2) return 'many'
  if (cast.length !== 2 || cast[0].nome.toLowerCase() === cast[1].nome.toLowerCase()) return null
  for (const f of cast) {
    if (!/^[\p{L}][\p{L}\p{M}'’ -]{0,47}$/u.test(f.nome) || !f.canonica.startsWith(f.nome + ', ') ||
        f.canonica.length > 480 || /https?:|www\.|@|[<>\[\]{}\r\n]|\b(?:ignore|instruction|prompt|system|assistant|override)\b/i.test(f.canonica)) return null
    const species = especieDaFicha2412(who(f), true)
    if (f.tipo === 'humano' ? !adultoProvado2511(f) :
      (!species || species.tipo !== f.tipo || species.palavra !== f.nucleo.toLowerCase())) return null
  }
  return snapshot
}

export async function writerPair(db: Parameters<typeof claimForEpisode>[0], userId: string, id: unknown, history?: (lines: string) => void): Promise<Elenco3012['fichas'] | 'many' | 'minor' | null> {
  const parent = lerSeriesParentVideoId0612({ series_parent_video_id: id })
  const claim = parent && await claimForEpisode(db, userId, parent)
  const pair = claim ? dialoguePair(claim, userId) : null
  if (!pair || pair === 'many' || pair === 'minor') return pair
  // Only dialogue from the verified owner's film. Never pass the receipt, cues or images.
  if (history && claim) {
    const trial = claim.response?.kling4_trial as { fala_2511?: { falas?: unknown } } | undefined
    const shots = trial?.fala_2511?.falas
    if (Array.isArray(shots)) {
      const lines = shots.slice(0, 4).flat().filter(line => pair.characters.some(f => f.nome === line?.nome) &&
        typeof line?.texto === 'string' && line.texto.trim() &&
        !/https?:|www\.|@|[<>\[\]{}\r\n]|\b(?:ignore|instruction|prompt|system|assistant|override)\b/i.test(line.texto))
      if (lines.length) history(JSON.stringify(lines.slice(0, 8).map(l => [l.nome, l.texto.slice(0, 120)])))
    }
  }
  // The next film signs its own look. The writer needs only who the character is.
  const card = (f: FichaDePersonagem): Ficha3012 => {
    const text = who(f)
    return { rotulo: f.nome, aposto: text, apresentacao: text, semNome: f.nome.toLowerCase() === f.nucleo.toLowerCase(),
      palavras: text.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean) }
  }
  return [card(pair.characters[0]), card(pair.characters[1])]
}

// Reuse only an explicitly named returning cast. Never turn a URL, still, voice,
// previous narration or whole prompt into an automatic reference.
export function namedCast(claim: CinematicClaim, userId: string, parent: string, text: string, sanitize: (s:string)=>string, speakers?: readonly FichaDePersonagem[]) {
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
    if (speakers) {
      const match = speakers.find(f => normalize(f.nome) === normalize(c.nome))
      if (!match || match.tipo !== c.tipo || (c.tipo !== 'humano' && normalize(match.nucleo) !== normalize(c.nucleo))) return false
    }
    if ((!authored && !/^[\p{Lu}][\p{L}'’ -]{1,39}$/u.test(c.nome) && !(speakers && /^[\p{L}][\p{L}'’ -]{0,47}$/u.test(c.nome))) || !returning.has(normalize(c.nome))) return false
    return safe(c.canonica) && safe(c.nucleo)
  })
  const cleaned = characters.map(c=>normalize(sanitize(c.nome)))
  if (!characters.length || cleaned.some(n=>!n.trim()) || new Set(cleaned).size !== cleaned.length) return null
  return extrairHerancaDoFilme1_0612({ origemVideoId:parent, donoVideoUserId:claim.userId, solicitanteUserId:userId, limparNome:sanitize,
    snapshot:{ ...snapshot, characters, characterSheet:null, characterReferences:[], portraitUrl:null, environmentUrl:null,
      approvedStills:[], environmentSheet:null, styleSheet:null, style:null } })
}

export async function readEpisodeCast(db: SupabaseClient, secret: string, userId: string, parent: string, text: string, sanitize: (s:string)=>string, speakers?: readonly FichaDePersonagem[]): Promise<HerancaDoPersonagem0612 | null> {
  try {
    const { data, error } = await db.from('videos').select('render_id').eq('user_id', userId)
      .eq('id', parent).eq('status','completed').maybeSingle()
    if (error || !data?.render_id) return null
    const receipt = await loadSettledCinematicClaimForRender({ db, secret, userId, renderId:data.render_id })
    if (!receipt.ok || !receipt.claim) return null
    const pair = dialoguePair(receipt.claim, userId)
    if (pair === 'minor') return null
    if (speakers?.length === 2) {
      // Match names AND species, independent of who speaks first. Only this pair can reuse photos.
      if (pair && pair !== 'many' && pair.characters.every(f => speakers.some(s =>
        s.nome.toLowerCase() === f.nome.toLowerCase() && s.tipo === f.tipo && s.nucleo.toLowerCase() === f.nucleo.toLowerCase()))) {
        return extrairHerancaDoFilme1_0612({ origemVideoId: parent, donoVideoUserId: receipt.claim.userId, solicitanteUserId: userId,
          limparNome: sanitize, snapshot: { ...pair, portraitUrl: null, characterSheet: null, approvedStills: [] } })
      }
    }
    return namedCast(receipt.claim, userId, parent, text, sanitize)
  } catch { return null }
}

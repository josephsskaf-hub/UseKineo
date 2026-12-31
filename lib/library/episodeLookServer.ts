import { createClient as createReader } from '@supabase/supabase-js'
import type { createClient } from '@/lib/supabase/server'
import { loadSettledCinematicClaimForRender } from '@/lib/cinematic/claim'
import { readFilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import { verifiedFilmEngine, engineUsedDoFilmePadrao } from '@/lib/engineLabel'
import { productForSeries, type EpisodeSettings } from '@/lib/growth/episodeGuide'
import { montagemFalada2511 } from '@/lib/cinematic/falaDosPersonagens2511'
import { narrationLanguage } from '@/lib/textLanguage'
import { normalizeAspect } from '@/lib/aspect'
import type { CinematicClaim } from '@/lib/cinematic/claim'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'

// A private receipt can only contribute a public style enum to a new URL.
// Never return the cast sheet, stills, user input or reference URLs here.
export function episodeLookFromSnapshot(response: Record<string, unknown> | null | undefined, id: string): FilmLook | undefined {
  if (!response || response.kids_cartoon || !id) return
  const saved = readFilmQualitySnapshot(response.quality_snapshot)
  if (saved?.sourceGenerationId !== id) return
  const look = saved.style?.look
  if (look === 'anime' || look === 'animated3d' || look === 'photoreal') return look
}

export function episodeWasDialogue(claim: CinematicClaim) {
  const r = claim.response
  if (!r || r.kids_cartoon || claim.status !== 'settled') return false
  const trial = r.kling4_trial as { fala_2511?: unknown } | undefined
  return trial?.fala_2511 ? montagemFalada2511(trial, claim.falModels?.[0]) : r.voice_mode === 'characters'
}

export function settingsFromDelivery(claim: CinematicClaim): EpisodeSettings | undefined {
  const r = claim.response
  if (!r || r.kids_cartoon || claim.status !== 'settled') return
  const seconds = r.requested_duration ?? r.duration
  const trial = r.kling4_trial as { engine_used?: unknown } | undefined
  const actual = verifiedFilmEngine(typeof r.engine_used === 'string' ? r.engine_used : null, trial)
  return {
    engine: productForSeries(claim.quality) ?? productForSeries(claim.engine),
    seconds: typeof seconds === 'number' && seconds > 0 && Number.isFinite(seconds) ? seconds : undefined,
    language: narrationLanguage(r.language) ?? undefined,
    aspect: r.aspect && r.aspect === normalizeAspect(r.aspect) ? normalizeAspect(r.aspect) : undefined,
    ...(episodeWasDialogue(claim) ? { voiceMode: 'characters' as const } : {}),
    look: episodeLookFromSnapshot(r, claim.generationId),
    provider: actual ?? engineUsedDoFilmePadrao(claim) ?? undefined,
  }
}

/** O estilo do filme de origem, só do dono dele. Sem leitura, o episódio abre sem estilo escolhido. */
export async function lookForEpisode(db: ReturnType<typeof createClient>, userId: string, videoId: string): Promise<FilmLook | undefined> {
  return (await settingsForEpisode(db, userId, videoId))?.look
}

export async function settingsForEpisode(db: ReturnType<typeof createClient>, userId: string, videoId: string) {
  const claim = await claimForEpisode(db, userId, videoId)
  return claim && settingsFromDelivery(claim)
}

/** Server only. Never serialize the signed receipt or its private references into editor props. */
export async function claimForEpisode(db: ReturnType<typeof createClient>, userId: string, videoId: string) {
  try {
    const { data } = await db.from('videos').select('render_id').eq('id', videoId).eq('user_id', userId).eq('status', 'completed').maybeSingle()
    return data?.render_id ? await claimForRender(userId, data.render_id) : undefined
  } catch { return undefined }
}

export async function lookForRender(userId: string, renderId: unknown) {
  return (await settingsForRender(userId, renderId))?.look
}

export async function settingsForRender(userId: string, renderId: unknown): Promise<EpisodeSettings | undefined> {
  const claim = await claimForRender(userId, renderId)
  return claim && settingsFromDelivery(claim)
}

async function claimForRender(userId: string, renderId: unknown) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!userId || !url || !secret || typeof renderId !== 'string' || !renderId.trim()) return
  try {
    const db = createReader(url, secret, { auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store', signal: AbortSignal.timeout(1800) }) } })
    const receipt = await loadSettledCinematicClaimForRender({ db, secret, userId, renderId })
    if (!receipt.ok || receipt.claim?.status !== 'settled' || receipt.claim.userId !== userId) return
    return receipt.claim
  } catch { return undefined } // Older films without proof remain editable.
}

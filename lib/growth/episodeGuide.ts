import { episodeDurations } from '@/lib/standardDurations'
import { normalizeAspect } from '@/lib/aspect'
import { narrationLanguage } from '@/lib/textLanguage'
import type { EpisodeReviewChoice, EpisodeReviewSetup } from './episodeReview1212'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'

export type EpisodeSettings = Partial<Pick<EpisodeReviewSetup,'engine'|'seconds'|'language'|'aspect'>> & {
  voiceMode?: 'characters'
  look?: FilmLook
  provider?: string
}

// A billing tier identifies the requested product, not necessarily the provider.
// A trial or automatic reserve must never silently upgrade a Standard continuation.
export function productForSeries(quality: unknown): EpisodeReviewChoice['engine'] | undefined {
  if (quality === 'cinematic_ai' || quality === 'seedance') return 'seedance'
  if (quality === 'cinematic_hollywood' || quality === 'hollywood') return 'hollywood'
}
export function supportsEpisode(engine: unknown, seconds: unknown): seconds is number {
  return typeof seconds === 'number' && episodeDurations(engine).includes(seconds)
}

export function episodeSetup(settings?: EpisodeSettings): EpisodeReviewSetup | undefined {
  const engine = productForSeries(settings?.engine)
  if (!engine || !settings || !supportsEpisode(engine,settings.seconds)) return
  const aspect = normalizeAspect(settings.aspect)
  if (engine === 'hollywood' && aspect !== '9:16') return
  return { ...(settings.voiceMode === 'characters' ? { voiceMode: 'characters' } : {}), engine, seconds: settings.seconds, aspect, scriptMode:'ai', language:narrationLanguage(settings.language) ?? 'en' }
}

export function episodeRecommendation(speech: number, previous: number | null, available: readonly number[], chosen?: number) {
  if (!Number.isFinite(speech) || speech <= 0) return
  const fits = available.filter(d => Number.isFinite(d) && d >= speech && d <= 60).sort((a,b)=>a-b)
  if (chosen && fits.includes(chosen)) return chosen
  if (previous && fits.includes(previous)) return previous
  return fits[0]
}

import type { SupabaseClient } from '@supabase/supabase-js'
import { BABY_PODCAST_VOICES } from '@/lib/kidsCartoon/babyPodcast'
import { parseUserScript, stripScriptMarkers } from '@/lib/scriptParser'
import { DAILY_CAP_MESSAGE, overDailyCap } from '@/lib/usage/dailyCap'

// LIMITES-2812 — "ouvir a voz" (/api/generate-avatar com dryRun) é grátis para a pessoa: tem tamanho máximo, só a voz da casa ou a que a própria
// conta clonou, e teto por conta em 24 h.
/** O campo de /avatar aceita 5.000 letras; nesse modo a IA encurta o texto antes da voz. */
export const VOICE_PREVIEW_INPUT_MAX = 5000
/** Texto falado palavra por palavra: 1.500 letras são uns 90 s de fala, a maior duração que a tela pede. */
export const VOICE_PREVIEW_SPOKEN_MAX = 1500

/** Frase da recusa quando o texto passa do tamanho; null = cabe. `asIs` = a pessoa pediu o texto como está. */
export function voicePreviewTooLong(prompt: string, asIs: boolean): string | null {
  if (prompt.length > VOICE_PREVIEW_INPUT_MAX) return `Keep your script under ${VOICE_PREVIEW_INPUT_MAX.toLocaleString('en-US')} characters.`
  const marked = parseUserScript(prompt)
  const spoken = asIs || (marked.hasMarkers && marked.segments.length > 0) ? stripScriptMarkers(prompt) || prompt : ''
  return spoken.length > VOICE_PREVIEW_SPOKEN_MAX ? `To hear the voice, keep your script under ${VOICE_PREVIEW_SPOKEN_MAX.toLocaleString('en-US')} characters.` : null
}

/** A voz pedida e o teto do dia, nesta ordem: a recusa pela voz não conta uso. null = pode falar. */
export async function voicePreviewRefusal(db: SupabaseClient, userId: string, voice: unknown): Promise<{ status: number; error: string } | null> {
  const voiceId = typeof voice === 'string' ? voice.trim() : ''
  if (voiceId && !Object.values(BABY_PODCAST_VOICES).includes(voiceId)) {
    const { data, error } = await db.from('profiles').select('voice_clone_id').eq('id', userId).maybeSingle()
    if (error) return { status: 503, error: 'That did not work. Please try again.' }
    if ((data as { voice_clone_id?: string | null } | null)?.voice_clone_id !== voiceId) return { status: 400, error: 'This voice is not available. Use a default voice or clone yours again.' }
  }
  return await overDailyCap(userId, 'voice_preview_requested', '/api/generate-avatar') ? { status: 429, error: DAILY_CAP_MESSAGE } : null
}

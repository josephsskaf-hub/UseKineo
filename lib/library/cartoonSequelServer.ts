import type { SupabaseClient } from '@supabase/supabase-js'
import { loadSettledCinematicClaimForRender } from '@/lib/cinematic/claim'
import { desenhoDoClaim } from '@/lib/kidsCartoon/kidsCartoon'
import { cartoonMemory } from '@/lib/kidsCartoon/cartoonSequel'

// Signed compose receipt → same owner's signed cinematic birth. Never infer a
// character from a library title. Only a compact story beat reaches the client.
export async function readCartoonMemory(db: SupabaseClient, userId: string, renderId: unknown,
  secret: string | undefined, coraAllowed: boolean, onFilm?: (claim: import('@/lib/cinematic/claim').CinematicClaim) => void) {
  if (!secret || !userId || typeof renderId !== 'string' || !renderId.trim()) return null
  try {
    const receipt = await loadSettledCinematicClaimForRender({ db, secret, userId, renderId })
    if (!receipt.ok || receipt.claim?.status !== 'settled' || receipt.claim.userId !== userId) return null
    const response = receipt.claim.response
    const cartoon = desenhoDoClaim(response)
    if (!cartoon || !response) {
      if (response && !response.kids_cartoon) onFilm?.(receipt.claim)
      return null
    }
    const script = typeof response.voiceover_script === 'string' && response.voiceover_script.trim()
      ? response.voiceover_script : Array.isArray(response.scene_captions)
        ? response.scene_captions.filter(line => typeof line === 'string').join(' ') : ''
    return cartoonMemory({ ...cartoon, script, language: response.language,
      duration: response.requested_duration ?? response.duration }, coraAllowed)
  } catch {
    // Missing or unverifiable receipts must never block playback or download.
    return null
  }
}

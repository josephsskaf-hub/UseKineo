import { fal } from '@fal-ai/client'
import { aspectSpec, type Aspect } from '@/lib/aspect'
import { cinematicSceneStillPrompt } from '@/lib/hollywood/anchors'
import { sanitizeRealPeople } from '@/lib/hollywood/realPeople'
import { PREVIA_IMAGE_SLUG, previaImageInput } from '@/lib/scenePreview'
import { submitFalQueueOnce } from '@/lib/falQueue'
import { stillFluxPronto0311 } from '@/lib/free15StillFlux0311'
import { moderateContent } from '@/lib/safety/contentModeration'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'
import { REFERENCE_MAX_BYTES, sniffReferenceMime } from '@/lib/imageReference'

// Use the studio's inexpensive preview model with the finished film's own style, framing and a shared seed.
// A single paid submission per shot. A timeout can lose a photo, never create a second job.
export async function fotoDeCena(userId: string, shot: { scenePrompt: string; styleSuffix: string; aspect: Aspect; seed: number }) {
  const key = process.env.FAL_KEY
  const prompt = sanitizeRealPeople(cinematicSceneStillPrompt(shot) ?? '')
  if (!key || !prompt || decideSexualContentRefusal(prompt).refuse) return null
  const check = { surface: 'images' as const, userId, text: prompt, omitEvidenceText: true, meta: { feature: 'film15_door' } }
  if (!(await moderateContent({ ...check, stage: 'input' })).ok) return null
  fal.config({ credentials: key })
  const requestId = await submitFalQueueOnce(PREVIA_IMAGE_SLUG, {
    ...previaImageInput(prompt), image_size: aspectSpec(shot.aspect).fluxImageSize, seed: shot.seed, num_images: 1,
  })
  const read = { requestId, abortSignal: AbortSignal.timeout(20_000) }
  const status = await fal.queue.subscribeToStatus(PREVIA_IMAGE_SLUG, { ...read, pollInterval: 750 })
  if (status.request_id !== requestId || status.status !== 'COMPLETED') return null
  const result = stillFluxPronto0311(await fal.queue.result(PREVIA_IMAGE_SLUG, read))
  if (result.status !== 'done') return null
  const url = new URL(result.url)
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !/(^|\.)fal\.media$/.test(url.hostname) || !url.pathname.startsWith('/files/')) return null
  if (!(await moderateContent({ ...check, stage: 'output', imageUrls: [url.href] })).ok) return null
  const res = await fetch(url.href, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(6000) })
  if (!res.ok || Number(res.headers.get('content-length')) > REFERENCE_MAX_BYTES) return null
  const bytes = new Uint8Array(await res.arrayBuffer())
  const contentType = sniffReferenceMime(bytes)
  if (!contentType || bytes.length > REFERENCE_MAX_BYTES) return null
  const ext = contentType === 'image/jpeg' ? 'jpg' : contentType === 'image/png' ? 'png' : 'webp'
  return { bytes, contentType, ext }
}

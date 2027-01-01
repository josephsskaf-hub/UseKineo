import { fal } from '@fal-ai/client'
import { aspectSpec, type Aspect } from '@/lib/aspect'
import { cinematicSceneStillPrompt } from '@/lib/hollywood/anchors'
import { prepararPapeisVisuais2411 } from '@/lib/cinematic/elencoEFigurino2411'
import { sanitizeRealPeople, semFamosoNoTextoDoMotor2511 } from '@/lib/hollywood/realPeople'
import { PREVIA_IMAGE_SLUG, previaImageInput } from '@/lib/scenePreview'
import { submitFalQueueOnce } from '@/lib/falQueue'
import { stillFluxPronto0311 } from '@/lib/free15StillFlux0311'
import { moderateContent } from '@/lib/safety/contentModeration'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'
import { REFERENCE_MAX_BYTES, sniffReferenceMime } from '@/lib/imageReference'

const KONTEXT = 'fal-ai/flux-pro/kontext'
export type FonteFoto = 'filme' | 'texto'
type Shot = { scenePrompt: string; styleSuffix: string; aspect: Aspect; seed: number; query: string }
type Oferta = { foto: string | null; autorizada?: () => Promise<boolean>; registrar: (fonte: FonteFoto | null) => void }
type Imagem = { bytes: Uint8Array; contentType: string; ext: string }

function promptDoFilme(shot: Shot) {
  const start = 'A new moment in the same film. The same characters, faces, hair, makeup, clothes, animals, place and light as in this picture. '
  const framing = shot.aspect === '16:9' ? 'horizontal' : shot.aspect === '1:1' ? 'square' : 'vertical'
  const end = ' New pose and framing, ' + framing + '. No text, captions or logos.'
  const semNome = semFamosoNoTextoDoMotor2511(shot.query, { contexto: shot.query })
  const papeis = prepararPapeisVisuais2411(semNome, semNome)
  const scene = sanitizeRealPeople(papeis?.(semNome, Infinity) ?? semNome).replace(/\s+/g, ' ').trim()
  return scene ? start + scene.slice(0, 500 - start.length - end.length).trimEnd() + end : ''
}

export async function fotoDeCena(userId: string, shot: Shot, oferta?: Oferta) {
  if (!oferta) return gerar(userId, shot)
  const signal = AbortSignal.timeout(21_000)
  const deadline = new Promise<null>(resolve => signal.addEventListener('abort', () => resolve(null), { once: true }))
  return Promise.race([gerar(userId, shot, oferta, signal), deadline])
}

async function gerar(userId: string, shot: Shot, oferta?: Oferta, signal?: AbortSignal): Promise<Imagem | null> {
  const key = process.env.FAL_KEY
  const frame = oferta?.foto
  const prompt = frame ? promptDoFilme(shot) : sanitizeRealPeople(cinematicSceneStillPrompt(shot) ?? '')
  if (!key || !prompt || decideSexualContentRefusal(prompt).refuse) return null
  const check = { surface: 'images' as const, userId, text: prompt, omitEvidenceText: true, meta: { feature: 'film15_door' } }
  if (!(await moderateContent({ ...check, stage: 'input' })).ok) return null
  if (oferta?.autorizada && !await oferta.autorizada()) return null
  if (signal?.aborted) return null
  fal.config({ credentials: key })
  const model = frame ? KONTEXT : PREVIA_IMAGE_SLUG
  const input = frame ? { prompt, image_url: frame, aspect_ratio: shot.aspect, output_format: 'png' } : {
    ...previaImageInput(prompt), image_size: aspectSpec(shot.aspect).fluxImageSize, seed: shot.seed, num_images: 1,
  }
  const fonte = frame ? 'filme' : 'texto'
  let requestId: string
  oferta?.registrar(fonte)
  try {
    requestId = signal ? await submitFalQueueOnce(model, input, undefined, signal) : await submitFalQueueOnce(model, input)
  } catch (error) {
    // Only a definitive refusal before acceptance leaves the paid slot available.
    if ((error as { ambiguous?: boolean })?.ambiguous === false) {
      oferta?.registrar(null)
      if (frame && oferta && !signal?.aborted) return gerar(userId, shot, { ...oferta, foto: null }, signal)
    }
    return null
  }
  if (signal?.aborted) return null
  const read = { requestId, abortSignal: signal ?? AbortSignal.timeout(20_000) }
  const status = await fal.queue.subscribeToStatus(model, { ...read, pollInterval: 750 })
  if (status.request_id !== requestId || status.status !== 'COMPLETED') return null
  const result = stillFluxPronto0311(await fal.queue.result(model, read))
  if (result.status !== 'done') return null
  const url = new URL(result.url)
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !/(^|\.)fal\.media$/.test(url.hostname) || !url.pathname.startsWith('/files/')) return null
  if (!(await moderateContent({ ...check, stage: 'output', imageUrls: [url.href] })).ok) return null
  const res = await fetch(url.href, { cache: 'no-store', redirect: 'error', signal: signal ?? AbortSignal.timeout(6000) })
  if (!res.ok || Number(res.headers.get('content-length')) > REFERENCE_MAX_BYTES) return null
  const bytes = new Uint8Array(await res.arrayBuffer())
  const contentType = sniffReferenceMime(bytes)
  if (!contentType || bytes.length > REFERENCE_MAX_BYTES) return null
  const ext = contentType === 'image/jpeg' ? 'jpg' : contentType === 'image/png' ? 'png' : 'webp'
  return { bytes, contentType, ext }
}

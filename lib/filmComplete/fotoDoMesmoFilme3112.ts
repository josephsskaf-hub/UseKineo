import type { SupabaseClient } from '@supabase/supabase-js'
import { normalizeAspect } from '@/lib/aspect'
import { loadSettledCinematicClaimForRender } from '@/lib/cinematic/claim'
import { mentionsMinor } from '@/lib/safety/moderationPolicy'
import { textoDizMenor2511 } from '@/lib/cinematic/referenciaUnica2411'
import { emojiDeCrianca2412, idadePorOutroCaminho2412 } from '@/lib/cinematic/dialogoVira2412'

export const FOTO_DO_MESMO_FILME_3112: 'off' | 'public' = 'public'

// Check nested inputs too. A provider URL alone does not establish who supplied a picture.
const privateField = /^(?:has|use|is|with)?(?:estrela|star(?:$|photo|image|reference)|reference|(?:own|user|private|uploaded|custom|brand)(?:photo|image|face|picture|reference|footage|portrait|avatar)|upload|brand|photoreference|imagereference|characterid|portraiturl|avatar|cartoonpairframe|privatepair|kidscartoon|faceswap)/
const privateText = /\b(?:star exception|reference (?:photo|portrait|picture)|(?:my|own|uploaded|private|user|brand|star) (?:photo|picture|image)|selfie|foto (?:própria|enviada|de referência)|kids cartoon)s?\b|^(?:reference(?: image)?|brand(?: kit| logo)?|estrela|upload)$/i

function restrito(value: unknown): boolean {
  if (typeof value === 'string') {
    if (/(?:^|\/)(?:refs|references?|uploads?|brand|avatars?|user-characters)\//i.test(value)) return true
    if (/^https?:\/\/\S+$/i.test(value)) return false
    return privateText.test(value.replace(/[_-]/g, ' ').trim()) || mentionsMinor(value) ||
      textoDizMenor2511(value) || emojiDeCrianca2412(value) || idadePorOutroCaminho2412(value)
  }
  if (!value || typeof value !== 'object') return false
  return Object.entries(value).some(([key, item]) => {
    const field = key.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (field === 'estrelasobretaxacr') return true
    if (item && privateField.test(field) && (!Array.isArray(item) || item.length)) return true
    return restrito(item)
  })
}

export function midiaFal3112(value: unknown) {
  if (typeof value !== 'string') return null
  let url: URL
  try { url = new URL(value) } catch { return null }
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !/^(?:[a-z0-9-]+\.)+fal\.media$/.test(url.hostname) || !/^\/files\/.+/.test(url.pathname)) return null
  return url.href
}

async function fotoDisponivel(value: unknown) {
  const url = midiaFal3112(value)
  if (!url) return null
  const res = await fetch(url, {
    method: 'HEAD', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(2_000),
  })
  const type = res.headers.get('content-type')
  return res.ok && res.status !== 204 && res.headers.get('content-length') !== '0' &&
    (!type || /^image\//i.test(type)) ? url : null
}

type Origem = {
  aceita?: (response: Record<string, unknown>, clipes: (string | null)[]) => boolean
  render: string; textos: unknown[]; pedido?: { generation: unknown; aspect: unknown } }

export async function origemDaOferta(db: SupabaseClient, userId: string, { render, textos, pedido, aceita }: Origem) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret || !render) return null
  try {
    const result = await loadSettledCinematicClaimForRender({ db, secret, userId, renderId: render })
    const claim = result.ok ? result.claim : null
    if (!claim?.response || claim.status !== 'settled' || claim.userId !== userId ||
        claim.quality !== 'cinematic_ai' || !claim.falRequestIds[0] || !claim.authorizedCompletedUrls[0]) return null
    const response = claim.response
    const aspect = normalizeAspect(response.aspect)
    if (aspect !== response.aspect || (pedido && (pedido.aspect !== aspect || (pedido.generation != null && pedido.generation !== claim.generationId)))) return null
    const first = Array.isArray(response.scene_fal_inputs) ? response.scene_fal_inputs[0] : null
    if (!first || (first.aspect_ratio != null && first.aspect_ratio !== aspect) ||
        restrito([response, claim.studioOrder, textos])) return { aspect, foto: null }
    if (aceita && !aceita(response, claim.authorizedCompletedUrls)) return null
    const url = first.image_url ?? (Array.isArray(first.image_urls) ? first.image_urls[0] : null)
    return { aspect, foto: await fotoDisponivel(url).catch(() => null) }
  } catch { return null }
}

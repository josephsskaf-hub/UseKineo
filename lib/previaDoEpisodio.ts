import { previaPath as previewPath, previaResumeStudioHref as studioHref, previaResumeValid as valid, type PreviaResume as Preview } from '@/lib/scenePreview'
import { escreverOrigemDoEpisodio } from '@/lib/proximoEpisodioLink'

export type PreviaResume = Preview & { parentVideoId?: string; ownerId?: string }

export function previaResumeValid(saved: unknown, now: number): saved is PreviaResume {
  return valid(saved, now)
}

function comOrigem(href: string, parentVideoId?: string | null): string {
  const origin = new URLSearchParams()
  escreverOrigemDoEpisodio(origin, parentVideoId)
  return origin.size ? href + '&' + origin.toString() : href
}

export function previaPath(params: Parameters<typeof previewPath>[0] & { parentVideoId?: string | null }): string {
  return comOrigem(previewPath(params), params.parentVideoId)
}

export function previaResumeStudioHref(draft: PreviaResume): string {
  return comOrigem(studioHref(draft), draft.parentVideoId)
}

import { libraryVideoState } from './libraryListing'

type Video = { status?: string; video_url?: string | null }
type Listing = { historyReliable?: boolean; videos?: Video[]; clips?: Video[] }

export function isReadyLibraryClip(clip: Video) {
  return clip.status === 'done' && Boolean(clip.video_url)
}

export function playableLibraryCount(videos: Listing | null, clips: Listing | null): number | null {
  if (!videos || videos.historyReliable === false || !Array.isArray(videos.videos) || !Array.isArray(clips?.clips)) return null
  return videos.videos.filter(video => libraryVideoState(video) === 'Ready').length
    + clips.clips.filter(isReadyLibraryClip).length
}

const paths = {
  videos: '/api/videos?limit=1000', clips: '/api/clips', active: '/api/compose/active',
  videoCount: '/api/videos?limit=1000&view=library-count', clipCount: '/api/clips?view=library-count',
}
type Resource = keyof typeof paths

export function navigationCount(owner: string, videos: { owner?: string; readyCount?: number } | null, clips: typeof videos): number | null {
  if (videos?.owner !== owner || clips?.owner !== owner) return null
  const a = videos.readyCount, b = clips.readyCount
  return typeof a === 'number' && Number.isSafeInteger(a) && a >= 0 &&
    typeof b === 'number' && Number.isSafeInteger(b) && b >= 0 ? a + b : null
}
const pending = new Map<string, Promise<Response>>()

// Only simultaneous reads by the same account share a request. Completed responses never cross visits.
export function readLibraryResource(owner: string | null | undefined, resource: Resource): Promise<Response> {
  if (!owner) return fetch(paths[resource], { cache: 'no-store' })
  const key = owner + ':' + resource
  const existing = pending.get(key)
  if (existing) return existing.then(response => response.clone())
  const request = fetch(paths[resource], { cache: 'no-store' }).finally(() => pending.delete(key))
  pending.set(key, request)
  return request.then(response => response.clone())
}

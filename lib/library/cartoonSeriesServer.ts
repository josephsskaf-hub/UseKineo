import 'server-only'
import { createHmac } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { COMPOSE_CLAIM_EVENT, COMPOSE_CLAIM_PATH } from '@/lib/composeClaim'
import { desenhoDoClaim, isKidsCharacterId, type KidsCharacterId } from '@/lib/kidsCartoon/kidsCartoon'
import type { EpisodeLine } from '@/lib/kidsCartoon/seriesPlan'
import type { CinemaFilm } from './libraryCinema0912'

const videoId = (id: unknown): id is string => typeof id === 'string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)
function mac(secret: string, owner: string, ...parts: string[]) {
  return createHmac('sha256', secret).update(JSON.stringify(['kineo:cartoon:chain:1',owner,...parts])).digest('hex')
}

// Only on an authenticated cartoon. This optional field is independent of billing authority.
// Sign a per-owner parent token, never a client-provided episode number, root or cast.
export function cartoonSeriesReceipt(secret: string, owner: string, render: string, response: unknown, previous: unknown) {
  if (!videoId(previous) || !secret || !owner || !render) return {}
  const character = desenhoDoClaim(response)?.character
  if (!character) return {}
  const parent = mac(secret, owner, previous.toLowerCase())
  return { cartoon_series: { parent, character, proof: mac(secret, owner, render, parent, character) } }
}

type Entry = { render_id: string; cartoon_series: { parent: string; character: KidsCharacterId; proof: string } }
type Video = { id: string; render: string; created: number }
export function resolveCartoonSeries(secret: string, owner: string, videos: Video[], rows: Entry[], coraAllowed: boolean) {
  const parents = new Map(videos.map(v => [mac(secret, owner, v.id.toLowerCase()), v]))
  const byRender = new Map(videos.map(v => [v.render,v]))
  const links = new Map<string, EpisodeLine>()
  const edges = new Map<string, { parent: string; character: KidsCharacterId }>()
  for (const row of rows) {
    const child = byRender.get(row?.render_id)
    const link = row?.cartoon_series
    if (!child || !link || !isKidsCharacterId(link.character, coraAllowed)) continue
    const parent = parents.get(link.parent)
    if (!parent || !(child.created > parent.created) || child.id === parent.id ||
        link.proof !== mac(secret,owner,child.render,link.parent,link.character)) continue
    edges.set(child.id,{ parent: parent.id, character: link.character })
  }
  for (const child of [...videos].sort((a,b) => a.created - b.created)) {
    const edge = edges.get(child.id)
    if (!edge) continue
    const prior = links.get(edge.parent)
    if (prior && prior.character !== edge.character) continue
    links.set(child.id,{...edge,root:prior?.root ?? edge.parent,part:(prior?.part ?? 1)+1})
  }
  return links
}

// Only resolve against completed, playable videos already selected by the signed-in account.
// One compact projection. Never send receipt data or the render ID to the browser.
export async function attachCartoonSeries(reader: SupabaseClient, owner: string, secret: string | undefined,
  films: CinemaFilm[], raw: Array<Record<string, unknown>>, coraAllowed: boolean) {
  if (!secret || !owner) return
  const videos: Video[] = []
  films.forEach((film,i) => {
    const render = raw[i]?.render_id
    if (film.canCheckCartoon && (film.video_url || film.enhanced_url) && videoId(film.id) && typeof render === 'string' && render)
      videos.push({id:film.id, render, created:Date.parse(film.created_at)})
  })
  if (videos.length < 2) return
  try {
    const { data, error } = await reader.from('events')
      .select('render_id:metadata->>render_id,cartoon_series:metadata->cartoon_series')
      .eq('user_id',owner).eq('name',COMPOSE_CLAIM_EVENT).eq('path',COMPOSE_CLAIM_PATH)
      .not('metadata->cartoon_series','is',null).order('created_at',{ascending:false}).limit(1000)
      .abortSignal(AbortSignal.timeout(1800))
    if (error || !data?.length) return
    const links = resolveCartoonSeries(secret,owner,videos,data as unknown as Entry[],coraAllowed)
    for (const film of films) {
      const line = links.get(film.id)
      if (line) film.episodeLine = line
    }
  } catch { /* Offline or old receipts: keep playback and local groups available. */ }
}

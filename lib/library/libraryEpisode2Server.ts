// KINEO-DUELO-LIBRARY-0912 — leitura server-side do acervo e do roteiro do Episódio 2 (custo zero, sem IA).
// Mesma ordem de fontes de lib/episode2Email.ts e app/api/cron/send-episode2/route.ts:
//   1. events.next_episode_written (lib/nextEpisodeMemoria.ts)
//   2. events.season_written (lib/temporadaServer.ts)
//   3. fallback honesto: tema do filme anterior ("your theme is already prefilled")

import { readVisibleFilms } from '@/lib/library/readVisibleFilms'
import { videoIdValido } from '@/lib/growth/emailFilmePronto'
import { attachCartoonSeries } from './cartoonSeriesServer'
import { attachShelfStyles } from './libraryShelfServer'
import { readCartoonMemory } from './cartoonSequelServer'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { engineLabelFor, verifiedFilmEngine } from '@/lib/engineLabel'
import { settingsFromDelivery } from './episodeLookServer'
import { productForSeries, type EpisodeSettings } from '@/lib/growth/episodeGuide'
import { EPISODIO_ESCRITO_EVENT, lerGravado, memoriaAindaVale } from '@/lib/nextEpisodeMemoria'
import { temporadaGravada } from '@/lib/temporadaServer'
import { creditCostForDuration, normalizeQuality } from '@/lib/credits/engineCost'
import { duracaoDoStudio, motorDoStudio } from '@/lib/proximoEpisodioLink'
import { regraParaMostrar } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { ofertaDaRevelacao } from '@/lib/growth/ofertaDaRevelacao0912'
import { getEffectiveEntitlement, TRIAL_ENTITLEMENT_COLUMNS } from '@/lib/reverseTrial'
import {
  resolverFonteEpisodio2,
  type CinemaFilm,
  type LibraryEpisode2Draft,
} from '@/lib/library/libraryCinema0912'

const PAID_PLANS = new Set(['starter', 'creator', 'studio', 'pro', 'agency'])

export type LibraryCinemaData = {
  films: CinemaFilm[]
  episode2: LibraryEpisode2Draft | null
  balance: number | null
  /** The newest film, when this account can still buy its full version. Same rule as the finished-film screen. */
  fullVersionFor?: string | null
  loadError: boolean
}

function normalizeFilmTitle(row: { title?: string | null; topic?: string | null }): string {
  const t = typeof row.title === 'string' ? row.title.trim() : ''
  if (t) return t.slice(0, 140)
  const topicFirstLine = typeof row.topic === 'string' ? row.topic.split('\n')[0]?.trim() : ''
  if (topicFirstLine) return topicFirstLine.slice(0, 140)
  return 'Untitled film'
}

export async function loadLibraryCinemaData(
  supabase: SupabaseClient,
  userId: string,
  coraAllowed = false,
  requestedId?: string | string[],
): Promise<LibraryCinemaData> {
  // 1. Ler filmes do usuário (mesma query autenticada de VideoCollection.tsx, com fallback sem engine_used)
  let rawRows: Array<Record<string, unknown>> = []
  const legacyFields = 'id, topic, video_url, thumbnail_url, status, quality_mode, credits_used, created_at, enhanced_url, duration, platform, published_via, published_at'
  const fields = 'id, title, topic, video_url, thumbnail_url, status, quality_mode, credits_used, created_at, enhanced_url, duration, platform, published_via, published_at, engine_used, render_id'
  const collectionFor = (columns: string) => readVisibleFilms<Record<string, unknown>>((filter, signal) => {
    const query = supabase.from('videos').select<string, Record<string, unknown>>(columns).eq('user_id', userId)
    query.abortSignal?.(signal)
    return (filter ? query.or('published_via.is.null,published_via.neq.quarantine') : query).order('created_at', { ascending: false }).limit(1000)
  })
  const collection = await collectionFor(fields)

  if (collection.error && /column .* does not exist|42703/.test(collection.error.message ?? '')) {
    const legacy = await collectionFor(legacyFields)
    if (legacy.error) {
      return { films: [], episode2: null, balance: null, loadError: true }
    }
    rawRows = (legacy.data ?? []).map((v) => ({ ...v, title: null, engine_used: null }))
  } else if (collection.error) {
    return { films: [], episode2: null, balance: null, loadError: true }
  } else {
    rawRows = (collection.data ?? []) as Array<Record<string, unknown>>
  }

  // O link pode apontar para um filme que ficou fora da primeira página.
  if (videoIdValido(requestedId) && !rawRows.some(row => row.id === requestedId)) {
    try {
      const { data, error } = await supabase.from('videos').select<string, Record<string, unknown>>(collection.error ? legacyFields : fields)
        .eq('user_id', userId).eq('id', requestedId).maybeSingle()
      if (!error && data && 'published_via' in data && data.published_via !== 'quarantine') rawRows = [...rawRows, data]
    } catch { /* A coleção continua disponível e o endereço permite repetir. */ }
  }

  const films: CinemaFilm[] = rawRows.map((row) => ({
    canCheckCartoon: Boolean(row.render_id) && row.status === 'completed' && row.platform !== 'Studio Ads',
    id: String(row.id),
    title: normalizeFilmTitle({
      title: typeof row.title === 'string' ? row.title : null,
      topic: typeof row.topic === 'string' ? row.topic : null,
    }),
    topic: typeof row.topic === 'string' ? row.topic : null,
    video_url: typeof row.video_url === 'string' ? row.video_url : null,
    enhanced_url: typeof row.enhanced_url === 'string' ? row.enhanced_url : null,
    thumbnail_url: typeof row.thumbnail_url === 'string' ? row.thumbnail_url : null,
    status: typeof row.status === 'string' ? row.status : null,
    quality_mode: typeof row.quality_mode === 'string' ? row.quality_mode : null,
    engine_used: typeof row.engine_used === 'string' ? row.engine_used : null,
    duration: typeof row.duration === 'number' && Number.isFinite(row.duration) ? row.duration : null,
    created_at: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
    platform: typeof row.platform === 'string' ? row.platform : null,
    published_at: typeof row.published_at === 'string' ? row.published_at : null,
    credits_used: typeof row.credits_used === 'number' ? row.credits_used : null,
  }))

  // 2. Ler saldo e entitlement do perfil (para decidir Editor vs Planos sem preço literal)
  let balance: number | null = null
  let treatAsPaid = true
  let account: { plan?: unknown; has_paid?: unknown } | null = null
  try {
    const { data: prof } = await supabase
      .from('profiles')
      .select(`video_credits, plan, has_paid, ${TRIAL_ENTITLEMENT_COLUMNS}`)
      .eq('id', userId)
      .maybeSingle()
    if (prof && typeof prof.video_credits === 'number' && Number.isFinite(prof.video_credits)) {
      balance = Math.floor(prof.video_credits)
    }
    if (prof) {
      account = prof as { plan?: unknown; has_paid?: unknown }
      const plan = String(prof.plan ?? '').toLowerCase()
      treatAsPaid = getEffectiveEntitlement(prof as never, { isPaidAccount: PAID_PLANS.has(plan) }).treatAsPaid
    }
  } catch {
    balance = null
  }

  // 3. Filme concluído mais recente (fora anúncios) para montar o cartão do 2º vídeo / próximo episódio
  const completedFilms = films.filter(
    (f) => f.status === 'completed' && Boolean(f.enhanced_url || f.video_url) && f.platform !== 'Studio Ads',
  )
  const latest = completedFilms[0] ?? null
  if (!latest) {
    return { films, episode2: null, balance, loadError: false }
  }

  // 4. Ler roteiro gravado na ordem da casa: next_episode_written → season_written → fallback honesto
  const svcUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const svcKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const reader =
    svcUrl && svcKey
      ? createServiceClient(svcUrl, svcKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : supabase

  // One lookup for the most recent delivery. Older films are resolved on selection.
  const latestRow = rawRows[films.indexOf(latest)]
  let previous: EpisodeSettings | undefined
  const [latestMemory] = await Promise.all([
    latest.canCheckCartoon ? readCartoonMemory(reader, userId, latestRow.render_id, svcKey, coraAllowed, claim => { previous = settingsFromDelivery(claim) }) : null,
    attachCartoonSeries(reader, userId, svcKey, films, rawRows, coraAllowed),
    svcKey && films.length > 1 ? attachShelfStyles(reader, userId, films, rawRows) : null,
  ])
  latest.cartoon = latestMemory
  if (previous?.look) latest.shelfStyle = previous.look === 'anime' ? 'Anime' : previous.look === 'animated3d' ? 'Cartoon' : 'Film'
  if (latest.cartoon) return { films, episode2: null, balance, loadError: false }

  // Someone who left while the film was being made finds it here and never passes by the finished-film screen.
  const fullVersionFor = ofertaDaRevelacao({ plan: account?.plan, hasPaid: account?.has_paid,
    quality: latest.quality_mode, seconds: latest.duration, delivered: true }) === 'full_version' ? latest.id : null

  let written: ReturnType<typeof lerGravado> = null
  let seasonEp2: { title: string; seed: string } | null = null
  try {
    const { data: evRows } = await reader
      .from('events')
      .select('metadata, created_at')
      .eq('user_id', userId)
      .eq('name', EPISODIO_ESCRITO_EVENT)
      .eq('session_id', latest.id)
      .order('created_at', { ascending: false })
      .limit(1)
    const row = Array.isArray(evRows) && evRows[0] ? evRows[0] : null
    if (row && memoriaAindaVale(row.created_at as string | null, Date.now())) {
      written = lerGravado(row.metadata)
    }
  } catch {
    written = null
  }

  if (!written) {
    try {
      const temporada = await temporadaGravada(reader, userId, latest.id)
      if (temporada?.episodes[0]) {
        seasonEp2 = { title: temporada.episodes[0].title, seed: temporada.episodes[0].seed }
      }
    } catch {
      seasonEp2 = null
    }
  }

  const resolved = resolverFonteEpisodio2({
    written,
    season: seasonEp2,
    filmTitle: latest.title,
    completedFilmCount: completedFilms.length,
  })
  if (!resolved) {
    return { films, episode2: null, balance, fullVersionFor, loadError: false }
  }

  const previousMode = previous?.engine ?? productForSeries(latest.quality_mode)
  const duration = previous?.seconds ?? latest.duration
  const provider = verifiedFilmEngine(latest.engine_used) ?? previous?.provider
  let estimatedCost: number | null = null
  try {
    const quality = normalizeQuality(latest.quality_mode)
    // O cartão abre a duração do botão do Studio, que pode diferir da duração medida.
    const secs = duracaoDoStudio(previousMode ?? motorDoStudio(latest.quality_mode), duration)
    if (secs !== null) estimatedCost = creditCostForDuration(quality, treatAsPaid, Number(secs), await regraParaMostrar(supabase, userId)) // KINEO-CREDITO-POR-SEGUNDO-2612
  } catch {
    estimatedCost = null
  }

  const episode2: LibraryEpisode2Draft = {
    parentVideoId: latest.id,
    parentTitle: latest.title,
    parentThumbnailUrl: latest.thumbnail_url,
    parentVideoUrl: latest.enhanced_url || latest.video_url,
    parentEngineLabel: engineLabelFor(null, provider) ?? (previousMode === 'seedance' ? 'Standard' : null),
    parentSettings: { ...previous, engine: previousMode, seconds: duration ?? undefined },
    parentQualityMode: latest.quality_mode,
    parentDuration: duration,
    episodeNumber: resolved.episodeNumber,
    source: resolved.source,
    episodeTitle: resolved.episodeTitle,
    scriptPreview: resolved.scriptPreview,
    fullScript: resolved.fullScript,
    words: resolved.words,
    balance,
    estimatedCost,
  }

  return { films, episode2, balance, fullVersionFor, loadError: false }
}

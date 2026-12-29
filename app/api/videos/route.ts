// Push #048 — Visual History endpoint.
// Returns the signed-in user's recent video generations from the `videos`
// table (the same table lib/generations.ts uses for the async pipeline).
// Read-only — never writes, never deducts credits.
//
// Defensively narrows the select column list: if a column (e.g. `duration`
// or `platform`) doesn't exist in this database, we retry with just the
// fields we know are present so the route never 500s in staging.

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isJwtSkewError, skewFallbackClient } from '@/lib/jwtSkewFallback'
import { videoListLimit, libraryVideoState } from '@/lib/ui/libraryListing'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { findTrialReadyFilm, findUnseenFilm } from '@/lib/growth/trialReadyFilmServer1012'

export const maxDuration = 10
// Reads cookies via supabase auth — mark explicitly dynamic so Next.js
// doesn't try to evaluate the route at build time.
export const dynamic = 'force-dynamic'
// ═══ KINEO-DATA-CACHE-2026-09-02 (sprint-assinaturas #17) ═══════════════════
// Rota SO-GET no Next 14.2: sem POST no modulo, o store nasce com
// revalidate=false, e `dynamic='force-dynamic'` NAO muda isso (so pula o proxy
// que marcaria a rota como dinamica). Resultado: todo GET do supabase-js (e da
// fal/Creatomate) com URL estavel ia para o Data Cache da Vercel PARA SEMPRE —
// a rota lia o banco como ele estava na PRIMEIRA vez que aquela URL foi pedida.
// Provado em producao 02/09: cron de resgate contando 1 tentativa com 3 no
// banco, marcador stranded_composed invisivel 13 min depois de gravado,
// "claim row missing" logo apos 23505 no MESMO id, e-mail de video pronto
// repetido 15 min depois (be9c6314). Esta linha e o unico interruptor que
// zera o revalidate ANTES do primeiro fetch. Nao remover.
export const fetchCache = 'force-no-store'

type RawRow = Record<string, unknown>

interface VideoListItem {
  id: string
  title: string
  status: 'completed' | 'processing' | 'failed' | 'cancelled'
  video_url: string | null
  enhanced_url?: string | null
  thumbnail_url: string | null
  duration: number | null
  platform: string
  created_at: string
  quality_mode: string | null
  engine_used: string | null
}

function strOrNull(v: unknown): string | null {
  return typeof v === 'string' && v.trim().length > 0 ? v : null
}

function numOrNull(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function coerceStatus(v: unknown): VideoListItem['status'] {
  const s = typeof v === 'string' ? v.toLowerCase() : ''
  if (s === 'completed' || s === 'processing' || s === 'failed' || s === 'cancelled') {
    return s
  }
  // Unknown status — default to processing so the UI shows a neutral chip
  // instead of treating it as a successful video the user can play.
  return 'processing'
}

// Strip inline stock-footage markers like "[Pexels: ...]" / "[Pixabay: ...]"
// and structure markers so a raw script line reads as a clean human title.
function cleanScriptToTitle(raw: string): string {
  const firstGood = raw
    .split('\n')
    .map((l) => l.replace(/\[(?:Pexels|Pixabay)[^\]]*\]/gi, '').trim())
    .find(
      (l) =>
        l.length > 12 &&
        !/^(YouTube Short|HOOK|MICRO|ESCALATION|PAYOFF|TITLE)\b/i.test(l),
    )
  return firstGood ?? raw.replace(/\[(?:Pexels|Pixabay)[^\]]*\]/gi, '').trim()
}

function deriveTitle(row: RawRow): string {
  // Push #052 — staging schema uses `title`. Prefer that. Fall back
  // through `topic` / `prompt` / `script` for legacy rows. Every fallback
  // is stripped of [Pexels:]/[Pixabay:] markers so a card never shows raw
  // script markup as its title.
  const title = strOrNull(row.title)
  if (title) return cleanScriptToTitle(title).slice(0, 90)
  const topic = strOrNull(row.topic)
  if (topic) return cleanScriptToTitle(topic).slice(0, 90)
  const prompt = strOrNull(row.prompt)
  if (prompt) return cleanScriptToTitle(prompt).slice(0, 90)
  const script = strOrNull(row.script)
  if (script) return cleanScriptToTitle(script).slice(0, 80) + '…'
  return 'Untitled Short'
}

function toListItem(row: RawRow): VideoListItem {
  // Push #052 — staging schema column order: `final_video_url` is the
  // primary, `video_url` is legacy fallback.
  return {
    id: String(row.id ?? ''),
    title: deriveTitle(row),
    status: coerceStatus(row.status),
    video_url: strOrNull(row.final_video_url) ?? strOrNull(row.video_url),
    // KINEO-CEO-HOUR-2026-08-17 (#7) — versao HD (Topaz) quando existir.
    enhanced_url: strOrNull(row.enhanced_url),
    thumbnail_url: strOrNull(row.thumbnail_url) ?? strOrNull(row.thumb_url),
    duration: numOrNull(row.duration) ?? numOrNull(row.duration_seconds),
    // KINEO-SELO-MOTOR-2026-08-28 — o motor real vai junto: /library e
    // /my-videos mostram o selo via lib/engineLabel.ts (pedido do fundador).
    quality_mode: strOrNull(row.quality_mode),
    engine_used: strOrNull(row.engine_used),
    platform:
      strOrNull(row.platform) ?? 'YouTube Shorts',
    created_at: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  }
}

export async function GET(request?: Request) {
  const search = request ? new URL(request.url).searchParams : null
  const listLimit = videoListLimit(search?.get('limit'))
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
    }

    if (search?.get('view') === 'return-ready') {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY
      const film = url && key
        ? await findUnseenFilm(createServiceClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }), user.id).catch(() => null)
        : null
      return NextResponse.json({ owner: user.id, film }, { headers: { 'Cache-Control': 'private, no-store' } })
    }

    if (search?.get('view') === 'trial-ready-view') {
      const headers = { 'Cache-Control': 'private, no-store' }
      const reply = (data: { completedCount: number | null; historyReliable: boolean; readyFilmId: string | null }) =>
        NextResponse.json({ ...data, owner: user.id }, { headers })
      const count = await supabase.from('videos').select('id', { count: 'exact', head: true })
        .eq('user_id', user.id).or('published_via.is.null,published_via.neq.quarantine').eq('status', 'completed')
      if (count.error || typeof count.count !== 'number') {
        return reply({ completedCount: null, historyReliable: false, readyFilmId: null })
      }
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY
      const readyFilmId = count.count > 0 && url && key
        ? await findTrialReadyFilm(createServiceClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }), user.id)
        : null
      return reply({ completedCount: count.count, historyReliable: true, readyFilmId })
    }

    // Push #052 (QA fix A) — the staging `public.videos` table uses
    // `title` + `final_video_url` (not `topic` + `video_url` like the
    // legacy schema). The wide list now includes both naming conventions
    // and toListItem() prefers the staging one. If the wide select fails
    // because none of the optional columns exist, we retry with only
    // the universally-present columns.
    const wideColumns =
      'id,status,video_url,final_video_url,title,topic,prompt,script,duration,duration_seconds,quality,platform,thumbnail_url,thumb_url,render_id,created_at,enhanced_url'
    // Bug fix — narrow fallback used to ask for `final_video_url` and
    // `title`, which do not exist on every environment (migration 004
    // baseline only adds `video_url` / `topic`). When those columns
    // were missing, both wide AND narrow selects failed → the route
    // silently returned an empty list. Narrow now uses only columns
    // guaranteed by migration 004 baseline so the read path is
    // universally safe.
    // Production schema (video_url / quality_mode / title / thumbnail_url)
    // lacks the staging-only columns above, so the wide select 42703s. Retry
    // with the REAL prod columns — which DO include `title` — before falling
    // to the ultra-minimal baseline. Without this, title was dropped and the
    // card rendered the raw `topic` (with [Pexels:] markers).
    const midColumns =
      'id,status,video_url,title,topic,script,duration,quality_mode,platform,thumbnail_url,render_id,created_at,enhanced_url'
    const narrowColumns = 'id,status,video_url,topic,created_at'

    // Helper: run the videos SELECT with whichever column list works.
    // We hoist user.id to a local so the inner function doesn't need
    // to re-narrow nullability, and cast through `unknown` because the
    // generic select() return type doesn't unify between the wide and
    // narrow column shapes.
    const userId = user.id
    async function runSelect(columns: string) {
      const r = await supabase
        .from('videos')
        .select(columns)
        .eq('user_id', userId).or('published_via.is.null,published_via.neq.quarantine')
        .order('created_at', { ascending: false })
        .limit(listLimit)
      // KINEO-JWT-SKEW-2026-08-28 — em 28/08 o Supabase recusou todo token
      // fresco (PGRST303 "JWT issued at future") e esta rota devolveu lista
      // VAZIA em silêncio: o fundador abriu My Videos, viu "No videos yet" e
      // achou que os 327 vídeos dele tinham sido apagados. Estavam todos no
      // banco — a leitura é que falhava e o catch abaixo mascara erro como
      // "sem vídeos". Durante o skew, refaz a MESMA query (filtrada pelo
      // userId já verificado no auth) pela chave de serviço, que tem token
      // antigo e não sofre do relógio. Ver lib/jwtSkewFallback.ts.
      if (r.error && isJwtSkewError(r.error)) {
        const admin = skewFallbackClient()
        if (admin) {
          console.warn('[videos GET] PGRST303 jwt-skew: retrying own list via service key')
          return admin
            .from('videos')
            .select(columns)
            .eq('user_id', userId).or('published_via.is.null,published_via.neq.quarantine')
            .order('created_at', { ascending: false })
            .limit(listLimit)
        }
      }
      return r
    }

    // Plan Fit needs server evidence that the just-delivered film is truly the
    // owner's first completed video. Events and localStorage are not evidence:
    // both can be duplicated or cleared. Start an exact, owner-filtered count
    // alongside the list query. Existing clients ignore the extra fields.
    const navigationOnly = request && new URL(request.url).searchParams.get('view') === 'library-count'
    if (navigationOnly) {
      // The Library's film shelf displays the last listLimit rows with a completed, playable video_url.
      const query = await runSelect('status,video_url')
      if (query.error || !Array.isArray(query.data)) return NextResponse.json({ owner: userId, readyCount: null }, { status: 503 })
      const readyCount = (query.data as unknown as RawRow[]).filter(row =>
        libraryVideoState({ status: coerceStatus(row.status), video_url: strOrNull(row.video_url) }) === 'Ready'
      ).length
      return NextResponse.json({ owner: userId, readyCount }, { headers: { 'Cache-Control': 'private, no-store' } })
    }
    const completedCountPromise = supabase
      .from('videos')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId).or('published_via.is.null,published_via.neq.quarantine')
      .eq('status', 'completed')

    // Production uses midColumns. Starting with wideColumns deliberately sent
    // one known-invalid query before every successful production response.
    let query = await runSelect(midColumns + ',engine_used')
    const colMissing = (q: typeof query) =>
      !!q.error && /column .* does not exist|42703/.test(q.error.message ?? '')
    if (colMissing(query)) query = await runSelect(midColumns)
    if (colMissing(query)) query = await runSelect(wideColumns + ',engine_used')
    if (colMissing(query)) query = await runSelect(wideColumns)
    if (colMissing(query)) query = await runSelect(narrowColumns)

    if (query.error) {
      // Table may not exist yet in this staging DB — treat as empty rather
      // than 500ing so the UI shows the empty-state card.
      console.warn('[videos GET] supabase error:', query.error.message)
      return NextResponse.json({ videos: [], completedCount: null, historyReliable: false })
    }

    const rows: RawRow[] = Array.isArray(query.data)
      ? (query.data as unknown as RawRow[])
      : []
    const completedCountResult = await completedCountPromise
    if (!completedCountResult || completedCountResult.error || typeof completedCountResult.count !== 'number') {
      console.warn('[videos GET] completed count unavailable:', completedCountResult?.error?.message ?? 'missing count')
      return NextResponse.json({
        videos: rows.map(toListItem),
        completedCount: null,
        historyReliable: false,
      })
    }

    return NextResponse.json({
      videos: rows.map(toListItem),
      completedCount: completedCountResult.count,
      historyReliable: true,
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[videos GET] unexpected error:', msg)
    return NextResponse.json({ videos: [], completedCount: null, historyReliable: false })
  }
}

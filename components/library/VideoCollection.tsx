import 'server-only'
import { readVisibleFilms } from '@/lib/library/readVisibleFilms'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServerReader } from '@supabase/supabase-js'
import { EVENTO_RECIBO_0712, lerRecibo0712 } from '@/lib/copiaLimpa0712'
import { cinematicClaimId } from '@/lib/cinematic/claim'
import { COMPOSE_CLAIM_EVENT, COMPOSE_CLAIM_PATH, composeClaimId, validComposeGenerationId, verifyComposeClaim } from '@/lib/composeClaim'
import { redirect } from 'next/navigation'
import MyVideosClient from '@/app/(dashboard)/history/HistoryClient'
import { LIBRARY_NEXT_STEPS_0412 } from '@/lib/growth/filmNextSteps'
import { libraryFilmShelf } from '@/lib/growth/libraryFilmShelf'
import { CREATOR_OFFER_PROFILE_COLUMNS, isPostFilmCreatorEligible } from '@/lib/growth/postFilmCreatorOffer'

// Both routes use the same authenticated read and the same functional video cards.

export default async function VideoCollection({ embedded = false }: { embedded?: boolean } = {}) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Read alongside the films, with the same authenticated owner and RLS.
  // A failed/missing profile never turns into an advertised first-payment price.
  const creatorProfileRead = Promise.resolve(supabase.from('profiles')
    .select(CREATOR_OFFER_PROFILE_COLUMNS).eq('id', user.id).maybeSingle())
    .catch(() => ({ data: null, error: true }))

  // PUSH #92 — the status filter used to hide every non-completed render.
  // The render flow's recovery snapshot lives in sessionStorage-keyed
  // localStorage, so closing the tab (mobile Safari does this on its own)
  // orphans the render with no other way back to it. /history is the
  // backstop — it must show every status, not just 'completed', or a user
  // whose tab died mid-render sees "No videos yet" and assumes the product
  // ate their credit. HistoryClient renders each status distinctly.
  // KINEO-SPRINT-UI4-2026-08-29 — licao do incidente JWT-skew (28/08): esta
  // page IGNORAVA o `error` do select, entao falha de leitura virava lista
  // vazia e o cliente via "No videos yet" com o acervo intacto (o fundador
  // viu isso com 327 videos). O erro agora chega na tela como erro.
  let collection = await readVisibleFilms((filter, signal) => {
    const query = supabase
      .from('videos')
      .select('id, video_url, thumbnail_url, topic, youtube_description, hashtags, status, quality_mode, credits_used, created_at, enhanced_url, enhance_request_id, duration, platform, published_via, published_at, engine_used, render_id') // KINEO-LACO-VIRAL-2026-09-17: publicar/despublicar pelo My Videos // KINEO-CARD-QUADRANTE-2026-09-16: duração e enquadramento no card
      .eq('user_id', user.id)
    query.abortSignal?.(signal)
    return (filter ? query.or('published_via.is.null,published_via.neq.quarantine') : query)
      .order('created_at', { ascending: false })
      // KINEO-LIBRARY-TUDO-3110 — 300 → 1000 (fundador 30/10: "a library só está indo até 300"; a conta dele tem mais).
      // KINEO-HISTORICO-300-2026-08-21 — 100 → 300 (pedido do fundador: "estou
      // com limitação de cem vídeos, eu sei que na minha conta eu tenho mais").
      // O teto de 100 cortava o acervo antigo justamente de quem mais produz, e
      // acervo antigo é matéria-prima de vitrine e de curadoria.
      //
      // ⚠️ POR QUE 300 É SEGURO E 100 NÃO ERA UM CAPRICHO: o custo desta tela
      // nunca foi a QUERY (300 linhas de metadados é trivial para o Postgres) —
      // era o DOM. O comentário de 14/08 em HistoryClient mediu 100 elementos
      // <video preload="metadata"> montados de uma vez, 91 deles abaixo da
      // dobra, todos disputando conexão. Aquilo já foi corrigido lá (poster +
      // montagem sob demanda), então subir o teto aqui não recria o problema.
      // ⚠️ PAR: se alguém reverter a virtualização/poster do HistoryClient, este
      // 300 volta a doer três vezes mais que o 100 doía. Mexeu num, olha o outro.
      .limit(1000)
  })

  // A pending engine-used migration must not hide the owner's older films.
  if (collection.error && /column .* does not exist|42703/.test(collection.error.message ?? '')) {
    const legacy = await readVisibleFilms((filter, signal) => {
      const query = supabase.from('videos').select('id, video_url, thumbnail_url, topic, youtube_description, hashtags, status, quality_mode, credits_used, created_at, enhanced_url, enhance_request_id, duration, platform, published_via, published_at').eq('user_id', user.id)
      query.abortSignal?.(signal)
      return (filter ? query.or('published_via.is.null,published_via.neq.quarantine') : query).order('created_at', { ascending: false }).limit(1000)
    })
    if (legacy.error) collection = { data: null, error: legacy.error }
    else collection = { ...legacy, data: (legacy.data ?? []).map(video => ({ ...video, engine_used: null, render_id: null })) }
  }
  const { data: rows, error: loadError } = collection
  // A falha e o tempo decorrido não comprovam estorno. Nunca consultar uma rota que liquide o render.
  const renders = (rows ?? []).flatMap(v => v.status !== 'completed' && v.render_id ? [v.render_id] : [])
  const returned = new Map<string, number>(), cinematic = new Map<string, string>()
  // O débito cinematográfico nasce antes da montagem. Só o registro assinado desta conta liga os dois IDs.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  const db = url && secret ? createServerReader(url, secret, { auth: { persistSession: false, autoRefreshToken: false } }) : supabase
  const cleanReceipts: Record<string, string> = {}
  if (secret && url && rows?.length) {
    const receipts = await db.from('events').select('metadata').eq('name', EVENTO_RECIBO_0712)
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1000)
    for (const { metadata } of receipts.data ?? []) {
      const session = metadata?.stripe_session_id
      const receipt = typeof session === 'string' && lerRecibo0712(secret, user.id, session, metadata)
      if (receipt) cleanReceipts[receipt.videoId] ??= session
    }
  }
  for (let i = 0; i < renders.length; i += 40) {
    const batch = renders.slice(i, i + 40)
    const refs = batch.flatMap(id => [id, 'legacy-' + id])
    if (secret && url) try {
      const claims = await db.from('events').select('id,session_id,metadata').eq('user_id', user.id)
        .eq('name', COMPOSE_CLAIM_EVENT).eq('path', COMPOSE_CLAIM_PATH).eq('metadata->>status', 'done').in('metadata->>render_id', batch)
      if (!claims.error) for (const { id, session_id: generationId, metadata: m } of claims.data ?? []) {
        if (!validComposeGenerationId(generationId) || m?.generation_id !== generationId || !batch.includes(m.render_id) ||
            id !== composeClaimId(user.id, generationId) || !verifyComposeClaim(secret, { claimId: id, userId: user.id, generationId,
              status: 'done', renderId: m.render_id, quality: m.quality, cost: m.cost }, m.authority)) continue
        const ref = 'cinematic-' + cinematicClaimId(user.id, generationId)
        cinematic.set(m.render_id, cinematic.has(m.render_id) ? '' : ref)
        refs.push(ref)
      }
    } catch { /* As referências diretas ainda podem ser conferidas. */ }
    try {
      const result = await db.from('credit_debits').select('render_id, amount, refunded_at')
        .eq('user_id', user.id).eq('kind', 'video').in('render_id', refs).not('refunded_at', 'is', null)
      if (result.error) break
      for (const row of result.data ?? []) {
        if (row.amount > 0 && typeof row.refunded_at === 'string' && Number.isFinite(Date.parse(row.refunded_at))) returned.set(row.render_id, row.amount)
      }
    } catch { break }
  }
  const videos = rows?.map(({ render_id, published_via: _visibility, ...v }) => {
    const amount = render_id && (returned.get(render_id) ?? returned.get('legacy-' + render_id) ?? returned.get(cinematic.get(render_id) ?? ''))
    return { ...v, refundConfirmed: Boolean(amount && (v.credits_used === 0 || v.credits_used === amount)) }
  })

  if (loadError) {
    console.warn('[history] videos read failed; rendering safety notice instead of empty:', loadError.message)
  }

  const creatorProfile = await creatorProfileRead
  const creatorTrialEligible = !creatorProfile.error && isPostFilmCreatorEligible(creatorProfile.data)
  if (embedded && !loadError && LIBRARY_NEXT_STEPS_0412) {
    const shelf = await libraryFilmShelf(supabase,user.id).catch(() => undefined)
    return <MyVideosClient key={user.id} actor={user.id} cleanReceipts={cleanReceipts} embedded videos={videos ?? []} shelf={shelf} snapshotTime={Date.now()} creatorTrialEligible={creatorTrialEligible} />
  }
  return <MyVideosClient key={user.id} actor={user.id} cleanReceipts={cleanReceipts} embedded={embedded} videos={videos ?? []} snapshotTime={Date.now()} loadError={Boolean(loadError)} creatorTrialEligible={creatorTrialEligible} />
}

import { createClient } from '@/lib/supabase/server'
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
  let collection = await supabase
    .from('videos')
    .select('id, video_url, thumbnail_url, topic, youtube_description, hashtags, status, quality_mode, credits_used, created_at, enhanced_url, enhance_request_id, duration, platform, published_at, engine_used') // KINEO-LACO-VIRAL-2026-09-17: publicar/despublicar pelo My Videos // KINEO-CARD-QUADRANTE-2026-09-16: duração e enquadramento no card
    .eq('user_id', user.id)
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

  // A pending engine-used migration must not hide the owner's older films.
  if (collection.error && /column .* does not exist|42703/.test(collection.error.message ?? '')) {
    const legacy = await supabase.from('videos').select('id, video_url, thumbnail_url, topic, youtube_description, hashtags, status, quality_mode, credits_used, created_at, enhanced_url, enhance_request_id, duration, platform, published_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1000)
    if (legacy.error) collection = legacy
    else collection = { ...legacy, data: legacy.data.map(video => ({ ...video, engine_used: null })) }
  }
  const { data: videos, error: loadError } = collection

  if (loadError) {
    console.warn('[history] videos read failed; rendering safety notice instead of empty:', loadError.message)
  }

  const creatorProfile = await creatorProfileRead
  const creatorTrialEligible = !creatorProfile.error && isPostFilmCreatorEligible(creatorProfile.data)
  if (embedded && !loadError && LIBRARY_NEXT_STEPS_0412) {
    const shelf = await libraryFilmShelf(supabase,user.id).catch(() => undefined)
    return <MyVideosClient key={user.id} actor={user.id} embedded videos={videos ?? []} shelf={shelf} snapshotTime={Date.now()} creatorTrialEligible={creatorTrialEligible} />
  }
  return <MyVideosClient key={user.id} actor={user.id} embedded={embedded} videos={videos ?? []} snapshotTime={Date.now()} loadError={Boolean(loadError)} creatorTrialEligible={creatorTrialEligible} />
}

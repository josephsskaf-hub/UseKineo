import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createHash } from 'node:crypto'
import { parseConsentCookie } from '@/lib/consent'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { portaDoFilmeAtiva } from '@/lib/growth/portaDoFilme2912'
import { portaPlansHref } from '@/lib/growth/portaCheckout2912'
import { preferredInterface } from '@/lib/ui/interfaceLanguage'
import { canCheckoutFilm, createFilmCompleteIntent, filmCompleteAdmin, loadFilmCompleteIntent } from '@/lib/filmComplete/server'
import { FILM_COMPLETE_CAMPAIGN, FILM_COMPLETE_OFFER_VERSION, FILM_COMPLETE_TARGET_SECONDS, FILM_COMPLETE_VERSION, FILM_READY_CREATOR_VERSION, filmCompleteRequestedTier } from '@/lib/growth/filmComplete'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

function noStore(response: NextResponse): NextResponse { response.headers.set('Cache-Control', 'private, no-store'); return response }

export async function GET(req: NextRequest) {
  // Browsers and mail previews must not create purchase intents speculatively.
  if ([req.headers.get('purpose'), req.headers.get('sec-purpose'), req.headers.get('x-purpose')].some(value => /prefetch|prerender/i.test(value ?? '')) || req.headers.get('next-router-prefetch') === '1') return noStore(new NextResponse(null, { status: 204 }))
  const navigation = req.headers.get('sec-fetch-mode') === 'navigate' || req.headers.get('accept')?.includes('text/html')
  const failure = (error: string, status: number) => noStore(navigation
    ? NextResponse.redirect(new URL('/film-complete', req.url))
    : NextResponse.json({ error }, { status }))
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user) {
    const back = new URL(req.url)
    back.searchParams.delete('respond')
    const redirect = back.pathname + back.search
    return noStore(NextResponse.redirect(new URL(`/login?redirect=${encodeURIComponent(redirect)}`, req.url)))
  }
  const db = filmCompleteAdmin()
  if (!db) return failure('Your saved film is temporarily unavailable.', 503)
  try {
    const savedId = req.nextUrl.searchParams.get('intent')
    const intent = savedId !== null
      ? await loadFilmCompleteIntent(db, user.id, savedId)
      : await createFilmCompleteIntent(db, user.id, req.nextUrl.searchParams.get('v') ?? '', req.nextUrl.searchParams.get('surface') ?? 'film_ready')
    if (!intent) return failure('This completed free film is unavailable in this account.', 404)
    // The card asks for the address so it can open payment itself, as every other purchase button does; a plain link still redirects.
    const direct = !navigation && req.nextUrl.searchParams.get('respond') === 'json'
    if (!canCheckoutFilm(intent, user.id)) {
      const url = `/film-complete?intent=${intent.id}`
      return noStore(direct ? NextResponse.json({ url }) : NextResponse.redirect(new URL(url, req.url)))
    }
    const door = req.nextUrl.searchParams.get('door') === '2912' && portaDoFilmeAtiva(contaDaCasaExata(user.email))
    // Comparing plans saves the same order but does not start Checkout or count as a payment click.
    if (req.nextUrl.searchParams.get('plans') === '1' && req.nextUrl.searchParams.get('door') === '2912') {
      return noStore(NextResponse.redirect(new URL(door ? portaPlansHref(intent.id) : '/pricing', req.url)))
    }
    // KINEO-VERSAO-COMPLETA-STARTER-1111 — o plano vem do interruptor (Starter); `plan=creator` é a 2ª opção. O clique grava o plano.
    const tier = filmCompleteRequestedTier(req.nextUrl.searchParams.get('plan'))
    const fromReadyExperiment = req.nextUrl.searchParams.get('surface') === 'film_ready'
      && req.nextUrl.searchParams.get('offer') === FILM_READY_CREATOR_VERSION
    const offerVersion = fromReadyExperiment ? FILM_READY_CREATOR_VERSION : FILM_COMPLETE_OFFER_VERSION
    // This second record of the click is optional. Saving the order and opening checkout are not.
    if (req.headers.get('sec-gpc') !== '1' && parseConsentCookie(req.headers.get('cookie')) !== 'denied') {
      const hex = createHash('sha256').update(`film15-full-click:${intent.id}`).digest('hex').slice(0, 32)
      await db.from('events').insert({
        id: `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`,
        name: 'film15_full_offer_clicked', user_id: user.id, path: '/api/film-complete/checkout',
        metadata: { version: FILM_COMPLETE_VERSION, intent_campaign: FILM_COMPLETE_CAMPAIGN, source_video_id: intent.sourceVideoId, video_id: intent.sourceVideoId, film_complete_id: intent.id, surface: fromReadyExperiment ? 'film_ready' : intent.metadata.surface, target_seconds: FILM_COMPLETE_TARGET_SECONDS, source: 'server_checkout', offer_tier: tier, offer_version: offerVersion },
      })
    }
    const q = new URLSearchParams({ tier, billing: 'monthly', intent_campaign: FILM_COMPLETE_CAMPAIGN, film_complete: intent.id })
    if (door) {
      q.set('door', '2912')
      q.set('ui_lang', preferredInterface(req.nextUrl.searchParams.get('ui_lang')))
    }
    if (fromReadyExperiment) q.set('film_offer', FILM_READY_CREATOR_VERSION)
    if (direct) return noStore(NextResponse.json({ url: `/api/stripe/checkout?${q}` }))
    return noStore(NextResponse.redirect(new URL(`/api/stripe/checkout?${q}`, req.url)))
  } catch {
    return failure('We could not save this film for checkout. Please try again.', 503)
  }
}

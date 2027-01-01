import ConteudoDosPlanos from './ConteudoDosPlanos'
import { PreviewPricingStrip, CartoonPricingReturn } from '@/components/pricing/ExtrasDosPlanos'
import { editorAttemptId } from '@/lib/create/editorAttempt'
import { sanitizePricingIntentCampaign } from '@/lib/growth/pricingPlanChoiceAttribution'
import { CAMINHO_DA_COMPRA_0312, visitorPlanEntry } from '@/lib/growth/purchasePath0312'
import type { Metadata } from 'next'
import { cloneElement } from 'react'
import { paidPayPalPlan } from '@/lib/billing/paypalPaidPeriod0101'
import PricingClient from './PricingClient'
import HouseVideoSchema from '@/components/seo/HouseVideoSchema'
import { CARTAS, PASTA_DAS_CARTAS } from '@/lib/cartasDosPlanos'
import { WATCH_PRICING_PUBLIC } from '@/lib/pricingWatch'
import { validFilmDraftId } from '@/lib/create/publicEditor'
import { pricingBillingHandoff } from '@/lib/growth/pricingPlanChoiceAttribution'
import { writeServerEvent } from '@/lib/serverEvents'
import { swapFreeTierCopy as ft } from '@/lib/freeTierOffer'
import { getFreeTierOffer } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
// KINEO-PRICING-V6-2026-08-19 — preço derivado de TIER_PRICES via
// lib/marketingPrice.ts. Digitado à mão ele já sobreviveu a duas mudanças
// de tabela publicando um valor que o checkout não cobrava mais.
import { STARTER_MONTH } from '@/lib/marketingPrice'
// KINEO-PRICING-VERDADE-2026-09-27 — cota de personagens salvos da tabela "Compare plans" vem da MESMA função que a
// rota /api/characters aplica (characterLimitFor). Calculada aqui (servidor) porque lib/characters.ts puxa node:crypto
// e o PricingClient é 'use client'.
import { characterLimitFor } from '@/lib/characters'
import { regiaoPagaStripMount } from '@/lib/growth/regiaoPaga1011' // KINEO-REGIAO-PAGA-1011
import type { PricingCharacterLimits } from './PricingClient'
import { isSiteNovoExposedForEmail } from '@/lib/siteNovoServer'
import { SITE_NOVO_SPLIT_MODE } from '@/lib/siteNovoSplit0812'
import { RegrasDoCredito } from './RegrasDosPlanos' // KINEO-CREDITO-POR-SEGUNDO-2612
import { regrasNaTela } from '@/lib/credits/regraNaTelaServer2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { portaAberta2612 } from '@/lib/temporada2612/portasAbertas'
import { FILM_COMPLETE_UUID } from '@/lib/growth/filmComplete'
import { redirect } from 'next/navigation'

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
const OFFER = getFreeTierOffer()
const PLANOS_BOTAO_NO_TOPO_0712 = true

// PUSH #92 — P0 canonical bug fix. This page used to be 'use client' at L1,
// which meant it could not export `metadata` at all — it silently inherited
// the root layout's canonical (the homepage), telling Google /pricing (a
// priority: 0.9 page in sitemap.ts) is a duplicate of `/`. The client
// component body moved verbatim to ./PricingClient.tsx; this file is now a
// server component whose only job is metadata + rendering it.
export const metadata: Metadata = {
  title: 'Kineo Pricing — AI YouTube Shorts Generator Plans',
  description:
    `Compare Kineo plans from ${STARTER_MONTH}. Create narrated AI films and cartoons with captions for YouTube Shorts, TikTok and Reels.`,
  alternates: { canonical: '/pricing' },
  openGraph: {
    title: 'Kineo Pricing — AI YouTube Shorts Generator Plans',
    description:
      `Turn your idea into a narrated film or cartoon series with Kineo. Plans start at ${STARTER_MONTH}. See what each plan includes.`,
    url: 'https://www.usekineo.com/pricing',
    siteName: 'Kineo',
    images: [
      {
        url: 'https://www.usekineo.com/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Kineo Pricing',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kineo Pricing — AI YouTube Shorts Generator Plans',
    description:
      `Turn your idea into a narrated film or cartoon series with Kineo. Plans start at ${STARTER_MONTH}. See what each plan includes.`,
    images: ['https://www.usekineo.com/og-image.png'],
  },
}

export default function PricingPage({ searchParams = {} }: {
  searchParams?: Record<string, string | string[] | undefined>
} = {}) {
  const handoff = pricingBillingHandoff(searchParams)
  // KINEO-PRICING-VERDADE-2026-09-27 — 0/3/3/10 saem de characterLimitFor; `trial` é a cota de Creator que
  // app/api/characters/route.ts garante ao trial (Math.max(plano, TRIAL_CHARACTER_LIMIT) — o mesmo 3 de 'basic_trial').
  const characterLimits: PricingCharacterLimits = {
    free: characterLimitFor('free', false),
    trial: characterLimitFor('basic_trial', false),
    starter: characterLimitFor('starter', true),
    basic: characterLimitFor('basic', true),
    pro: characterLimitFor('pro', true),
  }
  // KINEO-REGIAO-PAGA-1011 — vindo da prévia grátis (?from=scene_preview) e com o interruptor não-'off': a faixa com as cenas
  // dela e o Starter em destaque ANTES da tabela. Interruptor 'off' ou outro `from`: exatamente o retorno de sempre.
  // Só a atribuição pública e a referência opaca já existente, sem dados do editor.
  const query = new URLSearchParams()
  for (const [name, value] of Object.entries(searchParams)) {
    if (typeof value === 'string') query.append(name, value)
    else value?.forEach(item => query.append(name, item))
  }
  const envio = { campanha: sanitizePricingIntentCampaign(query.get('intent_campaign')),
    promo: query.get('promo'), tentativa: query.has('draft') ? '' : editorAttemptId(query) }
  const usual = <PricingClient envio={envio} key={handoff.key} initialBilling={handoff.initialBilling} characterLimits={characterLimits} />
  const pedido = typeof searchParams.film_complete === 'string' &&
    FILM_COMPLETE_UUID.test(searchParams.film_complete) ? searchParams.film_complete : undefined
  if (searchParams.film_complete !== undefined && !pedido) redirect('/film-complete')
  const entry = pedido ? (searchParams.tier === 'basic' ? 'basic' : 'starter') : visitorPlanEntry(searchParams)
  const pagina = pedido || (CAMINHO_DA_COMPRA_0312 === 'on' && (entry || PLANOS_BOTAO_NO_TOPO_0712)) || SITE_NOVO_SPLIT_MODE !== 'off' // KINEO-SITE-NOVO-TODOS-0812 — 'internal' e 'all' decidem a roupa no servidor (ViewerPlanEntry)
    ? <ViewerPlanEntry entry={entry} usual={usual} pedido={pedido} />
    : usual
  const plans = <PlanosNaRegra>{pagina}</PlanosNaRegra>
  if (regiaoPagaStripMount(searchParams.from)) return <><PreviewPricingStrip />{plans}</>
  if (searchParams.from === 'cartoon' && validFilmDraftId(searchParams.draft)) return <><CartoonPricingReturn reference={searchParams.draft} />{plans}</>
  return plans
}

/** KINEO-CREDITO-POR-SEGUNDO-2612 — os números dos planos pela regra que vale na compra de quem está olhando. */
async function PlanosNaRegra({ children }: { children: React.ReactNode }) {
  const regras = await regrasNaTela()
  return <RegrasDoCredito valor={regras}>
    <ConteudoDosPlanos regra={regras.compra}>{children}</ConteudoDosPlanos>
    {!WATCH_PRICING_PUBLIC && <HouseVideoSchema src={PASTA_DAS_CARTAS + CARTAS.starter.filmes[0] + '.mp4'} />}
  </RegrasDoCredito>
}

// A URL alone cannot attach a film to a plan. Recheck the owner before the page makes a
// promise, and return to the order if it is paid or cannot be read. Checkout checks again.
async function PlanosDoFilme({ userId, pedido, pagina, entry = 'starter' }: {
  entry?: 'starter' | 'basic'
  userId: string; pedido: string; pagina: React.ReactElement<React.ComponentProps<typeof PricingClient>>
}) {
  const { filmCompleteAdmin, loadFilmCompleteIntent, canCheckoutFilm } = await import('@/lib/filmComplete/server')
  let order
  try {
    const db = filmCompleteAdmin()
    order = db && await loadFilmCompleteIntent(db, userId, pedido)
  } catch { order = null }
  if (!order) return redirect(`/film-complete?intent=${pedido}&cancelled=1`)
  if (!canCheckoutFilm(order, userId)) return redirect(`/film-complete?intent=${pedido}`)
  return cloneElement(pagina, { key: pedido, pedidoDoFilme: order.id, sourceFilmId: order.metadata?.surface === 'second_film' ? undefined : order.sourceVideoId, purchaseEntry: entry })
}

async function pricingPaidPeriod(db: ReturnType<typeof import('@/lib/supabase/server').createClient>, owner: string) {
  try {
    const { data, error } = await db.from('profiles').select('plan,paypal_subscription_id,plan_expires_at').eq('id', owner).maybeSingle()
    return error ? null : paidPayPalPlan(data, owner)
  } catch { return null }
}

async function ViewerPlanEntry({ entry, usual: pagina, pedido }: {
  entry: 'starter' | 'basic' | undefined
  usual: React.ReactElement<React.ComponentProps<typeof PricingClient>>
  pedido?: string
}) {
  const { confirmedVisitor } = await import('@/lib/growth/purchasePath0312')
  const { createClient } = await import('@/lib/supabase/server')
  let profileOwner: string | undefined
  let siteNovoActive = false
  let usual = pagina
  try {
    const db = createClient()
    const { data, error } = await db.auth.getUser()
    if (!error && data.user?.id) {
      const paid = await pricingPaidPeriod(db, data.user.id)
      usual = cloneElement(pagina, { contaAberta: true, ...(paid ? { paidPayPal: paid } : {}), ...(pagina.props?.envio?.tentativa ? { donoInicial: data.user.id } : {}), ...(portaAberta2612('plans', data.user.email) ? { temporadaPara: data.user.id } : {}) })
    }
    siteNovoActive = !error && isSiteNovoExposedForEmail(data.user?.email)
    const usualWithSiteNovo = siteNovoActive ? <PricingClient {...usual.props} key={usual.key ?? undefined} siteNovoActive /> : usual
    if (pedido) {
      if (error || !data.user?.id) throw new Error('film_owner_unavailable')
      return <PlanosDoFilme userId={data.user.id} pedido={pedido} pagina={usualWithSiteNovo} entry={entry} />
    }
    if (CAMINHO_DA_COMPRA_0312 === 'on' && entry && confirmedVisitor(data.user, error)) {
      return <PricingClient {...usual.props} key={entry + ':' + usual.key} purchaseEntry={entry} siteNovoActive={siteNovoActive} />
    }
    if (CAMINHO_DA_COMPRA_0312 !== 'on' || !PLANOS_BOTAO_NO_TOPO_0712 || error || !data.user?.id) {
      return usualWithSiteNovo
    }
    profileOwner = data.user.id
    const { data: freeAccount, error: profileError } = await db.from('profiles').select('id')
      .eq('id', data.user.id)
      .eq('plan', 'free')
      .eq('has_paid', false)
      .eq('is_pro', false)
      .is('stripe_subscription_id', null)
      .is('paypal_subscription_id', null)
      .is('paddle_subscription_id', null)
      .maybeSingle()
    if (profileError) throw profileError
    if (freeAccount?.id === data.user.id) {
      return <PricingClient {...usual.props} key={'free:' + usual.key} purchaseEntry="basic" siteNovoActive={siteNovoActive} />
    }
  } catch (error) {
    if (pedido) return redirect(`/film-complete?intent=${pedido}&cancelled=1`)
    if (profileOwner) {
      const missingColumn = error && typeof error === 'object' && 'code' in error &&
        (error.code === '42703' || error.code === 'PGRST204')
      await writeServerEvent({
        name: 'pricing_free_plans_profile_read_failed', path: '/pricing', userId: profileOwner,
        metadata: { reason: missingColumn ? 'column_unavailable' : 'read_failed' },
      })
    }
  }
  return siteNovoActive ? <PricingClient {...usual.props} key={usual.key ?? undefined} siteNovoActive /> : usual
}

// KINEO-RECARGA-ASSINANTE-1111 [fundador 11/11: "Aprovado pode fazer" — 60 créditos por US$ 9, só para assinante que zerou ·
// "eu aprovo a escada de 9 dólares até 500 dólares… só para assinantes"]
// A oferta da recarga do assinante, decidida no SERVIDOR (lib/billing/recargaAssinante.ts):
//   · GET ?surface=…                      → { show:false } ou { show:true, qa, price, credits, go, button } + evento
//                                           recarga_assinante_shown. `button` = o botão de 60 (só quem não paga o filme
//                                           mais barato); a barra ("Need more?") vale para todo assinante que chegou ao aviso;
//   · GET ?go=1&surface=…&back=[&credits=N] → o clique: re-decide, grava recarga_assinante_clicked e leva ao checkout do SKU
//                                           (que decide de novo). A casa grava o clique marcado qa e segue o MESMO caminho
//                                           do cliente até a página de pagamento; em 'internal', volta sem abrir nada.
// Interruptor 'off' = nenhuma leitura, nenhum evento: { show:false } (o clique volta para onde estava).
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { writeServerEvent } from '@/lib/serverEvents'
import { signCreditImpression, verifyCreditImpression } from '@/lib/billing/accountCreditImpressions'
import { ACCOUNT_CREDITS_OFFER_SURFACE, ACCOUNT_MENU_RELEASE, isAccountCreditsSurface } from '@/lib/ui/unifiedAccountMenu'
import { releaseVisible } from '@/lib/recreate/access'
import { recargaAssinanteMinFilmCredits } from '@/lib/checkoutPricing'
import { loadCreditBalanceNotice } from '@/lib/billing/loadCreditBalanceNotice'
import { RECARGA_ASSINANTE_1111, normalizeSliderCredits, usdWholeLabel } from '@/lib/credits/creditSlider'
import {
  CREDIT_BALANCE_NOTICE_SURFACE,
  RECARGA_ASSINANTE_1111_RELEASE,
  RECARGA_ASSINANTE_API,
  RECARGA_ASSINANTE_CAMPAIGN,
  RECARGA_ASSINANTE_EVENTS,
  RECARGA_ASSINANTE_SKU,
  recargaAssinanteBack,
  recargaAssinanteDesiste,
  recargaAssinanteEligible,
  recargaAssinanteMode,
  recargaAssinanteSubscriber,
  recargaAssinanteWithParam,
  type RecargaAssinanteOffer,
  type RecargaAssinanteProfile,
} from '@/lib/billing/recargaAssinante'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

const NO_STORE = { 'Cache-Control': 'no-store' }
const HIDE = () => NextResponse.json({ show: false }, { headers: NO_STORE })

/** A superfície vem do aviso (só para medir): letras, números e _ até 48. */
function surfaceOf(raw: string | null): string {
  return typeof raw === 'string' && /^[a-z0-9_]{1,48}$/.test(raw) ? raw : 'unknown'
}

export async function GET(req: NextRequest) {
  const go = req.nextUrl.searchParams.get('go') === '1'
  const surface = surfaceOf(req.nextUrl.searchParams.get('surface'))
  const back = recargaAssinanteBack(req.nextUrl.searchParams.get('back'))
  const goBack = () => NextResponse.redirect(new URL(back, req.url), 303)
  if (RECARGA_ASSINANTE_1111_RELEASE === 'off') return go ? goBack() : HIDE()

  const { data: { user } } = await createClient().auth.getUser()
  if (!user) return go ? goBack() : HIDE()
  const eligibilityOnly = !go && surface === ACCOUNT_CREDITS_OFFER_SURFACE
  if (eligibilityOnly && !releaseVisible(user.email, ACCOUNT_MENU_RELEASE)) return HIDE()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return go ? goBack() : HIDE()
  const db = createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: row, error } = await db.from('profiles').select('plan, stripe_subscription_id, video_credits').eq('id', user.id).maybeSingle()
  // The shared offer cache treats show:false as confirmed ineligibility.
  if (eligibilityOnly && error) return new NextResponse(null, { status: 503, headers: NO_STORE })
  const p = error ? null : (row as RecargaAssinanteProfile | null)
  const subscriber = recargaAssinanteSubscriber(p)
  const zeroed = recargaAssinanteEligible(p, recargaAssinanteMinFilmCredits())
  // A casa = a lista EXATA, sempre com 'internal' — nunca com o valor do interruptor.
  const house = releaseVisible(user.email, 'internal')
  const mode = recargaAssinanteMode({ release: RECARGA_ASSINANTE_1111_RELEASE, house, eligible: subscriber })
  if (mode === 'hide') return go ? goBack() : HIDE()
  const qa = mode === 'qa'
  // O botão de 60 só para quem não paga o filme mais barato; a conferência da casa vê o botão sempre (é para conferir a tela).
  // KINEO-ASSINANTE-COMPRA-SEMPRE-1211 [dono 12/11: "não importa se ele fica com 0 ou 1 ou 3 de saldo, quero TODOS que são sub podendo comprar"]
  // — o botão de 60 vale para todo assinante pago (antes: só quem zerou). `zeroed` segue na medida.
  const button = qa || subscriber
  const meta = { campaign: RECARGA_ASSINANTE_CAMPAIGN, surface, qa, button, zeroed, plan: typeof p?.plan === 'string' ? p.plan : null, balance: typeof p?.video_credits === 'number' ? p.video_credits : null }

  if (go) {
    const rawCredits = req.nextUrl.searchParams.get('credits')
    const credits = rawCredits === null ? null : normalizeSliderCredits(rawCredits)
    // Sem quantidade = o botão (só para quem zerou); quantidade inválida = de volta, nunca outro pacote.
    if (rawCredits !== null && credits === null) return goBack()
    if (rawCredits === null && !button) return goBack()
    await writeServerEvent({ name: RECARGA_ASSINANTE_EVENTS.clicked, userId: user.id, path: RECARGA_ASSINANTE_API, metadata: { ...meta, kind: credits === null ? 'button' : 'slider', credits: credits ?? RECARGA_ASSINANTE_1111.credits }, sessionId: `recarga:${user.id}:${credits ?? RECARGA_ASSINANTE_1111.credits}`, dedupeMinutes: 1 })
    if (qa && RECARGA_ASSINANTE_1111_RELEASE !== 'public') return NextResponse.redirect(new URL(recargaAssinanteWithParam(back, 'recarga', 'qa'), req.url), 303)
    const checkout = new URL(`/api/stripe/checkout?pack=${RECARGA_ASSINANTE_SKU}&intent_campaign=${RECARGA_ASSINANTE_CAMPAIGN}${credits === null ? '' : `&credits=${credits}`}&back=${encodeURIComponent(back)}`, req.url)
    if (surface === CREDIT_BALANCE_NOTICE_SURFACE) checkout.searchParams.set('recarga_entry', surface)
    const desiste = recargaAssinanteDesiste(req.nextUrl.searchParams.get('from'))
    if (desiste) checkout.searchParams.set('from', desiste)
    // SEM-TELA-NO-MEIO-2812 — o botão pede só o endereço e abre o pagamento num toque, como os planos; o link puro continua levando.
    if (req.nextUrl.searchParams.get('respond') === 'json') return NextResponse.json({ url: `${checkout.pathname}${checkout.search}` }, { headers: NO_STORE })
    return NextResponse.redirect(checkout, 303)
  }

  // Count the new entry when it actually fits on screen, not on eligibility read.
  const isNotice = surface === CREDIT_BALANCE_NOTICE_SURFACE
  const notice = isNotice && p ? await loadCreditBalanceNotice(db, user.id, p) : null
  if (isNotice && !notice) return HIDE()
  if (!isNotice && !eligibilityOnly) await writeServerEvent({ name: RECARGA_ASSINANTE_EVENTS.shown, userId: user.id, path: RECARGA_ASSINANTE_API, metadata: meta })
  const offer: RecargaAssinanteOffer & { shownToken?: string } = {
    show: true,
    qa,
    price: usdWholeLabel(RECARGA_ASSINANTE_1111.usdMinor),
    credits: RECARGA_ASSINANTE_1111.credits,
    go: `${RECARGA_ASSINANTE_API}?go=1&surface=${surface}`,
    button,
    ...(notice ? { notice } : {}),
    ...(eligibilityOnly ? { shownToken: signCreditImpression(user.id, meta, key) } : {}),
  }
  return NextResponse.json(offer, { headers: NO_STORE })
}

// Visibility telemetry only. No second eligibility read and no checkout action.
export async function POST(req: NextRequest) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key || RECARGA_ASSINANTE_1111_RELEASE === 'off') return new NextResponse(null, { status: 204, headers: NO_STORE })
  const { token, surface } = await req.json().catch(() => ({})) ?? {}
  if (!isAccountCreditsSurface(surface)) return new NextResponse(null, { status: 400, headers: NO_STORE })
  const { data: { user } } = await createClient().auth.getUser()
  const proof = user ? verifyCreditImpression(token, user.id, key) : null
  if (!user || !proof || !releaseVisible(user.email, ACCOUNT_MENU_RELEASE)) {
    return new NextResponse(null, { status: 403, headers: NO_STORE })
  }
  await writeServerEvent({
    name: RECARGA_ASSINANTE_EVENTS.shown, userId: user.id, path: RECARGA_ASSINANTE_API,
    metadata: { ...proof.meta, surface }, sessionId: proof.id.slice(0, 15) + ':' + surface, dedupeMinutes: 360,
  })
  return new NextResponse(null, { status: 204, headers: NO_STORE })
}

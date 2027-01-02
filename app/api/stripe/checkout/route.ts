import { linkEpisodeAttempt } from '@/lib/growth/episodeAttemptServer1212'
import { linkEditorAttempt } from '@/lib/create/editorAttempt'
import { EPISODE_PAYMENT_CAMPAIGN, episodePaymentParent, episodeStudioHref } from '@/lib/offers/episodePaymentReturn'
import { TOPUPS_LIVE } from '@/lib/checkoutPricing' // KINEO-PRECO-MERCADO-0411
import { FILM_PASS_LIVE } from '@/lib/offers/avulsoUnico3110' // KINEO-PRECO-MERCADO-0411
import { CHECKOUT_POST_IGUAL_1012 } from '@/lib/growth/checkoutPostRelease1012'
import { checkoutPlanQuote } from '@/lib/billing/checkoutPlanQuote'
import { checkoutReadResponse, hasCheckoutNonce } from '@/lib/growth/checkoutRead1012'
import { continueCheckoutFromForm } from '@/lib/growth/checkoutConfirmation'
import { pricingTapMetadata } from '@/lib/growth/purchasePath0312'
import { SITE_NOVO_VISITOR_COOKIE, siteNovoMetadata } from '@/lib/siteNovoSplit0812' // KINEO-SITE-NOVO-0812
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers' // KINEO-ANUNCIO-MOTOR-2026-10-07 — o clique pago dos eventos de checkout
import { createClient } from '@/lib/supabase/server'
import { PAID_CLICK_COOKIE, paidClickEventMetadata, parsePaidClick } from '@/lib/growth/paidClickAttribution'
import { headers as requestHeaders } from 'next/headers' // KINEO-CHECKOUT-HONESTO-2026-10-07 — quem abriu o pagamento (só telemetria)
import { clientIp, hashIp } from '@/lib/requestIdentity' // KINEO-CHECKOUT-HONESTO-2026-10-07 — o MESMO ip_hash do sink /api/events
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { previousMonthlyOffer } from '@/lib/billing/previousMonthlyOffer'
import { stripe } from '@/lib/stripe'
import { AFFILIATE_COUPON_PERCENT, ensureAffiliateBaseCoupon } from '@/lib/affiliateCoupon'
import { AFFILIATE_LINK_PROMO_SOURCE, affiliateDiscountEligible, partnerOfferBeatsWelcome, subscriptionAcceptsManualPromotions } from '@/lib/affiliateDiscount'
import { resolveAffiliateLinkOffer, resolveAffiliateDisplayOffer, readAffiliateOfferById, type AffiliateLinkOffer } from '@/lib/affiliateLinkOffer'
import { affiliateOfferCopy, affiliateOfferScopeCopy } from '@/lib/affiliateOfferCopy'
import { canCheckoutFilm, filmCompleteAdmin, loadFilmCompleteIntent, filmCompleteCheckoutMetadata, type FilmCompleteIntent } from '@/lib/filmComplete/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { portaDoFilmeAtiva } from '@/lib/growth/portaDoFilme2912'
import { portaStripeCopy, portaStripeFilm } from '@/lib/filmComplete/portaStripe2912'
import { FILM_COMPLETE_CAMPAIGN, FILM_COMPLETE_UUID } from '@/lib/growth/filmComplete'
import { FILM_READY_CREATOR_VERSION, filmCompletePaidTier } from '@/lib/growth/filmComplete' // KINEO-VERSAO-COMPLETA-STARTER-1111
import { STUDIO50_CODE, STUDIO50_COUPON_ID, STUDIO50_DURATION, STUDIO50_PERCENT, STUDIO50_REPEATING_MONTHS, STUDIO50_TIER } from '@/lib/offers/studio50'
import { OFFER_290_ENABLED, OFFER_290_RESGATE_ENABLED } from '@/lib/flags'
import { offer290RescueEligibility } from '@/lib/offers/offer290Rescue' // KINEO-AVULSO-290-2CHECKOUT-0111 — a regra do resgate (a mesma da tela)
import Stripe from 'stripe'
import { createHash } from 'node:crypto'
import { SEGUNDO_NA_VOLTA_0201 } from '@/lib/segundoNaVolta0201'
import { assinaturas0201, cancelamento0201 } from '@/lib/voltaStripe0201'
import { paidPlanMessage } from '@/lib/billing/paypalPaidPeriod0101'
import { paypalFetch } from '@/lib/paypal'
// KINEO-STRIPE-ATRASO-2026-09-28 — a regra ÚNICA "esta assinatura ainda dá acesso?" (active/trialing/past_due),
// a mesma que o webhook, o reconcile-dunning e o MRR já usam. Ver o reparo de perfil abaixo.
import { stripeSubscriptionKeepsAccess } from '@/lib/billing/subscriptionAccess'
// KINEO-SCANNER-DENOMINADOR-2026-08-16 — o detector NÃO é novo e é de
// propósito que ele venha de lá: `app/revive/_lib/reviveProspect.ts` nasceu
// com esta regex CITANDO este arquivo ("mesma lista de headers que
// app/api/stripe/checkout/route.ts passou a checar no PUSH #97"). A campanha
// outbound ganhou o filtro de user-agent; a caixa registradora ficou só com o
// de prefetch auto-declarado. Importar em vez de copiar a regex é a diferença
// entre uma fonte de verdade e duas que divergem no primeiro scanner novo.
// Precedente de import: app/api/revive/click e app/api/revive já fazem isto.
import { isLikelyBotUserAgent } from '@/app/revive/_lib/reviveProspect'
// KINEO-REGIONAL-PRICING-2026-08-04 — ANNUAL_PRICES / TIER_PRICES /
// INTRO_PRICES saíram dos imports DE PROPÓSITO. Ler as tabelas direto aqui é
// exatamente o bug que o preço regional cria: a tabela não sabe em que região
// o comprador está. Toda leitura passa por getAnnualPrice / monthlyPriceMinor /
// getIntroPrice / introDiscountMinor, que recebem a região.
import {
  AUTOPILOT_PILOT_CREDITS,
  AUTOPILOT_PILOT_DAYS,
  AUTOPILOT_PILOT_PRICES,
  AUTOPILOT_PRICES,
  BULK_PACKS,
  INTRO_CREDITS,
  PACK_CREDITS,
  TIER_CREDITS,
  TOPUP_CREDITS,
  // KINEO-TOPUP-CURRENCY-2026-08-12 — os seis preços de top-up saíram daqui
  // para lib/checkoutPricing.ts. Esta rota continua sendo quem COBRA; ela só
  // deixou de ser a única a saber o número, porque o modal de upgrade precisa
  // do mesmo valor na mesma moeda e estava digitando '$5.90' à mão.
  TOPUP_PRICES,
  getAnnualPrice,
  ANNUAL_WELCOME_PRICES, // KINEO-OFERTA-3H-0411
  getIntroPrice,
  introDiscountMinor,
  isBulkPackId,
  monthlyPriceMinor,
  planAcceptsPromotions, // KINEO-BUSINESS-84-2026-10-09
  resolveCheckoutCurrency,
  CARD_TRIAL_LIVE,
  resolvePriceRegion,
  PACK_PRICE_MINOR,
  PACK290_PRICE_MINOR,
  PACK_ADVERTISED_SECONDS,
  type BulkPackId,
  type CheckoutCurrency as Currency,
  type CheckoutIntroTier as IntroTier,
  type CheckoutPlanTier as PlanTier,
  type PriceRegion,
} from '@/lib/checkoutPricing'
import { describeSeedanceMix, formatResultCount, videosForCredits } from '@/lib/marketingPrice'
import { BUSINESS_ADS_PROMISE } from '@/lib/businessPlan' // KINEO-BUSINESS-84-2026-10-09
import { minutesLine } from '@/lib/credits/creditMinutes'
// KINEO-PILOT-99-2026-07-26 — plan name + expiry math shared with the cron.
import { AUTOPILOT_PILOT_PLAN, isAutopilotEntitled } from '@/lib/autopilot/config'
import {
  verifyPlanFitCheckoutContext,
  planFitRetrySearchParams,
  type VerifiedPlanFitCheckoutContext,
} from '@/lib/growth/planFitCheckout'
import { buildAgencyCheckoutCancelUrl } from '@/lib/growth/agencyCheckoutReturn'
import {
  BULK_CHECKOUT_TRUTH_VERSION,
  bulkCheckoutDescription,
} from '@/lib/growth/bulkCheckoutTruth'
import { buildAutopilotPilotCancelUrl } from '@/lib/growth/autopilotCheckoutReturn'
import { buildSubscriptionCheckoutSuccessUrl } from '@/lib/growth/checkoutSuccessFlow'
import { planSettlementAmountMinor, resolveSettlementCurrency, settlementAmountMinor } from '@/lib/settlementCurrency'
import { formatSettlementMoney } from '@/lib/settlementCurrency' // KINEO-MENSAL-3H-0911 — o preço depois do 1º mês, na moeda da sessão
import { formatCheckoutMoney } from '@/lib/checkoutPricing' // KINEO-MENSAL-3H-0911 — "$19", igual ao cartão do /pricing
import { ADS_OFFER_VERSION, ADS_PASS_CREDITS, ADS_PASS_ID, ADS_PASS_USD_MINOR, ADS_PRODUCT_NAME, adsPassLive, adsPassOnSale } from '@/lib/ads/offer' // KINEO-STUDIO-ADS-2026-09-25
import { isAdsInternalEmail } from '@/lib/ads/access' // KINEO-STUDIO-ADS-2026-09-25 (lista exata; revisão 24/09)
import { DFY_FILMS3_FILMS, DFY_FILMS3_FILM_SECONDS, DFY_FILMS3_DELIVERY_HOURS, DFY_FILMS3_PACK_ID, DFY_FILMS3_PRICE_USD_MINOR, DFY_FILMS3_VERSION, briefMetadata, dfyFilms3Eligible } from '@/lib/dfyFilms3' // KINEO-PACOTE-3-FILMES-1610
import { AUTOPILOT_UNAVAILABLE_MESSAGE, AUTOPILOT_UNAVAILABLE_REASON, autopilotCheckoutOpen, isAutopilotFamilySku } from '@/lib/autopilotPublic' // KINEO-AUTOPILOT-FORA-2026-10-09
import { BULK_PACK_REPLACEMENT_PATH, BULK_PACK_UNAVAILABLE_MESSAGE, BULK_PACK_UNAVAILABLE_REASON, bulkPackCheckoutOpen, isBulkPackSku } from '@/lib/bulkPacksPublic' // KINEO-PAGINAS-QUE-VENDEM-2026-10-12
import { ADS_ACCESS_COLUMN } from '@/lib/ads/offer'
import { KIT_BF_PACK_ID } from '@/lib/ads/kitBfSale' // KINEO-KIT-BF-VENDA-2010 — o Kit Black Friday (US$ 49, pagamento único)
import { buildKitBfAndRedirect } from '@/lib/stripe/kitBfCheckout' // KINEO-KIT-BF-VENDA-2010
import { buildOneTimeItemAndRedirect } from '@/lib/stripe/oneTimeItemCheckout' // KINEO-COMPRA-AVULSA-2410
import { buildRecargaAssinanteAndRedirect } from '@/lib/stripe/recargaAssinanteCheckout' // KINEO-RECARGA-ASSINANTE-1111 — 60 créditos por US$ 9, pagamento único, só assinante que zerou
import { RECARGA_ASSINANTE_SKU } from '@/lib/billing/recargaAssinante' // KINEO-RECARGA-ASSINANTE-1111
import { buildRegiaoFilme199AndRedirect } from '@/lib/stripe/regiaoFilme199Checkout' // KINEO-REGIAO-FILME-199-1011 — o filme de 15 s por US$ 1,99 (pagamento único, IN/PK/NG, uma vez por conta)
import { REGIAO_FILME_199_SKU } from '@/lib/growth/regiaoFilme199' // KINEO-REGIAO-FILME-199-1011
import { buildKidsVendaAndRedirect } from '@/lib/stripe/kidsVendaCheckout' // KINEO-KIDS-VENDA-2010 — piloto infantil (assinatura, price_data recorrente inline) e pack de 30 (pagamento único); preço só do servidor
import { KIDS_AUTOPILOT_ID, KIDS_PACK_ID } from '@/lib/kidsVenda/kidsVenda' // KINEO-KIDS-VENDA-2010
import { abrirPagamentoDaTemporada } from '@/lib/stripe/temporadaCheckout' // TEMPORADA-2612
import { PACOTE_DA_TEMPORADA } from '@/lib/temporada2612/compra' // TEMPORADA-2612
import { annualEarlyOfferPriceMinor } from '@/lib/billing/annualEarlyOffer' // KINEO-KIT-BF-VENDA-2010 — "2 meses grátis no anual" até 21/11 (o MAIOR desconto, sem somar)
import { BF2026_CAMPAIGN, BF2026_ENDS_AT, BF2026_EVENTS, BF2026_PROMO_SOURCE, bf2026CheckoutEligible, isBf2026PromoCode } from '@/lib/billing/blackFriday2026' // KINEO-BLACK-FRIDAY-2026 · KINEO-OFERTA-3H-0411 — o anual pelo preço de boas-vindas, para todos, de 24/11 a 01/12 (America/New_York)
import { ANNUAL_WELCOME_APPLIED_EVENT, annualOfferSessionRecovery, resolveAnnualOffer } from '@/lib/billing/annualWelcomeOffer' // KINEO-OFERTA-3H-0411
import { JANUARY_2027_UNAVAILABLE_NOTICE, MONTHLY_FIRST_MONTH_3H_LIVE, monthlyFirstMonthDecision, monthlyFirstMonthEndedNotice, monthlyFirstMonthJustEnded, monthlyFirstMonthMinor, monthlyFirstMonthSessionExpiresAt, monthlyFirstMonthStamp, monthlyFirstMonthSubmitLine, monthlyFirstMonthUsedBy, type MonthlyFirstMonthDecision } from '@/lib/billing/monthlyFirstMonthOffer' // KINEO-MENSAL-3H-0911
import { ensureMonthlyFirstMonthCoupon, firstMonthCouponGone } from '@/lib/billing/monthlyFirstMonthCoupon' // KINEO-MENSAL-3H-0911
import {
  attributeAffiliateForUser,
  normalizeAffiliateClickId,
  normalizeAffiliateCode,
} from '@/lib/affiliateAttribution'
// KINEO-COMPRA-SEM-LOGIN-2026-10-06 — o interruptor e a régua de quem compra sem conta (puro), e o lado servidor da
// sessão de convidado (segredo do navegador, moeda de liquidação, parâmetros e chave de idempotência).
import {
  GUEST_CHECKOUT_EVENTS,
  GUEST_CHECKOUT_LIVE,
  GUEST_CHECKOUT_NONCE_COOKIE,
  GUEST_CHECKOUT_NONCE_MAX_AGE_SECONDS,
  GUEST_CHECKOUT_VERSION,
  buildGuestCheckoutSuccessUrl,
  // KINEO-CUPOM-CONVIDADO-2026-10-07 — o interruptor da oferta de boas-vindas sem conta e o recorte dela (Creator/Studio
  // mensal, o mesmo do caminho logado).
  GUEST_WELCOME_PROMO_LIVE,
  guestCheckoutFallbackReason,
  guestWelcomePromoShapeOk,
  type GuestCheckoutFailureReason,
} from '@/lib/growth/guestCheckout'
import {
  buildGuestSubscriptionSessionParams,
  guestCheckoutIdempotencyKey,
  guestNonceHash,
  guestSettlement,
  loadGuestWelcomePromoCandidate,
  mintGuestNonce,
  readGuestNonce,
  type GuestWelcomePromoApplied,
} from '@/lib/stripe/guestCheckout'
import { readCheckoutProfileWithRetry } from '@/lib/stripe/checkoutProfileRead'
import { APPLE_ALREADY_SUBSCRIBED, hasLiveAppleSubscription } from '@/lib/payments/apple/viva' // KINEO-COMPRA-APPLE-2312
import { checkoutIntentMetadata } from '@/lib/growth/checkoutIntent'
import { buildCheckoutValueContext } from '@/lib/growth/checkoutValueContext'
import { carimboDaRegra, creditosDoPlano, regraNoCaixa, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { planoSemNome } from '@/lib/growth/checkoutConta2612' // KINEO-CREDITO-POR-SEGUNDO-2612
import {
  CHECKOUT_ENTRY_SURFACE_VERSION,
  classifyCheckoutEntrySurface,
} from '@/lib/growth/checkoutEntrySurface'
import {
  CHECKOUT_PAYMENT_GUIDANCE_VERSION,
  withCheckoutPaymentGuidance,
} from '@/lib/growth/checkoutPaymentGuidance'
import { CHECKOUT_VISUAL_PROOF } from '@/lib/growth/checkoutVisualProof'
import { checkoutLineItemImages0912, filmProofDescription0912, resolveCheckoutFilmProof0912, type CheckoutFilmProof0912 } from '@/lib/growth/checkoutFilmProof0912' // KINEO-FILME-NO-STRIPE-0912
import {
  CHECKOUT_IDEMPOTENCY_BUCKET_SECONDS,
  RECURRING_CHECKOUT_WINDOW_HOURS,
  RECURRING_CHECKOUT_WINDOW_VERSION,
  recurringCheckoutExpiresAt,
} from '@/lib/growth/checkoutSessionWindow'
import {
  buildCheckoutSetupFailureReturnHref,
  checkoutSetupFailureTelemetry,
  readCheckoutSetupFailureContext,
} from '@/lib/growth/checkoutSetupFailureReturn'
import {
  createCheckoutWithPublicPromoTruth,
  publicPromoTruthMetadata,
  promisedPublicPromoKind,
  resolvePromisedPublicPromo,
  WELCOME20_COUPON_ID,
  // KINEO-CLARITY-WELCOME20-2026-10-12 — o MESMO interruptor da faixa do /pricing e a régua do WELCOME20 automático.
  WELCOME20_AUTO_SOURCE,
  WELCOME20_PROMOTION_CODE,
  WELCOME20_REQUESTED_SOURCE,
  WELCOME20_SITE_OFFER_LIVE,
  welcome20AutoSkipReason,
  type PromisedPublicPromoKind,
  type PublicPromoFailureReason,
} from '@/lib/growth/publicPromoTruth'
// KINEO-CHECKOUT-CLAREZA-1610 — o prazo de 48 h do WELCOME20 por conta (a MESMA linha que /api/offers/welcome20-deadline lê).
import { WELCOME20_DEADLINE_ENDED_NOTICE, WELCOME20_DEADLINE_UNKNOWN, readWelcome20Deadline, startWelcome20Deadline, welcome20CheckoutDecision, welcome20DeadlineIdSeed, welcome20DeadlineUuid, type Welcome20DeadlineDb } from '@/lib/growth/welcome20Deadline'
import { canPurchaseCreditTopup } from '@/lib/growth/topupEligibility'
import { CREDIT_SLIDER_MAX, CREDIT_SLIDER_MIN, CREDIT_SLIDER_PACK_ID, normalizeSliderCredits, sliderPriceUsdMinor } from '@/lib/credits/creditSlider' // KINEO-BARRA-DE-CREDITOS-2026-09-23
import { KLING4_PAID_LIVE, KLING4_PROMO_SIGNUP_CUTOFF, kling4PromoPolicy, kling4PromoPolicyReason } from '@/lib/kling4PaidPolicy' // KINEO-VENDER-3-2910
import { annualLineItemDescription } from '@/lib/valorNoCheckout' // KINEO-VALOR-NO-CHECKOUT-3110 — a linha do anual na régua de filmes (saem "Fast videos" e "priority render queue")
import { FIRST_FILM_GUARANTEE } from '@/lib/growth/firstFilmGuarantee' // KINEO-AVULSO-GARANTIA-2810 — "refazemos ou devolvemos" no custom_text do passe avulso
import {
  AUTOPILOT_PILOT_DISMISSED_COOKIE,
  AUTOPILOT_PILOT_RESUME_HINT_COOKIE,
  AUTOPILOT_PILOT_RESUME_VERSION,
  AUTOPILOT_PILOT_SESSION_COOKIE,
} from '@/lib/growth/autopilotPilotResume'

// Push #175 — force-dynamic so Next.js never tries to statically cache this
// route. Without this, the GET handler could be pre-rendered at build time
// and fail to read Supabase auth cookies on every request.
export const dynamic = 'force-dynamic'
// ═══ KINEO-DATA-CACHE-2026-09-02 (sprint-assinaturas #17) ═══════════════════
// Histórico da rota originalmente só GET no Next 14.2: sem POST no módulo, o store nascia com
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

const CHECKOUT_RESUME_SESSION_COOKIE = 'kineo_checkout_session'
const CHECKOUT_RESUME_DISMISSED_COOKIE = 'kineo_checkout_resume_dismissed'
const CHECKOUT_RESUME_MAX_AGE_SECONDS = 30 * 24 * 60 * 60

function rememberRecurringCheckout(response: NextResponse, sessionId: string): NextResponse {
  // Store only Stripe's opaque Session id. All ownership, price and plan data
  // are reloaded from Stripe by the authenticated resume endpoint.
  response.cookies.set({
    name: CHECKOUT_RESUME_SESSION_COOKIE,
    value: sessionId,
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: CHECKOUT_RESUME_MAX_AGE_SECONDS,
  })
  // A newly created purchase intent supersedes a previous dismissal.
  response.cookies.set({
    name: CHECKOUT_RESUME_DISMISSED_COOKIE,
    value: '',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  // A newer recurring decision supersedes an older one-time Pilot decision.
  // Keeping both would render two competing reminders for the same buyer.
  for (const name of [
    AUTOPILOT_PILOT_SESSION_COOKIE,
    AUTOPILOT_PILOT_DISMISSED_COOKIE,
    AUTOPILOT_PILOT_RESUME_HINT_COOKIE,
  ]) {
    response.cookies.set({
      name,
      value: '',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    })
  }
  return response
}

function rememberAutopilotPilotCheckout(response: NextResponse, sessionId: string): NextResponse {
  response.cookies.set({
    name: AUTOPILOT_PILOT_SESSION_COOKIE,
    value: sessionId,
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: CHECKOUT_RESUME_MAX_AGE_SECONDS,
  })
  response.cookies.set({
    name: AUTOPILOT_PILOT_DISMISSED_COOKIE,
    value: '',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  response.cookies.set({
    name: AUTOPILOT_PILOT_RESUME_HINT_COOKIE,
    value: '1',
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: CHECKOUT_RESUME_MAX_AGE_SECONDS,
  })
  // The Pilot is the buyer's newest explicit decision. Remove a stale saved
  // subscription so only the one-time product can own the global reminder.
  for (const name of [CHECKOUT_RESUME_SESSION_COOKIE, CHECKOUT_RESUME_DISMISSED_COOKIE]) {
    response.cookies.set({
      name,
      value: '',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    })
  }
  return response
}

function isPrivatePackPromotion(raw: string): boolean {
  return raw.toUpperCase().startsWith('KINEO5-')
}

function isStripeResourceMissing(error: unknown): boolean {
  const stripeError = error as { code?: string; type?: string; statusCode?: number } | null
  return stripeError?.code === 'resource_missing' ||
    (stripeError?.type === 'StripeInvalidRequestError' && stripeError?.statusCode === 404)
}

function isMissingStripeCustomer(error: unknown): boolean {
  const stripeError = error as { code?: string; param?: string; message?: string; statusCode?: number } | null
  if (!isStripeResourceMissing(error)) return false
  return stripeError?.param === 'customer' || /no such customer/i.test(stripeError?.message ?? '')
}

// KINEO-ANUNCIO-MOTOR-2026-10-07 — o clique pago (anúncio) que o SourceCapture guardou no cookie deste navegador, como
// chaves paid_* prontas para o evento. Só atribuição: nunca entra na sessão da Stripe, no preço nem na idempotência, e
// qualquer falha (cookie ausente, adulterado, velho, fora do escopo da requisição) devolve {} — o evento sai como antes.
function paidClickMetadataFromRequest(): ReturnType<typeof paidClickEventMetadata> {
  try {
    return paidClickEventMetadata(parsePaidClick(cookies().get(PAID_CLICK_COOKIE)?.value, Date.now()))
  } catch {
    return {}
  }
}

function siteNovoCheckoutMetadataFromRequest(userId: string | null = null): Record<string, string> {
  try {
    return siteNovoMetadata({ visitorId: cookies().get(SITE_NOVO_VISITOR_COOKIE)?.value, userId })
  } catch {
    return {}
  }
}

// ═══ KINEO-CHECKOUT-HONESTO-2026-10-07 — QUEM ABRIU O PAGAMENTO (só telemetria) ═══════════════════════════════════════
// O fundador viu "9 checkouts" no admin e 1–2 na Stripe. Desde a compra sem login (06/10 ~22:47 UTC) todo clique num
// plano abre uma sessão na Stripe — gente, robô que segue link, teste da casa — e o evento do servidor não tinha como
// separar um do outro: 6 dos 8 checkout_started de convidado desde a ligada vieram sem session_id (o pedido não trazia
// o cookie kineo_event_session_id) e nenhum evento daqui trazia IP ou classe de navegador. O carimbo grava, no writer
// único (recordCheckoutEvent), em TODO evento de checkout:
//   · session_id — o mesmo cookie de sempre; quem chamou sem a sessão recebe a do cookie (as chamadas de hoje já passam
//                  a sessão; isto fecha a porta para a próxima);
//   · ip_hash    — hashIp(clientIp()) de lib/requestIdentity, a MESMA função do sink /api/events (IP cru nunca);
//   · ua_class   — 'browser' | 'bot' | 'unknown': os dois ramos de recordBotSuspicion (UA que casa = bot; UA ausente =
//                  unknown, porque proxy corporativo também apaga o UA — nunca somados num número só);
//   · prefetch   — a régua de isSpeculativeRequest (Sec-Purpose / Purpose: prefetch…).
// NUNCA entra na resposta, no redirect, nos cookies nem nos parâmetros da Stripe: o guardião
// scripts/test-checkout-honesto-2026-10-07.mjs roda a rota com e sem o carimbo e compara a resposta byte a byte.
// Leitura que falha (fora do pedido, cabeçalho ilegível) = nada carimbado; o evento sai como antes.
// Quem lê: lib/admin/checkoutHonesto.ts (o card "Pagamento · 24h" do /admin).
function checkoutUaClass(ua: string | null): 'browser' | 'bot' | 'unknown' {
  const trimmed = (ua ?? '').trim()
  if (!trimmed) return 'unknown'
  return isLikelyBotUserAgent(trimmed) ? 'bot' : 'browser'
}

function stampCheckoutOrigin(eventRow: Record<string, unknown>): void {
  if (eventRow.session_id === null || eventRow.session_id === undefined) {
    try {
      const raw = cookies().get('kineo_event_session_id')?.value ?? ''
      if (/^[A-Za-z0-9_-]{8,64}$/.test(raw)) eventRow.session_id = raw
    } catch {
      // fora do pedido: a coluna fica como veio
    }
  }
  try {
    const h = requestHeaders()
    eventRow.metadata = {
      ...(eventRow.metadata as Record<string, unknown>),
      ip_hash: hashIp(clientIp(h)),
      ua_class: checkoutUaClass(h.get('user-agent')),
      prefetch: isSpeculativeRequest({ headers: h }),
    }
  } catch {
    // sem os cabeçalhos do pedido: o evento sai como antes
  }
}
// ═══ FIM KINEO-CHECKOUT-HONESTO-2026-10-07 ═══════════════════════════════════════════════════════════════════════════

// KINEO-RECOVERY-2026-07-15 — checkout telemetry is written server-side so
// the immediate navigation to Stripe cannot cancel it. This also records the
// anonymous auth wall, which client-only click tracking could never see.
async function recordCheckoutEvent(
  name:
    | 'checkout_attempted'
    | 'checkout_auth_required'
    | 'checkout_started'
    | 'checkout_failed'
    | 'checkout_prefetch_blocked'
    // KINEO-SCANNER-DENOMINADOR-2026-08-16 — OBSERVA, não barra. Ver o bloco
    // grande sobre `recordBotSuspicion` abaixo para o porquê de não bloquear.
    | 'checkout_bot_suspected'
    // KINEO-BULK-2026-07-27 — funil de atacado, nomeado. Server-only (declarado
    // em app/api/events/route.ts): se o sink do browser pudesse cunhá-lo, o
    // denominador do único canal de receita novo viraria ficção.
    | 'bulk_checkout_started'
    | 'ads_checkout_started' // KINEO-STUDIO-ADS-2026-09-25
    // KINEO-COMPRA-SEM-LOGIN-2026-10-06 — sessão Stripe aberta por quem ainda não tem conta, e o pedido que podia ser
    // de convidado mas voltou ao caminho de hoje, com o motivo (os dois SERVER_ONLY).
    | 'checkout_guest_started'
    | 'guest_checkout_fallback'
    // KINEO-BLACK-FRIDAY-2026 — a sessão da Stripe com o preço da Black Friday existe (SERVER_ONLY em app/api/events).
    | 'bf2026_checkout_started'
    // TEMPORADA-2612 — o pagamento da temporada, com nome próprio: fora do funil e das cartas dos planos (SERVER_ONLY)
    | 'season_checkout_attempted' | 'season_checkout_auth_required' | 'season_checkout_started' | 'season_checkout_failed'
    // KINEO-OFERTA-3H-0411 — a sessão da Stripe com o anual de boas-vindas existe (SERVER_ONLY em app/api/events).
    | 'annual_welcome_offer_applied',
  userId: string | null,
  metadata: Record<string, unknown>,
  sessionId?: string,
): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return
  try {
    const admin = createAdminClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const eventRow: Record<string, unknown> = {
      name,
      user_id: userId,
      path: '/api/stripe/checkout',
      session_id: sessionId ?? null,
      // KINEO-ANUNCIO-MOTOR-2026-10-07 — + o último clique pago deste navegador (cookie do SourceCapture, saneado em
      // lib/growth/paidClickAttribution.ts). Sem anúncio = nenhuma chave nova. É daqui que o webhook copia para o
      // payment_success: logado ou convidado, a compra passa a dizer se veio de anúncio.
      metadata: { ...metadata, ...paidClickMetadataFromRequest() },
    }
    stampCheckoutOrigin(eventRow) // KINEO-CHECKOUT-HONESTO-2026-10-07 — sessão, ip_hash, ua_class e prefetch (só telemetria)
    const siteNovoMeta = siteNovoCheckoutMetadataFromRequest(userId)
    if (Object.keys(siteNovoMeta).length > 0 && eventRow.metadata && typeof eventRow.metadata === 'object') {
      Object.assign(eventRow.metadata as Record<string, unknown>, siteNovoMeta)
    }
    // Stripe idempotency can return the same Checkout Session to two racing
    // requests. Give checkout_started a deterministic UUID so analytics also
    // remain idempotent instead of counting the same session twice.
    const stripeSessionId = typeof metadata.stripe_session_id === 'string' ? metadata.stripe_session_id : null
    // KINEO-COMPRA-SEM-LOGIN-2026-10-06 — o evento do convidado ganha o MESMO id determinístico (nome:sessão): dois
    // cliques na janela de idempotência devolvem a mesma sessão e não podem contar duas compras abertas.
    const deterministicCheckoutEvent = name === 'checkout_started' || name === 'checkout_guest_started' || name === 'bf2026_checkout_started' || name === 'annual_welcome_offer_applied' // KINEO-BLACK-FRIDAY-2026 · KINEO-OFERTA-3H-0411 — 1 por sessão da Stripe
    if (deterministicCheckoutEvent && stripeSessionId) {
      const hex = createHash('sha256').update(`${name}:${stripeSessionId}`).digest('hex').slice(0, 32)
      eventRow.id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
    }
    const { error } = await admin.from('events').insert(eventRow)
    if (error?.code === '23505' && deterministicCheckoutEvent) return
    if (error) console.error('[stripe/checkout] event insert failed:', name, error.code, error.message)
  } catch (error) {
    console.error('[stripe/checkout] event insert threw:', name, error)
  }
}

// KINEO-CHECKOUT-TRIAGE-2026-07-25 — the browser session id minted by
// lib/analytics.ts (kineo_event_session_id) is mirrored into a cookie so every
// server-side checkout event lands on the SAME session as the client-side
// checkout_click. Without this, checkout_* rows show 0 distinct sessions.
function browserSessionIdFrom(req: NextRequest): string | undefined {
  const raw = req.cookies.get('kineo_event_session_id')?.value ?? ''
  return /^[A-Za-z0-9_-]{8,64}$/.test(raw) ? raw : undefined
}

// KINEO-PACK-INTENT-2026-09-23 — UMA sanitização de `intent_campaign` para as
// duas rotas de sessão. Até aqui só a assinatura (buildAndRedirect) lia e
// gravava a campanha; o pack de US$4,90 (buildPackAndRedirect) gravava só
// supabase_user_id/pack/pack_credits, e toda medição "quantos packs vieram da
// campanha X" dava 0 — não porque ninguém comprou, mas porque o dado nunca
// viajou. Mesmo padrão (alfanumérico . _ ~ -, 1-100) que a assinatura já usa
// e que lib/growth/pricingPlanChoiceAttribution.ts usa no cliente.
function intentCampaignFrom(req: NextRequest): string | undefined {
  const raw = (req.nextUrl.searchParams.get('intent_campaign') ?? '').trim()
  return /^[A-Za-z0-9._~-]{1,100}$/.test(raw) ? raw : undefined
}

// KINEO-BOTAO-RASTREIO-0812 — campanha MRR em parâmetro separado quando intent_campaign preserva buy_creator_<página>.
function mrrCampaignFrom(req: NextRequest): string | undefined {
  const raw = (req.nextUrl.searchParams.get('mrr_campaign') ?? '').trim()
  return /^[A-Za-z0-9._~-]{1,100}$/.test(raw) ? raw : undefined
}

type CheckoutIntentSnapshot = {
  videosOk: number | null
  creditsIntact: boolean | null
  hadFinishedScript: boolean | null
}

async function readCheckoutIntentSnapshot(
  userId: string,
  browserSessionId: string | null,
  profile: {
    video_credits?: unknown
    trial_credits_granted?: unknown
    trial_credits_used?: unknown
  },
): Promise<CheckoutIntentSnapshot> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return { videosOk: null, creditsIntact: null, hadFinishedScript: null }

  try {
    const admin = createAdminClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const completedRequest = admin
      .from('videos')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'completed')
    let scriptSignalsRequest = admin
      .from('events')
      .select('name, metadata')
      .eq('user_id', userId)
      .in('name', [
        'activation_autostart_eligible',
        'activation_autostart_dispatched',
        'chatgpt_quickstart_selected',
      ])
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(50)
    if (browserSessionId) scriptSignalsRequest = scriptSignalsRequest.eq('session_id', browserSessionId)

    const [completedResult, scriptSignalsResult] = await Promise.all([
      completedRequest,
      scriptSignalsRequest,
    ])
    const videosOk = completedResult.error ? null : completedResult.count ?? 0
    const hadFinishedScript = scriptSignalsResult.error
      ? null
      : (scriptSignalsResult.data ?? []).some((row) => {
          const metadata = row.metadata && typeof row.metadata === 'object'
            ? row.metadata as Record<string, unknown>
            : {}
          if (row.name === 'chatgpt_quickstart_selected') {
            return metadata.input_type === 'finished_script'
          }
          const promptLength = Number(metadata.prompt_length ?? 0)
          return metadata.script_mode === 'verbatim' && Number.isFinite(promptLength) && promptLength >= 40
        })

    const balance = Number(profile.video_credits)
    const granted = Number(profile.trial_credits_granted)
    const used = Number(profile.trial_credits_used)
    const hasTrialLedger = Number.isFinite(granted) && granted > 0 && Number.isFinite(used)
    const creditsIntact = hasTrialLedger && Number.isFinite(balance)
      ? used === 0 && balance >= granted
      : null
    return { videosOk, creditsIntact, hadFinishedScript }
  } catch (error) {
    console.warn('[stripe/checkout] intent snapshot unavailable:', error instanceof Error ? error.name : 'unknown')
    return { videosOk: null, creditsIntact: null, hadFinishedScript: null }
  }
}

// Close the client-effect race only for the subscription checkout that can
// create recurring affiliate value. AffiliateAutoTrigger normally stamps the
// profile after signup, but a fast CTA can reach this route first. The shared
// server primitive verifies the protected click, creates/reads the canonical
// referral and confirms the legacy profile cache before Stripe Session create.
// No entitlement, price or webhook behavior changes here.
async function resolveCustomAffiliateBeforeSubscription(
  req: NextRequest,
  user: { id: string; email?: string | null; created_at?: string | null },
  profile: { email?: string | null; affiliate_id?: string | null } | null | undefined,
): Promise<string | null> {
  const result = await attributeAffiliateForUser(
    req.cookies.get('sf_aff')?.value,
    {
      id: user.id,
      email: profile?.email ?? user.email ?? null,
      createdAt: user.created_at,
    },
    {
      allowNewAttribution: true,
      clickId: normalizeAffiliateClickId(req.cookies.get('sf_aff_click')?.value),
    },
  )
  if (result.ok) return result.affiliateId
  if (!['invalid_code', 'invalid_click_proof', 'ineligible_existing_account'].includes(result.reason)) {
    console.warn('[stripe/checkout] affiliate attribution not finalized:', result.reason)
  }
  // Preserve established behavior during a transient attribution lookup. The
  // canonical route normally keeps this cache repaired; this fallback neither
  // creates a new owner nor changes the checkout's price or entitlement.
  return profile?.affiliate_id ?? null
}

// KINEO-CHECKOUT-TRIAGE-2026-07-25 — produção mostrou rajadas de
// checkout_auth_required com 2-8 ms entre elas, uma por tier, sem user_id e sem
// session_id: isso é um prefetcher/scanner abrindo TODOS os <a href> de uma
// página (ou de um e-mail de recuperação) de uma vez.
//
// A prefetched request must never create a real Stripe Checkout Session:
// it inflates telemetry, burns Stripe rate limit and produces "abandoned"
// sessions for tiers nobody clicked. A genuine click is always a top-level
// navigation (Sec-Fetch-Mode: navigate), so we only block requests that
// explicitly announce themselves as speculative.
function isSpeculativeRequest(req: { headers: { get(name: string): string | null } }): boolean { // KINEO-CHECKOUT-HONESTO-2026-10-07 — tipo estrutural: o carimbo passa só os cabeçalhos
  const h = req.headers
  const secPurpose = (h.get('sec-purpose') ?? '').toLowerCase()
  if (secPurpose.includes('prefetch') || secPurpose.includes('prerender')) return true
  const purpose = (h.get('purpose') ?? h.get('x-purpose') ?? '').toLowerCase()
  if (purpose === 'prefetch' || purpose === 'preview') return true
  if ((h.get('x-moz') ?? '').toLowerCase() === 'prefetch') return true
  if (h.get('next-router-prefetch') === '1') return true
  return false
}

// A prefetch is not an error for the buyer — nobody is looking at it. Answer
// with a body-less 204 so no Stripe call, no cookie and no redirect happen.
// KINEO-AUTOPILOT-FORA-2026-10-09 — o Autopilot (US$ 299, Lite US$ 59, piloto US$ 99) saiu da vitrine por decisão do fundador. Compra NOVA
// da família é recusada aqui, ANTES de qualquer sessão Stripe, com 410 'plan_unavailable' — exceto conta interna
// (lista exata da casa, pelo e-mail do auth). Assinante existente não passa por aqui: renovação, webhook e agenda
// seguem intactos. null = pode seguir (SKU de fora da família, interruptor ligado ou conta da casa).
async function refuseClosedAutopilotCheckout(req: NextRequest, sku: string): Promise<NextResponse | null> {
  if (!isAutopilotFamilySku(sku)) return null
  let email: string | null = null
  let userId: string | null = null
  try {
    const { data: { user } } = await createClient().auth.getUser()
    email = user?.email ?? null
    userId = user?.id ?? null
  } catch {
    // sem sessão legível = não é a casa: recusa (falha fechada)
  }
  if (autopilotCheckoutOpen(sku, isAdsInternalEmail(email))) return null
  await recordCheckoutEvent(
    'checkout_failed',
    userId,
    { selection: sku, stage: 'plan_gate', reason: AUTOPILOT_UNAVAILABLE_REASON },
    browserSessionIdFrom(req),
  )
  return NextResponse.json(
    { error: AUTOPILOT_UNAVAILABLE_REASON, message: AUTOPILOT_UNAVAILABLE_MESSAGE, pricing: '/pricing' },
    { status: 410 },
  )
}

// KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — os pacotes avulsos de agência (bulk10/20/30/50, vendidos em filmes Kineo 1) saíram
// da vitrine (lib/bulkPacksPublic.ts). Compra NOVA é recusada aqui com 410 'pack_unavailable', ANTES de qualquer sessão
// Stripe — exceto conta interna. Mesmo padrão do Autopilot acima. Quem já comprou não passa por aqui: o webhook (Path A,
// metadata.pack bulk*), o crédito concedido e o acesso legado ao Kineo 1 seguem intactos. null = pode seguir.
async function refuseClosedBulkPackCheckout(req: NextRequest, sku: string): Promise<NextResponse | null> {
  if (!isBulkPackSku(sku)) return null
  let email: string | null = null
  let userId: string | null = null
  try {
    const { data: { user } } = await createClient().auth.getUser()
    email = user?.email ?? null
    userId = user?.id ?? null
  } catch {
    // sem sessão legível = não é a casa: recusa (falha fechada)
  }
  if (bulkPackCheckoutOpen(sku, isAdsInternalEmail(email))) return null
  await recordCheckoutEvent(
    'checkout_failed',
    userId,
    { selection: sku, stage: 'plan_gate', reason: BULK_PACK_UNAVAILABLE_REASON },
    browserSessionIdFrom(req),
  )
  return NextResponse.json(
    { error: BULK_PACK_UNAVAILABLE_REASON, message: BULK_PACK_UNAVAILABLE_MESSAGE, business: BULK_PACK_REPLACEMENT_PATH },
    { status: 410 },
  )
}

async function speculativeNoop(req: NextRequest, selection: string): Promise<NextResponse> {
  await recordCheckoutEvent(
    'checkout_prefetch_blocked',
    null,
    {
      selection,
      // Header names only — never the visitor's IP, email or cookies.
      signal: req.headers.get('sec-purpose')
        ? 'sec-purpose'
        : req.headers.get('purpose') || req.headers.get('x-purpose')
          ? 'purpose'
          : req.headers.get('x-moz')
            ? 'x-moz'
            : 'next-router-prefetch',
    },
    browserSessionIdFrom(req),
  )
  return new NextResponse(null, { status: 204 })
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-SCANNER-DENOMINADOR-2026-08-16 — OBSERVA O SCANNER, NÃO O BARRA
// ═══════════════════════════════════════════════════════════════════════════
// MEDIÇÃO QUE ORIGINOU ISTO (produção, 30 dias até 16/08):
//   `checkout_prefetch_blocked` = 0 linhas. ZERO. A guarda do PUSH #97 nunca
//   disparou uma única vez. No MESMO intervalo entraram 33 `checkout_attempted`
//   /`checkout_auth_required` com `user_id` E `session_id` nulos, em rajadas de
//   8ms–3s, UMA POR TIER (starter→basic→pro) — a assinatura exata que o
//   comentário do PUSH #97 descreve como scanner de link.
//
// POR QUE A GUARDA NÃO PEGA: `isSpeculativeRequest()` só reconhece quem se
// ANUNCIA (`sec-purpose`, `purpose`, `x-moz`, `next-router-prefetch`). Outlook
// Safe Links, Proofpoint e Mimecast não anunciam nada — fazem um GET comum.
// `app/api/cron/send-recovery/route.ts` e `app/api/stripe/checkout/resume/route.ts`
// JÁ documentam isso por escrito ("isSpeculativeRequest() NÃO detecta scanner
// corporativo"); o que faltava não era o diagnóstico, era o número.
//
// CUSTO REAL: `checkout_attempted` (133 em 30d) é o denominador de entrada do
// funil, e 33 dele (25%) não são gente. O painel `/admin/funnel` já se protege
// (`checkoutActorKey` descarta evento sem ator), mas TODA consulta SQL avulsa
// de sprint conta `count(*)` e lê 133. Foi assim que duas sprints leram taxas
// de fechamento diferentes da mesma semana.
//
// ⚠️ POR QUE ISTO **NÃO** BLOQUEIA — a decisão mais importante deste bloco:
// `isLikelyBotUserAgent()` devolve `true` para user-agent VAZIO, e um proxy
// corporativo que remove o header transformaria um comprador real num 204
// silencioso. Numa página de campanha isso custa uma métrica; na caixa
// registradora custa a venda — e hoje é dia de TAAFT. Guardrail do fundador:
// nunca mexer no fluxo de pagamento sem QA do fluxo de pagamento. Então esta
// sprint só INSTALA O TERMÔMETRO: nenhum caminho de código existente muda,
// nenhum crédito e nenhum plano são tocados, a requisição segue exatamente o
// curso que seguia antes.
//
// `ua_absent` e `ua_match` são gravados SEPARADOS de propósito: eles são a
// prova que decide se algum dia dá para bloquear. Se em uma semana `ua_absent`
// vier junto com `payment_success`, está provado que UA vazio é comprador
// real e o bloqueio nunca pode incluir esse ramo.
async function recordBotSuspicion(req: NextRequest, selection: string): Promise<void> {
  const ua = req.headers.get('user-agent')
  if (!isLikelyBotUserAgent(ua)) return
  const trimmed = (ua ?? '').trim()
  await recordCheckoutEvent(
    'checkout_bot_suspected',
    null,
    {
      selection,
      // Dois ramos com remédios opostos, nunca somados num número só.
      signal: trimmed ? 'ua_match' : 'ua_absent',
      // UA truncado: é o que permite auditar falso positivo antes de bloquear.
      // Não é IP, não é e-mail, não é cookie — a linha que speculativeNoop
      // traça continua respeitada.
      ua: trimmed.slice(0, 120) || null,
      // Sem sessão E sem usuário é o que torna a linha invisível no funil;
      // gravado aqui para a leitura não precisar de um JOIN para saber disso.
      had_browser_session: Boolean(browserSessionIdFrom(req)),
    },
    browserSessionIdFrom(req),
  )
}

// ═══ KINEO-MOEDA-LOCAL-2026-09-09 — A REDE DE SEGURANÇA DA MOEDA ══════════
// Cartão emitido no Brasil numa sessão em USD morre na Stripe com
// "currency_not_supported" (conta brasileira). O evento checkout_payment_failed
// guarda card_country e a moeda; se esta pessoa já bateu nessa parede, a
// PRÓXIMA sessão nasce em BRL sem ela pedir nada. Leitura via service role
// (a tabela events é fechada para o cliente); qualquer erro devolve false e
// o caminho normal (IP/idioma) decide.
// KINEO-CHECKOUT-CLAREZA-1610 — o banco do relógio do WELCOME20 (chave de serviço, como os outros leitores de `events`
// desta rota). Sem chave = null = 'unknown' = a compra segue como antes do prazo existir.
function welcome20DeadlineDb(): Welcome20DeadlineDb | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  try {
    return createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) as unknown as Welcome20DeadlineDb
  } catch {
    return null
  }
}

async function priorBrazilianCardFailure(userId: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return false
  try {
    const admin = createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data } = await admin
      .from('events')
      .select('id')
      .eq('name', 'checkout_payment_failed')
      .eq('user_id', userId)
      .eq('metadata->>card_country', 'BR')
      .eq('metadata->>currency', 'usd')
      .limit(1)
    return Array.isArray(data) && data.length > 0
  } catch {
    return false
  }
}

// KINEO-CHECKOUT-TRIAGE-2026-07-25 — one click = at most one Stripe session.
// Subscriptions already had checkoutIdempotencyKeyFor(); the one-time SKUs
// (starter pack, $2.90 offer, credit top-ups) had NOTHING, and production shows
// one user producing 7 pack sessions in 2.8 s. Same 5-minute window: an
// identical purchase intent collapses onto one Session, a different SKU,
// currency, price or destination stays distinct.
function oneTimeIdempotencyKey(parts: Record<string, unknown>): string {
  const signature = JSON.stringify({
    version: 1,
    ...parts,
    window: Math.floor(Date.now() / (5 * 60 * 1000)),
  })
  return `kineo-onetime-v1:${createHash('sha256').update(signature).digest('hex')}`
}

// Turns one of OUR OWN English error strings into a stable snake_case reason
// code. Everything after the first ':' is dropped because that is where the
// raw Stripe message is interpolated — the reason code must never carry a
// customer id, an email or any payment detail.
function checkoutFailureReason(msg: string): string {
  return (msg.split(':')[0] ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'unknown'
}

// Push #273 — multi-currency support.
//   Starter: $2.90 / month  (USD)  |  R$14.90 / month  (BRL)  |  ₹249 / month  (INR)
//   Basic:   $4.90 / month  (USD)  |  R$24.90 / month  (BRL)  |  ₹399 / month  (INR)
//   Pro:     $9.90 / month  (USD)  |  R$49.90 / month  (BRL)  |  ₹799 / month  (INR)
// Currency is auto-detected from the visitor's IP country (Vercel header).
// Payment methods are automatic (Stripe chooses card / UPI / PIX / etc. per country).
// Hosted payment links (direct, no session needed):
//   Basic: https://buy.stripe.com/14A28reRf6jtcev48CgjC0r
//   Pro:   https://buy.stripe.com/00w9AT5gF8rBa6ndJcgjC0q
// KINEO-STRIPE-NAMES-2026-07-01 — checkout line-item names show "Kineo" (era ShortsForgeAI)
// KINEO-INTRO-MONTH-2026-07-13 — Starter/Studio ainda tinham copy+credits
// PRÉ-rebase ("50 Fast videos", 50/400) na TELA DE PAGAMENTO do Stripe — o
// comprador via uma promessa dobrada no momento mais sensível. O webhook
// nunca leu esses valores (usa a própria tabela 25/150/200), então era só
// copy/metadata — mas copy errada no checkout é trust-killer. Agora: 25/150/200.
// KINEO-PRICING-V3D-2026-07-26 — credits now come from TIER_CREDITS in
// lib/checkoutPricing.ts. They used to be typed out here AND in the webhook AND
// in lib/pricing.ts; the three copies drifted at every reprice. One source now.
const TIERS: Record<PlanTier, { name: string; description: string; credits: number }> = {
  starter: {
    name: 'Kineo — Starter',
    description: `${TIER_CREDITS.starter} credits / month — Fast videos (smart stock footage + AI voiceover), watermark-free`,
    credits: TIER_CREDITS.starter,
  },
  basic: {
    name: 'Kineo — Creator',
    description:
      `${TIER_CREDITS.basic} credits / month — ` +
      `${formatResultCount(videosForCredits(TIER_CREDITS.basic, 'cinematic_ai'), 'Seedance AI film')} or ` +
      `${formatResultCount(videosForCredits(TIER_CREDITS.basic, 'cinematic_h3'), 'MiniMax H3 film')}`,
    credits: TIER_CREDITS.basic,
  },
  pro: {
    name: 'Kineo — Studio',
    description: `${TIER_CREDITS.pro} credits / month — cinematic Kling engine at 1080p, priority render queue`,
    credits: TIER_CREDITS.pro,
  },
  // KINEO-AUTOPILOT-299-2026-07-26 — done-for-you. The daily Short is produced
  // and published by the cron (app/api/cron/autopilot-generate), engine clamped
  // server-side to fast/basic_ai. The credits are the customer's manual
  // headroom on top of that; the scheduled posts spend from the same balance.
  // KINEO-AUTOPILOT-LITE-2026-09-16 — o degrau semanal do mesmo robô.
  autopilot_lite: {
    name: 'Kineo — Autopilot Lite',
    description: `Done for you, weekly: one episode of your series published to your YouTube channel every week. Includes ${TIER_CREDITS.autopilot_lite} credits / month for videos you make yourself.`,
    credits: TIER_CREDITS.autopilot_lite,
  },
  autopilot: {
    name: 'Kineo — Autopilot',
    description: `Done for you: one Short published to your YouTube channel every day. Includes ${TIER_CREDITS.autopilot} credits / month for videos you make yourself.`,
    credits: TIER_CREDITS.autopilot,
  },
  // KINEO-BUSINESS-84-2026-10-09 — anúncios de produto para empresas, self-serve no Studio Ads. A promessa (N anúncios de 15 s) é DERIVADA
  // em lib/businessPlan.ts (créditos do plano ÷ nível Commercial), nunca digitada aqui.
  business: {
    name: 'Kineo — Business',
    description: `${BUSINESS_ADS_PROMISE} (Commercial level, Studio Ads). ${TIER_CREDITS.business} credits / month, commercial use.`,
    credits: TIER_CREDITS.business,
  },
}

// KINEO-AUTOPILOT-299-2026-07-26 — OPTIONAL Stripe Price override.
// IMPORTANT, because the task brief assumed otherwise: this repo has NO
// "existing env-var price pattern". Every line_item in this file — all four
// builders — is built from inline `price_data`. There is not one Stripe Price
// object id or price-id env var anywhere in the codebase. Autopilot therefore
// ships the same way (inline price_data, zero dashboard setup, works the moment
// this deploys), and STRIPE_PRICE_AUTOPILOT_USD exists only as an escape hatch
// for when someone wants Stripe-side reporting/entitlements on this SKU.
// USD only: a single Price object carries a single currency, and swapping in a
// USD price for a BRL visitor would silently charge them the wrong money.
const AUTOPILOT_PRICE_ID_RE = /^price_[A-Za-z0-9]+$/

// KINEO-BUSINESS-84-2026-10-09 — a troca de plano self-serve (/api/stripe/change-plan) só conhecia starter/basic/pro: estendê-la ao Business
// concederia ~440 créditos NA HORA contra uma proration cobrada só na fatura seguinte.
// KINEO-TROCA-BUSINESS-2026-10-10 — agora conhece: a subida cobra a diferença NA HORA e os créditos só entram com a
// fatura paga (lib/billing/trocaBusiness.ts). Quem assina pela Stripe e chega aqui (o /business linka o checkout) volta
// ao /pricing com o caminho da troca — "Switch to Business", sem cancelar. Assinatura pelo PayPal não tem troca
// self-serve (a rota responde paypal_subscription): para ela, o suporte segue sendo o caminho.
const BUSINESS_SWITCH_SELF_SERVE_MESSAGE =
  'You already have a Kineo subscription. To move it to Business, use "Switch to Business" in the Business section of the pricing page. Today you pay Business minus the unused part of your current plan, and a new month starts. No need to cancel.' // SUBIDA-MES-NOVO-2612
const BUSINESS_SWITCH_PAYPAL_MESSAGE =
  'Your Kineo subscription is billed through PayPal. To move it to Business, email support@usekineo.com and we switch it for you — no need to cancel.'
function autopilotPriceIdOverride(currency: Currency): string | null {
  if (currency !== 'usd') return null
  const raw = (process.env.STRIPE_PRICE_AUTOPILOT_USD || '').trim()
  if (!raw) return null
  if (!AUTOPILOT_PRICE_ID_RE.test(raw)) {
    console.warn('[stripe/checkout] STRIPE_PRICE_AUTOPILOT_USD is not a price_… id — ignoring, using inline price_data')
    return null
  }
  return raw
}

// Amounts in the smallest currency unit (cents / centavos / paise).
// INR: ₹249 = 24900 paise (Starter), ₹399 = 39900 paise (Basic), ₹799 = 79900 paise (Pro).
// Push #401 — new 2-plan pricing. Basic $12.90 (Seedance), Pro $38.90 (Kling).
// BRL ≈ USD×5.0, INR ≈ USD×81 (same ratios as the old plans). starter kept only
// for grandfathered Spark subscribers; not offered to new users.
// Push #404 — 3-tier pricing. Starter $11.90 (Fast), Creator $24.90 (Seedance),
// Studio $37.90 (Kling). BRL ≈ USD×5.0, INR ≈ USD×81.
// KINEO-PRICE-2026-07-06 — competitive repricing: Starter $11.90→$9.90,
// Creator $24.90→$19.90 (Studio unchanged). Margins recompute ≥45% (Seedance/Veo
// forced to 720p). BRL≈USD×5, INR≈USD×80.6 (same ratios as before).
// KINEO-PRICING-V3B-2026-07-10 — Creator monthly USD $19.90 → $24.90 (150
// credits, 1 Hollywood film/month included). BRL/INR and annual left as-is
// pending founder decision on the local-currency ladder. Existing subscribers
// are NOT affected (Stripe keeps the price on active subscriptions).
// #381 — Annual prices = 10× the monthly price (≈2 months free). Smallest unit.
// KINEO-PRICE-2026-07-06 — annual = 10× the new monthly (2 months free).
type Billing = 'monthly' | 'annual'

// KINEO-INTRO-MONTH-2026-07-13 — ROTA DE RECORRÊNCIA. O pack one-time $4.90
// era o beco sem saída do funil: quem pagava, comprava ISSO, gastava e sumia
// (5 pagantes, ~0 assinaturas). Agora os preços de entrada viram o 1º MÊS do
// plano de cima — mesmo "sim" barato, mas o default é recorrente:
//   $4.90 (ex-pack)   → 1º mês do Starter (renova $9.90)
//   $9.90 (ex-Starter)→ 1º mês do Creator (renova $24.90)
// Os valores por moeda REUSAM a escada existente (PACK_PRICES / TIER_PRICES),
// então o desconto fecha exato em USD/BRL/INR. Cupom Stripe amount_off,
// duration 'once' (só a 1ª fatura), criado IDEMPOTENTE em runtime por
// tier+moeda — zero setup manual no dashboard. Fail-safe: qualquer erro de
// cupom segue o checkout a preço cheio (nunca bloqueia venda).
// Anti-abuso: 1 intro por cliente — recusa se o customer já teve QUALQUER
// assinatura com metadata.intro='1' (cancelar/reassinar não repete o desconto).
// KINEO-REGIONAL-PRICING-2026-08-04 — O ID DO CUPOM PRECISA DA REGIÃO.
// Este id é a chave de idempotência do cupom na Stripe: se ele já existe, o
// `amount_off` gravado na criação é reusado e o parâmetro passado aqui é
// IGNORADO. Sem a região no id, `KINEO_INTRO_BASIC_USD` seria criado com
// amount_off=1500 pelo primeiro americano (2490−990) e depois reaplicado a
// todo comprador regional, cuja mensalidade é 1990 — primeira fatura de
// $4.90 em vez de $9.90, para sempre, sem erro nenhum no log. O sufixo
// _VALUE isola as duas escadas. O id da região padrão NÃO muda, de propósito:
// os cupons que já existem na conta Stripe continuam válidos.
async function ensureIntroCoupon(
  tier: IntroTier,
  currency: Currency,
  region: PriceRegion,
  amountOff: number,
): Promise<string | null> {
  // KINEO-PRICING-V6-2026-08-19 — o sufixo _VALUE saiu junto com a região.
  // Cupons antigos com esse sufixo continuam existindo no Stripe e não fazem
  // mal nenhum: ninguém mais pede por eles, e todo cupom de intro só nasce
  // quando introDiscountMinor() > 0 — que hoje é sempre 0, porque INTRO_PRICES
  // espelha TIER_PRICES. Ou seja, esta função inteira está dormente por
  // desenho, e é o desejado.
  void region
  const id = `KINEO_INTRO_${tier.toUpperCase()}_${currency.toUpperCase()}`
  try {
    await stripe.coupons.retrieve(id)
    return id
  } catch {
    try {
      await stripe.coupons.create({
        id,
        amount_off: amountOff,
        currency,
        duration: 'once',
        // KINEO-CHECKOUT-REDIRECT-2026-08-08 — `Coupon.name` DA STRIPE TEM
        // LIMITE DE 40 CARACTERES, e o nome antigo passava dele:
        //   "Kineo — first month intro (basic/USD/value)"  = 43
        //   "Kineo — first month intro (basic/USD/standard)" = 46
        // O log de produção de 07/08 19:27:09, no request que perdeu a venda:
        //   [stripe/checkout] intro coupon unavailable — full price:
        //   KINEO_INTRO_BASIC_USD_VALUE  Invalid string: Kine...lue);
        //   must be at most 40 characters   (param: 'name')
        // Como o `region` só entrou no id/nome em KINEO-REGIONAL-PRICING
        // (04/08), os cupons da região padrão JÁ EXISTIAM na conta Stripe e o
        // `retrieve` acima os encontrava — o estouro só atingia cupons AINDA
        // NÃO CRIADOS, ou seja, todos os `_VALUE`. Resultado: desde 04/08 todo
        // comprador da região `value` (África, Índia, Brasil, LatAm) via
        // "First month $9.90" no botão e recebia um checkout de $19.90, sem um
        // único erro visível. O usuário e934461f… é exatamente esse caso:
        // displayed_intro_price_minor 990, checkout_started intro_applied
        // false. Promessa de preço quebrada no pixel mais sensível do funil.
        // Nome curto (pior caso "Kineo intro starter/USD/standard" = 32) e
        // clamp defensivo para que a próxima mudança de rótulo não repita isto.
        name: `Kineo intro ${tier}/${currency.toUpperCase()}/${region}`.slice(0, 40),
      })
      return id
    } catch (createErr) {
      // Fail-safe de segunda ordem: `name` é PURAMENTE cosmético (aparece no
      // dashboard, nunca na fatura), então ele jamais pode ser o motivo de um
      // desconto prometido não ser aplicado. Se a criação falhar por causa
      // dele, cria o mesmo cupom sem nome antes de desistir.
      try {
        await stripe.coupons.create({ id, amount_off: amountOff, currency, duration: 'once' })
        return id
      } catch {
        /* cai no recheck de corrida abaixo */
      }
      // Corrida entre requests: outro request pode ter criado entre o retrieve
      // e o create. Confere de novo antes de desistir.
      try {
        await stripe.coupons.retrieve(id)
        return id
      } catch {
        console.warn('[stripe/checkout] intro coupon unavailable — full price:', id, createErr)
        return null
      }
    }
  }
}

// Map Vercel IP-country header → billing currency.
// Everyone not explicitly mapped gets USD.
// #473 — Starter Pack: a one-time, low-commitment entry point.
// Breaks first-purchase hesitation for users who won't commit to a monthly
// subscription — they make the (hardest) first payment, then upsell to a plan
// later. Credited by the webhook via metadata.pack_credits (currency-proof,
// see webhook Path A). No Stripe product needed — inline price_data.
const STARTER_PACK = {
  // KINEO-PACK-25-2026-07-06 — bumped 10→25 Fast Shorts for the same $4.90.
  // KINEO-PRICING-V3C-2026-07-10 — back to 10 credits. With Fast now costing
  // 1 credit for paying accounts, the pack reads as "10 videos for $4.90"
  // (25 was over-generous after the 2:1 rebase: 25 cr ≈ the $9.90 plan).
  // KINEO-PRICING-V3D-2026-07-26 — 10 → 30. 10 credits bought 10 Fast videos
  // and ZERO generative-AI videos (cheapest AI engine, Seedance, costs 20), so
  // the very first payment a customer ever made bought none of the thing the
  // homepage sells. 30 = 1 Seedance + 10 Fast. Worst-case COGS $2.84 against
  // $4.458 net → +$1.62 (36.3%). Grant lives in lib/checkoutPricing.ts.
  // KINEO-PASSE-AVULSO-2026-10-05 — passe avulso: US$ 4,99 / 35 cr = exatamente 1 filme Seedance 1.5 de 60 s.
  credits: PACK_CREDITS.starter,
  name: 'Kineo — Starter Pack',
  description: `One-time: ${PACK_CREDITS.starter} credits — one ${PACK_ADVERTISED_SECONDS.starter}-second Seedance film. No subscription.`,
}
// KINEO-VENDER-O-VIDEO-2026-08-21 — o USD deixa de ser literal aqui: a tela do
// paywall passou a mostrar este preco, e preco em tela e preco cobrado tem de
// sair da MESMA linha. CheckoutCurrency aceita somente `usd`; manter chaves
// históricas BRL/INR aqui contradizia o contrato e quebrava o typecheck.
const PACK_PRICES: Record<Currency, number> = { usd: PACK_PRICE_MINOR.usd }

// KINEO-OFFER290-2026-07-07 — first-purchase URGENCY offer. A NEW user in the
// first 24h after their 1st video sees "$4.90 → $2.90, expires in 24h" with a
// live countdown. Same mechanics as the Starter Pack (one-time, inline
// price_data, credited by the webhook via metadata.pack_credits) but a smaller
// 10-Fast-videos entry at a discounted $2.90 to break the very first payment.
// LIMITED to 1 per account (profiles.offer290_used + has_paid guards). Gated
// entirely behind OFFER_290_ENABLED — while that flag is false this SKU returns
// 410 and never creates a Stripe session.
// KINEO-PRICING-V3D-2026-07-26 — 10 → 20 credits, same $2.90. 20 is the exact
// cost of one Seedance render, so the cheapest thing we sell now buys one real
// AI video instead of none. Worst-case COGS $2.34 against $2.516 net →
// +$0.18 (7.0%). Thin, and deliberately so: this SKU exists to convert a first
// payment, not to earn. Anything above 20 goes negative at $2.90.
const STARTER290_PACK = {
  credits: PACK_CREDITS.starter290,
  // KINEO-AVULSO-290-2CHECKOUT-0111 — o nome na tela da Stripe dizia "(24h offer)": não há contagem nenhuma na saída de resgate.
  name: 'Kineo — One film, no subscription',
  // KINEO-PASSE-AVULSO-2026-10-05 — com o Seedance a 35 cr, 25 cr não compram mais o filme de 60 s: o SKU anuncia o de
  // 35 s (PACK_ADVERTISED_SECONDS.starter290 = 21 cr), que é o que o invariante (2) prova.
  description: `One-time payment: ${PACK_CREDITS.starter290} credits — one ${PACK_ADVERTISED_SECONDS.starter290}-second Seedance film. No subscription. Limited to 1 per account.`,
}
// KINEO-PASSE-AVULSO-2026-10-05 — lê a fonte única (o invariante de lib/checkoutPricing prova o mesmo número).
const PACK290_PRICES: Record<Currency, number> = { usd: PACK290_PRICE_MINOR.usd }

// ─── KINEO-PILOT-99-2026-07-26 — $99 / 7-day Autopilot pilot (one-time) ──────
// The paid filter in front of the $299 tier. One-time PAYMENT, not a
// subscription: nothing renews, nothing to cancel, and the upsell to $299 is
// therefore a decision to NOT interrupt a channel that is already posting.
// Fulfilled by webhook Path A (metadata.pack = 'autopilot_pilot'), which sets
// plan = 'autopilot_pilot' + profiles.plan_expires_at = now + 7 days.
const AUTOPILOT_PILOT_PACK = {
  credits: AUTOPILOT_PILOT_CREDITS,
  name: 'Kineo — Autopilot Pilot (7 days)',
  description:
    `One-time: we publish ${AUTOPILOT_PILOT_DAYS} Shorts to your YouTube channel, one per day, at the time you pick. ` +
    `Includes ${AUTOPILOT_PILOT_CREDITS} credits. No subscription — it ends after ${AUTOPILOT_PILOT_DAYS} days.`,
}

// Same escape hatch as STRIPE_PRICE_AUTOPILOT_USD, and the same USD-only
// restriction for the same reason: a Stripe Price object carries exactly one
// currency, so reusing a USD price for a BRL visitor charges the wrong money.
function autopilotPilotPriceIdOverride(currency: Currency): string | null {
  if (currency !== 'usd') return null
  const raw = (process.env.STRIPE_PRICE_AUTOPILOT_PILOT_USD || '').trim()
  if (!raw) return null
  if (!AUTOPILOT_PRICE_ID_RE.test(raw)) {
    console.warn('[stripe/checkout] STRIPE_PRICE_AUTOPILOT_PILOT_USD is not a price_… id — ignoring, using inline price_data')
    return null
  }
  return raw
}

// KINEO-TOPUP-2026-07-06 — AI credit top-ups for EXISTING subscribers who burn
// through their monthly AI credits before renewal. Sized SMALLER than a full
// plan so heavy users are nudged to upgrade instead of stacking packs. Credited
// by the webhook via metadata.pack_credits (same Path A as the Starter Pack).
// Gated to Creator+. Expire automatically at renewal (the webhook SETS the
// balance to the plan amount rather than adding to it).
//
// KINEO-PRICING-V3D-2026-07-26 — THE COMMENT THAT USED TO BE HERE WAS WRONG.
// It claimed these were "priced ABOVE the plan per-credit rate ($0.104/cr
// Creator)" and that "Seedance costs 40 cr/video". Both statements were true
// when written and both stopped being true at KINEO-PRICING-V3B (Creator went
// 240cr → 150cr, so its rate moved $0.10375 → $0.1660/cr) and at
// KINEO-REBASE-2026-07-10 (Seedance 40 → 20 cr). Nothing recomputed the
// top-ups, so the invariant silently inverted:
//     Creator  $24.90 / 150 = $0.1660 / cr
//     Studio   $37.90 / 200 = $0.1895 / cr   ← cheapest plan rate
//     topup40  $5.90  /  40 = $0.1475 / cr   ← 22% CHEAPER than Studio
//     topup120 $12.90 / 120 = $0.1075 / cr   ← 43% CHEAPER than Studio
// A Studio subscriber's cheapest source of credits was a top-up, which is the
// exact opposite of what a top-up is for. Grants corrected (prices unchanged,
// so no Stripe-side work and no existing subscription is touched):
//     topup40  $5.90  / 30 = $0.1967 / cr  (+3.8% vs Studio, +18.5% vs Creator)
//     topup120 $12.90 / 65 = $0.1985 / cr  (+4.8% vs Studio, +19.6% vs Creator)
// The invariant is now MACHINE-CHECKED in lib/checkoutPricing.ts
// (checkPricingInvariants) so the next reprice cannot silently break it again.
// The SKU ids stay topup40/topup120 — they are the ?pack= URL keys and are
// hard-coded in the Generate screen.
type TopupId = 'topup40' | 'topup120' | 'topup100' | 'topup300'
const CREDIT_TOPUPS: Record<TopupId, { credits: number; name: string; description: string; prices: Record<Currency, number> }> = {
  topup40:  { credits: TOPUP_CREDITS.topup40,  name: `Kineo — +${TOPUP_CREDITS.topup40} credits`, description: `One-time: ${TOPUP_CREDITS.topup40} credits (${describeSeedanceMix(TOPUP_CREDITS.topup40)}). No subscription.`, prices: TOPUP_PRICES.topup40 },
  topup120: { credits: TOPUP_CREDITS.topup120, name: `Kineo — +${TOPUP_CREDITS.topup120} credits`, description: `One-time: ${TOPUP_CREDITS.topup120} credits (${describeSeedanceMix(TOPUP_CREDITS.topup120)}). No subscription.`, prices: TOPUP_PRICES.topup120 },
  // KINEO-TOPUP100-2026-08-17 — o pacote-ancora (ver lib/checkoutPricing).
  topup100: { credits: TOPUP_CREDITS.topup100, name: `Kineo — +${TOPUP_CREDITS.topup100} credits`, description: `One-time: ${TOPUP_CREDITS.topup100} credits (${describeSeedanceMix(TOPUP_CREDITS.topup100)}). No subscription.`, prices: TOPUP_PRICES.topup100 },
  // KINEO-TOPUP300-2026-08-20 — o nome diz o FILME, não o crédito: é o único
  // pacote que compra o motor da vitrine, e é assim que ele se vende.
  topup300: { credits: TOPUP_CREDITS.topup300, name: `Kineo — ${formatResultCount(videosForCredits(TOPUP_CREDITS.topup300, 'cinematic_hollywood'), 'Kling 4.0 film')} (${TOPUP_CREDITS.topup300} credits)`, description: `One-time: ${TOPUP_CREDITS.topup300} credits — enough for ${formatResultCount(videosForCredits(TOPUP_CREDITS.topup300, 'cinematic_hollywood'), 'full Kling 3 film')}, our top cinematic engine. Best value per credit. No subscription.`, prices: TOPUP_PRICES.topup300 },
}

// KINEO-AVATAR-PACKS-RETIRED-2026-07-06 — the one-time "AI Avatar packs"
// (avatar1/avatar3/avatar10) sold the SEPARATE profiles.avatar_credits balance.
// Avatar generation now costs 120 UNIVERSAL video_credits, so those avatar
// credits are unspendable and the packs are retired. The AVATAR_PACKS map,
// STUDIO_AVATAR_DISCOUNT, and buildAvatarPackAndRedirect() are removed; the GET
// handler returns a clean 410 for ?pack=avatar1|avatar3|avatar10 instead of
// creating a Stripe session. Existing profiles.avatar_credits balances stay in
// the DB (just unsellable). Subscriptions, Starter Pack, and top-ups untouched.

// ─── Shared checkout-session builder ────────────────────────────────────────

// A film retry is a reference, not a copy of the incoming URL or Stripe's
// exception. Pricing verifies the owner and status again before showing it.
function filmCheckoutReturn(query: URLSearchParams, message?: string): string {
  const id = query.get('film_complete')
  const tier = query.get('tier')
  if (query.getAll('film_complete').length !== 1 || !id || !FILM_COMPLETE_UUID.test(id)) return '/film-complete'
  if (!filmCompletePaidTier(tier) || query.get('billing') !== 'monthly' ||
      query.get('intent_campaign') !== FILM_COMPLETE_CAMPAIGN || query.has('pack')) {
    return `/film-complete?intent=${id}&cancelled=1`
  }
  const selection = new URLSearchParams({ tier, billing: 'monthly', intent_campaign: FILM_COMPLETE_CAMPAIGN, film_complete: id })
  if (message && !message.startsWith('Payment session failed:')) {
    selection.set('checkout_error', message)
    return '/pricing?' + selection
  }
  const retry = new URLSearchParams(selection)
  if (query.get('door') === '2912') retry.set('door', '2912')
  const language = query.get('ui_lang')
  if (language && /^[a-z]{2}$/.test(language)) retry.set('ui_lang', language)
  const promo = query.get('promo')
  if (promo && /^[a-zA-Z0-9_-]{1,100}$/.test(promo)) retry.set('promo', promo)
  if (query.get('film_offer') === FILM_READY_CREATOR_VERSION) retry.set('film_offer', FILM_READY_CREATOR_VERSION)
  return buildCheckoutSetupFailureReturnHref('/api/stripe/checkout?' + retry) + '&' + selection
}

async function buildAndRedirect(
  req: NextRequest,
  // KINEO-AUTOPILOT-299-2026-07-26 — PlanTier, not Tier: 'autopilot' is a
  // subscription like any other here, it just has no annual SKU and no intro.
  tier: PlanTier,
  isGet: boolean,
  regraDoCredito: RegraDoCredito, // KINEO-CREDITO-POR-SEGUNDO-2612 — a conta de créditos que a página mostrou a quem comprou
  billing: Billing = 'monthly',
  promo?: string,
  // KINEO-INTRO-MONTH-2026-07-13 — ?intro=1 pede o desconto de 1º mês
  // (starter/basic, monthly only). Ignorado silenciosamente fora disso.
  intro = false,
): Promise<NextResponse> {
  // KINEO-AUTOPILOT-299-2026-07-26 — normalize before ANY of the metadata,
  // cancel_url or analytics strings are built, so a hand-edited
  // ?tier=autopilot&billing=annual&intro=1 URL cannot produce a session whose
  // metadata disagrees with what Stripe actually charges.
  if (tier === 'autopilot') {
    billing = 'monthly'
    intro = false
  }
  // KINEO-AUTOPILOT-LITE-2026-09-16 — mesma regra do Autopilot: mensal, sem intro.
  if (tier === 'autopilot_lite') {
    billing = 'monthly'
    intro = false
  }
  // KINEO-BUSINESS-84-2026-10-09 — Business: mensal, sem intro e SEM CUPOM. O ?promo= é descartado ANTES de qualquer metadado, evento ou
  // cancel_url (um link com WELCOME20 vira checkout a preço cheio, nunca erro nem desconto); o campo manual da Stripe
  // também fica desligado mais abaixo (planAcceptsPromotions).
  if (tier === 'business') {
    billing = 'monthly'
    intro = false
    promo = undefined
  }

  // Always return to the hostname the buyer actually used. The legacy env can
  // still point at shortsforgeai.vercel.app; trusting it adds an unnecessary
  // cross-domain hop and can drop auth/attribution cookies.
  const appUrl = req.nextUrl.origin
  // The four external checkout people observed after the 03/09 growth marker
  // all reached `checkout_started` as `standard` with no intent campaign. The
  // browser already sends the page that launched this navigation, so preserve
  // only a closed category here. Never store the raw Referer: it may contain a
  // prompt or other query-string data. This is event attribution only; it does
  // not enter Stripe Session parameters, pricing or idempotency.
  const checkoutReferer = req.headers.get('referer')
  const checkoutEntrySurface = classifyCheckoutEntrySurface(
    checkoutReferer,
    appUrl,
    req.nextUrl.searchParams.get('checkout_entry_surface'),
  )
  const browserSessionCookie = req.cookies.get('kineo_event_session_id')?.value ?? ''
  const browserSessionId = /^[A-Za-z0-9_-]{8,64}$/.test(browserSessionCookie)
    ? browserSessionCookie
    : null
  // KINEO-PACK-INTENT-2026-09-23 — helper compartilhado com buildPackAndRedirect.
  const intentCampaign = intentCampaignFrom(req)
  const mrrCampaign = mrrCampaignFrom(req)
  const intentCampaignParam = intentCampaign
    ? `&intent_campaign=${encodeURIComponent(intentCampaign)}`
    : ''

  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — every early return below used to be
  // silent: the buyer landed on /pricing with a banner and we had no event at
  // all. checkout_failed existed in the union since 2026-07-15 but was never
  // emitted, so "checkout_attempted 63 / checkout_started 15" could not be
  // explained. These two helpers now record the drop-off for EVERY exit path.
  // Mutable because the helpers are declared before we know the user or the
  // resolved price (TDZ), and are called from both sides.
  let failureUserId: string | null = null
  let failureContext: Record<string, unknown> = { tier, billing, intro_requested: intro }

  async function redirectError(msg: string) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...failureContext, stage: 'redirect', reason: checkoutFailureReason(msg) },
      browserSessionId ?? undefined,
    )
    if (req.nextUrl.searchParams.has('film_complete')) {
      return NextResponse.redirect(appUrl + filmCheckoutReturn(req.nextUrl.searchParams, msg))
    }
    return NextResponse.redirect(`${appUrl}/pricing?checkout_error=${encodeURIComponent(msg)}${intentCampaignParam}`)
  }
  async function jsonError(msg: string, status: number) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...failureContext, stage: 'json', status, reason: checkoutFailureReason(msg) },
      browserSessionId ?? undefined,
    )
    return NextResponse.json({ error: msg }, { status })
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('[stripe/checkout] STRIPE_SECRET_KEY is not set')
    return isGet
      ? redirectError('Payment service is not configured. Please contact support.')
      : jsonError('Payment service is not configured. Please contact support.', 500)
  }

  const country = req.headers.get('x-vercel-ip-country') ?? 'US'
  const currency: Currency = resolveCheckoutCurrency(country)
  // KINEO-REGIONAL-PRICING-2026-08-04 — a região sai do MESMO header do IP que
  // a moeda, resolvida no servidor. O navegador não manda região nem moeda em
  // lugar nenhum deste arquivo; se mandasse, o desconto regional viraria um
  // cupom universal editável no devtools. Só afeta starter/basic — pro,
  // autopilot, packs, top-ups e atacado leem tabelas sem região.
  const region: PriceRegion = resolvePriceRegion(country)
  // KINEO-OFERTA-3H-0411 — o ?promo=BF2026 de link antigo não é cupom nem atribuição: sai aqui, antes de a régua do convidado o ver como "pediu desconto".
  if (isBf2026PromoCode(promo)) promo = undefined
  const rawPromo = (promo ?? '').trim()
  // KINEO-CHECKOUT-CLAREZA-1610 — `let`: o prazo de 48 h vencido descarta o ?promo=WELCOME20 explícito (sessão a preço cheio).
  let requestedPromo: string | undefined = /^[A-Za-z0-9_-]{1,64}$/.test(rawPromo) ? rawPromo : undefined
  const privatePackPromo = isPrivatePackPromotion(rawPromo)
  let promisedPublicPromo: PromisedPublicPromoKind | null = promisedPublicPromoKind(requestedPromo, privatePackPromo) // KINEO-CHECKOUT-CLAREZA-1610: let
  // KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito nasce aqui, na hora em que o caixa abre, e viaja na sessão e na assinatura: vale o que a pessoa viu ao
  // abrir, mesmo que pague depois (regraNoCaixa, em startCheckout). Quem tem assinatura ativa é recusado mais abaixo, antes de existir sessão: toda sessão criada é
  // compra nova.
  const plan = { ...TIERS[tier], credits: creditosDoPlano(tier, regraDoCredito) }
  // #381 — annual vs monthly price + billing interval.
  // KINEO-AUTOPILOT-299-2026-07-26 — Autopilot is monthly-only (see the note on
  // ANNUAL_PRICES). ?billing=annual on autopilot silently degrades to monthly
  // rather than 500-ing: a buyer who edits the URL should still be able to buy.
  const isAnnual = billing === 'annual'
  // KINEO-OFERTA-3H-0411 — na Black Friday o anual já nasce no preço de boas-vindas, para todos (convidado inclusive). As 3 h da conta nova só se decidem
  // depois de ler a conta, mais abaixo (annualOffer). Por isso `let`: unitAmount é o preço de lista desta compra.
  const bfAnnualOpen = !privatePackPromo && bf2026CheckoutEligible({ tier, isAnnual })
  let unitAmount = isAnnual && tier !== 'autopilot' && tier !== 'autopilot_lite' && tier !== 'business' // KINEO-BUSINESS-84-2026-10-09
    ? annualEarlyOfferPriceMinor(getAnnualPrice(tier, currency, region), monthlyPriceMinor(tier, currency, region)) // KINEO-KIT-BF-VENDA-2010 — na janela (até 21/11), o MENOR entre o anual vigente e 10 × o mensal; hoje o vigente (30%) vence em todo plano = o mesmo valor; era: ? getAnnualPrice(tier, currency, region)
    : monthlyPriceMinor(tier, currency, region)
  if (bfAnnualOpen && (tier === 'starter' || tier === 'basic' || tier === 'pro')) unitAmount = ANNUAL_WELCOME_PRICES[tier].usd
  const interval: 'month' | 'year' = isAnnual ? 'year' : 'month'
  const checkoutValueContext = buildCheckoutValueContext({
    billing,
    credits: plan.credits,
    intentCampaign,
    tier,
    // KINEO-VENDER-3-2910 — a promo do Kling 4.0 aparece na página da Stripe onde a pessoa decide (só copy).
    kling4Promo: tier !== 'starter' && kling4PromoPolicyReason(kling4PromoPolicy()) === 'ok' && Date.now() < Date.parse(KLING4_PROMO_SIGNUP_CUTOFF), // KINEO-PROMO-CREATOR-2910: Creator para cima
    kling4Paid: KLING4_PAID_LIVE,
    regra: regraDoCredito, // KINEO-CREDITO-POR-SEGUNDO-2612
  })
  const returnToWatermark = req.nextUrl.searchParams.get('return') === 'wm'
  const checkoutRecovery = req.nextUrl.searchParams.get('recovery') === '1'
  const requestedPlanFitContext = verifyPlanFitCheckoutContext(req.nextUrl.searchParams, tier, currency, regraDoCredito)
  let planFitContext: VerifiedPlanFitCheckoutContext | null = null
  let checkoutOrigin = returnToWatermark ? 'post_video_clean_export' : 'standard'
  // ═══ KINEO-TRIAL-CARTAO-2026-08-20 — O TRIAL PASSA A PEDIR CARTÃO ════════
  // Decisão do fundador, e ela corrige um erro meu de raciocínio: eu vinha
  // defendendo trial mais generoso com base em "quem faz 4 vídeos converte
  // 24× mais". Ele apontou o furo — isso é CORRELAÇÃO. Pode ser simplesmente
  // que quem já ia comprar é quem faz 4 vídeos; dar crédito não transforma
  // curioso em cliente.
  //
  // O QUE MUDA DE VERDADE É DE QUE LADO A INÉRCIA TRABALHA:
  //   modelo antigo → a pessoa usa, o trial acaba, e para virar cliente ela
  //     precisa DECIDIR (abrir carteira, digitar cartão, escolher plano).
  //     Toda a fricção fica do lado de comprar. Resultado medido: 0,5%.
  //   modelo novo → ela dá o cartão ANTES, quando está empolgada, e vira
  //     cliente se NÃO fizer nada. A decisão difícil muda de lugar.
  // Mesmo produto, mesmo preço; o que muda é onde fica o atrito.
  //
  // ⚠️ ISTO SÓ É HONESTO SE FOR ÓBVIO. Trial que cobra sem a pessoa entender
  // vira contestação de cartão, e contestação em volume mata a conta Stripe —
  // seria trocar conversão por sobrevivência. Por isso, três regras que NÃO
  // podem ser afrouxadas por quem mexer aqui depois: (1) a data da primeira
  // cobrança e o valor aparecem antes do botão; (2) o Stripe manda o aviso
  // oficial 7 dias antes via customer.subscription.trial_will_end e nós
  // mandamos o nosso; (3) cancelar é um clique no painel da conta.
  // ⚠️ O TRIAL É EXCLUSIVO DO CREATOR, e a razão é do fundador: "se for o
  // Starter ele vai usar 80 créditos e vai poder comprar um plano mais
  // barato?". Está certo — seria incoerente em dois níveis:
  //   1. VALOR: o trial dá 80 créditos e o Starter dá 40. A pessoa
  //      experimentaria um serviço MELHOR do que o que vai pagar, e o
  //      primeiro mês real seria um downgrade. Decepção programada.
  //   2. MARGEM: o trial custa até $6,44 e o Starter líquido é $6,50. O
  //      primeiro mês fecharia em zero — pagaríamos para adquirir alguém
  //      que mal cobre o próprio custo de aquisição.
  // No Creator a conta fecha: 80cr de trial ≈ 90cr do plano (a pessoa testa
  // EXATAMENTE o que vai comprar) e $14,26 líquidos cobrem o trial com folga.
  // O gate é no SERVIDOR de propósito: link adulterado com ?trial=1&tier=
  // starter não fura. Starter e Studio seguem disponíveis para compra direta.
  const TRIAL_TIER = 'basic' as const
  // ⚠️ DESLIGADO EM 20/08, no mesmo dia em que foi construído — e o motivo é
  // um estudo, não um capricho. Levantamento dos cinco concorrentes diretos
  // (OpusClip, InVideo, Klap, Submagic, Pictory + Higgsfield) mostrou que
  // NENHUM cobra taxa de entrada, e que num universo de 65 ferramentas do
  // segmento apenas 5% pedem cartão. Três deles usam "No credit card
  // required" como frase de VENDA no botão. Com o $1, a Kineo seria a única da
  // categoria a cobrar antes do primeiro vídeo — e o nosso tráfego vem muito
  // de páginas de comparação, onde a pessoa olha lado a lado.
  // Pior: o diagnóstico já fechado desta casa é que o vazamento é PERCEPÇÃO DE
  // PREÇO. Pôr um evento de cobrança ANTES do momento em que a pessoa vê valor
  // agrava exatamente o problema que estamos tentando resolver.
  // O caminho escolhido no lugar (KINEO-TETO) copia o mecanismo do OpusClip:
  // entrega o produto inteiro, motor caro incluído, e cobra pela POSSE — marca
  // d'água no trial, download limpo só no plano.
  // O código fica INTEIRO e testado. Se em uma semana a marca d'água não mover
  // a conversão, vira `true` e o trial pago sobe em um deploy.
  // KINEO-TRIAL-1DOLAR-LIGADO-2026-09-07 — ordem do fundador as 16:10 BRT: "liga o
  // trial de 1 dolar". Medido em 30 dias: Creator e o plano MAIS clicado (63
  // pessoas no checkout) e o que MENOS converte (2 pagaram, 3%). O trial foi
  // desenhado exatamente para essa pessoa: ja disse "quero o Creator", nao
  // quer pagar $15 antes de ver. A nota de 20/08 dizia "se em uma semana a
  // marca d'agua nao mover a conversao, vira true" — 18 dias, 6 pagantes/30d.
  // KINEO-RESTAURACAO-2026-09-09 — o trial de $1 está DESLIGADO (fonte única).
  const CARD_TRIAL_ENABLED = CARD_TRIAL_LIVE
  let wantsTrial = CARD_TRIAL_ENABLED && req.nextUrl.searchParams.get('trial') === '1' && tier === TRIAL_TIER
  const TRIAL_DAYS = 7
  // ═══ KINEO-TRIAL-1DOLAR-2026-08-20 — O TRIAL É PAGO, E DE PROPÓSITO ══════
  // Decisão do fundador depois de eu modelar cinco desenhos lado a lado. O que
  // decidiu não foi a margem do trial, foi a QUALIDADE de quem entra:
  //   trial sem cartão .............. 0,5% viram clientes (nosso número real)
  //   trial grátis COM cartão ....... 40-50% (a inércia passa a jogar a favor)
  //   trial PAGO de $1 .............. 50-70% (a pessoa já se declarou compradora)
  // Digitar cartão é uma barreira; digitar cartão E VER A COBRANÇA PASSAR é
  // outra coisa. Quem não paga $1 nunca pagaria $15 — e hoje essa pessoa
  // consome $6,44 do nosso caixa em créditos de trial. É um dólar que
  // economiza seis.
  // E responde ao "quero assinante HOJE": o $1 entra no mesmo dia, não no dia
  // 8. Não paga as contas, mas é sinal em tempo real de que o funil vive.
  //
  // MECÂNICA (confirmada na doc do Stripe antes de escrever, não presumida):
  // um item AVULSO em `add_invoice_items` junto de `trial_period_days` gera
  // fatura IMEDIATA só do item avulso; a mensalidade continua começando ao
  // fim do trial. É o padrão "paid trial" suportado nativamente.
  const TRIAL_ENTRY_FEE_CENTS = 100
  let checkoutMetadata: Record<string, unknown> = {
    tier,
    billing,
    currency,
    // KINEO-REGIONAL-PRICING-2026-08-04 — sem isto, o funil não consegue
    // responder "o preço regional converteu?": duas assinaturas de $4.99 e
    // $9.90 do mesmo tier ficariam indistinguíveis nos eventos de checkout.
    price_region: region,
    intro_requested: intro,
    offer_requested: privatePackPromo ? 'kineo5_pack_upgrade' : null,
    return_to: returnToWatermark ? 'watermark_moment' : 'checkout_success',
    checkout_origin: checkoutOrigin,
    checkout_recovery: checkoutRecovery,
    intent_campaign: intentCampaign ?? null,
    ...(mrrCampaign ? { mrr_campaign: mrrCampaign } : {}),
    checkout_entry_surface: checkoutEntrySurface,
    checkout_entry_surface_version: CHECKOUT_ENTRY_SURFACE_VERSION,
    checkout_value_context: checkoutValueContext.version,
    checkout_value_variant: checkoutValueContext.variant,
    checkout_payment_guidance: CHECKOUT_PAYMENT_GUIDANCE_VERSION,
    checkout_value_output_count: checkoutValueContext.outputCount,
    checkout_visual_proof: CHECKOUT_VISUAL_PROOF.version,
    ...carimboDaRegra(regraDoCredito), // KINEO-CREDITO-POR-SEGUNDO-2612 — nos eventos do funil, para medir as duas regras
    // A public offer is a purchase contract, not a best-effort query hint.
    // Record only the closed category; never copy a raw promo parameter into
    // telemetry. `applied` is written only after Stripe's objects prove the
    // exact percentage, duration and scope promised by the live UI.
    ...publicPromoTruthMetadata(promisedPublicPromo, 'requested'),
  }
  // KINEO-OFERTA-3H-0411 — o carimbo da oferta da Black Friday: em todo evento desta compra, logada ou convidada.
  const bfAnnualStamp: Record<string, string> = bfAnnualOpen
    ? { annual_offer: 'black_friday_2026', annual_offer_ends_at: BF2026_ENDS_AT, promo_campaign: BF2026_CAMPAIGN, public_promo_source: BF2026_PROMO_SOURCE }
    : {}
  checkoutMetadata = { ...checkoutMetadata, ...bfAnnualStamp, ...siteNovoCheckoutMetadataFromRequest() }
  // ═══ KINEO-CLARITY-WELCOME20-2026-10-12 — os 20% da faixa do /pricing valem em QUALQUER porta ═══════════════════
  // A faixa anuncia "20% off your first month on Creator and Studio monthly plans" para todo visitante; só o botão do
  // cartão do /pricing levava o ?promo=WELCOME20. Agora, com o MESMO interruptor (WELCOME20_SITE_OFFER_LIVE), o Creator/
  // Studio mensal SEM nenhum outro desconto ganha o WELCOME20 aqui no servidor — logado ou convidado. Diferença de
  // propósito para o pedido explícito: o automático NÃO é uma promessa feita naquela tela, então se a Stripe não
  // confirmar o cupom a compra segue a preço cheio, sem erro (o explícito continua falhando fechado, como sempre).
  // `requestedPromo` fica intocado (cancel_url, generic promo block, recuperação): o automático vive em variáveis próprias.
  const welcome20AutoSkip = welcome20AutoSkipReason({
    live: WELCOME20_SITE_OFFER_LIVE,
    tier,
    isAnnual,
    promoRequested: rawPromo.length > 0,
    wantsTrial,
    introDiscount: intro && !isAnnual && (tier === 'starter' || tier === 'basic') && introDiscountMinor(tier, currency, region) > 0,
    checkoutRecovery,
    affiliatePresent: Boolean(normalizeAffiliateCode(req.cookies.get('sf_aff')?.value))
      || Boolean(req.cookies.get('rewardful_referral')?.value?.trim()),
  })
  let autoWelcome20 = welcome20AutoSkip === null
  // Só o recorte da oferta ganha a chave (Starter/anual/Business/Autopilot ficam com a metadata de sempre).
  if ((tier === 'basic' || tier === 'pro') && !isAnnual) {
    checkoutMetadata.public_promo_auto = welcome20AutoSkip ?? 'eligible'
  }
  // From here on, a failure event carries the full purchase intent.
  failureContext = { ...checkoutMetadata }

  // A normalized cookie alone does not prove an active partner link.
  let affiliateOffer = await resolveAffiliateLinkOffer(
    req.cookies.get('sf_aff')?.value,
    req.cookies.get('sf_aff_click')?.value,
  )
  // KINEO-PARCEIRO-50-VENCE-20-2910 — o WELCOME20 pedido (modal/cartão de 20%) não pode tirar de quem veio por parceiro
  // os 50% do 1º mês. Caso real 28/10: link do Robert, Studio mensal, a sessão saiu com 20% e a pessoa abandonou.
  // O pedido sai de TODO o resto da rota (igual ao prazo vencido) e o bloco do parceiro aplica os 50%.
  const welcomeYieldedToPartner = partnerOfferBeatsWelcome({
    tier, isAnnual, affiliatePresent: affiliateOffer !== null,
    welcomeRequested: promisedPublicPromo === 'welcome_first_month_20',
    wantsTrial, checkoutRecovery,
  })
  if (welcomeYieldedToPartner) {
    promisedPublicPromo = null
    requestedPromo = undefined
    delete checkoutMetadata.public_promo_truth_version
    delete checkoutMetadata.public_promo_kind
    delete checkoutMetadata.public_promo_state
    checkoutMetadata.public_promo_auto = 'partner_beats_welcome20'
    failureContext = { ...checkoutMetadata }
  }
  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  failureUserId = user?.id ?? null
  await recordCheckoutEvent('checkout_attempted', user?.id ?? null, checkoutMetadata, browserSessionId ?? undefined)

  if (authError || !user) {
    // The saved film belongs to an account: never turn this opt-in into a guest purchase.
    if (req.nextUrl.searchParams.has('film_complete')) {
      if (!isGet) return jsonError('Sign in to continue this film.', 401)
      const redirect = `${req.nextUrl.pathname}${req.nextUrl.search}`
      return NextResponse.redirect(`${appUrl}/login?redirect=${encodeURIComponent(redirect)}`)
    }
    // ═══ KINEO-COMPRA-SEM-LOGIN-2026-10-06 — quem não tem conta paga primeiro ═══════════════════════════════════
    // Com GUEST_CHECKOUT_LIVE=false a régua devolve 'switch_off' sem olhar mais nada e TUDO abaixo segue byte a byte
    // como antes (mesmo evento, mesma metadata, mesmo redirect). Ligada, só a compra que não depende de saber QUEM
    // compra vira sessão de convidado; trial, Plan Fit, marca d'água, retomada, cupom e 1º mês voltam ao cadastro.
    const guestFallback = guestCheckoutFallbackReason({
      live: GUEST_CHECKOUT_LIVE,
      isGet,
      resumed: req.nextUrl.searchParams.get('resumed') === '1',
      wantsTrial,
      planFit: Boolean(requestedPlanFitContext),
      returnToWatermark,
      checkoutRecovery,
      promoRequested: rawPromo.length > 0 && !welcomeYieldedToPartner,
      // KINEO-CUPOM-CONVIDADO-2026-10-07 — o único cupom que pode nascer sem conta: a oferta de boas-vindas (WELCOME20, a
      // mesma promessa que promisedPublicPromoKind reconhece no caminho logado), e só com o interruptor ligado.
      welcomePromoLive: GUEST_WELCOME_PROMO_LIVE,
      welcomePromo: promisedPublicPromo === 'welcome_first_month_20',
      introDiscount: intro && !isAnnual && (tier === 'starter' || tier === 'basic') && introDiscountMinor(tier, currency, region) > 0,
      // KINEO-ADS-PARIDADE-3011: sem user-agent na decisão; robô e pessoa com o mesmo pedido seguem o mesmo caminho.
    })
    // NUNCA PIOR QUE HOJE: se a sessão de convidado não abrir (exceção, 4xx da Stripe, sessão sem URL), o visitante
    // segue para o caminho de hoje logo abaixo — o mesmo checkout_auth_required e o mesmo redirect ao cadastro.
    let guestFailure: { reason: GuestCheckoutFailureReason; detail: Record<string, unknown> } | null = null
    if (guestFallback === null) {
      failureContext = { ...checkoutMetadata, guest_checkout: true }
      try {
        const guest = await buildGuestSubscriptionAndRedirect(req, {
          appUrl,
          tier,
          billing,
          isAnnual,
          interval,
          unitAmount,
          currency,
          region,
          country,
          intro,
          intentCampaign: intentCampaign ?? null,
          mrrCampaign: mrrCampaign ?? null,
          browserSessionId,
          checkoutMetadata,
          checkoutValueContext,
          regraDoCredito, // KINEO-CREDITO-POR-SEGUNDO-2612
          // Só chega aqui com cupom quando a régua liberou a oferta de boas-vindas; sem cupom, null (a compra de sempre).
          // KINEO-CLARITY-WELCOME20-2026-10-12 — sem ?promo= nenhum, o Creator/Studio mensal leva o WELCOME20 automático
          // (auto: true = se a Stripe não confirmar, segue convidado a preço cheio em vez de voltar ao cadastro).
          affiliateOffer,
          annualOfferMetadata: bfAnnualOpen ? bfAnnualStamp : null, // KINEO-OFERTA-3H-0411
          welcomePromo: promisedPublicPromo && requestedPromo
            ? { kind: promisedPublicPromo, requestedCode: requestedPromo }
            : autoWelcome20 && GUEST_WELCOME_PROMO_LIVE
              ? { kind: 'welcome_first_month_20', requestedCode: WELCOME20_PROMOTION_CODE, auto: true }
              : null,
        })
        if (guest.ok) return guest.response
        guestFailure = guest.failure
      } catch (guestError) {
        guestFailure = { reason: 'guest_session_threw', detail: guestStripeErrorShape(guestError) }
      }
      failureContext = { ...checkoutMetadata }
    }
    if (GUEST_CHECKOUT_LIVE) {
      // O motivo de não ser convidado (régua ou falha) mora num evento próprio; o checkout_auth_required abaixo fica
      // com a mesma metadata de sempre.
      await recordCheckoutEvent(
        GUEST_CHECKOUT_EVENTS.fallback,
        null,
        { ...checkoutMetadata, guest_fallback: guestFailure?.reason ?? guestFallback, ...(guestFailure?.detail ?? {}) },
        browserSessionId ?? undefined,
      )
    }
    // JANEIRO 2027 — faltou o cupom, não a conta: criar uma conta não resolve. A pessoa volta aos planos, lê o porquê e tenta de novo.
    if (guestFailure?.reason === 'first_month_unavailable') {
      failureContext = { ...checkoutMetadata, guest_checkout: true, monthly_first_month_3h_failure: 'coupon_unavailable' }
      return isGet ? redirectError(JANUARY_2027_UNAVAILABLE_NOTICE) : jsonError(JANUARY_2027_UNAVAILABLE_NOTICE, 503)
    }
    await recordCheckoutEvent('checkout_auth_required', null, checkoutMetadata, browserSessionId ?? undefined)
    // KINEO-PAINEL-QUE-NAO-MENTE-2026-09-03 — era console.ERROR, e por isso
    // aparecia no painel da Vercel como falha de produção. Não é: o caso está
    // TRATADO logo abaixo — a pessoa é mandada para o cadastro carregando a URL
    // inteira da compra, com trava anti-loop. Ou seja, o comprador não perde a
    // intenção e ninguém precisa acordar por causa disto. Continuar gritando
    // "error" num caminho que funciona é o mesmo defeito do aviso de
    // depreciação: enche o painel e enterra o problema de verdade.
    console.warn('[stripe/checkout] sem sessão — redirecionando para cadastro com a compra preservada')
    // KINEO-CHECKOUT-RESUME-2026-07-07 — 7 buyers hit "Auth session missing" and
    // the old redirect (/signup?redirect=/pricing) silently DROPPED the purchase
    // intent (tier/billing/promo) — one user clicked 7× in 3s and gave up. Now we
    // send them to the create-account screen carrying the FULL checkout URL.
    // Google OAuth works for both new and returning users there, while the email
    // login link preserves the same query. `resumed=1`
    // is a loop guard: if a resumed request STILL has no session, show a visible
    // error on /pricing instead of bouncing login↔checkout forever.
    if (!isGet) return jsonError('You must be signed in to upgrade.', 401)
    if (req.nextUrl.searchParams.get('resumed') === '1') {
      return redirectError('We could not confirm your sign-in. Please sign in and try again.')
    }
    const resume = `${req.nextUrl.pathname}${req.nextUrl.search}${req.nextUrl.search ? '&' : '?'}resumed=1`
    return NextResponse.redirect(`${appUrl}/signup?reason=checkout&redirect=${encodeURIComponent(resume)}`)
  }

  // KINEO-CHECKOUT-PROFILE-RACE-2026-08-28 — production evidence, not a
  // hypothetical: a new buyer's profile was created, OAuth returned, and the
  // resumed checkout failed its profile read two seconds later. A second click
  // would work after the row settled, but the buyer had already been sent back
  // to pricing. Retry only this read, with a 2s total ceiling. Every ownership,
  // existing-subscription and customer check below remains unchanged.
  let filmCompleteIntent: FilmCompleteIntent | null = null
  const filmCompleteRequested = req.nextUrl.searchParams.get('film_complete')
  if (filmCompleteRequested !== null) {
    // KINEO-VERSAO-COMPLETA-STARTER-1111 — Starter ou Creator mensal (o preço continua do servidor; nada vem da URL além do plano).
    if (req.nextUrl.searchParams.getAll('film_complete').length !== 1 || !FILM_COMPLETE_UUID.test(filmCompleteRequested) || !filmCompletePaidTier(tier) || billing !== 'monthly' || intro || wantsTrial || intentCampaign !== FILM_COMPLETE_CAMPAIGN) {
      return jsonError('This saved film needs the Starter or Creator monthly checkout.', 400)
    }
    try {
      const filmDb = filmCompleteAdmin()
      filmCompleteIntent = filmDb ? await loadFilmCompleteIntent(filmDb, user.id, filmCompleteRequested) : null
    } catch { return NextResponse.redirect(`${appUrl}/film-complete?intent=${filmCompleteRequested}&cancelled=1`) }
    if (!filmCompleteIntent) return NextResponse.redirect(`${appUrl}/film-complete?intent=${filmCompleteRequested}&cancelled=1`)
    if (!canCheckoutFilm(filmCompleteIntent, user.id)) {
      return NextResponse.redirect(`${appUrl}/film-complete?intent=${filmCompleteRequested}`)
    }
  }
  const profileLookup = await readCheckoutProfileWithRetry(async () => {
    const result = await supabase
      .from('profiles')
      .select('email, stripe_customer_id, is_pro, plan, stripe_subscription_id, paypal_subscription_id, affiliate_id, video_credits, trial_credits_granted, trial_credits_used, has_paid, plan_expires_at')
      .eq('id', user.id)
      .single()
    return { data: result.data, error: result.error }
  })
  const { data: profile, error: profileError } = profileLookup
  // KINEO-TRIAL-1DOLAR-LIGADO-2026-09-07 — o trial de $1 e porta de ENTRADA:
  // quem ja pagou alguma vez (has_paid) cai no checkout normal do Creator.
  // Sem isto um assinante cancelado voltaria a $1 todo mes.
  if (wantsTrial && (profile as { has_paid?: boolean | null } | null)?.has_paid === true) {
    wantsTrial = false
    checkoutMetadata.card_trial_denied = 'has_paid'
  }
  if (wantsTrial) checkoutMetadata.card_trial = '1'
  checkoutMetadata.profile_lookup_attempts = profileLookup.attempts
  checkoutMetadata.profile_lookup_recovered = profileLookup.recovered
  failureContext = { ...checkoutMetadata }

  if (profileError && profileError.code !== 'PGRST116') {
    console.error('[stripe/checkout] Profile fetch error:', profileError.message, profileError.code)
    return isGet
      ? redirectError('We could not verify your account. Please try again in a moment.')
      : jsonError('We could not verify your account. Please try again in a moment.', 503)
  }
  if (!profile) {
    console.error('[stripe/checkout] Profile missing for authenticated user:', user.id)
    return isGet
      ? redirectError('Your account is still being prepared. Please refresh and try again.')
      : jsonError('Your account is still being prepared. Please refresh and try again.', 503)
  }
  // KINEO-COMPRA-APPLE-2312 — quem já assina pela Apple não abre uma segunda assinatura aqui. Pacote avulso tem as próprias portas e segue livre.
  if (await hasLiveAppleSubscription(user.id)) return isGet ? redirectError(APPLE_ALREADY_SUBSCRIBED) : jsonError(APPLE_ALREADY_SUBSCRIBED, 409)
  // Canonical first touch wins over a different browser cookie. Reuse this
  // resolution for commission ownership; never reassign to sell a discount.
  const customAffiliateId = await resolveCustomAffiliateBeforeSubscription(req, user, profile)
  affiliateOffer = await resolveAffiliateDisplayOffer(user.id, req.cookies.get('sf_aff')?.value, req.cookies.get('sf_aff_click')?.value)
  // KINEO-CLARITY-WELCOME20-2026-10-12 — conta já atribuída a um afiliado (first-touch permanente, sem o cookie neste
  // navegador) também fica fora do automático.
  if (autoWelcome20 && typeof profile.affiliate_id === 'string' && profile.affiliate_id.length > 0) {
    autoWelcome20 = false
    checkoutMetadata.public_promo_auto = 'affiliate'
    failureContext = { ...checkoutMetadata }
  }
  // KINEO-PARCEIRO-50-VENCE-20-2910 — os 20% saíram pelo parceiro e a leitura da conta não confirmou parceiro nenhum:
  // os 20% voltam pelo automático (nunca preço cheio para quem clicou numa oferta).
  if (welcomeYieldedToPartner && affiliateOffer === null) {
    autoWelcome20 = true
    checkoutMetadata.public_promo_auto = 'partner_offer_lost'
    failureContext = { ...checkoutMetadata }
  }
  // ═══ KINEO-CHECKOUT-CLAREZA-1610 — o prazo de 48 h do WELCOME20 é decidido AQUI, no servidor ═══════════════════════
  // A conta tem um relógio (lib/growth/welcome20Deadline.ts): começa na 1ª vez que ela vê a oferta e vence em 48 h.
  // Vencido: o automático não entra (preço cheio, sem erro). Um ?promo=WELCOME20 explícito (link velho, e-mail) NÃO recusa a
  // compra (recusar perde a venda — coordenação 16/10): o cupom é descartado e a sessão abre a PREÇO CHEIO, que a página da
  // Stripe mostra com clareza (public_promo_auto=deadline_expired_explicit); a resposta JSON leva o aviso para a tela.
  // Leitura que falha ('unknown'), relógio não começado ou ativo = a compra de sempre. O relógio só COMEÇA depois que a
  // sessão com -20% existe.
  let welcome20DeadlineStart = false
  let welcome20DeadlineNotice = false
  if (autoWelcome20 || promisedPublicPromo === 'welcome_first_month_20') {
    const deadlineDb = welcome20DeadlineDb()
    const deadline = deadlineDb ? await readWelcome20Deadline(deadlineDb, user.id, Date.now()) : WELCOME20_DEADLINE_UNKNOWN
    checkoutMetadata.welcome20_deadline = deadline.state
    const deadlineDecision = welcome20CheckoutDecision({
      state: deadline.state,
      requestedWelcome: promisedPublicPromo === 'welcome_first_month_20',
      autoWelcome: autoWelcome20,
    })
    if (deadlineDecision === 'drop_requested') {
      // O cupom sai de TODO o resto da rota: nem o bloco prometido (que falharia fechado) nem o genérico o aplicam.
      promisedPublicPromo = null
      requestedPromo = undefined
      delete checkoutMetadata.public_promo_truth_version
      delete checkoutMetadata.public_promo_kind
      delete checkoutMetadata.public_promo_state
      checkoutMetadata.public_promo_auto = 'deadline_expired_explicit'
      welcome20DeadlineNotice = true
    }
    if (deadlineDecision === 'block_auto') {
      autoWelcome20 = false
      checkoutMetadata.public_promo_auto = 'deadline_expired'
    }
    welcome20DeadlineStart = deadline.state === 'not_started'
    failureContext = { ...checkoutMetadata }
  }

  // KINEO-CHECKOUT-INTENT-2026-09-03 — a checkout sem filme nao e uma causa.
  // Pode ser desejo com roteiro pronto ou defeito de ativacao com o grant
  // intacto. Classifique usando contagens e sinais fechados; roteiro e prompt
  // nunca entram na telemetria. Falha de leitura nao bloqueia o caixa e vira
  // `unknown`, nunca um falso defeito.
  const intentSnapshot = await readCheckoutIntentSnapshot(user.id, browserSessionId, profile)
  checkoutMetadata = {
    ...checkoutMetadata,
    ...checkoutIntentMetadata(intentSnapshot),
  }
  failureContext = { ...checkoutMetadata }

  // A valid arithmetic payload is still only a request until the authenticated
  // owner proves this is their first completed delivery. This query reads at
  // most two ids and fails open for the sale but closed for attribution:
  // an unavailable history never blocks checkout and never claims Plan Fit.
  if (requestedPlanFitContext && !returnToWatermark) {
    const { data: completedRows, error: completedRowsError } = await supabase
      .from('videos')
      .select('id')
      .eq('user_id', user.id)
      .eq('status', 'completed')
      .limit(2)
    if (completedRowsError) {
      const message = 'We could not verify your Plan Fit yet. Please try again.'
      return isGet ? redirectError(message) : jsonError(message, 503)
    }
    if (
      completedRows?.length !== 1 ||
      completedRows[0]?.id !== requestedPlanFitContext.plan_fit_video_id
    ) {
      const message = 'This Plan Fit offer is no longer available. Refresh your videos and try again.'
      return isGet ? redirectError(message) : jsonError(message, 409)
    }
    planFitContext = requestedPlanFitContext
    checkoutOrigin = planFitContext.checkout_origin
    checkoutMetadata = {
      ...checkoutMetadata,
      ...planFitContext,
    }
    failureContext = { ...checkoutMetadata }
  }

  const originalCustomerId = profile.stripe_customer_id as string | null
  let customerId = originalCustomerId
  let linkedStripeCustomerId: string | null = null
  const subscriptionCandidates = new Map<string, Stripe.Subscription>()
  const hadLinkedProvider = Boolean(profile.paypal_subscription_id || profile.stripe_subscription_id)
  let stalePayPalSubscription = false
  let staleStripeSubscription = false
  let staleStripeCustomer = false

  const subscriptionPriority = (sub: Stripe.Subscription): number => {
    if (sub.status === 'active' || sub.status === 'trialing') return 0
    if (sub.status === 'past_due') return 1
    if (sub.status === 'paused') return 2
    if (sub.status === 'incomplete') return 3
    if (sub.status === 'unpaid') return 4
    return 5
  }
  const considerSubscription = (sub: Stripe.Subscription): void => {
    if (sub.status === 'canceled' || sub.status === 'incomplete_expired') return
    if (!subscriptionCandidates.has(sub.id)) subscriptionCandidates.set(sub.id, sub)
  }

  // Inspect every linked provider before mutating the profile. A stale linked
  // id must never downgrade a payer when another live subscription exists.
  if (profile.paypal_subscription_id) {
    const paypalSubscriptionId = String(profile.paypal_subscription_id)
    try {
      const paypalSubscription = await paypalFetch(`/v1/billing/subscriptions/${paypalSubscriptionId}`) as { status?: string } | null
      const paypalStatus = String(paypalSubscription?.status ?? '').toUpperCase()
      stalePayPalSubscription = paypalStatus === 'CANCELLED' || paypalStatus === 'EXPIRED'
      if (!stalePayPalSubscription) {
        if (tier === 'business') return redirectError(BUSINESS_SWITCH_PAYPAL_MESSAGE) // KINEO-BUSINESS-84-2026-10-09 · KINEO-TROCA-BUSINESS-2026-10-10: PayPal sem troca self-serve
        return redirectError('You already have a Kineo subscription. To change plans, use "Switch to" on the pricing page — no need to cancel.')
      }
    } catch (err) {
      console.error('[stripe/checkout] could not verify PayPal subscription; refusing duplicate checkout:', paypalSubscriptionId, err)
      return isGet
        ? redirectError('We could not verify your current subscription. Please try again or contact support.')
        : jsonError('We could not verify your current subscription. Please try again or contact support.', 503)
    }
  }

  if (profile.stripe_subscription_id) {
    const subId = String(profile.stripe_subscription_id)
    try {
      const sub = await stripe.subscriptions.retrieve(subId)
      const linkedSubscriptionOwnerId = sub.metadata?.supabase_user_id
      if (linkedSubscriptionOwnerId && linkedSubscriptionOwnerId !== user.id) {
        console.error('[stripe/checkout] linked Stripe subscription belongs to another user:', user.id, subId)
        return isGet
          ? redirectError('We could not verify your current subscription. Please contact support.')
          : jsonError('We could not verify your current subscription. Please contact support.', 409)
      }
      linkedStripeCustomerId = typeof sub.customer === 'string'
        ? sub.customer
        : sub.customer?.id ?? null
      staleStripeSubscription = sub.status === 'canceled' || sub.status === 'incomplete_expired'
      if (!staleStripeSubscription) {
        // Carry this into the common repair path. Returning here would block a
        // duplicate checkout but leave a mismatched Customer pointer (and stale
        // access state) unrepaired.
        considerSubscription(sub)
      } else {
        console.log('[stripe/checkout] terminal linked Stripe subscription found:', user.id, subId, sub.status)
      }
    } catch (err) {
      if (isStripeResourceMissing(err)) {
        staleStripeSubscription = true
        console.warn('[stripe/checkout] linked Stripe subscription no longer exists; auditing Customer:', user.id, subId)
      } else {
        console.error('[stripe/checkout] could not verify Stripe subscription; refusing duplicate checkout:', subId, err)
        return isGet
          ? redirectError('We could not verify your current subscription. Please try again or contact support.')
          : jsonError('We could not verify your current subscription. Please try again or contact support.', 503)
      }
    }
  }

  const customerIdsToAudit = Array.from(new Set(
    [customerId, linkedStripeCustomerId].filter((id): id is string => Boolean(id)),
  ))
  const validCustomerIds: string[] = []

  // A legacy profile can have a Customer pointer that differs from the
  // Customer attached to its linked subscription. Audit both before clearing
  // access so a live subscription on either Customer cannot be overlooked.
  // Customer ownership is checked before reusing it: a corrupted/malicious
  // profile pointer must never expose or charge another user's saved Customer.
  for (const auditCustomerId of customerIdsToAudit) {
    try {
      const stripeCustomer = await stripe.customers.retrieve(auditCustomerId)
      if ('deleted' in stripeCustomer && stripeCustomer.deleted) {
        if (auditCustomerId === originalCustomerId) staleStripeCustomer = true
        console.warn('[stripe/checkout] deleted Stripe Customer excluded after ownership audit:', user.id, auditCustomerId)
        continue
      }
      if (stripeCustomer.metadata?.supabase_user_id !== user.id) {
        console.error('[stripe/checkout] Stripe Customer ownership mismatch; refusing checkout:', user.id, auditCustomerId)
        return isGet
          ? redirectError('We could not verify your billing account. Please contact support.')
          : jsonError('We could not verify your billing account. Please contact support.', 409)
      }
      const subscriptions = await stripe.subscriptions.list({ customer: auditCustomerId, status: 'all', limit: 100 })
      validCustomerIds.push(auditCustomerId)
      for (const subscription of subscriptions.data) {
        const subscriptionOwnerId = subscription.metadata?.supabase_user_id
        if (subscriptionOwnerId && subscriptionOwnerId !== user.id) {
          console.error('[stripe/checkout] Customer contains subscription for another user; refusing checkout:', user.id, auditCustomerId, subscription.id)
          return isGet
            ? redirectError('We could not verify your current subscription. Please contact support.')
            : jsonError('We could not verify your current subscription. Please contact support.', 409)
        }
        considerSubscription(subscription)
      }
    } catch (err) {
      if (isMissingStripeCustomer(err)) {
        if (auditCustomerId === originalCustomerId) staleStripeCustomer = true
        console.warn('[stripe/checkout] Stripe Customer no longer exists; excluding it after the full audit:', user.id, auditCustomerId)
      } else {
        console.error('[stripe/checkout] could not audit Customer subscriptions; refusing duplicate checkout:', auditCustomerId, err)
        return isGet
          ? redirectError('We could not verify your current subscription. Please try again or contact support.')
          : jsonError('We could not verify your current subscription. Please try again or contact support.', 503)
      }
    }
  }

  const preferredCustomerId = customerId ?? linkedStripeCustomerId
  customerId = preferredCustomerId && validCustomerIds.includes(preferredCustomerId)
    ? preferredCustomerId
    : validCustomerIds[0] ?? null

  // Ending renewal leaves the already paid period intact, including abandoned card checkouts.
  const paidPayPalPeriod = stalePayPalSubscription && Date.parse(profile.plan_expires_at ?? '') > Date.now()
  if (paidPayPalPeriod && profile.plan === tier && (tier === 'starter' || tier === 'basic' || tier === 'pro')) {
    return redirectError(paidPlanMessage(tier, profile.plan_expires_at))
  }
  const existingCustomerSubscription = Array.from(subscriptionCandidates.values())
    .sort((a, b) => subscriptionPriority(a) - subscriptionPriority(b))[0] ?? null

  if (existingCustomerSubscription) {
    // KINEO-STRIPE-ATRASO-2026-09-28 — a Stripe cobra por 2 meses (8 tentativas) e past_due MANTÉM o acesso. O literal
    // active/trialing gravava plan='free'/is_pro=false em quem estava em atraso e só clicou num card de assinar. O
    // bloqueio da segunda assinatura abaixo é o mesmo; incomplete/unpaid/paused continuam virando free.
    const grantsAccess = stripeSubscriptionKeepsAccess(existingCustomerSubscription.status)
    const repair: Record<string, unknown> = {
      stripe_subscription_id: existingCustomerSubscription.id,
      is_pro: grantsAccess,
    }
    const subscriptionCustomerId = typeof existingCustomerSubscription.customer === 'string'
      ? existingCustomerSubscription.customer
      : existingCustomerSubscription.customer?.id ?? null
    if (subscriptionCustomerId) repair.stripe_customer_id = subscriptionCustomerId
    if (stalePayPalSubscription && !paidPayPalPeriod) repair.paypal_subscription_id = null
    const activeTier = existingCustomerSubscription.metadata?.tier
    // KINEO-AUTOPILOT-299-2026-07-26 — 'autopilot' added. Without it an
    // Autopilot subscriber whose profile needed repair would be written back
    // to plan='free' and instantly lose Autopilot entitlement.
    if (grantsAccess && (activeTier === 'starter' || activeTier === 'basic' || activeTier === 'pro' || activeTier === 'autopilot' || activeTier === 'autopilot_lite' || activeTier === 'business')) { // KINEO-BUSINESS-84-2026-10-09
      repair.plan = activeTier
    } else if (!grantsAccess) {
      repair.plan = 'free'
    }
    if (paidPayPalPeriod && !grantsAccess) {
      delete repair.plan
      delete repair.is_pro
    }
    const { error: repairError } = await supabase.from('profiles').update(repair).eq('id', user.id)
    if (repairError) {
      console.error('[stripe/checkout] active subscription profile repair failed:', user.id, repairError.message)
    }
    if (tier === 'business') { // KINEO-BUSINESS-84-2026-10-09
      console.warn('[stripe/checkout] non-terminal subscription found on Customer; Business switch goes through the self-serve change-plan:', user.id, existingCustomerSubscription.id, existingCustomerSubscription.status)
      return redirectError(BUSINESS_SWITCH_SELF_SERVE_MESSAGE) // KINEO-TROCA-BUSINESS-2026-10-10
    }
    console.warn('[stripe/checkout] non-terminal subscription found on Customer; duplicate checkout blocked:', user.id, existingCustomerSubscription.id, existingCustomerSubscription.status)
    return redirectError('You already have a Kineo subscription. To change plans, use "Switch to" on the pricing page — no need to cancel.')
  }

  // Provider-less Pro may be an admin grant or a legacy payment. Only linked
  // provider ids confirmed terminal/missing authorize a downgrade.
  if (profile.is_pro && !hadLinkedProvider) {
    return isGet
      ? redirectError('Your account already has paid access. Contact support before starting another subscription.')
      : jsonError('Your account already has paid access. Contact support before starting another subscription.', 409)
  }

  const staleProfilePatch: Record<string, unknown> = {}
  if (stalePayPalSubscription && !paidPayPalPeriod) staleProfilePatch.paypal_subscription_id = null
  if (staleStripeSubscription) staleProfilePatch.stripe_subscription_id = null
  if (staleStripeCustomer || (!originalCustomerId && customerId)) {
    staleProfilePatch.stripe_customer_id = customerId
  }
  if (hadLinkedProvider && !paidPayPalPeriod) {
    staleProfilePatch.is_pro = false
    staleProfilePatch.plan = 'free'
  }
  if (Object.keys(staleProfilePatch).length > 0) {
    const { error: staleUpdateError } = await supabase
      .from('profiles')
      .update(staleProfilePatch)
      .eq('id', user.id)
    if (staleUpdateError) {
      console.error('[stripe/checkout] confirmed-stale profile cleanup failed:', user.id, staleUpdateError.message)
      return isGet
        ? redirectError('We could not update your account. Please try again in a moment.')
        : jsonError('We could not update your account. Please try again in a moment.', 503)
    }
  }

  // KINEO-RECOVERY-2026-07-15 — never create a second recurring subscription
  // for an already-active customer. It causes duplicate billing and inflates
  // subscriber counts; credit top-ups remain available through their own route.
  // Only a provider-confirmed terminal state may clear a stale profile. A
  // temporary provider/API error must fail closed, never downgrade a payer.
  if (!customerId) {
    try {
      const customerKey = staleStripeCustomer && originalCustomerId
        ? `kineo-customer-recovery-v1:${user.id}:${createHash('sha256').update(originalCustomerId).digest('hex').slice(0, 20)}`
        : `kineo-customer-v1:${user.id}`
      const customer = await stripe.customers.create(
        {
          email: profile.email ?? user.email ?? '',
          metadata: { supabase_user_id: user.id },
        },
        // Two simultaneous first-checkout requests must converge on the same
        // Customer before the profile update has time to persist. A confirmed
        // deleted Customer gets a new deterministic recovery key.
        { idempotencyKey: customerKey },
      )
      customerId = customer.id
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id)
      if (updateError) {
        console.error('[stripe/checkout] Failed to persist customer ID:', updateError.message)
      }
    } catch (customerErr) {
      const msg = customerErr instanceof Error ? customerErr.message : String(customerErr)
      console.error('[stripe/checkout] Failed to create Stripe customer:', msg)
      return isGet
        ? redirectError('Failed to set up payment. Please try again.')
        : jsonError('Failed to set up payment. Please try again.', 500)
    }
  }

  // Push #273 — multi-currency (USD/BRL/INR).
  // Push #414 — CONVERSION FIX: removed the hard `payment_method_types: ['card']`
  // restriction. 48 abandoned checkouts vs 3 payers, mostly BRL/INR — card-only
  // blocks UPI (India), local wallets and Link. Omitting the field lets Stripe
  // show every dashboard-enabled method that supports subscriptions for the
  // buyer's currency/country (worst case: identical card-only behavior).
  // Credits are granted immediately at checkout completion (no trial).
  // KINEO-AUTOPILOT-299-2026-07-26 — the ONE place in this repo where a Stripe
  // Price object id can be used, and only if the operator opts in by setting
  // STRIPE_PRICE_AUTOPILOT_USD. Absent that env var (the default), Autopilot
  // uses inline price_data exactly like every other SKU here.
  // ═══ KINEO-MOEDA-LOCAL-2026-09-09 — DÓLAR NA VITRINE, REAL NO CAIXA ═══════
  // `currency`/`unitAmount` seguem sendo o preço de LISTA em USD (o que toda
  // tela mostra). A moeda em que a sessão NASCE é decidida aqui, uma vez, no
  // servidor: Brasil (IP, pt-BR, ou recusa anterior de cartão BR) paga em reais
  // pela tabela fixa aprovada pelo fundador; o resto do mundo, em dólar. Os
  // meios de pagamento seguem a moeda da sessão (a Stripe só mostra Pix/Boleto
  // em BRL), então um americano nunca vê Pix. O link privado do pack de $5 é
  // USD por construção (cupom em dólar).
  const settlement = resolveSettlementCurrency({
    ipCountry: country,
    acceptLanguage: req.headers.get('accept-language'),
    forced: privatePackPromo ? 'usd' : req.nextUrl.searchParams.get('currency'),
    priorBrazilianCardFailure: await priorBrazilianCardFailure(user.id),
  })
  const chargeCurrency = settlement.currency
  // ═══ KINEO-OFERTA-3H-0411 [fundador 04/11, "1A/5A"] — o anual de boas-vindas: decidido AQUI, com a conta verificada ═══════════════════════════════
  // A janela é user.created_at (getUser, no Supabase) + 3 h e has_paid desta conta: nada vem do navegador, nada reinicia. Na Black Friday vale para todos.
  // É preço inline, não cupom: a Stripe renova por este valor (a escolha do fundador) e renewalCreditsFor/annualRefillCredits dão o grant vigente.
  const annualOffer = resolveAnnualOffer({
    tier,
    isAnnual,
    signedIn: true,
    accountCreatedAt: user.created_at,
    hasPaid: (profile as { has_paid?: boolean | null }).has_paid,
    bfOpen: bfAnnualOpen,
    bfEndsAtMs: Date.parse(BF2026_ENDS_AT),
    nowMs: Date.now(),
    privatePromo: privatePackPromo,
  })
  if (annualOffer && (tier === 'starter' || tier === 'basic' || tier === 'pro')) unitAmount = ANNUAL_WELCOME_PRICES[tier].usd
  const chargeAmount = tier === 'autopilot'
    ? settlementAmountMinor(unitAmount, chargeCurrency)
    : planSettlementAmountMinor(tier, isAnnual ? 'annual' : 'monthly', chargeCurrency, unitAmount, annualOffer ? 'welcome' : 'regular')

  // ═══════════════════════════════════════════════════════════════════════
  // KINEO-PAGAR-SETTLEMENT-NO-FUNIL-2026-09-10 — o funil precisa saber em que
  // moeda a sessão NASCEU, não só qual preço a vitrine mostrou.
  // ═══════════════════════════════════════════════════════════════════════
  // MEDIDO EM 10/09: as 4 sessões criadas depois do deploy da moeda local não
  // têm `settlement_currency` em `events` — 0 de 4. O campo existe apenas na
  // metadata da SESSÃO da Stripe (linha ~1553), que o funil não lê.
  //
  // O dano é pior do que uma ausência, porque o nome `currency` já está
  // ocupado e significa COISAS DIFERENTES em três eventos do mesmo funil:
  //   · checkout_started        → `currency` = preço de LISTA (sempre 'usd')
  //   · checkout_session_expired → `currency` = moeda REAL da Stripe
  //   · payment_success          → `currency` = moeda REAL da Stripe
  // Prova: a sessão cs_live_b1mHUNPE… (10/09 00:31) gravou
  // `checkout_started.currency = 'usd'` e fechou em `payment_success.currency
  // = 'brl'`, 4990. Quem cruzar os dois lê uma troca de moeda que nunca houve.
  //
  // Os caminhos de PACK já carimbam settlement_currency/charge_amount desde o
  // deploy da moeda (skuContext). Só o caminho de ASSINATURA — o único que faz
  // MRR — ficou cego. Esta é a metade que faltou.
  //
  // `checkout_attempted` NÃO recebe estes campos de propósito: ele é emitido
  // na linha ~1093, antes de `resolveSettlementCurrency`, que depende de uma
  // leitura de banco (priorBrazilianCardFailure). Carimbar lá exigiria mover a
  // resolução para antes da autenticação — outra mudança, não instrumentação.
  checkoutMetadata = {
    ...checkoutMetadata,
    settlement_currency: chargeCurrency,
    settlement_reason: settlement.reason,
    settlement_amount_minor: chargeAmount,
    list_price_usd_minor: unitAmount,
  }
  failureContext = { ...checkoutMetadata }

  // ═══ KINEO-FILME-NO-STRIPE-0912 [dono 09/12 17:45: "fluxo ruim no pagamento"] — o filme dela na página do Stripe ═══════════════════
  // 30 abriram o Stripe em 14 dias, 2 pagaram, os 2 com filme pronto; a página só mostrava o raio genérico. Quem tem filme concluído vê
  // a miniatura DESSE filme e 'Keep making films like "<título>"'. Lê as 5 linhas concluídas mais novas da própria conta (RLS, cliente
  // da sessão), no máximo 1,5 s; falha, demora ou miniatura fora do nosso Storage público = item igual ao de hoje. Preço não muda.
  // When completing a particular film, use only its title and cover, even when
  // a later film in this account has a better thumbnail. Never trust a URL title.
  const doorFilm = filmCompleteIntent && req.nextUrl.searchParams.get('door') === '2912' && portaDoFilmeAtiva(contaDaCasaExata(user.email))
    ? await portaStripeFilm(supabase, user.id, filmCompleteIntent.sourceVideoId, req.nextUrl.searchParams.get('ui_lang'), process.env.NEXT_PUBLIC_SUPABASE_URL)
    : null
  const checkoutFilmProof: CheckoutFilmProof0912 | null = doorFilm ? doorFilm.proof : await Promise.race([
    Promise.resolve(
      supabase
        .from('videos')
        .select('title, topic, thumbnail_url, thumb_url')
        .eq('user_id', user.id)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(5),
    ).then(({ data, error }) => (error ? null : resolveCheckoutFilmProof0912(data, process.env.NEXT_PUBLIC_SUPABASE_URL))),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
  ]).catch(() => null)
  checkoutMetadata = { ...checkoutMetadata, checkout_film_proof: checkoutFilmProof ? checkoutFilmProof.version : 'none' }
  failureContext = { ...checkoutMetadata }

  const autopilotPriceId = tier === 'autopilot' && chargeCurrency === 'usd' ? autopilotPriceIdOverride(currency) : null
  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = autopilotPriceId
    ? { price: autopilotPriceId, quantity: 1 }
    : {
        price_data: {
          currency: chargeCurrency,
          product_data: {
            name: isAnnual ? `${plan.name} (Annual)` : plan.name,
            description: withCheckoutPaymentGuidance(filmProofDescription0912(checkoutFilmProof, // KINEO-FILME-NO-STRIPE-0912 — o filme dela na frente
              planFitContext?.plan_fit_selected_tier_matches === '1'
                ? `${checkoutValueContext.lineItemDescription ?? plan.description} · Covers your ${planFitContext.plan_fit_monthly_videos} video${planFitContext.plan_fit_monthly_videos === '1' ? '' : 's'}/month plan`
                : checkoutValueContext.lineItemDescription ?? annualLineItemDescription({ billing, tier, credits: plan.credits, kling4Paid: KLING4_PAID_LIVE, regra: regraDoCredito }) ?? plan.description, // KINEO-VALOR-NO-CHECKOUT-3110
            )),
            // Stripe's hosted Checkout shows this beside the line item. KINEO-FILME-NO-STRIPE-0912: when the buyer has a
            // completed film, it is THEIR OWN film's thumbnail, shown only to them, from our public renders bucket (never a
            // signed URL, never a vendor host). Without one, the public Kineo-owned icon as before.
            images: checkoutLineItemImages0912(checkoutFilmProof, CHECKOUT_VISUAL_PROOF.imageUrl),
          },
          unit_amount: chargeAmount,
          recurring: { interval },
        },
        quantity: 1,
      }

  // ═══ KINEO-TAXA-ENTRADA-LINE-ITEM-2026-09-09 — O DÓLAR PRECISA SER COBRÁVEL
  // A taxa de entrada nasceu (20/08) em `subscription_data.add_invoice_items`.
  // Esse parâmetro NÃO existe em `Checkout.SessionCreateParams.SubscriptionData`
  // — ele é de Invoices/Subscriptions. A Stripe respondia `Received unknown
  // parameter` e TODO clique na porta de $1 morria em "Payment session failed".
  // Medido em 09/09: 1 clique na história da porta, 1 falha, 0 sessões criadas.
  // O `tsc` nunca viu porque o campo entrava por spread condicional, e spread
  // não sofre excess property check.
  //
  // O caminho vivo é `line_items`: em `mode: 'subscription'`, um item AVULSO
  // (price_data SEM `recurring`) ao lado do recorrente entra na primeira
  // fatura, que é emitida no ato do checkout mesmo com trial — a mensalidade
  // continua começando ao fim dos 7 dias. É o padrão "paid trial".
  const trialEntryFeeItem: Stripe.Checkout.SessionCreateParams.LineItem = {
    price_data: {
      currency: chargeCurrency,
      product_data: { name: `Kineo — ${TRIAL_DAYS}-day trial access` },
      unit_amount: settlementAmountMinor(TRIAL_ENTRY_FEE_CENTS, chargeCurrency),
    },
    quantity: 1,
  }

  const planFitRetryParam = planFitContext
    ? `&${planFitRetrySearchParams(planFitContext)}`
    : ''

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    customer: customerId,
    line_items: wantsTrial && !isAnnual ? [lineItem, trialEntryFeeItem] : [lineItem],
    mode: 'subscription',
    after_expiration: {
      recovery: { enabled: true },
    },
    // KINEO-CHECKOUT-VALUE-CONTEXT-2026-08-29 — production measured 15 people
    // reaching Stripe after an offer click and zero completing payment. The
    // old line repeated the guarantee but did not say when credits arrive or
    // translate the residual-balance Seedance intent into an output count.
    // The policy changes only display copy; price, grant and entitlement stay
    // server-authoritative. `custom_text` and `line_items` are both included in
    // the idempotency signature below because Stripe rejects one key reused
    // with different parameters.
    custom_text: {
      submit: {
        message: checkoutValueContext.submitMessage,
      },
    },
    success_url: buildSubscriptionCheckoutSuccessUrl({
      adsSampleOrder: req.nextUrl.searchParams.get('ads_sample_order'),
      appUrl,
      tier,
      currency: chargeCurrency,
      amount: chargeAmount,
    }),
    // KINEO-OBJECTION-HANDLER-2026-08-04 — `region` passa a viajar no
    // cancel_url. A página de cancelamento mostra preço, e desde
    // KINEO-REGIONAL-PRICING-2026-08-04 o preço de um mesmo tier+moeda depende
    // da REGIÃO: sem este parâmetro, o comprador brasileiro que desiste do
    // Starter a R$24,90 aterrissa numa tela que promete R$49,90 e a única
    // superfície de recuperação que temos passa a trabalhar CONTRA a venda.
    // Preserve only the trial accepted by the server, including on cancellation.
    cancel_url: `${appUrl}/checkout/cancelled?tier=${tier}&billing=${billing}&currency=${currency}&settle=${chargeCurrency}&region=${region}${wantsTrial && !isAnnual ? '&trial=1' : ''}${intro ? '&intro=1' : ''}${requestedPromo ? `&promo=${encodeURIComponent(requestedPromo)}` : ''}${returnToWatermark ? '&return=wm' : ''}${intentCampaignParam}${planFitRetryParam}`,
    metadata: {
      supabase_user_id: user.id,
      tier,
      billing,
      // KINEO-MOEDA-LOCAL-2026-09-09 — em que moeda esta sessão nasceu, por quê,
      // e qual era o preço de lista em dólar (auditoria de receita por país).
      settlement_currency: chargeCurrency,
      settlement_reason: settlement.reason,
      list_price_usd_minor: String(unitAmount),
      // KINEO-TRIAL-1DOLAR-LIGADO-2026-09-07 — com o item de $1 a sessao fecha
      // como 'paid' (nao 'no_payment_required'); o webhook precisa deste
      // carimbo para conceder TRIAL_GRANT_CREDITS em vez do mes cheio.
      ...(wantsTrial && !isAnnual ? { card_trial: '1', trial_days: String(TRIAL_DAYS) } : {}),
      // KINEO-REGIONAL-PRICING-2026-08-04 — a região viaja na metadata da
      // sessão E da assinatura. Sem isso, a fatura de renovação de um
      // assinante regional é indistinguível de um desconto aplicado por
      // engano quando alguém for auditar a receita meses depois.
      price_region: region,
      plan_credits: String(plan.credits),
      ...carimboDaRegra(regraDoCredito), // KINEO-CREDITO-POR-SEGUNDO-2612 — o webhook concede e grava na conta por aqui
      // ═══════════════════════════════════════════════════════════════════
      // KINEO-PAIS-DA-PAREDE-2026-08-17 — O PAÍS TEM DE VIAJAR NA METADATA.
      // ═══════════════════════════════════════════════════════════════════
      // O evento `checkout_session_expired` (KINEO-PAREDE-CHECKOUT-2026-08-16)
      // nasceu para responder "quem está morrendo na parede do checkout, e de
      // onde?". Ele lê o país em `session.customer_details.address.country` —
      // que a Stripe só preenche quando a pessoa DIGITA o endereço. Como a
      // parede é exatamente o lugar onde ninguém digita nada, o campo veio
      // **null nas 10 primeiras leituras** (17/08, 04:10Z–14:10Z): o
      // instrumento construído para responder a pergunta não a responde.
      //
      // Nós JÁ sabemos o país no instante da criação — é o mesmo
      // `x-vercel-ip-country` que resolve a moeda e a região logo acima.
      // Carimbado aqui, ele sobrevive à expiração (a metadata da sessão volta
      // inteira no `checkout.session.expired`) e passa a existir para o
      // caso que importa: a hipótese da Índia (27 das 84 pessoas da parede
      // são INR e o histórico de `payment_success` é 100% USD).
      //
      // ⚠️ DE PROPÓSITO FORA DA `checkoutIdempotencyKeyFor`: a assinatura de
      // idempotência já contém `user_id` e `currency`, então duas pessoas
      // nunca compartilham chave e a mesma pessoa não troca de país dentro da
      // janela de 5 minutos. Incluir o campo ali invalidaria todas as chaves
      // em voo no deploy sem comprar nada.
      //
      // ⚠️ É O PAÍS DO IP, NÃO O DO CARTÃO. Uma VPN mente; o do cartão só
      // existe depois do pagamento (e aí a venda já aconteceu). Para a
      // pergunta "quem chega e não paga", o IP é a única fonte que existe
      // ANTES da parede — mas quem for decidir algo grande com isto lê
      // `payment_status` junto.
      ip_country: country,
      checkout_origin: checkoutOrigin,
      checkout_recovery: checkoutRecovery ? '1' : '0',
      checkout_value_context: checkoutValueContext.version,
      checkout_value_variant: checkoutValueContext.variant,
      checkout_payment_guidance: CHECKOUT_PAYMENT_GUIDANCE_VERSION,
      checkout_visual_proof: CHECKOUT_VISUAL_PROOF.version,
      checkout_film_proof: checkoutFilmProof ? checkoutFilmProof.version : 'none', // KINEO-FILME-NO-STRIPE-0912
      ...(checkoutValueContext.outputCount !== null
        ? { checkout_value_output_count: String(checkoutValueContext.outputCount) }
        : {}),
      ...(intentCampaign ? { intent_campaign: intentCampaign } : {}),
      ...(mrrCampaign ? { mrr_campaign: mrrCampaign } : {}),
      ...(planFitContext ?? {}),
    },
    subscription_data: {
      // KINEO-TRIAL-CARTAO-2026-08-20 — 7 dias grátis com cartão em mãos. O
      // webhook JÁ sabia lidar com isto (o ramo `no_payment_required` em
      // checkout.session.completed existe desde o trial de 3 dias que nunca
      // foi ligado) — aqui a assinatura finalmente nasce em trial.
      // `missing_payment_method: 'cancel'` é deliberado: se o cartão falhar no
      // dia da cobrança, a assinatura CANCELA em vez de ficar pendurada com o
      // cliente usando de graça e nós pagando fornecedor.
      ...(wantsTrial && !isAnnual
        ? {
            trial_period_days: TRIAL_DAYS,
            trial_settings: { end_behavior: { missing_payment_method: 'cancel' as const } },
            // A taxa de entrada de $1 MUDOU DE LUGAR em 09/09: virou um
            // line_item avulso lá em cima (KINEO-TAXA-ENTRADA-LINE-ITEM).
            // Aqui ela era um parâmetro que a Checkout Session não aceita, e
            // derrubava 100% dos cliques da porta.
          }
        : {}),
      metadata: {
        supabase_user_id: user.id,
        tier,
        price_region: region,
        plan_credits: String(plan.credits),
        ...carimboDaRegra(regraDoCredito), // KINEO-CREDITO-POR-SEGUNDO-2612 — a renovação, a recarga do anual e a troca de plano leem daqui
        checkout_origin: checkoutOrigin,
        checkout_recovery: checkoutRecovery ? '1' : '0',
        checkout_value_context: checkoutValueContext.version,
        checkout_value_variant: checkoutValueContext.variant,
        checkout_payment_guidance: CHECKOUT_PAYMENT_GUIDANCE_VERSION,
        checkout_visual_proof: CHECKOUT_VISUAL_PROOF.version,
        checkout_film_proof: checkoutFilmProof ? checkoutFilmProof.version : 'none', // KINEO-FILME-NO-STRIPE-0912
        ...(checkoutValueContext.outputCount !== null
          ? { checkout_value_output_count: String(checkoutValueContext.outputCount) }
          : {}),
        ...(wantsTrial && !isAnnual ? { card_trial: '1', trial_days: String(TRIAL_DAYS) } : {}),
        ...(intentCampaign ? { intent_campaign: intentCampaign } : {}),
        ...(mrrCampaign ? { mrr_campaign: mrrCampaign } : {}),
        ...(planFitContext ?? {}),
      },
    },
    // Cartão é obrigatório mesmo sem cobrança agora — é o ponto do modelo.
    ...(wantsTrial && !isAnnual ? { payment_method_collection: 'always' as const } : {}),
  }

  let discountApplied = false
  let promisedPublicPromoVerified = false

  // KINEO-PROMO-BEATS-INTRO-2026-08-04 — PRECEDÊNCIA CORRIGIDA.
  // O comentário abaixo ("o intro vence o ?promo=") nasceu em 13/07, quando
  // todo promo em circulação valia 20% de UM mês. Deixou de ser verdade: o
  // COMEBACK50 (Ordem I) é 50% por TRÊS meses, e o /pricing anexa `intro=1`
  // SOZINHO em todo clique monthly de starter/basic (PricingClient.tsx:273).
  // Resultado sem esta trava: a pessoa lê "50% off" no e-mail, clica, o intro
  // aplica primeiro, `discountApplied` fica true e o bloco do promo é PULADO
  // com um console.warn que ninguém lê. Nenhum erro aparece — só uma promessa
  // quebrada na fatura. Agora o promo só perde para o intro se NÃO existir /
  // não estiver ativo na Stripe; o lookup é reaproveitado mais abaixo para não
  // gastar uma segunda chamada de API.
  let resolvedPromo: Awaited<ReturnType<typeof stripe.promotionCodes.list>>['data'][number] | null = null
  // KINEO-FIRST50-2026-08-18 — trava do gate abaixo: quando true, o bloco de
  // aplicação de promo mais abaixo é PULADO (só setar resolvedPromo=null não
  // bastaria — aquele bloco re-consulta a Stripe e reaplicaria o código).
  let promoBlocked = false
  if (requestedPromo && !privatePackPromo) {
    try {
      const pre = await stripe.promotionCodes.list({ code: requestedPromo, active: true, limit: 1 })
      resolvedPromo = pre.data[0] ?? null
    } catch (preErr) {
      // Falha de rede não pode custar a venda: sem resolução, o intro segue
      // valendo e o bloco de promo mais abaixo tenta de novo.
      console.warn('[stripe/checkout] promo pre-check failed, intro keeps priority:', preErr)
    }
  }

  // KINEO-FIRST50-2026-08-18 — autorização do fundador (18/08): promo público
  // FIRST50 = 50% SÓ NA 1ª FATURA (irmão de 1 mês do COMEBACK50, que é 3
  // meses). AUTO-PROVISIONADO no padrão ensureIntroCoupon: o servidor cria o
  // cupom e o promotion code na Stripe na primeira vez que um link ?promo=
  // FIRST50 é usado — zero setup manual no dashboard, impossível prometer
  // desconto que não existe. percent_off vale igual em USD/BRL/INR (sem id por
  // moeda, ao contrário do amount_off do intro). Fail-safe herdado: qualquer
  // erro aqui segue o checkout a preço cheio, nunca bloqueia a venda.
  // GATE EM CÓDIGO (mesma regra do COMEBACK50, Ordem I): só Creator/Studio
  // mensal — NUNCA Starter (o preço de entrada não cobre inferência) e NUNCA
  // annual (já embute 2 meses grátis; 50% em cima seria desconto duplo).
  // KINEO-PROMO-GATE-2026-08-18 — o gate vale para os DOIS promos públicos da
  // casa (FIRST50 e COMEBACK50), pelos mesmos dois motivos: (a) Starter — o
  // cupom na Stripe é restrito a Creator/Studio, então um clique no Starter
  // com ?promo= na URL faria a sessions.create INTEIRA falhar ("Payment
  // session failed" = venda bloqueada por um desconto que nem se aplicava);
  // (b) annual — cupom "3 months"/"once" numa fatura ANUAL desconta o ano
  // inteiro pela metade. Bloqueado: segue a preço cheio, sem erro.
  const publicPromo = requestedPromo ? requestedPromo.toUpperCase() : ''
  if ((publicPromo === 'FIRST50' || publicPromo === 'COMEBACK50') && !privatePackPromo && (tier === 'starter' || isAnnual)) {
    console.warn(`[stripe/checkout] ${publicPromo} ignorado (tier=${tier}, annual=${isAnnual}) — válido só para Creator/Studio mensal`)
    resolvedPromo = null
    promoBlocked = true
  }
  // KINEO-CREATOR20-2026-08-20 — autorização do fundador (20/08, madrugada):
  // cupom de 20% SÓ NA 1ª FATURA e SÓ NO CREATOR MENSAL, para a campanha da
  // coorte do dia 19 ("todas as pessoas que usaram o site no dia 19"). O gate
  // é MAIS estreito que o do FIRST50 de propósito: a ordem foi "somente para
  // o plano creator" — Studio fica fora, Starter fica fora, anual fica fora.
  // Mesmo padrão auto-provisionado: impossível o e-mail prometer um cupom que
  // não existe na Stripe.
  if (publicPromo === 'CREATOR20' && !privatePackPromo && (tier !== 'basic' || isAnnual)) {
    console.warn(`[stripe/checkout] CREATOR20 ignorado (tier=${tier}, annual=${isAnnual}) — válido só para Creator mensal`)
    resolvedPromo = null
    promoBlocked = true
  }
  // KINEO-CREATOR30-2026-08-24 — autorização do fundador (24/08, print da
  // coorte na mão): 30% SÓ NA 1ª FATURA e SÓ NO CREATOR MENSAL, para os 10 do
  // print — trial queimado + os 6 que tiveram crédito preso pelo órfão-pendente
  // (#299) e foram estornados hoje. É a coorte que TENTOU usar o produto e foi
  // mal atendida; o desconto é o pedido de desculpas com prazo. Mesmo gate
  // estreito do CREATOR20 (Studio fora, Starter fora, anual fora) e mesmo
  // auto-provisionamento: impossível o e-mail prometer cupom que não existe.
  // KINEO-CREATOR50-2026-08-24 — segunda ordem do fundador no mesmo dia
  // ("50% de desconto no plano creator no 1 mês" para o print das 14 contas
  // de trial queimado/parado). Mesmo gate estreito e mesmo auto-provisionamento
  // dos irmãos CREATOR20/30. Os 3 nomes do print que JÁ tinham recebido o
  // e-mail de 30% às 14:15 ficam no 30% — dois descontos diferentes no mesmo
  // dia ensinariam que esperar aumenta o desconto.
  if (publicPromo === 'CREATOR50' && !privatePackPromo && (tier !== 'basic' || isAnnual)) {
    console.warn(`[stripe/checkout] CREATOR50 ignorado (tier=${tier}, annual=${isAnnual}) — válido só para Creator mensal`)
    resolvedPromo = null
    promoBlocked = true
  }
  // KINEO-WELCOME20-2026-08-25 — autorização do fundador (25/08, fim de
  // tarde): "20% off no primeiro mês pra todo mundo que entrar no site",
  // fechando Creator OU Studio. É o promo de boas-vindas do WelcomeOfferModal
  // (o modal com o nome da pessoa). Gate: Creator/Studio MENSAL — Starter fora
  // (entrada não cobre inferência), anual fora (já embute 2 meses grátis).
  // NOTA DE REGISTRO: isto revoga, por ordem direta do fundador, o "sem 1º mês
  // com desconto" do V5 (17/08) para estes dois planos.
  if (publicPromo === 'WELCOME20' && !privatePackPromo && ((tier !== 'basic' && tier !== 'pro') || isAnnual)) {
    console.warn(`[stripe/checkout] WELCOME20 ignorado (tier=${tier}, annual=${isAnnual}) — válido só para Creator/Studio mensal`)
    resolvedPromo = null
    promoBlocked = true
  }
  if (publicPromo === 'WELCOME20' && !privatePackPromo && !promoBlocked) {
    if (!resolvedPromo) {
      try {
        try {
          await stripe.coupons.retrieve(WELCOME20_COUPON_ID)
        } catch {
          await stripe.coupons.create({
            id: WELCOME20_COUPON_ID,
            percent_off: 20,
            duration: 'once',
            name: '20% off first month (welcome)',
          })
        }
        try {
          await stripe.promotionCodes.create({ coupon: WELCOME20_COUPON_ID, code: 'WELCOME20' })
        } catch {
          // já existe — o list abaixo resolve
        }
        resolvedPromo =
          (await stripe.promotionCodes.list({ code: 'WELCOME20', active: true, limit: 1 })).data[0] ?? null
        if (resolvedPromo) console.log('[stripe/checkout] WELCOME20 self-provisioned/resolved')
      } catch (e) {
        console.warn('[stripe/checkout] WELCOME20 self-provision falhou; promised checkout will fail closed:', e)
      }
    }
  }
  if (publicPromo === 'CREATOR50' && !privatePackPromo && !promoBlocked) {
    if (!resolvedPromo) {
      try {
        const CREATOR50_COUPON_ID = 'KINEO_CREATOR50'
        try {
          await stripe.coupons.retrieve(CREATOR50_COUPON_ID)
        } catch {
          await stripe.coupons.create({
            id: CREATOR50_COUPON_ID,
            percent_off: 50,
            duration: 'once',
            name: '50% off first month (Creator)',
          })
        }
        try {
          await stripe.promotionCodes.create({ coupon: CREATOR50_COUPON_ID, code: 'CREATOR50' })
        } catch {
          // já existe — o list abaixo resolve
        }
        resolvedPromo =
          (await stripe.promotionCodes.list({ code: 'CREATOR50', active: true, limit: 1 })).data[0] ?? null
        if (resolvedPromo) console.log('[stripe/checkout] CREATOR50 self-provisioned/resolved')
      } catch (e) {
        console.warn('[stripe/checkout] CREATOR50 self-provision falhou (checkout segue a preço cheio):', e)
      }
    }
  }
  // KINEO-STUDIO50-2026-09-22 — ordem do fundador (22/09): 50% no plano mais caro para quem chegou ao checkout e
  // não pagou. Gate: SÓ Studio ('pro') MENSAL — nunca Starter/Creator (a oferta é "o plano de cima pela metade"),
  // nunca anual (já embute 2 meses). Duração vem de lib/offers/studio50 (hoje 'once' = 1ª fatura; ver cabeçalho lá).
  if (publicPromo === STUDIO50_CODE && !privatePackPromo && (tier !== STUDIO50_TIER || isAnnual)) {
    console.warn(`[stripe/checkout] ${STUDIO50_CODE} ignorado (tier=${tier}, annual=${isAnnual}) — válido só para Studio mensal`)
    resolvedPromo = null
    promoBlocked = true
  }
  if (publicPromo === STUDIO50_CODE && !privatePackPromo && !promoBlocked) {
    if (!resolvedPromo) {
      try {
        try {
          await stripe.coupons.retrieve(STUDIO50_COUPON_ID)
        } catch {
          await stripe.coupons.create({
            id: STUDIO50_COUPON_ID,
            percent_off: STUDIO50_PERCENT,
            name: `${STUDIO50_PERCENT}% off Studio (first month)`,
            ...(STUDIO50_DURATION === 'repeating' ? { duration: 'repeating' as const, duration_in_months: STUDIO50_REPEATING_MONTHS } : { duration: 'once' as const }),
          })
        }
        try {
          await stripe.promotionCodes.create({ coupon: STUDIO50_COUPON_ID, code: STUDIO50_CODE })
        } catch {
          // já existe — o list abaixo resolve
        }
        resolvedPromo =
          (await stripe.promotionCodes.list({ code: STUDIO50_CODE, active: true, limit: 1 })).data[0] ?? null
        if (resolvedPromo) console.log(`[stripe/checkout] ${STUDIO50_CODE} self-provisioned/resolved`)
      } catch (e) {
        console.warn(`[stripe/checkout] ${STUDIO50_CODE} self-provision falhou (checkout segue a preço cheio):`, e)
      }
    }
  }
  if (publicPromo === 'CREATOR30' && !privatePackPromo && (tier !== 'basic' || isAnnual)) {
    console.warn(`[stripe/checkout] CREATOR30 ignorado (tier=${tier}, annual=${isAnnual}) — válido só para Creator mensal`)
    resolvedPromo = null
    promoBlocked = true
  }
  if (publicPromo === 'CREATOR30' && !privatePackPromo && !promoBlocked) {
    if (!resolvedPromo) {
      try {
        const CREATOR30_COUPON_ID = 'KINEO_CREATOR30'
        try {
          await stripe.coupons.retrieve(CREATOR30_COUPON_ID)
        } catch {
          await stripe.coupons.create({
            id: CREATOR30_COUPON_ID,
            percent_off: 30,
            duration: 'once',
            name: '30% off first month (Creator)',
          })
        }
        try {
          await stripe.promotionCodes.create({ coupon: CREATOR30_COUPON_ID, code: 'CREATOR30' })
        } catch {
          // já existe — o list abaixo resolve
        }
        resolvedPromo =
          (await stripe.promotionCodes.list({ code: 'CREATOR30', active: true, limit: 1 })).data[0] ?? null
        if (resolvedPromo) console.log('[stripe/checkout] CREATOR30 self-provisioned/resolved')
      } catch (e) {
        console.warn('[stripe/checkout] CREATOR30 self-provision falhou (checkout segue a preço cheio):', e)
      }
    }
  }
  if (publicPromo === 'CREATOR20' && !privatePackPromo && !promoBlocked) {
    if (!resolvedPromo) {
      try {
        const CREATOR20_COUPON_ID = 'KINEO_CREATOR20'
        try {
          await stripe.coupons.retrieve(CREATOR20_COUPON_ID)
        } catch {
          await stripe.coupons.create({
            id: CREATOR20_COUPON_ID,
            percent_off: 20,
            duration: 'once',
            name: '20% off first month (Creator)',
          })
        }
        try {
          await stripe.promotionCodes.create({ coupon: CREATOR20_COUPON_ID, code: 'CREATOR20' })
        } catch {
          // já existe — o list abaixo resolve
        }
        resolvedPromo =
          (await stripe.promotionCodes.list({ code: 'CREATOR20', active: true, limit: 1 })).data[0] ?? null
        if (resolvedPromo) console.log('[stripe/checkout] CREATOR20 self-provisioned/resolved')
      } catch (e) {
        console.warn('[stripe/checkout] CREATOR20 self-provision falhou (checkout segue a preço cheio):', e)
      }
    }
  }
  if (publicPromo === 'FIRST50' && !privatePackPromo && !promoBlocked) {
    if (!resolvedPromo) {
      try {
        const FIRST50_COUPON_ID = 'KINEO_FIRST50'
        try {
          await stripe.coupons.retrieve(FIRST50_COUPON_ID)
        } catch {
          await stripe.coupons.create({
            id: FIRST50_COUPON_ID,
            percent_off: 50,
            duration: 'once',
            name: '50% off first month',
          })
        }
        try {
          await stripe.promotionCodes.create({ coupon: FIRST50_COUPON_ID, code: 'FIRST50' })
        } catch {
          // já existe (corrida ou segunda visita) — o list abaixo resolve
        }
        resolvedPromo =
          (await stripe.promotionCodes.list({ code: 'FIRST50', active: true, limit: 1 })).data[0] ?? null
        if (resolvedPromo) console.log('[stripe/checkout] FIRST50 self-provisioned/resolved')
      } catch (e) {
        console.warn('[stripe/checkout] FIRST50 self-provision falhou (checkout segue a preço cheio):', e)
      }
    }
  }

  // ═══ KINEO-OFERTA-3H-0411 — com a oferta do anual (3 h da conta nova ou Black Friday), o preço já é o desconto: nenhum ?promo= entra em cima ═══════════
  // O bloqueio é de todos os códigos: é o que garante "nunca empilha". O preço já está em unitAmount/chargeAmount; aqui só o carimbo na sessão e na assinatura.
  if (annualOffer) {
    resolvedPromo = null
    promoBlocked = true
    const annualOfferStamp: Record<string, string> = annualOffer.kind === 'black_friday_2026'
      ? bfAnnualStamp
      : { annual_offer: annualOffer.kind, annual_offer_ends_at: new Date(annualOffer.endsAtMs).toISOString() }
    Object.assign(sessionParams.metadata!, annualOfferStamp)
    Object.assign(sessionParams.subscription_data!.metadata!, annualOfferStamp)
    checkoutMetadata = { ...checkoutMetadata, ...annualOfferStamp }
    failureContext = { ...checkoutMetadata }
  }

  // KINEO-INTRO-MONTH-2026-07-13 — desconto de 1º mês. Só monthly, só
  // starter/basic, 1 por cliente. Cede a vez a um ?promo= válido (ver acima).
  if (intro && !resolvedPromo && !isAnnual && (tier === 'starter' || tier === 'basic')) {
    let introAlreadyUsed = false
    try {
      const subs = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 20 })
      introAlreadyUsed = subs.data.some((s) => s.metadata?.intro === '1')
    } catch (listErr) {
      // Se a listagem falhar, seguimos: o cupom é 'once' e o dano máximo é
      // um 1º mês barato repetido — melhor que bloquear a venda.
      console.warn('[stripe/checkout] intro eligibility check failed, allowing:', listErr)
    }
    if (!introAlreadyUsed) {
      // KINEO-REGIONAL-PRICING-2026-08-04 — a conta do desconto passou a ser
      // por região. Na região `value` o Starter tem amountOff = 0 (o preço de
      // lista JÁ é o preço de entrada — ver lib/checkoutPricing.ts), e o
      // `if (amountOff > 0)` abaixo é o que impede a Stripe de receber um
      // cupom de valor zero ou negativo: o checkout simplesmente segue no
      // preço cheio, que ali é o preço barato. As telas usam hasIntroOffer()
      // para não prometer o desconto que este ramo não vai aplicar.
      const amountOff = introDiscountMinor(tier, currency, region)
      if (amountOff > 0) {
        const couponId = await ensureIntroCoupon(tier, currency, region, amountOff)
        if (couponId) {
          sessionParams.discounts = [{ coupon: couponId }]
          discountApplied = true
          // Marca a assinatura: é assim que o anti-abuso acima reconhece
          // "este cliente já usou o intro" sem precisar de migração no DB.
          sessionParams.subscription_data!.metadata!.intro = '1'
          // Espelha no Checkout Session para o webhook registrar corretamente
          // payment_success.metadata.intro sem uma chamada extra à API Stripe.
          sessionParams.metadata!.intro = '1'
          // KINEO-PRICING-V3D-2026-07-26 — DEFECT (b). The intro month is a
          // DISCOUNTED month, so it gets a DISCOUNTED grant. $9.90 for the
          // first Creator month nets $9.3129; the full 150-credit grant is
          // worth up to $16.88 of provider spend (7 Seedance + 10 Fast), so
          // month one lost $7.57 and — worse — a 150-credit balance puts a
          // single $8.90–10.20 Hollywood render in reach for $9.90. 50 credits
          // caps the worst case at $5.18 (2 Seedance + 10 Fast) → +$4.13, and
          // no premium engine (Hollywood 150, Avatar 110, Sora 100, Veo 90) is
          // reachable at all. subscription_data.metadata.plan_credits stays at
          // the FULL grant on purpose: that is the recurring entitlement, and
          // every renewal from month two onward pays full price.
          sessionParams.metadata!.plan_credits = String(INTRO_CREDITS[tier])
          sessionParams.metadata!.intro_credits = String(INTRO_CREDITS[tier])
          // Success page mostra o valor realmente cobrado hoje.
          sessionParams.success_url = `${appUrl}/checkout/success?success=true&currency=${currency}&amount=${getIntroPrice(tier, currency, region)}&intro=1&session_id={CHECKOUT_SESSION_ID}`
        }
      }
    }
  }

  // Push #453 — auto-apply a promotion code when ?promo= is present.
  // PUSH #37 — private KINEO5 pack-upgrade links are a promised $5 Creator
  // price, so they fail CLOSED. An expired, mismatched or temporarily
  // unverifiable private code must never become a silent $24.90 checkout.
  const rejectPrivatePromo = async (reason: string, message: string): Promise<NextResponse> => {
    await recordCheckoutEvent(
      'checkout_failed',
      user.id,
      { ...checkoutMetadata, failure_stage: 'private_promo', failure_reason: reason },
      browserSessionId ?? undefined,
    )
    return isGet ? redirectError(message) : jsonError(message, 409)
  }

  const rejectPromisedPublicPromo = async (
    reason: PublicPromoFailureReason,
  ): Promise<NextResponse> => {
    checkoutMetadata = {
      ...checkoutMetadata,
      ...publicPromoTruthMetadata(promisedPublicPromo, 'failed', reason),
    }
    failureContext = {
      ...checkoutMetadata,
      failure_stage: 'public_promo',
      failure_reason: reason,
    }
    const message = 'We could not verify the promised 20% welcome discount right now. You have not been charged. Please try again or choose a current offer.'
    return isGet ? redirectError(message) : jsonError(message, 409)
  }

  const markPromisedPublicPromoApplied = (firstChargeAmount: number): void => {
    const verifiedMetadata = publicPromoTruthMetadata(promisedPublicPromo, 'verified')
    const appliedMetadata = publicPromoTruthMetadata(promisedPublicPromo, 'applied')
    checkoutMetadata = {
      ...checkoutMetadata,
      ...verifiedMetadata,
      public_promo_first_charge_minor: firstChargeAmount,
    }
    failureContext = { ...checkoutMetadata }
    Object.assign(sessionParams.metadata!, appliedMetadata)
    Object.assign(sessionParams.subscription_data!.metadata!, appliedMetadata)
    sessionParams.metadata!.public_promo_first_charge_minor = String(firstChargeAmount)
    sessionParams.subscription_data!.metadata!.public_promo_first_charge_minor = String(firstChargeAmount)
    // The success page uses this amount for human-view telemetry and ad
    // conversion value. It must report the actual discounted first charge,
    // never the undiscounted list price.
    sessionParams.success_url = buildSubscriptionCheckoutSuccessUrl({
      adsSampleOrder: req.nextUrl.searchParams.get('ads_sample_order'),
      appUrl,
      tier,
      currency: chargeCurrency,
      amount: firstChargeAmount,
    })
    promisedPublicPromoVerified = true
  }

  if (privatePackPromo && (!requestedPromo || tier !== 'basic' || isAnnual || intro)) {
    return rejectPrivatePromo(
      'invalid_offer_shape',
      'This private $5 link is only valid for the monthly Creator upgrade. You have not been charged. Please reply to Joseph for help.',
    )
  }

  if (promisedPublicPromo && !promoBlocked && !discountApplied) {
    const publicPromoResolution = await resolvePromisedPublicPromo(
      promisedPublicPromo,
      unitAmount,
      async () => {
        const pc = resolvedPromo
          ?? (await stripe.promotionCodes.list({ code: requestedPromo!, active: true, limit: 1 })).data[0]
        if (!pc) return null
        const restrictedCustomerId = typeof pc.customer === 'string'
          ? pc.customer
          : pc.customer?.id ?? null
        const coupon = typeof pc.coupon === 'string'
          ? await stripe.coupons.retrieve(pc.coupon)
          : pc.coupon
        // Stripe 16 types an ordinary Coupon's optional `deleted` field as
        // `void`, while a deleted retrieval returns the same runtime shape
        // with `deleted:true`.
        const couponDeleted = (coupon as { deleted?: boolean }).deleted === true
        return {
          kind: promisedPublicPromo,
          promotionCodeId: pc.id,
          promotionCode: pc.code,
          promotionActive: pc.active,
          promotionExpiresAtSeconds: pc.expires_at,
          promotionMaxRedemptions: pc.max_redemptions,
          promotionTimesRedeemed: pc.times_redeemed,
          promotionFirstTimeTransaction: pc.restrictions.first_time_transaction,
          promotionMinimumAmount: pc.restrictions.minimum_amount,
          promotionMinimumAmountCurrency: pc.restrictions.minimum_amount_currency,
          promotionCurrencyOptionCodes: Object.keys(pc.restrictions.currency_options ?? {}),
          restrictedCustomerId,
          currentCustomerId: customerId,
          couponId: coupon.id ?? null,
          couponDeleted,
          couponValid: couponDeleted ? false : coupon.valid,
          couponPercentOff: couponDeleted ? null : coupon.percent_off,
          couponAmountOff: couponDeleted ? null : coupon.amount_off,
          couponDuration: couponDeleted ? null : coupon.duration,
          couponRedeemBySeconds: couponDeleted ? null : coupon.redeem_by,
          couponCurrencyOptionCodes: couponDeleted ? [] : Object.keys(coupon.currency_options ?? {}),
          couponProductIds: couponDeleted ? [] : coupon.applies_to?.products ?? [],
          nowMs: Date.now(),
        }
      },
    )
    if (publicPromoResolution.status === 'rejected') {
      return rejectPromisedPublicPromo(publicPromoResolution.reason)
    }
    sessionParams.discounts = [{ promotion_code: publicPromoResolution.promotionCodeId }]
    discountApplied = true
    markPromisedPublicPromoApplied(publicPromoResolution.firstChargeMinor)
  }

  if (!discountApplied && requestedPromo && !promoBlocked) { // KINEO-FIRST50-2026-08-18: gate
    try {
      // Reaproveita o pre-check de precedência (KINEO-PROMO-BEATS-INTRO) quando
      // ele já resolveu; só chama a Stripe de novo no caminho privatePackPromo,
      // que é o único que não passa pelo pre-check.
      let pc: Stripe.PromotionCode | undefined = resolvedPromo
        ?? (await stripe.promotionCodes.list({ code: requestedPromo, active: true, limit: 1 })).data[0]
      if (pc && (['KINEO_AFFILIATE_20', 'KINEO_AFFILIATE_50'].includes(pc.coupon.id)
        || pc.metadata?.source === 'kineo_affiliate_auto')) {
        // This final gate also covers a failed pre-check followed by a successful
        // retry. Never use an archived legacy object captured before migration.
        if (!affiliateDiscountEligible({ tier, isAnnual, affiliatePresent: true, discountApplied, wantsTrial })) {
          pc = undefined
        } else {
          let refreshed: Stripe.PromotionCode | undefined
          try {
            const affiliateCoupon = await ensureAffiliateBaseCoupon()
            if (affiliateCoupon) {
              const candidate = (await stripe.promotionCodes.list({ code: requestedPromo, active: true, limit: 1 })).data[0]
              if (candidate?.coupon.id === affiliateCoupon && candidate.coupon.percent_off === 50
                && candidate.coupon.duration === 'once' && candidate.active) refreshed = candidate
            }
          } catch { /* No replacement verified: fail closed for this requested offer. */ }
          if (!refreshed) return isGet
            ? redirectError('We could not verify your partner discount. Please try again.')
            : jsonError('We could not verify your partner discount. Please try again.', 503)
          pc = refreshed
          const codeOwner = pc.metadata?.affiliate_id ? await readAffiliateOfferById(pc.metadata.affiliate_id) : null
          const affiliateCode = codeOwner?.code ?? (pc.code.startsWith('KINEO') ? normalizeAffiliateCode(pc.code.slice(5)) : null)
          const manualPartnerMetadata = {
            public_promo_source: 'affiliate_code_50',
            affiliate_discount_applied: 'true',
            ...(affiliateCode ? { affiliate_code: affiliateCode } : {}),
          }
          Object.assign(sessionParams.metadata!, manualPartnerMetadata)
          Object.assign(sessionParams.subscription_data!.metadata!, manualPartnerMetadata)
          checkoutMetadata = { ...checkoutMetadata, ...manualPartnerMetadata, affiliate_discount_applied: true }
          sessionParams.custom_text!.submit = {
            message: `${affiliateOfferCopy(req.nextUrl.searchParams.get('ui_lang') ?? req.headers.get('accept-language') ?? 'en', codeOwner?.partnerName ?? null)}. ${affiliateOfferScopeCopy(req.nextUrl.searchParams.get('ui_lang') ?? req.headers.get('accept-language') ?? 'en')} ${checkoutValueContext.submitMessage}`,
          }
          sessionParams.success_url = buildSubscriptionCheckoutSuccessUrl({
            appUrl, tier, currency: chargeCurrency, amount: Math.round(chargeAmount * 0.5),
          })
        }
      }
      if (pc) {
        if (privatePackPromo) {
          const restrictedCustomerId = typeof pc.customer === 'string'
            ? pc.customer
            : pc.customer?.id ?? null
          const expired = Boolean(pc.expires_at && pc.expires_at * 1000 <= Date.now())
          const exhausted = pc.max_redemptions !== null && pc.times_redeemed >= pc.max_redemptions
          if (expired || exhausted || !pc.active) {
            return rejectPrivatePromo(
              'expired_or_redeemed',
              'This private $5 upgrade link has expired or has already been used. You have not been charged. Please reply to Joseph for help.',
            )
          }
          if (restrictedCustomerId && restrictedCustomerId !== customerId) {
            return rejectPrivatePromo(
              'customer_mismatch',
              'This private $5 link belongs to a different account. Sign in with the email that received it or reply to Joseph. You have not been charged.',
            )
          }

          const coupon = typeof pc.coupon === 'string'
            ? await stripe.coupons.retrieve(pc.coupon)
            : pc.coupon
          if ('deleted' in coupon && coupon.deleted) {
            return rejectPrivatePromo(
              'coupon_deleted',
              'We could not verify the $5 price on this private link. You have not been charged. Please reply to Joseph for help.',
            )
          }
          const amountOff = coupon.amount_off
          const firstChargeAmount = typeof amountOff === 'number' ? unitAmount - amountOff : null
          // KINEO-USD-ONLY-2026-08-19 — o ramo INR morreu com a moeda.
          const expectedFirstCharge = currency === 'usd' ? 500 : null
          if (
            !coupon.valid ||
            coupon.duration !== 'once' ||
            coupon.currency !== currency ||
            firstChargeAmount === null ||
            firstChargeAmount !== expectedFirstCharge
          ) {
            return rejectPrivatePromo(
              coupon.currency !== currency ? 'currency_mismatch' : 'price_mismatch',
              coupon.currency !== currency
                ? 'This private $5 link does not match your current billing currency. You have not been charged. Please reply to Joseph before continuing.'
                : 'We could not verify the exact $5 price on this private link. You have not been charged. Please reply to Joseph before continuing.',
            )
          }

          sessionParams.success_url = `${appUrl}/checkout/success?success=true&currency=${currency}&amount=${firstChargeAmount}&offer=kineo5_pack_upgrade&session_id={CHECKOUT_SESSION_ID}`
          sessionParams.metadata!.offer = 'kineo5_pack_upgrade'
          sessionParams.metadata!.first_charge_amount = String(firstChargeAmount)
          sessionParams.subscription_data!.metadata!.offer = 'kineo5_pack_upgrade'
        }
        sessionParams.discounts = [{ promotion_code: pc.id }]
        discountApplied = true
      } else {
        if (privatePackPromo) {
          return rejectPrivatePromo(
            'not_found_or_inactive',
            'This private $5 upgrade link has expired or is not active. You have not been charged. Please reply to Joseph for help.',
          )
        }
        console.warn('[stripe/checkout] promo not found/inactive, skipping:', requestedPromo)
      }
    } catch (promoErr) {
      console.warn(
        '[stripe/checkout] promo lookup failed:',
        privatePackPromo ? 'KINEO5-[redacted]' : requestedPromo,
        promoErr,
      )
      if (privatePackPromo) {
        return rejectPrivatePromo(
          'verification_failed',
          'We could not verify your private $5 price right now. You have not been charged. Please try again or reply to Joseph.',
        )
      }
    }
  }

  if (privatePackPromo && !discountApplied) {
    return rejectPrivatePromo(
      'discount_not_applied',
      'We could not apply your private $5 price. You have not been charged. Please reply to Joseph before continuing.',
    )
  }

  if (promisedPublicPromo && !promisedPublicPromoVerified) {
    return rejectPromisedPublicPromo(
      promoBlocked
        ? 'invalid_checkout_shape'
        : discountApplied
          ? 'conflicting_discount'
          : 'discount_not_applied',
    )
  }

  // ═══ KINEO-CLARITY-WELCOME20-2026-10-12 — o WELCOME20 automático (Creator/Studio mensal, sem outro desconto) ═════
  // A MESMA prova do pedido explícito (resolvePromisedPublicPromo: código WELCOME20 ativo, cupom KINEO_WELCOME20 de 20%
  // "once", sem restrição de cliente/valor/moeda/produto) e o MESMO carimbo na sessão e na assinatura. A diferença é
  // só o desfecho da recusa: aqui ninguém prometeu nada NAQUELE clique, então a compra segue a preço cheio, com o campo
  // manual de cupom aberto como sempre, e o motivo vai para o checkout_started (public_promo_auto_failure_reason).
  // Roda DEPOIS de todo outro desconto: com qualquer `discounts` já posto, não entra (nunca empilha).
  // SÓ LEITURA na Stripe, igual ao convidado (loadGuestWelcomePromoCandidate): o automático não cria cupom nem código —
  // quem provisiona o WELCOME20 continua sendo o pedido explícito (cartão do /pricing). Logado e convidado decidem igual.
  // Partner offer follows explicit/intro discounts and precedes automatic WELCOME20.
  let affiliateDiscountApplied = false
  if (affiliateDiscountEligible({
    tier, isAnnual, affiliatePresent: affiliateOffer !== null,
    discountApplied: discountApplied || Boolean(sessionParams.discounts?.length),
    wantsTrial, intro, checkoutRecovery: Boolean(checkoutRecovery), promoRequested: rawPromo.length > 0 && !welcomeYieldedToPartner,
  })) {
    const coupon = await ensureAffiliateBaseCoupon()
    if (coupon && affiliateOffer) {
      sessionParams.discounts = [{ coupon }]
      discountApplied = true
      affiliateDiscountApplied = true
      autoWelcome20 = false
      const partnerMetadata = {
        public_promo_source: AFFILIATE_LINK_PROMO_SOURCE,
        affiliate_discount_applied: 'true',
        affiliate_code: affiliateOffer.code,
      }
      Object.assign(sessionParams.metadata!, partnerMetadata)
      Object.assign(sessionParams.subscription_data!.metadata!, partnerMetadata)
      checkoutMetadata = { ...checkoutMetadata, ...partnerMetadata, affiliate_discount_applied: true }
      failureContext = { ...checkoutMetadata }
      sessionParams.custom_text!.submit = {
        message: `${affiliateOfferCopy(req.nextUrl.searchParams.get('ui_lang') ?? req.headers.get('accept-language') ?? 'en', affiliateOffer.partnerName)}. ${affiliateOfferScopeCopy(req.nextUrl.searchParams.get('ui_lang') ?? req.headers.get('accept-language') ?? 'en')} ${checkoutValueContext.submitMessage}`,
      }
      sessionParams.success_url = buildSubscriptionCheckoutSuccessUrl({
        appUrl, tier, currency: chargeCurrency, amount: Math.round(chargeAmount * 0.5),
      })
    } else {
      checkoutMetadata.affiliate_discount_applied = false
      checkoutMetadata.affiliate_discount_failure = 'coupon_unavailable'
      // KINEO-PARCEIRO-50-VENCE-20-2910 — sem o cupom do parceiro, quem pediu os 20% não fica a preço cheio.
      if (welcomeYieldedToPartner) autoWelcome20 = true
    }
  }
  let autoWelcome20Applied = false
  // ═══ KINEO-MENSAL-3H-0911 [fundador 09/11: "vai para 30% nas 3 primeiras horas. É isso daí."] — 30% no 1º mês do mensal, nas 3 h da conta nova ═══
  // Decidido AQUI, com a conta verificada: user.created_at (getUser) + 3 h — o MESMO relógio do anual — e has_paid desta conta. Nada vem do navegador.
  // Roda DEPOIS do parceiro (o 50% dele vence) e de todo desconto já posto (nunca empilha); ANTES do WELCOME20 automático (desligado hoje), que
  // com discountApplied não entra.
  // Cupom 'once' (lib/billing/monthlyFirstMonthCoupon.ts, garantido pelo código no 1º uso): a 2ª fatura sai pelo preço da assinatura, cheio.
  // NADA de `intro`/`intro_credits`: o webhook concede o TIER_CREDITS do plano no checkout.session.completed, como faz com o 1º mês do parceiro.
  // O percentual é o da hora desta decisão (em janeiro de 2027, 50%): cupom, frase e valor abaixo leem dela, nunca uma segunda vez o relógio.
  let monthlyFirstMonth: MonthlyFirstMonthDecision = monthlyFirstMonthDecision({
    live: MONTHLY_FIRST_MONTH_3H_LIVE,
    tier,
    isAnnual,
    signedIn: true,
    accountCreatedAt: user.created_at,
    hasPaid: (profile as { has_paid?: boolean | null }).has_paid,
    nowMs: Date.now(),
    wantsTrial,
    privatePromo: privatePackPromo,
    affiliateOfferWins: affiliateDiscountApplied || checkoutMetadata.affiliate_discount_applied === true || checkoutMetadata.affiliate_discount_failure === 'coupon_unavailable',
    otherDiscount: discountApplied || Boolean(sessionParams.discounts?.length),
  })
  let monthlyFirstMonthApplied = false
  if (monthlyFirstMonth.apply && monthlyFirstMonth.endsAtMs !== null) {
    // Uma vez por conta: a assinatura que já levou os 30% carrega o carimbo. Leitura que falha segue (como o intro): a janela é de 3 h e has_paid já fecha quem pagou.
    let usedBefore = false
    try {
      const subs = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 20 })
      usedBefore = monthlyFirstMonthUsedBy(subs.data)
    } catch (listErr) {
      console.warn('[stripe/checkout] monthly 3h offer: subscription check failed, allowing:', listErr)
    }
    if (usedBefore) monthlyFirstMonth = { ...monthlyFirstMonth, apply: false, reason: 'used_before' }
  }
  if (monthlyFirstMonth.apply && monthlyFirstMonth.endsAtMs !== null) {
    const monthlyCoupon = await ensureMonthlyFirstMonthCoupon(undefined, monthlyFirstMonth.campaign)
    if (monthlyCoupon) {
      sessionParams.discounts = [{ coupon: monthlyCoupon }]
      discountApplied = true
      monthlyFirstMonthApplied = true
      autoWelcome20 = false
      const monthlyStamp = monthlyFirstMonthStamp(monthlyFirstMonth.endsAtMs)
      Object.assign(sessionParams.metadata!, monthlyStamp)
      Object.assign(sessionParams.subscription_data!.metadata!, monthlyStamp)
      checkoutMetadata = { ...checkoutMetadata, ...monthlyStamp }
      failureContext = { ...checkoutMetadata }
      sessionParams.custom_text!.submit = {
        message: `${monthlyFirstMonthSubmitLine(chargeCurrency === 'brl' ? formatSettlementMoney('brl', chargeAmount) : formatCheckoutMoney('usd', chargeAmount), monthlyFirstMonth.percentOff)} ${checkoutValueContext.submitMessage}`,
      }
      // A volta do pagamento reporta o que a Stripe cobrou hoje: o 1º mês com o desconto.
      sessionParams.success_url = buildSubscriptionCheckoutSuccessUrl({
        adsSampleOrder: req.nextUrl.searchParams.get('ads_sample_order'),
        appUrl, tier, currency: chargeCurrency, amount: monthlyFirstMonthMinor(chargeAmount, monthlyFirstMonth.percentOff),
      })
    } else {
      monthlyFirstMonth = { ...monthlyFirstMonth, apply: false, reason: 'coupon_unavailable' }
      checkoutMetadata.monthly_first_month_3h_failure = 'coupon_unavailable'
      failureContext = { ...checkoutMetadata }
      // Em janeiro a tela mostrou a metade. Sem o cupom, a compra não abre a preço cheio no lugar dela: a pessoa lê o porquê e tenta de novo.
      if (monthlyFirstMonth.campaign === 'january') return isGet ? redirectError(JANUARY_2027_UNAVAILABLE_NOTICE) : jsonError(JANUARY_2027_UNAVAILABLE_NOTICE, 503)
    }
  } else if (monthlyFirstMonthJustEnded(monthlyFirstMonth, Date.now()) && !discountApplied) {
    // A janela fechou entre a tela e o clique: preço cheio, e a página da Stripe diz por quê.
    sessionParams.custom_text!.submit = { message: `${monthlyFirstMonthEndedNotice(monthlyFirstMonth.percentOff)} ${checkoutValueContext.submitMessage}` }
  }
  if (autoWelcome20 && !discountApplied && !promoBlocked && !privatePackPromo && !promisedPublicPromo) {
    const autoKind: PromisedPublicPromoKind = 'welcome_first_month_20'
    const autoResolution = await resolvePromisedPublicPromo(
      autoKind,
      unitAmount,
      async () => {
        const candidate = await loadGuestWelcomePromoCandidate(stripe, {
          kind: autoKind,
          code: WELCOME20_PROMOTION_CODE,
          nowMs: Date.now(),
        })
        // O cliente desta compra existe (caminho logado): a checagem de restrição por cliente usa o id real.
        return candidate ? { ...candidate, currentCustomerId: customerId } : null
      },
    )
    if (autoResolution.status === 'applied') {
      sessionParams.discounts = [{ promotion_code: autoResolution.promotionCodeId }]
      discountApplied = true
      autoWelcome20Applied = true
      const autoVerified = publicPromoTruthMetadata(autoKind, 'verified')
      const autoApplied = publicPromoTruthMetadata(autoKind, 'applied')
      checkoutMetadata = {
        ...checkoutMetadata,
        ...autoVerified,
        public_promo_first_charge_minor: autoResolution.firstChargeMinor,
        public_promo_source: WELCOME20_AUTO_SOURCE,
      }
      failureContext = { ...checkoutMetadata }
      Object.assign(sessionParams.metadata!, autoApplied, { public_promo_source: WELCOME20_AUTO_SOURCE })
      Object.assign(sessionParams.subscription_data!.metadata!, autoApplied, { public_promo_source: WELCOME20_AUTO_SOURCE })
      sessionParams.metadata!.public_promo_first_charge_minor = String(autoResolution.firstChargeMinor)
      sessionParams.subscription_data!.metadata!.public_promo_first_charge_minor = String(autoResolution.firstChargeMinor)
      // A volta do pagamento reporta o que a Stripe cobrou hoje (o 1º mês com 20%), como no pedido explícito.
      sessionParams.success_url = buildSubscriptionCheckoutSuccessUrl({
        adsSampleOrder: req.nextUrl.searchParams.get('ads_sample_order'),
      appUrl,
        tier,
        currency: chargeCurrency,
        amount: autoResolution.firstChargeMinor,
      })
    } else {
      console.warn('[stripe/checkout] WELCOME20 automático não confirmado; segue a preço cheio:', autoResolution.reason)
      checkoutMetadata = {
        ...checkoutMetadata,
        public_promo_auto: 'fallback_full_price',
        public_promo_auto_failure_reason: autoResolution.reason,
      }
      failureContext = { ...checkoutMetadata }
    }
  }

  // A regular checkout can follow an earlier 3h offer, even on a different device.
  // Check after all automatic discounts. Never replace a saved-price promise.
  const returnNotice = await previousMonthlyOffer({
    decision: monthlyFirstMonth, userId: user.id, tier, now: Date.now(),
    hasPaid: (profile as { has_paid?: boolean | null }).has_paid,
    competingOffer: isAnnual || wantsTrial || checkoutRecovery || discountApplied || !!sessionParams.discounts?.length ||
      !!rawPromo || !!affiliateOffer || !!promisedPublicPromo || !!checkoutMetadata.affiliate_code || privatePackPromo,
    locale: req.nextUrl.searchParams.get('ui_lang') || req.headers.get('accept-language') || 'en',
  }, () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    return url && key ? createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
  })
  if (returnNotice) {
    sessionParams.custom_text!.submit = { message: `${returnNotice} ${checkoutValueContext.submitMessage}` }
    checkoutMetadata.expired_monthly_offer_explained = true
  }

  // A recovery banner displays the exact price saved on the abandoned
  // Session. If an intro or supplied promotion can no longer be reproduced,
  // fail closed instead of opening a full-price Checkout behind that promise.
  if (checkoutRecovery && (intro || requestedPromo) && !discountApplied) {
    await recordCheckoutEvent(
      'checkout_failed',
      user.id,
      { ...checkoutMetadata, failure_stage: 'checkout_recovery', failure_reason: 'saved_discount_unavailable' },
      browserSessionId ?? undefined,
    )
    const message = 'We could not restore the exact saved price. You have not been charged. Please choose a current offer on the pricing page.'
    return isGet ? redirectError(message) : jsonError(message, 409)
  }

  // KINEO-PROMO-FIELD-2026-07-08 — manual promo field for loose campaigns.
  // When we did NOT auto-apply a discount via ?promo=, turn on Stripe's built-in
  // "Add promotion code" field so someone can type a code (e.g. KINEO20) by hand —
  // useful for social posts / stories where we can't force the ?promo= link.
  // Stripe forbids combining `discounts` with allow_promotion_codes, so we enable
  // it ONLY when no discount was applied above (never both on the same session).
  // KINEO-BUSINESS-84-2026-10-09 — o Business não abre o campo manual (planAcceptsPromotions): WELCOME20 digitado à mão não vale nele.
  if (!discountApplied && subscriptionAcceptsManualPromotions(tier, isAnnual)) {
    sessionParams.allow_promotion_codes = true
  }

  // A recovered Session is an exact Stripe-side copy of this protected
  // purchase intent. Keep the manual promotion field only for undiscounted
  // checkouts; an already-applied intro/private offer must not accept stacking.
  sessionParams.after_expiration = {
    recovery: {
      enabled: true,
      allow_promotion_codes: !discountApplied && subscriptionAcceptsManualPromotions(tier, isAnnual),
    },
  }
  // KINEO-OFERTA-3H-0411 — a sessão com o preço da oferta não tem recuperação: a cópia recuperada (link de 30 dias da Stripe, usado pelo e-mail de carrinho e
  // pelo /resume) levaria os 50% para depois da janela. Dentro dela, quem perdeu a sessão abre outra; depois dela, compra pelo anual normal.
  const annualRecovery = annualOfferSessionRecovery(annualOffer !== null)
  if (annualRecovery) sessionParams.after_expiration = annualRecovery
  // KINEO-MENSAL-3H-0911 — o mesmo para os 30% do 1º mês: a cópia recuperada da Stripe levaria o cupom para depois das 3 h.
  const monthlyRecovery = annualOfferSessionRecovery(monthlyFirstMonthApplied)
  if (monthlyRecovery) sessionParams.after_expiration = monthlyRecovery

  // The payment page may need its normal amount copy, but a successful
  // post-video purchase must return to the exact saved render for a clean
  // re-composition. Apply this last so intro/promo branches cannot overwrite it.
  const episodeParent = episodePaymentParent(req.nextUrl.searchParams.get('episode_return'))
  if (episodeParent && intentCampaign === EPISODE_PAYMENT_CAMPAIGN && tier === 'starter' && !isAnnual &&
      req.nextUrl.searchParams.get('return') === 'studio' && !filmCompleteIntent && sessionParams.success_url) {
    sessionParams.cancel_url = appUrl + episodeStudioHref(episodeParent)
    // Keep the receipt, entitlement polling and Stripe's literal session placeholder.
    sessionParams.success_url += '&episode_return=' + episodeParent
  }
  if (returnToWatermark) {
    sessionParams.success_url = `${appUrl}/generate?wm_unlock=1&session_id={CHECKOUT_SESSION_ID}`
  }
  const copiaLimpa0712 = returnToWatermark && req.nextUrl.searchParams.get('video_id') ? await import('@/lib/copiaLimpa0712Server').then((m) => m.vincularCheckout0712({ userId: user.id, email: user.email, videoId: req.nextUrl.searchParams.get('video_id') })).catch(() => ({ ok: false as const })) : null // KINEO-COPIA-LIMPA-0712 — import só quando a tela manda o filme; null (chave 'off' ou sem video_id) = checkout igual à main
  if (copiaLimpa0712 && !copiaLimpa0712.ok) return isGet ? redirectError('This film is not available without the watermark.') : jsonError('This film is not available without the watermark.', 409) // KINEO-COPIA-LIMPA-0712 — filme de outra conta, indisponível ou leitura falhou: a compra NÃO abre
  if (copiaLimpa0712?.ok) { Object.assign(sessionParams.metadata!, copiaLimpa0712.metadata); Object.assign(sessionParams.subscription_data!.metadata!, copiaLimpa0712.metadata); sessionParams.success_url += `&clean_copy_video=${copiaLimpa0712.videoId}` } // KINEO-COPIA-LIMPA-0712 — par assinado na sessão; o filme entra na success_url, logo na chave de idempotência (duas abas = duas sessões)

  // A generic retry loses the link to the purchased film. Return only the
  // verified id, never a download URL, receipt or entitlement.
  if (copiaLimpa0712?.ok && tier === 'starter' && !isAnnual && !wantsTrial && !filmCompleteIntent &&
      !checkoutRecovery && !rawPromo && !promisedPublicPromo && !privatePackPromo) {
    const resumeFilm = new URLSearchParams({ v: copiaLimpa0712.videoId, cancelled: 'wm' })
    if (intentCampaign) resumeFilm.set('intent_campaign', intentCampaign)
    sessionParams.cancel_url = `${appUrl}/studio/film-ready?${resumeFilm}`
  }

  // Apply last: promotion/intro branches cannot discard the person's saved story or return path.
  if (filmCompleteIntent) {
    // The coupon decision is final here. Change only displayed text before
    // the idempotency signature includes line_items and custom_text.
    if (doorFilm && lineItem.price_data?.product_data) {
      const partner = affiliateDiscountApplied || checkoutMetadata.affiliate_discount_applied === true
      const copy = portaStripeCopy(doorFilm, {
        currency: chargeCurrency, amount: chargeAmount, firstMonthPercentOff: monthlyFirstMonthApplied ? monthlyFirstMonth.percentOff : 0,
        discounted: discountApplied, promoFirst: partner
          ? Math.round(chargeAmount * (100 - AFFILIATE_COUPON_PERCENT) / 100)
          : checkoutMetadata.public_promo_first_charge_minor,
      })
      sessionParams.locale = doorFilm.locale
      lineItem.price_data.product_data.description = copy.description
      const text = sessionParams.custom_text?.submit
      if (text && copy.submit) {
        // Retain any partner disclosure or expired-offer notice. A valid first-month
        // discount is already included in the localized price and renewal line.
        const notice = monthlyFirstMonthApplied ? '' : text.message.replace(checkoutValueContext.submitMessage, '')
        text.message = notice + copy.submit
      }
    }
    const filmMetadata = filmCompleteCheckoutMetadata(filmCompleteIntent)
    Object.assign(sessionParams.metadata!, filmMetadata)
    Object.assign(sessionParams.subscription_data!.metadata!, filmMetadata)
    Object.assign(checkoutMetadata, filmMetadata)
    sessionParams.success_url = `${appUrl}/film-complete?intent=${filmCompleteIntent.id}&session_id={CHECKOUT_SESSION_ID}`
    sessionParams.cancel_url = `${appUrl}/film-complete?intent=${filmCompleteIntent.id}&cancelled=1`
    if (req.nextUrl.searchParams.get('film_offer') === FILM_READY_CREATOR_VERSION) {
      checkoutMetadata.film_offer_version = FILM_READY_CREATOR_VERSION
      sessionParams.cancel_url += `&offer=${FILM_READY_CREATOR_VERSION}&plan=${tier === 'basic' ? 'creator' : 'starter'}`
    }
  }

  // #481 — Rewardful affiliate attribution. The rewardful_referral cookie is set
  // client-side (root layout) when a visitor arrives via an affiliate link. Pass it
  // as client_reference_id so Rewardful attributes the subscription to the affiliate.
  // Only when present — Stripe Checkout errors on a blank client_reference_id.
  const rwReferral = req.cookies.get('rewardful_referral')?.value
  // PUSH #68: only one commission system may own a subscription. Permanent
  // custom first-touch attribution wins; otherwise Rewardful can receive the
  // Checkout reference. Store the choice on the Subscription for renewals.
  const affiliateSystem = customAffiliateId ? 'custom' : rwReferral ? 'rewardful' : 'none'
  sessionParams.metadata!.affiliate_system = affiliateSystem
  sessionParams.subscription_data!.metadata!.affiliate_system = affiliateSystem
  if (affiliateSystem === 'rewardful' && rwReferral) {
    sessionParams.client_reference_id = rwReferral
  }

  const episodeAttemptHash = linkEpisodeAttempt(req.nextUrl.searchParams, tier, billing, appUrl, sessionParams)
  if (!episodeAttemptHash) linkEditorAttempt(req.nextUrl.searchParams, tier, billing, appUrl, sessionParams)

  // KINEO-CHECKOUT-IDEMPOTENCY-2026-07-15 — 19 of 37 historical expired
  // subscription sessions were repeats; one account created eight sessions in
  // three seconds. Deduplicate only identical purchase intent in a five-minute
  // window. The signature includes every value that can change the price,
  // entitlement, attribution or return behaviour, so another tier, currency,
  // intro/promo, billing period or cancel/success destination stays distinct.
  const checkoutWindow = Math.floor(
    Date.now() / (CHECKOUT_IDEMPOTENCY_BUCKET_SECONDS * 1000),
  )
  // KINEO-CHECKOUT-24H-2026-08-30 — the old two-hour timer was not neutral.
  // Live Stripe evidence showed current buyers expiring at that exact boundary,
  // while the in-app resume cookie promises a saved checkout for much longer.
  // Keep the purchase usable through a night's sleep. The existing recovery
  // email still runs after Stripe expiry; this change delays that email instead
  // of killing the buyer's active payment page to manufacture an early trigger.
  sessionParams.expires_at = recurringCheckoutExpiresAt(checkoutWindow)
  // KINEO-MENSAL-3H-0911 — a página com os 30% do 1º mês fecha no fim das 3 h (piso de 40 min do balde; a Stripe exige 30), não 24 h depois.
  if (monthlyFirstMonthApplied && monthlyFirstMonth.endsAtMs !== null) {
    sessionParams.expires_at = monthlyFirstMonthSessionExpiresAt({
      defaultExpiresAtSec: sessionParams.expires_at,
      endsAtMs: monthlyFirstMonth.endsAtMs,
      bucketStartSec: checkoutWindow * CHECKOUT_IDEMPOTENCY_BUCKET_SECONDS,
    })
  }
  sessionParams.metadata!.checkout_session_window_hours =
    String(RECURRING_CHECKOUT_WINDOW_HOURS)
  sessionParams.metadata!.checkout_session_window_version =
    RECURRING_CHECKOUT_WINDOW_VERSION
  sessionParams.subscription_data!.metadata!.checkout_session_window_hours =
    String(RECURRING_CHECKOUT_WINDOW_HOURS)
  sessionParams.subscription_data!.metadata!.checkout_session_window_version =
    RECURRING_CHECKOUT_WINDOW_VERSION
  const checkoutIdempotencyKeyFor = (finalCustomerId: string): string => {
    const checkoutSignature = JSON.stringify({
      version: 8,
      user_id: user.id,
      customer_id: finalCustomerId,
      tier,
      billing,
      currency,
      unit_amount: unitAmount,
      ...carimboDaRegra(regraDoCredito), // KINEO-CREDITO-POR-SEGUNDO-2612 — sessão de antes da virada nunca responde a um clique de depois
      settlement_currency: chargeCurrency,
      charge_amount: chargeAmount,
      interval,
      intro_requested: intro,
      discount_applied: discountApplied,
      discounts: sessionParams.discounts ?? null,
      allow_promotion_codes: sessionParams.allow_promotion_codes ?? false,
      // A promised public offer changes the financial contract even when all
      // other checkout inputs match an older in-flight request. Include only
      // the closed truth state so a pre-deploy Session can never be reused as
      // if it had passed this verification.
      public_promo_truth: sessionParams.metadata?.public_promo_state ?? null,
      success_url: sessionParams.success_url,
      cancel_url: sessionParams.cancel_url,
      client_reference_id: sessionParams.client_reference_id ?? null,
      affiliate_system: sessionParams.metadata?.affiliate_system ?? 'none',
      checkout_origin: sessionParams.metadata?.checkout_origin ?? 'standard',
      checkout_recovery: sessionParams.metadata?.checkout_recovery ?? '0',
      intent_campaign: sessionParams.metadata?.intent_campaign ?? null,
      // A comparison and a direct Cartoon checkout can share the plan, editor and
      // five-minute window but differ in Stripe metadata. Keep all other keys stable.
      ...(sessionParams.metadata?.intent_campaign === 'cartoon_series' && sessionParams.metadata.mrr_campaign
        ? { mrr_campaign: sessionParams.metadata.mrr_campaign } : {}),
      line_items: sessionParams.line_items,
      custom_text: sessionParams.custom_text,
      ...(doorFilm ? { locale: sessionParams.locale } : {}),
      expires_at: sessionParams.expires_at,
      checkout_session_window_hours:
        sessionParams.metadata?.checkout_session_window_hours ?? null,
      checkout_session_window_version:
        sessionParams.metadata?.checkout_session_window_version ?? null,
      // Keep Plan Fit out of ordinary checkout signatures after this explicit
      // v6 display-copy migration. Future Plan Fit-only edits must not change
      // the idempotency key of a checkout that has no Plan Fit context.
      ...(planFitContext ? { plan_fit: planFitContext } : {}),
      after_expiration: sessionParams.after_expiration,
      window: checkoutWindow,
    })
    return `kineo-sub-v6:${createHash('sha256').update(checkoutSignature).digest('hex')}`
  }
  let couponRetry = ''
  const issueSessionFor = (finalCustomerId: string) => {
    sessionParams.customer = finalCustomerId
    const key = checkoutIdempotencyKeyFor(finalCustomerId) + couponRetry
    const cancel = SEGUNDO_NA_VOLTA_0201 === 'public' && browserSessionId && sessionParams.cancel_url
      ? cancelamento0201(sessionParams.cancel_url, user.id, key) : sessionParams.cancel_url
    const marcado = cancel !== sessionParams.cancel_url
    return createCheckoutWithPublicPromoTruth(
      promisedPublicPromo,
      promisedPublicPromoVerified,
      () => stripe.checkout.sessions.create(
        marcado ? { ...sessionParams, cancel_url: cancel } : sessionParams,
        { idempotencyKey: marcado ? key + ':volta0201' : key },
      ),
    )
  }
  const createCheckoutSessionFor = (finalCustomerId: string) => {
    return issueSessionFor(finalCustomerId).catch(async (error: unknown) => {
      // O cupom do 1º mês foi apagado na Stripe depois de conferido aqui: confere agora e tenta uma vez. A chave muda porque a Stripe devolve de novo o erro da primeira.
      const coupon = monthlyFirstMonthApplied && firstMonthCouponGone(error) ? await ensureMonthlyFirstMonthCoupon(undefined, monthlyFirstMonth.campaign, { recheck: true }) : null
      if (!coupon) throw error
      sessionParams.discounts = [{ coupon }]
      couponRetry = ':coupon'
      return issueSessionFor(finalCustomerId)
    })
  }

  async function checkFilmBeforeIssue(order: FilmCompleteIntent, owner: string) {
    const db = filmCompleteAdmin()
    const current = db && await loadFilmCompleteIntent(db, owner, order.id).catch(() => null)
    if (!current) return NextResponse.redirect(`${appUrl}/film-complete?intent=${order.id}&cancelled=1`)
    if (!canCheckoutFilm(current, owner)) return NextResponse.redirect(`${appUrl}/film-complete?intent=${order.id}`)
  }
  if (filmCompleteIntent) {
    // Customer and promotion checks can take long enough for a payment in
    // another tab to arrive. Check the saved order again before issuing a link.
    const stop = await checkFilmBeforeIssue(filmCompleteIntent, user.id)
    if (stop !== undefined) return stop
  }
  let session: Stripe.Checkout.Session
  try {
    session = await createCheckoutSessionFor(customerId)
  } catch (sessionErr) {
    const stripeErr = sessionErr as { message?: string; code?: string }
    if (monthlyFirstMonthApplied && monthlyFirstMonth.campaign === 'january' && firstMonthCouponGone(sessionErr)) {
      failureContext = { ...checkoutMetadata, monthly_first_month_3h_failure: 'coupon_unavailable' }
      return isGet ? redirectError(JANUARY_2027_UNAVAILABLE_NOTICE) : jsonError(JANUARY_2027_UNAVAILABLE_NOTICE, 503)
    }
    const isCurrencyMismatch =
      typeof stripeErr?.message === 'string' &&
      stripeErr.message.toLowerCase().includes('cannot combine currencies')

    if (isCurrencyMismatch) {
      console.warn('[stripe/checkout] currency mismatch — creating new customer and retrying')
      try {
        const priorCustomerId = typeof sessionParams.customer === 'string' ? sessionParams.customer : customerId
        const repairCustomerHash = createHash('sha256')
          .update(`${user.id}:${chargeCurrency}:${priorCustomerId}`)
          .digest('hex')
          .slice(0, 32)
        const newCustomer = await stripe.customers.create(
          {
            email: profile.email ?? user.email ?? '',
            metadata: { supabase_user_id: user.id, currency_repair: chargeCurrency },
          },
          { idempotencyKey: `kineo-customer-currency-v1:${repairCustomerHash}` },
        )
        const { error: repairPersistError } = await supabase
          .from('profiles')
          .update({ stripe_customer_id: newCustomer.id })
          .eq('id', user.id)
        if (repairPersistError) {
          console.error('[stripe/checkout] currency repair Customer persistence failed:', repairPersistError.message)
        }
        // Recompute from the final Customer so concurrent repairs and the next
        // request using the repaired profile all converge on the same Session.
        if (filmCompleteIntent) {
          const stop = await checkFilmBeforeIssue(filmCompleteIntent, user.id)
          if (stop !== undefined) return stop
        }
        session = await createCheckoutSessionFor(newCustomer.id)
      } catch (retryErr) {
        const msg = retryErr instanceof Error ? retryErr.message : String(retryErr)
        console.error('[stripe/checkout] currency mismatch retry failed:', msg)
        return isGet
          ? redirectError(`Payment session failed: ${msg || 'Please try again'}`)
          : jsonError(`Payment session failed: ${msg || 'Please try again'}`, 500)
      }
    } else {
      const msg = sessionErr instanceof Error ? sessionErr.message : String(sessionErr)
      console.error('[stripe/checkout] Session creation error:', msg)
      return isGet
        ? redirectError(`Payment session failed: ${msg || 'Please try again'}`)
        : jsonError(`Payment session failed: ${msg || 'Please try again'}`, 500)
    }
  }

  if (promisedPublicPromoVerified) {
    // A Stripe Session now exists with the verified promotion in `discounts`.
    // Only this boundary upgrades telemetry from `verified` to `applied`.
    checkoutMetadata = {
      ...checkoutMetadata,
      ...publicPromoTruthMetadata(promisedPublicPromo, 'applied'),
    }
    failureContext = { ...checkoutMetadata }
  }
  // KINEO-CLARITY-WELCOME20-2026-10-12 — o automático também só vira 'applied' depois que a sessão existe.
  if (autoWelcome20Applied) {
    checkoutMetadata = {
      ...checkoutMetadata,
      ...publicPromoTruthMetadata('welcome_first_month_20', 'applied'),
    }
    failureContext = { ...checkoutMetadata }
  }

  const pricingTaps = pricingTapMetadata(req.nextUrl.searchParams)
  await recordCheckoutEvent(
    'checkout_started',
    user.id,
    {
      ...checkoutMetadata,
      ...pricingTaps,
      ...(doorFilm ? { film_door_2912: true } : {}),
      intro_applied: discountApplied && intro,
      private_offer_applied: privatePackPromo && discountApplied,
      affiliate_discount_applied: affiliateDiscountApplied || checkoutMetadata.affiliate_discount_applied === true,
      affiliate_code: checkoutMetadata.affiliate_code ?? affiliateOffer?.code ?? null,
      public_promo_applied: promisedPublicPromoVerified || autoWelcome20Applied || affiliateDiscountApplied || checkoutMetadata.affiliate_discount_applied === true,
      // KINEO-CLARITY-WELCOME20-2026-10-12 — de onde veio o desconto: o link/cartão com ?promo=WELCOME20 ou o automático.
      public_promo_source: affiliateDiscountApplied ? AFFILIATE_LINK_PROMO_SOURCE : autoWelcome20Applied
        ? WELCOME20_AUTO_SOURCE
        : promisedPublicPromoVerified ? WELCOME20_REQUESTED_SOURCE : checkoutMetadata.public_promo_source ?? null,
      stripe_session_id: session.id,
      ...(SEGUNDO_NA_VOLTA_0201 === 'public' ? assinaturas0201(user.id, browserSessionId, session.id,
        session.cancel_url, checkoutReferer?.split(/[?#]/, 1)[0] ?? null, req.nextUrl.searchParams.get('saida0201')) : {}),
      ...(episodeAttemptHash ? { episode_attempt_hash: episodeAttemptHash } : {}),
      // KINEO-MENSAL-3H-0911 — os 30% do 1º mês (3 h da conta nova): aplicado ou o motivo de não ter sido; o fim da janela desta conta.
      monthly_first_month_3h_applied: monthlyFirstMonthApplied,
      monthly_first_month_3h: monthlyFirstMonth.reason,
      monthly_first_month_3h_ends_at: monthlyFirstMonth.endsAtMs !== null ? new Date(monthlyFirstMonth.endsAtMs).toISOString() : null,
      monthly_first_month_3h_first_charge_minor: monthlyFirstMonthApplied ? monthlyFirstMonthMinor(chargeAmount, monthlyFirstMonth.percentOff) : null,
      // The policy window below can be longer than this session. Measure the
      // returned lifetime once, without changing the payment or its expiry.
      checkout_session_lifetime_seconds: Number.isSafeInteger(session.created) && session.created > 0 &&
        Number.isSafeInteger(session.expires_at) && session.expires_at > session.created
        ? session.expires_at - session.created : null,
      checkout_session_window_hours: RECURRING_CHECKOUT_WINDOW_HOURS,
      checkout_session_window_version: RECURRING_CHECKOUT_WINDOW_VERSION,
    },
    browserSessionId ?? undefined,
  )
  // KINEO-OFERTA-3H-0411 — o funil da oferta nomeado: só depois que a sessão da Stripe COM o preço existe.
  if (annualOffer) {
    await recordCheckoutEvent(
      annualOffer.kind === 'black_friday_2026' ? BF2026_EVENTS.checkoutStarted : ANNUAL_WELCOME_APPLIED_EVENT,
      user.id,
      {
        tier,
        billing,
        stripe_session_id: session.id,
        annual_offer: annualOffer.kind,
        annual_offer_ends_at: new Date(annualOffer.endsAtMs).toISOString(),
        charged_minor: chargeAmount,
        currency: chargeCurrency,
        intent_campaign: intentCampaign ?? null,
        ...(mrrCampaign ? { mrr_campaign: mrrCampaign } : {}),
      },
      browserSessionId ?? undefined,
    )
  }
  // KINEO-CHECKOUT-CLAREZA-1610 — a sessão da Stripe com -20% existe: a pessoa está VENDO a oferta. Se o relógio dela
  // ainda não tinha começado (chegou por link direto, sem passar pela faixa/cartão/convite), começa agora. Falha = nada.
  if (welcome20DeadlineStart && (promisedPublicPromoVerified || autoWelcome20Applied)) {
    const deadlineDb = welcome20DeadlineDb()
    if (deadlineDb) {
      await startWelcome20Deadline(deadlineDb, {
        userId: user.id,
        eventId: welcome20DeadlineUuid(createHash('sha256').update(welcome20DeadlineIdSeed(user.id)).digest('hex')),
        surface: 'checkout',
        nowMs: Date.now(),
      }).catch(() => undefined)
    }
  }

  const response = isGet
    ? NextResponse.redirect(session.url!)
    : NextResponse.json({ url: session.url, ...(welcome20DeadlineNotice ? { notice: WELCOME20_DEADLINE_ENDED_NOTICE } : {}) }) // KINEO-CHECKOUT-CLAREZA-1610
  return rememberRecurringCheckout(response, session.id)
}

// ─── KINEO-COMPRA-SEM-LOGIN-2026-10-06 — assinatura aberta por quem ainda não tem conta ──────────────────────
// Chamada SÓ de dentro de buildAndRedirect, no ramo sem sessão, quando guestCheckoutFallbackReason() devolveu null.
// Tudo o que define preço chega pronto do caminho logado (tier, billing, unitAmount, currency, region, interval,
// checkoutValueContext são as MESMAS variáveis); a moeda de liquidação usa a mesma conta (guestSettlement). O que
// muda é só o que depende da conta: sem `customer`, sem supabase_user_id — o webhook acha ou cria o dono pelo e-mail
// que a Stripe coletar (lib/stripe/guestCheckout.ts → resolveGuestCheckoutOwner). Não abriu → { ok: false } e quem
// chama segue o caminho de hoje (cadastro antes); nunca uma tela de erro que hoje não existiria.
async function buildGuestSubscriptionAndRedirect(
  req: NextRequest,
  ctx: {
    appUrl: string
    tier: PlanTier
    billing: Billing
    isAnnual: boolean
    interval: 'month' | 'year'
    unitAmount: number
    currency: Currency
    region: PriceRegion
    country: string
    intro: boolean
    intentCampaign: string | null
    mrrCampaign?: string | null
    browserSessionId: string | null
    checkoutMetadata: Record<string, unknown>
    checkoutValueContext: ReturnType<typeof buildCheckoutValueContext>
    regraDoCredito: RegraDoCredito // KINEO-CREDITO-POR-SEGUNDO-2612
    /** KINEO-CUPOM-CONVIDADO-2026-10-07 — a oferta de boas-vindas liberada pela régua; null = compra sem cupom. */
    affiliateOffer: AffiliateLinkOffer | null
    /** KINEO-OFERTA-3H-0411 — o carimbo da Black Friday (o unitAmount já vem no preço dela); null = compra normal. */
    annualOfferMetadata: Record<string, string> | null
    welcomePromo: { kind: PromisedPublicPromoKind; requestedCode: string; auto?: true } | null
  },
): Promise<
  | { ok: true; response: NextResponse }
  | { ok: false; failure: { reason: GuestCheckoutFailureReason; detail: Record<string, unknown> } }
> {
  // ═══ KINEO-CUPOM-CONVIDADO-2026-10-07 — o desconto de boas-vindas, confirmado ANTES de abrir a sessão ═══════════
  // A MESMA verificação do caminho logado (resolvePromisedPublicPromo: código WELCOME20 ativo, cupom KINEO_WELCOME20 de
  // 20% "once", sem restrição de cliente, valor mínimo ou moeda) e o MESMO recorte (Creator/Studio, mensal). Só leitura
  // na Stripe. Qualquer recusa = { ok: false } com o motivo no formato do logado → quem chama devolve o visitante ao
  // cadastro (nunca pior que hoje: de lá, o caminho logado faz exatamente o que já fazia com este link).
  let welcome: GuestWelcomePromoApplied | null = null
  // KINEO-CLARITY-WELCOME20-2026-10-12 — o WELCOME20 automático (sem ?promo=): recusado pela Stripe, o convidado segue a
  // preço cheio (ninguém prometeu nada naquele clique); o pedido explícito continua voltando ao cadastro, como antes.
  let autoWelcomeFallback: PublicPromoFailureReason | null = null
  const partnerEligible = affiliateDiscountEligible({
    tier: ctx.tier, isAnnual: ctx.isAnnual, affiliatePresent: ctx.affiliateOffer !== null,
    discountApplied: false, intro: ctx.intro,
    promoRequested: Boolean(ctx.welcomePromo && !ctx.welcomePromo.auto),
  })
  if (ctx.welcomePromo?.auto === true && !partnerEligible) {
    const auto = ctx.welcomePromo
    const autoResolution = guestWelcomePromoShapeOk({ tier: ctx.tier, isAnnual: ctx.isAnnual })
      ? await resolvePromisedPublicPromo(
          auto.kind,
          ctx.unitAmount,
          () => loadGuestWelcomePromoCandidate(stripe, { kind: auto.kind, code: auto.requestedCode, nowMs: Date.now() }),
        )
      : { status: 'rejected' as const, reason: 'invalid_checkout_shape' as const }
    if (autoResolution.status === 'rejected') {
      console.warn('[stripe/checkout] WELCOME20 automático (convidado) não confirmado; segue a preço cheio:', autoResolution.reason)
      autoWelcomeFallback = autoResolution.reason
    } else {
      welcome = {
        kind: auto.kind,
        requestedCode: auto.requestedCode,
        promotionCodeId: autoResolution.promotionCodeId,
        firstChargeMinor: autoResolution.firstChargeMinor,
      }
    }
  } else if (ctx.welcomePromo && !ctx.welcomePromo.auto) {
    const offer = ctx.welcomePromo
    if (!guestWelcomePromoShapeOk({ tier: ctx.tier, isAnnual: ctx.isAnnual })) {
      return { ok: false, failure: { reason: 'welcome_promo_unavailable', detail: publicPromoTruthMetadata(offer.kind, 'failed', 'invalid_checkout_shape') } }
    }
    const resolution = await resolvePromisedPublicPromo(
      offer.kind,
      ctx.unitAmount,
      () => loadGuestWelcomePromoCandidate(stripe, { kind: offer.kind, code: offer.requestedCode, nowMs: Date.now() }),
    )
    if (resolution.status === 'rejected') {
      return { ok: false, failure: { reason: 'welcome_promo_unavailable', detail: publicPromoTruthMetadata(offer.kind, 'failed', resolution.reason) } }
    }
    welcome = {
      kind: offer.kind,
      requestedCode: offer.requestedCode,
      promotionCodeId: resolution.promotionCodeId,
      firstChargeMinor: resolution.firstChargeMinor,
    }
  }

  const plan = { ...TIERS[ctx.tier], credits: creditosDoPlano(ctx.tier, ctx.regraDoCredito) } // KINEO-CREDITO-POR-SEGUNDO-2612
  const settlement = guestSettlement({
    tier: ctx.tier,
    isAnnual: ctx.isAnnual,
    unitAmount: ctx.unitAmount,
    ipCountry: ctx.country,
    acceptLanguage: req.headers.get('accept-language'),
    forcedCurrency: req.nextUrl.searchParams.get('currency'),
    annualOffer: ctx.annualOfferMetadata !== null, // KINEO-OFERTA-3H-0411
  })
  // O segredo deste navegador: reaproveitado se já existe (dois cliques = mesma sessão Stripe), novo senão. Só o
  // sha256 vai para a Stripe; o login de uso único exige o cookie que bate com ele.
  const nonce = readGuestNonce(req.cookies.get(GUEST_CHECKOUT_NONCE_COOKIE)?.value) ?? mintGuestNonce()
  const nonceHash = guestNonceHash(nonce)
  const checkoutWindow = Math.floor(Date.now() / (CHECKOUT_IDEMPOTENCY_BUCKET_SECONDS * 1000))
  const affiliateCode = normalizeAffiliateCode(req.cookies.get('sf_aff')?.value)
  const affiliateClickId = normalizeAffiliateClickId(req.cookies.get('sf_aff_click')?.value)
  const rewardfulReferral = req.cookies.get('rewardful_referral')?.value?.trim() || null
  const autopilotPriceId = ctx.tier === 'autopilot' && settlement.chargeCurrency === 'usd'
    ? autopilotPriceIdOverride(ctx.currency)
    : null

  const { params, affiliateSystem } = buildGuestSubscriptionSessionParams({
    appUrl: ctx.appUrl,
    tier: ctx.tier,
    billing: ctx.billing,
    interval: ctx.interval,
    unitAmount: ctx.unitAmount,
    listCurrency: ctx.currency,
    region: ctx.region,
    chargeCurrency: settlement.chargeCurrency,
    chargeAmount: settlement.chargeAmount,
    settlementReason: settlement.settlementReason,
    ipCountry: ctx.country,
    planName: plan.name,
    lineItemDescription: withCheckoutPaymentGuidance(
      ctx.checkoutValueContext.lineItemDescription ?? annualLineItemDescription({ billing: ctx.billing, tier: ctx.tier, credits: plan.credits, kling4Paid: KLING4_PAID_LIVE, regra: ctx.regraDoCredito }) ?? plan.description, // KINEO-VALOR-NO-CHECKOUT-3110
    ),
    imageUrl: CHECKOUT_VISUAL_PROOF.imageUrl,
    planCredits: plan.credits,
    creditRule: ctx.regraDoCredito, // KINEO-CREDITO-POR-SEGUNDO-2612
    introRequested: ctx.intro,
    mrrCampaign: ctx.mrrCampaign ?? null,
    intentCampaign: ctx.intentCampaign,
    valueContext: {
      version: ctx.checkoutValueContext.version,
      variant: ctx.checkoutValueContext.variant,
      outputCount: ctx.checkoutValueContext.outputCount,
      submitMessage: ctx.checkoutValueContext.submitMessage,
    },
    paymentGuidanceVersion: CHECKOUT_PAYMENT_GUIDANCE_VERSION,
    visualProofVersion: CHECKOUT_VISUAL_PROOF.version,
    windowHours: RECURRING_CHECKOUT_WINDOW_HOURS,
    windowVersion: RECURRING_CHECKOUT_WINDOW_VERSION,
    expiresAt: recurringCheckoutExpiresAt(checkoutWindow),
    nonceHash,
    affiliateCode,
    affiliateClickId,
    rewardfulReferral,
    autopilotPriceId,
    welcomePromo: welcome,
    annualOfferMetadata: ctx.annualOfferMetadata, // KINEO-OFERTA-3H-0411
  })

  const pricingTaps = pricingTapMetadata(req.nextUrl.searchParams)
  if (pricingTaps !== null && params.cancel_url) params.cancel_url += '&from=home_plans'
  // The hosted field cannot enforce monthly-only coupons; gate it before Stripe.
  if (!subscriptionAcceptsManualPromotions(ctx.tier, ctx.isAnnual)) {
    delete params.allow_promotion_codes
    if (params.after_expiration?.recovery) params.after_expiration.recovery.allow_promotion_codes = false
  }
  let affiliateDiscountApplied = false
  if (partnerEligible && !params.discounts?.length && ctx.affiliateOffer) {
    const coupon = await ensureAffiliateBaseCoupon()
    if (coupon) {
      params.discounts = [{ coupon }]
      delete params.allow_promotion_codes
      if (params.after_expiration?.recovery) params.after_expiration.recovery.allow_promotion_codes = false
      affiliateDiscountApplied = true
      const partnerMetadata = {
        public_promo_source: AFFILIATE_LINK_PROMO_SOURCE,
        affiliate_discount_applied: 'true',
        affiliate_code: ctx.affiliateOffer.code,
      }
      Object.assign(params.metadata!, partnerMetadata)
      Object.assign(params.subscription_data!.metadata!, partnerMetadata)
      params.custom_text!.submit = {
        message: `${affiliateOfferCopy(req.nextUrl.searchParams.get('ui_lang') ?? req.headers.get('accept-language') ?? 'en', ctx.affiliateOffer.partnerName)}. ${affiliateOfferScopeCopy(req.nextUrl.searchParams.get('ui_lang') ?? req.headers.get('accept-language') ?? 'en')} ${ctx.checkoutValueContext.submitMessage}`,
      }
      params.success_url = buildGuestCheckoutSuccessUrl({
        appUrl: ctx.appUrl, tier: ctx.tier, currency: settlement.chargeCurrency,
        amount: Math.round(settlement.chargeAmount * 0.5),
      })
    }
  }
  // The holiday and January offers also cover a purchase without an account. The partner's discount and any requested code win, as they do when signed in.
  let guestFirstMonth: Record<string, unknown> = {}
  const guestDecision = monthlyFirstMonthDecision({
    live: MONTHLY_FIRST_MONTH_3H_LIVE, tier: ctx.tier, isAnnual: ctx.isAnnual, signedIn: false, accountCreatedAt: null, hasPaid: null, nowMs: Date.now(),
    affiliateOfferWins: partnerEligible, otherDiscount: Boolean(ctx.welcomePromo && !ctx.welcomePromo.auto) || Boolean(params.discounts?.length),
  })
  if (guestDecision.apply && guestDecision.endsAtMs !== null) {
    const coupon = await ensureMonthlyFirstMonthCoupon(undefined, guestDecision.campaign)
    // In January the page showed half price: without the coupon this never becomes a full-price purchase. The caller sends the visitor back to the plans, with the reason.
    if (!coupon && guestDecision.campaign === 'january') return { ok: false, failure: { reason: 'first_month_unavailable', detail: {} } }
    if (coupon) {
      params.discounts = [{ coupon }]
      delete params.allow_promotion_codes
      // Same rule as signed in: a session with a dated offer has no 30-day recovery copy and closes with the window.
      Object.assign(params, { after_expiration: annualOfferSessionRecovery(true)! })
      params.expires_at = monthlyFirstMonthSessionExpiresAt({ defaultExpiresAtSec: Number(params.expires_at), endsAtMs: guestDecision.endsAtMs, bucketStartSec: checkoutWindow * CHECKOUT_IDEMPOTENCY_BUCKET_SECONDS })
      const stamp = monthlyFirstMonthStamp(guestDecision.endsAtMs)
      Object.assign(params.metadata!, stamp)
      Object.assign(params.subscription_data!.metadata!, stamp)
      params.custom_text!.submit = {
        message: `${monthlyFirstMonthSubmitLine(settlement.chargeCurrency === 'brl' ? formatSettlementMoney('brl', settlement.chargeAmount) : formatCheckoutMoney('usd', settlement.chargeAmount), guestDecision.percentOff)} ${ctx.checkoutValueContext.submitMessage}`,
      }
      params.success_url = buildGuestCheckoutSuccessUrl({
        appUrl: ctx.appUrl, tier: ctx.tier, currency: settlement.chargeCurrency, amount: monthlyFirstMonthMinor(settlement.chargeAmount, guestDecision.percentOff),
      })
      guestFirstMonth = { ...stamp, monthly_first_month_3h_applied: true, monthly_first_month_3h: 'applied', monthly_first_month_3h_first_charge_minor: monthlyFirstMonthMinor(settlement.chargeAmount, guestDecision.percentOff) }
    }
  }
  const guestMetadata: Record<string, unknown> = {
    ...ctx.checkoutMetadata,
    ...guestFirstMonth,
    settlement_currency: settlement.chargeCurrency,
    settlement_reason: settlement.settlementReason,
    settlement_amount_minor: settlement.chargeAmount,
    list_price_usd_minor: ctx.unitAmount,
    guest_checkout: true,
    guest_checkout_version: GUEST_CHECKOUT_VERSION,
    affiliate_system: affiliateSystem,
    affiliate_code_present: Boolean(affiliateCode),
    affiliate_discount_applied: affiliateDiscountApplied,
    affiliate_code: ctx.affiliateOffer?.code ?? null,
    ...(affiliateDiscountApplied ? { public_promo_source: AFFILIATE_LINK_PROMO_SOURCE } : {}),
    // Com o desconto de boas-vindas, o funil diz o mesmo que o caminho logado diz depois de criar a sessão ('applied' +
    // o 1º mês). Sem ele, nenhuma chave muda.
    ...(welcome
      ? { ...publicPromoTruthMetadata(welcome.kind, 'applied'), public_promo_first_charge_minor: welcome.firstChargeMinor }
      : {}),
    // KINEO-CLARITY-WELCOME20-2026-10-12 — de onde veio o desconto (ou por que o automático não entrou).
    ...(welcome
      ? { public_promo_source: ctx.welcomePromo?.auto === true ? WELCOME20_AUTO_SOURCE : WELCOME20_REQUESTED_SOURCE }
      : autoWelcomeFallback
        ? { public_promo_auto: 'fallback_full_price', public_promo_auto_failure_reason: autoWelcomeFallback }
        : {}),
  }

  let session: Stripe.Checkout.Session
  // A mesma última trava do caminho logado: oferta prometida e não verificada nunca vira sessão (sem oferta, só cria).
  const openGuestSession = (retry = '') => createCheckoutWithPublicPromoTruth(
    welcome?.kind ?? null,
    welcome !== null,
    () => stripe.checkout.sessions.create(params, {
      idempotencyKey: guestCheckoutIdempotencyKey(params, {
        nonceHash,
        window: checkoutWindow,
        unitAmount: ctx.unitAmount,
        listCurrency: ctx.currency,
        introRequested: ctx.intro,
      }) + retry,
    }),
  )
  const firstMonthApplied = guestFirstMonth.monthly_first_month_3h_applied === true
  try {
    try {
      session = await openGuestSession()
    } catch (error) {
      // As when signed in: the first month coupon was deleted in Stripe after this server checked it. Check again and try once.
      const coupon = firstMonthApplied && firstMonthCouponGone(error) ? await ensureMonthlyFirstMonthCoupon(undefined, guestDecision.campaign, { recheck: true }) : null
      if (!coupon) throw error
      params.discounts = [{ coupon }]
      session = await openGuestSession(':coupon')
    }
  } catch (sessionErr) {
    if (firstMonthApplied && guestDecision.campaign === 'january' && firstMonthCouponGone(sessionErr)) return { ok: false, failure: { reason: 'first_month_unavailable', detail: guestStripeErrorShape(sessionErr) } }
    // Nunca pior que hoje: quem chama devolve o visitante ao cadastro (o caminho de hoje). Sem a mensagem crua da
    // Stripe no evento (pode ecoar e-mail ou ids); só tipo, código e status.
    console.error('[stripe/checkout] guest Session creation error — falling back to sign-up first')
    return { ok: false, failure: { reason: 'stripe_session_failed', detail: guestStripeErrorShape(sessionErr) } }
  }
  if (!session?.url) {
    return { ok: false, failure: { reason: 'stripe_session_without_url', detail: { stripe_session_id: session?.id ?? null } } }
  }

  // O par canônico do funil (checkout_started, mesmo id determinístico do logado) + o evento próprio do convidado.
  const startedMetadata = {
    ...guestMetadata,
    ...pricingTaps,
    intro_applied: false,
    private_offer_applied: false,
    public_promo_applied: welcome !== null || affiliateDiscountApplied,
    stripe_session_id: session.id,
    checkout_session_window_hours: RECURRING_CHECKOUT_WINDOW_HOURS,
    checkout_session_window_version: RECURRING_CHECKOUT_WINDOW_VERSION,
  }
  await recordCheckoutEvent('checkout_started', null, startedMetadata, ctx.browserSessionId ?? undefined)
  await recordCheckoutEvent(GUEST_CHECKOUT_EVENTS.started, null, startedMetadata, ctx.browserSessionId ?? undefined)
  if (ctx.annualOfferMetadata) await recordCheckoutEvent(BF2026_EVENTS.checkoutStarted, null, startedMetadata, ctx.browserSessionId ?? undefined) // KINEO-OFERTA-3H-0411

  // Sem o cookie de retomada (kineo_checkout_session): a retomada é autenticada e checa o dono pela metadata, que
  // aqui só existe depois do pagamento.
  const response = NextResponse.redirect(session.url)
  response.cookies.set({
    name: GUEST_CHECKOUT_NONCE_COOKIE,
    value: nonce,
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: GUEST_CHECKOUT_NONCE_MAX_AGE_SECONDS,
  })
  return { ok: true, response }
}

/** Forma fechada de um erro da Stripe para o evento de fallback: nunca a mensagem (pode carregar e-mail ou ids). */
function guestStripeErrorShape(error: unknown): Record<string, unknown> {
  const e = error as { type?: unknown; code?: unknown; statusCode?: unknown } | null
  return {
    stripe_error_type: typeof e?.type === 'string' ? e.type.slice(0, 64) : error instanceof Error ? error.name.slice(0, 64) : 'unknown',
    stripe_error_code: typeof e?.code === 'string' ? e.code.slice(0, 64) : null,
    stripe_status: typeof e?.statusCode === 'number' ? e.statusCode : null,
  }
}

// ─── One-time Starter Pack checkout (mode: 'payment') ────────────────────────
// #473 — $4.90 (USD) one-time. No recurring, no Stripe product: inline
// price_data + metadata.pack_credits that the webhook reads to grant credits
// (currency-proof). client_reference_id kept for the legacy webhook path.
// KINEO-PRICING-V3D-2026-07-26 — grant is now 30 credits (1 AI-generated video
// + 10 Fast), not 10. See PACK_CREDITS in lib/checkoutPricing.ts.
async function buildPackAndRedirect(req: NextRequest, isGet: boolean): Promise<NextResponse> {
  const appUrl = req.nextUrl.origin
  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — the one-time SKUs emitted NO server-side
  // telemetry at all, which is why starter_pack_checkout_clicked (40 events)
  // had no matching checkout_attempted/checkout_started to compare against.
  const browserSessionId = browserSessionIdFrom(req)
  let failureUserId: string | null = null
  const skuContext: Record<string, unknown> = { sku: 'starter10', mode: 'payment' }

  async function redirectError(msg: string) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...skuContext, stage: 'redirect', reason: checkoutFailureReason(msg) },
      browserSessionId,
    )
    return NextResponse.redirect(`${appUrl}/pricing?checkout_error=${encodeURIComponent(msg)}`)
  }
  async function jsonError(msg: string, status: number) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...skuContext, stage: 'json', status, reason: checkoutFailureReason(msg) },
      browserSessionId,
    )
    return NextResponse.json({ error: msg }, { status })
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('[stripe/checkout] STRIPE_SECRET_KEY is not set')
    return isGet
      ? redirectError('Payment service is not configured. Please contact support.')
      : jsonError('Payment service is not configured. Please contact support.', 500)
  }

  const country = req.headers.get('x-vercel-ip-country') ?? 'US'
  const currency: Currency = resolveCheckoutCurrency(country)
  const unitAmount = PACK_PRICES[currency]
  skuContext.currency = currency
  skuContext.unit_amount = unitAmount
  // KINEO-MOEDA-LOCAL-2026-09-09 — preço de lista em USD; a sessão nasce na
  // moeda do país (Brasil = reais pela fórmula da casa, terminando em ,90).
  // Pix aparece sozinho nas sessões em BRL de pagamento único (mode 'payment').
  const settlement = resolveSettlementCurrency({
    ipCountry: req.headers.get('x-vercel-ip-country') ?? 'US',
    acceptLanguage: req.headers.get('accept-language'),
    forced: req.nextUrl.searchParams.get('currency'),
  })
  const chargeCurrency = settlement.currency
  const chargeAmount = settlementAmountMinor(unitAmount, chargeCurrency)
  skuContext.settlement_currency = chargeCurrency
  skuContext.charge_amount = chargeAmount
  // KINEO-PACK-INTENT-2026-09-23 — ver intentCampaignFrom(): a campanha entra
  // na metadata da sessão (o webhook copia para payment_success) e em TODOS os
  // eventos do pack, do checkout_attempted em diante (a v1 de 23/09 lia a
  // campanha depois do primeiro recordCheckoutEvent e o topo do funil saía
  // sem ela). Só quando presente.
  const packIntentCampaign = intentCampaignFrom(req)
  if (packIntentCampaign) skuContext.intent_campaign = packIntentCampaign
  const packMrrCampaign = mrrCampaignFrom(req)
  if (packMrrCampaign) skuContext.mrr_campaign = packMrrCampaign

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  failureUserId = user?.id ?? null
  await recordCheckoutEvent('checkout_attempted', user?.id ?? null, skuContext, browserSessionId)
  if (authError || !user) {
    await recordCheckoutEvent('checkout_auth_required', null, skuContext, browserSessionId)
    // KINEO-CHECKOUT-RESUME-2026-07-07 — carry the full pack checkout URL through
    // login so the purchase resumes automatically after sign-in (see buildAndRedirect).
    // `resumed=1` = loop guard (visible error instead of login↔checkout forever).
    if (!isGet) return jsonError('You must be signed in to buy the Starter Pack.', 401)
    if (req.nextUrl.searchParams.get('resumed') === '1') {
      return redirectError('We could not confirm your sign-in. Please sign in and try again.')
    }
    const resume = `${req.nextUrl.pathname}${req.nextUrl.search}${req.nextUrl.search ? '&' : '?'}resumed=1`
    return NextResponse.redirect(`${appUrl}/login?reason=checkout&redirect=${encodeURIComponent(resume)}`)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('email, stripe_customer_id')
    .eq('id', user.id)
    .single()

  // KINEO-WM-CHECKOUT-2026-07-07 — the post-render "remove watermark" CTA sends
  // ?return=wm so Stripe returns the buyer to /generate?wm_unlock=1 (instead of
  // /checkout/success). The generator then re-renders the SAME just-made Fast
  // video WITHOUT the watermark and swaps it into the preview. Any other pack
  // purchase keeps the normal success page.
  const returnTo = req.nextUrl.searchParams.get('return')
  // KINEO-PACK-RESUME-2026-09-23 — `?return=studio`: quem compra o pack de
  // dentro do Studio volta para o Studio. Hoje o padrão cai em /checkout/success,
  // que espera uma ASSINATURA: lib/growth/checkoutSuccessEntitlement.ts:34-37
  // devolve 'plan_pending' enquanto `plan` não for pago — e o pack nunca muda o
  // plano, então o comprador do pack fica preso no "preparando sua conta" para
  // sempre, com o crédito já na conta. O ramo 'wm' e o padrão ficam intocados.
  const packSuccessUrl =
    returnTo === 'wm'
      ? `${appUrl}/generate?wm_unlock=1&session_id={CHECKOUT_SESSION_ID}`
      : returnTo === 'studio'
        ? `${appUrl}/studio/create?resume=wall_v1&pack=starter&session_id={CHECKOUT_SESSION_ID}`
        : `${appUrl}/checkout/success?success=true&pack=starter&currency=${currency}&amount=${unitAmount}&session_id={CHECKOUT_SESSION_ID}`

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: chargeCurrency,
          product_data: { name: STARTER_PACK.name, description: STARTER_PACK.description },
          unit_amount: chargeAmount,
        },
        quantity: 1,
      },
    ],
    client_reference_id: user.id,
    success_url: packSuccessUrl,
    cancel_url: `${appUrl}/generate`,
    // KINEO-AVULSO-GARANTIA-2810 — "refazemos ou devolvemos" sob o botão de pagar da Stripe (copy que o suporte honra à
    // mão; preço, crédito e webhook intocados). Entra na chave de idempotência abaixo: parâmetro novo ⇒ chave nova.
    custom_text: { submit: { message: FIRST_FILM_GUARANTEE.en } },
    metadata: {
      supabase_user_id: user.id,
      pack: 'starter10',
      pack_credits: String(STARTER_PACK.credits),
      ...(packIntentCampaign ? { intent_campaign: packIntentCampaign } : {}),
      ...(packMrrCampaign ? { mrr_campaign: packMrrCampaign } : {}),
    },
  }
  // Attach the saved customer when present (cleaner receipts); else use email.
  if (profile?.stripe_customer_id) sessionParams.customer = profile.stripe_customer_id
  else sessionParams.customer_email = profile?.email ?? user.email ?? undefined

  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — one click = at most one Stripe session.
  // Production: 7 pack sessions in 2.8 s from one account (button had no
  // pending state, so the buyer kept clicking).
  const packIdempotencyKey = oneTimeIdempotencyKey({
    sku: 'starter10',
    user_id: user.id,
    currency: chargeCurrency,
    unit_amount: chargeAmount,
    success_url: sessionParams.success_url,
    customer: sessionParams.customer ?? null,
    custom_text: sessionParams.custom_text, // KINEO-AVULSO-GARANTIA-2810
  })

  let session: Stripe.Checkout.Session
  try {
    session = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: packIdempotencyKey })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    // A prior subscription in another currency can trigger "cannot combine
    // currencies" when attaching the customer — retry with email only so the
    // sale never blocks.
    if (msg.toLowerCase().includes('cannot combine currencies')) {
      delete sessionParams.customer
      sessionParams.customer_email = profile?.email ?? user.email ?? undefined
      try {
        // Different params ⇒ different key, otherwise Stripe rejects the reuse.
        session = await stripe.checkout.sessions.create(sessionParams, {
          idempotencyKey: `${packIdempotencyKey}:email`,
        })
      } catch (retryErr) {
        const rmsg = retryErr instanceof Error ? retryErr.message : String(retryErr)
        console.error('[stripe/checkout] pack retry failed:', rmsg)
        return isGet ? redirectError(`Payment session failed: ${rmsg || 'Please try again'}`) : jsonError('Payment session failed.', 500)
      }
    } else {
      console.error('[stripe/checkout] pack session error:', msg)
      return isGet ? redirectError(`Payment session failed: ${msg || 'Please try again'}`) : jsonError('Payment session failed.', 500)
    }
  }

  await recordCheckoutEvent(
    'checkout_started',
    user.id,
    { ...skuContext, stripe_session_id: session.id },
    browserSessionId,
  )
  return isGet ? NextResponse.redirect(session.url!) : NextResponse.json({ url: session.url })
}

// ─── KINEO-OFFER290-2026-07-07 — first-purchase $2.90 offer (mode: 'payment') ─
// $2.90 (USD) one-time. Gated behind OFFER_290_ENABLED and hard-limited to 1
// per account: rejects if the user already used the offer
// (profiles.offer290_used) OR already paid anything (has_paid). Credited by the
// webhook via metadata.pack_credits; the webhook also sets offer290_used.
// KINEO-PRICING-V3D-2026-07-26 — grant is now 20 credits (exactly one Seedance
// render), not 10. See PACK_CREDITS in lib/checkoutPricing.ts.
async function buildStarter290AndRedirect(req: NextRequest, isGet: boolean): Promise<NextResponse> {
  const appUrl = req.nextUrl.origin
  const browserSessionId = browserSessionIdFrom(req)
  let failureUserId: string | null = null
  const skuContext: Record<string, unknown> = { sku: 'starter290', mode: 'payment' }

  async function redirectError(msg: string) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...skuContext, stage: 'redirect', reason: checkoutFailureReason(msg) },
      browserSessionId,
    )
    return NextResponse.redirect(`${appUrl}/generate?checkout_error=${encodeURIComponent(msg)}`)
  }
  async function jsonError(msg: string, status: number) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...skuContext, stage: 'json', status, reason: checkoutFailureReason(msg) },
      browserSessionId,
    )
    return NextResponse.json({ error: msg }, { status })
  }

  // Feature flag OFF → SKU disabled (410 Gone). Nothing can be purchased.
  // KINEO-AVULSO-290-2CHECKOUT-0111 — o SKU só morre com os DOIS interruptores desligados: o banner antigo das 24 h
  // (OFFER_290_ENABLED) ou a saída de resgate para quem travou no checkout (OFFER_290_RESGATE_ENABLED, regra abaixo).
  if (!OFFER_290_ENABLED && !OFFER_290_RESGATE_ENABLED) {
    return isGet
      ? redirectError('This offer is not available.')
      : jsonError('Offer disabled.', 410)
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('[stripe/checkout] STRIPE_SECRET_KEY is not set')
    return isGet ? redirectError('Payment service is not configured. Please contact support.') : jsonError('Payment service is not configured. Please contact support.', 500)
  }

  const country = req.headers.get('x-vercel-ip-country') ?? 'US'
  const currency: Currency = resolveCheckoutCurrency(country)
  const unitAmount = PACK290_PRICES[currency]
  skuContext.currency = currency
  skuContext.unit_amount = unitAmount
  // KINEO-MOEDA-LOCAL-2026-09-09 — preço de lista em USD; a sessão nasce na
  // moeda do país (Brasil = reais pela fórmula da casa, terminando em ,90).
  // Pix aparece sozinho nas sessões em BRL de pagamento único (mode 'payment').
  const settlement = resolveSettlementCurrency({
    ipCountry: req.headers.get('x-vercel-ip-country') ?? 'US',
    acceptLanguage: req.headers.get('accept-language'),
    forced: req.nextUrl.searchParams.get('currency'),
  })
  const chargeCurrency = settlement.currency
  const chargeAmount = settlementAmountMinor(unitAmount, chargeCurrency)
  skuContext.settlement_currency = chargeCurrency
  skuContext.charge_amount = chargeAmount

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  failureUserId = user?.id ?? null
  await recordCheckoutEvent('checkout_attempted', user?.id ?? null, skuContext, browserSessionId)
  if (authError || !user) {
    await recordCheckoutEvent('checkout_auth_required', null, skuContext, browserSessionId)
    // KINEO-CHECKOUT-RESUME-2026-07-07 — resume the offer checkout after sign-in.
    if (!isGet) return jsonError('You must be signed in to claim this offer.', 401)
    if (req.nextUrl.searchParams.get('resumed') === '1') {
      return redirectError('We could not confirm your sign-in. Please sign in and try again.')
    }
    const resume = `${req.nextUrl.pathname}${req.nextUrl.search}${req.nextUrl.search ? '&' : '?'}resumed=1`
    return NextResponse.redirect(`${appUrl}/login?reason=checkout&redirect=${encodeURIComponent(resume)}`)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('email, stripe_customer_id, has_paid, offer290_used')
    .eq('id', user.id)
    .single()

  // Enforce 1-per-account: already claimed the offer, or already paid anything.
  if (profile?.offer290_used === true || profile?.has_paid === true) {
    return isGet
      ? redirectError('You already claimed this one-time offer.')
      : jsonError('Offer already used.', 409)
  }

  // KINEO-AVULSO-290-2CHECKOUT-0111 — com o banner antigo desligado, o US$ 2,90 só existe como resgate: a MESMA regra que
  // decide a tela (lib/offers/offer290Rescue) é conferida aqui, no servidor, antes de abrir a sessão — has_paid=false,
  // plano não pago, offer290_used=false, nenhum payment_success e pelo menos 1 checkout_started anterior. Um link
  // ?pack=starter290 colado por quem nunca abriu um checkout (ou por quem já paga) não vira venda.
  if (!OFFER_290_ENABLED) {
    const svcUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const svcKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const rescue = svcUrl && svcKey
      ? await offer290RescueEligibility(createAdminClient(svcUrl, svcKey, { auth: { persistSession: false, autoRefreshToken: false } }), user.id).catch(() => null)
      : null
    skuContext.offer290_rescue_reason = rescue?.reason ?? 'unreadable'
    if (!rescue?.eligible) {
      return isGet
        ? redirectError('This offer is not available.')
        : jsonError('Offer not available.', 403)
    }
    skuContext.offer290_rescue = true
  }

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: chargeCurrency,
          product_data: { name: STARTER290_PACK.name, description: STARTER290_PACK.description },
          unit_amount: chargeAmount,
        },
        quantity: 1,
      },
    ],
    client_reference_id: user.id,
    success_url: `${appUrl}/checkout/success?success=true&pack=starter290&currency=${currency}&amount=${unitAmount}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/generate`,
    metadata: {
      supabase_user_id: user.id,
      pack: 'starter290',
      pack_credits: String(STARTER290_PACK.credits),
    },
  }
  if (profile?.stripe_customer_id) sessionParams.customer = profile.stripe_customer_id
  else sessionParams.customer_email = profile?.email ?? user.email ?? undefined

  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — one click = at most one Stripe session.
  const offerIdempotencyKey = oneTimeIdempotencyKey({
    sku: 'starter290',
    user_id: user.id,
    currency: chargeCurrency,
    unit_amount: chargeAmount,
    customer: sessionParams.customer ?? null,
  })

  let session: Stripe.Checkout.Session
  try {
    session = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: offerIdempotencyKey })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.toLowerCase().includes('cannot combine currencies')) {
      delete sessionParams.customer
      sessionParams.customer_email = profile?.email ?? user.email ?? undefined
      try {
        session = await stripe.checkout.sessions.create(sessionParams, {
          idempotencyKey: `${offerIdempotencyKey}:email`,
        })
      } catch (retryErr) {
        const rmsg = retryErr instanceof Error ? retryErr.message : String(retryErr)
        console.error('[stripe/checkout] starter290 retry failed:', rmsg)
        return isGet ? redirectError(`Payment session failed: ${rmsg || 'Please try again'}`) : jsonError('Payment session failed.', 500)
      }
    } else {
      console.error('[stripe/checkout] starter290 session error:', msg)
      return isGet ? redirectError(`Payment session failed: ${msg || 'Please try again'}`) : jsonError('Payment session failed.', 500)
    }
  }

  console.log(`[stripe/checkout] starter290 session: user=${user.id.slice(0, 8)} amount=${unitAmount}`)
  await recordCheckoutEvent(
    'checkout_started',
    user.id,
    { ...skuContext, stripe_session_id: session.id },
    browserSessionId,
  )
  return isGet ? NextResponse.redirect(session.url!) : NextResponse.json({ url: session.url })
}

// ─── KINEO-TOPUP-2026-07-06 — AI credit top-up checkout (mode: 'payment') ─────
// Gated to Creator+ (basic/pro). Frees a subscriber who ran out of AI credits
// mid-cycle to buy 1 or 3 more AI videos instead of hitting a wall. Credited by
// the webhook via metadata.pack_credits.
// KINEO-BARRA-DE-CREDITOS-2026-09-23 — a barra (?pack=credits_custom&credits=N) passa pelo MESMO construtor do top-up:
// mesma regra de quem pode comprar, mesma moeda de liquidação (real pela fórmula da casa), mesmo crédito pelo webhook
// (metadata.pack_credits). A quantidade vem do cliente; o PREÇO é sempre recalculado aqui (lib/credits/creditSlider).
async function buildTopupAndRedirect(req: NextRequest, topupId: TopupId | typeof CREDIT_SLIDER_PACK_ID, isGet: boolean, sliderCredits: number | null = null): Promise<NextResponse> {
  const appUrl = req.nextUrl.origin
  const browserSessionId = browserSessionIdFrom(req)
  let failureUserId: string | null = null
  const skuContext: Record<string, unknown> = { sku: topupId, mode: 'payment', ...(topupId === CREDIT_SLIDER_PACK_ID ? { credits: sliderCredits } : {}) }

  async function redirectError(
    msg: string,
    destination: '/studio' | '/pricing' = '/studio', // KINEO-SEM-PORTEIRO-2026-09-03 c
    reasonOverride?: string,
  ) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...skuContext, stage: 'redirect', reason: reasonOverride ?? checkoutFailureReason(msg) },
      browserSessionId,
    )
    return NextResponse.redirect(`${appUrl}${destination}?checkout_error=${encodeURIComponent(msg)}`)
  }
  async function jsonError(msg: string, status: number, reasonOverride?: string) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...skuContext, stage: 'json', status, reason: reasonOverride ?? checkoutFailureReason(msg) },
      browserSessionId,
    )
    return NextResponse.json({ error: msg }, { status })
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('[stripe/checkout] STRIPE_SECRET_KEY is not set')
    return isGet ? redirectError('Payment service is not configured. Please contact support.') : jsonError('Payment service is not configured. Please contact support.', 500)
  }

  const country = req.headers.get('x-vercel-ip-country') ?? 'US'
  const currency: Currency = resolveCheckoutCurrency(country)
  const sliderUsd = topupId === CREDIT_SLIDER_PACK_ID ? sliderPriceUsdMinor(sliderCredits) : null
  if (topupId === CREDIT_SLIDER_PACK_ID && (sliderUsd === null || sliderCredits === null)) {
    const msg = `Choose between ${CREDIT_SLIDER_MIN} and ${CREDIT_SLIDER_MAX.toLocaleString('en-US')} credits.`
    return isGet ? redirectError(msg, '/studio', 'slider_credits_invalid') : jsonError(msg, 400, 'slider_credits_invalid')
  }
  const topup = topupId === CREDIT_SLIDER_PACK_ID
    ? { credits: sliderCredits as number, name: `Kineo — +${(sliderCredits as number).toLocaleString('en-US')} credits`, description: `One-time: ${(sliderCredits as number).toLocaleString('en-US')} credits (${describeSeedanceMix(sliderCredits as number)}). No subscription.`, prices: { usd: sliderUsd as number } as Record<Currency, number> }
    : CREDIT_TOPUPS[topupId]
  const unitAmount = topup.prices[currency]
  skuContext.currency = currency
  skuContext.unit_amount = unitAmount
  // KINEO-MOEDA-LOCAL-2026-09-09 — preço de lista em USD; a sessão nasce na
  // moeda do país (Brasil = reais pela fórmula da casa, terminando em ,90).
  // Pix aparece sozinho nas sessões em BRL de pagamento único (mode 'payment').
  const settlement = resolveSettlementCurrency({
    ipCountry: req.headers.get('x-vercel-ip-country') ?? 'US',
    acceptLanguage: req.headers.get('accept-language'),
    forced: req.nextUrl.searchParams.get('currency'),
  })
  const chargeCurrency = settlement.currency
  const chargeAmount = settlementAmountMinor(unitAmount, chargeCurrency)
  skuContext.settlement_currency = chargeCurrency
  skuContext.charge_amount = chargeAmount

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  failureUserId = user?.id ?? null
  await recordCheckoutEvent('checkout_attempted', user?.id ?? null, skuContext, browserSessionId)
  if (authError || !user) {
    await recordCheckoutEvent('checkout_auth_required', null, skuContext, browserSessionId)
    // KINEO-CHECKOUT-RESUME-2026-07-07 — resume the top-up checkout after sign-in.
    // `resumed=1` = loop guard (visible error instead of login↔checkout forever).
    if (!isGet) return jsonError('You must be signed in to buy credits.', 401)
    if (req.nextUrl.searchParams.get('resumed') === '1') {
      return redirectError('We could not confirm your sign-in. Please sign in and try again.')
    }
    const resume = `${req.nextUrl.pathname}${req.nextUrl.search}${req.nextUrl.search ? '&' : '?'}resumed=1`
    return NextResponse.redirect(`${appUrl}/login?reason=checkout&redirect=${encodeURIComponent(resume)}`)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('email, stripe_customer_id, plan')
    .eq('id', user.id)
    .single()

  // Gate: AI credit top-ups are a Creator/Studio benefit (the AI engine lives on
  // those plans). Free/Starter users are sent to /pricing to subscribe instead.
  if (!canPurchaseCreditTopup(profile?.plan)) {
    return isGet
      ? redirectError(
          'Credit top-ups are for Creator & Studio plans. Choose a plan to continue.',
          '/pricing',
          'topup_requires_creator_plus',
        )
      : jsonError('Credit top-ups require a Creator or Studio plan.', 403, 'topup_requires_creator_plus')
  }

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: chargeCurrency,
          product_data: { name: topup.name, description: topup.description },
          unit_amount: chargeAmount,
        },
        quantity: 1,
      },
    ],
    client_reference_id: user.id,
    success_url: `${appUrl}/generate?success=true&topup=${topupId}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/generate`,
    metadata: {
      supabase_user_id: user.id,
      pack: topupId,
      pack_credits: String(topup.credits),
    },
  }
  if (profile?.stripe_customer_id) sessionParams.customer = profile.stripe_customer_id
  else sessionParams.customer_email = profile?.email ?? user.email ?? undefined

  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — one click = at most one Stripe session.
  const topupIdempotencyKey = oneTimeIdempotencyKey({
    sku: topupId,
    user_id: user.id,
    currency: chargeCurrency,
    unit_amount: chargeAmount,
    customer: sessionParams.customer ?? null,
  })

  let session: Stripe.Checkout.Session
  try {
    session = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: topupIdempotencyKey })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.toLowerCase().includes('cannot combine currencies')) {
      delete sessionParams.customer
      sessionParams.customer_email = profile?.email ?? user.email ?? undefined
      try {
        session = await stripe.checkout.sessions.create(sessionParams, {
          idempotencyKey: `${topupIdempotencyKey}:email`,
        })
      } catch (retryErr) {
        const rmsg = retryErr instanceof Error ? retryErr.message : String(retryErr)
        console.error('[stripe/checkout] topup retry failed:', rmsg)
        return isGet ? redirectError(`Payment session failed: ${rmsg || 'Please try again'}`) : jsonError('Payment session failed.', 500)
      }
    } else {
      console.error('[stripe/checkout] topup session error:', msg)
      return isGet ? redirectError(`Payment session failed: ${msg || 'Please try again'}`) : jsonError('Payment session failed.', 500)
    }
  }

  console.log(`[stripe/checkout] topup session: ${topupId} user=${user.id.slice(0, 8)} amount=${unitAmount}`)
  await recordCheckoutEvent(
    'checkout_started',
    user.id,
    { ...skuContext, stripe_session_id: session.id },
    browserSessionId,
  )
  return isGet ? NextResponse.redirect(session.url!) : NextResponse.json({ url: session.url })
}

// ─── KINEO-PILOT-99-2026-07-26 — $99 / 7-day Autopilot pilot ─────────────────
// Deliberately mode:'payment'. A 7-day subscription that auto-renews at $99
// would be a different (worse) product: the buyer's next decision becomes
// "cancel before I'm charged again" instead of "keep this running".
async function buildAutopilotPilotAndRedirect(req: NextRequest, isGet: boolean): Promise<NextResponse> {
  const appUrl = req.nextUrl.origin
  const browserSessionId = browserSessionIdFrom(req)
  let failureUserId: string | null = null
  const skuContext: Record<string, unknown> = { sku: 'autopilot_pilot', mode: 'payment' }

  async function redirectError(msg: string) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...skuContext, stage: 'redirect', reason: checkoutFailureReason(msg) },
      browserSessionId,
    )
    return NextResponse.redirect(`${appUrl}/pricing?checkout_error=${encodeURIComponent(msg)}`)
  }
  async function jsonError(msg: string, status: number) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...skuContext, stage: 'json', status, reason: checkoutFailureReason(msg) },
      browserSessionId,
    )
    return NextResponse.json({ error: msg }, { status })
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('[stripe/checkout] STRIPE_SECRET_KEY is not set')
    return isGet ? redirectError('Payment service is not configured. Please contact support.') : jsonError('Payment service is not configured. Please contact support.', 500)
  }

  const country = req.headers.get('x-vercel-ip-country') ?? 'US'
  const currency: Currency = resolveCheckoutCurrency(country)
  const unitAmount = AUTOPILOT_PILOT_PRICES[currency]
  skuContext.currency = currency
  skuContext.unit_amount = unitAmount
  // KINEO-MOEDA-LOCAL-2026-09-09 — preço de lista em USD; a sessão nasce na
  // moeda do país (Brasil = reais pela fórmula da casa, terminando em ,90).
  // Pix aparece sozinho nas sessões em BRL de pagamento único (mode 'payment').
  const settlement = resolveSettlementCurrency({
    ipCountry: req.headers.get('x-vercel-ip-country') ?? 'US',
    acceptLanguage: req.headers.get('accept-language'),
    forced: req.nextUrl.searchParams.get('currency'),
  })
  const chargeCurrency = settlement.currency
  const chargeAmount = settlementAmountMinor(unitAmount, chargeCurrency)
  skuContext.settlement_currency = chargeCurrency
  skuContext.charge_amount = chargeAmount

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  failureUserId = user?.id ?? null
  await recordCheckoutEvent('checkout_attempted', user?.id ?? null, skuContext, browserSessionId)
  if (authError || !user) {
    await recordCheckoutEvent('checkout_auth_required', null, skuContext, browserSessionId)
    if (!isGet) return jsonError('You must be signed in to start the Autopilot Pilot.', 401)
    if (req.nextUrl.searchParams.get('resumed') === '1') {
      return redirectError('We could not confirm your sign-in. Please sign in and try again.')
    }
    const resume = `${req.nextUrl.pathname}${req.nextUrl.search}${req.nextUrl.search ? '&' : '?'}resumed=1`
    return NextResponse.redirect(`${appUrl}/login?reason=checkout&redirect=${encodeURIComponent(resume)}`)
  }

  // ⚠️ THE SKU IS INERT UNTIL THE MIGRATION IS APPLIED, BY DESIGN.
  // profiles.plan_expires_at is created by
  //   migrations_pending/2026-07-26_autopilot_pilot_plan_expiry.sql
  // and is the ONLY thing that ends the pilot. Without it we would be selling
  // a $299/month service once, for $99, forever. So the column is probed here,
  // BEFORE a card is charged, and its absence blocks the sale instead of
  // producing a permanent entitlement. 42703 = undefined_column.
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('email, stripe_customer_id, plan, plan_expires_at')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError) {
    const code = (profileError as { code?: string }).code ?? ''
    const missingExpiryColumn = code === '42703' || /plan_expires_at/.test(profileError.message ?? '')
    if (missingExpiryColumn) {
      console.error(
        '[stripe/checkout] autopilot_pilot BLOCKED: profiles.plan_expires_at does not exist. ' +
        'Apply migrations_pending/2026-07-26_autopilot_pilot_plan_expiry.sql before selling this SKU.',
      )
      return isGet
        ? redirectError('The Autopilot Pilot is not available yet. Please contact support.')
        : jsonError('Autopilot Pilot is not available yet.', 503)
    }
    console.error('[stripe/checkout] autopilot_pilot profile lookup failed:', profileError.message)
    return isGet
      ? redirectError('We could not load your account. Please try again.')
      : jsonError('Profile lookup failed.', 500)
  }

  const planVal = (profile?.plan ?? 'free').toString().toLowerCase().trim()

  // Already paying $299/month: selling them a $99 downgrade is a refund waiting
  // to happen. Send them to the running Autopilot instead.
  if (planVal === 'autopilot' || planVal === 'autopilot_trial') {
    return isGet
      ? NextResponse.redirect(`${appUrl}/autopilot?already_active=1`)
      : jsonError('Your Autopilot subscription is already active.', 409)
  }

  // A pilot that has not expired yet is still running. Buying a second one
  // would take $99 and change nothing the buyer can see.
  if (planVal === AUTOPILOT_PILOT_PLAN && isAutopilotEntitled(profile)) {
    return isGet
      ? NextResponse.redirect(`${appUrl}/autopilot?already_active=1`)
      : jsonError('Your Autopilot Pilot is already running.', 409)
  }

  const pilotPriceId = autopilotPilotPriceIdOverride(currency)
  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    line_items: [
      pilotPriceId
        ? { price: pilotPriceId, quantity: 1 }
        : {
            price_data: {
              currency: chargeCurrency,
              product_data: { name: AUTOPILOT_PILOT_PACK.name, description: AUTOPILOT_PILOT_PACK.description },
              unit_amount: chargeAmount,
            },
            quantity: 1,
          },
    ],
    client_reference_id: user.id,
    success_url: `${appUrl}/autopilot?success=true&pack=autopilot_pilot&session_id={CHECKOUT_SESSION_ID}`,
    // Keep the exact one-time Autopilot product at the reversible exit. The
    // generic pricing return used to erase the pilot and its no-renewal terms.
    cancel_url: buildAutopilotPilotCancelUrl(appUrl),
    metadata: {
      supabase_user_id: user.id,
      // `pack` is what webhook Path A branches on. `pack_credits` is the
      // currency-proof grant. `plan_grant` + `plan_days` are read by the same
      // branch so the plan name and the expiry window are never retyped there.
      pack: 'autopilot_pilot',
      pack_credits: String(AUTOPILOT_PILOT_PACK.credits),
      plan_grant: AUTOPILOT_PILOT_PLAN,
      plan_days: String(AUTOPILOT_PILOT_DAYS),
      pilot_resume_version: AUTOPILOT_PILOT_RESUME_VERSION,
    },
    // Stripe documents abandoned-cart recovery for mode=payment. It reopens
    // this exact one-time Session; it does not mint a subscription.
    after_expiration: {
      recovery: { enabled: true },
    },
  }
  if (profile?.stripe_customer_id) sessionParams.customer = profile.stripe_customer_id
  else sessionParams.customer_email = profile?.email ?? user.email ?? undefined

  const pilotIdempotencyKey = oneTimeIdempotencyKey({
    sku: 'autopilot_pilot',
    user_id: user.id,
    currency: chargeCurrency,
    unit_amount: chargeAmount,
    price_id: pilotPriceId,
    resume_version: AUTOPILOT_PILOT_RESUME_VERSION,
    customer: sessionParams.customer ?? null,
  })

  let session: Stripe.Checkout.Session
  try {
    session = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: pilotIdempotencyKey })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.toLowerCase().includes('cannot combine currencies')) {
      delete sessionParams.customer
      sessionParams.customer_email = profile?.email ?? user.email ?? undefined
      try {
        session = await stripe.checkout.sessions.create(sessionParams, {
          idempotencyKey: `${pilotIdempotencyKey}:email`,
        })
      } catch (retryErr) {
        const rmsg = retryErr instanceof Error ? retryErr.message : String(retryErr)
        console.error('[stripe/checkout] autopilot_pilot retry failed:', rmsg)
        return isGet ? redirectError(`Payment session failed: ${rmsg || 'Please try again'}`) : jsonError('Payment session failed.', 500)
      }
    } else {
      console.error('[stripe/checkout] autopilot_pilot session error:', msg)
      return isGet ? redirectError(`Payment session failed: ${msg || 'Please try again'}`) : jsonError('Payment session failed.', 500)
    }
  }

  console.log(`[stripe/checkout] autopilot_pilot session: user=${user.id.slice(0, 8)} amount=${unitAmount} ${currency}`)
  await recordCheckoutEvent(
    'checkout_started',
    user.id,
    { ...skuContext, stripe_session_id: session.id },
    browserSessionId,
  )
  const response = isGet
    ? NextResponse.redirect(session.url!)
    : NextResponse.json({ url: session.url })
  return rememberAutopilotPilotCheckout(response, session.id)
}

// ─── KINEO-BULK-2026-07-27 — pacotes de atacado (mode: 'payment') ────────────
// Escada aprovada pelo fundador em 27/07: 10/$99, 20/$179, 30/$249, 50/$379.
// Vende capacidade de produção para o volume Fast escolhido, concedida como
// créditos universais. Sem gate de plano: o comprador de atacado é justamente
// quem NÃO tem assinatura — exigir plano seria o mesmo laço fechado
// que mantém o Autopilot em 0 canais conectados (docs/PROJECT_STATE.md §3.2).
//
// Só USD. Ver a justificativa em lib/checkoutPricing.ts (BULK_PACKS): o fundador
// aprovou quatro números em dólar e inventar câmbio para um SKU de atacado não é
// decisão de Development.
async function buildBulkPackAndRedirect(
  req: NextRequest,
  bulkId: BulkPackId,
  isGet: boolean,
): Promise<NextResponse> {
  const appUrl = req.nextUrl.origin
  const browserSessionId = browserSessionIdFrom(req)
  const pack = BULK_PACKS[bulkId]
  let failureUserId: string | null = null
  const skuContext: Record<string, unknown> = {
    sku: bulkId,
    mode: 'payment',
    bulk_videos: pack.videos,
    bulk_credits: pack.credits,
    bulk_checkout_truth_version: BULK_CHECKOUT_TRUTH_VERSION,
  }

  async function redirectError(msg: string) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...skuContext, stage: 'redirect', reason: checkoutFailureReason(msg) },
      browserSessionId,
    )
    return NextResponse.redirect(`${appUrl}/pricing?checkout_error=${encodeURIComponent(msg)}`)
  }
  async function jsonError(msg: string, status: number) {
    await recordCheckoutEvent(
      'checkout_failed',
      failureUserId,
      { ...skuContext, stage: 'json', status, reason: checkoutFailureReason(msg) },
      browserSessionId,
    )
    return NextResponse.json({ error: msg }, { status })
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('[stripe/checkout] STRIPE_SECRET_KEY is not set')
    return isGet
      ? redirectError('Payment service is not configured. Please contact support.')
      : jsonError('Payment service is not configured. Please contact support.', 500)
  }

  // Preço de atacado é em dólar, sempre — não segue o país do IP como os outros.
  const currency: Currency = 'usd'
  const unitAmount = pack.usdMinor
  skuContext.currency = currency
  skuContext.unit_amount = unitAmount
  // KINEO-MOEDA-LOCAL-2026-09-09 — preço de lista em USD; a sessão nasce na
  // moeda do país (Brasil = reais pela fórmula da casa, terminando em ,90).
  // Pix aparece sozinho nas sessões em BRL de pagamento único (mode 'payment').
  const settlement = resolveSettlementCurrency({
    ipCountry: req.headers.get('x-vercel-ip-country') ?? 'US',
    acceptLanguage: req.headers.get('accept-language'),
    forced: req.nextUrl.searchParams.get('currency'),
  })
  const chargeCurrency = settlement.currency
  const chargeAmount = settlementAmountMinor(unitAmount, chargeCurrency)
  skuContext.settlement_currency = chargeCurrency
  skuContext.charge_amount = chargeAmount

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  failureUserId = user?.id ?? null
  await recordCheckoutEvent('checkout_attempted', user?.id ?? null, skuContext, browserSessionId)
  if (authError || !user) {
    await recordCheckoutEvent('checkout_auth_required', null, skuContext, browserSessionId)
    if (!isGet) return jsonError('You must be signed in to buy a video pack.', 401)
    // `resumed=1` = trava de laço (erro visível em vez de login↔checkout eterno).
    if (req.nextUrl.searchParams.get('resumed') === '1') {
      return redirectError('We could not confirm your sign-in. Please sign in and try again.')
    }
    const resume = `${req.nextUrl.pathname}${req.nextUrl.search}${req.nextUrl.search ? '&' : '?'}resumed=1`
    return NextResponse.redirect(`${appUrl}/login?reason=checkout&redirect=${encodeURIComponent(resume)}`)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('email, stripe_customer_id')
    .eq('id', user.id)
    .single()

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: chargeCurrency,
          product_data: {
            name: `Kineo — ${pack.videos} Shorts`,
            description: bulkCheckoutDescription(pack),
          },
          unit_amount: chargeAmount,
        },
        quantity: 1,
      },
    ],
    client_reference_id: user.id,
    success_url: `${appUrl}/generate?success=true&pack=${bulkId}&session_id={CHECKOUT_SESSION_ID}`,
    // Preserve the exact B2B choice when Stripe is closed. Sending this buyer
    // to generic subscription pricing erased the pack, volume and one-time
    // purchase context at the highest-intent reversible exit.
    cancel_url: buildAgencyCheckoutCancelUrl(appUrl, bulkId),
    metadata: {
      supabase_user_id: user.id,
      // ⚠️ metadata.pack é a ÚNICA coisa que distingue bulk10 de autopilot_pilot:
      // os dois custam 9900 em USD. O webhook se RECUSA a resolver esse valor por
      // fallback (AMBIGUOUS_ONE_TIME_USD_AMOUNTS), então esta chave não é
      // conveniência — é o que impede um pacote de 10 vídeos de virar um plano
      // Autopilot de $299/mês.
      pack: bulkId,
      pack_credits: String(pack.credits),
      bulk_videos: String(pack.videos),
      bulk_checkout_truth_version: BULK_CHECKOUT_TRUTH_VERSION,
    },
  }
  if (profile?.stripe_customer_id) sessionParams.customer = profile.stripe_customer_id
  else sessionParams.customer_email = profile?.email ?? user.email ?? undefined

  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — um clique = no máximo uma sessão Stripe.
  // Produção mostrou 1 usuário gerando 7 sessions em 2,8s quando os SKUs avulsos
  // não tinham chave nenhuma. Nasce com chave.
  const bulkIdempotencyKey = oneTimeIdempotencyKey({
    sku: bulkId,
    user_id: user.id,
    currency: chargeCurrency,
    unit_amount: chargeAmount,
    contract_version: BULK_CHECKOUT_TRUTH_VERSION,
    customer: sessionParams.customer ?? null,
  })

  let session: Stripe.Checkout.Session
  try {
    session = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: bulkIdempotencyKey })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    // Um customer criado em BRL/INR não aceita uma sessão em USD. Cai para
    // customer_email, exatamente como os outros SKUs one-time fazem.
    if (msg.toLowerCase().includes('cannot combine currencies')) {
      delete sessionParams.customer
      sessionParams.customer_email = profile?.email ?? user.email ?? undefined
      try {
        session = await stripe.checkout.sessions.create(sessionParams, {
          idempotencyKey: `${bulkIdempotencyKey}:email`,
        })
      } catch (retryErr) {
        const rmsg = retryErr instanceof Error ? retryErr.message : String(retryErr)
        console.error('[stripe/checkout] bulk retry failed:', rmsg)
        return isGet
          ? redirectError(`Payment session failed: ${rmsg || 'Please try again'}`)
          : jsonError('Payment session failed.', 500)
      }
    } else {
      console.error('[stripe/checkout] bulk session error:', msg)
      return isGet
        ? redirectError(`Payment session failed: ${msg || 'Please try again'}`)
        : jsonError('Payment session failed.', 500)
    }
  }

  console.log(
    `[stripe/checkout] bulk session: ${bulkId} user=${user.id.slice(0, 8)} amount=${unitAmount} ${currency}`,
  )
  await recordCheckoutEvent(
    'checkout_started',
    user.id,
    { ...skuContext, stripe_session_id: session.id },
    browserSessionId,
  )
  // KINEO-BULK-2026-07-27 — evento nomeado do funil de atacado. `checkout_started`
  // continua sendo emitido (o funil geral não pode ganhar um buraco), mas contar
  // atacado a partir dele exige filtrar metadata.sku. Um nome próprio torna o
  // funil de atacado contável direto.
  await recordCheckoutEvent(
    'bulk_checkout_started',
    user.id,
    { ...skuContext, stripe_session_id: session.id },
    browserSessionId,
  )
  return isGet ? NextResponse.redirect(session.url!) : NextResponse.json({ url: session.url })
}

// ═══ KINEO-STUDIO-ADS-2026-09-25 — passe do Studio Ads (?pack=ads_pass) ════════════════════════════
// Decisões do fundador (24/09): passe ÚNICO de US$19,90 com 60 créditos, 365 dias de acesso, preço global em dólar
// (Brasil paga em reais pela fórmula da casa; o resto pela conversão da Stripe). Fonte única dos números:
// lib/ads/offer.ts. O webhook (Path A) concede os créditos pela metadata.pack_credits e o acesso
// (profiles.ads_access_until) no MESMO UPDATE, fail-closed. DESLIGADO enquanto NEXT_PUBLIC_ADS_PASS_LIVE !== '1':
// só contas internas compram (canário), todo o resto recebe um erro visível — nunca uma sessão da Stripe.
async function buildAdsPassAndRedirect(req: NextRequest, isGet: boolean): Promise<NextResponse> {
  const appUrl = req.nextUrl.origin
  const browserSessionId = browserSessionIdFrom(req)
  let failureUserId: string | null = null
  const skuContext: Record<string, unknown> = {
    sku: ADS_PASS_ID,
    mode: 'payment',
    ads_credits: ADS_PASS_CREDITS,
    ads_offer_version: ADS_OFFER_VERSION,
  }
  async function redirectError(msg: string) {
    await recordCheckoutEvent('checkout_failed', failureUserId, { ...skuContext, stage: 'redirect', reason: checkoutFailureReason(msg) }, browserSessionId)
    return NextResponse.redirect(`${appUrl}/ads?checkout_error=${encodeURIComponent(msg)}`)
  }
  async function jsonError(msg: string, status: number) {
    await recordCheckoutEvent('checkout_failed', failureUserId, { ...skuContext, stage: 'json', status, reason: checkoutFailureReason(msg) }, browserSessionId)
    return NextResponse.json({ error: msg }, { status })
  }
  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('[stripe/checkout] STRIPE_SECRET_KEY is not set')
    return isGet ? redirectError('Payment service is not configured. Please contact support.') : jsonError('Payment service is not configured. Please contact support.', 500)
  }

  const currency: Currency = 'usd'
  const unitAmount = ADS_PASS_USD_MINOR
  const settlement = resolveSettlementCurrency({
    ipCountry: req.headers.get('x-vercel-ip-country') ?? 'US',
    acceptLanguage: req.headers.get('accept-language'),
    forced: req.nextUrl.searchParams.get('currency'),
  })
  const chargeCurrency = settlement.currency
  const chargeAmount = settlementAmountMinor(unitAmount, chargeCurrency)
  skuContext.currency = currency
  skuContext.unit_amount = unitAmount
  skuContext.settlement_currency = chargeCurrency
  skuContext.charge_amount = chargeAmount

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  failureUserId = user?.id ?? null
  await recordCheckoutEvent('checkout_attempted', user?.id ?? null, skuContext, browserSessionId)
  if (authError || !user) {
    await recordCheckoutEvent('checkout_auth_required', null, skuContext, browserSessionId)
    if (!isGet) return jsonError('You must be signed in to buy the Studio Ads pass.', 401)
    if (req.nextUrl.searchParams.get('resumed') === '1') {
      return redirectError('We could not confirm your sign-in. Please sign in and try again.')
    }
    const resume = `${req.nextUrl.pathname}${req.nextUrl.search}${req.nextUrl.search ? '&' : '?'}resumed=1`
    return NextResponse.redirect(`${appUrl}/login?reason=checkout&redirect=${encodeURIComponent(resume)}`)
  }
  // Interruptor: desligado, só conta interna passa (canário). Recusa visível, com o motivo gravado.
  // KINEO-STUDIO-ADS-REVISAO-2026-09-24 — interna = lista EXATA + apelidos do fundador, pelo e-mail do auth (os
  // padrões LIKE de métrica casavam com estranhos: 'test%', '%mailinator%').
  if (!adsPassLive() && !isAdsInternalEmail(user.email)) {
    return isGet ? redirectError('Studio Ads opens soon.') : jsonError('Studio Ads opens soon.', 403)
  }
  // Nunca cobrar antes de a coluna do acesso existir: sem ela o webhook falha, a Stripe desiste depois de dias de
  // reenvio e a pessoa fica cobrada sem acesso. Sonda barata (limit 0) com a chave de serviço.
  {
    const svcUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const svcKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const probe = svcUrl && svcKey
      ? await createAdminClient(svcUrl, svcKey, { auth: { persistSession: false, autoRefreshToken: false } }).from('profiles').select(ADS_ACCESS_COLUMN).limit(0)
      : { error: { code: 'no_service_key', message: 'service key missing' } }
    if (probe.error) {
      console.error('[stripe/checkout] ads pass blocked: access column not ready', probe.error.code, probe.error.message)
      skuContext.blocked = 'migration_missing'
      return isGet ? redirectError('Studio Ads opens soon.') : jsonError('Studio Ads opens soon.', 503)
    }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('email, stripe_customer_id')
    .eq('id', user.id)
    .single()

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: chargeCurrency,
          product_data: {
            name: `Kineo — ${ADS_PRODUCT_NAME} pass`,
            description: `${ADS_PASS_CREDITS} credits and 12 months of Studio Ads. ${minutesLine(ADS_PASS_CREDITS)} (alternative uses of the same credits). One-time payment, no subscription.`,
          },
          unit_amount: chargeAmount,
        },
        quantity: 1,
      },
    ],
    client_reference_id: user.id,
    success_url: `${appUrl}/ads/new?resume=pass&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/ads?checkout=cancelled`,
    metadata: {
      supabase_user_id: user.id,
      // metadata.pack é o que o webhook lê para conceder o acesso; sem ela a sessão cai no "valor desconhecido".
      pack: ADS_PASS_ID,
      pack_credits: String(ADS_PASS_CREDITS),
      ads_offer_version: ADS_OFFER_VERSION,
    },
  }
  if (profile?.stripe_customer_id) sessionParams.customer = profile.stripe_customer_id
  else sessionParams.customer_email = profile?.email ?? user.email ?? undefined

  const adsIdempotencyKey = oneTimeIdempotencyKey({
    sku: ADS_PASS_ID,
    user_id: user.id,
    currency: chargeCurrency,
    unit_amount: chargeAmount,
    contract_version: ADS_OFFER_VERSION,
    // A copy-only deploy must not reuse a Stripe key with different product parameters.
    description: sessionParams.line_items?.[0]?.price_data?.product_data?.description,
    customer: sessionParams.customer ?? null,
  })

  let session: Stripe.Checkout.Session
  try {
    session = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: adsIdempotencyKey })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.toLowerCase().includes('cannot combine currencies')) {
      delete sessionParams.customer
      sessionParams.customer_email = profile?.email ?? user.email ?? undefined
      try {
        session = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: `${adsIdempotencyKey}:email` })
      } catch (retryErr) {
        const rmsg = retryErr instanceof Error ? retryErr.message : String(retryErr)
        console.error('[stripe/checkout] ads pass retry failed:', rmsg)
        return isGet ? redirectError(`Payment session failed: ${rmsg || 'Please try again'}`) : jsonError('Payment session failed.', 500)
      }
    } else {
      console.error('[stripe/checkout] ads pass session error:', msg)
      return isGet ? redirectError(`Payment session failed: ${msg || 'Please try again'}`) : jsonError('Payment session failed.', 500)
    }
  }

  console.log(`[stripe/checkout] ads pass session: user=${user.id.slice(0, 8)} amount=${chargeAmount} ${chargeCurrency}`)
  await recordCheckoutEvent('checkout_started', user.id, { ...skuContext, stripe_session_id: session.id }, browserSessionId)
  await recordCheckoutEvent('ads_checkout_started', user.id, { ...skuContext, stripe_session_id: session.id }, browserSessionId)
  return isGet ? NextResponse.redirect(session.url!) : NextResponse.json({ url: session.url })
}

// ═══ KINEO-PACOTE-3-FILMES-1610 — "3 filmes feitos por nós" (?pack=dfy_films3&order=<uuid>) ═══════════════════════
// Mesmo trilho do passe avulso e do passe do Studio Ads: Checkout Session mode 'payment', price_data inline (nenhum
// produto/preço criado na Stripe), preço de lista em USD e moeda de liquidação do país (Brasil = reais pela fórmula da
// casa), chave de idempotência por pedido. O briefing foi salvo ANTES por /api/dfy-films/order; aqui só entra o id do
// pedido, conferido contra o dono e o status 'pending_payment'. O webhook reconhece a sessão por metadata.pack exata e
// marca o pedido pago (sem crédito, sem plano: o filme é feito por gente).
async function buildDfyFilms3AndRedirect(req: NextRequest): Promise<NextResponse> {
  const appUrl = req.nextUrl.origin
  const browserSessionId = browserSessionIdFrom(req)
  let failureUserId: string | null = null
  const skuContext: Record<string, unknown> = { sku: DFY_FILMS3_PACK_ID, mode: 'payment', dfy_version: DFY_FILMS3_VERSION }
  async function redirectError(msg: string) {
    await recordCheckoutEvent('checkout_failed', failureUserId, { ...skuContext, stage: 'redirect', reason: checkoutFailureReason(msg) }, browserSessionId)
    return NextResponse.redirect(`${appUrl}/done-for-you?checkout_error=${encodeURIComponent(msg)}`)
  }
  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('[stripe/checkout] STRIPE_SECRET_KEY is not set')
    return redirectError('Payment service is not configured. Please contact support.')
  }

  const unitAmount = DFY_FILMS3_PRICE_USD_MINOR
  const settlement = resolveSettlementCurrency({
    ipCountry: req.headers.get('x-vercel-ip-country') ?? 'US',
    acceptLanguage: req.headers.get('accept-language'),
    forced: req.nextUrl.searchParams.get('currency'),
  })
  const chargeCurrency = settlement.currency
  const chargeAmount = settlementAmountMinor(unitAmount, chargeCurrency)
  skuContext.currency = 'usd'
  skuContext.unit_amount = unitAmount
  skuContext.settlement_currency = chargeCurrency
  skuContext.charge_amount = chargeAmount

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  failureUserId = user?.id ?? null
  await recordCheckoutEvent('checkout_attempted', user?.id ?? null, skuContext, browserSessionId)
  if (authError || !user) {
    await recordCheckoutEvent('checkout_auth_required', null, skuContext, browserSessionId)
    // A página exige login; quem chega aqui sem sessão volta para ela depois do cadastro (o briefing é refeito lá).
    return NextResponse.redirect(`${appUrl}/signup?redirect=${encodeURIComponent('/done-for-you')}`)
  }

  const orderId = (req.nextUrl.searchParams.get('order') ?? '').trim()
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return redirectError('Write your topic first, then pay.')
  skuContext.dfy_order_id = orderId

  const svcUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const svcKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!svcUrl || !svcKey) return redirectError('This offer is temporarily unavailable.')
  const admin = createAdminClient(svcUrl, svcKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const [{ data: order, error: orderErr }, { data: profile }] = await Promise.all([
    admin.from('done_for_you_orders').select('id, user_id, status, topic, language, style').eq('id', orderId).maybeSingle(),
    admin.from('profiles').select('email, stripe_customer_id, plan').eq('id', user.id).maybeSingle(),
  ])
  if (orderErr) {
    console.error('[stripe/checkout] dfy films order read failed:', orderErr.code, orderErr.message)
    return redirectError('This offer is temporarily unavailable.')
  }
  if (!order || order.user_id !== user.id) return redirectError('We could not find your order. Please write your topic again.')
  if (order.status !== 'pending_payment') return redirectError('This order is already paid. We are on it.')
  if (!dfyFilms3Eligible(profile)) return redirectError('You already have a plan: your credits make these films in the Studio.')

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: chargeCurrency,
          product_data: {
            name: `Kineo — ${DFY_FILMS3_FILMS} films made for you`,
            description: `${DFY_FILMS3_FILMS} short films (~${DFY_FILMS3_FILM_SECONDS} s each) made by the Kineo team on your topic, delivered to your Library within ${DFY_FILMS3_DELIVERY_HOURS} hours. One-time payment, no subscription.`,
          },
          unit_amount: chargeAmount,
        },
        quantity: 1,
      },
    ],
    client_reference_id: user.id,
    success_url: `${appUrl}/done-for-you?paid=1&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/done-for-you?checkout=cancelled`,
    metadata: {
      supabase_user_id: user.id,
      // metadata.pack é a ÚNICA chave do webhook para este pacote (1900 também é o valor do bulk10).
      pack: DFY_FILMS3_PACK_ID,
      dfy_order_id: orderId,
      dfy_version: DFY_FILMS3_VERSION,
      ...briefMetadata({ topic: String(order.topic ?? ''), language: String(order.language ?? ''), style: typeof order.style === 'string' ? order.style : null }),
    },
  }
  if (profile?.stripe_customer_id) sessionParams.customer = profile.stripe_customer_id
  else sessionParams.customer_email = profile?.email ?? user.email ?? undefined

  const dfyIdempotencyKey = oneTimeIdempotencyKey({
    sku: DFY_FILMS3_PACK_ID,
    user_id: user.id,
    order_id: orderId,
    currency: chargeCurrency,
    unit_amount: chargeAmount,
    contract_version: DFY_FILMS3_VERSION,
    description: sessionParams.line_items?.[0]?.price_data?.product_data?.description,
    customer: sessionParams.customer ?? null,
  })

  let session: Stripe.Checkout.Session
  try {
    session = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: dfyIdempotencyKey })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.toLowerCase().includes('cannot combine currencies')) {
      delete sessionParams.customer
      sessionParams.customer_email = profile?.email ?? user.email ?? undefined
      try {
        session = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: `${dfyIdempotencyKey}:email` })
      } catch (retryErr) {
        console.error('[stripe/checkout] dfy films retry failed:', retryErr instanceof Error ? retryErr.message : String(retryErr))
        return redirectError('Payment session failed. Please try again.')
      }
    } else {
      console.error('[stripe/checkout] dfy films session error:', msg)
      return redirectError('Payment session failed. Please try again.')
    }
  }

  console.log(`[stripe/checkout] dfy films session: user=${user.id.slice(0, 8)} order=${orderId.slice(0, 8)} amount=${chargeAmount} ${chargeCurrency}`)
  await recordCheckoutEvent('checkout_started', user.id, { ...skuContext, stripe_session_id: session.id }, browserSessionId)
  return NextResponse.redirect(session.url!)
}

// KINEO-AVATAR-PACKS-RETIRED-2026-07-06 — buildAvatarPackAndRedirect() removed.
// Avatar packs sold profiles.avatar_credits, now unspendable (avatar generation
// costs 120 universal video_credits). ?pack=avatar* now returns a clean 410 in
// the GET handler below instead of creating a Stripe session.

async function readConfirmation(req: NextRequest, reason = 'confirmation') {
  if (req.method === 'HEAD' || req.nextUrl.searchParams.has('pack')) return checkoutReadResponse(req, undefined, reason)
  const quote = await checkoutPlanQuote(req, priorBrazilianCardFailure)
  return checkoutReadResponse(req, quote, reason)
}

export async function POST(req: NextRequest) {
  if (!CHECKOUT_POST_IGUAL_1012) return continueCheckoutFromForm(req, GET)
  return continueCheckoutFromForm(req, async request => hasCheckoutNonce(request)
    ? startCheckout(request)
    : readConfirmation(request, 'missing_nonce'))
}

export async function GET(req: NextRequest) {
  if (CHECKOUT_POST_IGUAL_1012) return readConfirmation(req)
  return startCheckout(req)
}

async function startCheckout(req: NextRequest) {
  try {
    // KINEO-CHECKOUT-TRIAGE-2026-07-25 — a speculative fetch is not a purchase.
    // Bounce it BEFORE any Supabase or Stripe work so link scanners and browser
    // preloading can never mint a Checkout Session for a tier nobody clicked.
    if (isSpeculativeRequest(req)) {
      const selection =
        req.nextUrl.searchParams.get('pack') ?? req.nextUrl.searchParams.get('tier') ?? 'basic'
      return await speculativeNoop(req, selection)
    }

    // KINEO-SCANNER-DENOMINADOR-2026-08-16 — termômetro, não portão. Roda
    // DEPOIS do ramo acima (quem se anuncia continua sendo
    // `checkout_prefetch_blocked`, sem contagem dupla) e NÃO altera o fluxo:
    // a requisição segue para o mesmo lugar de antes, com ou sem suspeita.
    // `await` porque o handler pode redirecionar em milissegundos e um
    // fire-and-forget perderia justamente as rajadas de scanner.
    await recordBotSuspicion(
      req,
      req.nextUrl.searchParams.get('pack') ?? req.nextUrl.searchParams.get('tier') ?? 'basic',
    )

    // #473 — Starter Pack one-time checkout: /api/stripe/checkout?pack=starter
    const packParam = req.nextUrl.searchParams.get('pack')
    if (packParam?.startsWith('one_time_')) return await buildOneTimeItemAndRedirect(req, { recordCheckoutEvent, browserSessionIdFrom, checkoutFailureReason, oneTimeIdempotencyKey }) // KINEO-COMPRA-AVULSA-2410 — unknown single-item SKUs fail closed before legacy fallbacks.
    if (packParam === RECARGA_ASSINANTE_SKU) return await buildRecargaAssinanteAndRedirect(req, { recordCheckoutEvent, browserSessionIdFrom, checkoutFailureReason, oneTimeIdempotencyKey }) // KINEO-RECARGA-ASSINANTE-1111 — ANTES de todo fallback de ?pack= (a recarga antiga fora de venda mandaria aos planos): elegibilidade, preço e créditos só do servidor
    if (packParam === REGIAO_FILME_199_SKU) return await buildRegiaoFilme199AndRedirect(req, { recordCheckoutEvent, browserSessionIdFrom, checkoutFailureReason, oneTimeIdempotencyKey }) // KINEO-REGIAO-FILME-199-1011 — ANTES de todo fallback de ?pack= (o passe desligado mandaria aos planos; ligado, venderia o passe de US$ 4,99): elegibilidade, preço e créditos só do servidor
    if (packParam) {
      // KINEO-AVATAR-PACKS-RETIRED-2026-07-06 — avatar packs are gone. Avatar
      // videos now use universal credits, so avatar_credits packs are unsellable.
      // Return a clean 410 rather than crashing on the removed builder.
      if (packParam === 'avatar1' || packParam === 'avatar3' || packParam === 'avatar10') {
        return NextResponse.json(
          { error: 'Avatar packs retired — avatar videos now use universal credits' },
          { status: 410 },
        )
      }
      // KINEO-PRECO-MERCADO-0411 — avulso e top-up saíram da loja: link velho (e-mail, botão antigo) cai nos planos, nunca numa cobrança.
      if ((!FILM_PASS_LIVE && packParam === 'starter') || (!TOPUPS_LIVE && (packParam === 'topup40' || packParam === 'topup120' || packParam === 'topup100' || packParam === 'topup300' || packParam === CREDIT_SLIDER_PACK_ID))) {
        return NextResponse.redirect(new URL('/pricing?from=no_one_time', req.url), 303)
      }
      // KINEO-TOPUP-2026-07-06 — AI credit top-ups (Creator+).
      if (packParam === 'topup40' || packParam === 'topup120' || packParam === 'topup100' || packParam === 'topup300') {
        return await buildTopupAndRedirect(req, packParam, true)
      }
      // KINEO-BARRA-DE-CREDITOS-2026-09-23 — quantidade escolhida na barra; inválida vira erro visível, nunca outro pacote.
      if (packParam === CREDIT_SLIDER_PACK_ID) {
        return await buildTopupAndRedirect(req, CREDIT_SLIDER_PACK_ID, true, normalizeSliderCredits(req.nextUrl.searchParams.get('credits')))
      }
      // KINEO-BULK-2026-07-27 — pacotes de atacado. Precisa vir ANTES do
      // fallback buildPackAndRedirect, que venderia um Starter Pack de $4.90 no
      // lugar de um pacote de $379 sem dar erro nenhum — a mesma armadilha
      // documentada no branch do autopilot_pilot logo abaixo.
      // KINEO-STUDIO-ADS-2026-09-25 — passe do Studio Ads (desligado por NEXT_PUBLIC_ADS_PASS_LIVE; interno passa).
      if (packParam === ADS_PASS_ID) {
        if (!adsPassOnSale()) return NextResponse.redirect(`${req.nextUrl.origin}/pricing`) // KINEO-ADS-SEM-PRECO-0411 — o passe saiu de venda: sem cobrança; quem já comprou segue pelo webhook
        return await buildAdsPassAndRedirect(req, true)
      }
      // KINEO-PACOTE-3-FILMES-1610 — "3 filmes feitos por nós" (US$ 19, único). ANTES do fallback buildPackAndRedirect,
      // que venderia um Starter Pack no lugar sem erro nenhum.
      if (packParam === DFY_FILMS3_PACK_ID) {
        return await buildDfyFilms3AndRedirect(req)
      }
      if (packParam === PACOTE_DA_TEMPORADA) return await abrirPagamentoDaTemporada(req, { recordCheckoutEvent, browserSessionIdFrom }) // TEMPORADA-2612 — a temporada inteira, paga uma vez; ANTES do fallback buildPackAndRedirect
      if (packParam === KIT_BF_PACK_ID) return await buildKitBfAndRedirect(req, { recordCheckoutEvent, browserSessionIdFrom, checkoutFailureReason, oneTimeIdempotencyKey }) // KINEO-KIT-BF-VENDA-2010 — ANTES do fallback buildPackAndRedirect (que venderia um Starter Pack no lugar)
      if (packParam === KIDS_PACK_ID || packParam === KIDS_AUTOPILOT_ID) return await buildKidsVendaAndRedirect(req, { recordCheckoutEvent, browserSessionIdFrom, checkoutFailureReason, oneTimeIdempotencyKey }) // KINEO-KIDS-VENDA-2010 — ANTES do fallback buildPackAndRedirect (que venderia um Starter Pack no lugar); KIDS_SALES_LIVE=false recusa quem não é da casa
      if (isBulkPackId(packParam)) {
        const closedPack = await refuseClosedBulkPackCheckout(req, packParam) // KINEO-PAGINAS-QUE-VENDEM-2026-10-12
        if (closedPack) return closedPack
        return await buildBulkPackAndRedirect(req, packParam, true)
      }
      // KINEO-PILOT-99-2026-07-26 — sem este branch o ?pack=autopilot_pilot cai
      // no buildPackAndRedirect e vende um Starter Pack de $4.90 no lugar.
      if (packParam === 'autopilot_pilot') {
        const closed = await refuseClosedAutopilotCheckout(req, packParam) // KINEO-AUTOPILOT-FORA-2026-10-09
        if (closed) return closed
        return await buildAutopilotPilotAndRedirect(req, true)
      }
      // KINEO-OFFER290-2026-07-07 — first-purchase $2.90 offer (flag-gated).
      if (packParam === 'starter290') {
        if (!FILM_PASS_LIVE) return NextResponse.redirect(new URL('/pricing?from=no_one_time', req.url), 303) // KINEO-PRECO-MERCADO-0411
        return await buildStarter290AndRedirect(req, true)
      }
      // KINEO-PRECO-MERCADO-0411 — este é o fallback: QUALQUER ?pack= desconhecido vendia o passe aqui, mesmo fora da loja.
      if (!FILM_PASS_LIVE) return NextResponse.redirect(new URL('/pricing?from=no_one_time', req.url), 303)
      return await buildPackAndRedirect(req, true)
    }
    const tierParam = req.nextUrl.searchParams.get('tier') ?? planoSemNome(req.nextUrl.searchParams) // KINEO-CREDITO-POR-SEGUNDO-2612 — a página de confirmação mostra este mesmo plano
    // KINEO-AUTOPILOT-299-2026-07-26 — ?tier=autopilot added. Unknown values
    // still fall through to 'basic', unchanged.
    const tier: PlanTier =
      tierParam === 'pro' ? 'pro'
        : tierParam === 'starter' ? 'starter'
          : tierParam === 'autopilot' ? 'autopilot'
            : tierParam === 'autopilot_lite' ? 'autopilot_lite' // KINEO-AUTOPILOT-LITE
              : tierParam === 'business' ? 'business' // KINEO-BUSINESS-84-2026-10-09
                : 'basic'
    // KINEO-AUTOPILOT-FORA-2026-10-09 — Autopilot / Autopilot Lite fechados para compra nova (interna passa).
    const closedTier = await refuseClosedAutopilotCheckout(req, tier)
    if (closedTier) return closedTier
    const billing: Billing = req.nextUrl.searchParams.get('billing') === 'annual' ? 'annual' : 'monthly'
    const promo = req.nextUrl.searchParams.get('promo') ?? undefined
    // KINEO-INTRO-MONTH-2026-07-13 — ?intro=1 → 1º mês com desconto.
    const intro = req.nextUrl.searchParams.get('intro') === '1'
    // KINEO-CREDITO-POR-SEGUNDO-2612 — `cr` = a conta de créditos que a página mostrou. Sem essa prova nada é cobrado: a página de confirmação de sempre mostra o que o
    // plano dá hoje, e o botão dela segue com a conta que ela mostrou.
    const regraDoCredito = regraNoCaixa(Date.now(), req.nextUrl.searchParams.get('cr'))
    if (!regraDoCredito) return readConfirmation(req, 'credit_rule')
    return await buildAndRedirect(req, tier, true, regraDoCredito, billing, promo, intro)
  } catch {
    // KINEO-CHECKOUT-SETUP-FAILURE-RETURN-V1-2026-09-01 — this terminal path
    // happens before a Stripe Session exists, so the existing redirect
    // watchdog cannot rescue it. Keep the buyer's exact, same-origin checkout
    // choice and give Pricing a deterministic retry. The exception body is
    // deliberately absent from logs and telemetry: provider errors can echo
    // customer or promotion data.
    console.error('[stripe/checkout GET] Unexpected error before checkout redirect')
    const destination = `${req.nextUrl.pathname}${req.nextUrl.search}`
    const recovery = readCheckoutSetupFailureContext(destination)
    await recordCheckoutEvent(
      'checkout_failed',
      null,
      {
        stage: 'outer_get',
        reason: 'unexpected_server_error',
        ...(recovery ? checkoutSetupFailureTelemetry(recovery) : {}),
      },
      browserSessionIdFrom(req),
    )
    const appUrl = req.nextUrl.origin
    if (req.nextUrl.searchParams.has('film_complete')) {
      return NextResponse.redirect(appUrl + filmCheckoutReturn(req.nextUrl.searchParams))
    }
    return NextResponse.redirect(`${appUrl}${buildCheckoutSetupFailureReturnHref(destination)}`)
  }
}

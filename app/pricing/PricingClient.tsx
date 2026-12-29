'use client'

import { useMensagem, useTelaCoordenada } from '@/components/Maestro2912'

import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'
import { SITE_NOVO_SPLIT_MODE } from '@/lib/siteNovoSplit0812'
import { FLUXO_A_RELEASE } from '@/lib/create/release' // a roupa do fluxo em tela cheia nos planos: só desenho
import '@/components/fluxoA/planos.css'
import { SiteNovoProvider } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { EDITION_PRICING_CSS } from '@/components/siteNovo/pricingStyle'
import PublicSiteHeader from '@/components/PublicSiteHeader'
import CreateMolduraTopo from '@/components/create/CreateMolduraTopo'
import PlanoEmCartas, { PlanoPorEscrito } from '@/components/pricing/PlanoEmCartas'
import { OfertaBuscada } from '@/components/temporada/Oferta'
import ProximoFilmeNosPlanos from '@/components/pricing/ProximoFilmeNosPlanos' // SEGUNDO-FILME-2512
import SeletorDeTamanho from '@/components/homeZero/TamanhoDoFilme'
import EmTodoPlano from '@/components/pricing/EmTodoPlano'
import { TAMANHO_DE_ENTRADA, type TamanhoDoFilme } from '@/lib/contaDeFilmes'
import AtalhoDosPlanos from '@/components/pricing/AtalhoDosPlanos'
import '@/components/pricing/planosEmCartas.css'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { BUSINESS_PRICE_LABEL } from '@/lib/businessPlan'
import { WATCH_PRICING_PUBLIC, WATCH_PRICING_CSS } from '@/lib/pricingWatch'

import Kling4PaidNotice, { useKling4PaidAvailability } from '@/components/Kling4PaidNotice'
import { KLING4_PAID_COPY, kling4PaidName, kling4PromoZeroCredits } from '@/lib/kling4PaidPresentation'

import Kling4TrialNotice from '@/components/Kling4TrialNotice'
import { CitationDetails, CitationDirectAnswer } from '@/components/seo/TrafficCitation2310'
import PricingIncludes0511 from '@/components/pricing/PricingIncludes0511' // KINEO-PRICING-INCLUI-0511
import { alternativasDoPlano, incluidoEmTodoPlano } from '@/lib/planoDetalhado' // KINEO-PRICING-DETALHE-0611
import { creditosDosPlanos, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { useCreditosDosPlanos, useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612 — os números desta página são os que valem na compra
import type { IndiaOffer0912 } from '@/lib/indiaPrice0912' // KINEO-INDIA-B-0912 — só o tipo (o servidor decide e manda o rótulo pronto)

import KineoBolt, { KineoBoltText } from '@/components/KineoBolt'
import CreditMinutesSummary from '@/components/CreditMinutesSummary'

// Push #076 — Standalone /pricing page (real route, not just an anchor).
// Mirrors the Cyber Blue theme used by HomePageClient.
//
// Push #097 — added launch-offer banner with live countdown, a "Most
// Popular" badge on Basic, and a cancel/instant-access/money-back trust
// row directly under the plan cards. The countdown is a UX/urgency
// device; the underlying Stripe discount is the open 50%-off-first-month
// launch offer.

import { PLAN_SWITCH_EMPTY, fetchPlanSwitchState, planSwitchErrorText, planSwitchLabel, type PlanSwitchState, type SwitchableTier } from '@/lib/growth/planSwitch'
import { confirmAndSwitchBusiness, confirmAndSwitchPlan, planSwitchNeedsRefresh, type PlanSwitchOutcome, type PlanSwitchTier } from '@/lib/growth/planSwitch' // KINEO-TROCA-BUSINESS-2026-10-10
import TrocaDePlano2712, { type PortaDaTroca } from '@/components/pricing/TrocaDePlano2712' // TROCA-BONITA-2712
import { S25_PUBLIC, AVATAR_PUBLIC, VIDEO_ENGINE_LIST_COPY } from '@/lib/engineLaunch' // KINEO-AVATAR-FORA-2026-09-28
import Link from 'next/link'
import AdvertiserIdentity from '@/components/AdvertiserIdentity' // KINEO-GOOGLE-FAXINA-1011 — quem opera a Kineo (lib/legal/advertiser.ts)
import React, { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { trackCheckoutClick } from '@/lib/trackClick'
import { dodoVendeOPlano0812 } from '@/lib/dodoCatalog' // KINEO-STUDIO39-OMNI16-0812 — o Studio da Dodo ainda cobra US$ 59: sem UPI no Studio até repreçar
import { rememberSignupCampaign, trackEvent } from '@/lib/analytics'
import RegionalFirstPack from '@/components/RegionalFirstPack'
import { ConversionPricingEntry, ConversionPlanCapacity } from '@/components/offers/ConversionUpgrade'
import { CAMINHO_DA_COMPRA_0312 } from '@/lib/growth/purchasePath0312'
import { MRR_CONVERSION_ENABLED, conversionCheckoutHref as standardCheckoutHref, conversionMetadata } from '@/lib/offers/mrrConversion'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { createClient } from '@/lib/supabase/client'
import PricingPlanEntry from '@/components/pricing/PricingPlanEntry'
import PricingFilmeGratisTopo from '@/components/pricing/PricingFilmeGratisTopo' // KINEO-PRICING-CONFIANCA-3011 — une o convite do KINEO-ATAQUE-CHECKOUT-3011 à faixa do topo
import { NOTA_TARIFA_DO_BANCO, PROVA_FAZIER, linhaDeCobranca, renderTimeAnswer } from '@/lib/pricingConfianca3011' // KINEO-PRICING-CONFIANCA-3011
import { CARD_SOCIAL_STATS, compactCount } from '@/lib/home/cardSocialStats' // KINEO-PRICING-CONFIANCA-3011
import CreditosPorMotor, { CREDITOS_POR_MOTOR_CSS } from '@/components/pricing/CreditosPorMotor' // KINEO-PRICING-CONFIANCA-3011 — a tabela única por motor
import ExitIntentOffer from '@/components/ExitIntentOffer'
import WelcomeOfferModal from '@/components/WelcomeOfferModal' // KINEO-WELCOME20-2026-08-25
// KINEO-CLIPES-2026-08-19 — anunciar filme PRONTO e a cena que o compõe. O
// porquê (e o que NÃO copiar do Higgsfield) está no bloco em lib/marketingPrice.
import {
  creditsPerReferenceVideo,
  CHECKOUT_CURRENCY_DISCLOSURE,
  filmsAndScenes,
  formatResultCount,
  videosPerMonth,
} from '@/lib/marketingPrice'
import CostCalculatorLink from '@/components/CostCalculatorLink'
import PricingAdsBlock from '@/components/pricing/PricingAdsBlock' // KINEO-FLUXO-NOVO-2026-09-25 — blocos de compra única abaixo dos planos (peça D)
import PricingCreditsBlock from '@/components/pricing/PricingCreditsBlock' // KINEO-FLUXO-NOVO-2026-09-25
import PricingAccountCredits from '@/components/pricing/PricingAccountCredits'
import { ACCOUNT_MENU_MAY_RENDER } from '@/lib/ui/unifiedAccountMenu'
import TwoProductsPricing from '@/components/pricing/TwoProductsPricing' // KINEO-PRECOS-DOIS-PRODUTOS-2026-10-05
import PricingBusinessBlock from '@/components/pricing/PricingBusinessBlock' // KINEO-BUSINESS-84-2026-10-09
import { FIRST_FILM_GUARANTEE } from '@/lib/growth/firstFilmGuarantee' // KINEO-PRICING-LIMPO-0411
import { PricingAudienceTabs, PricingTeamsBlock } from '@/components/pricing/PricingAudience' // KINEO-PLANOS-ABAS-0411
import { audienciaDoEndereco, type PricingAudience } from '@/lib/pricingAudience' // KINEO-PLANOS-ABAS-0411
import { Bf2026PricingBadge } from '@/components/BlackFridayBanner' // KINEO-BLACK-FRIDAY-2026
import { AnnualOfferCountdown, useWelcomeOffers } from '@/components/pricing/AnnualOfferCountdown' // KINEO-OFERTA-3H-0411 · KINEO-MENSAL-3H-0911 (uma leitura para as duas ofertas das 3 h)
import { holiday2026Open, MONTHLY_FIRST_MONTH_ENDED_NOTICE, MONTHLY_FIRST_MONTH_PERCENT_OFF, monthlyFirstMonthCoversTier, monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer' // KINEO-MENSAL-3H-0911
import { AnnualEarlyOfferBadge } from '@/components/ads/KitBfBuyCard' // KINEO-KIT-BF-VENDA-2010 — o Kit Black Friday (US$ 49) e o selo do anual (só quando baixa o preço)
import { useAccountActor } from '@/components/AccountActorContext'
import { episodeCheckoutHref } from '@/lib/growth/episodeCheckout1212'
import { comAContaDaPagina } from '@/lib/growth/checkoutSubmit1012' // KINEO-CREDITO-POR-SEGUNDO-2612
import { editorCheckoutLink } from '@/lib/create/editorAttemptClient'
import { portaPlanCheckout, portaPlanNotice } from '@/lib/growth/portaCheckout2912'
import EpisodeReviewReturn from '@/components/studio/EpisodeReviewReturn'
import { AUTOPILOT_PUBLIC } from '@/lib/autopilotPublic' // KINEO-AUTOPILOT-FORA-2026-10-09
// KINEO-PRECOS-CARTAO-VALOR-2026-10-09 — o cartão que mostra o que o plano compra (imagens, clipes por motor, filmes).
// KINEO-PRECOS-REFINO-2026-10-09 — o cartão calcula os próprios números (os harnesses de render trocam todo import de @/components por
// stub e a conta não pode morar aqui); a página só escolhe a paleta.
import { PLAN_VALUE_STAGE_CSS, PlanValueCard, StudioFilmCounts, isPlanValuePalette, type PlanValuePalette, type PlanValueTier } from '@/components/pricing/PlanValueStage'
import PlanFilmExample, { PlanStandardFilmCount } from '@/components/pricing/PlanFilmExample'
import { studioIncludedPerks } from '@/lib/pricingStudioBenefits'
import { PRECOS_DOIS_PRODUTOS_PUBLIC } from '@/lib/pricingTwoProducts' // KINEO-PRECOS-DOIS-PRODUTOS-2026-10-05 (desligado)
import PricingSavedCheckout from '@/components/PricingSavedCheckout'
import PricingJourneyProof from '@/components/growth/PricingJourneyProof'
import AutopilotBreakEvenCalculator from './AutopilotBreakEvenCalculator'
// KINEO-CLARITY-WELCOME20-2026-10-12 — antes das constantes: PRICING_WELCOME20_ON_CARD lê o interruptor daqui.
import { WELCOME20_PERCENT_OFF, WELCOME20_PROMOTION_CODE, WELCOME20_SITE_OFFER_LIVE } from '@/lib/growth/publicPromoTruth' // KINEO-WELCOME20-NO-CARTAO-2026-10-09 · KINEO-CLARITY-WELCOME20-2026-10-12

// KINEO-PRICING-LIMPA-2026-09-26 — fundador (26/09): "tirar por enquanto" o bloco "Ads for your business" (Make it
// yourself · We make it for you: duas coisas que não têm nada a ver na página de preço) e o Autopilot ($299) + Autopilot
// Lite, que deixavam a parte de baixo confusa. Fica só: planos + créditos avulsos (a barra). As peças continuam no
// código e nas próprias páginas (/ads, /autopilot); voltar é virar o interruptor.
export const PRICING_SHOW_ADS_BLOCK = false
// KINEO-AUTOPILOT-FORA-2026-10-09 — fundador (09/10): Autopilot fora da vitrine, "deixar só esse plano business". O valor passa a vir do
// interruptor único (lib/autopilotPublic.ts); hoje false, como já estava desde 26/09.
export const PRICING_SHOW_AUTOPILOT = AUTOPILOT_PUBLIC
// KINEO-PRECOS-CARTAO-VALOR-2026-10-09 — pedido do fundador (09/10, prints da InVideo): o cartão mostra o que o plano
// compra (imagens Nano Banana Pro, clipes por motor, filmes de 60 s), num palco escuro com uma cor por plano.
// false = a página de hoje para todo mundo; /pricing?preview=valor mostra o cartão novo SÓ para quem abrir o link (o
// fundador aprova antes). Ligar é trocar para true. Guardião: scripts/test-precos-cartao-valor-2026-10-09.mjs.
// LIGADO 09/10 (madrugada) — o fundador respondeu "1 sim" à pergunta "ligar a página de preços nova para todo mundo?".
export const PRICING_VALUE_CARDS_PUBLIC = true
// KINEO-PRECOS-REFINO-2026-10-09 — a paleta do cartão (fundador: "me manda três ou quatro opções de cores… um norte"):
// 'porcelana' (a do site: segue o tema claro/escuro, cobalto no plano popular) · 'cobalto' · 'ambar' · 'tinta' (palco
// escuro). /pricing?tema=<nome> mostra outra só para quem abrir o link. Trocar a paleta da página é trocar esta linha.
export const PRICING_VALUE_PALETTE: PlanValuePalette = 'porcelana'
// KINEO-WELCOME20-NO-CARTAO-2026-10-09 — fundador (09/10 ~08h BRT): "Colocar 20% no primeiro mês visível no cartão: Sim.
// Todas as empresas fazem isso". O WELCOME20 (20% no 1º mês, aprovado em 25/08) sai do pop-up e aparece no cartão do
// Creator e do Studio no MENSAL — o mesmo recorte que o servidor aceita (app/api/stripe/checkout, KINEO-WELCOME20-2026-08-25;
// convidado: lib/growth/guestCheckout.ts guestWelcomePromoShapeOk). O botão do cartão e a barra do celular levam o cupom;
// o pop-up deixa de abrir no /pricing. Afiliado: o código dele já dá os mesmos 20% e a Stripe aceita um cupom por compra —
// nunca somam. false = volta ao pop-up, sem desconto no cartão.
// KINEO-CLARITY-WELCOME20-2026-10-12 — o valor mora em lib/growth/publicPromoTruth.ts (WELCOME20_SITE_OFFER_LIVE): o
// servidor do checkout lê o MESMO interruptor para aplicar o WELCOME20 sozinho em quem chega por outra porta (home,
// landing, link direto). Um interruptor só: a faixa nunca anuncia o que o caixa não cobra.
export const PRICING_WELCOME20_ON_CARD = WELCOME20_SITE_OFFER_LIVE
import {
  // KINEO-PILOT-99-2026-07-26 — preço e duração do piloto vêm da mesma fonte que
  // o checkout cobra. Retipar "$99" aqui é como os outros três leaks começaram.
  AUTOPILOT_PILOT_DAYS,
  AUTOPILOT_PILOT_PRICES,
  AUTOPILOT_PRICES,
  AUTOPILOT_LITE_PRICES,
  // KINEO-ANUAL-40OFF-2026-10-05 — o selo, a linha do card e a política de reembolso do anual leem daqui.
  ANNUAL_DISCOUNT_PERCENT,
  ANNUAL_WELCOME_DISCOUNT_PERCENT, ANNUAL_WELCOME_PRICES, // KINEO-OFERTA-3H-0411
  TOPUPS_LIVE, // KINEO-PRECO-MERCADO-0411
  MONEY_BACK_GUARANTEE, // KINEO-CHECKOUT-CLAREZA-1610 — a garantia única (a política do anual entra nela)
  INTRO_CREDITS,
  // KINEO-REGIONAL-PRICING-2026-08-04 — TIER_PRICES / INTRO_PRICES /
  // ANNUAL_PRICES saíram: uma tabela indexada só por moeda não consegue
  // responder "quanto ESTE visitante paga". Tudo passa pelos getters de região.
  coercePriceRegion,
  formatCheckoutMoney,
  getAnnualPrice,
  INDIVIDUAL_PLAN_NAMES,
  getIntroPrice,
  getTierPrice,
  hasIntroOffer,
  type CheckoutCurrency as DisplayCurrency,
  type CheckoutPlanTier as BuyableTier,
  type CheckoutTier as PaidTier,
  type PriceRegion,
} from '@/lib/checkoutPricing'
import { formatSettlementMoney, planSettlementAmountMinor, settlementNote, type SettlementCurrency } from '@/lib/settlementCurrency'
import { useFreeTierOffer } from '@/components/FreeTierOfferProvider'
import { swapFreeTierCopy as ft, type FreeTierOffer } from '@/lib/freeTierOffer'
import { CHECKOUT_PAYMENT_GUIDANCE_COMPACT } from '@/lib/growth/checkoutPaymentGuidance'
import { GUEST_CHECKOUT_LIVE, guestCheckoutCoversPlanClick } from '@/lib/growth/guestCheckout' // KINEO-COMPRA-SEM-LOGIN-2026-10-06
import PricingDealBar from '@/components/pricing/PricingDealBar' // KINEO-WELCOME20-FAIXA-2026-10-09
import { useWelcome20Deadline } from '@/lib/growth/useWelcome20Deadline' // KINEO-CHECKOUT-CLAREZA-1610 — prazo real de 48 h
import { WELCOME20_DEADLINE_ENDED_NOTICE, type Welcome20DeadlineSurface } from '@/lib/growth/welcome20Deadline' // KINEO-CHECKOUT-CLAREZA-1610
import {
  buildPricingPlanChoiceAttribution,
  sanitizePricingIntentCampaign,
  type PricingPlanChoiceBilling,
} from '@/lib/growth/pricingPlanChoiceAttribution'
import { PRICING_MENSAL_VERSION } from '@/lib/growth/pricingPlanChoiceAttribution' // KINEO-PRICING-MENSAL-1111 — a impressão grava a aba que abriu
import {
  buildPricingTierHandoffAttribution,
  pricingTierCardId,
  pricingTierHandoffStorageKey,
  sanitizePricingTierHandoff,
  type PricingTierHandoffTier,
} from '@/lib/growth/pricingTierHandoff'
import { annualOfferCoversTier } from '@/lib/billing/annualWelcomeOffer' // KINEO-CREDITOS-B-0511
import { bf2026CoversTier, bf2026Open } from '@/lib/billing/blackFriday2026' // KINEO-BF-SO-STARTER-2311 · KINEO-FUNIL2-0112 (bf2026Open)
import { pricingWelcomeModalAllowed } from '@/lib/growth/funil2Pricing0112' // KINEO-FUNIL2-0112 (2c) — no máximo 1 oferta por visita
import { ouvirPopupDaVisita0112, popupDaVisita0112 } from '@/lib/growth/popupDaVisita0112' // KINEO-FILTROS-2-3-0112 — um pop-up de oferta por visita
import { pricingOfertaPrincipalNaTela, pricingOfertaUnica0112 } from '@/lib/growth/funil2Pricing0112' // KINEO-FILTROS-2-3-0112 (Filtro 3) — a mesma regra nos relógios, no cartão de resgate e no aviso de saída
import { annualSavingMinor, annualSavingWords } from '@/lib/annualSavingCopy' // KINEO-PRECOS-ECONOMIA-0911
import {
  checkoutSetupFailureStorageKey,
  checkoutSetupFailureTelemetry,
  readCheckoutSetupFailureFromSearch,
  rememberPricingClick,
  recoverPricingClick,
  type CheckoutSetupFailureReturnContext,
} from '@/lib/growth/checkoutSetupFailureReturn'
import {
  CHECKOUT_RESUME_UNAVAILABLE_COPY,
  checkoutResumeUnavailableStorageKey,
  checkoutResumeUnavailableTelemetry,
  isCheckoutResumeUnavailable,
} from '@/lib/growth/checkoutResumeUnavailable'
import {
  checkoutErrorSignalStorageKey,
  checkoutErrorSignalTelemetry,
  readCheckoutErrorSignal,
  type CheckoutErrorSignal,
} from '@/lib/growth/checkoutErrorSignal'
import { CARD_TRIAL_LIVE, CARD_TRIAL_SECONDARY_LABEL } from '@/lib/checkoutPricing'
import Studio50OfferBanner from '@/components/Studio50OfferBanner'
import Offer290RescueCard from '@/components/Offer290RescueCard' // KINEO-AVULSO-290-2CHECKOUT-0111
import { useNaLingua } from '@/components/NaLingua'
import { UiLabel, useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { affiliateOfferCopy, affiliateOfferScopeCopy } from '@/lib/affiliateOfferCopy'
import OneTimeItemOffer from '@/components/OneTimeItemOffer' // KINEO-COMPRA-AVULSA-2410
import LiveStatsBadge from '@/components/LiveStatsBadge'
import { FilmsLikeThisNote } from '@/components/checkout/ValorNoCheckout' // KINEO-VALOR-NO-CHECKOUT-3110 — "Which plan fits me?", prova social real e "≈ N more films like this"

// PAYPAL-DISABLED-2026-07-06 — PayPal checkout is hidden on pricing until it's
// verified working end-to-end (business account still needs verification). All
// "pay with PayPal" buttons are gated behind this flag. Flip to `true` to
// re-enable everywhere at once. Stripe checkout is unaffected.
const PAYPAL_ENABLED = false
const PRICING_EXIT_INTENT_1012 = false
// KINEO-TRIAL-1DOLAR-LIGADO-2026-09-07 — ordem do fundador: "liga o trial de 1
// dolar". O servidor (app/api/stripe/checkout, CARD_TRIAL_ENABLED) ja aceita
// ?trial=1 no Creator mensal; este e o UNICO botao que leva la. Quem ja pagou
// cai no checkout normal (o servidor decide, nao a tela).
const CARD_TRIAL_LINK_ENABLED = CARD_TRIAL_LIVE // KINEO-RESTAURACAO-2026-09-09
const CARD_TRIAL_CHECKOUT_URL = '/api/stripe/checkout?tier=basic&billing=monthly&trial=1&intent_campaign=trial_1usd'

// KINEO-PRICING-VERDADE-2026-09-27 — UM só texto de tempo de render para a FAQ e a tabela. "3–5 min" era o número
// do motor de stock (ex-Fast, stock + TTS); os motores de IA (Seedance, Kling, Veo, H3) levam 8–20 min e a página
// prometia menos do que entrega. Mudou aqui, mudou nos dois lugares.
// KINEO-FILME-GRATIS-15S-2026-09-29 — o motor de stock saiu do catálogo público (KINEO1_PUBLIC=false, E1); esta página
// vende só motores de IA e não cita o nome dele em lugar nenhum (trava (j) de scripts/test-kineo1-fora-vitrine-2026-09-29.mjs).
// KINEO-PRICING-CONFIANCA-3011 — "8–20 min" prometia o dobro da espera real. Medido em 56 filmes de cliente (24–30/11): mediana
// por motor de 4,3 a 7,0 min, 3 de cada 4 em até 7,3 min. Número e consulta em lib/pricingConfianca3011.ts.

// Push #099 — FAQ entries shown below the pricing comparison table. Pure
// content array so the accordion renders from one source of truth.
// [KINEO-TRIAL-SWAP-2026-08-07] — virou função da oferta: a resposta sobre o
// free tier troca junto com a flag (OFF = literais antigos byte a byte).
const buildFaqs = (OFFER: FreeTierOffer, regra: RegraDoCredito = 'filme', TIER_CREDITS = creditosDosPlanos(regra)): { q: string; a: string }[] => [
  {
    // KINEO-FAQ-NOCARD-2026-07-13 — a resposta antiga ("Yes, a card is
    // required... charged immediately") CONTRADIZIA a oferta de previews sem
    // cartão três telas acima. Conversion-killer clássico: o FAQ
    // é onde o indeciso vai tirar a última dúvida antes de clicar.
    // KINEO-SPRINT-OFFER-2026-07-14 — dropped the "$4.90 one-time pack"
    // mention: the pack has no public CTA anymore (single-offer cleanup),
    // so naming it here would advertise a product the page doesn't sell.
    q: 'Do I need a credit card to start?',
    a: `No. ${ft(OFFER, 'A new free account can create, watch, download and share up to 3 Fast videos with a watermark every 24 hours, with no card. Free access grants no credits and no premium AI Generated videos.', OFFER.copy.headline + ' The free plan itself comes with no credits.')} Subscribe only when you want a clean, watermark-free MP4. ${CHECKOUT_CURRENCY_DISCLOSURE}`,
  },
  {
    // [KINEO-COMMERCIAL-LICENSE-2026-08-12] — a pergunta nº 1 de qualquer
    // freelancer/agência, e até hoje sem resposta na página onde ela nasce.
    // Cada frase abaixo tem lastro: "lawful, personal or commercial purposes"
    // e "You retain ownership of the videos you generate" (/terms §2 e §3);
    // "You may not copy, resell or redistribute the Service itself" (§5). A
    // ressalva do stock NÃO vem dos nossos termos e sim da licença do provedor
    // (Pixabay Content License, que proíbe redistribuir o clipe em si) — por
    // isso está escrita como limite, nunca como promessa. Texto idêntico byte
    // a byte ao do FAQ visível em app/KineoLanding.tsx e ao FAQPage JSON-LD em
    // components/StructuredData.tsx: JSON-LD que não bate com a página é sinal
    // de spam. Se mudar aqui, mudar nos três.
    q: 'Can I use the videos commercially, or for client work?',
    a: 'Yes. Our terms let you use Kineo for lawful personal or commercial purposes and confirm that you keep ownership of the videos you generate, so you can post them, monetize them and deliver them to a client as part of your own paid service. No extra license, no per-video royalty. Two limits come from the same terms: you cannot resell or redistribute Kineo itself, and the stock clips inside a render are licensed for use in your finished video, not for re-upload as standalone stock footage. Paid plans export the clean, watermark-free MP4.',
  },
  {
    q: 'How fast are videos generated?',
    // KINEO-PRICING-VERDADE-2026-09-27 · KINEO-PRICING-CONFIANCA-3011 — o tempo medido (lib/pricingConfianca3011.ts).
    a: renderTimeAnswer(), // KINEO-PRICING-CONFIANCA-3011 — "Usually 4–8 minutes" + a medida por motor ao lado
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes, cancel from your account settings at any time. No contracts, no commitments.',
  },
  {
    q: 'Is there a money-back guarantee?',
    // KINEO-ANUAL-40OFF-2026-10-05 — a política do anual (14 dias, depois nada) vem da fonte única.
    // KINEO-CHECKOUT-CLAREZA-1610 — a frase única (lib/checkoutPricing.ts MONEY_BACK_GUARANTEE), a mesma do cartão e da faixa.
    a: `Yes. ${MONEY_BACK_GUARANTEE}`,
  },
  {
    q: 'What happens if a video fails to generate?',
    a: 'Your credits are refunded automatically, the moment the render fails — no support ticket needed. You only ever pay for videos you actually receive.',
  },
  {
    q: 'Which AI video engines can I use in Kineo?',
    // KINEO-REBASE-2026-07-10 — 2:1 rebase (Seedance 20, Kling 45) + universal
    // engines: every engine is on every paid plan now (no Studio exclusivity).
    a: `${VIDEO_ENGINE_LIST_COPY} make narrated films up to 60 seconds. A 60-second Standard film takes ${creditsPerReferenceVideo('cinematic_ai', regra)} credits. Film options depend on the engine and the credit balance${TOPUPS_LIVE ? '; you can add extra credits when needed' : ''}.`, // KINEO-COMPRA-SEM-SEEDANCE-1111 — sem top-up à venda (TOPUPS_LIVE) e sem o Fast Mode (motor de banco de imagens, fora da oferta desde 29/09)
  },
  {
    q: 'How do credits work?',
    // KINEO-PRICING-V3B-2026-07-10 — Creator 150 credits, Kling 50 credits.
    // KINEO-PRICING-V3D-2026-07-26 — the discounted first month of Creator
    // grants 50 credits, not 150. Stating it here as well as on the card is
    // the difference between a discount and a bait-and-switch.
    // KINEO-SELO-OMNI-POPUP-2026-09-30 · KINEO-OMNI-FORA-2026-10-12 — o "or Omni Flash" saiu de vez (motor fora da oferta).
    a: `Think in 60-second films: Standard = ${creditsPerReferenceVideo('cinematic_ai', regra)} credits, Kling 4.0 = ${creditsPerReferenceVideo('cinematic_hollywood')}. One image = 1-5 credits, one voiceover = 1-2, one HD enhance = 10. Starter includes ${TIER_CREDITS.starter} credits/month (≈${formatResultCount(videosPerMonth('starter', 'cinematic_ai', regra), 'standard film')}), Creator includes ${TIER_CREDITS.basic} (≈${formatResultCount(videosPerMonth('basic', 'cinematic_ai', regra), 'standard film')}), Studio includes ${TIER_CREDITS.pro} (≈${formatResultCount(videosPerMonth('pro', 'cinematic_ai', regra), 'standard film')}, or ${formatResultCount(videosPerMonth('pro', 'cinematic_hollywood'), 'Kling 4.0 film')})${AUTOPILOT_PUBLIC ? `; Autopilot includes ${TIER_CREDITS.autopilot} on top of the daily Short we publish for you` : ''}. Credits reset each month (no rollover).`,
  },
  {
    // KINEO-AUTOPILOT-299-2026-07-26
    q: 'What exactly does Autopilot do?',
    a: 'You connect your YouTube channel once and choose what time of day to post. From then on Kineo picks a topic, writes the script, generates the voiceover, matches the footage, burns in the captions, writes the title and description, and uploads the finished Short to your channel — one per day, every day, without you opening the app. You can pause it, change the posting time, or cancel at any moment. It costs $299/month; a human editing agency charges $495/month for 16 Shorts and $2,400/month for 30.',
  },
  {
    // KINEO-AUTOPILOT-299-2026-07-26
    q: 'Do I still get to make my own videos on Autopilot?',
    // KINEO-AVATAR-FORA-2026-09-28 — 'AI Presenter' só aparece com AVATAR_PUBLIC=true (Avatar fora do catálogo desde 27/09).
    a: `Yes. Autopilot includes 400 credits a month that you can spend on any engine — Standard and Kling 4.0${AVATAR_PUBLIC ? ', AI Presenter' : ''} — completely separately from the daily Short we publish for you. The daily Short uses Fast Mode so it is quick, reliable and cheap to run every single day.`,
  },
]

// Push #267 — removed Free card. Pricing page now shows only paid plans.
// Free tier still exists for new signups via /signup, but is not shown here
// to avoid users exploiting the $0 entry point.
// Push #339 — added Starter plan at $2.90/mo (15 credits).
// KINEO-REGIONAL-PRICING-2026-08-04 — `region` é parâmetro obrigatório: um
// default aqui seria a forma mais silenciosa possível de a página inteira
// voltar ao preço americano se alguém acrescentar uma chamada nova.
function buildPricing(currency: DisplayCurrency, region: PriceRegion, regra: RegraDoCredito = 'filme') {
  // Push #404 — 3 plans: Starter (Fast) · Creator (Seedance, popular) · Studio (Kling).
  //
  // ═══ KINEO-VALUE-LADDER-FLIP-2026-08-19 ═════════════════════════════════
  // O selo segue a REGIÃO. Até hoje "Most Popular" estava cravado no Creator
  // em toda parte, o que na região `value` significava apontar o holofote
  // para ₹1.299/mês num mercado onde a nossa porta de entrada é ₹399. O
  // funil de 7 dias mediu o preço disso: 44 pessoas chegaram ao checkout,
  // TODAS tentaram 2+ vezes, e ZERO assinaram — 16 delas da Índia, olhando
  // para ₹1.299 e saindo antes de digitar o cartão (`customer_country: null`
  // nas sessões expiradas).
  //
  // KINEO-PRICING-V6-2026-08-19 — a região morreu no mesmo dia. Com uma
  // tabela só ($7/$15/$29 para todo mundo), o selo volta a ser uma decisão de
  // posicionamento e não de geografia: "Most Popular" fica no Creator, que é
  // o primeiro passo certo agora que ele custa $15 e não $19,90.
  void region
  const valueRegion = false
  return [
    {
      tier: 'starter',
      name: 'Starter',
      price: formatCheckoutMoney(currency, getTierPrice('starter', currency, region)),
      priceSub: '/ month',
      // KINEO-REBASE-2026-07-10 — 50 → 25 credits (2:1 rebase, USD unchanged).
      // KINEO-SHOWCASE-2026-07-10 — V3C wording: Fast = 1 credit per video for
      // paid accounts (25 credits ≈ 25 Fast videos), engines universal.
      // KINEO-PRICING-CLARITY-2026-08-03 — vender CADÊNCIA, não crédito.
      // O crédito é mecânica interna; o comprador decide por "quantos vídeos
      // por mês eu consigo postar".
      // KINEO-PRICING-MINIMAL-2026-08-03 — o array `features` foi REMOVIDO
      // (não era mais renderizado depois do card de 4 blocos). Se voltar a
      // precisar da lista, ela pertence à tabela comparativa, não ao card:
      // duplicar a mesma informação em dois lugares é exatamente o que fez os
      // grants de crédito derivarem antes (ver KINEO-PRICING-V3D).
      // KINEO-PRICING-V5-2026-08-17 — 60cr: o card fala em RESULTADO.
      // KINEO-FILME-GRATIS-15S-2026-09-29 — "3 films a week" era a conta do motor de stock; em Seedance o Starter faz
      // videosPerMonth('starter','cinematic_ai') filmes de 60 s (derivado). A frase diz só o que o saldo compra.
      outcome: `Standard: ${videosPerMonth('starter', 'cinematic_ai', regra)} AI films of 60 s a month (more if shorter), voice, captions and score included.`,
      videosPerMonth: filmsAndScenes('starter', 'cinematic_ai', regra),
      storageLine: '100 projects · files stay while your account is active', // KINEO-CONSENTIMENTO-1610: sem prazo que ninguém cumpre
      cta: { label: 'Get Started', href: '#checkout' },
      // Na região `value` o Starter é a porta de entrada real, e é ele que
      // ganha o realce azul de "Best Value".
      highlight: valueRegion,
    },
    {
      tier: 'basic',
      name: 'Creator',
      price: formatCheckoutMoney(currency, getTierPrice('basic', currency, region)),
      priceSub: '/ month',
      // KINEO-PRICING-V3B-2026-07-10 — $24.90/150cr: 1 Hollywood film every
      // month included (150 cr), or ~7 AI-generated videos (20 cr each).
      // KINEO-PRICING-CLARITY-2026-08-03 — o degrau do Creator não é "mais
      // créditos": é MUDANÇA DE NATUREZA (cenas geradas por IA em vez de stock).
      // É esse salto que o usuário free já prova de graça no hook do 1º vídeo.
      // KINEO-PRICING-V5-2026-08-17 — 140cr a $19.90 (InVideo Plus cobra $25
      // sem NENHUM motor premium; Higgsfield entrega clipe cru sem edição).
      // KINEO-FILME-GRATIS-15S-2026-09-29 — "1 film a day" era a conta do motor de stock; o número agora é o de Seedance.
      outcome: `Standard: ${videosPerMonth('basic', 'cinematic_ai', regra)} AI films of 60 s a month (more if shorter), finished with voice, karaoke captions and score.`,
      videosPerMonth: filmsAndScenes('basic', 'cinematic_ai', regra),
      storageLine: '500 projects · files stay while your account is active', // KINEO-CONSENTIMENTO-1610
      cta: { label: 'Get Started', href: '#checkout' },
      // Em `value` o Creator cede a fita e o realce ao Starter, mas continua
      // na página como o degrau de cima — não some, não muda de preço.
      highlight: !valueRegion,
      popular: !valueRegion,
    },
    {
      tier: 'pro',
      name: 'Studio',
      price: formatCheckoutMoney(currency, getTierPrice('pro', currency, region)),
      priceSub: '/ month',
      // KINEO-STUDIO-400-2026-07-06 — Studio's extra value: more credits, Kling
      // at 1080p, priority render queue, and premium voices.
      // KINEO-REBASE-2026-07-10 — 400 → 200 credits (2:1 rebase, USD unchanged);
      // engines are UNIVERSAL now (no "Studio only" lock — any paid plan).
      // KINEO-PRICING-CLARITY-2026-08-03 — Studio = qualidade cinema (Kling
      // 1080p), não "33% mais créditos". Comparação numérica com o Creator sai
      // do card e vive na tabela comparativa.
      // KINEO-PRICING-V5-2026-08-17 — 320cr: volume + Kling 3 todo mês +
      // 2 Enhance HD grátis (Topaz) + storage ilimitado.
      // KINEO-AVATAR-FORA-2026-09-28 — ', Avatar' saiu do resultado do Studio: o motor deixou o catálogo público em 27/09.
      videosPerMonth: filmsAndScenes('pro', 'cinematic_ai', regra),
      cta: { label: 'Get Started', href: '#checkout' },
    },
  ]
}

function trackPricingEvent(name: string, metadata?: Record<string, unknown>): void {
  void trackEvent(name, metadata)
}

/**
 * KINEO-PRICING-VERDADE-2026-09-27 — cota de personagens salvos por plano, calculada NO SERVIDOR por
 * characterLimitFor (lib/characters.ts) em app/pricing/page.tsx e entregue por prop: lib/characters.ts importa
 * node:crypto (via lib/avatar/storage) e este arquivo é 'use client', então não pode importá-lo. `trial` é a cota
 * que o trial recebe (app/api/characters/route.ts aplica Math.max(plano, cota de Creator)).
 */
export type PricingCharacterLimits = { free: number; trial: number; starter: number; basic: number; pro: number }

function PlanDetails({ collapsed, children }: { collapsed: boolean; children: React.ReactNode }) {
  const t = useUiCopy()
  if (!collapsed) return <>{children}</>
  return <details className="pricing-purchase-details"><summary>{t('See plan details')}</summary>{children}</details>
}

function notifyPricingCookieSlot() {
  // Run after the DOM commit, including when switching away from individual plans.
  queueMicrotask(() => window.dispatchEvent(new Event('pricing-cookie-slot-ready')))
}

export default function PricingClient({ initialBilling = 'annual', watchPreview = false, characterLimits, purchaseEntry: requestedEntry, siteNovoActive: initialSiteNovoActive = false, contaAberta = false, temporadaPara, pedidoDoFilme }: {
  purchaseEntry?: 'starter' | 'basic'
  pedidoDoFilme?: string
  initialBilling?: PricingPlanChoiceBilling
  watchPreview?: boolean
  // KINEO-PRECOS-LIMPEZA-1510 — a tabela "Compare plans" saiu da página (fundador 15/10); a prop segue aceita para não mexer no servidor.
  characterLimits?: PricingCharacterLimits
  siteNovoActive?: boolean
  /** O servidor já leu a sessão: o menu de cima nasce certo, sem piscar de visitante para conta. */
  contaAberta?: boolean
  /** TEMPORADA-2612 — a porta dos planos está aberta para esta conta. */
  temporadaPara?: string
} = {}) {
  const purchaseEntry = CAMINHO_DA_COMPRA_0312 === 'on' ? requestedEntry : undefined
  const regra = useRegraDaCompra(), TIER_CREDITS = useCreditosDosPlanos() // KINEO-CREDITO-POR-SEGUNDO-2612
  const watchPricing = WATCH_PRICING_PUBLIC || watchPreview
  const studioPerks = studioIncludedPerks(characterLimits?.pro)
  // [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier via contexto (client).
  const OFFER = useFreeTierOffer()
  const kling4Availability = useKling4PaidAvailability()
  const klingPaidName = kling4PaidName(kling4Availability)
  const pricingText = useUiCopy()
  const textoZero = useTextoZero()
  const interfaceLanguage = useInterfaceLanguage()
  const menuLanguage = useInterfaceLanguage('avisos')
  const naLingua = useNaLingua()
  const [affiliateOffer, setAffiliateOffer] = useState<{ code: string; partnerName: string | null } | null>(null)
  const [affiliateOfferChecked, setAffiliateOfferChecked] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    void fetch('/api/affiliate/offer', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async (response) => response.ok ? response.json() : null)
      .then((result: { offer?: { code?: unknown; partnerName?: unknown } | null } | null) => {
        if (controller.signal.aborted || !result || !('offer' in result)) return
        const offer = result.offer
        if (offer && typeof offer.code === 'string' && (offer.partnerName === null || typeof offer.partnerName === 'string')) {
          setAffiliateOffer({ code: offer.code, partnerName: offer.partnerName })
        }
        setAffiliateOfferChecked(true)
      })
      .catch(() => { /* An unavailable offer lookup never advertises a conflicting WELCOME20. */ })
    return () => controller.abort()
  }, [])

  const FAQS = buildFaqs(OFFER, regra).filter((f) => PRICING_SHOW_AUTOPILOT || !/Autopilot/.test(f.q)).map((f) => ({ ...f, q: f.q.replaceAll('Kling 3', klingPaidName), a: f.a.replaceAll('Kling 3', klingPaidName) + (watchPricing && f.q === 'How do credits work?' ? ' Monthly plans renew monthly; annual plans renew yearly. Cancel anytime.' : '') }))

  // Push #099 — open FAQ index for the accordion (null = all collapsed). First
  // question is open by default so the section reads as scannable, not empty.
  const [openFaq, setOpenFaq] = useState<number | null>(watchPricing ? null : 0)
  // Push #114 — CTA state. `purchasing` is the tier whose button shows
  // "Loading…" while the API call is in flight; `checkoutError` surfaces
  // any server-returned error below the cards.
  // KINEO-CHECKOUT-IDEMPOTENCY-2026-07-15 — state alone is not a synchronous
  // click lock: a fast double-click can run the handler twice before React
  // paints the disabled button. Keep an immediate ref guard as the client-side
  // half of the server idempotency protection.
  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — that ref latch + its pageshow release
  // now live in useCheckoutLaunch, shared with every other checkout surface,
  // and it adds the missing piece: a watchdog that turns a redirect that never
  // happens into a visible English error instead of silence.
  const checkout = useCheckoutLaunch('pricing_page')
  const purchasing = checkout.pending

  // ONDA1 #7 (13/08) — o botao de compra fala a verdade: sem sessao, o rotulo
  // avisa que o proximo passo e criar conta ("Sign up & continue"), em vez de
  // prometer checkout e entregar o seletor do Google sem aviso.
  const [signedIn, setSignedIn] = useState<boolean | null>(null)
  // KINEO-MRR-3-FILME-PROPRIO-2026-09-16 (fundador: "vai"): quem já fez um filme vê o PRÓPRIO filme acima dos
  // planos — a prova que convence não é a nossa vitrine, é o que a pessoa acabou de fazer. Lê /api/videos (as
  // últimas 6 linhas da própria conta), pega o primeiro concluído com URL. Falha aberta: sem filme, sem faixa.
  const [latestFilm, setLatestFilm] = useState<{ url: string; title: string; quality: string | null; seconds: number | null } | null>(null) // KINEO-VALOR-NO-CHECKOUT-3110: + motor e duração
  const [completed, setCompleted] = useState<boolean | null>(null)
  useEffect(() => {
    setLatestFilm(null)
    setCompleted(null)
    if (signedIn !== true) return
    let cancelled = false
    void fetch('/api/videos', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { completedCount?: number; videos?: Array<{ status?: string; video_url?: string | null; title?: string | null; topic?: string | null; quality_mode?: string | null; duration?: number | null }> } | null) => {
        if (cancelled || !d || !Array.isArray(d.videos)) return
        setCompleted(typeof d.completedCount === 'number' ? d.completedCount > 0 || d.videos.some(x => x?.status === 'completed')
          : d.videos.some(x => x?.status === 'completed') ? true : null)
        const v = d.videos.find((x) => x && x.status === 'completed' && typeof x.video_url === 'string' && x.video_url.startsWith('https://'))
        if (!v || !v.video_url) return
        const title = ((v.title ?? v.topic ?? '') as string).split('\n')[0].trim().slice(0, 80)
        setLatestFilm({ url: v.video_url, title: title || 'Your latest film', quality: v.quality_mode ?? null, seconds: typeof v.duration === 'number' ? v.duration : null }) // KINEO-VALOR-NO-CHECKOUT-3110
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [signedIn])
  useEffect(() => {
    let cancelled = false
    createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (!cancelled) setSignedIn(Boolean(data.session))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  const checkoutError = checkout.error
  const setCheckoutError = checkout.setError
  // Push #171 — show a friendly "already subscribed" info banner instead of
  // silently redirecting to /generate when the API blocks a duplicate purchase.
  const [alreadySubscribed, setAlreadySubscribed] = useState(false)
  // KINEO-TROCA-DE-PLANO-2026-09-09 — quem já assina troca de plano aqui mesmo,
  // sem passar pelo checkout (que recusa uma segunda assinatura).
  const [planSwitch, setPlanSwitch] = useState<PlanSwitchState>(PLAN_SWITCH_EMPTY)
  const [switching, setSwitching] = useState<PlanSwitchTier | null>(null)
  const [switchNotice, setSwitchNotice] = useState<string | null>(null)
  const [unfinishedSwitch, setUnfinishedSwitch] = useState<SwitchableTier | null>(null) // TROCA-SOBE-E-DESCE-2612
  const caixaDaTroca = useRef<PortaDaTroca | null>(null) // TROCA-BONITA-2712 — a pergunta da troca, desenhada. Sem ela, a do navegador
  /** A caixa diz como acabou, e o alto da página lê o saldo e o plano novos. */
  function mostraComoAcabou(result: PlanSwitchOutcome) {
    void caixaDaTroca.current?.termina(result)
    if (result.status === 'done') window.dispatchEvent(new Event('creditsChanged'))
  }
  useEffect(() => {
    let alive = true
    void fetchPlanSwitchState().then((s) => { if (alive) setPlanSwitch(s) })
    return () => { alive = false }
  }, [])
  // KINEO-TROCA-BUSINESS-2026-10-10 — subir para o Business ou descer dele: prévia da Stripe → confirmação com a diferença
  // de preço e os créditos (e QUANDO cada um acontece) → troca. Nada de "email support" para quem já assina mensal.
  async function handleBusinessSwitch(tier: PlanSwitchTier, planName: string) {
    if (switching) return
    if (planSwitch.tier === tier) return
    setSwitching(tier)
    setSwitchNotice(null)
    void trackEvent('plan_switch_clicked', { from: planSwitch.tier, to: tier, status: planSwitch.status, surface: 'pricing_page' })
    const result = await confirmAndSwitchBusiness({ tier, planName, ref: planSwitch.ref, ui: pricingText, confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? false })
    setSwitching(null)
    mostraComoAcabou(result)
    if (result.status === 'cancelled') return
    if (result.status === 'done') setPlanSwitch({ ...planSwitch, tier: result.tier })
    if (result.status === 'error' && planSwitchNeedsRefresh(result.error)) setPlanSwitch(await fetchPlanSwitchState())
    setSwitchNotice(result.notice)
  }
  async function handleSwitchPlan(tier: SwitchableTier, planName: string, monthlyUsd: string) {
    if (switching) return
    if (planSwitch.tier === tier) return
    if (planSwitch.tier === 'business') { void handleBusinessSwitch(tier, planName); return } // KINEO-TROCA-BUSINESS-2026-10-10: descida do Business
    setSwitching(tier)
    setSwitchNotice(null)
    // TROCA-SOBE-E-DESCE-2612 — a confirmação mostra os créditos que o servidor vai dar, e a troca vale só para a assinatura desta tela
    const result = await confirmAndSwitchPlan({
      state: planSwitch, tier, planName, monthlyUsd, unfinished: unfinishedSwitch, ui: pricingText,
      confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? false,
      onConfirmed: () => { void trackEvent('plan_switch_clicked', { from: planSwitch.tier, to: tier, status: planSwitch.status, surface: 'pricing_page' }) },
    })
    setSwitching(null)
    mostraComoAcabou(result)
    if (result.status === 'cancelled') return
    setUnfinishedSwitch(result.status === 'error' ? result.unfinished : null)
    if (result.status === 'done') {
      setPlanSwitch({ ...planSwitch, tier: result.tier })
      setSwitchNotice(`Done — you are now on ${planName}. Credits: ${result.credits}.`)
      return
    }
    setSwitchNotice(pricingText(planSwitchErrorText(result.error)))
    if (planSwitchNeedsRefresh(result.error)) setPlanSwitch(await fetchPlanSwitchState())
  }
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency | null>(null)
  // KINEO-REGIONAL-PRICING-2026-08-04 — região separada da moeda. Default
  // 'standard' (preço cheio) até o /api/geo responder: errar para cima é uma
  // surpresa boa no checkout, errar para baixo é uma promessa quebrada.
  const [displayRegion, setDisplayRegion] = useState<PriceRegion>('standard')
  // KINEO-MOEDA-LOCAL-2026-09-09 — moeda em que o checkout vai nascer (só exibição).
  const [settlementCurrency, setSettlementCurrency] = useState<SettlementCurrency>('usd')
  // KINEO-PRICING-CONFIANCA-3011 — a frase do real só para quem o servidor diz que paga em reais; os outros leem a tarifa do banco no FAQ.
  const faqTexto = (a: string): string => settlementCurrency === 'brl' ? a : a.replace(CHECKOUT_CURRENCY_DISCLOSURE, NOTA_TARIFA_DO_BANCO)
  // KINEO-UPI-PLANOS-2026-09-11 — ordem do fundador (11/09): assinatura pela
  // Índia via Dodo (UPI/RuPay), não só o pacote avulso. O /api/geo só devolve
  // `local_method` quando o trilho está AO VIVO e o IP é de país com método
  // local (lib/dodo localMethodFor); o botão nasce fechado e só acende com o
  // valor real. Brasil não entra aqui: brasileiro assina em reais pela Stripe.
  const [localMethod, setLocalMethod] = useState<'upi' | null>(null)
  // KINEO-INDIA-B-0912 — o preço em ₹ do teste da Índia: só quando o /api/geo devolve a oferta (o servidor decide: IP, cadastro,
  // interruptor, data e produtos). Rótulo e créditos vêm prontos do servidor; nada digitado aqui. O botão de compra global fica.
  const [indiaOffer, setIndiaOffer] = useState<IndiaOffer0912 | null>(null)
  const indiaPlanNote0912 = (tier: string): React.ReactNode => {
    const plan = indiaOffer && billing === 'monthly' && !planSwitch.subscribed ? indiaOffer.plans.find((p) => p.tier === tier) : undefined
    if (!plan) return undefined
    return (
      <span data-testid={`india-price-${tier}`} style={{ display: 'block', fontWeight: 700 }}>
        India price: {plan.priceLabel}/month {plan.taxLabel} · {plan.credits} credits{' '}
        <a
          href={`/api/dodo/checkout?price=india&tier=${plan.tier}&utm_source=pricing_plan&utm_medium=india_price&utm_campaign=${indiaOffer?.campaign ?? ''}`}
          data-testid={`india-upi-${tier}`}
          onClick={(e) => { e.stopPropagation(); void trackEvent('india_price_clicked', { surface: 'pricing_plan', tier: plan.tier, plan: plan.tier, country: 'IN', price_campaign: indiaOffer?.campaign ?? null }) }}
          style={{ display: 'block', marginTop: 4, textDecoration: 'underline', color: 'var(--pv-accent, var(--accent))' }}
        >
          Pay {plan.priceLabel}/month with UPI →
        </a>
      </span>
    )
  }
  // KINEO-PRICING-CONFIANCA-3011 [revisor da CEO 30/11] — o filme grátis só vale nos países da lista (FREE_FILM_POLICY 'pais_rico'). O /api/geo
  // responde first_film_country_eligible (país confirmado e na lista); sem resposta ou null, a faixa não promete grátis (undefined = ainda lendo).
  const [paisComGratis, setPaisComGratis] = useState<boolean | null | undefined>(undefined)
  const currencyTrackedRef = useRef(false)
  const [requestedTier, setRequestedTier] = useState<PricingTierHandoffTier | null>(null)
  // KINEO-PLANO-SELECIONADO-2026-10-09 — o plano escolhido no cartão (começa no Creator; quem chega com ?tier= começa nele).
  const [selectedTier, setSelectedTier] = useState<'starter' | 'basic' | 'pro'>(purchaseEntry ?? 'basic')
  const [changedSelection, setChangedSelection] = useState(false)
  const episodeOwner = useAccountActor()
  const planChoiceTaps = useRef(0)
  const conversionCheckoutHref: typeof standardCheckoutHref = purchaseEntry
    ? (href, surface, offer) => standardCheckoutHref(
        href + '&tap_origin=pricing&taps_to_checkout=' + (planChoiceTaps.current + 1), surface, offer,
      )
    : standardCheckoutHref
  function choosePlan(tier: 'starter' | 'basic' | 'pro') {
    setChangedSelection(true)
    if (purchaseEntry && selectedTier !== tier) planChoiceTaps.current++
    setSelectedTier(tier)
  }
  useEffect(() => { if (requestedTier === 'starter' || requestedTier === 'basic' || requestedTier === 'pro') setSelectedTier(requestedTier) }, [requestedTier])
  const [pricingIntentCampaign, setPricingIntentCampaign] = useState<string | null>(null)
  const [hasEditorDraft, setHasEditorDraft] = useState(false)
  const [checkoutSetupFailure, setCheckoutSetupFailure] = useState<CheckoutSetupFailureReturnContext | null>(null)
  const [checkoutResumeUnavailable, setCheckoutResumeUnavailable] = useState(false)
  const [checkoutErrorSignal, setCheckoutErrorSignal] = useState<CheckoutErrorSignal | null>(null)

  // KINEO-SPRINT-OFFER-2026-07-14 — ROI slider state removed with the widget
  // (unverifiable "estimated views/month" promise — see note at the old block).
  // Push #117 — sticky mobile CTA bar shows after 300px scroll so phone
  // users always have the "Basic / Pro" choice in reach without
  // scrolling back up to the cards.

  // #381 — monthly vs annual billing toggle. KINEO-ANUAL-40OFF-2026-10-05: annual = 40% off 12 monthly payments.
  // KINEO-ANUAL-30-2026-10-08 (fundador): annual = 30% off — o selo, o "≈ $X/mo" e o total leem ANNUAL_DISCOUNT_PERCENT
  // e getAnnualPrice; nenhum número do anual é digitado nesta página.
  // KINEO-MRR-1-ANUAL-2026-09-16 (fundador: "vai"): a página ABRE no anual — é o padrão de InVideo, Pictory,
  // Fliki e Higgsfield (10 meses pelo preço de 12) e o Creator é onde 51 de 91 pessoas pararam no checkout em
  // 30 dias. O mensal continua a um clique, com o mesmo preço de sempre; nenhum número mudou.
  // The route resolves monthly campaign handoffs before SSR/hydration. Once
  // displayed, the toggle belongs to the buyer; effects never reset that choice.
  const [billing, setBilling] = useState<PricingPlanChoiceBilling>(initialBilling)
  const [tamanho, setTamanho] = useState<TamanhoDoFilme>(TAMANHO_DE_ENTRADA) // PLANOS-TAMANHO-2512 — só a conta de filmes da tela; plano, preço e compra não mudam
  // KINEO-PLANOS-ABAS-0411 [fundador 04/11: "planos pessoa física e pessoa jurídica... teams plans e business plans"] — duas portas, com os preços de hoje. /pricing#business e ?for=business abrem a de empresas.
  const [audience, setAudience] = useState<PricingAudience>('individual')
  useEffect(() => {
    const lerEndereco = () => { if (audienciaDoEndereco(window.location.hash, window.location.search) === 'team') setAudience('team') }
    lerEndereco()
    window.addEventListener('hashchange', lerEndereco)
    return () => window.removeEventListener('hashchange', lerEndereco)
  }, [])
  const resolvedCurrency = displayCurrency ?? 'usd'
  const resolvedRegion = displayRegion
  // KINEO-OFERTA-3H-0411 — com a oferta aberta para esta conta (o servidor decide), o cartão anual mostra o preço dela e risca o anual normal. Quem já assina
  // não compra por aqui (a troca de plano não aplica a oferta), então segue vendo o anual normal.
  const welcomeOffers = useWelcomeOffers()
  const annualOffer = welcomeOffers.annual
  const annualOfferLive = annualOffer !== null && !planSwitch.subscribed
  // KINEO-BF-SO-STARTER-2311 — na Black Friday o Starter segue o relógio dela (até 01/12) e o Creator, só as 3 h da conta nova (relógio próprio).
  const welcomeInBf = welcomeOffers.annualWelcomeInBf ?? null // sem o campo (leitor antigo, mock) = sem as 3 h na BF
  const welcomeInBfLive = welcomeInBf !== null && !planSwitch.subscribed
  // KINEO-BF-TODOS-ANUAIS-2611 [dono 26/11] — na Black Friday quem decide o plano é bf2026CoversTier (hoje os 3, o Studio inclusive, igual ao checkout);
  // fora dela, as 3 h seguem em annualOfferCoversTier (sem o Studio). Era: annualOfferCoversTier(tier) && (kind !== BF || bf2026CoversTier(tier)).
  const ofertaNoPlano = (tier: string): boolean => (annualOfferLive // KINEO-CREDITOS-B-0511 — os 50% das 3 h não valem no Studio
    && (annualOffer?.kind === 'black_friday_2026' ? bf2026CoversTier(tier) : annualOfferCoversTier(tier))) // KINEO-BF-SO-STARTER-2311 → KINEO-BF-TODOS-ANUAIS-2611
    || (welcomeInBfLive && annualOfferCoversTier(tier) && !bf2026CoversTier(tier)) // KINEO-BF-SO-STARTER-2311 — o Creator pelas 3 h
  const annualMinorFor = (tier: PaidTier): number =>
    ofertaNoPlano(tier) ? ANNUAL_WELCOME_PRICES[tier][resolvedCurrency] : getAnnualPrice(tier, resolvedCurrency, resolvedRegion)
  const annualPrices = (['starter', 'basic', 'pro'] as PaidTier[]).reduce((result, tier) => {
    const totalMinor = annualMinorFor(tier)
    result[tier] = {
      total: formatCheckoutMoney(resolvedCurrency, totalMinor),
      perMonth: formatCheckoutMoney(resolvedCurrency, totalMinor / 12),
    }
    return result
  }, {} as Record<PaidTier, { total: string; perMonth: string }>)

  // ═════════════════════════════════════════════════════════════════════════
  // KINEO-REGIONAL-PRICING-2026-08-04 — "preço de entrada" ≠ "preço do 1º mês".
  // ═════════════════════════════════════════════════════════════════════════
  // Fora da região de menor renda os dois são diferentes ($4.90 no 1º mês,
  // $9.90 depois) e a página vende o desconto. Na região `value` eles são o
  // MESMO número, porque o preço de lista já é o preço de entrada — e aí toda
  // frase construída em cima de "first month" tem de mudar de forma, não só de
  // número. Estas duas funções são o único lugar onde essa diferença mora.
  const entryPriceMinor = (tier: 'starter' | 'basic'): number =>
    hasIntroOffer(tier, resolvedCurrency, resolvedRegion)
      ? getIntroPrice(tier, resolvedCurrency, resolvedRegion)
      : getTierPrice(tier, resolvedCurrency, resolvedRegion)

  const entryPriceLabel = (tier: 'starter' | 'basic'): string =>
    formatCheckoutMoney(resolvedCurrency, entryPriceMinor(tier))

  const starterMonthlyLabel = formatCheckoutMoney(
    resolvedCurrency,
    getTierPrice('starter', resolvedCurrency, resolvedRegion),
  )
  const headline = hasIntroOffer('starter', resolvedCurrency, resolvedRegion)
    ? `Start for ${entryPriceLabel('starter')}. Keep creating for ${starterMonthlyLabel}/mo.`
    // Sem intro o gancho não é "o 1º mês é barato", é "TODO mês é barato" — o
    // que, na região, é literalmente verdade e é o argumento mais forte.
    : `${starterMonthlyLabel}/mo. Every month, not just the first.`

  // Conversion — exit-intent modal extracted to <ExitIntentOffer />
  // (components/ExitIntentOffer.tsx): Starter Pack rescue offer, once per
  // session, desktop mouseleave + mobile inactivity/scroll-up triggers.

  // ═══ KINEO-PROMO-CONTRADICTS-PAGE-2026-08-13 ══════════════════════════════
  //
  // Quem chega aqui com `?promo=` veio de um e-mail de win-back que prometeu um
  // desconto de VÁRIOS meses. A letra miúda desta página afirma o contrário —
  // "first month is discounted … both renew at the full monthly price in 30
  // days" — e afirma também um grant menor no 1º mês. As DUAS são falsas para
  // essa pessoa, e são verificáveis por ela na tela seguinte:
  //
  //   · duração — `/api/stripe/checkout` resolve o `?promo=` ANTES do intro
  //     (`intro && !resolvedPromo`, linha ~1010): o cupom do e-mail vence, e a
  //     duração dele é a do cupom, não os 30 dias do intro;
  //   · créditos — `plan_credits` só cai para `INTRO_CREDITS[tier]` DENTRO do
  //     bloco do intro (linha ~1051). Sem intro, quem assina Creator com promo
  //     recebe os 150 do plano no mês 1, não os 50 que esta linha promete.
  //
  // Ou seja: a página SUBVENDE exatamente a oferta que o e-mail acabou de
  // fazer, para a única coorte com intenção comprovada (a de trial expirado,
  // que gastou 18,8 dos 40 créditos e converteu 1 em 32).
  //
  // A correção é DEIXAR DE AFIRMAR, não afirmar outra coisa: nenhum percentual,
  // nenhum nome de cupom e nenhuma duração entram na página — a ordem do
  // fundador (06/08) é que o 50% off existe SÓ dentro dos e-mails D5/D10, nunca
  // em superfície pública. A linha neutra que fica no lugar é verdadeira para
  // qualquer código, inclusive um inválido, porque quem exibe o valor final é o
  // Stripe. Ver PROMPT-DIARIO 06/08 §3: afirmação sobre estado nunca é impressa
  // incondicionalmente.
  //
  // Lido em `useEffect` (e não no render) de propósito: `window.location` no
  // corpo do componente é hydration mismatch, e `useSearchParams()` exigiria
  // Suspense em volta desta página.
  const [urlPromo, setUrlPromo] = useState(false)
  const [restored, setRestored] = useState<ReturnType<typeof recoverPricingClick>>(null)
  const restoredPromo = restored?.context.billing === billing ? restored.promo : null
  const arrivedWithPromo = urlPromo || Boolean(restoredPromo && restored?.tier === selectedTier)
  // KINEO-WELCOME20-NO-CARTAO-2026-10-09 — o cartão (e o botão) leva os 20% do 1º mês só onde o servidor aceita: Creator ou
  // Studio, MENSAL, sem outro cupom na URL (o da URL vence, como sempre), e para quem não assina hoje (assinante troca de plano).
  // KINEO-CHECKOUT-CLAREZA-1610 — o prazo de 48 h por conta (servidor). Sem conta: a oferta de sempre, sem contagem. Com
  // conta: só aparece depois que o servidor respondeu e NUNCA depois de vencer; o relógio começa quando a faixa ou o cartão
  // com os 20% aparecem (welcomeSeen). O checkout confere a MESMA linha e cobra o preço cheio se venceu.
  const [welcomeSeen, setWelcomeSeen] = useState<Welcome20DeadlineSurface | null>(null)
  const welcomeDeadline = useWelcome20Deadline({ enabled: signedIn === true, start: signedIn === true ? welcomeSeen : null })
  const welcome20Allowed = signedIn === false || (signedIn === true && welcomeDeadline.ready && welcomeDeadline.allowed)
  const affiliateOnCard = (tier: string): tier is 'basic' | 'pro' =>
    affiliateOffer !== null && billing === 'monthly' && (tier === 'basic' || tier === 'pro') && !arrivedWithPromo && !planSwitch.subscribed
  const welcomeOnCard = (tier: string): tier is 'basic' | 'pro' =>
    affiliateOfferChecked && !affiliateOffer && PRICING_WELCOME20_ON_CARD && billing === 'monthly' && (tier === 'basic' || tier === 'pro') && !arrivedWithPromo && !planSwitch.subscribed && welcome20Allowed
  // ═══ KINEO-MENSAL-3H-0911 [fundador 09/11: "vai para 30% nas 3 primeiras horas. É isso daí."] — o 1º mês com 30% no cartão mensal ═══
  // Só quando o servidor disse que a janela DESTA conta está aberta (useWelcomeOffers: created_at + 3 h, nunca pagou), no mensal, Starter/Creator/Studio,
  // para quem não assina, sem cupom na URL. O parceiro (50%) e o WELCOME20 do cartão vencem onde valem — o checkout faz igual. Ao zerar o relógio, some.
  const monthlyOfferDeadline = welcomeOffers.monthly.deadlineMs
  const monthlyOfferOnCard = (tier: string): boolean =>
    monthlyOfferDeadline !== null && billing === 'monthly' && monthlyFirstMonthCoversTier(tier) && !planSwitch.subscribed && !arrivedWithPromo && !affiliateOnCard(tier) && !welcomeOnCard(tier)
  const monthlyOfferShown = monthlyOfferOnCard('starter') || monthlyOfferOnCard('basic') || monthlyOfferOnCard('pro')
  // ═══ KINEO-FILTROS-2-3-0112 (Filtro 3) [dono 01/12 22:47] — UMA oferta por vez na visita (lib/growth/funil2Pricing0112 pricingOfertaUnica0112): os relógios
  // das 3 h cedem às faixas do topo (parceiro, WELCOME20); o cartão de resgate, o aviso de saída e o modal só sem oferta principal na tela e nunca depois
  // de uma principal nesta visita; entre eles, um só. As mesmas leituras do modal (KINEO-FUNIL2-0112 2c) + a das 3 h respondida.
  const ofertasDaVisita0112 = {
    affiliateChecked: affiliateOfferChecked,
    affiliateOffer: Boolean(affiliateOffer),
    welcome20OnCard: PRICING_WELCOME20_ON_CARD,
    monthlyOfferLive: monthlyOfferDeadline !== null && !planSwitch.subscribed,
    annualOfferLive,
    welcomeInBfLive,
    bfOpen: bf2026Open(Date.now()), // o relógio da BF (o mesmo do modal, abaixo)
  }
  const principalNaTela0112 = pricingOfertaPrincipalNaTela(ofertasDaVisita0112)
  const [ofertaPrincipalVista0112, setOfertaPrincipalVista0112] = useState(false)
  useEffect(() => { if (principalNaTela0112) setOfertaPrincipalVista0112(true) }, [principalNaTela0112])
  const [rescueCardShown0112, setRescueCardShown0112] = useState<boolean | null>(null)
  const [popupShown0112, setPopupShown0112] = useState<'exit_intent' | 'welcome_modal' | null>(null)
  useEffect(() => { setPopupShown0112(popupDaVisita0112()); return ouvirPopupDaVisita0112(() => setPopupShown0112(popupDaVisita0112())) }, []) // o pop-up da visita (lib/growth/popupDaVisita0112)
  const ofertaUnica0112 = pricingOfertaUnica0112({ ...ofertasDaVisita0112, welcomeOffersChecked: welcomeOffers.checked === true, ofertaPrincipalVista: ofertaPrincipalVista0112, rescueCardShown: rescueCardShown0112, popupShown: popupShown0112 })
  const monthlyOfferEndedNotice = welcomeOffers.monthly.ended && billing === 'monthly' && !planSwitch.subscribed
  // KINEO-CHECKOUT-CLAREZA-1610 — o cartão mostrou os 20% (mensal) a quem tem conta: é a pessoa vendo a oferta.
  const welcomeCardShown = welcomeOnCard('basic') || welcomeOnCard('pro')
  useEffect(() => {
    if (welcomeCardShown && signedIn === true) setWelcomeSeen((s) => s ?? 'pricing_card')
  }, [welcomeCardShown, signedIn])
  // KINEO-CHECKOUT-CLAREZA-1610 — chegou com ?promo=WELCOME20 (link velho) e o prazo da conta já venceu: a compra segue a preço
  // cheio (o servidor descarta o cupom, a Stripe mostra o total) e a página AVISA antes do clique, sem bloquear nada.
  const [arrivedWelcomeCode, setArrivedWelcomeCode] = useState(false)
  useEffect(() => {
    try { setArrivedWelcomeCode((new URLSearchParams(window.location.search).get('promo') ?? '').trim().toUpperCase() === WELCOME20_PROMOTION_CODE) } catch { /* sem URL: sem aviso */ }
  }, [])
  const welcomeEndedNotice = arrivedWelcomeCode && signedIn === true && welcomeDeadline.deadline?.state === 'expired'
  const welcomeFirstMonthMinor = (tier: 'basic' | 'pro'): number =>
    Math.round((getTierPrice(tier, resolvedCurrency, resolvedRegion) * (100 - (affiliateOnCard(tier) ? 50 : WELCOME20_PERCENT_OFF))) / 100)
  // KINEO-PRECOS-CARTAO-VALOR-2026-10-09 — o cartão novo: ligado para todos só com PRICING_VALUE_CARDS_PUBLIC; antes disso,
  // ?preview=valor liga para quem abrir o link (lido no efeito abaixo, nunca no render: hidratação igual ao servidor).
  const [valueCards, setValueCards] = useState(watchPricing || PRICING_VALUE_CARDS_PUBLIC)
  // KINEO-PRECOS-REFINO-2026-10-09 — a paleta: a do código; ?tema= troca só para quem abrir o link (lida no efeito abaixo).
  const [valuePalette, setValuePalette] = useState<PlanValuePalette>(PRICING_VALUE_PALETTE)

  // KINEO-PRICING-VIEW-2026-07-15 — admin/funnel and admin/metrics already
  // query this event; the pricing page simply never emitted it before.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const intentCampaign = sanitizePricingIntentCampaign(params.get('intent_campaign'))
    setPricingIntentCampaign(intentCampaign)
    setHasEditorDraft(params.has('draft') || params.get('from') === 'cartoon')
    setRequestedTier(sanitizePricingTierHandoff(params.get('tier')))
    if (intentCampaign) rememberSignupCampaign(intentCampaign)
    setUrlPromo((params.get('promo') ?? '').trim().length > 0)
    if (params.get('preview') === 'valor') setValueCards(true) // KINEO-PRECOS-CARTAO-VALOR-2026-10-09
    const tema = params.get('tema') // KINEO-PRECOS-REFINO-2026-10-09
    if (isPlanValuePalette(tema)) setValuePalette(tema)
    void trackEvent('pricing_view', { ...(intentCampaign ? { source: intentCampaign } : {}), ...(MRR_CONVERSION_ENABLED ? conversionMetadata('pricing') : {}), billing_default: initialBilling, billing_default_version: PRICING_MENSAL_VERSION }) // KINEO-PRICING-MENSAL-1111
  }, [])

  // KINEO-PRICING-TIER-HANDOFF-2026-08-31 — warm recovery links already name
  // a plan and carry ?tier=starter|basic|pro. Pricing used to discard that
  // decision and restart the buyer at a generic three-card comparison. Keep
  // every option visible, but bring the requested card into view and measure
  // only after at least 35% of that card was actually exposed.
  useEffect(() => {
    if (!requestedTier) return

    const card = document.getElementById(pricingTierCardId(requestedTier))
    if (!card) return

    const params = new URLSearchParams(window.location.search)
    const attribution = buildPricingTierHandoffAttribution({
      requestedTier,
      intentCampaign: params.get('intent_campaign'),
    })
    if (!attribution) return

    const storageKey = pricingTierHandoffStorageKey(attribution)
    let eventSettled = false
    let observer: IntersectionObserver | null = null

    const visibleRatio = () => {
      const rect = card.getBoundingClientRect()
      if (rect.height <= 0) return 0
      const visibleHeight = Math.max(
        0,
        Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0),
      )
      return Math.min(1, visibleHeight / rect.height)
    }

    const revealRequestedCard = () => {
      const explicitHash = window.location.hash
      if (params.has('checkout_error') || (explicitHash && explicitHash !== '#plans')) return
      if (visibleRatio() >= 0.35) return
      card.scrollIntoView({ block: 'center', behavior: 'auto' })
    }

    observer = new IntersectionObserver((entries) => {
      const entry = entries[0]
      if (!entry || eventSettled || entry.intersectionRatio < 0.35) return
      eventSettled = true
      observer?.disconnect()

      try {
        if (sessionStorage.getItem(storageKey) === '1') return
      } catch {
        // Storage is optional; the in-memory guard still prevents remount spam.
      }

      void trackEvent('pricing_tier_intent_viewed', attribution).then((stored) => {
        if (!stored) return
        try {
          sessionStorage.setItem(storageKey, '1')
        } catch {
          // Analytics succeeded; storage failure must not affect pricing.
        }
      })
    }, { threshold: [0.35] })
    observer.observe(card)

    const initialRevealTimer = window.setTimeout(revealRequestedCard, 160)
    // Owner-scoped proof can load above the grid after first paint. One bounded
    // settle pass restores the same target without creating a scroll loop.
    const settledRevealTimer = window.setTimeout(revealRequestedCard, 900)

    return () => {
      window.clearTimeout(initialRevealTimer)
      window.clearTimeout(settledRevealTimer)
      observer?.disconnect()
    }
  }, [requestedTier])

  // Resolve only the display currency. Checkout repeats the lookup on the
  // server and never accepts a currency override from the browser.
  useEffect(() => {
    let cancelled = false

    void fetch('/api/geo', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('geo lookup failed')
        return response.json() as Promise<{ country?: string; currency?: string; region?: string; settlement_currency?: string; first_film_country_eligible?: boolean | null; india_offer?: IndiaOffer0912 | null; local_method?: string | null }>
      })
      .then(({ country, currency, region, settlement_currency, local_method, first_film_country_eligible, india_offer }) => {
        if (cancelled) return
        setSettlementCurrency(settlement_currency === 'brl' ? 'brl' : 'usd')
        setLocalMethod(local_method === 'upi' ? 'upi' : null)
        setPaisComGratis(typeof first_film_country_eligible === 'boolean' ? first_film_country_eligible : null) // KINEO-PRICING-CONFIANCA-3011
        // KINEO-INDIA-B-0912 — com a oferta indiana, o UPI do preço global sai do cartão (dois "UPI" com preços diferentes confundem);
        // o botão de compra global (Stripe) continua. Uma oferta sem os 3 planos não acende nada.
        const offer = india_offer && Array.isArray(india_offer.plans) && india_offer.plans.length === 3 ? india_offer : null
        setIndiaOffer(offer)
        if (offer) {
          setLocalMethod(null)
          void trackEvent('india_price_shown', { surface: 'pricing', country: 'IN', price_campaign: offer.campaign })
        }
        const safeCurrency: DisplayCurrency =
          'usd' // KINEO-USD-ONLY-2026-08-19
        const safeRegion = coercePriceRegion(region)
        setDisplayCurrency(safeCurrency)
        setDisplayRegion(safeRegion)
        if (!currencyTrackedRef.current) {
          currencyTrackedRef.current = true
          void trackEvent('pricing_currency_resolved', {
            currency: safeCurrency,
            price_region: safeRegion,
            country: String(country || 'unknown').slice(0, 2).toUpperCase(),
          })
        }
      })
      .catch(() => {
        if (!cancelled) { setDisplayCurrency('usd'); setPaisComGratis(null) } // KINEO-PRICING-CONFIANCA-3011 — sem resposta, sem promessa de grátis
      })

    return () => { cancelled = true }
  }, [])

  // Push #173 — iOS Safari blocks window.location.href inside async/await
  // (user gesture chain is severed after the first await). Fix: navigate
  // directly to the GET checkout endpoint which does a server-side 302
  // redirect to Stripe. No fetch(), no await, no gesture breakage.
  function handleBuy(tier: BuyableTier, placement: 'card' | 'mobile_sticky' = 'card') {
    // KINEO-TROCA-BUSINESS-2026-10-10 — quem já assina sobe para o Business pela TROCA (o checkout recusaria a 2ª assinatura).
    if (planSwitch.subscribed && tier === 'business') {
      void handleBusinessSwitch('business', 'Business')
      return
    }
    if (planSwitch.subscribed && (tier === 'starter' || tier === 'basic' || tier === 'pro')) {
      const plan = buildPricing(resolvedCurrency, resolvedRegion, regra).find((p) => p.tier === tier)
      void handleSwitchPlan(tier, plan?.name ?? tier, plan?.price ?? '')
      return
    }
    // KINEO-AUTOPILOT-299-2026-07-26 — Autopilot has no annual SKU and no
    // intro month; the server enforces both, this just avoids sending params
    // that would be silently dropped.
    const isAutopilotFamily = tier === 'autopilot' || tier === 'autopilot_lite' // KINEO-AUTOPILOT-LITE
    const billingParam = billing === 'annual' && !isAutopilotFamily ? '&billing=annual' : '&billing=monthly'
    // KINEO-BUSINESS-84-2026-10-09 — Business também é só mensal e sem cupom: o servidor força mensal e descarta o cupom
    // (um ?billing=annual vindo do toggle vira mensal lá); aqui a telemetria e o cupom já seguem a regra.
    const isBusiness = tier === 'business'
    const isMonthlyOnly = isAutopilotFamily || isBusiness
    // #453 — forward a ?promo= code (e.g. /pricing?promo=FOUNDING50 from the
    // win-back emails) into checkout so the discount auto-applies on plan click.
    const pricingParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
    // KINEO-WELCOME20-NO-CARTAO-2026-10-09 — sem cupom na URL, o Creator/Studio mensal leva o WELCOME20 que o cartão mostra.
    const cardPromo = welcomeOnCard(tier) ? WELCOME20_PROMOTION_CODE : null
    if (restoredPromo && restored?.tier === tier && !pricingParams?.has('promo')) pricingParams?.set('promo', restoredPromo)
    const promo = pricingParams?.get('promo') ?? cardPromo
    const promoParam = promo && !isBusiness ? `&promo=${encodeURIComponent(promo)}` : '' // KINEO-BUSINESS-84-2026-10-09: Business sem cupom
    // Display language only; the server still decides the discount from protected attribution.
    const affiliateLanguageParam = affiliateOnCard(tier) ? `&ui_lang=${encodeURIComponent(interfaceLanguage)}` : ''
    const rawIntentCampaign = pricingParams?.get('intent_campaign')
    const intentCampaign = sanitizePricingIntentCampaign(rawIntentCampaign)
    const intentParam = intentCampaign ? `&intent_campaign=${encodeURIComponent(intentCampaign)}` : ''
    // KINEO-INTRO-MONTH-2026-07-13 — Starter/Creator monthly levam o 1º mês
    // com desconto ($4.90/$9.90). O servidor valida elegibilidade (1 por
    // cliente) e ignora o param em annual/pro — aqui só pedimos.
    const filmCheckout = pedidoDoFilme ? portaPlanCheckout(pedidoDoFilme, tier, billing, menuLanguage) : null
    const introParam = !filmCheckout && billing === 'monthly' && (tier === 'starter' || tier === 'basic') ? '&intro=1' : ''
    const effectiveBilling = isMonthlyOnly ? 'monthly' : billing // KINEO-BUSINESS-84-2026-10-09
    // An order already has its own campaign. Do not replace it with an editor draft or the pricing campaign.
    const destination = filmCheckout ? filmCheckout + promoParam : editorCheckoutLink(
      episodeCheckoutHref(conversionCheckoutHref(`/api/stripe/checkout?tier=${tier}${billingParam}${promoParam}${introParam}${intentParam}${affiliateLanguageParam}`, 'pricing', `${tier}_${effectiveBilling}`), episodeOwner, pricingParams),
      episodeOwner, pricingParams,
    )
    const started = checkout.launch(
      tier,
      destination,
      { tier, billing: effectiveBilling, intro: introParam !== '', pricing_surface: 'pricing_page', ...(MRR_CONVERSION_ENABLED && !isAutopilotFamily ? conversionMetadata('pricing', `${tier}_${effectiveBilling}`) : {}), previous_intent_campaign: intentCampaign, ...(cardPromo && !isBusiness && !pricingParams?.get('promo') ? { card_promo: cardPromo } : {}) },
    )
    // A suppressed duplicate click must not double-count the funnel or fire a
    // second TikTok InitiateCheckout.
    if (!started) return
    rememberPricingClick(destination, episodeOwner)
    const eventName = tier === 'pro'
      ? 'pro_checkout_clicked'
      : tier === 'starter'
        ? 'starter_checkout_clicked'
        : tier === 'autopilot'
          ? 'autopilot_checkout_clicked'
          : tier === 'autopilot_lite'
            ? 'autopilot_lite_checkout_clicked'
            : tier === 'business'
              ? 'business_checkout_clicked' // KINEO-BUSINESS-84-2026-10-09
              : 'basic_checkout_clicked'
    const attribution = buildPricingPlanChoiceAttribution({
      tier,
      billing: effectiveBilling,
      intentCampaign: rawIntentCampaign,
    })
    trackPricingEvent(eventName, attribution ?? undefined)
    // KINEO-PILOT-99-2026-07-26 — o guard `if (tier !== 'autopilot')` saiu: a
    // união em lib/trackClick.ts já aceita 'autopilot', então o SKU de maior
    // ARPU deixa de ser invisível em /admin/click-stats.
    trackCheckoutClick(tier)
    // #457 — TikTok Pixel: InitiateCheckout = purchase intent (warmest retargeting audience)
    try {
      const ttq = (window as unknown as { ttq?: { track: Function } }).ttq
      if (ttq && typeof ttq.track === 'function') ttq.track('InitiateCheckout', { content_name: tier })
    } catch { /* non-blocking */ }
  }

  // KINEO-PILOT-99-2026-07-26 — o piloto é uma compra ÚNICA (?pack=…), não um
  // tier de assinatura, então não passa por handleBuy: nada de billing, promo,
  // intro ou annual se aplica a ele. Mesmo launcher, mesma trava anti-duplo-clique.
  function handleBuyAutopilotPilot() {
    const started = checkout.launch(
      'autopilot_pilot',
      '/api/stripe/checkout?pack=autopilot_pilot',
      { sku: 'autopilot_pilot', pricing_surface: 'pricing_page' },
    )
    if (!started) return
    trackPricingEvent('autopilot_pilot_checkout_clicked')
    trackCheckoutClick('autopilot_pilot')
    try {
      const ttq = (window as unknown as { ttq?: { track: Function } }).ttq
      if (ttq && typeof ttq.track === 'function') ttq.track('InitiateCheckout', { content_name: 'autopilot_pilot' })
    } catch { /* non-blocking */ }
  }

  function handleCheckoutSetupRetry() {
    if (!checkoutSetupFailure) return
    const telemetry = checkoutSetupFailureTelemetry(checkoutSetupFailure)
    const retryKey = `setup_retry:${checkoutSetupFailure.selection}`
    const started = checkout.launch(
      retryKey,
      checkoutSetupFailure.destination,
      { ...telemetry, pricing_surface: 'checkout_setup_failure_return' },
    )
    if (!started) return
    void trackEvent('checkout_setup_failure_retry_clicked', telemetry)
  }

  useEffect(() => {
    const search = window.location.search
    if (readCheckoutSetupFailureFromSearch(search)) return
    const last = recoverPricingClick(search, episodeOwner)
    setRestored(last)
    setCheckoutSetupFailure(last?.context ?? null)
    if (!last) return
    setRequestedTier(last.tier)
    if (last.context.billing) setBilling(last.context.billing)
  }, [episodeOwner])

  useEffect(() => {
    if (checkoutError) document.getElementById('pricing-checkout-error')?.scrollIntoView?.({ block: 'center' })
  }, [checkoutError, checkoutSetupFailure])

  // Push #173 — read checkout_error / already_subscribed from URL params
  // set by the GET checkout handler when it can't create a Stripe session.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const err = params.get('checkout_error')
    // URLSearchParams already decodes values. Calling decodeURIComponent a
    // second time turned a legitimate '%' in any provider message into a
    // URIError and replaced the checkout explanation with a page crash.
    if (err) setCheckoutError(err)
    if (params.get('already_subscribed') === '1') setAlreadySubscribed(true)

    // KINEO-PORTA-ERRO-VISIVEL-2026-09-09 (rotina noite r8) — a frase que a
    // Stripe escreveu ja esta na tela desta pessoa; o que faltava era ela
    // chegar ate nos. O servidor corta tudo depois do primeiro ':' para nao
    // vazar dado de pagamento no codigo de motivo, e com isso perde a
    // explicacao. Aqui ela e classificada pela frase INTEIRA e gravada
    // redigida — uma linha por sessao e por classe.
    const errorSignal = readCheckoutErrorSignal(window.location.search)
    setCheckoutErrorSignal(errorSignal)
    if (errorSignal) {
      const signalKey = checkoutErrorSignalStorageKey(errorSignal)
      let signalTracked = false
      try {
        signalTracked = sessionStorage.getItem(signalKey) === '1'
      } catch {
        // Dedupe e opcional; a falha nao pode ficar sem registro por causa
        // de um navegador que bloqueia storage.
      }
      if (!signalTracked) {
        void trackEvent(
          'checkout_error_shown',
          checkoutErrorSignalTelemetry(errorSignal),
        ).then((stored) => {
          if (!stored) return
          try {
            sessionStorage.setItem(signalKey, '1')
          } catch {
            // O evento esta gravado; storage indisponivel nao muda nada.
          }
        })
      }
    }

    const setupFailure = readCheckoutSetupFailureFromSearch(window.location.search)
    if (setupFailure) setCheckoutSetupFailure(setupFailure)
    const resumeUnavailable = isCheckoutResumeUnavailable(window.location.search)
    setCheckoutResumeUnavailable(resumeUnavailable)

    if (resumeUnavailable) {
      const storageKey = checkoutResumeUnavailableStorageKey()
      let alreadyTracked = false
      try {
        alreadyTracked = sessionStorage.getItem(storageKey) === '1'
      } catch {
        // Analytics dedupe is optional; the explanation must stay visible.
      }
      if (!alreadyTracked) {
        void trackEvent(
          'checkout_resume_unavailable_viewed',
          checkoutResumeUnavailableTelemetry(),
        ).then((stored) => {
          if (!stored) return
          try {
            sessionStorage.setItem(storageKey, '1')
          } catch {
            // The event is stored; unavailable browser storage changes no behavior.
          }
        })
      }
    }

    if (!setupFailure) return

    const storageKey = checkoutSetupFailureStorageKey(setupFailure)
    try {
      if (sessionStorage.getItem(storageKey) === '1') return
    } catch {
      // Analytics dedupe is optional; the retry itself must stay available.
    }

    void trackEvent(
      'checkout_setup_failure_return_viewed',
      checkoutSetupFailureTelemetry(setupFailure),
    ).then((stored) => {
      if (!stored) return
      try {
        sessionStorage.setItem(storageKey, '1')
      } catch {
        // Event is stored; unavailable browser storage changes no behavior.
      }
    })
  }, [])



  // KINEO-PRICING-CONFIANCA-3011 — o depoimento solitário virou 3 provas, todas reais e conferíveis: o único depoimento público
  // (Rick, com permissão escrita, /reviews), as views do post do filme mais visto (lib/home/cardSocialStats.ts) e os dois selos que a
  // home já mostra. Depoimento escrito existe 1 (DEPOIMENTOS_REAIS); nenhum foi inventado.
  const veteranos = CARD_SOCIAL_STATS['filme-veteranos']
  const reviewQuote = (
        <section className="pricing-proof3" aria-label="What people say and see" data-pricing-proof-count={veteranos ? 3 : 2}>
          <figure className="pricing-proof">
            <blockquote>“Too many good ideas die in the mind. This is a product that gives them an escape route.”</blockquote>
            <figcaption>Rick Crossley, subscriber · <a href="/reviews">our honest reviews →</a></figcaption>
          </figure>
          {veteranos ? (
            <figure className="pricing-proof">
              <p className="pricing-proof-n">{compactCount(veteranos.views)} views</p>
              <figcaption>A Kineo film on our {veteranos.source}: “Why is Veterans Day always November 11?” · <a href={veteranos.url} target="_blank" rel="noopener">see the post →</a></figcaption>
            </figure>
          ) : null}
          <figure className="pricing-proof">
            <p className="pricing-proof-n">{PROVA_FAZIER}</p>
            <figcaption>Also featured on <a href="https://theresanaiforthat.com/ai/kineo/" target="_blank" rel="noopener">There&apos;s An AI For That →</a></figcaption>
          </figure>
        </section>
  )

  const businessPlans = <><PricingBusinessBlock onBuy={() => handleBuy('business')} pending={purchasing === 'business'} switchLabel={switching === 'business' ? 'Switching…' : planSwitchLabel(planSwitch, 'business', 'Business')} switchNote={planSwitch.subscribed && planSwitch.tier !== 'business'} /><PricingTeamsBlock /></>
  const referencePeople = <>
        {/* KINEO-WORKS-WITH-CLAUDE-2026-09-30 — selo de confiança verdadeiro: o conector MCP (/api/mcp) funciona hoje
            como conector personalizado no Claude. Fica LOGO ABAIXO dos planos (perto do botão de compra): o topo da
            página esconde de propósito todo <p> solto (.pricing-blue .pricing-intro>p). Texto, sem logo da Anthropic,
            e sem "official/partner/directory" enquanto a listagem estiver em revisão (guardião
            test-works-with-claude-2026-09-30). Aba nova: o link não tira o comprador da página de preços. */}
        {!watchPricing && <p className="mt-5 text-center text-[12.5px] font-semibold text-[var(--muted)]">
          <a
            href="/claude-connector?src=pricing_badge#connect"
            target="_blank"
            rel="noopener"
            className="underline-offset-2 hover:underline"
            style={{ color: 'var(--muted)' }}
          >
            ✦ Works with Claude · add Kineo as a connector →
          </a>
        </p>}

        {/* KINEO-CEO-HOUR-2026-08-17 (#5) — o tradutor de creditos VISIVEL,
            nao so no FAQ: uma fita de precos por resultado. */}
        {/* KINEO-PRECOS-REFINO-2026-10-09 — com o cartão novo, cada plano já diz o que o crédito compra, motor por motor. */}
        {valueCards ? null : (
        <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-[var(--border)] bg-[var(--card)] px-5 py-4">
          <p className="mb-2.5 text-center text-[12px] font-extrabold uppercase tracking-[.14em] text-[var(--accent)]">What one credit buys</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[12.5px] font-semibold text-[var(--muted)]">
            <span>🎬 Standard film — <b className="text-[var(--text)]">{creditsPerReferenceVideo('cinematic_ai', regra)} cr</b></span>
            <span>🎞 {klingPaidName} — <b className="text-[var(--text)]">{creditsPerReferenceVideo('cinematic_hollywood')} cr</b></span>
            <span>🖼 Image — <b className="text-[var(--text)]">1-5 cr</b></span>
            <span>🎙 Voiceover — <b className="text-[var(--text)]">1-2 cr</b></span>
            <span>✨ HD Enhance — <b className="text-[var(--text)]">10 cr</b></span>
          </div>
        </div>
        )}

        {/* [KINEO-COMMERCIAL-LICENSE-2026-08-12] — a primeira pergunta de
            qualquer agência ("posso vender isso pro meu cliente?") não tinha
            resposta em lugar nenhum desta página. A linha abaixo NÃO promete
            nada além do que os /terms já concedem hoje: uso comercial (seção
            2), propriedade do output (seções 3 e 5) — e diz o limite que a
            MESMA seção 5 impõe (não revender o Serviço em si). Vale para todos
            os planos, por isso vive abaixo da grade inteira e não dentro de um
            card. Sem preço, sem desconto, sem entitlement: só licença. */}
        {/* KINEO-PRECOS-REFINO-2026-10-09 — com o cartão novo, "Commercial use" está em "Included" de cada plano. */}
        {valueCards ? null : (
        <p className="mx-auto mt-5 max-w-2xl text-center text-[12.5px] font-semibold leading-relaxed text-[var(--muted)]">
          <span aria-hidden="true" style={{ color: 'var(--accent)' }}>✓</span> Commercial use is included
          on every plan: the videos you generate are yours to post, monetize or deliver to a client.
          What you cannot resell is Kineo itself —{' '}
          <Link href="/terms" className="font-bold text-[var(--accent)] hover:underline">
            see the terms
          </Link>
          .
        </p>
        )}

        {/* KINEO-BUSINESS-84-2026-10-09 — o plano Business, EMBAIXO dos 3 cartões (que ficam intactos), antes dos créditos avulsos.
            KINEO-TROCA-BUSINESS-2026-10-10 — quem já assina vê "Switch to Business" / "Current plan" e troca sem checkout. */}
        <OneTimeItemOffer surface="pricing" checkout={checkout} />{/* KINEO-COMPRA-AVULSA-2410 — one-off results next to the plan choices; plan prices stay untouched. */}

  </>
  const pricingOffers = <>
        <div className="mx-auto max-w-3xl">{billing === 'annual' ? <AnnualEarlyOfferBadge /> : null}</div>{/* KINEO-KIT-BF-VENDA-2010 — o selo do anual ("2 meses grátis" até 21/11: só pinta num plano em que baixa o preço; hoje nenhum, o anual de 30% já vence) e o Kit Black Friday embaixo do Business (o Business vê "incluído no seu plano"; venda fechada = nada) */}
        {/* KINEO-PRICING-LIMPO-0411 — fundador 04/11: "quero tirar também essas duas coisas": Kit BF e Kids saem do /pricing; os produtos seguem nas páginas deles. */}
        {PRICING_SHOW_ADS_BLOCK ? <PricingAdsBlock /> : null}
        {TOPUPS_LIVE ? <PricingCreditsBlock /> : null}{/* KINEO-PRECO-MERCADO-0411 — sem top-up à venda, /pricing não anuncia crédito avulso */}
        {watchPricing && ACCOUNT_MENU_MAY_RENDER && <PricingAccountCredits signedIn={signedIn} />}
        {/* ══════════════════════════════════════════════════════════════
            KINEO-AUTOPILOT-299-2026-07-26 — DONE-FOR-YOU TIER.

            Deliberately OUTSIDE the 3-card grid. Dropped into that row, $299
            next to $37.90 reads as a mistake. Standing alone, next to what a
            human editing agency charges for the same output, it reads as a
            bargain — which, at 30 Shorts/month, it is:
              VidChops     $495/mo   for 16 shorts  → $30.94 per short
              Tasty Edits  $2,400/mo for 30 shorts  → $80.00 per short
              Kineo Autopilot $299/mo for 30 shorts → $9.97 per short
            The comparison is honest about what differs (an agency gives you a
            human editor; we give you a machine that never misses a day), so
            the claim survives contact with a prospect who checks it.

            Monthly only — no annual toggle applies to this card.
            ══════════════════════════════════════════════════════════════ */}
        {/* KINEO-PAID-NOT-ENTITLED-2026-08-06 — âncora de aterrissagem. Quem
            chega de /autopilot clicando "See what Autopilot adds" já sabe o que
            quer; sem o id ele caía no topo, numa grade de 3 cards que de
            propósito NÃO contém o Autopilot. Mesmo degrau de desistência que o
            #paste do /wall resolveu ontem. */}
        {/* KINEO-AUTOPILOT-LITE-2026-09-16 (fundador: "vamos fazer esse Autopilot Lite… tudo integrado") — o degrau
            entre Studio e Autopilot: o mesmo robô, UMA vez por semana. Fica acima do $299 de propósito: quem chega
            aqui vindo dos planos de crédito vê primeiro o passo pequeno. */}
        {PRICING_SHOW_AUTOPILOT ? (
          <>
            <div id="autopilot-lite" className="mx-auto mt-14 max-w-5xl scroll-mt-24">
              <div className="mb-4 text-center">
                <div className="text-[12px] font-extrabold uppercase tracking-[.14em] text-[var(--muted)]">
                  Or let your series run itself
                </div>
                <h2 className="mt-2 text-[1.7rem] font-black tracking-tight text-[var(--text)]">
                  Autopilot Lite — one episode a week, published for you
                </h2>
              </div>
              <div
                className="relative overflow-hidden rounded-2xl border p-6 sm:p-8"
                style={{ borderColor: 'var(--border2)', background: 'linear-gradient(135deg, rgba(41,151,255,0.05) 0%, var(--card) 55%)' }}
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--indigo)] px-3 py-1 text-[12px] font-black uppercase tracking-[.12em] text-[var(--on-accent)]">
                  Weekly · done for you
                </div>
                <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:items-center">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[2.8rem] font-black leading-none tracking-tight text-[var(--text)]">
                        {displayCurrency ? formatCheckoutMoney(resolvedCurrency, AUTOPILOT_LITE_PRICES[resolvedCurrency]) : '—'}
                      </span>
                      <span className="text-[13px] font-semibold text-[var(--accent)]">/ month</span>
                    </div>
                    <p className="mt-3 text-[14px] leading-snug text-[var(--text)]">
                      You connect your YouTube channel once and pick a niche. Every week we write the next episode of
                      your series, narrate it, pick the footage, add captions and publish it to your channel. Same thread
                      every week, never a repeat.
                    </p>
                    <p className="mt-3 text-[12.5px] leading-snug text-[var(--muted)]">
                      About 4 to 5 episodes a month, each one continuing the last. Want a daily channel instead? That is
                      Autopilot, right below.
                    </p>
                    <p className="mt-3 text-[12px] font-semibold text-[var(--muted)]">
                      Includes {TIER_CREDITS.autopilot_lite} credits/month for videos you want to make yourself, on any
                      engine. Cancel anytime.
                    </p>
                  </div>
                  <div>
                    <ul className="flex flex-col gap-2.5">
                      {[
                        '📺 Your YouTube channel, connected once — we publish directly',
                        '🗓️ One episode every week, on the day and time you choose',
                        '🧵 Each episode continues the previous one — a real series, not random Shorts',
                        '✍️ Script, AI voiceover, footage, captions — all handled',
                        `✨ ${TIER_CREDITS.autopilot_lite} credits/month for your own videos, any engine`,
                        '⏸️ Pause, change the posting time, or cancel whenever you want',
                      ].map((f) => (
                        <li key={f} className="flex items-start gap-2 text-[13.5px] text-[var(--text)]">
                          <span className="mt-[3px] text-[var(--accent)]">✓</span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      disabled={purchasing === 'autopilot_lite'}
                      onClick={() => handleBuy('autopilot_lite')}
                      className="mt-6 block w-full rounded-xl bg-[var(--indigo)] px-4 py-3.5 text-center text-[14px] font-extrabold text-[var(--on-accent)] shadow-[0_8px_24px_rgba(41,151,255,.3)] transition hover:brightness-110 disabled:opacity-60"
                    >
                      {purchasing === 'autopilot_lite' ? 'Opening secure checkout…' : 'Start Autopilot Lite →'}
                    </button>
                    <p className="mt-2 text-center text-[12px] font-semibold text-[var(--muted)]">
                      🔒 Secure Stripe checkout · billed by Kineo · cancel anytime · 7-day money-back
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div id="autopilot" className="mx-auto mt-14 max-w-5xl scroll-mt-24">
              <div className="mb-4 text-center">
                <div className="text-[12px] font-extrabold uppercase tracking-[.14em] text-[var(--muted)]">
                  Or don&apos;t make videos at all
                </div>
                <h2 className="mt-2 text-[1.7rem] font-black tracking-tight text-[var(--text)]">
                  Autopilot — we run your channel for you
                </h2>
              </div>

              <div
                className="relative overflow-hidden rounded-2xl border p-6 sm:p-8"
                style={{
                  borderColor: 'var(--border2)',
                  background: 'linear-gradient(135deg, var(--accent-soft) 0%, var(--card) 75%)',
                }}
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-[12px] font-black uppercase tracking-[.12em] text-[var(--on-accent)] shadow-[0_4px_18px_rgba(41,151,255,.45)] bg-[var(--indigo)]">
                  Done for you
                </div>

                <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:items-center">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[2.8rem] font-black leading-none tracking-tight text-[var(--text)]">
                        {displayCurrency ? formatCheckoutMoney(resolvedCurrency, AUTOPILOT_PRICES[resolvedCurrency]) : '—'}
                      </span>
                      <span className="text-[13px] font-semibold text-[var(--accent)]">/ month</span>
                    </div>
                    <p className="mt-3 text-[14px] leading-snug text-[var(--text)]">
                      You connect your YouTube channel once. We publish one Short to it
                      every single day — script, voiceover, footage, captions, title,
                      description and upload. You do nothing.
                    </p>
                    <p className="mt-3 text-[12.5px] leading-snug text-[var(--muted)]">
                      That is 30 Shorts a month, about{' '}
                      {displayCurrency
                        ? formatCheckoutMoney(resolvedCurrency, Math.round(AUTOPILOT_PRICES[resolvedCurrency] / 30))
                        : 'a tenth of the agency rate'}{' '}
                      each. A human editing agency charges USD $495/month for 16 Shorts, or
                      USD $2,400/month for 30. Autopilot does not give you a human editor —
                      it gives you a machine that has never missed a day.
                    </p>
                    <p className="mt-3 text-[12px] font-semibold text-[var(--muted)]">
                      Includes {TIER_CREDITS.autopilot} credits/month for videos you want to
                      make yourself, on any engine. Cancel anytime.
                    </p>
                  </div>

                  <div>
                    <ul className="flex flex-col gap-2.5">
                      {[
                        '📺 Your YouTube channel, connected once — we publish directly',
                        '🗓️ One Short published every day, automatically',
                        '🧠 Topics chosen for you and never repeated',
                        '✍️ Script, AI voiceover, footage, captions — all handled',
                        `✨ ${TIER_CREDITS.autopilot} credits/month for your own videos, any engine`,
                        '⏸️ Pause, change the posting time, or cancel whenever you want',
                      ].map((f) => (
                        <li key={f} className="flex items-start gap-2 text-[13.5px] text-[var(--text)]">
                          <span className="mt-[3px] text-[var(--accent)]">✓</span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      disabled={purchasing === 'autopilot'}
                      onClick={() => handleBuy('autopilot')}
                      className="mt-6 block w-full rounded-xl bg-[var(--indigo)] px-4 py-3.5 text-center text-[14px] font-extrabold text-[var(--on-accent)] shadow-[0_8px_24px_rgba(41,151,255,.35)] transition hover:brightness-110 hover:shadow-[0_10px_30px_rgba(41,151,255,.45)] disabled:opacity-60"
                    >
                      {purchasing === 'autopilot' ? 'Opening secure checkout…' : 'Start Autopilot →'}
                    </button>
                    <p className="mt-2 text-center text-[12px] font-semibold text-[var(--muted)]">
                      🔒 Secure Stripe checkout · billed by Kineo · cancel anytime · 7-day money-back
                    </p>
                  </div>
                </div>

                {/* ══════════════════════════════════════════════════════════════
                    KINEO-PILOT-99-2026-07-26 — $99 / 7-DAY PILOT.

                    Attached to the Autopilot card, not a fourth tier in the grid.
                    A fourth column turns a choice into a comparison exercise; this
                    is the same product with a smaller first step, so it belongs
                    under the product it steps into.

                    Why it exists: 713 signups, 3 paying customers, and 82% of
                    activated users made exactly one video and left. The $299 buyer
                    is not in that base — so the ask is $99 once, and the $299
                    upgrade becomes a decision to NOT interrupt something already
                    running on the customer's own channel.

                    Copy discipline: it promises exactly what the cron delivers —
                    7 Shorts, one per day, at the hour the customer picks. No
                    "grow your channel", no view counts, no revenue claims.
                    ══════════════════════════════════════════════════════════════ */}
                <div
                  className="mt-7 rounded-xl border border-dashed p-5 sm:p-6"
                  style={{ borderColor: 'var(--border2)', background: 'var(--accent-soft)' }}
                >
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_auto] md:items-center">
                    <div>
                      <div className="text-[12px] font-extrabold uppercase tracking-[.12em] text-[var(--accent)]">
                        Not ready for {displayCurrency ? formatCheckoutMoney(resolvedCurrency, AUTOPILOT_PRICES[resolvedCurrency]) : 'the monthly'}/month?
                      </div>
                      <h3 className="mt-1.5 text-[1.15rem] font-black tracking-tight text-[var(--text)]">
                        Try it for one week —{' '}
                        {displayCurrency ? formatCheckoutMoney(resolvedCurrency, AUTOPILOT_PILOT_PRICES[resolvedCurrency]) : '—'}, once
                      </h3>
                      <p className="mt-2 text-[13.5px] leading-snug text-[var(--text)]">
                        {AUTOPILOT_PILOT_DAYS} Shorts published to your YouTube channel,
                        one per day, at the time you pick. If you don&apos;t want to
                        continue, the videos are yours and that&apos;s it.
                      </p>
                      <p className="mt-2 text-[12px] leading-snug text-[var(--muted)]">
                        One-time payment — not a subscription, nothing to cancel. It ends
                        on its own after {AUTOPILOT_PILOT_DAYS} days. A human editing agency
                        would charge you roughly USD $217 for {AUTOPILOT_PILOT_DAYS} Shorts
                        at their $30.94-per-Short rate.
                      </p>
                    </div>

                    <div className="md:w-[230px]">
                      <button
                        type="button"
                        disabled={purchasing === 'autopilot_pilot'}
                        onClick={handleBuyAutopilotPilot}
                        className="block w-full rounded-xl border border-[var(--accent)] px-4 py-3 text-center text-[13.5px] font-extrabold text-[var(--accent)] transition hover:bg-[var(--indigo)] hover:text-[var(--on-accent)] disabled:opacity-60"
                      >
                        {purchasing === 'autopilot_pilot'
                          ? 'Opening secure checkout…'
                          : `Start the ${AUTOPILOT_PILOT_DAYS}-day pilot →`}
                      </button>
                      <p className="mt-2 text-center text-[12px] font-semibold text-[var(--muted)]">
                        🔒 Stripe · one-time · no auto-renew
                      </p>
                    </div>
                  </div>
                </div>

                <AutopilotBreakEvenCalculator
                  currency={resolvedCurrency}
                  pending={purchasing}
                  onStartMonthly={() => handleBuy('autopilot')}
                  onStartPilot={handleBuyAutopilotPilot}
                />
              </div>
            </div>
          </>
        ) : null}

        {/* ROBO-ENTRY-490 — the one-time $4.90 Starter Pack was moved UP to a
            featured entry offer above the plans; the duplicate secondary button
            that used to sit here was removed to avoid a repeated adjacent CTA. */}

        {/* KINEO-2026-07-06 — Pix/Mercado Pago (BR) section removed at Joseph's request. */}


        {/* KINEO-QUOTE-PRICING-2026-08-24 (pacote noturno, UI#5) — a voz real
            na página onde 44 pessoas morreram no preço. Quem hesita no valor
            lê um assinante de verdade, com nome e link verificável (mesmas
            regras da home #304: só citação autorizada, sem parede de estrelas). */}
        {watchPricing && <><details className="pricing-watch-availability"><summary>Plan availability</summary><Kling4TrialNotice surface="pricing" /><Kling4PaidNotice surface="pricing" availability={kling4Availability} /></details><section className="pricing-watch-teams" id="teams" aria-labelledby="pricing-watch-teams-title"><h2 id="pricing-watch-teams-title">For teams &amp; business</h2>{businessPlans}</section></>}


  </>
  const siteNovoActive = SITE_NOVO_SALVIA_0712 || SITE_NOVO_SPLIT_MODE === 'all' || initialSiteNovoActive // KINEO-SITE-NOVO-TODOS-0812 — visitante sem sessão também
  const hasCompletedFilm = !siteNovoActive || signedIn !== true ? false : completed
  const deliveredFilm = signedIn === true ? latestFilm : null
  useEffect(() => {
    if (siteNovoActive) document.documentElement.dataset.siteNovo = '1'
  }, [siteNovoActive])
  const gradeDePlanos = valueCards ? (() => {
          // KINEO-PRECOS-CARTAO-VALOR-2026-10-09 — o palco novo: mesmo plano, mesmo preço, mesmo handleBuy; muda o que o cartão
          // CONTA (o que os créditos compram, calculado dentro do cartão por lib/pricingPlanValue.ts) e a cara.
          // KINEO-PRECOS-REFINO-2026-10-09 — o desenho da InVideo (fundador, madrugada de 09/10): no anual, o mensal riscado ao
          // lado do preço; "Get <plano>" logo abaixo do preço; embaixo do botão, a economia do anual (ou "Cancel anytime");
          // no pé, o que vem incluso. Nenhum número digitado: economia = 12 × getTierPrice − getAnnualPrice, na moeda da tela.
          const valuePlans = buildPricing(resolvedCurrency, resolvedRegion, regra).filter((p) => p.tier === 'starter' || p.tier === 'basic' || p.tier === 'pro')
          if (watchPricing) valuePlans.sort((a, b) => Number(b.tier === 'basic') - Number(a.tier === 'basic'))
          const Cartao: (props: ComponentProps<typeof PlanoEmCartas>) => ReactNode = watchPricing ? PlanValueCard : PlanoEmCartas
          // A luz âmbar fica em um botão só: o plano pedido no link, o Creator, ou o degrau acima de quem já assina.
          const destaque = planSwitch.subscribed ? (planSwitch.tier === 'starter' ? 'basic' : planSwitch.tier === 'basic' ? 'pro' : null) : requestedTier ?? 'basic'
          const cartoes = valuePlans.map((p) => {
                    const tier = p.tier as PaidTier
                    const annual = billing === 'annual'
                    const switchLabel = planSwitchLabel(planSwitch, p.tier as SwitchableTier, p.name)
                    const ctaLabel = switching === p.tier ? 'Switching…' : (switchLabel ?? `Get ${p.name}`)
                    const buyLabel = purchasing === p.tier
                      ? 'Opening secure checkout…'
                      : signedIn === false && !guestCheckoutCoversPlanClick({ live: GUEST_CHECKOUT_LIVE, promoRequested: arrivedWithPromo, introDiscount: billing === 'monthly' && (p.tier === 'starter' || p.tier === 'basic') && hasIntroOffer(p.tier, resolvedCurrency, resolvedRegion) })
                        ? 'Sign up & continue'
                        : ctaLabel
                    // KINEO-PRECOS-ECONOMIA-0911 [fundador 09/11: "Sim para as 5" — decisão 1] — a economia em dinheiro, por mês e por ano:
                    // 12 × getTierPrice − o anual que este cartão cobra (com a oferta de 3 h, o preço dela). Nada digitado.
                    const annualSaving = annualSavingMinor(getTierPrice(tier, resolvedCurrency, resolvedRegion), annualMinorFor(tier))
                    const brlSaving = annualSavingMinor(planSettlementAmountMinor(tier, 'monthly', 'brl', getTierPrice(tier, 'usd')), planSettlementAmountMinor(tier, 'annual', 'brl', annualMinorFor(tier), ofertaNoPlano(tier) ? 'welcome' : 'regular'))
                    const savingWords = annualSavingWords(menuLanguage)
                    // KINEO-WELCOME20-NO-CARTAO-2026-10-09 — mensal do Creator/Studio: o 1º mês com 20%, o preço cheio riscado ao lado.
                    const welcome = (affiliateOnCard(tier) || welcomeOnCard(tier)) && displayCurrency ? welcomeFirstMonthMinor(tier as 'basic' | 'pro') : null
                    // KINEO-MENSAL-3H-0911 — o 1º mês com 30%, calculado do preço de lista (como a Stripe calcula o cupom); o cheio riscado ao lado.
                    const monthly3h = welcome === null && monthlyOfferOnCard(tier) && displayCurrency ? monthlyFirstMonthMinor(getTierPrice(tier, resolvedCurrency, resolvedRegion)) : null
                    const monthly3hBrl = monthlyFirstMonthMinor(planSettlementAmountMinor(tier, 'monthly', 'brl', getTierPrice(tier, 'usd')))
                    return (
                      <Cartao
                        directBuy={Boolean(purchaseEntry)}
                        key={p.tier}
                        compact={watchPricing}
                        tier={p.tier as PlanValueTier}
                        name={p.name}
                        popular={Boolean('popular' in p && p.popular)}
                        requested={requestedTier === p.tier}
                        selected={selectedTier === p.tier}
                        onSelect={() => { choosePlan(tier as 'starter' | 'basic' | 'pro'); void trackEvent('pricing_plan_selected', { tier, billing }) }}
                        cardId={pricingTierCardId(p.tier as PricingTierHandoffTier)}
                        credits={TIER_CREDITS[tier]}
                        segundos={tamanho}
                        // KINEO-CHECKOUT-CLAREZA-1610 — preço CHEIO por mês (mensal do caixa, ou anual ÷ 12): o cartão faz "≈ US$ X per film".
                        monthlyPriceMinor={displayCurrency ? (annual ? annualMinorFor(tier) / 12 : getTierPrice(tier, resolvedCurrency, resolvedRegion)) : null}
                        amount={annual ? annualPrices[tier].perMonth : welcome !== null ? formatCheckoutMoney(resolvedCurrency, welcome) : monthly3h !== null ? formatCheckoutMoney(resolvedCurrency, monthly3h) : p.price}
                        was={(annual || welcome !== null || monthly3h !== null) && displayCurrency ? (annual && ofertaNoPlano(tier) ? formatCheckoutMoney(resolvedCurrency, getAnnualPrice(tier, resolvedCurrency, resolvedRegion) / 12) : p.price) : undefined}
                        per={annual ? `/month, ${displayCurrency ? annualPrices[tier].total : '—'} billed yearly` : welcome !== null || monthly3h !== null ? `first month, then ${p.price}/month` : '/month'}
                        note={settlementCurrency === 'brl'
                          ? !annual && monthly3h !== null
                            // KINEO-MENSAL-3H-0911 — em reais, o mesmo cupom de 30% sobre o mensal da tabela, depois o mensal cheio.
                            ? `Charged in BRL: ${formatSettlementMoney('brl', monthly3hBrl)} first month, then ${formatSettlementMoney('brl', planSettlementAmountMinor(tier, 'monthly', 'brl', getTierPrice(tier, 'usd')))}/mo`
                            : welcome !== null
                            // KINEO-WELCOME20-NO-CARTAO-2026-10-09 — em reais, o cupom vale igual: 1º mês com 20%, depois o mensal da tabela.
                            ? `Charged in BRL: ${formatSettlementMoney('brl', Math.round((planSettlementAmountMinor(tier, 'monthly', 'brl', getTierPrice(tier, 'usd')) * (100 - (affiliateOnCard(tier) ? 50 : WELCOME20_PERCENT_OFF))) / 100))} first month, then ${formatSettlementMoney('brl', planSettlementAmountMinor(tier, 'monthly', 'brl', getTierPrice(tier, 'usd')))}/mo`
                            : `${settlementNote(
                            planSettlementAmountMinor(tier, billing === 'annual' ? 'annual' : 'monthly', 'brl', billing === 'annual' ? getAnnualPrice(tier, 'usd') : getTierPrice(tier, 'usd'), ofertaNoPlano(tier) ? 'welcome' : 'regular'),
                            'brl',
                            billing === 'annual' ? 'yr' : 'mo',
                          )}${annual && brlSaving.perYearMinor > 0 ? ` · ${savingWords.save} ${formatSettlementMoney('brl', Math.round(brlSaving.perMonthMinor))}${savingWords.month} · ${formatSettlementMoney('brl', brlSaving.perYearMinor)}${savingWords.year}` : ''}`
                          : indiaPlanNote0912(tier)}
                        ctaLabel={buyLabel}
                        ctaDisabled={purchasing === p.tier || (!watchPricing && (switching !== null || (Boolean(purchaseEntry) && (purchasing !== null || !displayCurrency))))}
                        ocupado={purchasing === p.tier || switching === p.tier}
                        atual={planSwitch.subscribed && planSwitch.tier === p.tier}
                        destaque={destaque === p.tier}
                        onBuy={() => handleBuy(tier)}
                        save={annual && displayCurrency && annualSaving.perYearMinor > 0
                          ? <span data-testid={`annual-saving-${tier}`}>{savingWords.save} <b>{formatCheckoutMoney(resolvedCurrency, annualSaving.perMonthMinor)}{savingWords.month}</b> · <b>{formatCheckoutMoney(resolvedCurrency, annualSaving.perYearMinor)}{savingWords.year}</b> {savingWords.vs}</span>
                          : welcome !== null
                            ? affiliateOnCard(tier) && affiliateOffer
                              ? affiliateOfferCopy(interfaceLanguage, affiliateOffer.partnerName)
                              : <>Save <b>{formatCheckoutMoney(resolvedCurrency, getTierPrice(tier, resolvedCurrency, resolvedRegion) - welcome)}</b> on your first month{welcomeDeadline.label ? <> · <b>{welcomeDeadline.label}</b></> : null /* KINEO-CHECKOUT-CLAREZA-1610 */}</>
                            : monthly3h !== null
                              ? <span data-testid={`monthly-first-month-${tier}`}><b>{MONTHLY_FIRST_MONTH_PERCENT_OFF}% off your first month</b> · save {formatCheckoutMoney(resolvedCurrency, getTierPrice(tier, resolvedCurrency, resolvedRegion) - monthly3h)}{/* KINEO-MENSAL-3H-0911 */}</span>
                              : undefined}
                        extra={localMethod === 'upi' && billing === 'monthly' && !planSwitch.subscribed && !affiliateOnCard(p.tier) && dodoVendeOPlano0812(p.tier) ? (
                          <a
                            href={`/api/dodo/checkout?tier=${p.tier}&utm_source=pricing_plan&utm_medium=local_method&utm_campaign=upi`}
                            data-testid={`plan-upi-${p.tier}`}
                            onClick={() => { void trackEvent('local_method_clicked', { surface: 'pricing_plan', method: 'upi', tier: p.tier, billing: 'monthly' }) }}
                            style={{ display: 'block', textAlign: 'center', fontSize: 12.5, fontWeight: 700, color: 'var(--pv-muted)' }}
                          >
                            Pay monthly with UPI / RuPay →
                          </a>
                        ) : undefined}
                        alternatives={alternativasDoPlano(TIER_CREDITS[tier], regra)}
                        included={[
                          ...(!watchPricing ? incluidoEmTodoPlano() : []),
                          ...('storageLine' in p && p.storageLine ? [p.storageLine] : []),
                          // Studio: 2 Enhance HD grátis por mês (app/api/enhance/route.ts, plano 'pro', `(count ?? 0) < 2`).
                          ...(p.tier === 'pro' ? studioPerks : []),
                        ]}
                      />
                    )
          })
          if (!watchPricing) return (
            <div className="pc-planos">
              <div id="plans" className="pc-tres" role="group" aria-label="Plans">{cartoes}</div>
              {/* Os mesmos números do cartão: o atalho lê as props dele. */}
              <AtalhoDosPlanos billing={billing} planos={cartoes.map(({ props: c }) => ({ id: c.cardId, tier: c.tier, name: c.name, amount: c.amount, was: c.was }))} />
              {temporadaPara && signedIn !== false && <OfertaBuscada conta={temporadaPara} lugar="plans" />}
            </div>
          )
          return (
            <>
              <style dangerouslySetInnerHTML={{ __html: PLAN_VALUE_STAGE_CSS }} />
              <PlanDetails collapsed={Boolean(purchaseEntry)}>
              <section className="pv-stage" data-direct-buy={purchaseEntry ? true : undefined} data-palette={valuePalette} aria-label="Plans">
                <div id="plans" className="pv-grid scroll-mt-24">
                  {cartoes}
                </div>
              </section>
              </PlanDetails>
              <style dangerouslySetInnerHTML={{ __html: CREDITOS_POR_MOTOR_CSS }} />{/* KINEO-PRICING-CONFIANCA-3011 — as tabelas por motor (as 3 dos cartões e as do antigo "Compare what each engine costs") num acordeão só, fechado */}
              <details className="pricing-engines" data-pricing-engines onToggle={(event) => { if (event.currentTarget.open) void trackEvent('pricing_engines_opened', { billing }) }}><summary>See credits by engine</summary><CreditosPorMotor />{PRECOS_DOIS_PRODUTOS_PUBLIC ? <TwoProductsPricing regra={regra} /> : null}</details>
            </>
          )
        })() : (
        <PlanDetails collapsed={Boolean(purchaseEntry)}>
        <div id="plans" className="scroll-mt-24 grid grid-cols-1 gap-7 md:grid-cols-3 max-w-5xl mx-auto pt-5 items-stretch">
          {buildPricing(resolvedCurrency, resolvedRegion, regra).map((p) => {
            const isPaid = p.tier === 'starter' || p.tier === 'basic' || p.tier === 'pro'
            // KINEO-2026-07-06 — cleaner pricing UI: same blue CTA on every card,
            // labeled with the plan name ("Choose Starter/Creator/Studio") so the
            // action is specific. The card displays; the button acts.
            const switchLabel = isPaid ? planSwitchLabel(planSwitch, p.tier as SwitchableTier, p.name) : null
            const ctaLabel = switching === p.tier ? 'Switching…' : (switchLabel ?? `Choose ${p.name}`)
            // KINEO-HOME-POLISH-R2-2026-07-27 — SO FORMA, nenhum numero ou palavra.
            // O plano recomendado usava exatamente o mesmo fundo (var(--card)) dos
            // outros dois: o unico sinal era a borda azul, que some assim que o
            // visitante rola. Agora ele usa as tres formas que um plano
            // recomendado usa para vencer — fundo proprio em gradiente, um nivel
            // a mais de elevacao, e um passo de escala no desktop. Os outros dois
            // ganharam a mesma sombra de card do resto do sistema, para pararem
            // de flutuar sem peso sobre o preto.
            return (
              <div
                key={p.tier}
                id={isPaid ? pricingTierCardId(p.tier as PricingTierHandoffTier) : undefined}
                data-pricing-tier-requested={requestedTier === p.tier ? 'true' : undefined}
                className={`group relative flex flex-col rounded-2xl border p-7 transition-all duration-200 ${
                  p.highlight
                    ? 'border-[var(--accent)] bg-gradient-to-b from-[var(--card)] to-[var(--card)] shadow-[inset_0_1px_0_var(--border),0_0_0_1px_rgba(41,151,255,0.35),0_24px_60px_-24px_rgba(41,151,255,0.5)] md:-translate-y-2 md:scale-[1.025]'
                    : 'border-[var(--border)] bg-[var(--card)] shadow-[inset_0_1px_0_rgba(255,255,255,0.045),0_18px_44px_-30px_rgba(0,0,0,0.95)] hover:-translate-y-1 hover:border-[var(--border2)] hover:shadow-[inset_0_1px_0_var(--border),0_26px_60px_-28px_rgba(0,0,0,1)]'
                } ${requestedTier === p.tier ? 'ring-2 ring-[var(--accent)] ring-offset-4 ring-offset-[var(--bg)]' : ''} scroll-mt-24`}
              >
                {/* Push #116 — Pro now carries the amber "MOST POPULAR"
                    flag instead of the blue "Best Value" pill. Popular
                    takes precedence when both are set so we don't paint
                    two stacked badges. */}
                {/* ONDA6 #9 (14/08) — hierarquia estava INVERTIDA: o selo mais
                    importante (Most Popular) era translucido e o secundario
                    (Best Value) era azul solido. Trocados; emoji fora (nenhum
                    selo da landing tem emoji). */}
                {requestedTier === p.tier ? (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--indigo)] px-3 py-1 text-[12px] font-black uppercase tracking-[.12em] text-[var(--on-accent)] shadow-[0_6px_20px_-6px_rgba(41,151,255,.85)]">
                    Your choice
                  </div>
                ) : p.popular ? (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--indigo)] px-3 py-1 text-[12px] font-black uppercase tracking-[.12em] text-[var(--on-accent)] shadow-[0_6px_20px_-6px_rgba(41,151,255,.85)]">
                    Most Popular
                  </div>
                ) : p.highlight ? (
                  <div
                    className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-[12px] font-black uppercase tracking-[.12em]"
                    style={{
                      background: 'var(--accent-soft)',
                      border: '1px solid var(--border2)',
                      color: 'var(--accent)',
                    }}
                  >
                    Best Value
                  </div>
                ) : null}
                {/* ONDA6 #10 (14/08) — o card abria direto no preco; agora tem
                    o nome grande como na landing (.nm). */}
                <div className="mt-1.5 text-[1.34rem] font-semibold tracking-[-.018em] text-[var(--text)]">
                  {p.name}
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-[2.4rem] font-black leading-none tracking-tight text-[var(--text)]">
                    {billing === 'annual'
                      ? `≈ ${annualPrices[p.tier as PaidTier].perMonth}`
                      : p.price}
                  </span>
                </div>
                <div className="mt-1 text-[12.5px] font-semibold text-[var(--accent)]">
                  {billing === 'annual'
                    ? `/mo, billed ${displayCurrency ? annualPrices[p.tier as PaidTier].total : '—'} yearly · save ${ofertaNoPlano(p.tier) ? ANNUAL_WELCOME_DISCOUNT_PERCENT : ANNUAL_DISCOUNT_PERCENT}%`
                    : p.priceSub}
                </div>
                {isPaid && <PlanStandardFilmCount tier={p.tier as PlanValueTier} />}
                {/* KINEO-MOEDA-LOCAL-2026-09-09 — o preço fica em dólar para todo mundo;
                    quem vai pagar em reais vê, e só ele, o valor exato da cobrança. */}
                {settlementCurrency === 'brl' ? (
                  <div className="mt-1 text-[12px] font-medium text-[var(--muted)]" data-testid="settlement-note">
                    {settlementNote(
                      planSettlementAmountMinor(
                        p.tier as PaidTier,
                        billing === 'annual' ? 'annual' : 'monthly',
                        'brl',
                        billing === 'annual' ? getAnnualPrice(p.tier as PaidTier, 'usd') : getTierPrice(p.tier as PaidTier, 'usd'),
                        ofertaNoPlano(p.tier) ? 'welcome' : 'regular',
                      ),
                      'brl',
                      billing === 'annual' ? 'yr' : 'mo',
                    )}
                  </div>
                ) : null}
                {/* KINEO-INTRO-MONTH-2026-07-13 — badge do 1º mês com desconto
                    (monthly only). Starter $4.90 / Creator $9.90 na 1ª fatura;
                    o checkout aplica via ?intro=1 (handleBuy). */}
                {/* KINEO-SPRINT-OFFER-2026-07-14 — renewal made explicit on the
                    badge itself (price + when it renews + cancel anytime), so
                    the intro can never read as the permanent price. */}
                {/* ═══════════════════════════════════════════════════════
                    KINEO-PRICING-MINIMAL-2026-08-03 — CARD DE 4 BLOCOS.

                    Decisão do fundador ao ver o card lado a lado com uma versão
                    enxuta: "gostei mais do modelo mais simples, com o número de
                    vídeos que gera em cada card".

                    O card agora responde só as duas perguntas que alguém faz em
                    5 segundos no celular: QUANTO CUSTA e QUANTO EU LEVO. Preço →
                    vídeos/mês → uma frase do que muda → botão → letra miúda.

                    O que saiu (e para onde): a lista de 4 bullets desce para a
                    tabela "ver comparação completa" (é lá que o comprador que
                    pesquisa a fundo vai olhar, e é onde a mecânica de crédito
                    pertence); o selo do 1º mês vira a linha miúda sob o botão,
                    onde o preço já foi decidido. Nada foi deletado da página —
                    só parou de disputar atenção no instante da decisão. */}
                {isPaid && !MRR_CONVERSION_ENABLED && <CreditMinutesSummary credits={TIER_CREDITS[p.tier as PaidTier]} regra={regra} />}
                {isPaid && <ConversionPlanCapacity key={`${p.tier}_${billing}`} tier={p.tier as PaidTier} billing={billing} currency={displayCurrency} region={resolvedRegion} surface="pricing" />}
                {isPaid && <p className="plan-credit-summary" style={MRR_CONVERSION_ENABLED ? { fontSize: 12, color: 'var(--muted)' } : undefined}>{TIER_CREDITS[p.tier as PaidTier]} credits / month</p>}
                {'videosPerMonth' in p && p.videosPerMonth ? (
                  <div className="mt-5 text-[17px] font-black tracking-tight text-[var(--accent)]">
                    {p.videosPerMonth}
                  </div>
                ) : null}
                {p.tier === 'pro' ? (
                  <div className="mt-3 text-[13px] text-[var(--muted)]">
                    <p>{studioPerks.join(' · ')}</p>
                    <StudioFilmCounts />
                  </div>
                ) : 'outcome' in p && p.outcome ? (
                  <p className="mt-1.5 mb-3 text-[13px] leading-relaxed text-[var(--muted)]">
                    {p.outcome.replaceAll('Kling 3', klingPaidName)}
                  </p>
                ) : null}
                {/* ═══ KINEO-CARD-QUANTIDADES-2026-08-25 (pedido do fundador,
                    referência Higgsfield) — "quando a pessoa bater o olho, ela
                    vê que está comprando BASTANTE coisa". A linha genérica
                    "all included" vira NÚMEROS por tier, todos derivados de
                    TIER_CREDITS ÷ creditCostFor (a mesma régua do caixa, #296)
                    — se um preço de motor mudar, os cards mudam sozinhos.
                    "up to" nos itens de custo variável (imagem 1-5cr) para o
                    número grande ser honesto. */}
                {isPaid && 'tier' in p && (p.tier === 'starter' || p.tier === 'basic' || p.tier === 'pro') && (() => {
                  const cr = p.tier === 'starter' ? TIER_CREDITS.starter : p.tier === 'basic' ? TIER_CREDITS.basic : TIER_CREDITS.pro
                  // ═══ KINEO-CARD-PILHA-2026-08-25 (fundador, referência
                  // Higgsfield v2: "encher os cards, ficar maior, a pessoa dar
                  // mais valor ao que está comprando") — cada MOTOR com nome e
                  // quantidade mensal, e as linhas que NÃO cabem no tier
                  // aparecem BLOQUEADAS com o plano que destrava (inveja
                  // vende; esconder o topo do catálogo não). Tudo derivado de
                  // TIER_CREDITS ÷ creditCostFor — régua do caixa, #296.
                  const costSeed = creditsPerReferenceVideo('cinematic_ai', regra)
                  // KINEO-MOTORES-SAEM-0511 — saem as linhas de filme dos dois motores que deixaram a oferta
                  const costFlag = creditsPerReferenceVideo('cinematic_hollywood')
                  // KINEO-AVATAR-FORA-2026-09-28 — a linha 'AI Presenter videos' (70 cr) só entra com AVATAR_PUBLIC=true:
                  // o Avatar saiu do catálogo público em 27/09. O custo continua no biller (engineCost 'presenter').
                  const costPres = creditsPerReferenceVideo('presenter')
                  const tierFor = (cost: number) => cost <= TIER_CREDITS.starter ? 'Starter' : cost <= TIER_CREDITS.basic ? 'Creator' : 'Studio'
                  const engineRows: { ic: string; name: string; cost: number; note?: string }[] = [
                    // KINEO-FILME-GRATIS-15S-2026-09-29 — a linha do motor de stock saiu (fora do catálogo público).
                    { ic: '🎬', name: 'Standard films', cost: costSeed },
                    ...(AVATAR_PUBLIC ? [{ ic: '🧑‍🎤', name: 'AI Presenter videos', cost: costPres }] : []),
                    { ic: '🏆', name: klingPaidName, cost: costFlag }, // KINEO-MOTOR-EM-MANUTENCAO-2026-09-15
                  ]
                  return (
                    <details className="plan-detail-breakdown">
                      <summary>What can I create with these credits?</summary>
                      <div className="mb-1 text-[12px] font-black uppercase tracking-[.14em] text-[var(--muted2)]">
                        Your {cr} credits every month =
                      </div>
                      <div className="flex flex-col gap-[3px]">
                        {engineRows.map((r) => {
                          const n = Math.floor(cr / r.cost)
                          const locked = n < 1
                          return (
                            <span
                              key={r.name}
                              className="flex items-baseline justify-between text-[12px] font-semibold"
                              style={{ color: locked ? 'var(--muted2)' : 'var(--text2)' }}
                            >
                              <span><KineoBoltText>{r.ic}</KineoBoltText> {r.name}</span>
                              {locked ? (
                                <span className="text-[12px] font-black uppercase" style={{ color: 'var(--pricing-warning)' }}>{tierFor(r.cost)} plan</span>
                              ) : (
                                <b style={{ color: 'var(--accent)' }}>{n}×</b>
                              )}
                            </span>
                          )
                        })}
                        <span className="flex items-baseline justify-between text-[12px] font-semibold text-[var(--text2)]">
                          <span>🎨 AI images · 6 engines</span><b style={{ color: 'var(--accent)' }}>up to {cr}</b>
                        </span>
                        <span className="flex items-baseline justify-between text-[12px] font-semibold text-[var(--text2)]">
                          <span>🎙 AI voiceovers · 4 voices</span><b style={{ color: 'var(--accent)' }}>{Math.floor(cr / 2)}×</b>
                        </span>
                        <span className="flex items-baseline justify-between text-[12px] font-semibold text-[var(--text2)]">
                          <span>✨ HD Enhance{p.tier === 'pro' ? ' (+2 free)' : ''}</span><b style={{ color: 'var(--accent)' }}>{Math.floor(cr / 10)}×</b>
                        </span>
                      </div>
                      <div className="mt-2 flex flex-col gap-[2px] text-[12px] text-[var(--muted)]">
                        <span>✓ 1080×1920 Full HD master on every film</span>
                        <span>✓ Script, voiceover, karaoke captions &amp; soundtrack included</span>
                        <span>✓ <UiLabel>{kling4Availability?.paidLive ? KLING4_PAID_COPY.directed : 'Characters that speak your lines with lip sync (Kling 3)'}</UiLabel></span>
                        {/* KINEO-AVATAR-FORA-2026-09-28 — Character Lock é vendido como ferramenta do Avatar Studio; sai junto com o Avatar. */}
                        {AVATAR_PUBLIC && <span>✓ Character Lock — same face in every video</span>}
                        <span>✓ Animate a Photo · AI Thumbnails · Viral Now topics</span>
                      </div>
                    </details>
                  )
                })()}
                {isPaid && (
                  <p className="mb-2 text-[12px] text-[var(--muted2)]">
                    Mix &amp; match — one credit pool covers everything
                  </p>
                )}
                {/* KINEO-PRICING-V5-2026-08-17 — storage é entitlement visível */}
                {'storageLine' in p && p.storageLine ? (
                  <p className="mb-6 text-[12px] font-bold uppercase tracking-[.08em] text-[var(--muted)]">
                    🗂 {p.storageLine}
                  </p>
                ) : null}
                {/* Push #114 — paid tiers go through /api/stripe/checkout
                    (button + POST) so the route can pick BRL based on
                    x-vercel-ip-country. Free tier keeps the plain anchor
                    to /signup. */}
                <button
                  type="button"
                  disabled={purchasing === p.tier}
                  onClick={() => handleBuy(p.tier as PaidTier)}
                  className="mt-auto block w-full rounded-xl bg-[var(--indigo)] px-4 py-3 text-center text-[14px] font-extrabold text-[var(--on-accent)] shadow-[0_8px_24px_rgba(41,151,255,.35)] transition hover:brightness-110 hover:shadow-[0_10px_30px_rgba(41,151,255,.45)] disabled:opacity-60"
                >
                  {/* KINEO-COMPRA-SEM-LOGIN-2026-10-06 — sem sessão, o rótulo só deixa de dizer "Sign up" quando o servidor vai
                      MESMO abrir a Stripe sem conta (mesma régua: interruptor ligado, sem cupom, sem 1º mês com desconto). */}
                  {purchasing === p.tier ? 'Opening secure checkout…' : signedIn === false && !guestCheckoutCoversPlanClick({ live: GUEST_CHECKOUT_LIVE, promoRequested: arrivedWithPromo, introDiscount: billing === 'monthly' && (p.tier === 'starter' || p.tier === 'basic') && hasIntroOffer(p.tier, resolvedCurrency, resolvedRegion) }) ? 'Sign up & continue →' : `${ctaLabel} →`}
                </button>
                {isPaid && <PlanFilmExample tier={p.tier as PlanValueTier} />}
                {/* KINEO-UPI-PLANOS-2026-09-11 — assinatura mensal pela Índia via Dodo
                    (UPI / RuPay). Mesmo plano, mesmo preço em USD, mesmos créditos;
                    só o trilho muda. O servidor (/api/dodo/checkout) re-resolve país,
                    chave e produto e responde 503 se algo faltar. Só mensal: o Dodo
                    live tem os 3 produtos mensais; anual segue na Stripe. */}
                {localMethod === 'upi' && billing === 'monthly' && !planSwitch.subscribed && dodoVendeOPlano0812(p.tier) && (
                  <a
                    href={`/api/dodo/checkout?tier=${p.tier}&utm_source=pricing_plan&utm_medium=local_method&utm_campaign=upi`}
                    data-testid={`plan-upi-${p.tier}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      void trackEvent('local_method_clicked', { surface: 'pricing_plan', method: 'upi', tier: p.tier, billing: 'monthly' })
                    }}
                    className="mt-2 block w-full rounded-xl border border-[var(--border2)] bg-[var(--accent-soft)] px-4 py-2.5 text-center text-[13px] font-bold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                  >
                    Pay monthly with UPI / RuPay →
                  </a>
                )}
                {/* PAYPAL-2026-07-06 — alternate rail for international buyers
                    (US audit 06/07: USD abandoners want a no-card option).
                    Same GET-redirect pattern as handleBuy, zero Stripe changes.
                    USD-only — PayPal converts for the buyer.
                    Hidden until verified working (PAYPAL_ENABLED). */}
                {CARD_TRIAL_LINK_ENABLED && billing === 'monthly' && p.tier === 'basic' && (
                  <button
                    type="button"
                    data-testid="creator-trial-1usd"
                    onClick={(e) => {
                      e.stopPropagation()
                      const started = checkout.launch('basic', CARD_TRIAL_CHECKOUT_URL, { tier: 'basic', billing: 'monthly', intro: false, pricing_surface: 'pricing_page' })
                      if (!started) return
                      void trackEvent('pricing_trial_1usd_clicked', { tier: 'basic', billing: 'monthly' })
                    }}
                    className="mt-2 block w-full rounded-xl border border-[var(--border2)] bg-[var(--accent-soft)] px-4 py-2.5 text-center text-[13px] font-bold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                  >
                    {CARD_TRIAL_SECONDARY_LABEL}
                  </button>
                )}
                {PAYPAL_ENABLED && isPaid && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      trackPricingEvent(`${p.tier}_paypal_checkout_clicked`)
                      const billingParam = billing === 'annual' ? '&billing=annual' : ''
                      window.location.href = comAContaDaPagina(`/api/paypal/checkout?tier=${p.tier}${billingParam}`) // KINEO-CREDITO-POR-SEGUNDO-2612
                    }}
                    className="mt-2 block w-full rounded-xl border border-[var(--border)] px-4 py-2 text-center text-[12.5px] font-bold text-[var(--text)] transition hover:bg-[var(--card2)] hover:border-[var(--border2)]"
                  >
                    or pay with <span style={{ color: '#009cde', fontWeight: 900 }}>Pay</span><span style={{ color: 'var(--accent)', fontWeight: 900 }}>Pal</span> (USD)
                  </button>
                )}
                {isPaid && (
                  <p className="mt-2 text-center text-[12px] font-semibold text-[var(--muted)]">
                    {CHECKOUT_PAYMENT_GUIDANCE_COMPACT}
                  </p>
                )}
                {/* Marker: KINEO-CHECKOUT-TRUST-2026-07-05 — trust cues at the buy button (billed by Kineo after Stripe name fix) */}
                {isPaid && (
                  <p className="mt-1.5 text-center text-[12px] font-semibold leading-relaxed text-[var(--muted)]">
                    {billing === 'monthly' && (p.tier === 'starter' || p.tier === 'basic') && displayCurrency
                      && hasIntroOffer(p.tier as 'starter' | 'basic', resolvedCurrency, resolvedRegion)
                      ? `First month ${entryPriceLabel(p.tier as 'starter' | 'basic')} · cancel anytime`
                      : 'Cancel anytime'}
                  </p>
                )}
              </div>
            )
          })}
        </div>
        </PlanDetails>
        )
  useMensagem('dinheiro', !!(monthlyOfferEndedNotice || welcomeEndedNotice || switchNotice || checkoutError || checkoutSetupFailure || checkoutResumeUnavailable || switching))
  const coordenada = useTelaCoordenada()
  useMensagem('completo', !!pedidoDoFilme)
  const mostrarTopo = useMensagem('anual', !planSwitch.subscribed && !arrivedWithPromo &&
    (!!affiliateOffer || (affiliateOfferChecked && PRICING_WELCOME20_ON_CARD && welcome20Allowed)))
  const mostrarRelogio = useMensagem('anual', ofertaUnica0112.countdown && (
    billing === 'annual' ? annualOfferLive || welcomeInBfLive : monthlyOfferShown))
  const avisoDeRetomada = <>
        {checkoutResumeUnavailable && (
          <div
            role="status"
            className="mx-auto mb-6 max-w-2xl rounded-2xl border border-[var(--border2)] bg-[var(--accent-soft)] px-5 py-4 text-center"
          >
            <p className="text-[14px] font-extrabold text-[var(--text)]">
              {CHECKOUT_RESUME_UNAVAILABLE_COPY.title}
            </p>
            <p className="mt-1 text-[12.5px] font-medium leading-relaxed text-[var(--muted)]">
              {CHECKOUT_RESUME_UNAVAILABLE_COPY.body}
            </p>
          </div>
        )}
  </>
  // Selo da Black Friday, relógios e avisos de fim: as mesmas regras, em qualquer desenho.
  const relogiosDaOferta = <>
        {/* KINEO-BLACK-FRIDAY-2026 — o selo da aba anual: só de 24/11 a 01/12 (relógio do servidor), link para /black-friday. */}
        {billing === 'annual' ? <Bf2026PricingBadge /> : null}
        {/* KINEO-OFERTA-3H-0411 — uma linha discreta, com o fim que o servidor deu. A Black Friday tem o selo acima. */}
        {/* KINEO-FILTROS-2-3-0112 (Filtro 3) — os relógios das 3 h cedem à faixa do parceiro ou do WELCOME20 no topo (uma oferta por vez). */}
        {ofertaUnica0112.countdown ? (<>
        {billing === 'annual' && annualOfferLive && annualOffer?.kind === 'welcome_3h' ? <AnnualOfferCountdown deadlineMs={annualOffer.deadlineMs} percentOff={ANNUAL_WELCOME_DISCOUNT_PERCENT} /> : null}
        {/* KINEO-BF-SO-STARTER-2311 — na Black Friday, o relógio das 3 h fala só do Creator (o Starter vai até 01/12, pelo selo acima). */}
        {billing === 'annual' && welcomeInBfLive && welcomeInBf ? <AnnualOfferCountdown deadlineMs={welcomeInBf.deadlineMs} percentOff={ANNUAL_WELCOME_DISCOUNT_PERCENT} what={`Creator ${ANNUAL_WELCOME_DISCOUNT_PERCENT}%`} testId="annual-welcome-creator-countdown" /> : null}
        {/* KINEO-MENSAL-3H-0911 — no mensal, a mesma linha com o MESMO relógio do servidor; ao fechar a janela com a página aberta, o aviso de que acabou. */}
        {monthlyOfferShown && monthlyOfferDeadline !== null ? <AnnualOfferCountdown deadlineMs={monthlyOfferDeadline} percentOff={MONTHLY_FIRST_MONTH_PERCENT_OFF} what={`${holiday2026Open(Date.now()) ? 'Holiday offer: ' : 'Your '}${MONTHLY_FIRST_MONTH_PERCENT_OFF}% off the first month`} testId="monthly-first-month-countdown" /> : null}
        </>) : null}
  </>
  const fimDoBoasVindas = <>
        {monthlyOfferEndedNotice ? (
          <p role="status" data-testid="monthly-first-month-ended" className="-mt-4 mb-7 text-center text-[13px] font-bold text-[var(--text)]">
            {MONTHLY_FIRST_MONTH_ENDED_NOTICE}
          </p>
        ) : null}
        {welcomeEndedNotice ? (
          <p role="status" data-testid="welcome20-ended-notice" className="-mt-4 mb-7 text-center text-[13px] font-bold text-[var(--text)]">
            {WELCOME20_DEADLINE_ENDED_NOTICE}{/* KINEO-CHECKOUT-CLAREZA-1610 */}
          </p>
        ) : null}
  </>
  const ofertasPessoais = <>
        {!MRR_CONVERSION_ENABLED && (
          <RegionalFirstPack />
        )}
        {/* KINEO-STUDIO50-2026-09-22 — a oferta mora onde a pessoa volta sozinha; o servidor decide se ela existe. */}
        <Studio50OfferBanner surface="pricing" />
        {/* KINEO-AVULSO-290-2CHECKOUT-0111 — quem já abriu um checkout e voltou aos planos (o 2º checkout) vê a saída de US$ 2,90. */}
        {ofertaUnica0112.rescueCard ? <Offer290RescueCard surface="pricing" onEligibility={setRescueCardShown0112} /> : null}{/* KINEO-FILTROS-2-3-0112 — só sem outra oferta na visita */}
  </>
  const avisosDoCheckout = <>
        {/* ONDA1 #11 (13/08) — o erro de checkout aparece ONDE a pessoa esta
            olhando (logo abaixo dos planos), nao 250 linhas depois. */}
        {checkoutError && checkoutSetupFailure ? (
          <div
            role="alert" id="pricing-checkout-error"
            className="mx-auto mt-4 max-w-2xl rounded-2xl border border-[var(--border2)] bg-[var(--accent-soft)] px-5 py-4 text-center"
          >
            <p className="text-[13px] font-bold text-[var(--text)]">{checkoutError}</p>
            <p className="mt-1 text-[12px] font-medium text-[var(--muted)]">
              No payment was created. Retry the same selection when you are ready.
            </p>
            <button
              type="button"
              disabled={Boolean(purchasing)}
              onClick={handleCheckoutSetupRetry}
              className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--indigo)] px-5 text-[13px] font-extrabold text-[var(--on-accent)] transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
            >
              {purchasing === `setup_retry:${checkoutSetupFailure.selection}`
                ? 'Opening secure checkout…'
                : 'Try secure checkout again'}
              {restored && <> · {INDIVIDUAL_PLAN_NAMES[restored.tier]} · {pricingText(restored.context.billing === 'annual' ? 'Annual' : 'Monthly')}</>}
            </button>
          </div>
        ) : checkoutError ? (
          /* KINEO-PORTA-ERRO-VISIVEL-2026-09-09 (rotina noite r8) — este ramo
             era uma linha vermelha solta com a frase crua do provedor. Nas duas
             falhas medidas na noite de 08→09/09 as duas pessoas cairam aqui,
             leram um erro tecnico sem nenhuma indicacao de que nada tinha sido
             cobrado, e foram embora. A frase continua na tela — ela e a unica
             informacao verdadeira sobre o que houve — mas agora vem com o que
             a pessoa precisa saber para nao desistir. */
          <div
            role="alert" id="pricing-checkout-error"
            className="mx-auto mt-4 max-w-2xl rounded-2xl border border-[var(--pricing-error)] bg-[var(--pricing-error-soft)] px-5 py-4 text-center"
          >
            <p className="text-[13px] font-bold text-[var(--pricing-error)]">{checkoutError}</p>
            <p className="mt-1 text-[12px] font-medium text-[var(--muted)]">
              No payment was created and your card was not charged.
            </p>
            {checkoutErrorSignal?.from_card_entry ? (
              <>
                <p className="mt-1 text-[12px] font-medium text-[var(--muted)]">
                  Your script is still saved in the studio.
                </p>
                <a
                  href="/studio/create?resume=card_entry"
                  onClick={() => {
                    void trackEvent('checkout_error_recovery_clicked', checkoutErrorSignalTelemetry(checkoutErrorSignal))
                  }}
                  className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--text)] px-5 text-[13px] font-extrabold text-[var(--bg)] transition hover:opacity-90"
                >
                  Back to my script
                </a>
              </>
            ) : null}
          </div>
        ) : null}

        <TrocaDePlano2712 porta={caixaDaTroca} />
        {/* Push #171 — "already subscribed" info banner. Shown instead of
            the old silent redirect so users understand their plan is active. */}
        {switchNotice && (
          <div className="mx-auto mt-4 max-w-2xl rounded-xl border border-[var(--border2)] bg-[var(--accent-soft)] px-5 py-3 text-center" data-testid="plan-switch-notice">
            <p className="text-[13px] font-bold text-[var(--accent)]">{switchNotice}</p>
          </div>
        )}
        {alreadySubscribed && (
          <div className="mx-auto mt-4 max-w-2xl rounded-xl border border-[var(--border2)] bg-[var(--accent-soft)] px-5 py-4 text-center">
            <p className="text-[13px] font-bold text-[var(--accent)]">
              You already have an active subscription!
            </p>
            <p className="mt-1 text-[12px] text-[var(--muted)]">
              Your plan is active. If your credits look low, they may still be syncing.
            </p>
            <a
              href="/studio"
              className="mt-3 inline-block rounded-lg bg-[var(--indigo)] px-5 py-2 text-[13px] font-extrabold text-[var(--on-accent)] shadow-[0_4px_14px_rgba(41,151,255,.35)] transition hover:bg-[var(--indigo)]"
            >
              Go to Dashboard →
            </a>
          </div>
        )}
  </>
  const renovacao = <>
        {/* KINEO-PROMO-CONTRADICTS-PAGE-2026-08-13 — ver o bloco de comentário
            em `arrivedWithPromo`. Com um `?promo=` na URL o intro não é o que
            se aplica, então esta letra miúda deixa de ser divulgação e vira
            afirmação falsa sobre duração E sobre créditos do 1º mês. */}
        {!watchPricing && billing === 'monthly' && !arrivedWithPromo && (
          <p data-testid="pricing-renewal-notice" className="mx-auto mt-5 max-w-2xl text-center text-[13px] leading-relaxed text-[var(--muted)]">
            Plans renew monthly — cancel anytime. Starter includes{' '}
            {TIER_CREDITS.starter} credits a month, Creator {TIER_CREDITS.basic} and Studio {TIER_CREDITS.pro};
            credits reset each month (no rollover).
          </p>
        )}
        {billing === 'monthly' && arrivedWithPromo && (
          <p data-testid="pricing-promo-notice"
            className="mx-auto mt-5 max-w-2xl rounded-xl px-4 py-3 text-center text-[13px] font-bold leading-relaxed"
            style={{ background: 'var(--pricing-success-soft)', border: '1px solid var(--pricing-success)', color: 'var(--pricing-success)' }}
          >
            {/* 2ª passada: a 1ª versão dizia "your code IS APPLIED" — afirmação
                sobre o RESULTADO, falsa se o código estiver expirado ou não
                cobrir o plano clicado. A frase abaixo afirma só o que ESTE
                sistema faz (encaminhar o código) e devolve a verificação para
                onde ela é sempre verdadeira: o total do Stripe antes do
                pagamento. Nenhuma promessa que dependa do Stripe aceitar. */}
            Your code goes to checkout automatically — you&apos;ll see the exact amount
            before you pay. Cancel anytime.
          </p>
        )}
  </>
  const ultimoFilme = <>
        {/* KINEO-MRR-3-FILME-PROPRIO-2026-09-16 — o filme da própria pessoa perto dos planos. */}
        {signedIn && latestFilm && !pedidoDoFilme && (
          <div
            data-kineo="latest-film"
            className="mx-auto mb-7 flex max-w-2xl items-center gap-4 rounded-2xl px-4 py-3"
            style={{ background: 'var(--card2)', border: '1px solid var(--border)' }}
          >
            <video
              src={latestFilm.url}
              muted
              playsInline
              preload="metadata"
              style={{ width: 54, height: 96, objectFit: 'cover', borderRadius: 10, background: '#000', flex: '0 0 auto' }}
              aria-hidden="true"
            />
            <div className="min-w-0 text-left">
              <p className="text-[12px] font-black uppercase tracking-[0.08em] text-[var(--accent)]">Your latest film</p>
              <p className="truncate text-[14px] font-bold text-[var(--text)]">{latestFilm.title}</p>
              <p className="text-[12px] font-semibold text-[var(--muted)]">Your next films come out clean, without the watermark, in 1080p.</p>{/* KINEO-CHECKOUT-CLAREZA-1610 */}
              <FilmsLikeThisNote qualityMode={latestFilm.quality} seconds={latestFilm.seconds} />{/* KINEO-VALOR-NO-CHECKOUT-3110 */}
            </div>
          </div>
        )}
  </>
  const referencia = <>
        <details
          className={watchPricing ? 'pricing-reference' : 'pc-gaveta'}
          data-pricing-reference
          onToggle={(event) => {
            if (event.target === event.currentTarget && event.currentTarget.open) {
              void trackEvent('pricing_reference_opened', { surface: 'pricing_page', billing, variant: watchPricing ? 'watch' : 'standard' })
            }
          }}
        >
          <summary>See all formats, credits and cost per film</summary>
          <CitationDirectAnswer page="home" />
          <CitationDetails page="home" regra={regra} />
          {referencePeople}
        </details>
  </>
  const rodape = <footer className="pc-rodape">
    {watchPricing && <div className="pricing-watch-footer-note"><p data-testid="pricing-currency-note">{CHECKOUT_CURRENCY_DISCLOSURE}</p><a href="/claude-connector?src=pricing_badge#connect" target="_blank" rel="noopener">✦ Works with Claude · add Kineo as a connector →</a></div>}
    <span>© 2026 Kineo</span>
    <Link href="/terms">Terms of Service</Link>
    <Link href="/privacy">Privacy Policy</Link>
    <Link href="/support">Support</Link>
    <Link href="/refund">Refunds</Link>
    <a href="mailto:support@usekineo.com">Contact</a>
    <div className="pc-anunciante"><AdvertiserIdentity footer /></div>
  </footer>
  const ofertaDoTopo = <>
      {/* KINEO-WELCOME20-FAIXA-2026-10-09 — a oferta na faixa do topo (fundador, print de referência): o botão leva ao mensal e
          aos planos, onde o botão do Creator/Studio aplica o WELCOME20. Some para assinante e para quem chegou com outro cupom. */}
      {affiliateOffer && !arrivedWithPromo && !planSwitch.subscribed ? (
        <aside data-testid="affiliate-link-offer" lang={interfaceLanguage} className="relative z-[60] border-b px-4 py-3 text-center" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--text)' }}>
          <p className="m-0 text-[14px] font-extrabold" style={{ overflowWrap: 'anywhere' }}>{affiliateOfferCopy(interfaceLanguage, affiliateOffer.partnerName)}</p>
          <p className="mb-0 mt-1 text-[12px] leading-relaxed">{affiliateOfferScopeCopy(interfaceLanguage)}</p>
        </aside>
      ) : null}
      {affiliateOfferChecked && !affiliateOffer && PRICING_WELCOME20_ON_CARD && !arrivedWithPromo && !planSwitch.subscribed && welcome20Allowed ? (
        <PricingDealBar
          percent={WELCOME20_PERCENT_OFF}
          endsLabel={welcomeDeadline.label /* KINEO-CHECKOUT-CLAREZA-1610 — "Ends in 47h 12m", só com prazo ativo */}
          onVisible={() => setWelcomeSeen((s) => s ?? 'pricing_deal_bar')}
          onClaim={() => {
            setBilling('monthly')
            void trackEvent('pricing_deal_bar_clicked', { offer: 'welcome20' })
            document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }}
        />
      ) : null}
  </>
  const convite = <>
      {/* ───────── Exit-intent modal (Starter Pack rescue offer) ───────── */}
      {PRICING_EXIT_INTENT_1012 && <ExitIntentOffer allowed={ofertaUnica0112.exitIntent} />}{/* KINEO-FILTROS-2-3-0112 — uma oferta por visita */}
      {/* KINEO-WELCOME20-2026-08-25 — quem está OLHANDO O PREÇO recebe o
          convite com nome mais rápido (1.5s): é o momento de maior intenção.
          KINEO-POPUP-SEGURADO-2026-10-09 — fundador ("o 2 pode fazer sim", 09/10): em 1,5 s o pop-up cobria os planos
          justo quando a pessoa começava a ler o cartão novo. Agora ele espera 20 s: chega para quem ficou na página
          pensando, não para quem acabou de chegar. A oferta (20% no 1º mês, Creator/Studio) não muda. */}
      {/* KINEO-WELCOME20-NO-CARTAO-2026-10-09 — com os 20% no cartão, o pop-up não abre mais aqui ("no lugar do pop-up"). */}
      {/* KINEO-FUNIL2-0112 (2c) [dono 01/12] — no máximo 1 oferta por visita: com faixa, relógio ou selo de oferta na tela, o modal não abre (lib/growth/funil2Pricing0112.ts). */}
      {pricingWelcomeModalAllowed({
        affiliateChecked: affiliateOfferChecked,
        affiliateOffer: Boolean(affiliateOffer),
        welcome20OnCard: PRICING_WELCOME20_ON_CARD,
        monthlyOfferLive: monthlyOfferDeadline !== null && !planSwitch.subscribed,
        annualOfferLive,
        welcomeInBfLive,
        bfOpen: bf2026Open(),
      }) && ofertaUnica0112.welcomeModal ? <WelcomeOfferModal delayMs={20000} surface="pricing" /> : null}{/* KINEO-FILTROS-2-3-0112 */}
  </>
  const compraGuardada = pedidoDoFilme
    ? <p data-kineo="film15-plans" dir="auto" style={{ color: 'var(--text)', textAlign: 'center', margin: '8px auto 14px', fontSize: 14, lineHeight: 1.5 }}>{portaPlanNotice(menuLanguage)}</p>
    : !changedSelection && billing === initialBilling && audience === 'individual' && !planSwitch.subscribed
    ? <PricingSavedCheckout film={deliveredFilm} /> : null
  const provaDaJornada = watchPricing || audience === 'individual'
    ? <PricingJourneyProof signedIn={signedIn} intentCampaign={pricingIntentCampaign} preserveDraft={hasEditorDraft} /> : null
  const seletor = (
          <div className={watchPricing ? 'inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card2)] p-1' : 'pc-ciclo'}
            role="group" aria-label={textoZero('Billing')} onClickCapture={() => setChangedSelection(true)}>
            <button
              type="button"
              aria-pressed={billing === 'monthly'}
              onClick={() => setBilling('monthly')}
              className={!watchPricing ? undefined : `rounded-full px-4 py-1.5 text-[13px] font-extrabold transition ${
                billing === 'monthly' ? 'bg-[var(--indigo)] text-[var(--on-accent)]' : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {pricingText('Monthly')}
            </button>
            <button
              type="button"
              aria-pressed={billing === 'annual'}
              onClick={() => setBilling('annual')}
              className={!watchPricing ? undefined : `flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-extrabold transition ${
                billing === 'annual' ? 'bg-[var(--indigo)] text-[var(--on-accent)]' : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {pricingText('Annual')}
              <small className={watchPricing ? 'rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[12px] font-black text-[var(--accent)]' : undefined}>
                {annualOfferLive ? <>Up to {ANNUAL_WELCOME_DISCOUNT_PERCENT}%</> : <>Save {ANNUAL_DISCOUNT_PERCENT}%</>}
              </small>
            </button>
          </div>
  )
  // Um número só no site: a mesma leitura e a mesma frase da home (lib/publicStats.ts).
  const contagem = <p className="pc-contagem"><LiveStatsBadge style={{ color: 'inherit', fontSize: 'inherit' }} /></p>
  const provas = <>
    {reviewQuote}
    <p className="pc-numeros">Featured on There&apos;s An AI For That</p>
    {watchPricing && contagem}
  </>
  const naoEscolheu = <p className="pc-perguntas">Not ready to choose?{' '}<Link href="/signup">{paisComGratis === true ? OFFER.copy.ctaPrimary : 'Get started'}</Link></p>
  const pageBody = naLingua(watchPricing ? (
    <div className={`pricing-blue ${siteNovoActive ? 'edition-palette edition-pricing ' : ''}pricing-watch min-h-screen bg-[var(--bg)] text-[var(--text)] font-sans`} data-fluxo-a={FLUXO_A_RELEASE === 'public' ? '' : undefined}>
      {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + EDITION_PRICING_CSS }} />}
      {mostrarTopo && ofertaDoTopo}
      <style dangerouslySetInnerHTML={{__html: `
.pricing-after-plans{margin:24px auto 0;max-width:672px}.pricing-guarantee{text-align:center;font-size:14px;line-height:1.6;color:var(--muted)}.pricing-after-plans [data-kineo=pricing-inclui]{margin-top:16px;padding:20px}.pricing-short-faq{margin-top:28px}.pricing-short-faq h2{font-size:22px}.pricing-reference{max-width:672px;margin:24px auto;border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:0 4px}.pricing-reference>summary{padding:18px 0;cursor:pointer;font-size:14px;font-weight:650;color:var(--text)}.pricing-reference-faq details{margin:12px 0}.pricing-reference-faq summary{cursor:pointer}.pricing-reference-faq p{font-size:14px;line-height:1.6;color:var(--muted)}.pricing-reference .kc2310{color:var(--text)}.pricing-reference .kc2310 :is(table,td,th,.kc2310-faq div){background:var(--card);border-color:var(--border);color:var(--text)}.pricing-reference .kc2310 :is(p,caption){color:var(--muted)!important}.pricing-final{text-align:center;margin:24px 0 0}.pricing-final>a{display:inline-flex;align-items:center;min-height:44px;padding:12px 24px;border-radius:12px;background:var(--accent);color:var(--on-accent,#fff);font-weight:700;text-decoration:none}
.pricing-proof3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;max-width:880px;margin:48px auto 8px}.pricing-proof{margin:0;padding:18px;border:1px solid var(--border);border-radius:16px;background:var(--card);text-align:left}.pricing-proof blockquote{margin:0;font-size:15px;font-style:italic;line-height:1.5;color:var(--text2)}.pricing-proof-n{margin:0;font-size:22px;font-weight:800;letter-spacing:-.02em;color:var(--text)}.pricing-proof figcaption{margin-top:8px;font-size:12.5px;line-height:1.5;color:var(--muted)}.pricing-proof a{color:var(--accent);font-weight:650}
@media(max-width:767px){.pricing-proof3{grid-template-columns:1fr;margin-top:36px}}
.pricing-blue{--pricing-error:#b52b3b;--pricing-error-soft:#fff0f2;--pricing-warning:#965209;--pricing-success:#18724e;--pricing-success-soft:#edf8f2;background:var(--bg)!important;color:var(--text)}
html[data-theme=dark] .pricing-blue{--pricing-error:#ff9aa5;--pricing-error-soft:#381d29;--pricing-warning:#ffc17b;--pricing-success:#73d9aa;--pricing-success-soft:#163629}
.pricing-blue>section{padding-top:32px!important}.pricing-blue h1{font-size:clamp(28px,4vw,42px);font-weight:650}.pricing-blue #plans{gap:20px}.pricing-blue #plans>div{min-width:0;border-radius:20px!important;box-shadow:none!important}.pricing-blue #plans>div:hover{transform:none!important}.pricing-blue #plans button{min-height:44px}.pricing-blue .plan-credit-summary{font-size:14px;color:var(--accent);margin:14px 0 0;font-weight:650}.pricing-blue .plan-detail-breakdown{margin:6px 0 18px;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}.pricing-blue .plan-detail-breakdown>summary{min-height:44px;align-content:center;cursor:pointer;font-size:12px;color:var(--muted)}.pricing-blue .plan-detail-breakdown[open]>summary{margin-bottom:10px}.pricing-blue :is(a,button,summary):focus-visible{outline:2px solid var(--accent);outline-offset:3px}.pricing-blue #plans p,.pricing-blue #plans span{overflow-wrap:anywhere}.pricing-blue .pricing-secondary{margin-top:28px}.pricing-blue .pricing-intro{margin-bottom:24px!important}.pricing-blue .pricing-intro>p{display:none}
@media(max-width:767px){.pricing-blue>section{padding-top:24px!important}.pricing-blue #plans{gap:28px}.pricing-blue #plans>div{padding:24px!important}.pricing-blue .pricing-intro h1{font-size:29px}}
`}} />
      <style dangerouslySetInnerHTML={{ __html: WATCH_PRICING_CSS }} />
      {/* Subtle cyber-blue glow */}
      <div
        aria-hidden
        className="pointer-events-none fixed -top-[300px] -right-[200px] h-[800px] w-[800px] rounded-full opacity-[0.07]"
        style={{ background: 'var(--indigo)', filter: 'blur(140px)' }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed -bottom-[400px] -left-[200px] h-[700px] w-[700px] rounded-full opacity-[0.05]"
        style={{ background: 'var(--indigo)', filter: 'blur(160px)' }}
      />
      {siteNovoActive && signedIn
        ? <CreateMolduraTopo surface="library_top" active={null} signedIn={true} showRecreate={false} showClip={false} />
        : <PublicSiteHeader signedIn={signedIn ?? undefined} currentPath="/pricing" />}
      {!coordenada && convite}
      <section className="relative z-10 mx-auto max-w-5xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16">
        <div className="pricing-intro mb-10 text-center">
          <div className="mb-2 text-[12px] font-extrabold uppercase tracking-[.16em] text-[var(--accent)]">
            Pricing
          </div>
          <h1 className="text-balance text-4xl font-black tracking-tight sm:text-5xl text-[var(--text)]">
            {planSwitch.subscribed || audience !== 'individual'
              ? (watchPricing || MRR_CONVERSION_ENABLED ? 'Make your next film or clip.' : displayCurrency ? headline : 'Simple monthly plans. Cancel anytime.')
              : pricingText(deliveredFilm || completed === true ? 'Make the next episode' :
                completed === false ? 'Start with your own story' : 'Choose your film plan')}
          </h1>
          {/* KINEO-SHOWCASE-2026-07-10 — Joseph: parágrafo comparativo removido
              ("texto sujo") — os CARDS de preço são a estrela do hero. */}

          {/* ROBO1-PRICE-2026-06-28 — honest trust row. Replaced the
              unverifiable "300+ Shorts created" + "4.8 / 5 average rating"
              with real, checkable signals: 3 watermarked Fast videos / 24h,
              cancel anytime, and the 7-day money-back guarantee. */}
          <div className={`mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2${watchPricing ? ' pricing-watch-guarantee' : ''}`}>
            {/* KINEO-PRICING-CLARITY-2026-08-03 — 3 selos viraram 2. Excesso de
                reversão de risco lê como insegurança, não como confiança; e o
                "3 grátis / 24h" saiu daqui porque a cota do free não é argumento
                para quem já está decidindo QUAL plano pagar. */}
            {/* KINEO-PRECOS-REFINO-2026-10-09 — no anual a política já está colada no seletor logo abaixo (data-testid=annual-refund-policy); repetir aqui era a mesma frase duas vezes acima dos planos. */}
            {/* KINEO-CHECKOUT-CLAREZA-1610 — a frase única da garantia (mensal 7 dias do 1º pagamento, anual 14) nos dois modos. */}
            {[MONEY_BACK_GUARANTEE].map((label) => ( /* KINEO-PRICING-DETALHE-0611 — fundador 06/11: cancelar perto do botão dá má impressão; nenhum dos 3 concorrentes faz */
              <div key={label} className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--muted)]">
                <span aria-hidden="true" style={{ color: 'var(--accent)' }}>✓</span>
                <span data-testid="pricing-refund-notice">{label}</span>
              </div>
            ))}
          </div>
          {/* KINEO-PACOTE-3-FILMES-1610 — link discreto para quem não quer assinar: a equipe faz 3 filmes por US$ 19, único. */}

          {/* KINEO-ORDEM5-PROOF-2026-08-03 — Ordem 5: prova social com números
              REAIS no ponto de decisão. Cada número é conferível no banco COM o
              filtro de contas internas (04/08 14:50Z: 915 perfis ext, 456 vídeos
              completed ext — era 896/432 em 03/08). Piso hardcoded ("+") —
              atualizar semanalmente com o placar, nunca inflar. TAAFT entra como
              "featured" (fato), não como nota. Métrica: pricing_view → checkout_started.
              (o placar saiu daqui: a contagem é a da home, lida do banco) */}
        </div>
        {compraGuardada}
        {avisoDeRetomada}
        {provaDaJornada}
        <div data-testid="pricing-individual-panel">
          <EpisodeReviewReturn />
          <ConversionPricingEntry />
          <div className="mb-7 flex items-center justify-center">{seletor}</div>
          {mostrarRelogio && relogiosDaOferta}
          {fimDoBoasVindas}
          {ofertasPessoais}
          {!planSwitch.subscribed && <PricingPlanEntry billing={billing} currency={displayCurrency} region={resolvedRegion}
            settlement={settlementCurrency} creatorFirst note={indiaPlanNote0912}
            onChoose={tier => {
              choosePlan(tier)
              void trackEvent('pricing_plan_selected', { tier, billing, placement: 'plan_entry' })
            }} />}
          {gradeDePlanos}
          {avisosDoCheckout}
          <div data-pricing-after-plans className="pricing-after-plans"><PricingIncludes0511 condensed /></div>
        </div>
        {renovacao}
        {ultimoFilme}
        {signedIn === false && naoEscolheu}
        <div className="pricing-watch-proof">{provas}</div>
        {pricingOffers}
        <div className="pricing-short-faq mt-8">
          <div className="mb-4 text-center">
            <div className="mb-2 text-[12px] font-extrabold uppercase tracking-[.16em] text-[var(--accent)]">
              FAQ
            </div>
            <h2 className="text-balance text-2xl font-black tracking-tight sm:text-3xl text-[var(--text)]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]">
            {FAQS.map((item, i) => {
              const isOpen = openFaq === i
              return (
                <div
                  key={item.q}
                  className="border-b border-[var(--border)] last:border-0"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[var(--card2)]"
                  >
                    <span className="text-[14.5px] font-bold text-[var(--text)]">
                      {item.q}
                    </span>
                    <span
                      aria-hidden
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-[var(--accent)] transition-transform duration-200 ${
                        isOpen ? 'rotate-45' : ''
                      }`}
                      style={{ fontSize: 16, lineHeight: 1 }}
                    >
                      +
                    </span>
                  </button>
                  {(

                    <div className="px-5 pb-4 -mt-1" hidden={!isOpen}>
                      <p className="text-[13.5px] leading-relaxed text-[var(--muted)]">
                        {faqTexto(item.a)}
                      </p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <p className="mt-5 text-center text-[12.5px] text-[var(--muted)]">
            Still have questions?{' '}
            <a
              href="mailto:support@usekineo.com"
              className="font-bold text-[var(--accent)] hover:text-[var(--accent)]"
            >
              Email us →
            </a>
          </p>
        </div>
        {referencia}
        <div className="pricing-final"><a href="#plans">{pricingText('Choose your plan')}</a></div>
      </section>
      {rodape}
    </div>
  ) : (
    <div className="pc" data-fluxo-a={FLUXO_A_RELEASE === 'public' ? '' : undefined}>
      {mostrarTopo && ofertaDoTopo}
      <PublicSiteHeader signedIn={signedIn ?? (contaAberta || undefined)} currentPath="/pricing" comoNaAbertura />
      {!coordenada && convite}
      <section className="pc-folha">
        <ProximoFilmeNosPlanos aoLer={setTamanho} />
        <div className="pc-cab">
          <h1>{textoZero('How many films a month?')}</h1>
          <SeletorDeTamanho valor={tamanho} muda={setTamanho} onde="pricing" classe="pc-tamanho" />
          {seletor}
        </div>
        <div className="pc-avisos">
          {compraGuardada}
          {avisoDeRetomada}
          <EpisodeReviewReturn />
          <ConversionPricingEntry />
          {mostrarRelogio && relogiosDaOferta}
          {fimDoBoasVindas}
          {ofertasPessoais}
        </div>
        {gradeDePlanos}
        <EmTodoPlano />
        {avisosDoCheckout}
        <div id="pricing-cookie-slot" ref={notifyPricingCookieSlot} />
        {signedIn === true && ACCOUNT_MENU_MAY_RENDER && <div className="pc-conta-linha"><PricingAccountCredits signedIn={signedIn} soCompra /></div>}
        <div data-pricing-after-plans className="pc-garantia">
          <div>
            <p data-testid="pricing-refund-notice">{MONEY_BACK_GUARANTEE}</p>
            <p data-testid="pricing-first-film-guarantee">{FIRST_FILM_GUARANTEE.en}</p>
            {ultimoFilme}
          </div>
          <div className="pc-miudo">
            <p>{textoZero('Standard films, using the credits of each month. Cancel anytime.')}</p>
            {renovacao}
            <p data-testid="pricing-currency-note" data-moeda={settlementCurrency}>{linhaDeCobranca(settlementCurrency, billing === 'annual' ? 'annual' : 'monthly') /* o real só para o Brasil do servidor; os outros, a linha da cobrança em USD */}</p>
            <Kling4PaidNotice surface="pricing" availability={kling4Availability} />
            {signedIn !== true && <Kling4TrialNotice surface="pricing" />}
            {contagem}
          </div>
        </div>
        <PricingFilmeGratisTopo signedIn={signedIn} paisComGratis={paisComGratis} semFilmes />
        {provaDaJornada}
        {pricingOffers}

        <section className="pc-fim">
          <details className="pc-gaveta" data-testid="pricing-team-panel" open={audience === 'team'} onToggle={event => {
            const aberta = event.currentTarget.open
            if (event.target !== event.currentTarget || aberta === (audience === 'team')) return
            setAudience(aberta ? 'team' : 'individual')
            void trackEvent('pricing_audience_tab_clicked', { audience: aberta ? 'team' : 'individual' })
          }}>
            <summary>For teams &amp; business <small>{BUSINESS_PRICE_LABEL}/mo</small></summary>
            {businessPlans}
          </details>
          {/* Um bloco só, fechado: detalhes, tabelas e perguntas continuam inteiros no HTML. */}
          <details className="pc-gaveta pc-tudo" data-pricing-tudo onToggle={event => { if (event.target === event.currentTarget && event.currentTarget.open) void trackEvent('pricing_all_details_opened', { billing }) }}>
          <summary>Plan details and questions <small>What is included, credits by engine and answers</small></summary>
          <details className="pc-gaveta" data-pricing-plan-details>
            <summary>See plan details</summary>
            <PlanoPorEscrito planos={buildPricing(resolvedCurrency, resolvedRegion, regra).map(p => ({
              tier: p.tier as PlanValueTier,
              name: p.name,
              linhas: [
                ...alternativasDoPlano(TIER_CREDITS[p.tier as PaidTier], regra),
                ...incluidoEmTodoPlano().filter(linha => linha.startsWith('Narration')),
                ...('storageLine' in p && p.storageLine ? [p.storageLine] : []),
                ...(p.tier === 'pro' ? studioPerks : []),
              ],
            }))} />
            <PricingIncludes0511 />
          </details>
          <details className="pc-gaveta" data-pricing-engines onToggle={(event) => { if (event.currentTarget.open) void trackEvent('pricing_engines_opened', { billing }) }}>
            <summary>See credits by engine</summary>
            <CreditosPorMotor />
            {PRECOS_DOIS_PRODUTOS_PUBLIC ? <TwoProductsPricing regra={regra} /> : null}
          </details>
          <details className="pc-gaveta">
            <summary>What people say and see</summary>
            {provas}
          </details>
          <h2>Frequently Asked Questions</h2>
          {FAQS.map(item => <details className="pc-gaveta" key={item.q}><summary>{item.q}</summary><p>{faqTexto(item.a)}</p></details>)}
          {referencia}
          <p className="pc-perguntas">Still have questions? <a href="mailto:support@usekineo.com">Email us</a></p>
          {signedIn === false && naoEscolheu}
          </details>
        </section>
      </section>
      {rodape}
    </div>
  ))
  return siteNovoActive ? <SiteNovoProvider active={siteNovoActive}>{pageBody}</SiteNovoProvider> : pageBody
}

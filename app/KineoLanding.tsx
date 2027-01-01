import { folhaPublica } from '@/lib/ui/folhaPublica'
import { landingBase } from './landingStyle'
import SiteSettingsMenu from '@/components/SiteSettingsMenu'
import { ADS_VISIVEL, RECREATE_VISIVEL } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-CLIP-RECREATE-3011 — dono 30/11: Recreate sai do menu de cima
import { ACCOUNT_MENU_RELEASE } from '@/lib/ui/unifiedAccountMenu'
import Kling4TrialNotice from '@/components/Kling4TrialNotice'

import KineoBolt, { KineoBrandIcon } from '@/components/KineoBolt'
// Kineo landing — new Apple-dark redesign (replaces the old HomePageClient on the homepage).
// Self-contained, styles scoped under .klp so they don't leak into the rest of the app.
// Marker: KINEO-LANDING-V3-2026-06-30
import { clipsVisible } from '@/lib/clips/clipLaunchAccess'
import { VIDEO_ENGINE_COUNT_WORD, VIDEO_ENGINE_LIST_COPY, PAUSED_ENGINES_COPY } from '@/lib/engineLaunch'
import { avatarVisible } from '@/lib/engineLaunchAccess'
import HomeFilmReturnLink from '@/components/home/HomeFilmReturnLink'
import type { HomeFilmReturn } from '@/lib/home/watchReturn1312'
import EngineNewsBar from '@/components/home/EngineNewsBar' // KINEO-FAIXA-S25-2026-10-09
import { enginePlanBadge } from '@/lib/enginePlanGate'
import HomePlansButton from '@/components/home/HomePlansButton'
import { CAMINHO_DA_COMPRA_0312 } from '@/lib/growth/purchasePath0312'
import Link from 'next/link'
import NaLingua from '@/components/NaLingua'
import { UiLabel, UiText } from '@/components/InterfaceLanguage'
// KINEO-HOME-REMODELA-2010 — import { IMG_ENGINES } saiu com o "More tools" do topo (os motores de imagem seguem em /images)
import NavCreditsBadge from '@/components/NavCreditsBadge'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import Footer from '@/components/Footer'
import { CitationDirectAnswer, CitationDetails } from '@/components/seo/TrafficCitation2310'
import PhWelcomeBanner from '@/components/PhWelcomeBanner'
import HomePricingCheckoutLink, { HomePricingCheckoutGroup } from '@/components/HomePricingCheckoutLink'
import PlanFilmExample, { PlanStandardFilmCount } from '@/components/pricing/PlanFilmExample'
import HomeMobileDetails from '@/components/home/HomeMobileDetails'
import LandingViewTracker from '@/components/LandingViewTracker'
import ResumeStrip from '@/components/ResumeStrip' // KINEO-FAIXA-CONTINUAR-2026-09-01
// KINEO-LOGIN-MODAL-1410 — fundador 14/10: "Log in" e "Start free" abrem o login/cadastro num modal por cima da home.
import HomeAuthModal from '@/components/auth/HomeAuthModal'
import RevealOnScroll from './RevealOnScroll'
import LiveStatsBand from '@/components/LiveStatsBand'
import type { WallVideo } from '@/lib/engineWall'
import { creditCostFor } from '@/lib/credits/engineCost'
import WallMedia from '@/components/WallMedia'
import LiveStatsBadge from '@/components/LiveStatsBadge'
import HomeImageGallery from '@/components/home/HomeImageGallery' // KINEO-HOME-LIMPA-1410 — galeria Nano Banana dentro de "More tools"
import HomeFeaturedFilms from '@/components/HomeFeaturedFilms'
import HomeNewEffects from '@/components/home/HomeNewEffects' // KINEO-HOME-NOVOS-EFEITOS-2910
import HalloweenSkin from '@/components/home/HalloweenSkin' // KINEO-HALLOWEEN-SKIN-2910
import WatchVisitorHome from '@/components/home/WatchVisitorHome'
import HomeMosaic, { HOME_MOSAIC_LIVE } from '@/components/home/HomeMosaic' // KINEO-HOME-MOSAICO-2910
import TrendingRow from '@/components/TrendingRow'
// KINEO-PROMO-CARDS-2026-09-30 — fileira de cards grandes logo abaixo do menu (Kineo for Claude + Clips).
// KINEO-HOME-REMODELA-2010 — a fileira PromoCards saiu da home (o componente e as rotas seguem no ar)
import HomeClipsStrip from '@/components/home/HomeClipsStrip' // KINEO-HOME-CLIPES-EM-CIMA-2026-10-05
// KINEO-DUAS-PORTAS-2026-10-13 — as 2 portas da primeira dobra (filme narrado · anúncio de produto). Os números da oferta
// saem das fontes abaixo, nunca digitados (guardião scripts/test-duas-portas-1310.mjs).
import HomeTwoDoors, { type HomeDoorOffer } from '@/components/home/HomeTwoDoors'
// KINEO-HOME-3-CARDS-1910 — os 3 cards de produto (Filmes · Anúncios de Produto · Anúncios UGC) no lugar das 2 portas, atrás do
// KINEO-HOME-3-CARDS-1910 — interruptor único HOME_3_CARDS_LIVE (desligado = só a casa vê a prévia). Guardião scripts/test-home-3-cards-1910.mjs.
import HomeTwoFormatShowcase from '@/components/home/HomeTwoFormatShowcase'
import HomeThreeCards from '@/components/home/HomeThreeCards' // KINEO-HOME-3-CARDS-1910
import { HOME_3_CARDS_LIVE, home3CardsOn } from '@/lib/ui/homeThreeCards' // KINEO-HOME-3-CARDS-1910
import { isInternalEmail } from '@/lib/internalAccounts' // KINEO-HOME-3-CARDS-1910
import { HOME_4TH_CARD_LIVE, home4thCardOn } from '@/lib/ui/homeKidsCard' // KINEO-BEBE-QUE-FALA-2010 — o 4º card (AI Kids Cartoons)
import { BUSINESS_ADS_PER_MONTH, BUSINESS_PRICE_LABEL } from '@/lib/businessPlan'
import { ADS_SAMPLE_LIVE } from '@/lib/ads/sample'
import { WELCOME20_PERCENT_OFF } from '@/lib/growth/publicPromoTruth'
import { TRIAL_FREE_FILM_SECONDS, TRIAL_SEEDANCE15_FILMS } from '@/lib/freeTierOffer'
import { clipsFirstFilmHref } from '@/lib/growth/homeClipsFirst'
import { createEntryForContentHref, createEntryForSignupHref, createEntryHref, publicCreateCtaHref } from '@/lib/create/entry' // KINEO-ENTRADAS-TELA-NOVA-1011 [fundador 10/11: "1 sim, todas as telas vão pro modelo novo"] — o destino de cada entrada de criação
import { NOMES_DE_PRODUTO } from '@/lib/ui/nomesDeProduto' // KINEO-NOMES-DE-PRODUTO-1211 — um nome por produto (tabela aprovada pelo fundador 11/11)
import { MENU_CARTOON_HREF, MENU_CARTOON_LABEL, MENU_CARTOON_NAV_ITEM, MENU_CONNECTOR_HREF, MENU_CONNECTOR_LABEL, MENU_CONNECTOR_NAV_ITEM, HOME_GALLERY_TITLE } from '@/lib/ui/homeRemodela2010' // KINEO-HOME-REMODELA-2010
import { RECREATE_MENU_HREF, RECREATE_MENU_LABEL, RECREATE_MENU_NAV_ITEM } from '@/lib/ui/homeRemodela2010' // KINEO-MENU-RECREATE-1211
// KINEO-VITRINE-MOEDA-2026-08-19 — LandingStarterPrice cobria SÓ o Starter, e
// por isso a home mostrava R$24,90 (regional) ao lado de $19.90 e $39.90
// (chumbados). Agora os TRÊS planos falam a moeda do visitante.
import LandingPlanPrice from '@/components/LandingPlanPrice'
// KINEO-HOME-TEXTOS-2026-10-12 — os 20% do 1º mês do Creator/Studio mensal saem do MESMO interruptor que o servidor usa
// para aplicar o WELCOME20 sozinho (app/api/stripe/checkout/route.ts, public_promo_source auto_banner): desligou lá, o
// cartão volta ao preço cheio aqui. As respostas da FAQ que mentiam moram em lib/growth/homeTextos.ts (espelho do JSON-LD).
import Planos from '@/components/homeZero/Planos'
import RotuloZero from '@/components/homeZero/Rotulo'
import Fim from '@/components/homeZero/Fim'
import { WELCOME20_SITE_OFFER_LIVE } from '@/lib/growth/publicPromoTruth'
import { HOME_FAQ_EDITING_ANSWER, HOME_FAQ_TIME_ANSWER } from '@/lib/growth/homeTextos'
import { formatCheckoutMoney, TIER_PRICES } from '@/lib/checkoutPricing' // KINEO-AEO-PRICE-TRUTH-2026-08-19
import { creditosDosPlanos, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { GUEST_CHECKOUT_LIVE } from '@/lib/growth/guestCheckout' // KINEO-COMPRA-SEM-LOGIN-2026-10-06
// KINEO-CLIPES-2026-08-19 — filme pronto + cenas, ver lib/marketingPrice.
import { CHECKOUT_CURRENCY_DISCLOSURE, filmsAndScenes, imagesFor, nanoBananasFor, voiceoversFor, filmsOn } from '@/lib/marketingPrice' // KINEO-CARD-CHEIO-2026-08-25

/** Centavos → "19.90". O FAQ de preco NUNCA digita numero a mao (ver #faq). */
const usdPrice = (cents: number) => (cents / 100).toFixed(2)

// ⚠️ KINEO-CREDITO-VITRINE-2026-08-27 (fundador: "no site aparece que e free,
// mas nao e free — e fica confuso, tira credibilidade").
//
// A vitrine escrevia o custo de cada motor A MAO em JSX. Dois textos estavam
// MENTINDO na primeira tela:
//   · Kineo 1  : "Free · watermark"     — o custo real e 5 creditos
//   · Avatar   : "from 70 credits"      — o custo real e 110
// O cliente lia "free" na home, comecava a gerar e via 5 creditos sendo
// debitados. Promessa quebrada na porta de entrada.
//
// AGORA a etiqueta e DERIVADA de creditCostFor(), a mesma funcao que o
// servidor usa para cobrar. Se um custo mudar amanha, a vitrine muda junto —
// e nao ha mais como a home e o caixa discordarem.
//
// Nota sobre o Kineo 1: ele e 0 para conta nunca-paga (com marca d'agua) e 5
// para trial/pagante. A vitrine mostra o custo do TRIAL, porque e o que a
// pessoa vive ao criar a conta — 25 creditos de trial = 5 filmes Kineo 1.
// O "gratis" continua verdadeiro e continua dito, mas no lugar certo: na
// linha do trial, nao na etiqueta de preco do motor.
const creditLabel = (quality: Parameters<typeof creditCostFor>[0]) =>
  `${creditCostFor(quality, true)} credits / video`
import { FOCUSED_PRODUCT_NAV_2511 } from '@/lib/ui/workspaceNavigation'
import NavUgcAdsLink from '@/components/NavUgcAdsLink' // KINEO-MENU-UGC-2010 — o item "AI UGC Ads" do menu do topo (destino pela língua)
import { MADE_WITH_KINEO_HREF, MADE_WITH_KINEO_LABEL, MADE_WITH_KINEO_NAV_ITEM } from '@/lib/homeGaleria' // KINEO-GALERIA-HOME-2710 — item "Made with Kineo" do topo
import WelcomeOfferModal from '@/components/WelcomeOfferModal' // KINEO-WELCOME20-2026-08-25
import SignupConversionTracker from '@/components/SignupConversionTracker' // KINEO-POUSO-VITRINE-2026-08-25
import { activeFreeFirstFilmOfferSentence, creditosDaContaNova, getFreeTierOffer, ofertaNaRegra, swapFreeTierCopy as ft, GRANT_COUNTRY_CLAUSE, TRIAL_FIRST_FILM_PHRASE, TRIAL_CREDITS_SHOWN as CREDITOS_DA_ENTRADA } from '@/lib/freeTierOffer'
import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'
import HomeIdeaBox from '@/components/home/HomeIdeaBox'
import HomeTopicForm from './HomeTopicForm'
import HomeFilmLink from '@/components/HomeFilmLink'
import HomeWelcomeGoalRouter from '@/components/HomeWelcomeGoalRouter'
import {
  HOME_REFERRAL_BRIDGE_COPY,
  type HomeReferralBridgeSource,
} from '@/lib/growth/homeReferralBridge'
import { CARD_ENTRY_COPY, CARD_ENTRY_ONLY } from '@/lib/entryPolicy'
import CaixaDePresente0511 from '@/components/CaixaDePresente0511' // KINEO-HOME-TOPO-0511

const HOME_FOCUSED_SHOWCASE_2511 = true

type Props = {
  initialUser?: { id: string } | null
  initialEmail?: string | null
  initialIsPro?: boolean
  // KINEO-FAIXA-CONTINUAR-2026-09-01 — faixa "continue de onde parou".
  recentFilm?: HomeFilmReturn | null
  resume?: { title: string; episode: number; videoId: string } | null
  initialAcquisitionSource?: HomeReferralBridgeSource | null
  /** KINEO-HOME-TOPO-0511 — o país deste pedido recebe o filme grátis (lib/freeFilmPolicy.ts). Sem o dado, a caixa do visitante não promete. */
  freeFilmInCountry?: boolean
  showWelcomeGoalRouter?: boolean
  // KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 — braço clips_first do A/B: a MESMA home, com Clipes no topo (menu e página)
  // e os filmes narrados logo embaixo. Desligado = a home de sempre, byte a byte no que o visitante vê.
  watchPreview?: boolean
  showFilmCartoonShowcase?: boolean
  watchVisitor?: boolean
  clipsFirst?: boolean
  siteNovoActive?: boolean
  /** KINEO-CREDITO-POR-SEGUNDO-2612 — a regra que vale se a pessoa assinar agora (lib/credits/regraNaTela2701.ts). Ausente = a de hoje. */
  regra?: RegraDoCredito
}

function pricingCheckoutHref(checkoutPath: string, isSignedIn: boolean): string {
  if (isSignedIn) return checkoutPath
  // KINEO-COMPRA-SEM-LOGIN-2026-10-06 — com a compra sem login ligada, o card da home vai direto ao checkout (estes três
  // links não levam ?promo=: guestCheckoutFallbackReason devolve null e a Stripe abre sem conta).
  if (GUEST_CHECKOUT_LIVE) return checkoutPath
  // KINEO-HOME-TEXTOS-2026-10-12 — correção do comentário de cima: desde KINEO-CLARITY-WELCOME20-2026-10-12 o Creator e o
  // Studio MENSAL sem ?promo= recebem o WELCOME20 automático no servidor (20% no 1º mês, logado ou convidado; fica de fora
  // quem tem afiliado, ou se a Stripe não confirmar o cupom). O intro=1 do Starter/Creator não dá desconto nenhum
  // (INTRO_PRICES = preço cheio → introDiscountMinor 0) e por isso não bloqueia o automático. Starter segue sem desconto.

  // Signed-out buyers see the auth screen before the payment API. This keeps
  // public link checkers from inflating checkout telemetry while preserving
  // the exact plan and intro offer through signup/OAuth.
  const separator = checkoutPath.includes('?') ? '&' : '?'
  const resumePath = `${checkoutPath}${separator}resumed=1`
  return `/signup?reason=checkout&redirect=${encodeURIComponent(resumePath)}`
}

function HomeWideDetails({ children }: Parameters<typeof HomeMobileDetails>[0]) {
  return <>{children}</>
}

export default function KineoLanding({
  initialUser,
  initialEmail = null,
  initialAcquisitionSource = null,
  freeFilmInCountry = false,
  showWelcomeGoalRouter = false,
  trending = [],
  recentFilm = null,
  resume = null,
  clipsFirst = false,
  showFilmCartoonShowcase = false,
  watchVisitor = false,
  watchPreview = false,
  siteNovoActive = SITE_NOVO_SALVIA_0712,
  regra = 'filme',
}: Props & { engineWall?: WallVideo[]; trending?: WallVideo[] }) {
  // KINEO-CREDITO-POR-SEGUNDO-2612 — os planos e o crédito da conta nova pela regra de quem está olhando.
  const TIER_CREDITS = creditosDosPlanos(regra), OFFER = ofertaNaRegra(getFreeTierOffer(), regra)
  const TRIAL_GRANT_CREDITS_COPY = creditosDaContaNova(regra), TRIAL_CREDITS_SHOWN = CARD_ENTRY_ONLY ? CREDITOS_DA_ENTRADA : TRIAL_GRANT_CREDITS_COPY
  const editionHome = siteNovoActive && !watchPreview
  const MobileDetails = editionHome ? HomeMobileDetails : HomeWideDetails
  const isSignedIn = Boolean(initialUser)
  const showPlans = !isSignedIn && CAMINHO_DA_COMPRA_0312 === "on"
  const useFilmCartoonShowcase = showFilmCartoonShowcase && !clipsFirst
  const referralBridge = !isSignedIn && initialAcquisitionSource
    ? HOME_REFERRAL_BRIDGE_COPY[initialAcquisitionSource]
    : null
  const startHref = (surface: 'nav' | 'nav-mobile') => {
    const legacy = `/signup?utm_source=${surface}`
    const target = publicCreateCtaHref(legacy)
    return target === legacy && referralBridge ? '#try-kineo' : target
  }
  const handoffToFilm = !isSignedIn && initialAcquisitionSource === 'chatgpt'
  const desktopStart = startHref('nav')
  const mobileStart = startHref('nav-mobile')
  const starterCheckoutHref = pricingCheckoutHref('/api/stripe/checkout?tier=starter&intro=1', isSignedIn)
  const creatorCheckoutHref = pricingCheckoutHref('/api/stripe/checkout?tier=basic&intro=1', isSignedIn)
  const studioCheckoutHref = pricingCheckoutHref('/api/stripe/checkout?tier=pro', isSignedIn)
  // A home nova (cinco cenas) já traz os passos e os planos; os blocos antigos ficam só para as outras aberturas.
  const homeZero = editionHome && useFilmCartoonShowcase
  const annualHref = (tier: 'starter' | 'basic' | 'pro') => pricingCheckoutHref(`/api/stripe/checkout?tier=${tier}&billing=annual`, isSignedIn)
  // O que cada plano inclui, uma vez só, para os dois desenhos de preço.
  const planIncludes = {
    starter: <ul>
      <li><span className="ck">✓</span> <b><UiLabel>{filmsAndScenes('starter', 'cinematic_ai', regra)}</UiLabel></b></li>
      <li><span className="ck">✓</span><UiLabel> Up to </UiLabel><b>{imagesFor('starter', regra)}<UiLabel> AI images</UiLabel></b> — {nanoBananasFor('starter', regra)}<UiLabel> on Nano Banana</UiLabel></li>
      <li><span className="ck">✓</span> <b>{voiceoversFor('starter', regra)}<UiLabel> AI voiceovers</UiLabel></b><UiLabel> · 4 voices</UiLabel></li>
      {/* KINEO-HOME-TEXTOS-2026-10-12 — a linha velha ("todo motor, incluindo o H3") fazia crer que os 60 créditos rendem filmes no
          H3; qualquer motor pode ser USADO, mas os premium gastam mais crédito por filme (a 1ª linha já diz quantos). */}
      <li><span className="ck">✓</span><UiLabel> Any video engine — premium engines use more credits per film</UiLabel></li>
      <li><span className="ck">✓</span><UiLabel> Watermark-free MP4 · 100 projects · files stay while your account is active</UiLabel></li>
    </ul>,
    basic: <ul>
      <li><span className="ck">✓</span> <b><UiLabel>{filmsAndScenes('basic', 'cinematic_ai', regra)}</UiLabel></b><UiLabel>, finished</UiLabel></li>
      {/* KINEO-SEM-H3-PLANOS-0912 — dono 03/12 e 06/12: o H3 saiu dos filmes de cliente; o cartão Creator não vende mais "MiniMax H3 cinematic films" (selo honesto). */}
      <li><span className="ck">✓</span><UiLabel> Up to </UiLabel><b>{imagesFor('basic', regra)}<UiLabel> AI images</UiLabel></b> — {nanoBananasFor('basic', regra)}<UiLabel> on Nano Banana</UiLabel></li>
      <li><span className="ck">✓</span> <b>{voiceoversFor('basic', regra)}<UiLabel> AI voiceovers</UiLabel></b><UiLabel> · voice + karaoke captions + score</UiLabel></li>
      {/* KINEO-HOME-TEXTOS-2026-10-12 — o armazenamento "para sempre" era promessa sem garantia: app/api/storage-usage/route.ts só CONTA
          projetos ("Ainda NAO deleta nada"); não há retenção nem enforcement. Fica o que é verdade hoje. */}
      <li><span className="ck">✓</span><UiLabel> 500 projects · your films stay in your library</UiLabel></li>
      <li><span className="ck">✓</span><UiLabel> Cancel anytime — 7-day money-back</UiLabel></li>
    </ul>,
    pro: <ul>
      <li><span className="ck">✓</span> <b><UiLabel>{filmsAndScenes('pro', 'cinematic_ai', regra)}</UiLabel></b></li>
      {/* KINEO-SELO-OMNI-POPUP-2026-09-30 · KINEO-OMNI-FORA-2026-10-12 — o cartão Studio vendia "Or N films on
          Omni Flash"; com o Omni fora da oferta a linha é sempre a do Kling 3 (sem ramo do Omni). */}
      <li><span className="ck">✓</span><UiLabel> Or </UiLabel><b>{filmsOn('pro', 'cinematic_hollywood')}<UiLabel> Kling 4.0 films</UiLabel></b></li>
      <li><span className="ck">✓</span><UiLabel> Up to </UiLabel><b>{imagesFor('pro', regra)}<UiLabel> AI images</UiLabel></b> — {nanoBananasFor('pro', regra)}<UiLabel> on Nano Banana</UiLabel></li>
      <li><span className="ck">✓</span> <b>{voiceoversFor('pro', regra)}<UiLabel> AI voiceovers</UiLabel></b><UiLabel> · 2 free HD enhances / month</UiLabel></li>
      <li><span className="ck">✓</span><UiLabel> Unlimited projects · your films stay in your library</UiLabel></li>
      <li><span className="ck">✓</span><UiLabel> Everything in Creator</UiLabel></li>
    </ul>,
  }
  // KINEO-AVATAR-FORA-2026-09-28 — fundador (27/09): "avatar sai por hora". Um único booleano decide as 3 portas do
  // Avatar nesta página (mega-menu, menu mobile e tile do bento). Medido: 0 cliques no card do /studio e o último filme de apresentador em 15/07.
  // Contas da casa (isInternalEmail) continuam vendo tudo; o /avatar segue no ar por link direto.
  const showAvatar = avatarVisible(initialEmail)
  // KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 — Clips no menu (desktop e celular) segue o interruptor de sempre do /clips.
  const showClips = clipsVisible(initialEmail)
  // KINEO-HOME-LIMPA-1410 — fundador 14/10: a seção de empresas (cards Restaurant/Product) saiu da home; o topo
  // (porta de anúncios em HomeTwoDoors) já cobre. BusinessVisualReferences segue vivo nas outras páginas.
  // KINEO-KINEO1-FORA-2026-09-29 — fundador (29/09): "quero tirar o kineo 1 do jogo, ele estraga a entrada". Mesmo
  // desenho do showAvatar: um booleano decide as 3 portas do Kineo 1 nesta página (mega-menu, tile do bento, chip
  // final). A vitrine é pública — aqui só a casa (isInternalEmail) continua vendo; o legado de quem já paga e usa é
  // resolvido no servidor do Studio (lib/kineo1Access.ts, E2b). A grade do bento fecha sozinha para qualquer contagem
  // (lib/ui/homePresentation.ts): visitante 4 tiles, casa 6.
  // KINEO-HOME-3-CARDS-1910 — um booleano decide a primeira dobra: os 3 cards (interruptor aberto, ou conta da casa vendo a
  // KINEO-HOME-3-CARDS-1910 — prévia) ou as 2 portas de sempre. Fechado, o visitante vê a home de hoje, byte a byte.
  const showThreeCards = home3CardsOn(HOME_3_CARDS_LIVE, isInternalEmail(initialEmail)) // KINEO-HOME-3-CARDS-1910
  const showKidsCard = home4thCardOn(HOME_4TH_CARD_LIVE, isInternalEmail(initialEmail)) // KINEO-BEBE-QUE-FALA-2010 — interruptor fechado: só a casa vê a prévia; o visitante vê a home de hoje
  // KINEO-DUAS-PORTAS-2026-10-13 — a oferta de cada porta com a verdade de hoje, LIDA das fontes:
  //   filme: 1 filme grátis de 15 s no Seedance 1.5, com marca d'água (lib/freeTierOffer; país fora da lista nasce sem
  //   crédito → a cláusula aparece) + Creator $19.90 com 20% no 1º mês (TIER_PRICES.basic + WELCOME20, só se no ar);
  //   anúncio: 1º anúncio grátis (lib/ads/sample, só se no ar) + Business $84 ≈ 12 anúncios (lib/businessPlan).
  const filmDoorOffer: HomeDoorOffer = {
    free: TRIAL_SEEDANCE15_FILMS >= 1
      ? { template: GRANT_COUNTRY_CLAUSE ? 'First {s}-second film free, watermarked (supported countries)' : 'First {s}-second film free, watermarked', vars: { s: String(TRIAL_FREE_FILM_SECONDS) } }
      : { template: 'Start free, no card' },
    plan: WELCOME20_SITE_OFFER_LIVE
      ? { template: 'Creator ${price}/month, {pct}% off the first month', vars: { price: usdPrice(TIER_PRICES.basic.usd), pct: String(WELCOME20_PERCENT_OFF) } }
      : { template: 'Creator ${price}/month', vars: { price: usdPrice(TIER_PRICES.basic.usd) } },
  }
  const adsDoorOffer: HomeDoorOffer = {
    free: ADS_SAMPLE_LIVE ? { template: 'Your first ad is free' } : { template: 'Studio Ads is included in every paid plan' },
    plan: { template: 'Business {price}/month ≈ {n} ads', vars: { price: BUSINESS_PRICE_LABEL, n: String(BUSINESS_ADS_PER_MONTH) } },
  }

  // A parte de baixo da home. No site novo a ordem é: o que se cria, os planos e um bloco fechado com os textos de referência (dono 23/12 12:43).
  const boasVindas = <>
      {/* The post-signup route intentionally lands on this engine showroom.
          The router comes AFTER the founder-curated four-video hero, so it
          connects intent without replacing or rearranging the approved wall. */}
      {showWelcomeGoalRouter ? <HomeWelcomeGoalRouter /> : null}

      {referralBridge ? (
        <section
          aria-labelledby="referral-quick-start-heading"
          data-acquisition-source={initialAcquisitionSource}
          style={{ padding: '58px 0 70px', background: 'linear-gradient(180deg, rgba(41,151,255,.055), transparent)' }}
        >
          <div className="wrap">
            <div className="hero-center">
              <span style={{ display: 'inline-flex', color: '#7cc0ff', background: 'rgba(41,151,255,.10)', border: '1px solid rgba(41,151,255,.28)', borderRadius: 999, padding: '7px 12px', fontSize: 12, fontWeight: 850, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                {referralBridge.eyebrow}
              </span>
              <h2 id="referral-quick-start-heading" style={{ margin: '14px auto 0', maxWidth: 760, color: 'var(--txt)', fontSize: 'clamp(1.75rem, 4vw, 2.65rem)', lineHeight: 1.08, letterSpacing: '-.025em' }}>
                {referralBridge.headline}
              </h2>
              <p className="sub" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
                {referralBridge.body}
              </p>
              <HomeTopicForm
                isSignedIn={isSignedIn}
                acquisitionSource={initialAcquisitionSource}
              />
            </div>
          </div>
        </section>
      ) : null}
  </>
  const resumoKineo = <>
        <div className="wrap"><CitationDirectAnswer page="home" /></div>
      </>
  // Dentro do bloco do site novo o título já é "About Kineo": o resumo abre direto, sem outra porta com o mesmo nome.
  const sobreKineo = homeZero ? resumoKineo : <MobileDetails label={<UiLabel>About Kineo</UiLabel>}>{resumoKineo}</MobileDetails>
  const comoFunciona =
      <MobileDetails label={<UiLabel>How Kineo works</UiLabel>}>
      <section className="home-proof" aria-label="Kineo reviews and recognition">
        <div className="wrap">
          {/* #3 (aprovado 15/08) — a prova real de volta: numeros medidos do
              banco + os dois selos de lancamento, numa linha fina. */}
          {/* KINEO-SORA-BANNER-2026-08-24 (pacote noturno, UI#1) — faixa com
              PRAZO REAL: a API do Sora morre em 24/09 (fonte OpenAI, ver
              /sora-alternative). Auto-expira no dia seguinte ao deadline —
              banner de urgência que sobrevive ao próprio prazo vira mentira
              de site desesperado. */}
          {Date.now() < Date.UTC(2026, 8, 25) && (
            <a
              href="/sora-alternative"
              style={{
                display: 'block', textAlign: 'center', textDecoration: 'none',
                margin: '0 auto 14px', maxWidth: 640,
                background: 'rgba(251,146,60,.10)', border: '1px solid rgba(251,146,60,.35)',
                borderRadius: 10, padding: '8px 14px',
                color: '#fdba74', fontSize: 13, fontWeight: 700,
              }}
            >
              OpenAI is shutting Sora down on Sept 24 — see where creators are migrating →
            </a>
          )}
          <div className="proofline">
            {(!editionHome || homeZero) && <><LiveStatsBadge /><NaLingua><span className="pl-badge">#2 Product of the Day on Fazier</span></NaLingua></>}
            <a href="https://theresanaiforthat.com/ai/kineo/?ref=featured&v=11418043" target="_blank" rel="nofollow noreferrer" className="pl-badge"><UiLabel>Featured on There's An AI For That</UiLabel></a>
          </div>
          {/* KINEO-REVIEW-HOME-2026-08-24 — a citação REAL na home (pergunta do
              fundador: "reviews na home mudariam as coisas?"). Regras: (1) só
              citação verdadeira com autorização escrita — Rick autorizou por
              e-mail em 19/08 ("use any of my blatherings"); (2) UMA citação
              com nome e link verificável vale mais que seis anônimas — parede
              de estrelas sem fonte é o padrão visual de site que mente; (3) o
              link aponta para /reviews, onde a honestidade "early days" mora.
              KINEO-PH-NAO-E-NOSSO-2026-08-25: o rótulo dizia "on Product
              Hunt" — mas producthunt.com/products/kineo é OUTRO produto
              homônimo (nós não temos página no PH), e a fonte real da citação
              é o e-mail do Rick. Rótulo corrigido para a verdade. Quando
              houver 3+ reviews, promover a carrossel — não antes. */}
          <div className="home-review" style={{ maxWidth: 680, margin: '14px auto 0', textAlign: 'center' }}>
            <p style={{ fontSize: 15.5, fontStyle: 'italic', color: '#c7c7cc', lineHeight: 1.5, margin: 0 }}>
              “Too many good ideas die in the mind. This is a product that gives them an escape route.”
            </p>
            <NaLingua><p style={{ fontSize: 12, color: '#86868b', marginTop: 6 }}>
              — Rick Crossley, paying subscriber ·{' '}
              <a href="/reviews" style={{ color: '#2997ff', textDecoration: 'none' }}><UiLabel>
                read the full review →
              </UiLabel></a>
            </p></NaLingua>
          </div>
        </div>
      </section>

      {/* Fundador 30/09: "tira essa parte" — a grade "Video" com os 6 motores (Kineo 1 · Seedance · Kling 2.5 · Veo · Kling 3 · Avatar) saiu da home; os motores seguem no mega-menu e no /studio. */}

      {/* Quando o catálogo de clientes está fechado, esta fileira recebe só a
          allowlist estática de renders cuja exibição o fundador autorizou. Não a
          chame de "Trending": ela não muda conforme clientes geram. */}
      {!HOME_MOSAIC_LIVE && trending.length >= 6 && ( // KINEO-HOME-MOSAICO-2910 — fundador 29/10: "eu tiraria essa parte" (Made with Kineo — every engine)
        <section id="trending" style={{ paddingTop: 10 }}>
          <div className="ew-wrap">
            <div className="tr-head">
              <span className="sec-eyebrow">
                {trending.every((v) => v.publicSource === 'founder_owned_engine_example')
                  ? 'Made with Kineo — every engine'
                  : trending.some((v) => v.engine === 'static_example')
                    ? 'Kineo-owned examples'
                    : 'Trending now'}
              </span>
              <Link href="/made-with-kineo" className="link tr-all"><UiLabel>Explore all →</UiLabel></Link>
            </div>
            <TrendingRow videos={trending} />
          </div>
        </section>
      )}

      {!homeZero && <section id="how">
        <div id="how-it-works" className="wrap">
          <div className="sec-h"><span className="sec-eyebrow"><UiLabel>How it works</UiLabel></span><h2><UiLabel>From idea to posted Short in 3 steps.</UiLabel></h2><p><UiLabel>No filming, no editing, no timeline. Type once — Kineo does the rest.</UiLabel></p></div>
          <div className="steps">
            <div className="step"><div className="n"><UiLabel>Step 1</UiLabel></div><div className="sv sv1"><span><UiLabel>&ldquo;the island too dangerous to visit&rdquo;</UiLabel></span></div><h3><UiLabel>Type a topic</UiLabel></h3><p><UiLabel>One line — &ldquo;the island too dangerous to visit&rdquo; — or paste your own script. Pick a niche and go.</UiLabel></p></div>
            <div className="step"><div className="n"><UiLabel>Step 2</UiLabel></div><div className="sv sv2" aria-hidden="true"><i></i><i></i><i></i></div><h3><UiLabel>Kineo builds it</UiLabel></h3><p><UiLabel>AI writes a retention-structured script, records the voiceover, matches the footage and burns in captions — a finished 9:16 video.</UiLabel></p></div>
            <div className="step"><div className="n"><UiLabel>Step 3</UiLabel></div><div className="sv sv3" aria-hidden="true"><b>▶</b></div><h3><UiLabel>Download &amp; post</UiLabel></h3><p><UiLabel>Paid plans unlock the clean, watermark-free MP4 for YouTube, TikTok or Reels.</UiLabel></p></div>
          </div>
        </div>
      </section>}

      {/* KINEO-HOME-LIMPA-1410 — fundador 14/10: o banner Business (sobretítulo de agências, preço mensal,
          botão verde do plano) saiu SÓ da home; as outras páginas que a usam seguem com a faixa de agências. */}

      <section id="compare">
        <div className="wrap">
          <div className="sec-h">
            <span className="sec-eyebrow"><UiLabel>Why Kineo</UiLabel></span>
            <h2><UiLabel>One idea in. A finished Short out.</UiLabel></h2>
            <p><UiLabel>
              Most tools re-clip a long video you already filmed. Kineo builds it from scratch.</UiLabel>{' '}
              <OrganicCtaLink
                href="/ai-shorts-without-filming"
                source="push50_home_no_camera"
                placement="compare"
                className="link"
              ><UiLabel>
                See how to make Shorts without filming →
              </UiLabel></OrganicCtaLink>
            </p>
          </div>
          <div className="cmp"><table>
            <thead><tr><th></th><th className="us">Kineo</th><th>OpusClip</th><th>HeyGen</th><th>Submagic</th></tr></thead>
            {/* KINEO-HOME-POLISH-R2-2026-07-27 — data-label espelha o <th> da
                mesma coluna. No desktop e ignorado; no mobile o CSS o usa para
                virar o rotulo de cada linha do card, o que substitui o scroll
                horizontal. Nenhum valor da tabela mudou. */}
            <tbody>
              <tr><td><UiLabel>Generates the Short from just an idea</UiLabel></td><td className="us" data-label="Kineo">✓</td><td className="no" data-label="OpusClip">—</td><td className="no" data-label="HeyGen"><UiLabel>partial</UiLabel></td><td className="no" data-label="Submagic">—</td></tr>
              <tr><td><UiLabel>Writes the script for you</UiLabel></td><td className="us" data-label="Kineo">✓</td><td className="no" data-label="OpusClip">—</td><td className="no" data-label="HeyGen">—</td><td className="no" data-label="Submagic">—</td></tr>
              <tr><td><UiLabel>AI voiceover included</UiLabel></td><td className="us" data-label="Kineo">✓</td><td className="no" data-label="OpusClip">—</td><td data-label="HeyGen">✓</td><td className="no" data-label="Submagic">—</td></tr>
              <tr><td><UiLabel>Finds and matches footage</UiLabel></td><td className="us" data-label="Kineo">✓</td><td className="no" data-label="OpusClip"><UiLabel>your upload</UiLabel></td><td className="no" data-label="HeyGen"><UiLabel>avatar only</UiLabel></td><td className="no" data-label="Submagic"><UiLabel>your upload</UiLabel></td></tr>
              <tr><td><UiLabel>No per-minute caps</UiLabel></td><td className="us" data-label="Kineo">✓</td><td className="no" data-label="OpusClip"><UiLabel>credits</UiLabel></td><td className="no" data-label="HeyGen"><UiLabel>credits</UiLabel></td><td className="no" data-label="Submagic">—</td></tr>
              <tr><td><UiLabel>Reusable AI host — same voice &amp; style every episode</UiLabel></td><td className="us" data-label="Kineo">✓</td><td className="no" data-label="OpusClip">—</td><td data-label="HeyGen">✓</td><td className="no" data-label="Submagic">—</td></tr>
              {/* KINEO-PRELAUNCH-PATH-2026-08-08 — esta celula era o UNICO literal
                  de free tier da tabela que nunca passou por ft(). Com a flag ON
                  o produto entrega trial Creator (40 creditos, export limpo) e a
                  home ainda anunciava "3 / day" — uma promessa MENOR do que a real
                  e, pior, uma que o servidor recusa (o free ON e 1 Fast/mes).
                  Flag OFF devolve "3 / day" byte a byte. */}
              <tr><td><UiLabel>Entry</UiLabel></td><td className="us" data-label="Kineo"><UiLabel>{ft(OFFER, '3 / day', `${TRIAL_GRANT_CREDITS_COPY}-credit trial`)}</UiLabel></td><td className="no" data-label="OpusClip"><UiLabel>limited</UiLabel></td><td className="no" data-label="HeyGen"><UiLabel>trial</UiLabel></td><td className="no" data-label="Submagic"><UiLabel>trial</UiLabel></td></tr>
              {/* KINEO-CEO-HOUR-2026-08-17 (#2) — as 3 features que NENHUM
                  re-clipper tem: viram linhas da comparacao (e snippet de SEO). */}
              <tr><td><UiLabel>AI image studio included</UiLabel></td><td className="us" data-label="Kineo"><UiLabel>6 engines</UiLabel></td><td className="no" data-label="OpusClip">—</td><td className="no" data-label="HeyGen">—</td><td className="no" data-label="Submagic">—</td></tr>
              <tr><td><UiLabel>Voice studio (text-to-speech)</UiLabel></td><td className="us" data-label="Kineo"><UiLabel>4 engines</UiLabel></td><td className="no" data-label="OpusClip">—</td><td className="no" data-label="HeyGen"><UiLabel>limited</UiLabel></td><td className="no" data-label="Submagic">—</td></tr>
              <tr><td><UiLabel>One-click HD film enhance</UiLabel></td><td className="us" data-label="Kineo">Topaz ✓</td><td className="no" data-label="OpusClip">—</td><td className="no" data-label="HeyGen">—</td><td className="no" data-label="Submagic">—</td></tr>
              <tr><td><UiLabel>Starting price</UiLabel></td><td className="us" data-label="Kineo">{formatCheckoutMoney('usd', TIER_PRICES.starter.usd)}<UiLabel>/mo</UiLabel></td><td data-label="OpusClip">$15/mo</td><td data-label="HeyGen">$29/mo</td><td data-label="Submagic">$19/mo</td></tr>
            </tbody>
          </table></div>
          <p style={{ marginTop: 12, textAlign: 'center', fontSize: 12, color: 'var(--muted2)' }}><UiLabel>✓ included&nbsp;&nbsp;·&nbsp;&nbsp;— not available</UiLabel></p>
          <div style={{ marginTop: 20, textAlign: 'center' }}>
            <OrganicCtaLink
              href="/alternatives"
              source="push50_home_alternatives"
              placement="compare_table"
              className="link"
            ><UiLabel>
              Compare Kineo with 27 AI video tools →
            </UiLabel></OrganicCtaLink>
          </div>
          <LiveStatsBand />
        </div>
      </section>

      <section id="niches">
        <div className="wrap">
          <div className="sec-h"><span className="sec-eyebrow"><UiLabel>Pick a lane</UiLabel></span><h2><UiLabel>Start with a niche that already works.</UiLabel></h2><p><UiLabel>Every niche below has its own generator page, tuned prompts and real examples.</UiLabel></p></div>
          <div className="niches">
            <Link href="/free-ai-shorts/mystery"><UiLabel>Mystery</UiLabel></Link>
            <Link href="/free-ai-shorts/money"><UiLabel>Money</UiLabel></Link>
            <Link href="/free-ai-shorts/truecrime"><UiLabel>True Crime</UiLabel></Link>
            <Link href="/free-ai-shorts/luxury"><UiLabel>Billionaires</UiLabel></Link>
            <Link href="/free-ai-shorts/history"><UiLabel>History</UiLabel></Link>
            <Link href="/free-ai-shorts/facts"><UiLabel>Facts</UiLabel></Link>
            <Link href="/free-ai-shorts/ai"><UiLabel>AI</UiLabel></Link>
            <Link href="/free-ai-shorts/space"><UiLabel>Space</UiLabel></Link>
            <Link href="/free-ai-shorts/psychology"><UiLabel>Psychology</UiLabel></Link>
            <Link href="/free-ai-shorts/motivation"><UiLabel>Motivation</UiLabel></Link>
            <Link href="/free-ai-shorts/horror"><UiLabel>Horror</UiLabel></Link>
            <Link href="/free-ai-shorts/geography"><UiLabel>Geography</UiLabel></Link>
            <Link href="/free-ai-shorts/stoicism"><UiLabel>Stoicism</UiLabel></Link>
            <Link href="/niche-picker"><UiLabel>Not sure? Take the quiz →</UiLabel></Link>
          </div>
        </div>
      </section>

      </MobileDetails>
  const perguntas =
      <MobileDetails label={<UiLabel>Formats, credits and common questions</UiLabel>}>
      <section id="from-the-founder">
        <div className="wrap">
          <div className="fnote">
            <span className="sec-eyebrow" style={{ marginBottom: 18 }}><UiLabel>From the founder</UiLabel></span>
            <p>&ldquo;I built Kineo because making faceless Shorts took a whole toolchain — a script tool, a voice tool, an editor, stock sites. It should take one idea and a few minutes. Every video this thing renders gets me closer to that. If something gets in your way, email me: it lands in my inbox, not a ticket queue.&rdquo;</p>
            <NaLingua><div className="sig"><b>Joseph</b> — founder, Kineo &nbsp;·&nbsp; hello@usekineo.com</div></NaLingua>
          </div>
        </div>
      </section>

      <div className="wrap"><CitationDetails page="home" regra={regra} /></div>
      <section id="faq">
        <div className="wrap">
          <div className="sec-h"><span className="sec-eyebrow">FAQ</span><h2><UiLabel>Common questions</UiLabel></h2></div>
          <div className="faq">
            {/* KINEO-PRELAUNCH-PATH-2026-08-08 — as duas respostas abaixo eram
                literais fixos e contradiziam a resposta "Is there a watermark?"
                logo abaixo (essa ja e ft()). Com a flag ON o mesmo bloco de FAQ
                dizia, em tres paragrafos seguidos, que o download gratis TEM e
                NAO TEM marca d'agua. Flag OFF devolve as frases atuais byte a
                byte; o texto fora do ft() nao mudou. */}
            <details className="qa"><summary><h3><UiLabel>Is the video really mine to post?</UiLabel></h3></summary><p><UiLabel>{ft(OFFER, 'Yes. Never-paid free users can download, share and post the watermarked MP4.', 'Yes. Never-paid free users can download, share and post the watermarked MP4.')}</UiLabel><UiLabel> Paid plans unlock the clean, watermark-free MP4 for YouTube, TikTok or Reels.</UiLabel></p></details>
            <details className="qa"><summary><h3><UiLabel>Do I need any editing skills?</UiLabel></h3></summary><p><UiLabel>{`${HOME_FAQ_EDITING_ANSWER} `}</UiLabel><UiLabel>{ft(OFFER, 'Free downloads carry a watermark; paid plans unlock the clean MP4.', 'Free downloads carry a watermark; paid plans unlock the clean MP4.')}</UiLabel></p></details>
            <details className="qa"><summary><h3><UiLabel>Is there a watermark?</UiLabel></h3></summary><p><UiLabel>{ft(OFFER, `New accounts get ${TRIAL_GRANT_CREDITS_COPY} credits — ${TRIAL_FIRST_FILM_PHRASE}; trial films are watermarked.`, `New accounts get ${TRIAL_GRANT_CREDITS_COPY} credits — ${TRIAL_FIRST_FILM_PHRASE}; trial films are watermarked.`)}</UiLabel><UiLabel> Paid plans export clean, watermark-free MP4s.</UiLabel></p></details>
            {/* KINEO-CEO-HOUR-2026-08-17 (#9) — os produtos novos entram no FAQ */}
            <details className="qa"><summary><h3><UiLabel>Can Kineo also generate images and voiceovers?</UiLabel></h3></summary><p><UiLabel>Yes — Kineo includes an AI image studio (6 engines including FLUX, Seedream and Nano Banana Pro, from 1 credit per image) and a voice studio with 4 text-to-speech engines (from 1 credit per 1000 characters). Everything you make lives in your Library.</UiLabel></p></details>
            <details className="qa"><summary><h3><UiLabel>Can I make my videos sharper?</UiLabel></h3></summary><p><UiLabel>Every video has a one-click Enhance option powered by Topaz film restoration — it removes compression artifacts, recovers detail and adds fine cinematic grain. 10 credits per video; the Studio plan includes 2 free enhances a month.</UiLabel></p></details>
            <details className="qa"><summary><h3><UiLabel>Can I use my own script?</UiLabel></h3></summary><p><UiLabel>Yes — paste your script and pick &ldquo;Use my script as is&rdquo; and the AI narrates it word for word.</UiLabel></p></details>
            <details className="qa"><summary><h3><UiLabel>What if a generation fails?</UiLabel></h3></summary><p><UiLabel>Your credits come back automatically the moment a render fails — no support ticket, no waiting. You only pay for videos you actually get.</UiLabel></p></details>
            {/* KINEO-SPRINT-OFFER-2026-07-14 — "credits never expire" was the
                old one-time-pack promise; plan credits refresh monthly (no
                rollover), same as the /pricing FAQ says. Copy aligned. */}
            <details className="qa"><summary><h3><UiLabel>Can I cancel anytime?</UiLabel></h3></summary><p><UiLabel>Anytime, in one click. Plans are month to month and your credits refresh every month.</UiLabel></p></details>
            {/* KINEO-CRO-2026-07-25 — objection-busting Q&As (also mirrored in components/StructuredData.tsx FAQPage schema). */}
            <details className="qa"><summary><h3><UiLabel>Can I run a whole channel with the same host?</UiLabel></h3></summary><p><UiLabel>Yes — that&rsquo;s the point. Keep the same voice, style and captions across every episode so your channel looks consistent, without filming a single frame.</UiLabel></p></details>
            <details className="qa"><summary><h3><UiLabel>Can I monetize the videos?</UiLabel></h3></summary><p><UiLabel>Yes. Every video is yours to keep, post and monetize — including the YouTube Partner Program, TikTok and Reels. No extra license needed.</UiLabel></p></details>
            {/* [KINEO-COMMERCIAL-LICENSE-2026-08-12] — "posso vender pro meu
                cliente?" e uma pergunta DIFERENTE de "posso monetizar?" (a
                de cima), e e a primeira que uma agencia faz. Texto identico
                byte a byte ao FAQ de /pricing e ao FAQPage JSON-LD em
                components/StructuredData.tsx — mudar nos tres ou em nenhum. */}
            <details className="qa"><summary><h3><UiLabel>Can I use the videos commercially, or for client work?</UiLabel></h3></summary><p><UiLabel>Yes. Our terms let you use Kineo for lawful personal or commercial purposes and confirm that you keep ownership of the videos you generate, so you can post them, monetize them and deliver them to a client as part of your own paid service. No extra license, no per-video royalty. Two limits come from the same terms: you cannot resell or redistribute Kineo itself, and the stock clips inside a render are licensed for use in your finished video, not for re-upload as standalone stock footage. Paid plans export the clean, watermark-free MP4.</UiLabel></p></details>
            <details className="qa"><summary><h3><UiLabel>How long does one video take?</UiLabel></h3></summary><p><UiLabel>{HOME_FAQ_TIME_ANSWER}</UiLabel></p></details>
            {/* KINEO-AEO-PRICE-TRUTH-2026-08-19 — as tres perguntas abaixo sao
                escritas na FORMA em que a pessoa digita no ChatGPT, nao na
                forma de FAQ institucional. 205 dos 245 cadastros desta semana
                vieram de recomendacao de maquina (ChatGPT + TAAFT), entao a
                pagina precisa responder a pergunta de quem AINDA NAO nos
                conhece, nao so a objecao de quem ja esta aqui. Espelhadas
                verbatim em components/StructuredData.tsx (faqSchema) — mudar
                nos dois ou em nenhum, senao o JSON-LD vira sinal de spam.
                Precos vem de checkoutPricing.ts: nunca digitar a mao. */}
            <details className="qa"><summary><h3><UiLabel>How much does Kineo cost?</UiLabel></h3></summary><p>{activeFreeFirstFilmOfferSentence(OFFER) ? <UiLabel>{`${activeFreeFirstFilmOfferSentence(OFFER)} `}</UiLabel> : null}<UiLabel>Kineo has three monthly plans: Starter at $</UiLabel>{usdPrice(TIER_PRICES.starter.usd)}<UiLabel> for </UiLabel>{TIER_CREDITS.starter}<UiLabel> credits, Creator at $</UiLabel>{usdPrice(TIER_PRICES.basic.usd)}<UiLabel> for </UiLabel>{TIER_CREDITS.basic}<UiLabel> credits and Studio at $</UiLabel>{usdPrice(TIER_PRICES.pro.usd)}<UiLabel> for </UiLabel>{TIER_CREDITS.pro}<UiLabel> credits. Credits are spent per video and how many a video costs depends on the engine you pick, so a Fast render and a cinematic film come out of the same balance at very different rates. </UiLabel><UiLabel>{CHECKOUT_CURRENCY_DISCLOSURE}</UiLabel><UiLabel>{` Every new account${GRANT_COUNTRY_CLAUSE} starts free with ${TRIAL_CREDITS_SHOWN} credits — ${TRIAL_FIRST_FILM_PHRASE}, no card.`}</UiLabel></p></details>
            <details className="qa"><summary><h3><UiLabel>Which AI video engines can I use in Kineo?</UiLabel></h3></summary><p><UiLabel>{VIDEO_ENGINE_COUNT_WORD}</UiLabel><UiLabel>, behind one interface and one balance: </UiLabel><UiLabel>{VIDEO_ENGINE_LIST_COPY}</UiLabel><UiLabel>. </UiLabel><UiLabel>{PAUSED_ENGINES_COPY}</UiLabel><UiLabel> You choose the engine per video, so a cheap explainer and a cinematic flagship can come out of the same account on the same day. Every clip on this page is a real render from the engine named on the card — the badge always tells the truth about which model made it.</UiLabel></p></details>
            <details className="qa"><summary><h3><UiLabel>What is the best AI video generator for faceless YouTube channels?</UiLabel></h3></summary><p><UiLabel>{`It depends on whether you want stock footage assembled or footage generated. Tools like InVideo and AutoShorts cut stock clips to your script, which is cheaper and fine for talking-point videos. Kineo generates the footage with models such as ${VIDEO_ENGINE_LIST_COPY}, keeps your narration word for word instead of rewriting it, and targets 60 seconds or more so the video qualifies for TikTok Creator Rewards. If your channel lives on visuals nobody else has, generation wins; if it lives on volume, stock is cheaper.`}</UiLabel></p></details>
          </div>
        </div>
      </section>

      </MobileDetails>
  // O canto direito do topo. Quem entrou: créditos e, na ponta, a conta. Visitante: ajustes, presente e Log in.
  const ajustes = <SiteSettingsMenu signedIn={isSignedIn} />
  // Na home nova o Create abre a fila e fica escondido enquanto o botão grande está na tela (components/homeZero): ele cresce para o
  // lado vazio, e nada do que já estava ali sai do lugar.
  const criar = initialUser
    ? <Link className="btn btn-w nav-dashboard" style={{ padding: '12px 20px', fontSize: '14px' }} href={createEntryHref('film', '/studio', isSignedIn)}>{homeZero ? <RotuloZero>Create</RotuloZero> : <UiLabel>Dashboard</UiLabel>}</Link>
    : <HomeFilmLink enableHandoff={handoffToFilm} className="btn btn-w" data-purchase-start={showPlans || undefined} style={{ padding: '12px 20px', fontSize: '14px' }} data-auth-modal={desktopStart.startsWith('/signup?') ? 'signup' : undefined} href={desktopStart}>{homeZero ? <RotuloZero>Create</RotuloZero> : <UiLabel>{CARD_ENTRY_COPY.ctaShort}</UiLabel>}</HomeFilmLink>
  // O mesmo Create da barra, grande, na última cena.
  const seta = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
  const criarNoFim = initialUser
    ? <Link className="hz-vai" href={createEntryHref('film', '/studio', isSignedIn)}><RotuloZero>Create</RotuloZero>{seta}</Link>
    : <HomeFilmLink enableHandoff={handoffToFilm} className="hz-vai" data-purchase-start={showPlans || undefined} data-auth-modal={desktopStart.startsWith('/signup?') ? 'signup' : undefined} href={desktopStart}><RotuloZero>Create</RotuloZero>{seta}</HomeFilmLink>
  const planosZero = homeZero ?
      <div className="hz">
        <Planos signedIn={isSignedIn}
          links={{
            starter: { mensal: starterCheckoutHref, anual: annualHref('starter') },
            basic: { mensal: creatorCheckoutHref, anual: annualHref('basic') },
            pro: { mensal: studioCheckoutHref, anual: annualHref('pro') },
          }}
          incluido={{
            starter: <details><summary><UiLabel>What’s included</UiLabel></summary>{planIncludes.starter}</details>,
            basic: <details><summary><UiLabel>What’s included</UiLabel></summary>{planIncludes.basic}</details>,
            pro: <details><summary><UiLabel>What’s included</UiLabel></summary>{planIncludes.pro}</details>,
          }} />
      </div> : null

  return (
    <>
    <main className={editionHome ? "klp edition-palette edition-home" : "klp"}>
      {editionHome
        ? <link rel="stylesheet" href={folhaPublica("home")} precedence="kineo" />
        : <style dangerouslySetInnerHTML={{ __html: landingBase }} />}
      {!watchPreview && <LandingViewTracker signedIn={Boolean(initialUser)} variant={watchVisitor && !isSignedIn ? 'watch' : undefined} />}
      <RevealOnScroll />
      {/* KINEO-WELCOME20-2026-08-25 (fundador: "pra todo mundo que entrar no
          site") — convite com nome, 20% no 1º mês de Creator/Studio, 5s após
          o load, 1×/72h por browser, pagante nunca vê. */}
      {/* KINEO-HOME-SEM-PROMO-0411 — fundador 04/11: "a primeira impressão… é uma coisa na cara dela desse negócio de venda… eu não quero mais". Quem não está logado não vê o aviso; o 20% segue no pagamento. */}
      {isSignedIn && <WelcomeOfferModal surface="home" />}
      {/* KINEO-POUSO-VITRINE-2026-08-25 — o login pousa AQUI agora; este
          tracker preserva a conversão de cadastro do Ads (?signup=1). */}
      <SignupConversionTracker />
      {/* KINEO-PH-WELCOME-2026-08-04 — só renderiza com utm/ref do Product
          Hunt (launch ter 04/08); invisível para o resto do tráfego. */}
      {watchVisitor && !isSignedIn ? <WatchVisitorHome preview={watchPreview} /> : <>
      <PhWelcomeBanner />
      {/* KINEO-FAIXA-S25-2026-10-09 — o motor novo na manchete, como 7 dos 14 concorrentes fazem (fecha e não volta). */}
      <HalloweenSkin />{/* KINEO-HALLOWEEN-SKIN-2910 — faixa + morcegos discretos até 1º/11 (prévia: ?halloween=preview) */}
      {editionHome && recentFilm && initialUser?.id
        ? <HomeFilmReturnLink key={initialUser.id + ':' + recentFilm.id} film={recentFilm} actor={initialUser.id} />
        : <EngineNewsBar signedIn={isSignedIn} />}

      {/* KINEO-FAIXA-CONTINUAR-2026-09-01 — so aparece para quem esta LOGADO e ja tem um
          Short pronto. Visitante anonimo ve a home exatamente como antes.
          Fica acima de tudo porque a pessoa que volta nao vem comprar:
          ela vem continuar. */}
      {resume ? (
        <ResumeStrip title={resume.title} episode={resume.episode} videoId={resume.videoId} />
      ) : null}

      <div className="progress" aria-hidden="true" />
      <nav aria-label="Main"><div className="wrap nav-in">
        <Link href="/" className="logo">
          <KineoBrandIcon className="mk" size={30} />
          Kineo
        </Link>
        <div className="nav-links" data-nav-surface="top" data-nav-area="public">
            {/* Editing tools and Arena temporarily withdrawn by the founder. */}
            {/* KINEO-NAV-4-ITENS-2026-09-25 — decisao do fundador (24/09): topo
                publico com 4 itens (Create video · For businesses · Examples ·
                Pricing) + Log in. Os mega-menus Image e Audio e o link Avatar
                saem do topo; Images, Audio, Animate, Thumbnails e Avatar ficam
                em "More tools" dentro de Create video. Nenhuma rota sai do ar.
                14 dias: video 172 pessoas, empresas 36 sessoes, Imagem 4,
                Audio 0; os 9 pagantes de 45 dias so usaram video. */}
            {/* KINEO-NAV-DROPDOWN-2026-08-15 — menus de categoria estilo
                Higgsfield: abrem submenu no hover/focus (CSS puro, sem JS). O
                clique no proprio rotulo leva ao destino principal. */}
            {/* KINEO-NAV-MEGA-2026-08-17 — Video vira mega-menu: motores
                (catalogo com preco) | ferramentas. Pares: bento + hero cards. */}
            {/* KINEO-MENU-4-VIDEO-IMAGEM-2026-09-25 — decisão do fundador (25/09, "vídeo com submenu, podemos dar merge"):
                topo = Vídeo (com submenu) · Imagem · Para empresas · Preços + Entrar. Exemplos mora dentro de Vídeo.
                data-nav-item/surface/area = contrato de lib/navTelemetry (nav_item_clicked). */}
            {/* KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 — fundador: "deixar o menu mais bonito, do mesmo jeito que estava... os
                clips em cima, os filmes narrados embaixo, para a pessoa entender que ela pode escolher entre as duas
                coisas". O topo é o de antes nos DOIS braços do A/B (Video · Images · Spaces · Ads · MCP · Pricing); dentro
                de Video a 1ª coluna abre com os Clipes e logo embaixo vêm os filmes narrados (os motores, que antes se
                chamavam só "Engines"). O item Clips saiu da coluna Create para não aparecer duas vezes. */}
            {/* KINEO-DUAS-PORTAS-2026-10-13 — fundador 13/10 ("tudo sim", ação B): o topo vira 2 PORTAS — "Make a film" (este
                mega-menu: começar o filme no Studio + os motores, intocados) e "Product ads" (/ads/new) — + "More tools" +
                Pricing + Log in. Dos 12 pagantes, 11 compraram filme narrado; empresa compra anúncio. Clips, Images, Spaces e
                MCP foram para "More tools" (1 clique para abrir, 1 para entrar: tudo segue a ≤ 2 cliques); nenhuma rota saiu. */}
            {/* KINEO-FILMS-DIRETO-1311 — the approved Films entry opens the existing film flow; visitor and login routing stay centralized. */}
            <HomeFilmLink enableHandoff={handoffToFilm} href={createEntryHref('film', '/studio?intent_campaign=nav_door', isSignedIn)} data-nav-item="video" className="nav-primary"><UiLabel>{NOMES_DE_PRODUTO.film.curto}</UiLabel></HomeFilmLink>
            {/* KINEO-NAV-TOPO-ADS-2026-09-30 — /ads/new leva quem está logado ao montador e o visitante à porta pública /ads.
                KINEO-DUAS-PORTAS-2026-10-13 — vira a 2ª porta do topo, "Product ads", com o mesmo peso do "Make a film". */}
            {!FOCUSED_PRODUCT_NAV_2511 && ADS_VISIVEL && <Link href={createEntryHref('ads', '/ads/new', isSignedIn)} data-nav-item="business" className="nav-primary"><UiLabel>{NOMES_DE_PRODUTO.product_ads.curto}</UiLabel></Link>}
            {!FOCUSED_PRODUCT_NAV_2511 && <NavUgcAdsLink data-nav-item="more:ugc" signedIn={isSignedIn} label={NOMES_DE_PRODUTO.ugc_ads.curto} />}{/* KINEO-MENU-UGC-2010 — fundador 20/10 ("o 2 no menu no topo, sim"): "AI UGC Ads" logo depois de "Product ads", leva à pilar /ai-ugc-ads (PT → /anuncios-ugc-com-ia); nada saiu nem mudou de ordem */}
            {/* KINEO-GALERIA-HOME-2710 — [TRAVA 8.2 — pedido do fundador 27/10 "uma seção no início onde a gente mostra todos os nossos clips, imagens, tudo junto"]: item "Made with Kineo" (nome exato dele) logo depois dos itens de filme e de anúncio; nada saiu nem mudou de ordem */}
            {/* KINEO-HOME-REMODELA-2010 — fundador 20/10: "esses vão ser os quatro principais, e ao lado vai ser o MCP do Claude e do GPT… more tools a gente vai cancelar". */}
            {/* KINEO-HOME-REMODELA-2010 — 4º principal: os desenhos 3D para crianças; ao lado, o conector (Claude e ChatGPT). O "More tools" saiu: Images, Clips, Spaces e Examples seguem no rodapé e pela URL. */}
            <Link href={createEntryForContentHref('cartoon', MENU_CARTOON_HREF, '/kids-cartoon', isSignedIn)} data-nav-item={MENU_CARTOON_NAV_ITEM}><UiLabel>{NOMES_DE_PRODUTO.cartoon.curto}</UiLabel></Link>{/* KINEO-HOME-REMODELA-2010 */}
            {RECREATE_VISIVEL && <Link href={RECREATE_MENU_HREF} data-nav-item={RECREATE_MENU_NAV_ITEM}>{RECREATE_MENU_LABEL}</Link>}{/* KINEO-MENU-RECREATE-1211 — topo: 1º nível logo depois de Cartoons, fora do More; leva à grade de todos os modelos que dá para recriar */}
            {isSignedIn && <Link href="/library" data-nav-item="library" prefetch={false}><UiLabel>Library</UiLabel></Link>}{/* LIBRARY-NA-HOME-2512 — quem volta à home acha os próprios filmes; o celular tem o par */}
            <Link href="/originals" prefetch={false}>Originals</Link>
            <Link href={MADE_WITH_KINEO_HREF} data-nav-item={MADE_WITH_KINEO_NAV_ITEM}>{MADE_WITH_KINEO_LABEL}</Link>
            <Link href={MENU_CONNECTOR_HREF} data-nav-item={MENU_CONNECTOR_NAV_ITEM} className="nav-connector">{MENU_CONNECTOR_LABEL}</Link>{/* KINEO-HOME-REMODELA-2010 */}
            {showPlans ? <HomePlansButton /> : <Link href="/pricing" data-nav-item="pricing"><UiLabel>Pricing</UiLabel></Link>}{/* KINEO-PRICING-NO-MENU-1911 */}
            {/* KINEO-JUNTA-TRENDING-3110 — o item saiu do topo: o Trending virou o topo da página Made with Kineo (fundador 30/10). Histórico: KINEO-TRENDING-2026-10-13 — fundador 13/10: "🔥 Trending now" no topo (vídeos reais feitos na Kineo, cada um com "Make mine"). Item
                novo logo antes de Pricing; nada saiu nem encolheu. Pares: menu do celular abaixo, /examples, /trending, Sidebar/MobileNav. */}

          </div>
        <div className="nav-right">
          {homeZero && criar}
          {showPlans && <HomePlansButton mobile />}
          {!initialUser && ajustes}
          {/* KINEO-HOME-TOPO-0511 — fundador 05/11: "cadê o presentinho?". Fora do .nav-cta, que some no celular; à esquerda de Log in para visitante. Para quem entrou, o presente é uma linha do menu da conta (components/PresenteNoMenu.tsx). */}
          {(!initialUser || ACCOUNT_MENU_RELEASE !== 'public') && <CaixaDePresente0511 visitante={!initialUser} filmeGratisNoPais={freeFilmInCountry} />}
          {/* KINEO-NAV-4-ITENS-2026-09-25 — "Log in" em texto ao lado do CTA de
              cadastro, so para visitante; no celular ele mora no menu. */}
          {initialUser ? null : <Link className="nav-login" href="/login" data-nav-item="login" data-auth-modal="login"><UiLabel>Log in</UiLabel></Link>}
          {initialUser && <div className="nav-cta"><NavCreditsBadge opensAccount />{!homeZero && criar}</div>}
          {!initialUser && !homeZero && criar}
          {initialUser && ajustes}
          <div className="nav-toggle-wrap">
            <input type="checkbox" id="nav-toggle" className="nav-toggle-input" aria-label="Menu" aria-controls="mobile-nav-menu" />
            <span className="nav-toggle-btn" aria-hidden="true"><span className="bar" /><span className="bar" /><span className="bar" /></span>
            <label htmlFor="nav-toggle" id="mobile-nav-menu" className="nav-mobile-menu" data-nav-surface="mobile" data-nav-area="public">
              {/* KINEO-NAV-4-ITENS-2026-09-25 — par do topo: os 4 itens + Log in
                  ou Dashboard; o resto vai para "More tools", secundario. */}
              {/* KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 — par do mega-menu: Clipes em cima, filmes narrados embaixo. */}
              {/* KINEO-DUAS-PORTAS-2026-10-13 — par do topo: as 2 portas + Pricing + Log in/Dashboard em cima; embaixo, sob o
                  rótulo "More tools", tudo o que saiu do topo (Imagem com os motores primeiro, Clips, Spaces, MCP, Examples). */}
              <HomeFilmLink enableHandoff={handoffToFilm} href={createEntryHref('film', '/studio', isSignedIn)} data-nav-item="video"><UiLabel>{NOMES_DE_PRODUTO.film.curto}</UiLabel></HomeFilmLink>
              {!FOCUSED_PRODUCT_NAV_2511 && ADS_VISIVEL && <Link href={createEntryHref('ads', '/ads/new', isSignedIn)} data-nav-item="business"><UiLabel>{NOMES_DE_PRODUTO.product_ads.curto}</UiLabel></Link>}
              {!FOCUSED_PRODUCT_NAV_2511 && <NavUgcAdsLink data-nav-item="more:ugc" signedIn={isSignedIn} label={NOMES_DE_PRODUTO.ugc_ads.curto} />}{/* KINEO-MENU-UGC-2010 — par do topo no celular */}
              {!FOCUSED_PRODUCT_NAV_2511 && <Link href={MADE_WITH_KINEO_HREF} data-nav-item={MADE_WITH_KINEO_NAV_ITEM}>{MADE_WITH_KINEO_LABEL}</Link>}{/* KINEO-GALERIA-HOME-2710 — par do topo no celular */}
              <Link href={createEntryForContentHref('cartoon', MENU_CARTOON_HREF, '/kids-cartoon', isSignedIn)} data-nav-item={MENU_CARTOON_NAV_ITEM}><UiLabel>{NOMES_DE_PRODUTO.cartoon.curto}</UiLabel></Link>{/* KINEO-HOME-REMODELA-2010 — par do topo */}
              {RECREATE_VISIVEL && <Link href={RECREATE_MENU_HREF} data-nav-item={RECREATE_MENU_NAV_ITEM}>{RECREATE_MENU_LABEL}</Link>}{/* KINEO-MENU-RECREATE-1211 — par do topo no celular */}
              {isSignedIn && <Link href="/library" data-nav-item="library" prefetch={false}><UiLabel>Library</UiLabel></Link>}{/* LIBRARY-NA-HOME-2512 — par do topo */}
              <Link href="/originals" prefetch={false}>Originals</Link>
              {FOCUSED_PRODUCT_NAV_2511 && <Link href={MADE_WITH_KINEO_HREF} data-nav-item={MADE_WITH_KINEO_NAV_ITEM}>{MADE_WITH_KINEO_LABEL}</Link>}
              <Link href={MENU_CONNECTOR_HREF} data-nav-item={MENU_CONNECTOR_NAV_ITEM}>{MENU_CONNECTOR_LABEL}</Link>{/* KINEO-HOME-REMODELA-2010 — par do topo */}
              <Link href="/pricing" data-nav-item="pricing"><UiLabel>Pricing</UiLabel></Link>

              {initialUser
                ? <Link className="btn btn-w" href={createEntryHref('film', '/studio', isSignedIn)}>{homeZero ? <RotuloZero>Create</RotuloZero> : <UiLabel>Dashboard</UiLabel>}</Link>
                : <Link href="/login" data-nav-item="login" data-auth-modal="login"><UiLabel>Log in</UiLabel></Link>}
              {/* KINEO-HOME-REMODELA-2010 — par do topo no celular: o rótulo "More tools" e os itens dele saíram (Images, Clips, Spaces, Examples seguem no rodapé) */}
              {initialUser
                ? null
                : <HomeFilmLink enableHandoff={handoffToFilm} className="btn btn-w" data-auth-modal={mobileStart.startsWith('/signup?') ? 'signup' : undefined} href={mobileStart}>{homeZero ? <RotuloZero>Create</RotuloZero> : <UiLabel>{CARD_ENTRY_COPY.ctaShort}</UiLabel>}</HomeFilmLink>}
            </label>
          </div>
        </div>
      </div></nav>
      {editionHome && !useFilmCartoonShowcase && <HomeIdeaBox signedIn={isSignedIn} openingOwner={initialUser?.id ?? null} />}

      {/* KINEO-PROMO-CARDS-2026-09-30 — fundador (30/09): "quero esses cards no Kineo também, com essas edições legais".
          Fileira logo abaixo do menu; entra ANTES do hero sem tirar nada da curadoria (hero, motores, engineWall intactos).
          O card do Clips segue o mesmo interruptor do mega-menu (clipsVisible). */}
      {/* KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 (2ª rodada, fundador): a fileira de cards fica no TOPO nos dois braços, com os
          4 (Claude · Ads · Clips · Nano Banana Pro); no braço clips_first vem logo abaixo a vitrine dividida — 4 clipes
          (HomeClipsStrip) + os 4 filmes narrados do hero — e daí direto a seção de empresas (que saiu em 14/10, KINEO-HOME-LIMPA-1410). */}
      {/* KINEO-DUAS-PORTAS-2026-10-13 — fundador 13/10 ("tudo sim", ação B): a primeira dobra abre com as 2 PORTAS, filme
          narrado (11 dos 12 pagantes) e anúncio de produto (Business). A fileira de 4 cards desceu para "More tools", logo
          depois dos filmes da casa; o hero de filmes (curadoria do fundador) segue intacto e na mesma ordem. No braço
          clips_first do A/B a faixa de Clipes continua vindo antes dos filmes. */}
      {/* KINEO-HOME-3-CARDS-1910 — fundador 19/10 ("pode ser as 3"): Filmes · Anúncios de Produto · Anúncios UGC; os 2 de anúncio
          KINEO-HOME-3-CARDS-1910 — levam ao 1º anúncio grátis no formato do card. Interruptor fechado = só a casa vê; o resto segue com as 2 portas. */}
      {useFilmCartoonShowcase ? <>
        <HomeTwoFormatShowcase signedIn={isSignedIn} openingOwner={initialUser?.id ?? null}
          planos={homeZero ? <><Kling4TrialNotice surface="home" />{boasVindas}{planosZero}</> : null} sobre={homeZero ? <>{sobreKineo}{comoFunciona}{perguntas}</> : null} />
        {homeZero && <div className="hz"><Fim criar={criarNoFim} /></div>}
        {!homeZero && <Kling4TrialNotice surface="home" />}
      </> : <>
      {showThreeCards ? <HomeThreeCards signedIn={isSignedIn} kidsCard={showKidsCard} entradaNova focusedShowcase={HOME_FOCUSED_SHOWCASE_2511} /> : ( // KINEO-HOME-3-CARDS-1910 · KINEO-BEBE-QUE-FALA-2010 — + kidsCard (false = o componente de sempre)
      <HomeTwoDoors signedIn={isSignedIn} filmOffer={filmDoorOffer} adsOffer={adsDoorOffer} />
      ) /* KINEO-HOME-3-CARDS-1910 */}
      {!HOME_MOSAIC_LIVE && showClips && <HomeClipsStrip signedIn={isSignedIn} />}{/* KINEO-HOME-MOSAICO-2910 — com a vitrine contínua ligada, os clipes entram nela */}{/* KINEO-HOME-REMODELA-2010 — fundador 20/10 "dobrar o número de clips": 8 clipes, nos DOIS braços do A/B, logo depois dos cards do topo */}

      <header className="hero">
        <div className="glow" />
        <div className="wrap">
          {!HOME_MOSAIC_LIVE && (clipsFirst || showClips) && ( // KINEO-HOME-MOSAICO-2910 (sem título entre blocos) · KINEO-HOME-REMODELA-2010 — a faixa de Clipes agora abre a página nos 2 braços: o título "Narrated films" separa os filmes dela
            <>
              <div className="home-business-heading" style={{ marginBottom: 6 }}>
                <h2><UiLabel>Narrated films</UiLabel></h2>
                <Link href={createEntryForSignupHref(clipsFirstFilmHref(isSignedIn), isSignedIn)} className="btn btn-ghost" data-home-cta="open_studio"><UiLabel>Open Studio</UiLabel> ↗</Link>
              </div>
              <p style={{ margin: '0 0 16px', color: 'var(--muted)', fontSize: 15, maxWidth: 640 }}><UiLabel>Type an idea — Kineo writes, narrates, scores and edits the whole film.</UiLabel></p>
            </>
          )}
          {/* Fundador 30/09: "já quero tirar make room for your next big idea, create video… aproximar os dois vídeos". */}
          <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}><UiLabel>Make room for</UiLabel> <UiLabel>your next big idea.</UiLabel></h1>
          <Kling4TrialNotice surface="home" />
          {!HOME_MOSAIC_LIVE && <div id="samples" aria-label="Films made with Kineo">
            <HomeFeaturedFilms />
          </div>}{/* KINEO-HOME-MOSAICO-2910 — os filmes narrados (6) entram na vitrine contínua */}
        </div>
      </header>

      {HOME_MOSAIC_LIVE ? <div id="samples"><HomeMosaic signedIn={isSignedIn} /></div> : <HomeNewEffects signedIn={isSignedIn} />}
      </>}</>}
      {!homeZero && sobreKineo}
      {/* KINEO-HOME-SEM-FAIXA-RECREATE-1411 — dono 14/11 04:38, vendo a faixa "Recreate" entre o topo e a grade: "não gostei disso daí. Quero que coloque as novas coisas em cima": a faixa saiu da home; os formatos novos do Recreate entram como cartões do topo, um a um */}{/* KINEO-HOME-MOSAICO-2910 — fundador 29/10 "uma coisa grande com tudo, sem separações": clipes, filmes, efeitos e imagens numa grade só · KINEO-HOME-NOVOS-EFEITOS-2910 — fundador 29/10: os 4 efeitos mais novos logo abaixo dos filmes */}

      {!homeZero && boasVindas}

      {/* KINEO-DUAS-PORTAS-2026-10-13 — "More tools": a fileira de 4 cards (Claude · Ads · Clips · Nano Banana Pro) que abria a
          página, agora DEPOIS dos filmes. Os 4 ficam (grade sempre cheia, regra do fundador), mesmo o de Ads repetindo a porta. */}
      {!useFilmCartoonShowcase && !HOME_MOSAIC_LIVE && <section className="home-more-tools" aria-label={HOME_GALLERY_TITLE}>{/* KINEO-HOME-REMODELA-2010 — "More tools" virou "Images made by Kineo" */}
        <div className="wrap"><div className="home-business-heading" style={{ margin: '34px 0 0' }}><h2><UiLabel>{HOME_GALLERY_TITLE}</UiLabel></h2></div></div>{/* KINEO-HOME-REMODELA-2010 */}
        {/* KINEO-HOME-REMODELA-2010 — fundador 20/10: "no More Tools, eu quero extinguir esses cards"; os exemplos foram para a faixa de Clipes e para a galeria */}
        <HomeImageGallery />{/* KINEO-HOME-LIMPA-1410 */}
      </section>}{/* KINEO-HOME-MOSAICO-2910 — a galeria de imagens vai até o fim da vitrine contínua */}

      {/* KINEO-HOME-LIMPA-1410 — fundador 14/10 ("coisas velhas"): sairam daqui o bloco do kit de ferramentas (texto do
          grant + botão + 3 cards Video/Image/For businesses) e a seção de empresas. A oferta grátis segue dita no Pricing e no FAQ. */}

      {!homeZero && comoFunciona}

      {!homeZero && <section id="pricing">
        <div className="wrap">
          <div className="sec-h"><span className="sec-eyebrow"><UiLabel>Pricing</UiLabel></span><h2><UiLabel>{CARD_ENTRY_ONLY ? 'Simple pricing. Start with 7 days for $1.' : 'Simple pricing. Start free first.'}</UiLabel></h2><p><UiLabel>{ft(OFFER, `Every new account${GRANT_COUNTRY_CLAUSE} starts free with ${TRIAL_CREDITS_SHOWN} credits — ${TRIAL_FIRST_FILM_PHRASE}, no card.`, `${activeFreeFirstFilmOfferSentence(OFFER) ? `${activeFreeFirstFilmOfferSentence(OFFER)} ` : ''}Every new account${GRANT_COUNTRY_CLAUSE} starts free with ${TRIAL_CREDITS_SHOWN} credits — ${TRIAL_FIRST_FILM_PHRASE}, no card.`)}</UiLabel><UiLabel> Paid plans unlock clean MP4s.</UiLabel></p></div>
          <HomePricingCheckoutGroup isSignedIn={isSignedIn}>
          <div className="price">
            {/* Signed-in buyers go straight to Stripe. Signed-out buyers go to
                signup with the complete checkout destination encoded, which
                preserves tier + intro and prevents crawlers from calling the
                payment API just by following the public pricing links.

                FLUXO R23 — the client boundary enhances only the signed-in,
                ordinary same-tab click with useCheckoutLaunch. The href stays
                in the HTML for signed-out, modified-click and no-JS paths. */}
            <div className="plan">
              {/* KINEO-PRICING-V5-2026-08-17 (fundador): $4.90 morreu; Starter
                  e $9.90/60cr direto e o card fala em FILMES, nao em creditos. */}
              <div className="pt"><UiLabel>Best for starting out</UiLabel></div><div className="nm">Starter</div>
              {/* KINEO-REGIONAL-VITRINE-2026-08-19 — o checkout JA cobra
                  $4.99/₹399/R$24,90 na regiao value desde 04/08, mas a home
                  mostrava $9.90 chumbado pra Índia/Nigéria/etc (70 signups IN
                  em 14d, 17 checkouts, ZERO vendas). A vitrine agora fala o
                  preco da prateleira do visitante. */}
              <div className="pr"><LandingPlanPrice tier="starter" variant="big" /></div>
              <PlanStandardFilmCount tier="starter" />
              {/* KINEO-CARD-CHEIO-2026-08-25 (fundador, print do Higgsfield:
                  "ainda não tem os nano bananas, as fotos, os áudios") — o
                  card da home vira pilha de quantidades REAIS, tudo derivado
                  de TIER_CREDITS ÷ custo (lib/marketingPrice): reprice muda
                  os números sozinho. */}
              <MobileDetails label={<UiLabel>What’s included</UiLabel>}>{planIncludes.starter}</MobileDetails>
              <HomePricingCheckoutLink href={starterCheckoutHref} tier="starter"><LandingPlanPrice tier="starter" variant="cta" ctaLabel="Start" /></HomePricingCheckoutLink>
              <PlanFilmExample tier="starter" />
            </div>
            <div className="plan pop">
              {/* KINEO-PRICING-V5-2026-08-17 — $19.90/140cr: 7 filmes PRONTOS
                  vs InVideo Plus $25 sem motor premium nenhum. */}
              <div className="pt"><UiLabel>Most popular</UiLabel></div><div className="nm">Creator</div>
              <div className="pr"><LandingPlanPrice tier="basic" variant="big" welcomeFirstMonth={WELCOME20_SITE_OFFER_LIVE} /></div>
              {WELCOME20_SITE_OFFER_LIVE ? <div className="pr-then"><LandingPlanPrice tier="basic" variant="then" /></div> : null}
              <PlanStandardFilmCount tier="basic" />
              <MobileDetails label={<UiLabel>What’s included</UiLabel>}>{planIncludes.basic}</MobileDetails>
              <HomePricingCheckoutLink href={creatorCheckoutHref} tier="basic"><LandingPlanPrice tier="basic" variant="cta" ctaLabel="Go Creator" /></HomePricingCheckoutLink>
              <PlanFilmExample tier="basic" />
            </div>
            <div className="plan">
              {/* KINEO-PRICING-V5-2026-08-17 — $39.90/320cr: volume + Kling 3
                  todo mes + 2 Enhance HD gratis + storage ilimitado. 20% abaixo
                  do Higgsfield Plus ($49), entregando filme pronto. */}
              <div className="pt"><UiLabel>Best value per film</UiLabel></div><div className="nm"><UiLabel>Studio</UiLabel></div>
              <div className="pr"><LandingPlanPrice tier="pro" variant="big" welcomeFirstMonth={WELCOME20_SITE_OFFER_LIVE} /></div>
              {WELCOME20_SITE_OFFER_LIVE ? <div className="pr-then"><LandingPlanPrice tier="pro" variant="then" /></div> : null}
              <PlanStandardFilmCount tier="pro" />
              <MobileDetails label={<UiLabel>What’s included</UiLabel>}>{planIncludes.pro}</MobileDetails>
              <HomePricingCheckoutLink href={studioCheckoutHref} tier="pro"><LandingPlanPrice tier="pro" variant="cta" ctaLabel="Go Studio" /></HomePricingCheckoutLink>
              <PlanFilmExample tier="pro" />
            </div>
          </div>
          </HomePricingCheckoutGroup>
          {/* KINEO-CRO-2026-07-25 — payment-trust line to lower checkout anxiety. */}
          <p style={{ marginTop: 14, textAlign: 'center', fontSize: 12.5, letterSpacing: '.02em', color: 'var(--muted2)' }}><UiLabel>
            Secure checkout by Stripe&nbsp;·&nbsp;Cancel in one click&nbsp;·&nbsp;Credits refunded automatically if a render fails
          </UiLabel></p>
        </div>
      </section>}

      {!homeZero && perguntas}

      {/* KINEO-PAGINA-IGUAL-0411 — fundador 04/11: "queria deixar tudo igual". A barra fixa de quem não está logado saiu da home: 1 cadastro e 0 pagantes em 30 dias. */}
      {/* KINEO-LOGIN-MODAL-1410 — o modal de entrar/criar conta (abre pelos links marcados com data-auth-modal e por /?auth=…). */}
      <HomeAuthModal signedIn={isSignedIn} />
    </main>
    <Footer showStats={false} homeCompact showShortFilmGuide />
    </>
  )
}

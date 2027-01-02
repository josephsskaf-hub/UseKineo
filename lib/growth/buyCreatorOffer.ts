// KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — o botão de COMPRA DIRETA das páginas que o ChatGPT cita.
//
// POR QUÊ (fundador 12/10, "tudo sim"): 7 de 9 compradores novos chegaram pela busca do ChatGPT citando estas páginas e
// pagaram em menos de 1 h, sem testar. As páginas citadas (/ai-video-generator/seedance, /state-of-ai-shorts-2026,
// /text-to-video-shorts, /free-ai-shorts-generator, /free-ai-shorts/<nicho>, /gerador-de-shorts-gratis) não tinham um
// botão que levasse direto ao checkout: o melhor caso era "See plans" → /pricing → cartão → checkout. Agora a primeira dobra
// tem "Get Creator" apontando para /api/stripe/checkout?tier=basic&billing=monthly — o MESMO link que o /pricing usa, que:
//   · aplica o WELCOME20 sozinho no Creator mensal sem outro desconto (KINEO-CLARITY-WELCOME20-2026-10-12, 'auto_banner');
//   · aceita convidado sem login (KINEO-COMPRA-SEM-LOGIN-2026-10-06 + KINEO-CUPOM-CONVIDADO-2026-10-07).
// Cada página leva `intent_campaign` próprio (buy_creator_<página>), para o payment_success dizer de onde veio a venda.
//
// REGRA DA CASA: nada digitado. Preço de TIER_PRICES, créditos de TIER_CREDITS, custo do filme de
// creditCostForDuration('cinematic_ai', pago, 60) e o desconto de WELCOME20_PERCENT_OFF — e os 20% só aparecem com o
// MESMO interruptor que liga o automático no servidor (WELCOME20_SITE_OFFER_LIVE). Desligou lá, some aqui no mesmo deploy.
// Módulo puro (sem servidor): entra no componente 'use client' e no guardião.
import { TIER_PRICES, formatCheckoutMoney } from '@/lib/checkoutPricing'
import { monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
import { TIER_CREDITS, creditCostForDuration } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { WELCOME20_PERCENT_OFF, WELCOME20_SITE_OFFER_LIVE } from '@/lib/growth/publicPromoTruth'
import { engineLabelFor } from '@/lib/engineLabel'
import { nomePadrao0201 } from '@/lib/cinematic/motorPadrao0201'
import { GEMINI_NA_ESTEIRA_2511, GEMINI_OMNI_NOME_PUBLICO_2511 } from '@/lib/cinematic/geminiNaEsteiraChave2511'

export const BUY_CREATOR_VERSION = 'buy_creator_cta_v1' as const
export const BUY_CREATOR_PRICING_VERSION_0812 = 'buy_creator_pricing_0812_v1' as const

export type BotaoComprarPublico0812Modo = 'off' | 'internal' | 'public'

/**
 * KINEO-BOTAO-COMPRAR-0812 [CEO 08/12 08:27 · BOTAO-COMPRAR-DAS-PAGINAS-PUBLICAS-SIM-0812 · Faixa 3]:
 *   'off'      = comportamento de hoje idêntico (nasce desligada).
 *   'internal' = ativo apenas quando sinalizado para validação interna (visitante público fica no caminho 'off').
 *   'public'   = ativo para todo visitante das páginas públicas (leva a /pricing?intent_campaign=buy_creator_<página>,
 *                promove o teste grátis quando há caixa na dobra, sem motor antigo nem contagem fixa de 60 s).
 */
export const BOTAO_COMPRAR_PUBLICO_0812: BotaoComprarPublico0812Modo = 'off'

export function botaoComprarPublico0812Ativo(
  modo: BotaoComprarPublico0812Modo = BOTAO_COMPRAR_PUBLICO_0812,
  interno: boolean = false,
): boolean {
  if (modo === 'public') return true
  if (modo === 'internal') return interno === true
  return false
}

/** Rótulo público do motor real para o botão das páginas públicas (derivado das fontes únicas, sem H3). */
export function buyCreatorPublicEngineLabel(): string {
  const kling = engineLabelFor(null, 'kling4') ?? 'Kling 4.0'
  return GEMINI_NA_ESTEIRA_2511 === 'public'
    ? `${nomePadrao0201(GEMINI_OMNI_NOME_PUBLICO_2511)} & ${kling}`
    : kling
}

/** Destino da chave 08/12: página de planos com a campanha preservada (sem criar sessão Stripe fria sem conta). */
export function buyCreatorPricingHref(page: string): string {
  return `/pricing?intent_campaign=${encodeURIComponent(buyCreatorCampaign(page))}`
}

/** Duração do filme da promessa ("4 films of 60 s"). */
export const BUY_CREATOR_FILM_SECONDS = 60

/** Filmes de 60 s do Seedance 1.5 que o grant mensal do Creator compra. Piso 1: nunca "0 films". */
export function creatorSeedanceFilms(): number {
  const cost = creditCostForDuration('cinematic_ai', true, BUY_CREATOR_FILM_SECONDS)
  if (!Number.isFinite(cost) || cost < 1) return 1
  return Math.max(1, Math.floor(TIER_CREDITS.basic / cost))
}

/** A campanha vira `intent_campaign` (o checkout aceita só [A-Za-z0-9._~-]{1,100}; fora disso, descarta). */
export function buyCreatorCampaign(page: string): string {
  const clean = page.toLowerCase().replace(/[^a-z0-9._~-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80)
  return `buy_creator_${clean || 'page'}`
}

/** O link do checkout: Creator mensal, SEM ?promo= (o servidor aplica o WELCOME20 automático quando a oferta está viva). */
export function buyCreatorHref(
  page: string,
  modo: BotaoComprarPublico0812Modo = BOTAO_COMPRAR_PUBLICO_0812,
  interno: boolean = false,
): string {
  if (botaoComprarPublico0812Ativo(modo, interno)) {
    return buyCreatorPricingHref(page)
  }
  return `/api/stripe/checkout?tier=basic&billing=monthly&intent_campaign=${encodeURIComponent(buyCreatorCampaign(page))}`
}

export interface BuyCreatorPrice {
  /** "$19.90" — o preço cheio do mês. */
  full: string
  /** "$15.92" com a oferta viva; null com o interruptor desligado (só o preço cheio aparece). */
  firstMonth: string | null
  percentOff: number | null
}

/** `percentOff` = o 1º mês com desconto que o servidor confirmou para esta pessoa (useMetadeDeJaneiro); 0 = o preço de sempre. */
export function buyCreatorPrice(live: boolean = WELCOME20_SITE_OFFER_LIVE, percentOff = 0): BuyCreatorPrice {
  const fullMinor = TIER_PRICES.basic.usd
  if (percentOff > 0) return { full: formatCheckoutMoney('usd', fullMinor), firstMonth: formatCheckoutMoney('usd', monthlyFirstMonthMinor(fullMinor, percentOff)), percentOff }
  if (!live) return { full: formatCheckoutMoney('usd', fullMinor), firstMonth: null, percentOff: null }
  const firstMinor = Math.round((fullMinor * (100 - WELCOME20_PERCENT_OFF)) / 100)
  return {
    full: formatCheckoutMoney('usd', fullMinor),
    firstMonth: formatCheckoutMoney('usd', firstMinor),
    percentOff: WELCOME20_PERCENT_OFF,
  }
}

// KINEO-PAGINAS-LOTE1-2026-10-12 — 'es' para a porta /generador-de-videos-de-terror (mesmos números, só a língua muda).
export type BuyCreatorLang = 'en' | 'pt' | 'es'

export interface BuyCreatorCopy {
  button: string
  priceLine: string
  note: string
}

/** As frases do botão (en/pt/es), montadas dos números acima (chave 08/12 usa preços de TIER_PRICES e motor real). */
export function buyCreatorCopy(
  lang: BuyCreatorLang = 'en',
  live: boolean = WELCOME20_SITE_OFFER_LIVE,
  modo: BotaoComprarPublico0812Modo = BOTAO_COMPRAR_PUBLICO_0812,
  interno: boolean = false,
  page?: string,
): BuyCreatorCopy {
  if (botaoComprarPublico0812Ativo(modo, interno)) {
    const starterFull = formatCheckoutMoney('usd', TIER_PRICES.starter.usd)
    const creatorFull = formatCheckoutMoney('usd', TIER_PRICES.basic.usd)
    const engineLabel = buyCreatorPublicEngineLabel()
    if (lang === 'pt') {
      return {
        button: `Ver planos — a partir de ${starterFull}/mês`,
        priceLine: `Planos a partir de ${starterFull}/mês (${TIER_CREDITS.starter} créditos) · Creator ${creatorFull}/mês (${TIER_CREDITS.basic} créditos)`,
        note: `Exportação sem marca d’água em ${engineLabel}. Cancele quando quiser. Preço de referência em USD; no Brasil a cobrança normalmente é em reais.`,
      }
    }
    if (lang === 'es') {
      return {
        button: `Ver planes — desde ${starterFull}/mes`,
        priceLine: `Planes desde ${starterFull}/mes (${TIER_CREDITS.starter} créditos) · Creator ${creatorFull}/mes (${TIER_CREDITS.basic} créditos)`,
        note: `Exportación sin marca de agua en ${engineLabel}. Cancela cuando quieras. Precio de referencia en USD.`,
      }
    }
    return {
      button: `See plans — from ${starterFull}/mo`,
      priceLine: `Plans from ${starterFull}/month (${TIER_CREDITS.starter} credits) · Creator ${creatorFull}/month (${TIER_CREDITS.basic} credits)`,
      note: `Watermark-free MP4 exports on ${engineLabel}. Cancel anytime.`,
    }
  }
  const films = creatorSeedanceFilms()
  const price = buyCreatorPrice(live)
  const s = BUY_CREATOR_FILM_SECONDS
  if (lang === 'pt') {
    return {
      button: price.firstMonth
        ? `Assinar Creator — ${price.percentOff}% off no 1º mês · ${films} filmes de ${s} s`
        : `Assinar Creator · ${films} filmes de ${s} s`,
      priceLine: price.firstMonth
        ? `${price.firstMonth} no 1º mês, depois ${price.full}/mês`
        : `${price.full}/mês`,
      note: `${TIER_CREDITS.basic} créditos por mês = ${films} filmes de ${s} s no Standard, sem marca d’água. Preço de referência em USD; no Brasil a cobrança normalmente é em reais.`,
    }
  }
  if (lang === 'es') {
    return {
      button: price.firstMonth
        ? `Suscribirme a Creator — ${price.percentOff}% de descuento el 1er mes · ${films} videos de ${s} s`
        : `Suscribirme a Creator · ${films} videos de ${s} s`,
      priceLine: price.firstMonth
        ? `${price.firstMonth} el primer mes, después ${price.full}/mes`
        : `${price.full}/mes`,
      note: `${TIER_CREDITS.basic} créditos al mes = ${films} videos de ${s} s en Standard, sin marca de agua. Precio de referencia en USD.`,
    }
  }
  return {
    button: price.firstMonth
      ? `Get Creator — ${price.percentOff}% off your 1st month · ${films} films of ${s} s`
      : `Get Creator · ${films} films of ${s} s`,
    priceLine: price.firstMonth
      ? `${price.firstMonth} for the first month, then ${price.full}/month`
      : `${price.full}/month`,
    note: page === 'short_film'
      ? `${TIER_CREDITS.basic} credits a month. Paid films have no watermark. Check the cost for your engine in Film.`
      : `${TIER_CREDITS.basic} credits a month = ${films} watermark-free ${s}-second films on Standard.`,
  }
}

// ═══ KINEO-FUNIL2-0112 (2c) [dono 01/12 ~20:35: "Foco de funil #2 (pós-1º filme → pagante: subir de 3,2% para 6%+)"] ═══
// No /pricing, no máximo UMA oferta por visita. O WelcomeOfferModal (o convite de boas-vindas, 20 s depois de abrir) só pode
// abrir quando nenhuma outra oferta já está na tela: a faixa do parceiro, a faixa/cartão do WELCOME20, os 30% do 1º mês do
// mensal (relógio das 3 h), a oferta do anual (3 h ou Black Friday, que pinta o selo "Up to 50%" no seletor) e a Black Friday
// aberta. Sem a leitura do parceiro ainda, também não abre (falha fechada: era assim antes).
// Hoje o modal já está desligado por PROMO_CARDS_LIVE = false (lib/growth/promoCards.ts, desde 04/11): esta regra é a trava
// para o dia em que ele voltar — ele nunca mais disputa a tela com outra oferta.
// MÓDULO PURO: nada de React, rede ou relógio próprio (o relógio da Black Friday entra pelo chamador, de bf2026Open).
import { mrrFilmCapacity } from '@/lib/growth/mrrRevenueFollowthrough'
import { creditCostForDuration, type Quality } from '@/lib/credits/engineCost'
import { kling4PaidCredits } from '@/lib/kling4PaidPricing'
import { DOWNLOAD_UPSELL_CLEAN_CHECKOUT_PATH, DOWNLOAD_UPSELL_CLEAN_CREATOR_CHECKOUT_PATH, type CleanUpsellTier } from '@/lib/growth/downloadUpsell'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { FILM_COMPLETE_TARGET_SECONDS } from '@/lib/growth/filmComplete'

export interface PricingWelcomeModalInput {
  /** A leitura do link de parceiro já respondeu. */
  affiliateChecked: boolean
  /** A faixa do parceiro (50%) está na tela. */
  affiliateOffer: boolean
  /** WELCOME20 no cartão/faixa (PRICING_WELCOME20_ON_CARD): a própria oferta do modal já está na página. */
  welcome20OnCard: boolean
  /** Os 30% do 1º mês do mensal (relógio das 3 h do servidor) estão valendo para esta conta. */
  monthlyOfferLive: boolean
  /** A oferta do anual (3 h ou Black Friday) está valendo para esta conta: o seletor mostra "Up to 50%". */
  annualOfferLive: boolean
  /** As 3 h do Creator dentro da Black Friday (o segundo relógio do anual). */
  welcomeInBfLive: boolean
  /** A janela da Black Friday está aberta (o selo e a faixa da BF podem estar na tela). */
  bfOpen: boolean
}

export function pricingWelcomeModalAllowed(i: PricingWelcomeModalInput): boolean {
  if (!i.affiliateChecked) return false
  return !(i.affiliateOffer || i.welcome20OnCard || i.monthlyOfferLive || i.annualOfferLive || i.welcomeInBfLive || i.bfOpen)
}

// ═══ KINEO-FILTROS-2-3-0112 (Filtro 3) [dono 01/12 22:47, Mesa do Gemini: "confira se AnnualOfferCountdown e ExitIntentOffer podem aparecer ao mesmo
// tempo que outra oferta"] — podiam: (1) o relógio das 3 h (mensal 30% ou anual 50%) junto da faixa do parceiro ou da faixa do WELCOME20 no topo; (2) o
// cartão de resgate de US$ 2,90 (Offer290RescueCard, o único cartão de oferta que NÃO passa por PROMO_CARDS_LIVE) junto de qualquer relógio, faixa ou
// selo; (3) o aviso de saída (ExitIntentOffer) sem regra nenhuma de convivência (hoje calado por PROMO_CARDS_LIVE = false, como o modal). A MESMA regra
// do modal, estendida a eles, numa visita:
//   · a oferta PRINCIPAL (faixa do parceiro, faixa/cartão WELCOME20, os relógios das 3 h, a Black Friday) vence; os relógios cedem às faixas do topo;
//   · os EXTRAS (cartão de resgate, aviso de saída, modal de boas-vindas) só com nenhuma principal na tela e, uma vez que uma principal apareceu na
//     visita, nunca mais (ofertaPrincipalVista); só depois das duas leituras (parceiro e as 3 h) — falha fechada;
//   · entre os extras, um por vez: o cartão de resgate (o servidor já disse que a pessoa voltou do checkout) vem antes; aviso de saída e modal só com
//     a leitura do cartão feita e negativa, e o primeiro que abrir cala o outro.
// Os preços dos cartões não mudam aqui: eles seguem o que o checkout cobra (a regra é sobre o que pula na tela).
export interface PricingOfertaUnicaInput extends PricingWelcomeModalInput {
  /** A leitura das ofertas das 3 h (/api/offers/annual-welcome) já respondeu (ou falhou). */
  welcomeOffersChecked: boolean
  /** Uma oferta principal já esteve na tela nesta visita (fica true). */
  ofertaPrincipalVista: boolean
  /** O cartão de resgate leu o servidor: true = está na tela, false = não é para esta pessoa, null = ainda não leu (ou nem montou). */
  rescueCardShown: boolean | null
  /** O pop-up de oferta que já abriu nesta visita, se algum. */
  popupShown: 'exit_intent' | 'welcome_modal' | null
}
export interface PricingOfertaUnica {
  /** Os relógios das 3 h (mensal e anual) podem aparecer: nenhuma faixa de oferta no topo. */
  countdown: boolean
  /** O cartão de resgate de US$ 2,90 pode montar. */
  rescueCard: boolean
  /** O aviso de saída pode abrir. */
  exitIntent: boolean
  /** O modal de boas-vindas pode montar. */
  welcomeModal: boolean
}
/** Há oferta principal na tela agora. */
export function pricingOfertaPrincipalNaTela(i: PricingWelcomeModalInput): boolean {
  return !pricingWelcomeModalAllowed({ ...i, affiliateChecked: true }) // a MESMA lista do modal (KINEO-FUNIL2-0112 2c): uma fonte só
}
export function pricingOfertaUnica0112(i: PricingOfertaUnicaInput): PricingOfertaUnica {
  const extras = i.affiliateChecked && i.welcomeOffersChecked && !i.ofertaPrincipalVista && !pricingOfertaPrincipalNaTela(i)
  const popup = extras && i.rescueCardShown === false
  return {
    countdown: !(i.affiliateOffer || i.welcome20OnCard),
    rescueCard: extras,
    exitIntent: popup && i.popupShown !== 'welcome_modal',
    welcomeModal: popup && i.popupShown !== 'exit_intent' && pricingWelcomeModalAllowed(i),
  }
}

// KINEO-FUNIL2-0112 (3) — a linha DENTRO do botão do Starter: quantos filmes iguais ao grátis (Seedance, mesma duração) os créditos do
// Starter pagam. v2 [revisão 01/12]: a versão completa sai DESSES créditos (a linha de baixo diz "uses 21 of its 40"), então a frase
// separa o mês da compra (a versão completa + o que sobra) dos meses seguintes (créditos cheios). Todo número vem do código:
// TIER_CREDITS.starter, creditCostForDuration (a versão completa, FILM_COMPLETE_TARGET_SECONDS) e mrrFilmCapacity (o filme grátis).
// Só en/pt/es (as outras 13 línguas seguem com a linha de créditos de sempre). Sem duração do filme grátis, sem número.
export function filmReadyStarterFilmsLine(language: unknown, freeFilmSeconds: number | null | undefined, regra: RegraDoCredito = 'filme'): string | null {
  if (typeof freeFilmSeconds !== 'number' || !Number.isFinite(freeFilmSeconds) || freeFilmSeconds <= 0) return null
  const cap = mrrFilmCapacity('starter', 'cinematic_ai', freeFilmSeconds, regra)
  const n = cap?.films ?? 0
  const completa = creditCostForDuration('cinematic_ai', true, FILM_COMPLETE_TARGET_SECONDS, regra)
  const sobra = creditosDoPlano('starter', regra) - completa
  if (!cap || !(n >= 1) || !(completa > 0) || sobra < 0) return null
  const k = Math.floor(sobra / cap.cost)
  const lang = String(language ?? 'en').slice(0, 2)
  if (lang === 'pt') return k >= 1
    ? `Starter: esta versão completa + ${k} ${k === 1 ? 'filme' : 'filmes'} como o seu grátis neste mês; depois, ${n} por mês`
    : `Starter: esta versão completa neste mês; depois, ${n} ${n === 1 ? 'filme' : 'filmes'} como o seu grátis por mês`
  if (lang === 'es') return k >= 1
    ? `Starter: esta versión completa + ${k} ${k === 1 ? 'película' : 'películas'} como la gratis este mes; después, ${n} al mes`
    : `Starter: esta versión completa este mes; después, ${n} ${n === 1 ? 'película' : 'películas'} como la gratis al mes`
  if (lang === 'en') return k >= 1
    ? `Starter: this full version + ${k} more ${k === 1 ? 'film' : 'films'} like your free one this month, then ${n} a month`
    : `Starter: this full version this month, then ${n} ${n === 1 ? 'film' : 'films'} like your free one a month`
  return null
}

// ── KINEO-FUNIL2-0112 v2 (fica aqui e não em downloadUpsell.ts, que não importa nada: o guardião test-download-oferta-2810 a roda sozinha) [revisão independente 01/12: VOLTA — "Kling 4 promete filme que o Starter não paga"] ──────────────
// O custo do filme IGUAL a este, do jeito que o SERVIDOR cobra. O Kling 4 (cinematic_hollywood) pago custa kling4PaidCredits
// (15 s = 45) só quando a disponibilidade lida diz paidLive; creditCostForDuration lê KLING4_PAID_LIVE, que não é NEXT_PUBLIC e no
// navegador vale sempre falso (daria 38 e "1 film" num Starter de 40). Por isso o Kling 4 entra pela MESMA conta da tela do pedido
// (GenerateClient, custo por motor): paidLive → kling4PaidCredits; disponibilidade não lida (null) → sem número. A promoção de 0
// crédito do assinante não entra: ela é do plano, não do filme que esta conta grátis faria depois de assinar.
export interface CleanUpsellOffer {
  /** O plano do link: o Starter (entrada); o Creator só quando o Starter não paga NENHUM filme igual e o Creator paga. */
  tier: CleanUpsellTier
  /** Quantos filmes iguais a este o plano do link paga por mês; null = sem número confiável (não promete nada). */
  films: number | null
  href: string
}

/** Custo, em créditos de assinante, de um filme igual a este; null = não dá para afirmar (motor/duração/disponibilidade). */
export function cleanUpsellFilmCost(input: { quality: Quality; seconds: number | null; kling4PaidLive: boolean | null; regra?: RegraDoCredito }): number | null {
  const s = input.seconds
  if (typeof s !== 'number' || !Number.isFinite(s) || s <= 0) return null
  if (input.quality === 'cinematic_hollywood') {
    if (input.kling4PaidLive === null) return null
    if (input.kling4PaidLive) return s === 15 || s === 30 || s === 60 ? kling4PaidCredits(s) : null
  }
  const cost = creditCostForDuration(input.quality, true, s, input.regra)
  return Number.isFinite(cost) && cost > 0 ? cost : null
}

/**
 * A oferta do cartão limpo (a escolha mais honesta, revisão 01/12): Starter com o número quando ele paga ≥ 1 filme igual; se o
 * Starter paga 0 e o Creator paga ≥ 1, o link vai ao Creator com o número DELE (vender o Starter "para o próximo filme igual" seria
 * vender o que ele não compra); custo desconhecido, ou nem o Creator paga, → Starter SEM número (nenhum filme igual prometido).
 */
/** Use the actual debit when available, otherwise the existing cost for the measured configuration. */
export function trialCanAffordAnotherCleanFilm(
  balance: number | null, cost: number | null,
): boolean | null {
  if (typeof balance !== 'number' || !Number.isFinite(balance) || balance < 0 ||
      typeof cost !== 'number' || !Number.isFinite(cost) || cost <= 0) return null
  return balance >= cost
}

/** Only delivered engine codes known to produce clean files qualify for the passive Library offer. */
export function cleanLibraryFilmQuality(engine: unknown, quality: unknown): Quality | null {
  if (typeof quality !== 'string' || !quality.startsWith('cinematic_')) return null
  switch (engine) {
    // A Standard request can be delivered by Kling 4 as a fallback at Standard cost.
    case 'kling4': return quality === 'cinematic_ai' ? 'cinematic_ai' : 'cinematic_hollywood'
    case 'h3_max_turbo': return quality === 'cinematic_ai' ? 'cinematic_ai' : 'cinematic_h3max'
    case 'h3_max_reference':
    case 'h3_max': return 'cinematic_h3max'
    case 'h3': return 'cinematic_h3'
    case 'omni':
    case 'gemini_omni_flash': return quality === 'cinematic_ai' ? 'cinematic_ai' : 'cinematic_omni'
    case 's25': return 'cinematic_s25'
    default: return null
  }
}

export function cleanUpsellOffer(input: { quality: Quality; seconds: number | null; kling4PaidLive: boolean | null; regra?: RegraDoCredito }): CleanUpsellOffer {
  const cost = cleanUpsellFilmCost(input)
  const cabe = (tier: 'starter' | 'basic') => (cost ? Math.floor(creditosDoPlano(tier, input.regra ?? 'filme') / cost) : 0) // KINEO-CREDITO-POR-SEGUNDO-2612
  const starter = cabe('starter')
  const creator = cabe('basic')
  if (cost && starter < 1 && creator >= 1) return { tier: 'basic', films: creator, href: DOWNLOAD_UPSELL_CLEAN_CREATOR_CHECKOUT_PATH }
  return { tier: 'starter', films: cost && starter >= 1 ? starter : null, href: DOWNLOAD_UPSELL_CLEAN_CHECKOUT_PATH }
}

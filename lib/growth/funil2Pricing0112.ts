// ═══ KINEO-FUNIL2-0112 (2c) [dono 01/12 ~20:35: "Foco de funil #2 (pós-1º filme → pagante: subir de 3,2% para 6%+)"] ═══
// No /pricing, no máximo UMA oferta por visita. O WelcomeOfferModal (o convite de boas-vindas, 20 s depois de abrir) só pode
// abrir quando nenhuma outra oferta já está na tela: a faixa do parceiro, a faixa/cartão do WELCOME20, os 30% do 1º mês do
// mensal (relógio das 3 h), a oferta do anual (3 h ou Black Friday, que pinta o selo "Up to 50%" no seletor) e a Black Friday
// aberta. Sem a leitura do parceiro ainda, também não abre (falha fechada: era assim antes).
// Hoje o modal já está desligado por PROMO_CARDS_LIVE = false (lib/growth/promoCards.ts, desde 04/11): esta regra é a trava
// para o dia em que ele voltar — ele nunca mais disputa a tela com outra oferta.
// MÓDULO PURO: nada de React, rede ou relógio próprio (o relógio da Black Friday entra pelo chamador, de bf2026Open).
import { mrrFilmCapacity } from '@/lib/growth/mrrRevenueFollowthrough'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { TIER_CREDITS } from '@/lib/checkoutPricing'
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

// KINEO-FUNIL2-0112 (3) — a linha DENTRO do botão do Starter: quantos filmes iguais ao grátis (Seedance, mesma duração) os créditos do
// Starter pagam. v2 [revisão 01/12]: a versão completa sai DESSES créditos (a linha de baixo diz "uses 21 of its 40"), então a frase
// separa o mês da compra (a versão completa + o que sobra) dos meses seguintes (créditos cheios). Todo número vem do código:
// TIER_CREDITS.starter, creditCostForDuration (a versão completa, FILM_COMPLETE_TARGET_SECONDS) e mrrFilmCapacity (o filme grátis).
// Só en/pt/es (as outras 13 línguas seguem com a linha de créditos de sempre). Sem duração do filme grátis, sem número.
export function filmReadyStarterFilmsLine(language: unknown, freeFilmSeconds: number | null | undefined): string | null {
  if (typeof freeFilmSeconds !== 'number' || !Number.isFinite(freeFilmSeconds) || freeFilmSeconds <= 0) return null
  const cap = mrrFilmCapacity('starter', 'cinematic_ai', freeFilmSeconds)
  const n = cap?.films ?? 0
  const completa = creditCostForDuration('cinematic_ai', true, FILM_COMPLETE_TARGET_SECONDS)
  const sobra = TIER_CREDITS.starter - completa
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

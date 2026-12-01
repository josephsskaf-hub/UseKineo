// ═══ KINEO-FUNIL2-0112 (2c) [dono 01/12 ~20:35: "Foco de funil #2 (pós-1º filme → pagante: subir de 3,2% para 6%+)"] ═══
// No /pricing, no máximo UMA oferta por visita. O WelcomeOfferModal (o convite de boas-vindas, 20 s depois de abrir) só pode
// abrir quando nenhuma outra oferta já está na tela: a faixa do parceiro, a faixa/cartão do WELCOME20, os 30% do 1º mês do
// mensal (relógio das 3 h), a oferta do anual (3 h ou Black Friday, que pinta o selo "Up to 50%" no seletor) e a Black Friday
// aberta. Sem a leitura do parceiro ainda, também não abre (falha fechada: era assim antes).
// Hoje o modal já está desligado por PROMO_CARDS_LIVE = false (lib/growth/promoCards.ts, desde 04/11): esta regra é a trava
// para o dia em que ele voltar — ele nunca mais disputa a tela com outra oferta.
// MÓDULO PURO: nada de React, rede ou relógio próprio (o relógio da Black Friday entra pelo chamador, de bf2026Open).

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

// KINEO-CREDITO-VITRINE-2612 — os números do crédito no texto público, pela regra de quem chega agora.
//
// São os MESMOS nomes que as páginas importavam das tabelas (engineCost, checkoutPricing, marketingPrice, freeTierOffer, entryPolicy), presos a
// REGRA_DA_VITRINE. Antes da virada cada um vale exatamente o que vale na tabela; depois dela, o que a pessoa paga e leva se chegar agora.
//   Texto público, resposta citada e o plano à venda num e-mail importam daqui.
//   Quem cobra ou concede fica na tabela, com a regra da conta ou da assinatura. O que fala do saldo de UMA conta usa a regra dela
//   (lib/credits/regraDaConta2701.ts no servidor, regraNaTela2701.ts na tela).
// O que não muda com a regra (preço em dólar, nome, duração) continua vindo da fonte dele.
import type { CheckoutTier } from '@/lib/checkoutPricing'
import { creditCostFor as custoFixo, creditCostForDuration as custoPorDuracao, DURATION_REFERENCE_SECONDS, type Quality } from '@/lib/credits/engineCost'
import { REGRA_DA_VITRINE } from '@/lib/credits/regraDaVitrine2612'
import { creditosDosPlanos, VIRADA_DO_CREDITO_2701_MS, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import * as entrada from '@/lib/entryPolicy'
import * as oferta from '@/lib/freeTierOffer'
import * as preco from '@/lib/marketingPrice'

export { REGRA_DA_VITRINE }
const regra = REGRA_DA_VITRINE

/** O dia em que os números novos passam a valer (ISO), lido da própria virada: 2027-01-01. */
export const DIA_DA_VIRADA = new Date(VIRADA_DO_CREDITO_2701_MS).toISOString().slice(0, 10)
/** A data ao lado de um preço nosso no texto: a da última leitura da página (ISO) ou, com os números novos, o dia em que eles passaram a valer, se for depois. */
export const dataDoPreco = (lidaEm: string, daRegra: RegraDoCredito = regra): string => (daRegra === 'segundo' && lidaEm < DIA_DA_VIRADA ? DIA_DA_VIRADA : lidaEm)
/** Uma data ISO por extenso: "November 5, 2026" · "5 de novembro de 2026". */
export const dataPorExtenso = (iso: string, lingua: 'en-US' | 'pt-BR' | 'es' | 'fr' | 'de' = 'en-US'): string =>
  new Intl.DateTimeFormat(lingua, { timeZone: 'UTC', dateStyle: 'long' }).format(new Date(`${iso}T12:00:00Z`))

const CREDITOS_DESDE = {
  en: ['Kineo credits since', 'en-US'], pt: ['créditos da Kineo desde', 'pt-BR'], es: ['créditos de Kineo desde el', 'es'], fr: ['crédits Kineo depuis le', 'fr'], de: ['Kineo-Credits seit', 'de'],
} as const
/**
 * O que acompanha uma data de leitura anterior à virada ("Reviewed …", "sources checked …") numa página com os nossos números. A data lida fica como está, porque
 * ninguém releu o rival nem a página, e os nossos créditos dizem a deles. Vazio na regra de hoje, e some sozinho quando a página é relida depois da virada.
 */
export function creditosDesde(lidaEm: string, lingua: keyof typeof CREDITOS_DESDE | 'iso' = 'en'): string {
  if (dataDoPreco(lidaEm) === lidaEm) return ''
  const [frase, local] = CREDITOS_DESDE[lingua === 'iso' ? 'en' : lingua]
  return ` · ${frase} ${lingua === 'iso' ? DIA_DA_VIRADA : dataPorExtenso(DIA_DA_VIRADA, local)}`
}
/** O mesmo dentro de uma frase corrida: "; Kineo credit terms in effect since January 1, 2027". */
export const termosDesde = (lidaEm: string): string => (creditosDesde(lidaEm) ? `; Kineo credit terms in effect since ${dataPorExtenso(DIA_DA_VIRADA)}` : '')
/** A ressalva que anda junto dos números novos onde um assistente lê (llms.txt, /api/facts e o conector). */
export const QUEM_JA_ASSINAVA = 'existing subscribers keep the monthly credits and film costs they signed up with'

// ── o preço de um filme (lib/credits/engineCost.ts) ──
export function creditCostForDuration(quality: Quality, isPaidUser: boolean, seconds: number): number {
  return custoPorDuracao(quality, isPaidUser, seconds, regra)
}
/** O preço de tabela do motor. Para o Standard ele é o do filme de 60 s. */
export function creditCostFor(quality: Quality, isPaidUser = false): number {
  return quality === 'cinematic_ai' && regra === 'segundo' ? custoPorDuracao(quality, isPaidUser, DURATION_REFERENCE_SECONDS, regra) : custoFixo(quality, isPaidUser)
}

// ── os planos (lib/checkoutPricing.ts e lib/marketingPrice.ts) ──
export const TIER_CREDITS = creditosDosPlanos(regra)
export const STARTER_CREDITS: number = TIER_CREDITS.starter
export const CREATOR_CREDITS: number = TIER_CREDITS.basic
export const STUDIO_CREDITS: number = TIER_CREDITS.pro
export const SEEDANCE_SHORT_FILM_CREDITS: number = custoPorDuracao('cinematic_ai', true, preco.SEEDANCE_SHORT_FILM_SECONDS, regra)
export const creditsPerReferenceVideo = (quality: Quality): number => preco.creditsPerReferenceVideo(quality, regra)
export const videosForCredits = (credits: number, quality: Quality): number => preco.videosForCredits(credits, quality, regra)
export const videosPerMonth = (tier: CheckoutTier, quality: Quality): number => preco.videosPerMonth(tier, quality, regra)
export const costPerFilmUsd = (tier: CheckoutTier, quality?: Quality): number => preco.costPerFilmUsd(tier, quality, regra)
export const planCreditSpendUsd = (tier: CheckoutTier, credits: number): number => preco.planCreditSpendUsd(tier, credits, regra)
export const filmsAndScenes = (tier: CheckoutTier, quality?: Quality): string => preco.filmsAndScenes(tier, quality, regra)

// ── a conta grátis (lib/freeTierOffer.ts e lib/entryPolicy.ts): o filme grátis é o mesmo, muda o número de créditos que o paga ──
export const TRIAL_GRANT_CREDITS_COPY: number = oferta.creditosDaContaNova(regra)
export const TRIAL_CREDITS_SHOWN: number = entrada.CARD_ENTRY_ONLY ? oferta.TRIAL_CREDITS_SHOWN : TRIAL_GRANT_CREDITS_COPY
export const TRIAL_FREE_FILM_CREDITS: number = custoPorDuracao('cinematic_ai', true, oferta.TRIAL_FREE_FILM_SECONDS, regra)
/** Quantos filmes de `custo` créditos o crédito da conta nova cobre. 0 = nenhum. */
export function trialFilmsForEngine(custo: number): number {
  return Number.isFinite(custo) && custo > 0 ? Math.floor(TRIAL_CREDITS_SHOWN / custo) : 0
}
export const TRIAL_SEEDANCE15_FILMS: number = trialFilmsForEngine(TRIAL_FREE_FILM_CREDITS)
export const getFreeTierOffer = (): oferta.FreeTierOffer => oferta.ofertaNaRegra(oferta.getFreeTierOffer(), regra)

export const FREE_ENTRY_CREDITS: number = TRIAL_GRANT_CREDITS_COPY
type FraseDaEntrada = { [nome in keyof typeof entrada.CARD_ENTRY_COPY]: string }
export const CARD_ENTRY_COPY: FraseDaEntrada = entrada.CARD_ENTRY_ONLY || regra !== 'segundo' ? entrada.CARD_ENTRY_COPY
  : Object.fromEntries(Object.entries(entrada.CARD_ENTRY_COPY).map(([nome, frase]) => [nome, frase.replaceAll(`${entrada.FREE_ENTRY_CREDITS} credits`, `${FREE_ENTRY_CREDITS} credits`)])) as FraseDaEntrada

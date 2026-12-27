// ═══════════════════════════════════════════════════════════════════════════
// KINEO-PRICING-V6-2026-08-19 — O PREÇO ESCRITO NAS PÁGINAS DE SEO.
// ═══════════════════════════════════════════════════════════════════════════
// POR QUE ESTE ARQUIVO EXISTE (e por que não é "mais uma indireção"):
//
// O checkout já tinha fonte única desde a V3 (lib/checkoutPricing.ts). As ~25
// páginas de marketing/SEO, não: cada uma escrevia "$9.90" à mão, dentro de
// literais de string, dezenas de vezes por arquivo. O resultado é o que se
// mediu em 19/08 — a Stripe cobrando o preço novo enquanto /alternatives,
// /vs, /pricing (metadata) e mais vinte páginas continuavam publicando o
// velho. Não é descuido de ninguém: é o que sempre acontece quando o número
// mora em 200 lugares e a lista desses lugares não existe em canto nenhum.
//
// A alternativa era repetir estas mesmas três linhas em cada página. Isso
// resolve o preço de HOJE e recria o problema no próximo reprice, porque
// voltam a ser 20 arquivos para lembrar. Aqui é UM import por página e um
// grep (`from '@/lib/marketingPrice'`) que lista a superfície inteira.
//
// NADA AQUI É UM NÚMERO. Tudo deriva de TIER_PRICES/TIER_CREDITS — as mesmas
// constantes que a rota da Stripe usa para cobrar. Um reprice em
// checkoutPricing.ts chega nestas páginas sem que ninguém precise abri-las.
import {
  CURRENCY_DISPLAY,
  TIER_PRICES,
  TIER_CREDITS,
  resolveCheckoutCurrency,
  type CheckoutTier,
} from '@/lib/checkoutPricing'
import { creditCostForDuration, type Quality } from '@/lib/credits/engineCost'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

/** "7" / "15" / "29" — dólares inteiros, sem centavos zerados. A escada da V6
 *  é redonda de propósito, e a copy de marketing lê melhor como "$7/mo" do que
 *  como "$7.00/mo". Se um dia um tier voltar a ter centavos, eles aparecem
 *  sozinhos (o toFixed(2) só entra quando há centavo de verdade). */
function usdLabel(tier: CheckoutTier): string {
  const cents = TIER_PRICES[tier].usd
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2)
}

/** "7" — só o número, sem cifrão. Existe para as páginas em espanhol e
 *  português, onde a moeda se escreve "US$ 7" e não "$7". */
export const STARTER_USD_AMOUNT = usdLabel('starter')

export const STARTER_PRICE = `$${usdLabel('starter')}`
export const CREATOR_PRICE = `$${usdLabel('basic')}`
export const STUDIO_PRICE = `$${usdLabel('pro')}`

export const STARTER_MO = `${STARTER_PRICE}/mo`
export const STARTER_MONTH = `${STARTER_PRICE}/month`
export const CREATOR_MO = `${CREATOR_PRICE}/mo`
export const CREATOR_MONTH = `${CREATOR_PRICE}/month`
export const STUDIO_MO = `${STUDIO_PRICE}/mo`
export const STUDIO_MONTH = `${STUDIO_PRICE}/month`

/** Créditos mensais de cada plano — mesma fonte que o webhook credita. */
export const STARTER_CREDITS = TIER_CREDITS.starter
export const CREATOR_CREDITS = TIER_CREDITS.basic
export const STUDIO_CREDITS = TIER_CREDITS.pro

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-PRICING-V6-2026-08-19 — QUANTOS FILMES O PLANO REALMENTE FAZ.
// ═══════════════════════════════════════════════════════════════════════════
// Este bloco nasceu de uma PROMESSA QUEBRADA, não de vontade de abstrair.
//
// Cinco superfícies de produto prometiam, com estas palavras, "1 Hollywood
// film every month — included" no Creator: o grid do /generate, a caixa de
// 0 créditos, o modal de exit-intent, o e-mail de abandono e o de free-upsell.
// A frase nasceu verdadeira na V3B (Creator = 150 créditos, Hollywood = 150).
// Na V6 o Creator tem 90 e o Hollywood continua custando 150 — a promessa
// virou aritmeticamente impossível, e ninguém percebeu porque o "150" da
// esquerda e o "150" da direita moravam em arquivos diferentes.
//
// A lição é a mesma do preço: quantidade de vídeo é uma DIVISÃO entre duas
// constantes que mudam em commits separados (grant do plano × custo do motor).
// Escrever o resultado à mão é assinar um cheque contra um saldo que outra
// pessoa pode gastar. Aqui a divisão é feita na hora, das duas fontes reais.
//
// `isPaidUser = true` porque toda frase deste arquivo descreve o que um
// ASSINANTE recebe — no plano gratuito o Fast custa 0 e a conta daria ∞.

/**
 * Toda promessa de quantidade usa um filme de 60 segundos. É a mesma duração
 * de referência do biller; mantê-la explícita impede que uma tela conte o
 * preço-base enquanto outra conta 35s ou 90s sem dizer.
 */
export const MARKETING_REFERENCE_SECONDS = 60

/** Custo que o servidor cobra por um vídeo de referência de 60s. */
// KINEO-CREDITO-POR-SEGUNDO-2612 — `regra` nas contas daqui para baixo: a de quem está olhando (lib/credits/regraNaTela2701.ts). Sem ela, a conta de hoje.
export function creditsPerReferenceVideo(quality: Quality, regra?: RegraDoCredito): number {
  return creditCostForDuration(quality, true, MARKETING_REFERENCE_SECONDS, regra)
}

/** Quantos vídeos de 60s de `quality` cabem em qualquer saldo. */
export function videosForCredits(credits: number, quality: Quality, regra?: RegraDoCredito): number {
  const cost = creditsPerReferenceVideo(quality, regra)
  return cost > 0 ? Math.floor(Math.max(0, credits) / cost) : 0
}

/** Quantos vídeos de 60s de `quality` cabem no grant mensal de `tier`. */
export function videosPerMonth(tier: CheckoutTier, quality: Quality, regra: RegraDoCredito = 'filme'): number {
  return videosForCredits(creditosDoPlano(tier, regra), quality, regra)
}

/** Valor proporcional, em USD, de um gasto de créditos dentro de um plano. */
export function planCreditSpendUsd(tier: CheckoutTier, credits: number, regra: RegraDoCredito = 'filme'): number {
  const grant = creditosDoPlano(tier, regra)
  return grant > 0 ? (TIER_PRICES[tier].usd / 100) * (Math.max(0, credits) / grant) : 0
}

/** "$1.67" — valor proporcional pronto para copy, sempre com centavos. */
export function formatUsd(value: number): string {
  return `$${value.toFixed(2)}`
}

/** Rótulo com singular/plural seguro para copy derivada. */
export function formatResultCount(
  count: number,
  singular: string,
  plural = `${singular}s`,
): string {
  return `${count} ${count === 1 ? singular : plural}`
}

/**
 * Traduz um saldo em um mix honesto: primeiro compra o motor principal e usa
 * apenas o restante que realmente sobrou no motor secundário.
 */
export function videoMixForCredits(
  credits: number,
  primary: Quality,
  secondary: Quality = 'fast',
): { primary: number; secondary: number; remainingCredits: number } {
  const safeCredits = Math.max(0, Math.floor(credits))
  const primaryCost = creditsPerReferenceVideo(primary)
  const primaryCount = primaryCost > 0 ? Math.floor(safeCredits / primaryCost) : 0
  const afterPrimary = safeCredits - primaryCount * primaryCost
  const secondaryCost = creditsPerReferenceVideo(secondary)
  const secondaryCount = secondaryCost > 0 ? Math.floor(afterPrimary / secondaryCost) : 0
  return {
    primary: primaryCount,
    secondary: secondaryCount,
    remainingCredits: afterPrimary - secondaryCount * secondaryCost,
  }
}

/** Segundos do filme curto do Seedance 1.5 (espelho de lib/durationByEngine SEEDANCE_SHORT_SECONDS; o guardião confere). */
export const SEEDANCE_SHORT_FILM_SECONDS = 15
/** Custo do filme curto do Seedance 1.5 — o filme mais barato que uma conta nova consegue fazer (9 cr desde KINEO-SEEDANCE-35CR-2026-10-04; era 7). Derivado. */
export const SEEDANCE_SHORT_FILM_CREDITS = creditCostForDuration('cinematic_ai', true, SEEDANCE_SHORT_FILM_SECONDS)

/** Copy de packs/top-ups: omite motores que o saldo não compra. */
// KINEO-FILME-GRATIS-15S-2026-09-29 — o resto do saldo deixou de ser contado em "Kineo 1 video": o Kineo 1 saiu da
// vitrine (KINEO1_PUBLIC=false) e quem compra top-up sem legado não o vê. O resto agora é contado no Seedance 1.5 de
// 15 s, com o custo que o servidor cobra (creditCostForDuration). Os créditos vendidos não mudam — só o exemplo.
export function describeSeedanceMix(credits: number, filmName = 'Seedance film', regra?: RegraDoCredito): string {
  const safe = Math.max(0, Math.floor(credits))
  const longCost = creditsPerReferenceVideo('cinematic_ai', regra)
  const shortCost = creditCostForDuration('cinematic_ai', true, SEEDANCE_SHORT_FILM_SECONDS, regra)
  const long = longCost > 0 ? Math.floor(safe / longCost) : 0
  const short = shortCost > 0 ? Math.floor((safe - long * longCost) / shortCost) : 0
  const shortNoun = `${SEEDANCE_SHORT_FILM_SECONDS}-second ${filmName}`
  const parts: string[] = []
  if (long > 0) parts.push(formatResultCount(long, filmName))
  if (short > 0) parts.push(formatResultCount(short, shortNoun))
  return parts.length > 0 ? parts.join(' plus ') : formatResultCount(0, shortNoun)
}

/** Seedance — o motor de IA de entrada. Quantidades sempre derivadas. */
export const STARTER_AI_FILMS = videosPerMonth('starter', 'cinematic_ai')
export const CREATOR_AI_FILMS = videosPerMonth('basic', 'cinematic_ai')
export const STUDIO_AI_FILMS = videosPerMonth('pro', 'cinematic_ai')

/** Kling 2.5 (75 cr desde KINEO-PRECOS-CLIPES-KLING25-1610; era 60 desde KINEO-KLING25-60CR-2026-09-29, e 50 antes) — o cinematográfico.
 *  Com TIER_CREDITS 60/150/300: Starter 0 · Creator 2 · Studio 4 (a 60 cr eram 1/2/5). Derivado, nunca digitado. */
export const CREATOR_CINEMATIC_FILMS = videosPerMonth('basic', 'cinematic_kling')
export const STUDIO_CINEMATIC_FILMS = videosPerMonth('pro', 'cinematic_kling')

/** Kling 3 / "Hollywood" (150 cr) — o filme caro. Studio 1; Creator ZERO.
 *  Toda copy que quiser vender o filme Hollywood tem de checar isto antes,
 *  em vez de repetir a frase de 2026-07-10. */
export const STUDIO_HOLLYWOOD_FILMS = videosPerMonth('pro', 'cinematic_hollywood')
export const CREATOR_HOLLYWOOD_FILMS = videosPerMonth('basic', 'cinematic_hollywood')

/** true = o plano fecha pelo menos um filme Hollywood no mês. */
export function fitsHollywood(tier: CheckoutTier): boolean {
  return videosPerMonth(tier, 'cinematic_hollywood') >= 1
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-CLIPES-2026-08-19 — CONTAR CENAS TAMBÉM, NÃO SÓ FILMES.
// ═══════════════════════════════════════════════════════════════════════════
// Descoberto conferindo a página de preços do Higgsfield ao vivo. O plano topo
// deles ($99/mês anual) anuncia "~133 Seedance 2.0 videos"; o Plus ($39) anuncia
// "~44". O nosso Studio anuncia filmes PRONTOS, e a quantidade agora vem da
// mesma régua de 60s que a cobrança usa.
//
// Os dois números são verdadeiros e medem coisas DIFERENTES: o deles é CLIPE
// (o Higgsfield é gerador de clipe com controle de câmera — quem escreve,
// narra, legenda e monta é o cliente); o nosso é FILME PRONTO de 60s+, com
// roteiro, narração, legenda karaokê e trilha.
//
// Na mesma unidade a nossa posição é boa: um filme de 65s precisa de ~8 cenas,
// então os 44 clipes do Plus deles são ~5 filmes de matéria-prima por $39,
// contra 7 filmes Seedance PRONTOS por $29 no nosso Studio hoje. A gente ainda
// escreve, narra, legenda e monta o resultado.
//
// O PROBLEMA NUNCA FOI O PLANO, FOI A UNIDADE DE MEDIDA. "133 vídeos" ao lado
// de "9 filmes" parece 14× maior mesmo não sendo, e o cliente que não conhece
// a diferença conclui que somos caros e mesquinhos — exatamente a percepção
// que o fundador já fechou como o vazamento do checkout. A gente estava se
// subvendendo por honestidade de nomenclatura.
//
// A CORREÇÃO NÃO É INFLAR NADA. É dizer as duas verdades: filmes prontos E as
// cenas que os compõem. Nenhum número novo é inventado — SCENES_PER_FILM é a
// média real do planner Hollywood, e a conta sai das mesmas constantes.
//
// ⚠️ O QUE NÃO SE DEVE COPIAR DELES: anunciar SÓ o clipe. Clipe é o terreno
// onde eles ganham (têm mais dinheiro e vendem volume bruto); filme pronto é o
// nosso. Trocar a nossa unidade pela deles seria escolher competir no campo
// onde perdemos — a cena entra ao LADO do filme, nunca no lugar.

/** Cenas por filme de 60s+. Não é chute: o planner Hollywood corta o roteiro
 *  em cenas de 8-12s, então um filme de ~65s fecha em 7-9. Usamos 8, o meio. */
export const SCENES_PER_FILM = 8

/** Cenas geradas que cabem no plano, na mesma unidade que o mercado anuncia.
 *  Deriva de videosPerMonth × SCENES_PER_FILM — se o grant ou o custo do motor
 *  mudar, este número acompanha sozinho. */
export function scenesPerMonth(tier: CheckoutTier, quality: Quality): number {
  return videosPerMonth(tier, quality) * SCENES_PER_FILM
}

/** Seedance (o motor que a copy chama de "engine film"), em cenas. */
export const STARTER_SCENES = scenesPerMonth('starter', 'cinematic_ai')
export const CREATOR_SCENES = scenesPerMonth('basic', 'cinematic_ai')
export const STUDIO_SCENES = scenesPerMonth('pro', 'cinematic_ai')

/** A frase pronta, para não ser reescrita de formas diferentes em cada tela.
 *  Ex.: "≈ 4 finished films — 32 AI scenes". */
export function filmsAndScenes(tier: CheckoutTier, quality: Quality = 'cinematic_ai', regra?: RegraDoCredito): string {
  const films = videosPerMonth(tier, quality, regra)
  return `≈ ${films} finished ${films === 1 ? 'film' : 'films'} — ${films * SCENES_PER_FILM} AI scenes`
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-CUSTO-POR-FILME-2026-08-21 — O PREÇO NA UNIDADE EM QUE O CLIENTE PENSA
// ═══════════════════════════════════════════════════════════════════════════
// O problema medido: a grade de preços vende CRÉDITO ("90 credits/month"), e
// ninguém tem intuição sobre crédito. Para saber o que está comprando, a
// pessoa precisa dividir 90 por 20 (que ela não sabe que é 20) e comparar o
// resultado com uma referência que a página não dá. Ninguém faz duas contas de
// cabeça na tela que pede cartão — ela olha "$15/mês", não sabe traduzir, e
// vai embora. Isso conversa direto com a conclusão fechada do fundador em
// 19/08: o vazamento é PERCEPÇÃO DE VALOR, não trilho de pagamento.
//
// Este bloco faz a conta pela pessoa, na unidade dela: FILME PRONTO.
//
// Com a régua atual de 60s, a escada realmente dá desconto por volume:
// Starter $7/1 = $7 · Creator $15/3 = $5 · Studio $29/7 ≈ $4,14 por Seedance.
// A copy ainda usa a melhor âncora UMA vez contra o mundo lá fora (editor
// freelancer: $30-75 por Short), sem transformar cada card numa conta.

/** Custo em dólares de um filme pronto de `quality` dentro do plano `tier`.
 *  Deriva de TIER_PRICES ÷ videosPerMonth — as mesmas fontes que a Stripe
 *  cobra e que o webhook credita. Zero se o plano não fecha um filme. */
export function costPerFilmUsd(tier: CheckoutTier, quality: Quality = 'cinematic_ai', regra?: RegraDoCredito): number {
  const filmes = videosPerMonth(tier, quality, regra)
  if (filmes <= 0) return 0
  return TIER_PRICES[tier].usd / 100 / filmes
}

/** O MELHOR custo por filme da grade — é este que a âncora anuncia. "Melhor"
 *  e não "do Creator" de propósito: a frase diz "a partir de", então ela
 *  continua verdadeira em qualquer reprice, inclusive num que inverta a
 *  ordem dos planos. Frase que sobrevive ao próximo commit vale mais que
 *  frase que descreve o commit de hoje. */
export const BEST_COST_PER_FILM_USD = Math.min(
  ...(['starter', 'basic', 'pro'] as CheckoutTier[])
    .map((t) => costPerFilmUsd(t))
    .filter((v) => v > 0),
)

/** "$3.50" — o rótulo pronto, arredondado para centavo. */
export const BEST_COST_PER_FILM = `$${BEST_COST_PER_FILM_USD.toFixed(2)}`
/** KINEO-CREDITO-POR-SEGUNDO-2612 — o mesmo rótulo pela regra de quem está olhando. */
export const bestCostPerFilm = (regra?: RegraDoCredito): string =>
  `$${Math.min(...(['starter', 'basic', 'pro'] as CheckoutTier[]).map((t) => costPerFilmUsd(t, 'cinematic_ai', regra)).filter((v) => v > 0)).toFixed(2)}`

// KINEO-TRAFEGO-2310 — CheckoutCurrency é a referência de vitrine em USD;
// lib/settlementCurrency.ts governa a liquidação em BRL para o Brasil.
// Home, pricing e JSON-LD importam a mesma explicação, sem alterar preço ou cobrança.
const CHECKOUT_CURRENCY =
  CURRENCY_DISPLAY[resolveCheckoutCurrency(null)].label
export const CHECKOUT_CURRENCY_DISCLOSURE = // KINEO-TRAFEGO-2310 — Brazil settles in reais
  `Kineo lists reference plan prices in ${CHECKOUT_CURRENCY}. Customers in Brazil pay in reais (BRL) at checkout. Elsewhere, the checkout shows the final charge currency; your bank may add conversion or cross-border fees.`

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-CARD-CHEIO-2026-08-25 (fundador, print do Higgsfield ao lado do nosso:
// "ainda não tem os nano bananas, as fotos, os áudios"). A seção de preços da
// HOME seguia com 4 linhas magras enquanto o /pricing já tinha a pilha (#331).
// Estes helpers dão às superfícies de marketing as QUANTIDADES de imagem,
// voiceover e filmes-por-motor — derivadas, nunca cravadas.
// Divisores documentados com a FONTE de cada um (mudou lá, muda aqui junto):
//   · imagem mais barata = 1cr  (schnell — app/api/images/generate MODELS)
//   · Nano Banana        = 5cr  (nanobanana — mesmo mapa)
//   · voiceover TTS      = 2cr  (minimax/eleven — app/api/audio)
// ═══════════════════════════════════════════════════════════════════════════
const IMG_CHEAPEST_CR = 1
/** KINEO-PRECOS-CARTAO-VALOR-2026-10-09 — exportado para o cartão do /pricing (lib/pricingPlanValue.ts); espelho de
 *  app/api/images/generate MODELS.nanobanana.cost (o guardião test-precos-cartao-valor confere os dois). */
export const IMG_NANOBANANA_CR = 5
const VOICE_TTS_CR = 2

/** "até N imagens" no plano — pela imagem mais barata (número honesto: "up to"). */
export function imagesFor(tier: CheckoutTier, regra: RegraDoCredito = 'filme'): number {
  return Math.floor(creditosDoPlano(tier, regra) / IMG_CHEAPEST_CR)
}

/** Quantas gerações Nano Banana o plano compra (o número que o Higgsfield usa). */
export function nanoBananasFor(tier: CheckoutTier, regra: RegraDoCredito = 'filme'): number {
  return Math.floor(creditosDoPlano(tier, regra) / IMG_NANOBANANA_CR)
}

/** Quantos voiceovers TTS o plano compra. */
export function voiceoversFor(tier: CheckoutTier, regra: RegraDoCredito = 'filme'): number {
  return Math.floor(creditosDoPlano(tier, regra) / VOICE_TTS_CR)
}

/** Quantos filmes de um MOTOR específico o plano compra — "2 Omni Flash films"
 *  no Studio, "2 Kling 2.5" no Creator. Mesma régua do caixa (creditCostFor). */
export function filmsOn(tier: CheckoutTier, quality: Quality, regra?: RegraDoCredito): number {
  return videosPerMonth(tier, quality, regra)
}

// KINEO-PILOT-99-2026-07-26 — imported so the $99 pilot's credit grant is
// checked against the REAL cost of the engines the Autopilot cron is allowed
// to run, not against a number retyped here that stops being true the next
// time someone reprices an engine. Neither module imports this one, so there
// is no cycle: engineCost.ts imports nothing, autopilot/config.ts imports only
// a type from engineCost.ts.
import { creditCostFor, creditCostForDuration } from '@/lib/credits/engineCost'
import { AUTOPILOT_ALLOWED_ENGINES, AUTOPILOT_PILOT_DAYS } from '@/lib/autopilot/config'

export const PERRENGUE_BRL_MINOR = 1990

// Recreate only. Founder 09/11/2026, evening: paid v1; supersedes the earlier gift and 45-credit tariff.
// KINEO-RECREATE-TRAVA-1011 [fundador 10/11 ~14h: "Cobra 45"] — Recreate de 8 s (fonte de 8 s; o Recast herda a duração) = 45.
export const RECREATE_PRICING = { 8: 45, 10: 40, 15: 60 } as const
export function recreateCreditCost(seconds: number): number | null {
  return Object.prototype.hasOwnProperty.call(RECREATE_PRICING, seconds) ? RECREATE_PRICING[seconds as keyof typeof RECREATE_PRICING] : null
}
// KINEO-INVASOR-DE-CAMPO-1511 [dono 15/11 ~22:00: "vamos vender a 75"] — o Recreate de VÁRIOS TRECHOS (o molde "Pitch invader", 18 s) = 75 créditos. Tabela própria,
// separada de RECREATE_PRICING de propósito: lá a duração vale para todo Recreate de um pedido só (troca e "seu vídeo"); aqui só para o molde de vários
// trechos (recreateCreditCost(18) continua null). Único lugar deste número: o molde o lê por recreateCreditCostVariosTrechos.
export const RECREATE_PRICING_VARIOS_TRECHOS = { 18: 75 } as const
export function recreateCreditCostVariosTrechos(seconds: number): number | null {
  return Object.prototype.hasOwnProperty.call(RECREATE_PRICING_VARIOS_TRECHOS, seconds) ? RECREATE_PRICING_VARIOS_TRECHOS[seconds as keyof typeof RECREATE_PRICING_VARIOS_TRECHOS] : null
}
// KINEO-REMODELAMENTO-MOLDES-1611 [CEO 16/11] — ⚠ AGUARDA O SIM DO DONO (o preço público é dele). Preço PROVISÓRIO, SÓ DA CASA, dos moldes de vários trechos novos, por molde:
// ~4 créditos por segundo enviado ao motor (a mesma margem do Pitch invader: 75 por 19 s enviados), arredondado de 5 em 5 (docs/remodelamento-1511/FICHAS.md).
// basquete = 14,4 s enviados → 60; cachorro-craque = 15,0 s enviados → 60. Vale SÓ enquanto o molde é da casa: com o interruptor aberto ao público, o molde lê o preço
// PÚBLICO (nenhum, até o sim do dono: sem preço, o molde some do catálogo do cliente). Com o sim, a linha passa para uma tabela pública e sai daqui.
// KINEO-NOVIDADE-EM-EVIDENCIA-1611 — o cachorro craque saiu daqui (abriu ao público a 75, tabela abaixo); entra a variante humana "Dog goal · you" (75, só da casa).
// KINEO-BASQUETE-ABRE-1611 — o basquete saiu daqui (abriu ao público a 75, tabela abaixo).
// KINEO-CACHORRO-HUMANO-8S-1611 — a variante humana ficou com 8 s (só o trecho 0): 40 provisório da casa (a tabela de 10 s = 40).
// KINEO-DOG-YOU-ABRE-1611 — a variante humana saiu daqui (abriu ao público a 40, tabela abaixo). Tabela vazia até o próximo molde da casa.
// KINEO-MOLDE-VENDEDOR-1611 [CEO 16/11 ~04:15] — entra o "vendedor de ilusão" (19 s enviados em 3 trechos de 4 + 8 + 7 s, o mesmo volume do Pitch invader) → 75, só da casa.
// KINEO-VENDEDOR-ROSTO-1611 — encurtado a 11 s (2 trechos de 5 + 6 s com o rosto de frente): ~4 por segundo enviado = 44 → 45, só da casa.
// KINEO-VENDEDOR-ABRE-50-1611 — o vendedor de ilusão saiu daqui (abriu ao público a 50, tabela abaixo). Tabela vazia até o próximo molde da casa.
export const RECREATE_PRICING_MOLDES_DA_CASA_AGUARDA_DONO: Readonly<Record<string, number>> = {}
export function recreateCreditCostMoldeDaCasa(id: string): number | null {
  return Object.prototype.hasOwnProperty.call(RECREATE_PRICING_MOLDES_DA_CASA_AGUARDA_DONO, id) ? RECREATE_PRICING_MOLDES_DA_CASA_AGUARDA_DONO[id] : null
}
// KINEO-NOVIDADE-EM-EVIDENCIA-1611 [dono 16/11 ~02:00: "abre a 75"] — preço PÚBLICO, por molde, dos moldes de vários trechos que não estão na tabela por duração:
// o "Dog goal" (cachorro-craque, 15 s) = 75 créditos. Único lugar deste número; o molde o lê por recreateCreditCostMoldePublico.
// KINEO-BASQUETE-ABRE-1611 [dono 16/11 ~02:30: "Abre a 75"] — o "Slam dunk" (basquete, 14 s, camiseta lisa) = 75 créditos.
// KINEO-DOG-YOU-ABRE-1611 [dono 16/11 ~04:05: "15 segundos 75 e 9 sec 40"] — o "Dog goal · you" (cachorro-craque-humano, 8 s, a pessoa da foto) = 40 créditos; o Dog goal do pet (15 s) segue 75.
// KINEO-VENDEDOR-ABRE-50-1611 [dono 16/11 ~05:40: "50", à pergunta do preço do vendedor de ilusão; teste pago 518ee8a5 entregue limpo] — o "Illusion seller" (vendedor-de-ilusao, 11 s, 2 trechos) = 50 créditos.
export const RECREATE_PRICING_MOLDES_PUBLICOS = { 'cachorro-craque': 75, basquete: 75, 'cachorro-craque-humano': 40, 'vendedor-de-ilusao': 50 } as const
export function recreateCreditCostMoldePublico(id: string): number | null {
  return Object.prototype.hasOwnProperty.call(RECREATE_PRICING_MOLDES_PUBLICOS, id) ? RECREATE_PRICING_MOLDES_PUBLICOS[id as keyof typeof RECREATE_PRICING_MOLDES_PUBLICOS] : null
}

export const ONE_TIME_ITEM_USD_MINOR = { one_time_ad: 900, one_time_film35: 500 } as const // KINEO-COMPRA-AVULSA-2410 — founder-approved single-item prices; monthly plans unchanged.
/** TEMPORADA-2612 — a temporada inteira, paga uma vez só, por número de episódios de 30 s (dono, 26/12 02:37: "aprovo opçao A"). 15 s e 60 s ainda não têm preço. */
export const SEASON_PRICES_USD_MINOR = { 4: 2900, 8: 4900, 12: 6900 } as const
export const ONE_TIME_ITEM_V1_AMOUNTS = { one_time_ad: { usd: 900, brl: 4490 }, one_time_film35: { usd: 500, brl: 2490 } } as const // KINEO-COMPRA-AVULSA-2410 — immutable receipt snapshot; future prices must never reprice a paid V1 session.

export type CheckoutTier = 'starter' | 'basic' | 'pro'
// KINEO-AUTOPILOT-299-2026-07-26 — Autopilot is a fourth PAID plan, but it is
// deliberately NOT folded into CheckoutTier. CheckoutTier is consumed by
// Record<CheckoutTier, …> maps outside this module (lib/kineoFacts.ts) that
// describe the three self-serve credit plans; widening it there would be a lie
// (Autopilot is a done-for-you service, not a credit bundle) as well as a
// compile break. Anything that must accept all four uses CheckoutPlanTier.
// KINEO-AUTOPILOT-LITE-2026-09-16 (fundador: "vamos fazer esse Autopilot Lite… um vídeo por semana… tudo integrado"):
// o degrau entre Studio ($39,90) e Autopilot ($299) — 1 episódio POR SEMANA publicado no YouTube da pessoa,
// mesmo robô, cadência semanal. Mensal, sem anual, sem intro; monthlyPriceMinor/renewalCreditsFor sabem dele.
// KINEO-BUSINESS-84-2026-10-09 — Business (fundador 09/10, "sim pra as 4"): plano de anúncios de produto para
// empresas, US$ 84/mês, 500 créditos. Mensal, sem anual, sem intro, sem cupom (igual ao Autopilot Lite); fica
// FORA de CheckoutTier pelo mesmo motivo do Autopilot (Record<CheckoutTier, …> descreve os 3 cartões self-serve).
export type CheckoutPlanTier = CheckoutTier | 'autopilot' | 'autopilot_lite' | 'business'
export type CheckoutIntroTier = 'starter' | 'basic'
// ═══════════════════════════════════════════════════════════════════════════
// KINEO-USD-ONLY-2026-08-19 — UMA MOEDA (fundador: "quero leitura em USD pra
// todo mundo; não gosto de ter preço em português e o resto do site em outra
// língua, não faz sentido").
// ═══════════════════════════════════════════════════════════════════════════
// A razão dele é de coerência e é boa: o site inteiro é em inglês, e "R$79,90"
// no meio de uma página em inglês lê como se fosse outro produto. Mas existe
// um motivo mais duro, e é o que decidiu:
//
// OS PREÇOS LOCAIS ERAM NÚMEROS FIXOS DERIVANDO CONTRA O DÓLAR. R$37,90 valia
// "cerca de $7" a um câmbio de 5,41. Ninguém revisita esse número quando o
// câmbio anda:
//     câmbio 4,80 → R$37,90 vale $7,90  (cobramos 13% A MAIS)
//     câmbio 5,41 → R$37,90 vale $7,01  (alvo)
//     câmbio 6,20 → R$37,90 vale $6,11  (cobramos 13% A MENOS)
// Três moedas × três planos = nove números derivando sozinhos, sem ninguém
// olhando, contra o único preço que a gente realmente decidiu. É a MESMA
// doença que produziu as três telas mentirosas de hoje — uma segunda fonte da
// verdade que envelhece em silêncio — só que essa envelhece sem ninguém
// digitar nada.
//
// O tipo fica com um valor só de propósito, pelo mesmo motivo de PriceRegion:
// todo `currency === 'brl'` vira ERRO DE COMPILAÇÃO e o tsc lista sozinho cada
// tela que ainda acredita em multi-moeda.
//
// ⚠️ O QUE ISSO CUSTA, dito na cara: cobrar em USD para brasileiro e indiano
// adiciona IOF/spread do banco emissor e costuma converter pior que moeda
// local. A troca é deliberada — a moeda local não produziu UMA venda em 557
// cadastros desses países, e o risco de derivar em silêncio é maior que o
// ganho não comprovado.
export type CheckoutCurrency = 'usd'

// Single price source for the server-authoritative Stripe route and every
// checkout-facing display. Amounts are in cents, centavos, or paise.
// ═══════════════════════════════════════════════════════════════════════════
// KINEO-PRICING-V6-2026-08-19 — PREÇO GLOBAL ÚNICO (fundador: "preço global
// pra todo mundo, mais simples"). $7 / $15 / $29.
// ═══════════════════════════════════════════════════════════════════════════
// POR QUE A ESCADA DESCEU, e por que o desconto regional morreu junto:
//
// 1) O DESCONTO REGIONAL NUNCA VENDEU. Nem uma vez. Medido em 19/08: 557
//    cadastros de países `value` (Índia, Brasil, Nigéria, Quênia...), 46,5%
//    deles ATIVARAM (fizeram vídeo — mais engajados que a média global de
//    38,3%), e ZERO assinou no preço com desconto. Os 3 pagantes desses
//    países não provam nada dele: akajitin (NG) pagou em 03/08, um dia ANTES
//    do regional existir; noelrss21 (ZA) comprou Creator, que nunca teve
//    desconto regional; abhijeet (IN) foi pack avulso em julho.
//    Ressalva honesta: o preço regional ficou INVISÍVEL na vitrine até
//    19/08. "Nunca vendeu" está contaminado com "ninguém viu" — não dá para
//    afirmar que fracassou, dá para afirmar que custou caro sem ser testado.
//
// 2) O CUSTO DELE ERA ALTÍSSIMO. Em um único dia (19/08) TRÊS superfícies
//    foram flagradas mentindo preço, e a dimensão `region` estava em todas:
//    o JSON-LD que o ChatGPT lê, o bloco de planos da home (mostrando
//    R$24,90 ao lado de $19.90 na MESMA tabela) e o modal de exit-intent do
//    /pricing (prometendo "half-price first month" que não existe). Nenhuma
//    foi achada procurando — todas por tropeço.
//
// 3) E ELE EXISTIA PARA UM PLANO SÓ. Creator em BRL/INR já era idêntico nas
//    duas regiões (está escrito no bloco antigo: "não há nada a descontar") e
//    Studio nunca teve tier regional. Toda a máquina de geo, a lista de 18
//    países com furos conhecidos (Zâmbia, Camarões e Macedônia de fora,
//    Quênia e Gana dentro) e as três telas mentirosas existiam para dar
//    desconto no Starter. Relação custo/benefício indefensável.
//
// 4) O ARGUMENTO QUE FECHA: com 6 assinantes não existe amostra para otimizar
//    preço por região. Cada dimensão nova (região, moeda, intro, cupom)
//    multiplica superfícies e bugs enquanto o número de clientes nunca chega
//    para validar nenhuma. Nessa escala, simplificar não é limpeza — é a
//    única forma de conseguir aprender alguma coisa.
//
// (NOTA HISTÓRICA: por algumas horas de 19/08 a V6 manteve BRL e INR como
// tradução do mesmo preço. Isso caiu no mesmo dia — ver o bloco USD-ONLY no
// topo do arquivo: números locais fixos derivam contra o dólar quando o câmbio
// anda, e ninguém revisita nove números. Hoje existe UM preço, em USD.)
// KINEO-PLANOS-9-19-29-2026-09-08 — decisão do fundador (08/09 03:20 BRT): Starter $9,
// Creator $19, Studio $29. Vitrine fala em FILMES por calendário ("3 a week", "1 a
// day", "every engine"); Starter e Creator só Kineo 1 + Seedance (lib/enginePlanGate.ts),
// o que fecha a margem no piso da casa. Doc: docs/DECISAO-PLANOS-2026-09-08.md.
// ═══ KINEO-RESTAURACAO-2026-09-09 — DE VOLTA AO V5 ($9,90 / $19,90 / $39,90) ═══
// Ordem do fundador (09/09 18h): "quero todas as mudanças pra agora, inclusive o
// preço, 9.90, 19.90 e 39.90". Motivo medido: a semana de 17/08 (V5, trial grátis,
// todo motor aberto) foi o recorde de cadastros (243), checkouts (35) e pagantes
// (3). Os créditos do V7 (60/150/300) FICAM. Preço congelado por 30 dias.
// ═══ KINEO-PRECO-V8-A-2026-09-28 — ESCADA 13/30/55 (OPÇÃO A) ═══════════════
// Decisão do fundador (28/09): "subir um pouco o preço, 3 degraus como o
// mercado" (tier 1 / tier 2 / tier 3, como os pares vendem). Os créditos NÃO
// mudam (60/150/300); o que sobe é o preço, e o anual segue 10× o mensal.
//
//   plano    | V5 restaurada (09/09→28/09) | V8-A (esta tabela)        | margem pior caso*
//   Starter  | $9,90  / anual $99  / 60cr  | $12,90 / anual $129 / 60cr  | 49%
//   Creator  | $19,90 / anual $199 / 150cr | $29,90 / anual $299 / 150cr | 42%
//   Studio   | $39,90 / anual $399 / 300cr | $54,90 / anual $549 / 300cr | 37%
//   * líquido após Stripe (netAfterStripeUsd) menos worstCaseCogsUsd(créditos),
//     sobre o líquido — o invariante (3) abaixo é quem confere que nunca fica negativo.
//
// QUEM JÁ ASSINA MANTÉM O PREÇO: a Stripe cobra o que está na assinatura. A
// renovação recebe o grant que a FATURA comprou (renewalCreditsFor, abaixo):
// quem paga a V5 restaurada (990/1990/3990) continua com 60/150/300 — a régua
// antiga "abaixo do vigente = V6" mandaria o Studio de $39,90 de 300 para 180.
//
// Guardião: scripts/test-preco-v8-A-2026-09-28.mjs (readFileSync, com mutante).
// Doc: docs/DECISAO-PRECOS-V8-2026-09-28.md — INERTE até o "vai" do fundador.
// ═══ KINEO-PRECO-TESTE-2026-10-08 — STARTER E CREATOR DE VOLTA A $9,90 / $19,90 (TESTE DE 7 DIAS) ═══
// Decisão do fundador (08/10 ~23h BRT): "tudo sim" ao Starter a $9,90 por 7 dias e, na mesma conversa, "se a gente
// abaixar o valor do plano Creator também, pq ele me traz receita boa". Motivo medido (janelas iguais de 10,1 dias
// em volta do deploy do V8-A, 28/09 23:53 UTC): visitantes 1.842 → 1.883, cadastros 196 → 184, abriram o checkout
// 22 → 21, ASSINARAM 4 → 1. Tudo igual até o checkout; caiu quem paga depois de ver o preço. O Studio fica em $54,90
// (não entrou na decisão). Créditos não mudam (60/150/300). Quem já assina a $12,90/$29,90 segue pagando o que
// assinou e recebe o mesmo grant (renewalCreditsFor: fatura ≥ vigente → TIER_CREDITS). Medir de novo em 16/10 com
// payment_success depois do deploy deste commit. Doc: docs/DECISAO-PRECO-TESTE-2026-10-08.md.
// Guardião: scripts/test-preco-teste-2026-10-08.mjs.
// KINEO-PRECO-MERCADO-0411 — fundador 04/11, olhando a InVideo: "9, 19, 59", mensal sem desconto e 50% só no anual; avulso e top-up saem.
// Créditos 40 / 85 / 280 = 1 / 2 / 8 filmes Seedance 1.5 de 60 s (35 cr, US$ 3,30 na fal). Crédito por US$: 0,225 → 0,224 → 0,211, a escada desce.
// QUEM JÁ ASSINA MANTÉM preço e grant: a renovação só dá o grant novo para quem paga EXATAMENTE o preço novo (renewalCreditsFor).
// KINEO-STUDIO39-OMNI16-0812 [dono 08/12 ~23:30: "A e A"] — Studio US$ 59 / 470 → US$ 39 / 320 para quem assina a partir de agora.
// US$/crédito: 39 / 320 = 0,1219, abaixo do Creator (19 / 150 = 0,1267): a escada continua descendo. Pior caso (invariante 3): líquido
// US$ 37,57 contra COGS US$ 36,87. Quem já paga US$ 59 (mensal 5900, anual 49600, boas-vindas 35400; em reais 29490 / 247790 / 176990)
// segue com 470 na renovação e na recarga anual: LEGACY_STUDIO_59_0812_* abaixo.
// KINEO-STUDIO39-OMNI16-0812 — Studio era 5900 (comentário fora do bloco: guardiões leem o bloco por regex)
export const TIER_PRICES: Record<CheckoutTier, Record<CheckoutCurrency, number>> = {
  starter: { usd: 900 },
  basic: { usd: 1900 },
  pro: { usd: 3900 },
}

/** KINEO-COMPRA-APPLE-2712 — o preço por mês dentro do app do iPhone, aprovado pelo dono em 23/12. Quem cobra é a Apple, pelo cadastro dos produtos lá; aqui serve às métricas. */
export const APPLE_MONTHLY_PRICES_USD_MINOR: Readonly<Record<CheckoutTier, number>> = { starter: 999, basic: 1999, pro: 3999 }

// KINEO-AUTOPILOT-299-2026-07-26 — $299/mo done-for-you tier.
export const AUTOPILOT_PRICES: Record<CheckoutCurrency, number> = {
  usd: 29900,
}

// KINEO-AUTOPILOT-LITE-2026-09-16 — $59/mês: 1 episódio por semana (≈ 4-5/mês) no canal da pessoa, com o
// mesmo robô do Autopilot, + 160 créditos para filmes manuais. Preço é decisão do fundador ("59").
export const AUTOPILOT_LITE_PRICES: Record<CheckoutCurrency, number> = {
  usd: 5900,
}
export const AUTOPILOT_LITE_EPISODES_PER_WEEK = 1

// KINEO-BUSINESS-84-2026-10-09 — US$ 84/mês: 15% abaixo do mercado de anúncio de produto por IA (Creatify Pro $99,
// HeyGen Business $149, Arcads €100-220). Só USD de tabela, só mensal (como o Autopilot): quem liquida em BRL paga
// pela conversão da casa (settlementAmountMinor), sem linha própria na tabela BRL. Cupom nenhum se aplica (a rota
// do checkout zera o ?promo= e desliga o campo manual da Stripe para este tier).
export const BUSINESS_PRICES: Record<CheckoutCurrency, number> = {
  usd: 8400,
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-PILOT-99-2026-07-26 — THE $99 AUTOPILOT PILOT (one-time, 7 days).
// ═══════════════════════════════════════════════════════════════════════════
// $299/month is the right price for Autopilot and the wrong ASK for a base of
// 713 signups whose entire paid history is 3 customers. The pilot is the ask
// that fits: "$99. One week. 7 Shorts published to your channel, one per day,
// at the time you pick." It is a one-time PAYMENT, not a subscription — the
// $299 upsell then becomes a decision to NOT interrupt something already
// running on the customer's own channel.
//
// The pilot is NOT a cheaper Autopilot. It is the same machine with a hard
// end date, which is why the plan it grants (autopilot_pilot) carries an
// expiry that the CRON enforces — see lib/autopilot/config.ts.
//
// KINEO-USD-ONLY-2026-08-19 — a advertência sobre COLISÃO ENTRE MOEDAS que
// vivia aqui perdeu o objeto (topup40 era ₹49.900 e o piloto R$499,00, o mesmo
// inteiro). Com uma moeda só, colisão de valor é sempre colisão de verdade —
// e é exatamente isso que o invariante (6) checa, agora sem falso negativo.
export const AUTOPILOT_PILOT_PRICES: Record<CheckoutCurrency, number> = {
  usd: 9900,
}

// Days of Autopilot the pilot buys — and therefore the number of Shorts
// promised. Declared in lib/autopilot/config.ts (the cron reads it there) and
// re-exported here so the pricing page and the invariants below cannot drift
// from what the scheduler actually does.
export { AUTOPILOT_PILOT_DAYS }

// Credit grant. The pilot's 7 daily Shorts are produced by the cron on a
// server-clamped engine (lib/autopilot/config.ts limits Autopilot to
// 'fast' = 1 credit or 'basic_ai' = 8 credits), so the worst case the daily
// job can cost is 7 x 8 = 56 credits. 60 clears that with a little room for
// the customer to press Generate themselves without the pilot silently dying
// on 'insufficient_credits' — which, mid-pilot, reads to the buyer as "the
// product broke", not "I ran out". The invariant below machine-checks it.
export const AUTOPILOT_PILOT_CREDITS = 60

// Monthly price for ANY paid plan, including Autopilot. Prefer this over
// indexing TIER_PRICES directly when the tier can be 'autopilot'.
// KINEO-REGIONAL-PRICING-2026-08-04 — `region` é opcional e default 'standard':
// Autopilot NÃO tem preço regional, e nenhum chamador antigo muda de
// comportamento sem passar a região explicitamente.
export function monthlyPriceMinor(
  tier: CheckoutPlanTier,
  currency: CheckoutCurrency,
  region: PriceRegion = 'standard',
): number {
  if (tier === 'autopilot') return AUTOPILOT_PRICES[currency]
  if (tier === 'autopilot_lite') return AUTOPILOT_LITE_PRICES[currency]
  if (tier === 'business') return BUSINESS_PRICES[currency] // KINEO-BUSINESS-84-2026-10-09
  return getTierPrice(tier, currency, region)
}

// Autopilot has no annual SKU on purpose: it is an operational commitment
// (we publish to the customer's channel every day), and a 12-month prepay on a
// service we have never run at scale is a refund liability, not revenue.
// KINEO-PRICING-V6-2026-08-19 — anual segue a mesma regra de sempre: 10× o
// mensal (dois meses de graça). $70 / $150 / $290.
export const ANNUAL_PRICES: Record<CheckoutTier, Record<CheckoutCurrency, number>> = {
  // KINEO-PLANOS-9-19-29-2026-09-08 — anual = 10 meses (2 grátis), padrão do mercado.
  // KINEO-PRECO-V8-A-2026-09-28 — 10× o mensal novo: $129 / $299 / $549.
  // ═══ KINEO-ANUAL-40OFF-2026-10-05 — ANUAL = 12 × MENSAL × 0,60 (40% OFF) ═══
  // Decisão do fundador (04-05/10, Pacote 2): o anual deixa de ser "10× / 2 meses
  // grátis" e passa a ser 40% de desconto sobre 12 mensalidades. Arredondado para
  // um preço limpo (fundador): $154,80 × 0,6 = $92,88 → $92,90 · $358,80 × 0,6 =
  // $215,28 → $215 · $658,80 × 0,6 = $395,28 → $395. Os créditos continuam
  // chegando MÊS A MÊS (webhook concede o mês 0; cron annual-credit-refill, os
  // meses 1..11). Reembolso: integral em 14 dias, depois nenhum (ANNUAL_REFUND_DAYS).
  // ═══ KINEO-ANUAL-30-2026-10-08 — ANUAL = 12 × MENSAL × 0,70 (30% OFF) ═══
  // Decisão de preço do fundador (08/10 ~01h BRT): "os próximos clientes a gente só dá
  // 30%... inclusive no site deixa 30%". Preço limpo a ±0,5 ponto de 30%:
  // $154,80 × 0,7 = $108,36 → $108 ($9,00/mês, 30,2%) · $358,80 × 0,7 = $251,16 → $250
  // (30,3%) · $658,80 × 0,7 = $461,16 → $460 (30,2%). Recarga mês a mês e reembolso de
  // 14 dias seguem iguais. Os 40% JÁ OFERECIDOS por e-mail (05/10 aos primeiros
  // assinantes; 07/10 aos 6 que estão cancelando, válidos até 11/10) continuam valendo
  // pela ferramenta de troca (lib/billing/annualSwitch.ts: mensal × 12 × 0,6), que NÃO
  // lê esta tabela. Quem já pagou o anual de 40% (9290/21500/39500) segue com o grant
  // que comprou: LEGACY_ANNUAL_40OFF_PRICES_USD é o degrau legado dele na recarga anual.
  // O invariante (8b) confere que cada linha fica a ±0,5 ponto de ANNUAL_DISCOUNT_PERCENT.
  // KINEO-PRECO-TESTE-2026-10-08 — o anual segue o mensal do teste (12 × mensal × 0,70, preço limpo): $118,80 × 0,7 =
  // $83,16 → $83 ($6,92/mês, 30,1%) · $238,80 × 0,7 = $167,16 → $167 ($13,92/mês, 30,1%). Studio intacto ($460).
  // Quem pagou o anual de $108/$250 (08/10) fica ACIMA do vigente e recebe o grant cheio na recarga.
  // KINEO-PRECO-MERCADO-0411 — 12 × mensal × 0,50: US$ 54 / 114 / 354 (US$ 4,50 / 9,50 / 29,50 por mês). Quem pagou 83 / 167 / 460 fica no legado da recarga anual.
  // KINEO-OFERTA-3H-0411 — o anual normal passa a 30%: 12 × mensal × 0,70 ao dólar limpo = US$ 76 / 160 / 496 (US$ 6,33 / 13,33 / 41,33 por mês). Os 50% viram ANNUAL_WELCOME_PRICES.
  // KINEO-STUDIO39-OMNI16-0812 — Studio: 12 × 39 × 0,70 = 327,60 → US$ 328 (29,9%), a mesma régua do Creator (159,60 → 160). Era 49600.
  starter: { usd: 7600 },
  basic: { usd: 16000 },
  pro: { usd: 32800 },
}

// KINEO-OFERTA-3H-0411 [fundador 04/11, "1A/5A"] — o anual de boas-vindas (50%): primeiras 3 h da conta nova que nunca pagou, e a Black Friday inteira para todos.
// Regra: lib/billing/annualWelcomeOffer.ts. Quem paga este valor MANTÉM este valor na renovação (price_data inline) e recebe o grant vigente.
// Os assinantes de US$ 54 / 114 / 354 do período curto de 04/11 caem aqui também: mesmo valor, mesmo grant.
export const ANNUAL_WELCOME_PRICES: Record<CheckoutTier, Record<CheckoutCurrency, number>> = {
  starter: { usd: 5400 },
  basic: { usd: 11400 },
  pro: { usd: 23400 }, // KINEO-STUDIO39-OMNI16-0812 — 12 × 39 × 0,50 = US$ 234. Era 35400.
}
export const ANNUAL_WELCOME_DISCOUNT_PERCENT = 50
/** Espelho de BRL_ANNUAL_WELCOME_MINOR do módulo de liquidação (o guardião confere): a recarga anual separa quem pagou a oferta do legado. */
// KINEO-STUDIO39-OMNI16-0812 — Studio: 19490 × 12 × 0,50 = 116940 → R$ 1.169,90. Era 176990.
export const ANNUAL_WELCOME_BRL_MINOR: Record<CheckoutTier, number> = { starter: 26990, basic: 56990, pro: 116990 }

/** KINEO-ANUAL-30-2026-10-08 — o desconto do anual sobre 12 mensalidades (40 de 05/10 a 08/10; 30 desde 08/10,
 *  decisão do fundador). A copy ("save 30%") lê daqui — nunca digita o número. */
// KINEO-PRECO-MERCADO-0411 — o anual em reais de hoje, espelho de BRL_PLAN_PRICES_MINOR (o guardião confere): a recarga anual separa quem pagou o novo do legado.
// KINEO-OFERTA-3H-0411 — anual normal em reais: 12 × mensal × 0,70 até ,90.
// KINEO-STUDIO39-OMNI16-0812 — Studio: 19490 × 12 × 0,70 = 163716 → R$ 1.637,90. Era 247790.
export const ANNUAL_BRL_CURRENT_MINOR: Record<CheckoutTier, number> = { starter: 37790, basic: 79790, pro: 163790 }
export const ANNUAL_DISCOUNT_PERCENT = 30 // KINEO-OFERTA-3H-0411

// KINEO-BUSINESS-84-2026-10-09 — planos em que NENHUM cupom vale: nem ?promo= (WELCOME20, FIRST50, COMEBACK50, privados), nem o campo
// manual "Add promotion code" da Stripe (o cupom WELCOME20 na Stripe não tem restrição de produto: digitado à mão ele
// valeria em qualquer plano). O Business já sai 15% abaixo do mercado; desconto em cima é margem que ninguém decidiu.
export const NO_PROMOTION_PLAN_TIERS: readonly CheckoutPlanTier[] = ['business']
export function planAcceptsPromotions(tier: string): boolean {
  return !(NO_PROMOTION_PLAN_TIERS as readonly string[]).includes(tier)
}
/** KINEO-ANUAL-40OFF-2026-10-05 — reembolso do anual: integral dentro deste prazo, nenhum depois (fundador 05/10). */
export const ANNUAL_REFUND_DAYS = 14
/** Frase única da política de reembolso do anual — pricing, FAQ e termos leem daqui. */
export const ANNUAL_REFUND_POLICY = `Annual plans are refundable in full within ${ANNUAL_REFUND_DAYS} days of purchase; after that, no refund.`
// ═══ KINEO-CHECKOUT-CLAREZA-1610 — A GARANTIA ÚNICA (fundador 16/10, "tudo sim", jogada 1 da pesquisa de fechamento) ═══
// A política REAL é a dos Termos (app/terms/page.tsx §4): assinatura mensal = reembolso de 100% do 1º mês pago se a
// pessoa escrever em até 7 dias da 1ª cobrança (renovações não entram); anual = integral em ANNUAL_REFUND_DAYS dias,
// depois nada. Pacotes avulsos de crédito NÃO estão na garantia (os Termos não os cobrem), por isso a frase fala em
// "monthly payment" e "annual plans" e nunca em "all plans". O cancelamento é pelo portal da Stripe (Account → Manage
// billing → Cancel → confirmar): mais de 1 clique, então nenhuma tela diz "cancel in 1 click".
// UMA frase, a mesma no FAQ, na faixa de confiança, sob o botão de cada cartão do /pricing e no modal de upgrade.
/** Dias do reembolso do 1º mês pago das assinaturas mensais (Termos §4). */
export const MONTHLY_REFUND_DAYS = 7
export const FAILED_FILM_CREDIT_NOTICE = 'If this render fails to deliver, its credits are returned.'
/** A frase única da garantia (só inglês: as superfícies que a mostram não têm tradução). */
export const MONEY_BACK_GUARANTEE = `Full refund if you email us within ${MONTHLY_REFUND_DAYS} days of your first monthly payment (${ANNUAL_REFUND_DAYS} days on annual plans).`

/** Desconto real (inteiro, %) do anual de `tier` contra 12 mensalidades — para a copy nunca digitar o número. */
export function annualSavingsPercent(tier: CheckoutTier): number {
  const twelve = TIER_PRICES[tier].usd * 12
  return twelve > 0 ? Math.round((1 - ANNUAL_PRICES[tier].usd / twelve) * 100) : 0
}

/** "≈ $9.00/mo" — o anual dividido por 12, em USD, com centavos (KINEO-ANUAL-30-2026-10-08: $9.00 / $20.83 / $38.33). */
export function annualPerMonthLabel(tier: CheckoutTier): string {
  return `$${(ANNUAL_PRICES[tier].usd / 1200).toFixed(2)}`
}

export const INTRO_PRICES: Record<CheckoutIntroTier, Record<CheckoutCurrency, number>> = {
  // KINEO-PRICING-V5-2026-08-17 (fundador: 'não quero mais o plano de
  // $4.90'): intro do Starter = preço cheio → hasIntroOffer() devolve false e
  // toda a UI do desconto some sozinha. O intro do Creator ($9.90 no 1º mês
  // do plano de $19.90 = 50% off) continua — funil saudável.
  // KINEO-NO-INTRO-2026-08-17 (fundador: 'nao tem mais isso de 1 mes'):
  // TODO intro morreu — starter E basic = preço cheio. hasIntroOffer() false
  // em toda parte apaga badges, CTAs e letras miúdas sozinho.
  // KINEO-PRICING-V6-2026-08-19 — segue espelhando TIER_PRICES. Se algum dia
  // voltar a existir intro, é AQUI que ele nasce, e o hasIntroOffer() acende
  // a UI sozinho. Enquanto for igual, nenhuma tela promete desconto.
  // KINEO-PRECO-V8-A-2026-09-28 — espelha o mensal novo (sem 1º mês).
  // KINEO-PRECO-TESTE-2026-10-08 — espelha o mensal do teste ($9,90 / $19,90).
  // KINEO-PRECO-MERCADO-0411 — espelha o mensal novo: sem 1º mês com desconto.
  starter: { usd: 900 },
  basic: { usd: 1900 },
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-PRICING-V6-2026-08-19 — A REGIÃO DE PREÇO MORREU. Ver o bloco de
// TIER_PRICES para os quatro motivos (nunca vendeu · três telas mentindo no
// mesmo dia · existia para um plano só · não há amostra para otimizá-la).
// ═══════════════════════════════════════════════════════════════════════════
// O TIPO FICA COM UM VALOR SÓ DE PROPÓSITO. Apagar `PriceRegion` de vez
// obrigaria a editar as ~15 telas que passam `region` — um refactor grande no
// caminho do dinheiro, tudo de uma vez. Estreitar o tipo para `'standard'`
// consegue mais com menos risco:
//   · quem passa `region` continua compilando (o valor ainda é válido);
//   · TODA comparação `region === 'value'` vira ERRO DE COMPILAÇÃO, então o
//     tsc lista sozinho cada tela que ainda acredita na região — não sobra
//     ramo morto escondido;
//   · e a região não pode voltar por acidente: não existe mais o valor.
// A limpeza final (remover o parâmetro das assinaturas) fica para um passo
// separado, quando ele já não fizer nada em lugar nenhum.
export type PriceRegion = 'standard'

/** Tier que PODE ter preço de 1º mês. Hoje INTRO_PRICES == TIER_PRICES, então
 *  hasIntroOffer() é false em toda parte e nenhuma tela promete desconto. */
export type RegionalTier = CheckoutIntroTier

/** true quando o tier tem tabela regional própria (starter/basic). */
export function isRegionalTier(tier: CheckoutPlanTier): tier is RegionalTier {
  return tier === 'starter' || tier === 'basic'
}

/**
 * PONTO ÚNICO de leitura da mensalidade de um tier. Todo lugar que mostrava
 * TIER_PRICES[tier][currency] direto passa por aqui. `region` tem default
 * 'standard' para que qualquer chamador não migrado continue com o
 * comportamento de hoje em vez de quebrar em silêncio.
 */
export function getTierPrice(
  tier: CheckoutTier,
  currency: CheckoutCurrency,
  region: PriceRegion = 'standard',
): number {
  void region // V6: existe uma tabela só. Parâmetro mantido por compatibilidade.
  return TIER_PRICES[tier][currency]
}

/** Preço do 1º mês. Ver a nota acima sobre o Starter regional. */
export function getIntroPrice(
  tier: RegionalTier,
  currency: CheckoutCurrency,
  region: PriceRegion = 'standard',
): number {
  void region
  return INTRO_PRICES[tier][currency]
}

/** Preço anual. */
export function getAnnualPrice(
  tier: CheckoutTier,
  currency: CheckoutCurrency,
  region: PriceRegion = 'standard',
): number {
  void region
  return ANNUAL_PRICES[tier][currency]
}

/** amount_off do cupom de 1º mês. 0 = não existe desconto nesta combinação. */
export function introDiscountMinor(
  tier: RegionalTier,
  currency: CheckoutCurrency,
  region: PriceRegion = 'standard',
): number {
  return getTierPrice(tier, currency, region) - getIntroPrice(tier, currency, region)
}

/**
 * true = há um 1º mês REALMENTE mais barato para vender. As telas devem
 * checar isto antes de escrever "First month $X": na região `value` o Starter
 * não tem intro, e prometer um desconto inexistente é a diferença entre uma
 * página de preço e uma cobrança-surpresa.
 */
export function hasIntroOffer(
  tier: RegionalTier,
  currency: CheckoutCurrency,
  region: PriceRegion = 'standard',
): boolean {
  return introDiscountMinor(tier, currency, region) > 0
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-PRICING-V3D-2026-07-26 — CREDIT GRANTS ARE PART OF THE PRICE.
// ═══════════════════════════════════════════════════════════════════════════
// Every grant below used to live as a magic number inside the checkout route,
// the webhook, and the marketing copy independently. They drifted (see the
// three defects fixed in this push). They are declared ONCE here and imported
// everywhere; the invariant assertions at the bottom of this file fail loudly
// in dev if a future edit reintroduces a below-cost or inverted SKU.
//
// ═══ COST BASIS — REMEDIDO EM 20/08/2026 (sessão de margem) ═══════════════
// A base anterior usava o custo TEÓRICO do Seedance ($1,56-2,34/render). A
// fatura real da fal desmentiu: $3,30/render em 1080p. O invariante estava
// portanto medindo o pior caso com o número errado e passando planos que na
// verdade rodavam no zero a zero.
//
// Os números abaixo saem da fórmula PÚBLICA do fal, conferida no schema
// oficial hoje: tokens = (w × h × fps × s) / 1024, a $1,20/M sem áudio.
// Vídeo típico = 6 cenas de 8s.
//   Kineo 1 (fast)  5 cr ≈ $0.33/render (Creatomate 24fps + OpenAI; Pexels
//                          é grátis — não há fornecedor de vídeo) → $0.066/cr
//   Seedance 720p  20 cr ≈ $1.61/render                            → $0.081/cr
//   MiniMax H3     45 cr ≈ $5.20/render                            → $0.116/cr  ← PIOR
//   Kling 2.5      75 cr ≈ $8.40/render (KINEO-PRECOS-CLIPES-KLING25-1610) → $0.112/cr
//                  (era 50 cr ≈ $5.50 → $0.110/cr; desde o mutirão 27-28/09 o
//                  filme de 60 s são ~18 planos de 5 s + 18 stills FLUX; a 60 cr,
//                  de 29/09 a 15/10, dava $0.140/cr — o pior da casa)
//   Veo 3.1        90 cr ≈ $9.50/render                            → $0.106/cr
//   Avatar        110 cr ≈ $9.00/render                            → $0.082/cr
//   Kling 3       150 cr ≈ $11.85/render                           → $0.079/cr
//
// O PIOR MOTOR MUDOU DE DONO. Com o Seedance em 720p (KINEO-SEEDANCE-720-
// MARGEM-2026-08-20) quem passa a definir o pior caso é o MiniMax H3, a
// $0.116/crédito. O número quase não muda ($0.117 → $0.116) — mas o dono
// muda, e quem reprecificar o H3 amanhã precisa saber que mexe no piso de
// TODOS os planos. Este comentário existe para essa pessoa.
//
// Worst-case COGS de um grant de N créditos: N × pior-$/crédito, com o resto
// em Fast (o motor mais barato por crédito).
// ⚠ KINEO-KLING25-60CR-2026-09-29 — o Kling 2.5 a 60cr com ≈ US$ 8,40/filme
// dava $0.140/cr, ACIMA deste piso (H3, $0.116) — a constante ficou velha de
// 29/09 a 15/10 (docs/CONTA-STUDIO-E-MARGEM-CLIPES-2026-10-16.md, Parte A).
// ═══ KINEO-PRECOS-CLIPES-KLING25-1610 — RECONFERIDA COM O KLING 2.5 A 75 cr ═══
// [TRAVA 8.2 — vai do fundador 15/10 "Sim para as 3"] O filme do Kling 2.5 subiu
// de 60 para 75 créditos: 8,40 ÷ 75 = $0.112/cr. O pior US$/crédito entre os
// filmes volta a ser o MiniMax H3 ($5.20 ÷ 45 = $0.1156 → 0.116, arredondado
// para CIMA), então 0.116 e WORST_ENGINE_CREDITS = 45 voltam a ser verdade.
// Subir para 0.140 agora seria inventar um custo que deixou de existir (e o
// invariante (3) acusaria o Creator a $19,90 sem motivo). Para a constante
// não envelhecer calada de novo, WORST_CASE_FILM_COSTS (abaixo) lista o custo
// de fornecedor de um filme de 60 s de cada motor, e o guardião
// scripts/test-precos-clipes-kling25-1610.mjs fica VERMELHO se algum
// custo ÷ creditCostFor(motor) passar desta constante. (Sem conta no topo do
// módulo: dezenas de guardiões carregam este arquivo com engineCost stubado.)
export const WORST_CASE_USD_PER_CREDIT = 0.116
/** KINEO-PRECOS-CLIPES-KLING25-1610 — custo de fornecedor (US$) de um filme de 60 s, por motor (a quality de
 *  lib/credits/engineCost.ts). Números documentados na casa; quando há dois, vale o MAIOR. Só dado: quem confere é o
 *  guardião (custo ÷ creditCostFor ≤ WORST_CASE_USD_PER_CREDIT, e o pior é o motor de WORST_ENGINE_CREDITS). */
export const WORST_CASE_FILM_COSTS: Readonly<Record<string, number>> = {
  cinematic_ai: 3.3, // Seedance 1.5 — fatura de agosto (engineCost KINEO-V6.1)
  cinematic_h3: 5.2, // MiniMax H3 — este arquivo ($5.20; engineCost diz $3.90 — vale o maior)
  cinematic_h3max: 5.2, // MiniMax H3 Max — engineCost KINEO-H3MAX-2026-10-13
  cinematic_kling: 8.4, // Kling 2.5 — engineCost KINEO-KLING25-60CR-2026-09-29
  cinematic_veo: 9.75, // Veo 3.1 — engineCost KINEO-V6.1
  avatar: 9.6, // Avatar — engineCost KINEO-AVATAR-220 (VEED ~$9.60)
  cinematic_hollywood: 11.85, // Kling 3 — este arquivo
  cinematic_omni: 8.5, // Omni Flash — engineCost KINEO-OMNI
  cinematic_s25: 13.7, // Seedance 2.5 — engineCost KINEO-S25-ESPERTA
}
export const FAST_USD_PER_CREDIT = 0.066

/** Worst-case provider cost (USD) a user can extract from a grant of N credits.
 *  KINEO-COGS-H3-2026-08-20 — o pior motor agora é o H3 (45cr, $0.116/cr), não
 *  o Seedance (20cr). A conta gasta o máximo possível no pior motor e joga o
 *  resto no Fast, que é o mais barato por crédito. */
export function worstCaseCogsUsd(credits: number): number {
  const WORST_ENGINE_CREDITS = 45 // MiniMax H3 (reconferido KINEO-PRECOS-CLIPES-KLING25-1610: o Kling 2.5 a 75 cr fica abaixo)
  const worstRenders = Math.floor(credits / WORST_ENGINE_CREDITS)
  const leftover = credits % WORST_ENGINE_CREDITS
  return worstRenders * WORST_ENGINE_CREDITS * WORST_CASE_USD_PER_CREDIT + leftover * FAST_USD_PER_CREDIT
}

/** Stripe standard card pricing: 2.9% + $0.30. USD only — used for margin math. */
export function netAfterStripeUsd(grossUsd: number): number {
  return grossUsd * 0.971 - 0.30
}

// Recurring monthly credit grant per paid plan. Autopilot's 400 is sized so a
// daily Short (30 Fast renders = 30 credits) leaves the customer plenty of
// manual headroom without ever letting the plan go underwater: even if all 400
// were burned on Seedance the COGS is $46.80 against ~$290 net.
// KINEO-TRIAL-1DOLAR-LIGADO-2026-09-07 — o que o trial PAGO de $1 (7 dias, Creator)
// concede no ato. O desenho de 20/08 dizia 80 (= 4 filmes Seedance) e o custo
// aceito era ate $6,44 por trial; o cap do trial GRATIS caiu para 25 depois, e
// TRIAL_GRANT_CREDITS passou a valer 25 — pagar $1 para receber o mesmo que o
// gratis da nao faz sentido. Por isso o trial de cartao tem numero proprio.
// Anti-abuso: 1 por conta (has_paid no checkout) + missing_payment_method=cancel.
export const CARD_TRIAL_GRANT_CREDITS = 80
// ═══ KINEO-RESTAURACAO-2026-09-09 — O TRIAL DE $1 ESTÁ DESLIGADO ═══
// Fundador (09/09 18h): "tira esse negócio de 1 dólar, isso só nos atrapalha,
// deixa mais confuso em vez de mais claro". Medido: 9 tentativas na história,
// 0 sessões abertas até 09/09 12:03 (bug), 0 pagamentos depois. Este é o ÚNICO
// interruptor: o cobrador (app/api/stripe/checkout) ignora `?trial=1`, e toda
// superfície que oferecia o $1 (pricing, pós-vídeo, modais, e-mail de entrega)
// lê esta constante antes de renderizar. A entrada da casa voltou a ser o trial
// grátis (lib/reverseTrial.ts TRIAL_CREDIT_CAP) com todo motor aberto.
export const CARD_TRIAL_LIVE = false
/** "then $19/mo" — nunca digitado: sai de TIER_PRICES.basic (USD-only). */
export const CARD_TRIAL_THEN_LABEL = `then ${TIER_PRICES.basic.usd / 100}/mo`
export const CARD_TRIAL_SECONDARY_LABEL = `or try Creator for 7 days — $1, ${CARD_TRIAL_THEN_LABEL} →`

// KINEO-TRIAL-1DOLAR-NA-ENTREGA-2026-09-07 — os dois números que a PORTA de $1
// promete na tela, num lugar só. Até aqui eles existiam apenas como constantes
// locais dentro de `app/api/stripe/checkout/route.ts` (`TRIAL_ENTRY_FEE_CENTS`
// e `TRIAL_DAYS`), invisíveis para qualquer superfície que quisesse ANUNCIAR a
// oferta. Uma tela que digita "$1" à mão enquanto o servidor cobra outra coisa
// é a definição de vitrine que mente — e esta casa já pagou por isso.
//
// ⚠️ `..._ENTRY_FEE_MINOR` é em unidade MENOR da moeda RESOLVIDA, porque é
// exatamente assim que o servidor o usa (`unit_amount` do `add_invoice_items`,
// junto de `currency`). Em USD são $1,00; em BRL, R$ 1,00. Não é um valor em
// dólar convertido — é 100 unidades menores na moeda de quem compra. Por isso
// o rótulo tem de sair de `formatCheckoutMoney(currency, ...)` e NUNCA de uma
// string com cifrão digitada na tela.
//
// O guardião `scripts/test-clean-film-trial-door.mjs` lê o route.ts e falha se
// os literais de lá divergirem destes — é o que impede a cópia de envelhecer.
export const CARD_TRIAL_ENTRY_FEE_MINOR = 100
export const CARD_TRIAL_DAYS = 7

export const TIER_CREDITS: Record<CheckoutPlanTier, number> = {
  // ═══ KINEO-PRICING-V6-2026-08-19 — O GRANT FOI RECALIBRADO PELO CONSUMO ═══
  // O preço só pôde cair porque o grant desceu junto, e o grant só pôde
  // descer porque NINGUÉM o consumia. Medido em 19/08, o que cada assinante
  // pagante realmente usou do que recebeu:
  //     gapozweb    Starter  60cr → usou 43   (72%)
  //     akajitin    Starter  60cr → usou 38   (63%)
  //     valos87196  Creator 140cr → usou 67   (48%)
  //     noelrss21   Creator 140cr → usou 52   (37%)
  //     den.higgins Creator 140cr → usou  0   ( 0%)
  // O Creator entregava TRÊS VEZES o que o cliente mais faminto retirava.
  // Isso não era generosidade: era margem paga por um valor que ninguém
  // levava embora — e era exatamente o que impedia o preço de $15.
  //
  // Cortar 140 → 90 não tira nada de NENHUM cliente atual (o recordista pegou
  // 67). Trocamos um número de vitrine que ninguém consome por uma redução de
  // preço de 25% que todo mundo vê.
  //
  // MARGENS NO PIOR CASO (tudo gasto no Seedance, $0,117/cr — o motor mais
  // caro do catálogo), calculadas com worstCaseCogsUsd + netAfterStripeUsd:
  //     Starter $7  / 40cr  → líquido $6.50  · COGS $4.68  · +$1.82 (28%)
  //     Creator $15 / 90cr  → líquido $14.26 · COGS $9.86  · +$4.40 (31%)
  //     Studio  $29 / 160cr → líquido $27.86 · COGS $18.72 · +$9.14 (33%)
  // Comparação com a V5, que era pior do que aparentava: Studio rodava a 3%
  // de margem no pior caso ($39.90/320cr). A V6 é mais barata para o cliente
  // E mais segura para a casa.
  //
  // O pior caso é grade de proteção, não previsão: o uso real é dominado pelo
  // Kineo 1 (138 renders contra 73 do Seedance em 7 dias), então a margem
  // efetiva é bem maior. Com 6 assinantes, um único usuário pesado custa mais
  // que um mês inteiro de MRR — por isso o piso é o pior caso.
  // ⚠️ KINEO-LADDER-FIX-2026-08-19 — STUDIO SUBIU DE 160 PARA 180 CRÉDITOS.
  //
  // A primeira versão da V6 QUEBROU A ESCADA e só apareceu quando o fundador
  // pediu o preço por crédito. Com Studio a 160cr o $/cr ficava assim:
  //     Starter $0.1750 · Creator $0.1667 · Studio $0.1812  ← invertido
  // Ou seja: quem pagava $29 comprava crédito MAIS CARO que quem pagava $15.
  // Isso destrói a razão de existir do degrau de cima — a promessa implícita
  // de uma escada é que subir compra volume mais barato, e um cliente atento
  // faz essa conta em trinta segundos. O movimento racional dele viraria
  // "fico no Creator e compro top-up", que é exatamente a inversão que o
  // invariante (1) guarda entre plano e top-up mas NÃO guarda entre planos.
  //
  // 180cr devolve a ordem correta, decrescente como deve ser:
  //     Starter $0.1750 → Creator $0.1667 → Studio $0.1611
  // Custo: 20 créditos de margem no cenário ruim (33% → 24% no pior caso,
  // ~50% no mix real). Segue oito vezes acima dos 3% que o Studio da V5 tinha,
  // e 180 mantém verdadeira a promessa que sustenta o plano premium: um filme
  // Kling 3 (150cr) por mês com folga.
  // KINEO-PLANOS-9-19-29-2026-09-08 — 60 = "3 films a week" (12 Kineo 1 ou 3 Seedance);
  // 150 = "1 film a day" (30 Kineo 1 + 2 Seedance); 180 = Studio como estava (piso de margem).
  // KINEO-CREDITOS-B-0511 [fundador 05/11, "1 sim"; contas em docs/PROPOSTA-CREDITOS-B-E-MOTORES-2026-11-05.md] — 40 / 150 / 470, com os mesmos US$ 9 / 19 / 59. Era 40 / 85 / 280 (KINEO-PRECO-MERCADO-0411). Quem já assina pelo preço de hoje recebe o grant novo na próxima recarga.
  // KINEO-STUDIO39-OMNI16-0812 [dono 08/12 "A e A"] — Studio 470 → 320 com o preço de US$ 39. Quem paga US$ 59 segue com 470 (LEGACY_STUDIO_59_0812_CREDITS).
  starter: 40,
  basic: 150,
  pro: 320,
  autopilot: 400,
  // KINEO-AUTOPILOT-LITE-2026-09-16 — 160: os ~5 episódios semanais do mês saem do mesmo saldo (Kineo 1 = 5 cr
  // cada) e sobra folga para filmes manuais em qualquer motor. Pior caso (tudo em Seedance): 160 × $0,117 ≈ $18,7
  // contra ~$56 líquidos — o invariante (3) confere.
  autopilot_lite: 160,
  // KINEO-BUSINESS-84-2026-10-09 — 500: ≈ 12 anúncios de 15 s no nível Commercial (41 cr, lib/ads/v2Tiers.ts). A copy
  // nunca digita o 12: lib/businessPlan.ts deriva floor(500 / 41). Pior caso (tudo no motor mais caro): o invariante (3).
  business: 500,
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-PRICING-V7-2026-09-09 — $14 / $29 / $59 com 60 / 150 / 300 (fundador,
// 08/09 20h: "aumentar todos os planos para ficarem compatíveis" com os pares,
// mantendo MAIS filmes que eles). Quem assinou antes paga o preço antigo — a
// Stripe cobra o que está na assinatura — e a renovação recebe o grant que
// ESSE preço comprava, nunca o novo: Studio a $29 segue com 180, não 300.
// A régua é o valor pago na fatura contra o preço vigente do plano.
// ═══════════════════════════════════════════════════════════════════════════
export const LEGACY_TIER_CREDITS_V6: Record<CheckoutPlanTier, number> = {
  starter: 60,
  basic: 150,
  pro: 180,
  autopilot: 400,
  autopilot_lite: 160,
  business: 500, // KINEO-BUSINESS-84-2026-10-09 — sem preço legado: toda fatura do Business comprou 500
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-PRECO-V8-A-2026-09-28 — O GRANT LEGADO DEPENDE DO QUE A FATURA COMPROU.
// A régua "pagou menos que o vigente → V6" foi escrita quando o preço subiu
// JUNTO com o grant (V7: Studio $29/180 → $59/300). Na V8 só o preço sobe:
// quem assinou na V5 restaurada (990/1990/3990, de 09/09 a 28/09) comprou
// exatamente os 60/150/300 de hoje, e cairia para 60/150/180 na primeira
// renovação depois da subida. Escada por valor pago, em USD (a versão em
// reais mora no módulo de liquidação, com a tabela BRL — ele importa daqui,
// nunca o contrário):
//   · fatura ≥ preço V5 do plano (990/1990/3990; anual 10×) → 60/150/300;
//   · abaixo disso (V6: $7/$15/$29, ou V7 $14/$29)           → 60/150/180.
// ═══════════════════════════════════════════════════════════════════════════
export const LEGACY_V5_PRICES_USD: Record<CheckoutTier, number> = {
  starter: 990,
  basic: 1990,
  pro: 3990,
}
export const LEGACY_TIER_CREDITS_V5: Record<CheckoutPlanTier, number> = {
  starter: 60,
  basic: 150,
  pro: 300,
  autopilot: 400,
  autopilot_lite: 160,
  business: 500, // KINEO-BUSINESS-84-2026-10-09 — sem preço legado: toda fatura do Business comprou 500
}

/** KINEO-ANUAL-30-2026-10-08 — o anual de 40% off (checkout de 05/10 a 08/10: $92,90 / $215 / $395; troca por e-mail
 *  a partir do mensal V8-A: $93 / $215 / $395) comprou o grant de 60/150/300. Com o anual vigente em $108 / $250 / $460,
 *  toda fatura dessas fica ABAIXO do vigente e cai na escada legada da recarga anual: sem este degrau, o Studio de $395
 *  (abaixo do piso V5 anual, $399) leria como V6 (180) — e a ferramenta de troca recusaria o Studio de $54,90 com
 *  "credits_would_change", quebrando a oferta de 40% que segue valendo. */
export const LEGACY_ANNUAL_40OFF_PRICES_USD: Record<CheckoutTier, number> = {
  starter: 9290,
  basic: 21500,
  pro: 39500,
}

// ═══ KINEO-STUDIO39-OMNI16-0812 — O STUDIO DE US$ 59 / 470 VIRA DEGRAU LEGADO ═══
// [dono 08/12 ~23:30: "A e A"] O Studio passou a US$ 39 / 320. Quem comprou o Studio de US$ 59 (05/11 → 08/12) comprou 470 e
// mantém 470 em toda renovação: os valores EXATOS que esse preço cobrou — mensal, anual normal (30%) e anual de boas-vindas (50%).
// Sem este degrau, a fatura de US$ 59 cairia na escada V5 (≥ 3990 → 300) e o assinante perderia 170 créditos por mês.
// Valor diferente destes (cupom, 1º mês com desconto) segue a escada de antes, como já seguia com o Studio a US$ 59.
// Em reais, o espelho mora no módulo de liquidação em reais (LEGACY_STUDIO_59_0812_BRL_MINOR): os guardiões carregam aquele módulo com
// este stubado. A recarga anual em reais lê a lista de reais daqui (LEGACY_STUDIO_59_0812_BRL_ANUAL).
export const LEGACY_STUDIO_59_0812_USD_MINOR: readonly number[] = [5900, 49600, 35400]
export const LEGACY_STUDIO_59_0812_BRL_ANUAL: readonly number[] = [247790, 176990]
export const LEGACY_STUDIO_59_0812_CREDITS = 470

/** KINEO-STUDIO39-OMNI16-0812 — Dodo e PayPal (os trilhos alternativos) concedem o grant de hoje do plano (TIER_CREDITS), como sempre;
 *  a ÚNICA exceção é a mesma degrau legado da Stripe: a cobrança do Studio de US$ 59 (mensal, anual ou boas-vindas, o valor EXATO em
 *  centavos de dólar) segue com 470. Valor ausente ou outro valor = o grant de hoje (o comportamento de antes destes trilhos). */
export function creditosDoTrilhoAlternativo0812(tier: CheckoutTier, valorPagoUsdMinor: number | null | undefined): number {
  if (tier === 'pro' && typeof valorPagoUsdMinor === 'number' && LEGACY_STUDIO_59_0812_USD_MINOR.includes(valorPagoUsdMinor)) return LEGACY_STUDIO_59_0812_CREDITS
  return TIER_CREDITS[tier]
}

/** Grant de quem paga MENOS que o vigente, pelo valor da fatura em USD (mensal; ou anual = o menor entre 10× o piso V5 e o
 *  anual de 40% off). */
export function legacyCreditsForUsd(tier: CheckoutPlanTier, amountPaidMinor: number, billing: 'monthly' | 'annual' = 'monthly'): number {
  if (tier === 'pro' && LEGACY_STUDIO_59_0812_USD_MINOR.includes(amountPaidMinor)) return LEGACY_STUDIO_59_0812_CREDITS // KINEO-STUDIO39-OMNI16-0812
  if (tier === 'starter' || tier === 'basic' || tier === 'pro') {
    // ⚠ KINEO-ANUAL-40OFF-2026-10-05 — o anual vigente do Studio (40% off, $395) ficou ABAIXO deste piso ($399).
    // HOJE é inofensivo: annualRefillCredits só chama esta régua para fatura MENOR que o anual vigente, e quem paga
    // $395 recebe o grant vigente (300). Mas no dia em que o anual SUBIR, um assinante de $395 leria como "V6" (180):
    // quem reprecificar o anual tem de acrescentar o anual 40% off como degrau legado aqui.
    // KINEO-ANUAL-30-2026-10-08 — o dia chegou: o anual subiu para 30% off ($460) e o degrau entrou. O piso do anual é o
    // MENOR entre os dois preços que compraram 60/150/300 (V5 10× e o anual 40% off); abaixo dele, V6. Quem reprecificar
    // o anual de novo acrescenta aqui o degrau do anual que sai.
    const floorV5 = billing === 'annual'
      ? Math.min(LEGACY_V5_PRICES_USD[tier] * 10, LEGACY_ANNUAL_40OFF_PRICES_USD[tier])
      : LEGACY_V5_PRICES_USD[tier]
    if (amountPaidMinor >= floorV5) return LEGACY_TIER_CREDITS_V5[tier]
  }
  return LEGACY_TIER_CREDITS_V6[tier]
}

export function renewalCreditsFor(tier: CheckoutPlanTier, amountPaidMinor: number | null | undefined): number {
  // KINEO-BUSINESS-84-2026-10-09 — o Business compara com o próprio preço (8400); abaixo dele o legado também é 500 (nunca subconcede).
  const current = tier === 'autopilot' ? AUTOPILOT_PRICES.usd : tier === 'autopilot_lite' ? AUTOPILOT_LITE_PRICES.usd : tier === 'business' ? BUSINESS_PRICES.usd : TIER_PRICES[tier].usd
  if (tier === 'starter' || tier === 'basic' || tier === 'pro') {
    // KINEO-PRECO-MERCADO-0411 — o preço CAIU: 9,90 / 19,90 ficaram ACIMA do vigente e a régua "abaixo do vigente = legado" daria 40 / 85 a quem comprou 60 / 150.
    // Agora só o preço novo (mensal ou anual) recebe o grant novo; qualquer outro valor segue a escada do que comprou.
    // KINEO-OFERTA-3H-0411 — o anual de boas-vindas também é preço de hoje (mesmo grant).
    if (typeof amountPaidMinor === 'number' && amountPaidMinor > 0 && amountPaidMinor !== current && amountPaidMinor !== ANNUAL_PRICES[tier].usd && amountPaidMinor !== ANNUAL_WELCOME_PRICES[tier].usd) {
      return legacyCreditsForUsd(tier, amountPaidMinor, 'monthly')
    }
    return TIER_CREDITS[tier]
  }
  if (typeof amountPaidMinor === 'number' && amountPaidMinor > 0 && amountPaidMinor < current) {
    return legacyCreditsForUsd(tier, amountPaidMinor, 'monthly')
  }
  return TIER_CREDITS[tier]
}

// KINEO-PRICING-V3D-2026-07-26 — DEFECT (b). The intro coupon sells the FIRST
// month of Creator for $9.90 (net $9.31) but used to hand over the full 150
// credits. 150 credits buys 7 Seedance renders + 10 Fast = $16.88 of provider
// spend, i.e. −$7.57 on month one, and it also puts a 150-credit Hollywood
// render ($8.90–10.20) in reach for $9.90. The intro month now grants 50
// credits: worst case 2 Seedance + 10 Fast = $5.18, leaving +$4.13 (44%), and
// Hollywood/Avatar/Veo/Sora are all structurally out of reach.
// APPLIES TO THE FIRST INVOICE ONLY — renewals grant TIER_CREDITS.
export const INTRO_CREDITS: Record<CheckoutIntroTier, number> = {
  // KINEO-NO-INTRO-2026-08-17 — sem mês com desconto em nenhum plano: o grant
  // do 1º mês é sempre o grant cheio do plano.
  // KINEO-PRICING-V6-2026-08-19 — e por isso ele TEM de acompanhar TIER_CREDITS.
  // O invariante pegou esta linha esquecida: com o preço já em $7/$15 e o grant
  // do 1º mês ainda em 60/140, os SKUs `intro:starter` e `intro:basic` ficavam
  // abaixo do custo no pior caso (net $6.50 vs COGS $7.02; $14.26 vs $16.38) —
  // ou seja, o primeiro mês de todo assinante novo seria prejuízo. É o tipo de
  // erro que só aparece em produção, no extrato, um mês depois.
  starter: 40,
  basic: 150, // KINEO-CREDITOS-B-0511
}

// KINEO-PRICING-V3D-2026-07-26 — DEFECT (a). The entry packs used to grant 10
// credits. 10 credits does buy 10 Fast videos (Fast = 1 credit for a paying
// account), so the copy was not lying — but the cheapest GENERATIVE engine
// (Seedance) costs 20, so the first dollar a customer ever spent with us
// bought exactly zero AI videos. Both packs now clear that bar.
//   $2.90 → net $2.516; 20 cr = 1 Seedance ($2.34)            → +$0.18 (7.0%)
//   $4.90 → net $4.458; 30 cr = 1 Seedance + 10 Fast ($2.84)  → +$1.62 (36.3%)
// NOTE FOR THE NEXT PERSON: "two or three AI videos for $4.90" is arithmetically
// impossible. 50 credits = 2 Seedance = $4.68 worst case, which is −$0.22 on a
// $4.90 sale. 30 is the ceiling at this price point.
// ═══ KINEO-PASSE-AVULSO-2026-10-05 — O PACK VIRA "UM FILME, SEM ASSINATURA" ═══
// Decisão do fundador (04-05/10, Pacote 2): com o Seedance 1.5 a 35 cr, o pack de
// $4,90/30 cr deixou de comprar um filme de 60 s. O passe avulso passa a ser
// US$ 4,99 por 35 créditos = EXATAMENTE um filme Seedance 1.5 de 60 s.
// Pior caso (invariante 2): líquido $4,55 contra COGS $2,31 (35 cr no Fast, H3
// não cabe) → +$2,24; custo real do filme Seedance 60 s ≈ $3,30 (clipPricing) → +$1,25.
export const PACK_CREDITS = {
  /** ?pack=starter — o passe avulso: US$ 4,99 = 1 filme Seedance 1.5 de 60 s. */
  starter: 35,
  /** ?pack=starter290 — the dormant $2.90 offer (lib/flags.ts OFFER_290_ENABLED). Anuncia um filme de 35 s. */
  starter290: 25,
} as const

/**
 * KINEO-PASSE-AVULSO-2026-10-05 — a duração do filme que cada SKU avulso ANUNCIA.
 * O invariante (2) prova cada pack contra ESTA duração (antes era 60 s para todos):
 * o starter290 (25 cr, dormente) cabe um Seedance de 35 s (21 cr), não um de 60 s (35 cr).
 * Toda copy desses SKUs que falar em duração lê daqui.
 */
export const PACK_ADVERTISED_SECONDS = {
  starter: 60,
  starter290: 35,
  ads_pass: 60,
} as const

// KINEO-VENDER-O-VIDEO-2026-08-21 — o preço do pacote avulso mora aqui porque
// a TELA passou a mostrá-lo. Antes ele só existia dentro de
// app/api/stripe/checkout/route.ts (PACK_PRICES), invisível para o client, e
// eu quase escrevi "$4.90" cravado no JSX — que é exatamente o defeito que
// este repositório já pegou duas vezes (o `20` do Seedance e o `25` do
// Starter). Preço que aparece em tela e preço que a Stripe cobra têm de sair
// da MESMA linha.
/** ?pack=starter — valor em centavos. Espelha PACK_PRICES.usd do checkout.
 *  KINEO-PASSE-AVULSO-2026-10-05 — 490 → 499 (US$ 4,99 por 1 filme de 60 s). */
export const PACK_PRICE_MINOR: Record<CheckoutCurrency, number> = { usd: 499 }

/** ?pack=starter290 — valor em centavos (dormente). Espelha PACK290_PRICES do checkout. */
export const PACK290_PRICE_MINOR: Record<CheckoutCurrency, number> = { usd: 290 }

/** Preço que o pack de US$ 4,90 cobrava até 05/10 — só para o fallback por valor do webhook (sessões antigas). */
export const LEGACY_PACK_STARTER_PRICE_MINOR_490 = 490
/** Créditos que esse pack antigo concedia (30). */
export const LEGACY_PACK_STARTER_CREDITS_490 = 30

/** "$4.99" — formatado para copy. */
export function packPriceLabel(currency: CheckoutCurrency = 'usd'): string {
  return `$${(PACK_PRICE_MINOR[currency] / 100).toFixed(2)}`
}

// ═══ KINEO-RECARGA-ASSINANTE-1111 [fundador 11/11: "Aprovado pode fazer" — 60 créditos por US$ 9, só para assinante que zerou] ═══
// O PREÇO E OS CRÉDITOS da recarga (o botão e a barra) moram em lib/credits/creditSlider.ts (RECARGA_ASSINANTE_1111 e a
// escada) — módulo puro, porque dezenas de guardiões carregam ESTE arquivo com uma lista fixa de imports (um import novo
// aqui os quebraria). A margem e o "mais caro por crédito que o plano mais barato" são provados em TODOS os degraus por
// scripts/test-barra-de-creditos-2026-09-23.mjs e scripts/test-recarga-assinante-1111.mjs. Aqui fica só o que depende do
// custo dos motores:
/** O filme mais barato que um assinante consegue fazer: Seedance 1.5 de 15 s ('cinematic_ai', conta paga) — hoje 9 créditos
 *  (o mesmo SEEDANCE_SHORT_FILM_CREDITS de lib/marketingPrice.ts). Saldo abaixo disto = "não consegue gerar" = vê o botão.
 *  Função (e não constante) porque dezenas de guardiões carregam este arquivo com engineCost stubado. */
export function recargaAssinanteMinFilmCredits(): number {
  return creditCostForDuration('cinematic_ai', true, 15)
}

// ═══ KINEO-REGIAO-FILME-199-1011 [fundador 10/11: "1.99 1 filme!"] — UM filme de 15 s por US$ 1,99, pagamento ÚNICO ═══
// Só para conta 'region_paid_only' de IN/PK/NG que nunca pagou, uma vez por conta (regras em lib/growth/regiaoFilme199.ts;
// checkout em lib/stripe/regiaoFilme199Checkout.ts; webhook Path A). PREÇO E CRÉDITOS SÓ AQUI — o checkout, o webhook e a
// faixa do /pricing leem estas linhas. USD para todo mundo (sem moeda local: nem ?currency= muda a cobrança deste SKU).
// Os créditos NÃO são digitados: são o custo pago do filme que o Starter faz a 15 s (Seedance 1.5 = 'cinematic_ai'),
// creditCostForDuration('cinematic_ai', true, 15) — hoje 9. Função (e não constante) porque dezenas de guardiões carregam
// este arquivo com engineCost stubado: nada de conta no topo do módulo.
// POR CRÉDITO: US$ 1,99 / 9 = 0,221 — um pouco ABAIXO do Starter (US$ 9 / 40 = 0,225). Nenhum invariante deste arquivo
// barra isso (o (1) só compara TOP-UPS com o plano); é escolha consciente do fundador: primeira compra, uma vez por conta,
// 3 países. O invariante (9) abaixo prova a margem com a taxa de cartão INTERNACIONAL.
export const REGIAO_FILME_199_PRICE_MINOR: Record<CheckoutCurrency, number> = { usd: 199 }
export const REGIAO_FILME_199_QUALITY = 'cinematic_ai' as const
export const REGIAO_FILME_199_SECONDS = 15
export function regiaoFilme199Credits(): number {
  return creditCostForDuration(REGIAO_FILME_199_QUALITY, true, REGIAO_FILME_199_SECONDS)
}
/** "$1.99" — a ÚNICA forma de o preço deste SKU chegar a um texto. */
export function regiaoFilme199PriceLabel(): string {
  return `$${(REGIAO_FILME_199_PRICE_MINOR.usd / 100).toFixed(2)}`
}
/** Stripe, cartão INTERNACIONAL (Índia/Paquistão/Nigéria pagam com cartão emitido fora dos EUA): 2,9% + 1,5% de cartão
 *  internacional = 4,4% + US$ 0,30. Mais conservador que netAfterStripeUsd (2,9% + 0,30), que vale para os outros SKUs. */
export const REGIAO_FILME_199_STRIPE_PERCENT = 0.044
export const REGIAO_FILME_199_STRIPE_FIXED_USD = 0.3
export function netAfterStripeIntlUsd(grossUsd: number): number {
  return grossUsd * (1 - REGIAO_FILME_199_STRIPE_PERCENT) - REGIAO_FILME_199_STRIPE_FIXED_USD
}
/** O pior custo de fornecedor dos créditos deste SKU: o MAIOR entre (a) worstCaseCogsUsd de sempre, (b) todos os créditos
 *  ao pior US$/crédito da casa e (c) o filme anunciado (Seedance 15 s) pela fatura real do Seedance 60 s proporcional. */
export function regiaoFilme199WorstCogsUsd(credits: number = regiaoFilme199Credits()): number {
  return Math.max(
    worstCaseCogsUsd(credits),
    credits * WORST_CASE_USD_PER_CREDIT,
    (WORST_CASE_FILM_COSTS[REGIAO_FILME_199_QUALITY] ?? 0) * (REGIAO_FILME_199_SECONDS / 60),
  )
}

// KINEO-PRICING-V3D-2026-07-26 — DEFECT (c). Top-ups are sold ONLY to existing
// subscribers, so they must cost MORE per credit than the subscription they sit
// on top of; otherwise the rational move for a Creator/Studio subscriber is to
// buy the plan once and then top up forever, and we sell credits below our own
// cheapest shelf price. That invariant was inverted:
//   Creator  $24.90 / 150 = $0.1660 / cr
//   Studio   $37.90 / 200 = $0.1895 / cr   ← cheapest paid plan per credit
//   topup40  $5.90  /  40 = $0.1475 / cr   ← BELOW both
//   topup120 $12.90 / 120 = $0.1075 / cr   ← BELOW both, by 35%
// The SKU IDS ARE PRESERVED — they are the ?pack= URL keys and appear in
// GenerateClient. The grants shrink to restore the invariant:
//   topup40  $5.90  / 30 = $0.1967 / cr  (+3.8% vs Studio, +18.5% vs Creator)
//   topup120 $12.90 / 65 = $0.1985 / cr  (+4.8% vs Studio, +19.6% vs Creator)
// Worst-case margins: +$2.59 (48%) and +$4.96 (41%).
/** KINEO-PRECO-MERCADO-0411 — fundador 04/11: "não quero mais top ups". Crédito só vem de plano. true reabre a venda; o preço precisaria subir (invariante 1). */
export const TOPUPS_LIVE = false as boolean
export const TOPUP_CREDITS = {
  topup40: 30,
  topup120: 65,
  // ⚠ KINEO-PRICING-V6-2026-08-19 — topup100 CAIU DE 100 PARA 75 CRÉDITOS.
  // Não é mesquinharia, é o invariante (1) fazendo o trabalho dele: com o
  // Creator a $15/90cr ($0.1667/cr), um top-up de $14.90 por 100 créditos
  // sairia a $0.1490/cr — MAIS BARATO que a assinatura que ele deveria
  // complementar. O movimento racional do cliente viraria "assino o Starter e
  // compro top-up pra sempre", e a gente estaria vendendo crédito abaixo da
  // própria prateleira mais barata. A 75cr ele volta para $0.1987/cr, em linha
  // com os outros dois (0.1967 e 0.1985), e o efeito Goldilocks continua de pé:
  // +$2 sobre o topup120 compra +10 créditos.
  // KINEO-TOPUP100-2026-08-17 (aprovado): o pacote-ancora — 100 creditos
  // (5 AI videos) por \$14.90 = \$0.149/cr. Efeito Goldilocks: o topup120
  // (65cr por \$12.90) vira decoy; +\$2 compra +35cr. Margem ~80% (COGS
  // ~\$0.03/cr). Segue 43% acima do \$/cr do Creator — nunca canibaliza a
  // assinatura.
  topup100: 75,
  // ═══ KINEO-TOPUP300-2026-08-20 — O PACOTE QUE COMPRA O NOSSO MELHOR MOTOR ═
  // Pedido do fundador, e ele nasceu de um defeito de desenho que só ficou
  // visível quando ele perguntou "existe top-up de 150?": NÃO existia. Tínhamos
  // o Kling 3 (150cr) na vitrine — nos cards da home, no vídeo que o fundador
  // posta — e nenhum jeito limpo de comprá-lo avulso. Quem quisesse um precisava
  // somar dois pacotes e ficar com troco. Fricção no exato momento em que a
  // pessoa JÁ decidiu gastar.
  // 300 = DOIS filmes Kling 3, que é como o fundador pediu e é melhor unidade:
  // um filme é teste, dois é uso.
  topup300: 300,
} as const

export type TopupId = keyof typeof TOPUP_CREDITS

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-BULK-2026-07-27 — PACOTES DE ATACADO. Escada APROVADA pelo fundador em
// 27/07/2026 (docs/DECISIONS.md). Preços NÃO negociáveis aqui.
// ═══════════════════════════════════════════════════════════════════════════
// Por que existem: 713 cadastros produziram 4 compras avulsas e ZERO assinaturas
// recorrentes em ~3 meses. O ICP que paga quer vídeo pronto, não ferramenta.
// A escada $7,58–$9,90 por vídeo cai dentro da faixa de editor humano iniciante
// ($5–20/Short) praticada hoje em Fiverr/Upwork/Kwork — a primeira vez que o
// preço da Kineo coincide com um mercado que já transaciona.
//
// ── SÓ USD, DE PROPÓSITO ───────────────────────────────────────────────────
// Os outros SKUs têm preço em BRL e INR. Estes não. O fundador aprovou QUATRO
// números, em dólar. Inventar multiplicadores de BRL/INR para um SKU de atacado
// seria eu definindo preço, o que não é decisão de Development (AGENTS.md §7).
// Um comprador fora dos EUA paga em USD — o Stripe cobra normalmente. Se um dia
// houver demanda medida por moeda local, é o fundador quem escreve os números.
//
// ── FOLGA DE CRÉDITO: +20%, MÍNIMO +2 ──────────────────────────────────────
// Fast custa 1 crédito para conta paga (creditCostFor('fast', true)), e o
// webhook marca has_paid=true nesta mesma compra. Então "10 vídeos" seriam 10
// créditos exatos — e é aí que mora o problema.
//
// Um render que trava NÃO devolve o crédito na hora. O reembolso ao vivo cobre
// as falhas terminais, mas o caso "travado" só é varrido por
// sweepStuckRenderDebits(), que roda uma vez por dia (app/api/cron/refund-sweep).
// Com crédito exato, UM render travado deixa o comprador de "10 vídeos" parado
// no nono por até 24h. Ele não lê isso como "o sistema vai me reembolsar", lê
// como "paguei 10 e recebi 9".
//
// É o mesmo raciocínio, e a mesma justificativa, de AUTOPILOT_PILOT_CREDITS = 60
// para um pior caso de 56: a folga não é generosidade, é o que impede a promessa
// de quebrar por aritmética. Aqui ela é barata — cada crédito extra vale $0,05
// em Fast, e a checagem de margem no fim deste arquivo cobre o caso em que o
// comprador gasta a folga inteira no motor MAIS CARO do catálogo.
//
// ⚠️ Crédito é UNIVERSAL: nada impede o comprador de gastar em Seedance (20 cr)
// em vez de Fast (1 cr). A partir de bulk20 a folga sozinha já compra 1 vídeo de
// IA. Isso é escolha do cliente e a margem aguenta (ver invariante 5), mas é uma
// decisão de produto que vale revisitar se o atacado virar o carro-chefe.
export type BulkPackId = 'bulk10' | 'bulk20' | 'bulk30' | 'bulk50'

/** Folga sobre o número de vídeos vendido. Ver o bloco acima. */
export const BULK_HEADROOM_RATIO = 0.2

// KINEO-PRICING-V7-2026-09-09 — o pack vendia "N vídeos Fast" com N + folga
// créditos, da época em que o Fast custava 1 crédito. O Kineo 1 de 60 s custa
// KINEO1_60S_CREDITS hoje: 12 créditos compravam 2 filmes de um pack "de 10".
// Agora o pack promete N filmes Kineo 1 de 60 s e concede o que isso custa,
// mais a folga.
const KINEO1_60S_CREDITS = creditCostForDuration('fast', true, 60)

/** Créditos concedidos por um pacote de N filmes Kineo 1 de 60 s, já com a folga. */
export function bulkCreditsFor(videos: number): number {
  const base = videos * KINEO1_60S_CREDITS
  return base + Math.max(KINEO1_60S_CREDITS * 2, Math.ceil(base * BULK_HEADROOM_RATIO))
}

export const BULK_PACKS: Record<BulkPackId, {
  /** Número de filmes Kineo 1 (60 s) vendido — é o que a copy promete. */
  videos: number
  /** Preço em centavos de dólar. V7 (09/09, fundador: "você escolhe"): acima
   *  do Starter por filme ($1,17) porque é sem assinatura, e acima do Creator
   *  por crédito ($0,193) — a regra da casa para tudo que é avulso. */
  usdMinor: number
  /** Créditos concedidos = videos + folga. */
  credits: number
}> = {
  bulk10: { videos: 10, usdMinor: 1900, credits: bulkCreditsFor(10) },
  bulk20: { videos: 20, usdMinor: 3500, credits: bulkCreditsFor(20) },
  bulk30: { videos: 30, usdMinor: 4900, credits: bulkCreditsFor(30) },
  bulk50: { videos: 50, usdMinor: 7500, credits: bulkCreditsFor(50) },
}

export const BULK_PACK_IDS = Object.keys(BULK_PACKS) as BulkPackId[]

export function isBulkPackId(raw: string | null | undefined): raw is BulkPackId {
  return typeof raw === 'string' && Object.prototype.hasOwnProperty.call(BULK_PACKS, raw)
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-BULK-2026-07-27 — COLISÃO DE VALOR ENTRE SKUs ONE-TIME.
// ═══════════════════════════════════════════════════════════════════════════
// O webhook tem um fallback POR VALOR para sessões que perderam a metadata
// (app/api/stripe/webhook/route.ts, Path A). Esse fallback só é seguro enquanto
// o valor identificar UM único SKU dentro da moeda.
//
// O atacado quebra isso: bulk10 custa $99, e AUTOPILOT_PILOT_PRICES.usd também
// é 9900. Os dois são mode:'payment' e os dois chegam ao mesmo bloco. Sem uma
// trava, uma sessão de bulk10 que perdesse a metadata cairia no fallback do
// piloto e sairia com plan='autopilot_pilot' — um plano de $299/mês entregue
// por um pacote de 10 vídeos.
//
// (ANNUAL_PRICES.starter.usd também era 9900, igual a bulk10. Hoje o anual é
// mode:'subscription' e nunca alcança o Path A — mas o comentário do webhook já
// avisava que isso é uma bomba-relógio se o anual virar pagamento único. Por
// isso os anuais entram na conta abaixo.)
//
// KINEO-PRICING-V6-2026-08-19 — 37900 SAIU DA LISTA. Ele estava aqui porque o
// anual do Studio custava $379 e empatava com o bulk50; na V6 o anual do Studio
// é $290, então 37900 tem um dono só. O invariante (6) reclamou sozinho —
// "entrada obsoleta bloqueia um fallback legítimo" —, e ele está certo: manter
// um valor não-ambíguo nesta lista faz o webhook RECUSAR creditar uma sessão de
// bulk50 que perdesse a metadata. Sobrou 9900, que segue empatando de verdade
// (bulk10 = piloto Autopilot = anual do Starter na V6).
//
// Esta lista é o contrato entre o preço e o webhook: para QUALQUER valor aqui,
// o webhook resolve SÓ por metadata.pack exata e NUNCA por valor.
// KINEO-PRICING-V7-2026-09-09 — bulk10 saiu de $99 (era o que colidia com o piloto de $99); a lista fica vazia até a próxima colisão real.
// KINEO-RESTAURACAO-2026-09-09 — o Starter anual ($99) colidia com o piloto de $99 e 9900 entrou na lista.
// KINEO-PRECO-V8-A-2026-09-28 — o Starter anual foi para 12900; 9900 voltou a ter UM dono (o piloto) e o
// invariante (6) exige que a entrada saia ("stale entries block a legitimate amount fallback"). Lista vazia até a
// próxima colisão real — o próprio invariante acusa quando ela nascer.
export const AMBIGUOUS_ONE_TIME_USD_AMOUNTS: ReadonlySet<number> = new Set<number>([])

/** true = este valor em USD não identifica um SKU sozinho. */
export function isAmbiguousOneTimeUsdAmount(amountMinor: number, currency: string | null | undefined): boolean {
  if ((currency ?? 'usd').toLowerCase().trim() !== 'usd') return false
  return AMBIGUOUS_ONE_TIME_USD_AMOUNTS.has(amountMinor)
}

/** USD price per credit of a recurring plan. Lower = better value for the user. */
export function planUsdPerCredit(tier: CheckoutPlanTier, region: PriceRegion = 'standard'): number {
  return monthlyPriceMinor(tier, 'usd', region) / 100 / TIER_CREDITS[tier]
}

/**
 * The cheapest per-credit rate any subscriber can get from a recurring plan.
 * Autopilot is excluded: its credits are a byproduct of a managed service, not
 * the thing being sold, and including it would make the floor meaningless.
 * Every top-up must price ABOVE this number.
 *
 * KINEO-REGIONAL-PRICING-2026-08-04 — a região `value` entra no cálculo. Os
 * top-ups NÃO têm preço regional, então o Creator regional ($19.90 / 150 cr =
 * $0.1327/cr) é agora o piso real do produto inteiro. Se um dia um top-up
 * descer abaixo disso, um assinante de país de menor renda passaria a comprar
 * crédito avulso mais barato que a própria assinatura — o invariante (1)
 * detecta isso porque este mínimo enxerga as duas regiões.
 */
export const CHEAPEST_PLAN_USD_PER_CREDIT: number = Math.min(
  planUsdPerCredit('starter'),
  planUsdPerCredit('basic'),
  planUsdPerCredit('pro'),
)

export const CURRENCY_DISPLAY: Record<CheckoutCurrency, {
  locale: string
  currencyCode: string
  label: string
}> = {
  usd: { locale: 'en-US', currencyCode: 'USD', label: 'USD' },
}

export function resolveCheckoutCurrency(_country: string | null | undefined): CheckoutCurrency {
  return 'usd'
}
// KINEO-PRICING-V6-2026-08-19 — a lista de países da região `value` foi
// REMOVIDA junto com a região. Ela tinha furos conhecidos que nunca fecharam
// (Zâmbia, Camarões e Macedônia do Norte de fora, com renda comparável a
// Quênia e Gana que estavam dentro) e cada furo era uma pessoa engajada
// vendo o preço cheio sem que ninguém percebesse. Manter uma lista de 18
// países atualizada à mão é uma dívida que a gente não tem tamanho para
// pagar — e o motivo dela deixou de existir quando a escada virou uma só.

/**
 * V6: existe uma tabela de preço só, então a região é sempre 'standard'.
 *
 * A função CONTINUA existindo — e não é vestígio preguiçoso. O /api/geo, o
 * /api/stripe/checkout e ~15 telas a chamam; mantê-la devolvendo o valor
 * único deixa a mudança de preço isolada de um refactor de assinatura no
 * caminho do dinheiro. Como `PriceRegion` agora tem um valor só, é
 * impossível esta função voltar a devolver outra coisa sem o tipo reclamar.
 */
export function resolvePriceRegion(_country: string | null | undefined): PriceRegion {
  return 'standard'
}

/** Narrowing para valores vindos da rede (/api/geo) — nunca confia no browser. */
export function coercePriceRegion(_raw: string | null | undefined): PriceRegion {
  return 'standard'
}

export function formatCheckoutMoney(currency: CheckoutCurrency, amountMinor: number): string {
  const config = CURRENCY_DISPLAY[currency]
  const fractionDigits = amountMinor % 100 === 0 ? 0 : 2 // KINEO-PRICING-LIMPO-0411 — fundador 04/11: "9, 19 e pro maior sem os centavos"
  return new Intl.NumberFormat(config.locale, {
    style: 'currency',
    currency: config.currencyCode,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / 100).replace(/\u00a0/g, ' ')
}

// ═══════════════════════════════════════════════════════════════════════════
// INVARIANTS — checked at import time in dev/test, never in production.
// ═══════════════════════════════════════════════════════════════════════════
// The three defects this push fixed were all "a comment asserted an invariant
// that the numbers stopped satisfying". A comment cannot fail. These can.
export function checkPricingInvariants(): string[] {
  const problems: string[] = []

  // (1) Every top-up costs MORE per credit than the cheapest recurring plan.
  for (const id of (TOPUPS_LIVE ? Object.keys(TOPUP_CREDITS) : []) as TopupId[]) { // KINEO-PRECO-MERCADO-0411: top-up fora de venda não tem o que provar
    const usd = TOPUP_USD_PRICES[id] / 100
    const perCredit = usd / TOPUP_CREDITS[id]
    if (perCredit <= CHEAPEST_PLAN_USD_PER_CREDIT) {
      problems.push(
        `${id} is $${perCredit.toFixed(4)}/credit, at or below the cheapest plan rate ` +
        `($${CHEAPEST_PLAN_USD_PER_CREDIT.toFixed(4)}/credit). Top-ups must cost MORE.`,
      )
    }
  }

  // (2) Every one-time entry pack buys at least one real Seedance video of the
  //     duration IT advertises (KINEO-PASSE-AVULSO-2026-10-05: per SKU, no longer
  //     60 s for all — starter290 advertises 35 s), and still nets positive
  //     against worst-case provider cost.
  const packSkus: Array<{
    id: string
    usdMinor: number
    credits: number
    advertisedQuality: Parameters<typeof creditCostForDuration>[0]
    advertisedSeconds: number
  }> = [
    { id: 'pack:starter', usdMinor: PACK_PRICE_MINOR.usd, credits: PACK_CREDITS.starter, advertisedQuality: 'cinematic_ai', advertisedSeconds: PACK_ADVERTISED_SECONDS.starter },
    { id: 'pack:starter290', usdMinor: PACK290_PRICE_MINOR.usd, credits: PACK_CREDITS.starter290, advertisedQuality: 'cinematic_ai', advertisedSeconds: PACK_ADVERTISED_SECONDS.starter290 },
    // KINEO-STUDIO-ADS-2026-09-25 — passe do Studio Ads: literal espelhado de lib/ads/offer.ts (ADS_PASS_USD_MINOR /
    // ADS_PASS_CREDITS); o guardião test-ads-servidor confere a igualdade. Anuncia Kineo 1, mas prova-se contra Seedance.
    // 28/09: passe B do fundador (90 cr pelo mesmo US$19,90).
    { id: 'pack:ads_pass', usdMinor: 1990, credits: 90, advertisedQuality: 'cinematic_ai', advertisedSeconds: PACK_ADVERTISED_SECONDS.ads_pass },
    // KINEO-REGIAO-FILME-199-1011 — o filme de 15 s por US$ 1,99 (a checagem com cartão internacional é a (9)).
    { id: 'pack:region_film_199', usdMinor: REGIAO_FILME_199_PRICE_MINOR.usd, credits: regiaoFilme199Credits(), advertisedQuality: REGIAO_FILME_199_QUALITY, advertisedSeconds: REGIAO_FILME_199_SECONDS },
  ]
  for (const sku of packSkus) {
    const advertisedVideoCost = creditCostForDuration(sku.advertisedQuality, true, sku.advertisedSeconds)
    if (sku.credits < advertisedVideoCost) {
      problems.push(
        `${sku.id} grants ${sku.credits} credits — below the ${advertisedVideoCost} needed for its advertised ${sku.advertisedSeconds}s video.`,
      )
    }
    const net = netAfterStripeUsd(sku.usdMinor / 100)
    if (net - worstCaseCogsUsd(sku.credits) < 0) {
      problems.push(`${sku.id} is below cost in the worst case (net $${net.toFixed(2)} vs COGS $${worstCaseCogsUsd(sku.credits).toFixed(2)}).`)
    }
  }

  // (3) Every recurring plan — and the discounted intro month — survives a
  //     customer who spends the entire grant on the worst engine available.
  const recurring: Array<{ id: string; usdMinor: number; credits: number }> = [
    { id: 'plan:starter', usdMinor: TIER_PRICES.starter.usd, credits: TIER_CREDITS.starter },
    { id: 'plan:basic', usdMinor: TIER_PRICES.basic.usd, credits: TIER_CREDITS.basic },
    { id: 'plan:pro', usdMinor: TIER_PRICES.pro.usd, credits: TIER_CREDITS.pro },
    { id: 'plan:autopilot', usdMinor: AUTOPILOT_PRICES.usd, credits: TIER_CREDITS.autopilot },
    { id: 'plan:autopilot_lite', usdMinor: AUTOPILOT_LITE_PRICES.usd, credits: TIER_CREDITS.autopilot_lite },
    { id: 'plan:business', usdMinor: BUSINESS_PRICES.usd, credits: TIER_CREDITS.business }, // KINEO-BUSINESS-84-2026-10-09
    { id: 'intro:starter', usdMinor: INTRO_PRICES.starter.usd, credits: INTRO_CREDITS.starter },
    { id: 'intro:basic', usdMinor: INTRO_PRICES.basic.usd, credits: INTRO_CREDITS.basic },
    // KINEO-PRICING-V6-2026-08-19 — as quatro linhas da região `value` saíram
    // daqui junto com a região. Elas eram o ponto do arquivo onde um desconto
    // regional generoso demais aparecia como número em vez de opinião; sem
    // segunda tabela, os SKUs acima já são o catálogo inteiro.
  ]
  for (const sku of recurring) {
    const net = netAfterStripeUsd(sku.usdMinor / 100)
    const cogs = worstCaseCogsUsd(sku.credits)
    if (net - cogs < 0) {
      problems.push(`${sku.id} is below cost in the worst case (net $${net.toFixed(2)} vs COGS $${cogs.toFixed(2)}).`)
    }
  }

  // (4) KINEO-PILOT-99-2026-07-26 — the $99 / 7-day Autopilot pilot.
  // Three separate ways this SKU can quietly become a loss, all checked:
  //   (4a) the grant must survive the cron itself. The pilot PROMISES 7
  //        published Shorts; if the credit grant cannot pay for 7 renders on
  //        the most expensive engine the server allows Autopilot to use, the
  //        pilot dies on 'insufficient_credits' somewhere around day 4 and we
  //        have taken $99 for a broken promise. This is the invariant that a
  //        future engine reprice is most likely to break, silently.
  //   (4b) the whole grant, spent on the worst engine in the catalog, must
  //        still net positive — same test every other SKU gets.
  //   (4c) the pilot must not be a cheaper way to buy the $299 tier. Per day
  //        it has to cost MORE than the monthly plan does per day, or the
  //        rational move is to re-buy the pilot forever instead of upgrading.
  const pilotWorstEngineCost = Math.max(
    ...AUTOPILOT_ALLOWED_ENGINES.map((engine) => creditCostFor(engine, true)),
  )
  const pilotRunCredits = pilotWorstEngineCost * AUTOPILOT_PILOT_DAYS
  if (pilotRunCredits > AUTOPILOT_PILOT_CREDITS) {
    problems.push(
      `pilot:autopilot grants ${AUTOPILOT_PILOT_CREDITS} credits but its own ${AUTOPILOT_PILOT_DAYS} ` +
      `scheduled Shorts cost up to ${pilotRunCredits} (${pilotWorstEngineCost}/render on the most ` +
      `expensive Autopilot-allowed engine). The pilot would run out before it delivers what it sold.`,
    )
  }
  const pilotNet = netAfterStripeUsd(AUTOPILOT_PILOT_PRICES.usd / 100)
  const pilotCogs = worstCaseCogsUsd(AUTOPILOT_PILOT_CREDITS)
  if (pilotNet - pilotCogs < 0) {
    problems.push(
      `pilot:autopilot is below cost in the worst case (net $${pilotNet.toFixed(2)} vs COGS $${pilotCogs.toFixed(2)}).`,
    )
  }
  const pilotUsdPerDay = AUTOPILOT_PILOT_PRICES.usd / 100 / AUTOPILOT_PILOT_DAYS
  const autopilotUsdPerDay = AUTOPILOT_PRICES.usd / 100 / 30
  if (pilotUsdPerDay <= autopilotUsdPerDay) {
    problems.push(
      `pilot:autopilot costs $${pilotUsdPerDay.toFixed(2)}/day, at or below the $299 plan's ` +
      `$${autopilotUsdPerDay.toFixed(2)}/day. A trial must never be the cheap way to buy the product.`,
    )
  }

  // (5) KINEO-BULK-2026-07-27 — os quatro pacotes de atacado.
  //   (5a) a folga precisa existir de verdade: o pacote tem de conceder MAIS
  //        crédito do que os vídeos que promete, senão um único render travado
  //        (reembolsado só na varredura diária) deixa o comprador sem o último
  //        vídeo que pagou;
  //   (5b) preço por vídeo estritamente DECRESCENTE conforme o pacote cresce —
  //        é a única coisa que faz "atacado" significar alguma coisa. Um reprice
  //        que inverta isso torna o pacote maior um mau negócio, em silêncio;
  //   (5c) o teste de margem que todo SKU leva: o grant inteiro gasto no pior
  //        motor do catálogo ainda tem de sobrar dinheiro. Crédito é universal,
  //        então "é só Fast" NÃO é uma proteção — é uma expectativa.
  let previousUsdPerVideo = Number.POSITIVE_INFINITY
  for (const id of BULK_PACK_IDS) {
    const pack = BULK_PACKS[id]

    if (pack.credits <= pack.videos) {
      problems.push(
        `bulk:${id} grants ${pack.credits} credits for ${pack.videos} videos — no headroom. ` +
        `One stuck render (refunded only by the daily sweep) leaves the buyer short of what they paid for.`,
      )
    }

    const usdPerVideo = pack.usdMinor / 100 / pack.videos
    if (usdPerVideo >= previousUsdPerVideo) {
      problems.push(
        `bulk:${id} costs $${usdPerVideo.toFixed(2)}/video, at or above the smaller pack's ` +
        `$${previousUsdPerVideo.toFixed(2)}/video. A wholesale ladder must get cheaper per unit as it grows.`,
      )
    }
    previousUsdPerVideo = usdPerVideo

    const net = netAfterStripeUsd(pack.usdMinor / 100)
    const cogs = worstCaseCogsUsd(pack.credits)
    if (net - cogs < 0) {
      problems.push(`bulk:${id} is below cost in the worst case (net $${net.toFixed(2)} vs COGS $${cogs.toFixed(2)}).`)
    }
  }

  // (6) KINEO-BULK-2026-07-27 — colisão de valor entre SKUs one-time.
  // O webhook resolve sessões sem metadata POR VALOR. Isso só é seguro enquanto
  // o valor identificar um SKU único. Esta checagem calcula as colisões reais e
  // exige que cada uma esteja declarada em AMBIGUOUS_ONE_TIME_USD_AMOUNTS — a
  // lista que o webhook consulta para se recusar a adivinhar. Uma colisão NOVA
  // (o próximo reprice) aparece aqui em vez de virar uma concessão errada.
  const usdAmountOwners = new Map<number, string[]>()
  const claim = (amount: number, sku: string) => {
    const owners = usdAmountOwners.get(amount) ?? []
    owners.push(sku)
    usdAmountOwners.set(amount, owners)
  }
  claim(PACK_PRICE_MINOR.usd, 'pack:starter')
  claim(PACK290_PRICE_MINOR.usd, 'pack:starter290')
  claim(REGIAO_FILME_199_PRICE_MINOR.usd, 'pack:region_film_199') // KINEO-REGIAO-FILME-199-1011 — o webhook nunca concede este SKU por valor (só por metadata.pack), mas o valor não pode colidir
  claim(TOPUP_USD_PRICES.topup40, 'topup40')
  claim(TOPUP_USD_PRICES.topup100, 'topup100')
  claim(TOPUP_USD_PRICES.topup120, 'topup120')
  claim(TOPUP_USD_PRICES.topup300, 'topup300')
  claim(AUTOPILOT_PILOT_PRICES.usd, 'pilot:autopilot')
  for (const id of BULK_PACK_IDS) claim(BULK_PACKS[id].usdMinor, `bulk:${id}`)
  // Os anuais são mode:'subscription' HOJE e não alcançam o Path A do webhook.
  // Entram assim mesmo: o dia em que alguém os transformar em pagamento único,
  // esta checagem é o que avisa antes de o dinheiro entrar errado.
  for (const tier of Object.keys(ANNUAL_PRICES) as CheckoutTier[]) {
    claim(ANNUAL_PRICES[tier].usd, `annual:${tier}`)
    claim(ANNUAL_WELCOME_PRICES[tier].usd, `annual_welcome:${tier}`) // KINEO-OFERTA-3H-0411
  }
  // KINEO-PRICING-V6-2026-08-19 — o laço do anual REGIONAL saiu junto com a
  // região. Não existe mais um segundo conjunto de valores anuais para
  // reivindicar, e o laço acima já cobre os três que restaram.

  for (const [amount, owners] of usdAmountOwners) {
    if (owners.length > 1 && !AMBIGUOUS_ONE_TIME_USD_AMOUNTS.has(amount)) {
      problems.push(
        `USD amount ${amount} is claimed by ${owners.length} SKUs (${owners.join(', ')}) but is NOT in ` +
        `AMBIGUOUS_ONE_TIME_USD_AMOUNTS. The webhook's amount fallback would grant one of them at random.`,
      )
    }
  }
  for (const amount of AMBIGUOUS_ONE_TIME_USD_AMOUNTS) {
    if ((usdAmountOwners.get(amount) ?? []).length <= 1) {
      problems.push(
        `USD amount ${amount} is listed in AMBIGUOUS_ONE_TIME_USD_AMOUNTS but only one SKU claims it. ` +
        `Stale entries block a legitimate amount fallback — remove it.`,
      )
    }
  }

  // (7) KINEO-PRICING-V6-2026-08-19 — a checagem de "preço regional não pode
  // empatar com SKU de compra única" saiu junto com a região. O risco que ela
  // guardava, porém, NÃO saiu: qualquer preço de assinatura novo que colida
  // com um valor de compra única em USD ainda faria o fallback por valor do
  // webhook creditar o pacote errado. Isso continua coberto pela checagem (6)
  // logo acima, que reivindica TODOS os valores USD do catálogo — inclusive
  // os três mensais e os três anuais da tabela nova.

  // (8) KINEO-REGIONAL-PRICING-2026-08-04 — o anual tem de valer a pena DENTRO
  // da própria região e da própria moeda.
  //
  // Sem isto, o preço regional cria um produto quebrado em silêncio: o Starter
  // regional custa $4.99/mês ($59.88/ano) e o anual continuaria em $99 — 65%
  // MAIS caro que pagar mês a mês, com o rótulo "2 meses grátis" em cima. O
  // comprador que confia no rótulo é punido por confiar.
  // A checagem é por (região × moeda) porque as três moedas têm escadas
  // próprias e um reprice quase sempre mexe em uma só.
  for (const region of ['standard', 'value'] as PriceRegion[]) {
    for (const currency of Object.keys(CURRENCY_DISPLAY) as CheckoutCurrency[]) {
      for (const tier of Object.keys(TIER_PRICES) as CheckoutTier[]) {
        const annual = getAnnualPrice(tier, currency, region)
        const twelveMonths = getTierPrice(tier, currency, region) * 12
        if (annual >= twelveMonths) {
          problems.push(
            `annual:${tier} in ${currency}/${region} costs ${annual}, at or above 12 monthly ` +
            `payments (${twelveMonths}). The annual toggle would sell a WORSE deal while the UI ` +
            `says "save ${ANNUAL_DISCOUNT_PERCENT}%".`,
          )
        }
      }
    }
  }
  // (8b) KINEO-ANUAL-40OFF-2026-10-05 — o anual é 12 × mensal × (1 − 40%), arredondado para preço limpo. Mais de
  //      0,5 ponto de distância do desconto anunciado = a etiqueta "save 40%" mente para um lado ou para o outro.
  //      KINEO-ANUAL-30-2026-10-08 — a régua é ANNUAL_DISCOUNT_PERCENT (30 desde 08/10): 12 × mensal × 0,70.
  for (const tier of Object.keys(TIER_PRICES) as CheckoutTier[]) {
    const exact = (1 - ANNUAL_PRICES[tier].usd / (TIER_PRICES[tier].usd * 12)) * 100
    if (Math.abs(exact - ANNUAL_DISCOUNT_PERCENT) > 0.5) {
      problems.push(
        `annual:${tier} saves ${exact.toFixed(2)}% against 12 monthly payments, but the copy says ` +
        `"save ${ANNUAL_DISCOUNT_PERCENT}%". Re-derive ANNUAL_PRICES (12 × monthly × ${(100 - ANNUAL_DISCOUNT_PERCENT) / 100}).`,
      )
    }
    // (8c) KINEO-OFERTA-3H-0411 — o anual de boas-vindas fica a ±0,5 ponto do que a copy anuncia e abaixo do anual normal.
    const welcomeExact = (1 - ANNUAL_WELCOME_PRICES[tier].usd / (TIER_PRICES[tier].usd * 12)) * 100
    if (Math.abs(welcomeExact - ANNUAL_WELCOME_DISCOUNT_PERCENT) > 0.5 || ANNUAL_WELCOME_PRICES[tier].usd >= ANNUAL_PRICES[tier].usd) {
      problems.push(`annual_welcome:${tier} saves ${welcomeExact.toFixed(2)}% against 12 monthly payments, but the copy says ${ANNUAL_WELCOME_DISCOUNT_PERCENT}%, or it is not below the regular annual.`)
    }
  }

  // (9) KINEO-REGIAO-FILME-199-1011 — o filme de US$ 1,99 é EXCEÇÃO DOCUMENTADA à régua "nada abaixo do Starter por
  //     crédito" (0,221 < 0,225; primeira compra, uma vez por conta, IN/PK/NG). A margem tem checagem própria: líquido com
  //     cartão INTERNACIONAL (4,4% + US$ 0,30) acima do pior custo dos créditos concedidos (regiaoFilme199WorstCogsUsd).
  {
    const credits199 = regiaoFilme199Credits()
    const net199 = netAfterStripeIntlUsd(REGIAO_FILME_199_PRICE_MINOR.usd / 100)
    const cogs199 = regiaoFilme199WorstCogsUsd(credits199)
    if (net199 - cogs199 < 0) {
      problems.push(`pack:region_film_199 is below cost with an international card (net $${net199.toFixed(2)} vs worst COGS $${cogs199.toFixed(2)}).`)
    }
  }

  return problems
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-TOPUP-CURRENCY-2026-08-12 — PREÇO DOS TOP-UPS, POR MOEDA, AQUI.
// ═══════════════════════════════════════════════════════════════════════════
// Estes números viviam SÓ em `CREDIT_TOPUPS.prices` dentro de
// app/api/stripe/checkout/route.ts (server), e o modal de upgrade em
// app/(dashboard)/generate/GenerateClient.tsx imprimia '$5.90'/'$12.90'
// DIGITADOS À MÃO. Resultado em produção: um assinante brasileiro via a linha
// de plano em R$ (correta, vem daqui) e, doze pixels abaixo, o top-up em US$ —
// DUAS MOEDAS NA MESMA TELA, e a de baixo era falsa: topup40 é R$ 29,90, não
// "$5.90"; topup120 é R$ 64,90, não "$12.90".
//
// O comentário do próprio repo já nomeava a causa-raiz ("Copiar número de preço
// à mão é exatamente a causa-raiz dos três defeitos de precificação que
// acabamos de consertar") — e a linha logo abaixo dele copiava dois preços à
// mão. Por isso a correção NÃO é retypar em BRL/INR no componente: é mover a
// tabela para a fonte única e fazer a rota da Stripe LER daqui.
//
// NENHUM PREÇO MUDA NESTE COMMIT. Os seis valores abaixo são cópia byte a byte
// de CREDIT_TOPUPS.prices, que continua sendo quem cobra — a rota agora
// importa em vez de declarar.
export const TOPUP_PRICES: Record<TopupId, Record<CheckoutCurrency, number>> = {
  topup40: { usd: 590 },
  topup100: { usd: 1490 },
  topup120: { usd: 1290 },
  // $49.90 / 300 = $0.1663 por crédito. Escolhido contra duas âncoras:
  //   · o INVARIANTE (1) deste arquivo — todo top-up custa mais por crédito
  //     que o plano mais barato (Studio, $0.1611). Passa por 3%, o que é
  //     apertado de propósito: é o maior pacote, então é o mais barato por
  //     crédito, como manda qualquer escada de volume. Se o Studio um dia
  //     ficar mais caro por crédito, a checagem no fim deste arquivo AVISA.
  //   · o que a pessoa paga HOJE para chegar a 300cr: 4× topup100 = $59.60.
  //     O pacote novo é 16% mais barato e não deixa troco.
  // Margem: líquido $48.15 contra $23.70 de dois Kling 3 → 51%.
  topup300: { usd: 5990 },
}

/** USD list price of each top-up SKU, in cents. Derivado de TOPUP_PRICES. */
export const TOPUP_USD_PRICES: Record<TopupId, number> = {
  topup40: TOPUP_PRICES.topup40.usd,
  topup100: TOPUP_PRICES.topup100.usd,
  topup300: TOPUP_PRICES.topup300.usd,
  topup120: TOPUP_PRICES.topup120.usd,
}

if (process.env.NODE_ENV !== 'production') {
  const problems = checkPricingInvariants()
  if (problems.length > 0) {
    // eslint-disable-next-line no-console
    console.warn('[checkoutPricing] pricing invariant violations:\n  - ' + problems.join('\n  - '))
  }
}

/** Display names for the individual subscription tiers in the purchase flow. */
export const INDIVIDUAL_PLAN_NAMES = { starter: 'Starter', basic: 'Creator', pro: 'Studio' } as const

// ═══ KINEO-INDIA-B-0912 — TESTE DE PREÇO DA ÍNDIA, OPÇÃO B (dono 09/12 ~02h: "libera criadores, B") ═══
// Estudo: docs/semana-3/INDIA-PRECO-MINIMO-0912.md. 30% abaixo do preço global em ₹, créditos cortados para sobrar ~10% no pior caso.
// Bloco NOVO e isolado: nada acima dele muda (TIER_PRICES / TIER_CREDITS globais intactos — o guardião carrega este arquivo com e
// sem este bloco e compara). Quem vê e quem paga decide o SERVIDOR (lib/indiaPrice0912.ts): interruptor ligado por env, antes da
// data de fim, Dodo com os 3 produtos indianos, IP = IN e país do cadastro = IN quando existir. Só pela Dodo (UPI), em ₹.
// Quem assinar pelo preço indiano RENOVA com os créditos indianos (pelo produto), mesmo depois do fim do teste.
export const INDIA_PRICE_TEST_CAMPAIGN = 'india30_v1'
/** O preço do produto indiano na Dodo, em paise (centavos de ₹). A Dodo cobra o que está cadastrado no produto; isto é o espelho para a tela. */
export const INDIA_PRICES_INR_MINOR: Readonly<Record<CheckoutTier, number>> = { starter: 54900, basic: 114900, pro: 239900 }
/** Créditos por mês do plano indiano (opção B), na compra e em toda renovação. */
export const INDIA_CREDITS: Readonly<Record<CheckoutTier, number>> = { starter: 40, basic: 90, pro: 190 }
/** 14 dias. Passada esta hora, o teste desliga sozinho (não aparece e não abre checkout). Se a publicação atrasar, a CEO move a data. */
export const INDIA_PRICE_TEST_ENDS_AT = '2026-12-24T02:59:59Z' // 23/12/2026 23:59:59 em Brasília
/** Nome da env que liga o teste ('on'). Ausente ou qualquer outro valor = desligado. */
export const INDIA_PRICE_TEST_ENV = 'INDIA_PRICE_TEST_LIVE'
/** Câmbio da casa (₹ por US$), revisto todo mês. Com B, Creator e Studio ficam abaixo de 10% a partir de ₹ 89. */
export const INR_PER_USD_HOUSE = 88
/** Taxa da Dodo na Índia, pior caso do estudo (4% + 0,5% assinatura + 1,5% internacional + ~2% de repasse) + US$ 0,15. */
export const INDIA_FEE_WORST = { pct: 0.08, fixedUsd: 0.15 } as const
export const INDIA_MIN_MARGIN = 0.1
/** GST de 18%. A Dodo (merchant of record) recolhe. Os créditos B só fecham 10% com o GST POR FORA: o produto da Dodo nasce com
 *  "tax inclusive" DESLIGADO e a tela diz "+ GST". Se o dono ligar o imposto incluso, ponha true: a margem cai abaixo de 10% e o
 *  invariante (e o guardião) ficam vermelhos até os créditos baixarem (o estudo dá 30 / 70 / 160). */
export const INDIA_PRICE_TAX_INCLUSIVE = false
export const INDIA_GST_RATE = 0.18

/** Margem no pior caso: (o que sobra depois do imposto e da taxa − custo de pior caso dos créditos) ÷ preço que fica conosco. */
export function indiaWorstCaseMargin(tier: CheckoutTier, inrPerUsd: number = INR_PER_USD_HOUSE): number {
  const priceUsd = INDIA_PRICES_INR_MINOR[tier] / 100 / inrPerUsd / (INDIA_PRICE_TAX_INCLUSIVE ? 1 + INDIA_GST_RATE : 1)
  const netUsd = priceUsd * (1 - INDIA_FEE_WORST.pct) - INDIA_FEE_WORST.fixedUsd
  return (netUsd - INDIA_CREDITS[tier] * WORST_CASE_USD_PER_CREDIT) / priceUsd
}

/** Invariantes do teste da Índia: ≥ 10% de margem no pior caso por plano, e ₹ mais barato por crédito nunca abaixo do custo. Vazio = ok. */
export function checkIndiaPriceInvariants(): string[] {
  const problems: string[] = []
  for (const tier of ['starter', 'basic', 'pro'] as const) {
    const price = INDIA_PRICES_INR_MINOR[tier], credits = INDIA_CREDITS[tier]
    if (!Number.isInteger(price) || price <= 0) problems.push(`INDIA_PRICES_INR_MINOR.${tier} inválido`)
    if (!Number.isInteger(credits) || credits <= 0) problems.push(`INDIA_CREDITS.${tier} inválido`)
    if (credits > TIER_CREDITS[tier]) problems.push(`INDIA_CREDITS.${tier} acima do global`)
    const m = indiaWorstCaseMargin(tier)
    if (!(m >= INDIA_MIN_MARGIN)) problems.push(`margem da Índia ${tier} ${(m * 100).toFixed(1)}% < ${INDIA_MIN_MARGIN * 100}%`)
  }
  if (!Number.isFinite(Date.parse(INDIA_PRICE_TEST_ENDS_AT))) problems.push('INDIA_PRICE_TEST_ENDS_AT ilegível')
  return problems
}

/** "₹549", "₹1,149", "₹2,399", "₹1,14,900" — agrupamento indiano, sem casas decimais quando a parte de paise é zero. */
export function formatInrMinor(amountMinor: number): string {
  const rupees = Math.floor(Math.abs(amountMinor) / 100)
  const paise = Math.abs(amountMinor) % 100
  const digits = String(rupees)
  const last3 = digits.slice(-3)
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')
  const body = rest ? `${rest},${last3}` : last3
  return `${amountMinor < 0 ? '-' : ''}₹${body}${paise ? `.${String(paise).padStart(2, '0')}` : ''}`
}

// KINEO-STUDIO39-OMNI16-0812 [dono 08/12 ~23:30: "A e A"] — guardião sem rede do Studio de US$ 39 / 320.
// Trava: (1) o preço e o grant novos e cada campo derivado (anual 30%, boas-vindas 50%, reais pela fórmula da casa);
// (2) a escada: US$/crédito do Studio abaixo do Creator; (3) a margem no pior caso; (4) QUEM JÁ ASSINA O STUDIO DE US$ 59 MANTÉM 470
// em toda fatura que esse preço cobrou (mensal e anual, dólar e reais, renovação e recarga anual); (5) o espelho em reais do legado.
// Cada trava tem um mutante que precisa ficar vermelho.
// O Omni de 15 s a 16 créditos NÃO está aqui: ficou fora desta entrega (o filme grátis do teste é pago com os 10 créditos do trial;
// ver o relatório da Div. 4 de 08/12 e o quadro). Quando entrar, a trava do Omni entra neste arquivo.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const FONTES = {
  preco: 'lib/checkoutPricing.ts',
  moeda: 'lib/settlementCurrency.ts',
  recarga: 'lib/billing/annualRefill.ts',
  gate: 'lib/enginePlanGate.ts',
}

function avalia(trocas = {}) {
  const falhas = []
  const checa = (n, c) => { if (!c) falhas.push(n) }
  const carrega = createOfflineLoader({ source: (rel, text) => (trocas[rel.replace(/\\/g, '/')] ? trocas[rel.replace(/\\/g, '/')](text) : text) })
  const P = carrega(FONTES.preco), S = carrega(FONTES.moeda), A = carrega(FONTES.recarga), G = carrega(FONTES.gate)

  // (1) preço e grant novos
  checa('Studio mensal US$ 39 (3900) e 320 créditos', P.TIER_PRICES.pro.usd === 3900 && P.TIER_CREDITS.pro === 320)
  checa('Starter e Creator intocados (900/40 e 1900/150)', P.TIER_PRICES.starter.usd === 900 && P.TIER_CREDITS.starter === 40 && P.TIER_PRICES.basic.usd === 1900 && P.TIER_CREDITS.basic === 150)
  checa('anual normal do Studio US$ 328 (12 × 39 × 0,70 = 327,60, a régua do Creator: 159,60 → 160)', P.ANNUAL_PRICES.pro.usd === 32800 && P.ANNUAL_PRICES.basic.usd === 16000)
  checa('anual de boas-vindas do Studio US$ 234 (12 × 39 × 0,50)', P.ANNUAL_WELCOME_PRICES.pro.usd === 23400)
  checa('reais: mensal R$ 194,90 = usdToBrlMinor(3900), a fórmula do Creator (1900 → R$ 94,90)', S.BRL_PLAN_PRICES_MINOR.pro.monthly === 19490 && S.usdToBrlMinor(3900) === 19490 && S.BRL_PLAN_PRICES_MINOR.basic.monthly === S.usdToBrlMinor(1900))
  checa('reais: anual R$ 1.637,90 e boas-vindas R$ 1.169,90', S.BRL_PLAN_PRICES_MINOR.pro.annual === 163790 && S.brlAnnualFromMonthly(19490) === 163790 && S.BRL_ANNUAL_WELCOME_MINOR.pro === 116990)
  checa('espelhos de reais em checkoutPricing = settlementCurrency', P.ANNUAL_BRL_CURRENT_MINOR.pro === S.BRL_PLAN_PRICES_MINOR.pro.annual && P.ANNUAL_WELCOME_BRL_MINOR.pro === S.BRL_ANNUAL_WELCOME_MINOR.pro)
  checa('invariantes da casa vazios (preço e liquidação)', P.checkPricingInvariants().length === 0 && S.checkSettlementInvariants({ starter: 900, basic: 1900, pro: 3900 }).length === 0)
  checa('a mensagem do motor só-Studio diz $39 (o espelho de TIER_PRICES.pro)', /Studio engine \(\$39\/mo, every engine\)/.test(G.engineGateMessage('hollywood')) && P.TIER_PRICES.pro.usd / 100 === 39)

  // (2) escada e (3) margem
  const porCredito = (t) => P.TIER_PRICES[t].usd / 100 / P.TIER_CREDITS[t]
  checa('US$/crédito: Studio (0,1219) abaixo do Creator (0,1267), Creator abaixo do Starter', porCredito('pro') < porCredito('basic') && porCredito('basic') < porCredito('starter'))
  checa('pior caso do Studio fica positivo (líquido 37,57 contra COGS 36,87)', P.netAfterStripeUsd(39) - P.worstCaseCogsUsd(320) > 0)

  // (4) o Studio de US$ 59 segue com 470
  const r = P.renewalCreditsFor
  checa('renovação em dólar: 5900 / 49600 / 35400 → 470', r('pro', 5900) === 470 && r('pro', 49600) === 470 && r('pro', 35400) === 470)
  checa('renovação em dólar: preço novo → 320 (3900 / 32800 / 23400)', r('pro', 3900) === 320 && r('pro', 32800) === 320 && r('pro', 23400) === 320)
  checa('renovação em dólar: legados mais velhos não mudam (39,90 e 54,90 → 300; 29 → 180)', r('pro', 3990) === 300 && r('pro', 5490) === 300 && r('pro', 2900) === 180)
  const b = S.renewalCreditsForInvoice
  checa('renovação em reais: 29490 / 247790 / 176990 → 470', b('pro', 29490, 'brl') === 470 && b('pro', 247790, 'brl') === 470 && b('pro', 176990, 'brl') === 470)
  checa('renovação em reais: preço novo → 320 (19490 / 163790 / 116990); 199,90 e 274,90 → 300', b('pro', 19490, 'brl') === 320 && b('pro', 163790, 'brl') === 320 && b('pro', 116990, 'brl') === 320 && b('pro', 19990, 'brl') === 300 && b('pro', 27490, 'brl') === 300)
  const a = A.annualRefillCredits
  checa('recarga anual do Studio de US$ 59: 49600 / 35400 em dólar e 247790 / 176990 em reais → 470', a('pro', 49600, 'usd') === 470 && a('pro', 35400, 'usd') === 470 && a('pro', 247790, 'brl') === 470 && a('pro', 176990, 'brl') === 470)
  checa('recarga anual do preço novo: 32800 / 23400 em dólar e 163790 / 116990 em reais → 320', a('pro', 32800, 'usd') === 320 && a('pro', 23400, 'usd') === 320 && a('pro', 163790, 'brl') === 320 && a('pro', 116990, 'brl') === 320)
  checa('recarga anual: legados mais velhos não mudam (46000 → 300; 230990 em reais → 300)', a('pro', 46000, 'usd') === 300 && a('pro', 230990, 'brl') === 300)
  checa('o degrau de US$ 59 é só do Studio: Creator a 5900 segue a escada de antes (150)', r('basic', 5900) === 150)

  // (5) espelho em reais
  checa('espelho do legado em reais = os valores que o Studio de US$ 59 cobrava e o mesmo grant',
    JSON.stringify(S.LEGACY_STUDIO_59_0812_BRL_MINOR) === JSON.stringify([29490, 247790, 176990]) && S.LEGACY_STUDIO_59_0812_CREDITS_BRL === P.LEGACY_STUDIO_59_0812_CREDITS &&
    P.LEGACY_STUDIO_59_0812_BRL_ANUAL.every((v) => S.LEGACY_STUDIO_59_0812_BRL_MINOR.includes(v)) && JSON.stringify(P.LEGACY_STUDIO_59_0812_USD_MINOR) === JSON.stringify([5900, 49600, 35400]))
  return falhas
}

const troca = (rel, de, para) => ({ [rel]: (t) => { if (!t.includes(de)) throw new Error(`mutante sem alvo em ${rel}: ${de}`); return t.replace(de, para) } })

const base = avalia()
for (const f of base) console.log('  FALHA ' + f)
console.log(base.length === 0 ? '  ok  fonte real: todas as travas verdes' : `  ${base.length} falha(s) na fonte real`)

const mutantes = [
  ['Studio de volta a 470 créditos', troca(FONTES.preco, '  pro: 320,', '  pro: 470,')],
  ['Studio a US$ 49', troca(FONTES.preco, "pro: { usd: 3900 }, // KINEO-STUDIO39-OMNI16-0812 — era 5900", 'pro: { usd: 4900 },')],
  ['sem o degrau de US$ 59 em dólar', troca(FONTES.preco, "  if (tier === 'pro' && LEGACY_STUDIO_59_0812_USD_MINOR.includes(amountPaidMinor)) return LEGACY_STUDIO_59_0812_CREDITS // KINEO-STUDIO39-OMNI16-0812\n", '')],
  ['sem o degrau de US$ 59 em reais (renovação)', troca(FONTES.moeda, "  if (tier === 'pro' && typeof amountPaidMinor === 'number' && LEGACY_STUDIO_59_0812_BRL_MINOR.includes(amountPaidMinor)) return LEGACY_STUDIO_59_0812_CREDITS_BRL // KINEO-STUDIO39-OMNI16-0812\n", '')],
  ['sem o degrau de US$ 59 em reais (recarga anual)', troca(FONTES.recarga, "    if (cur === 'brl' && tier === 'pro' && LEGACY_STUDIO_59_0812_BRL_ANUAL.includes(annualAmountMinor)) return LEGACY_STUDIO_59_0812_CREDITS\n", '')],
  ['reais do Studio pela tabela velha', troca(FONTES.moeda, 'pro: { monthly: 19490, annual: 163790 },', 'pro: { monthly: 29490, annual: 247790 },')],
  ['boas-vindas em reais esquecida', troca(FONTES.moeda, 'basic: 56990, pro: 116990 }', 'basic: 56990, pro: 176990 }')],
  ['espelho do grant legado em reais divergente', troca(FONTES.moeda, 'export const LEGACY_STUDIO_59_0812_CREDITS_BRL = 470', 'export const LEGACY_STUDIO_59_0812_CREDITS_BRL = 320')],
  ['mensagem do motor ainda diz $59', troca(FONTES.gate, '($39/mo, every engine)', '($59/mo, every engine)')],
]
let mortos = 0
for (const [nome, t] of mutantes) {
  let falhas
  try { falhas = avalia(t) } catch (e) {
    if (/mutante sem alvo/.test(String(e?.message))) { console.log(`  FALHA ${e.message}`); continue } // alvo sumiu = mutante não prova nada
    falhas = ['erro: ' + e.message]
  }
  if (falhas.length > 0) { mortos++; console.log(`  ok  mutante morto: ${nome}`) } else console.log(`  FALHA mutante VIVO: ${nome}`)
}
console.log(`\n${base.length === 0 ? 'fonte verde' : 'fonte VERMELHA'} · ${mortos}/${mutantes.length} mutantes mortos`)
process.exit(base.length === 0 && mortos === mutantes.length ? 0 : 1)

// KINEO-MOEDA-LOCAL-2026-09-09 — guardião de "dólar na vitrine, real no caixa".
//
// O que foi medido em 09/09: o fundador testou o funil de afiliados com o próprio
// cartão e a Stripe recusou com "Moeda não aceita" (checkout_payment_failed:
// card_country BR, currency usd, reason_category unsupported). A conta Stripe é
// brasileira: cartão emitido no Brasil só paga em reais. Desde 19/08 a casa
// cobrava USD no mundo todo — nenhum brasileiro conseguia pagar.
//
// Decisão do fundador: preço em dólar em todo card; ao clicar, a sessão nasce na
// moeda do país (Brasil = tabela fixa em reais aprovada: R$ 49,90/99,90/199,90,
// anual 10×); americano nunca vê Pix (a Stripe mostra os meios pela moeda da
// sessão); recusa anterior de cartão BR reabre em BRL sozinha.
//
// Executa a lib PURA em sandbox e prova por texto que rota, webhook, /api/geo,
// /pricing e /checkout/cancelled a usam.
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const rd = (p) => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
let ok = 0
const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
// checkoutPricing stubado com os números vigentes (V8-A, 28/09: 1290/2990/5490): a lib só lê constantes e delega a régua USD.
// KINEO-PRECO-TESTE-2026-10-08 — vigentes do teste de 7 dias: 990/1990/5490 (Studio intocado).
// KINEO-PRECO-V8-A-2026-09-28 — o stub modela a escada legada da fonte (fatura ≥ piso V5 990/1990/3990 → 60/150/300; abaixo → V6).
const V5 = { starter: 990, basic: 1990, pro: 3990 }
const STUB = {
  AUTOPILOT_PRICES: { usd: 29900 },
  AUTOPILOT_LITE_PRICES: { usd: 5900 },
  TIER_CREDITS: { starter: 60, basic: 150, pro: 300, autopilot: 400, autopilot_lite: 160 },
  LEGACY_TIER_CREDITS_V5: { starter: 60, basic: 150, pro: 300, autopilot: 400, autopilot_lite: 160 },
  LEGACY_TIER_CREDITS_V6: { starter: 60, basic: 150, pro: 180, autopilot: 400, autopilot_lite: 160 },
  renewalCreditsFor: (tier, amount) => ({ starter: 990, basic: 1990, pro: 5490, autopilot: 29900, autopilot_lite: 5900 }[tier] > (amount ?? Infinity) && amount > 0
    ? (V5[tier] !== undefined && amount >= V5[tier] ? STUB.LEGACY_TIER_CREDITS_V5[tier] : STUB.LEGACY_TIER_CREDITS_V6[tier])
    : STUB.TIER_CREDITS[tier]),
}
const roda = (src) => { const js = ts.transpileModule(src, { compilerOptions: { module: 1, target: 9 } }).outputText; const exp = {}; vm.runInNewContext(js, { exports: exp, Intl, require: (id) => { if (id === './checkoutPricing') return STUB; throw new Error('import inesperado: ' + id) } }); return exp }

console.log('== a lib, executada ==')
const libSrc = rd('lib/settlementCurrency.ts')
checa('a lib importa só de checkoutPricing, e checkoutPricing NÃO importa de volta (sem ciclo; guardiões de lista fechada intactos)', (libSrc.match(/^import /gm) || []).length === 1 && /from '\.\/checkoutPricing'/.test(libSrc) && !/settlementCurrency/.test(rd('lib/checkoutPricing.ts')))
const m = roda(libSrc)

// a tabela em reais — KINEO-PRECO-V8-A-2026-09-28: reancorada com motivo (escada 13/30/55 do fundador, 28/09; a tabela V5
// de 09/09 — R$ 49,90/99,90/199,90 — virou o piso do grant legado, LEGACY_V5_BRL_PLAN_PRICES_MINOR).
// KINEO-ANUAL-40OFF-2026-10-05 — o anual em reais virou 12 × mensal × 0,60 até ,90 (era 10×): 467,90 / 1.079,90 / 1.979,90.
// KINEO-ANUAL-30-2026-10-08 — reancorado com a decisão do fundador (30% off): 12 × mensal × 0,70 até ,90 = 545,90 / 1.259,90 / 2.309,90.
// KINEO-PRECO-TESTE-2026-10-08 — Starter e Creator voltaram à etiqueta da V5 (R$ 49,90 / 99,90); anual 12 × mensal × 0,70 até ,90.
// KINEO-OFERTA-3H-0411 — re-ancorado: R$ 44,90 / 94,90 / 294,90; anual normal 12 × mensal × 0,70 até ,90; boas-vindas 0,50.
checa('Starter R$ 44,90 · anual R$ 377,90 · boas-vindas R$ 269,90', m.BRL_PLAN_PRICES_MINOR.starter.monthly === 4490 && m.BRL_PLAN_PRICES_MINOR.starter.annual === 37790 && m.BRL_ANNUAL_WELCOME_MINOR.starter === 26990)
checa('Creator R$ 94,90 · anual R$ 797,90 · boas-vindas R$ 569,90', m.BRL_PLAN_PRICES_MINOR.basic.monthly === 9490 && m.BRL_PLAN_PRICES_MINOR.basic.annual === 79790 && m.BRL_ANNUAL_WELCOME_MINOR.basic === 56990)
// KINEO-STUDIO39-OMNI16-0812 [dono 08/12: "A e A"] — reancorado: o Studio virou US$ 39 → R$ 194,90 pela mesma fórmula (era R$ 294,90 / 2.477,90 / 1.769,90,
// que seguem como legado com 470 em LEGACY_STUDIO_59_0812_BRL_MINOR).
checa('Studio R$ 194,90 · anual R$ 1.637,90 · boas-vindas R$ 1.169,90', m.BRL_PLAN_PRICES_MINOR.pro.monthly === 19490 && m.BRL_PLAN_PRICES_MINOR.pro.annual === 163790 && m.BRL_ANNUAL_WELCOME_MINOR.pro === 116990)
checa('fração paga no anual em reais = 0,70 (espelho de ANNUAL_DISCOUNT_PERCENT = 30)', m.BRL_ANNUAL_PAID_FRACTION === 0.7)
checa('piso legado V5 em reais: R$ 49,90 · 99,90 · 199,90', m.LEGACY_V5_BRL_PLAN_PRICES_MINOR.starter === 4990 && m.LEGACY_V5_BRL_PLAN_PRICES_MINOR.basic === 9990 && m.LEGACY_V5_BRL_PLAN_PRICES_MINOR.pro === 19990)
checa('a tabela é exatamente o que a fórmula da casa dá sobre $9/$19/$39 (invariante vazio)', m.checkSettlementInvariants({ starter: 900, basic: 1900, pro: 3900 }).length === 0) // KINEO-STUDIO39-OMNI16-0812 — era $59
checa('o invariante ACUSA uma tabela torta', m.checkSettlementInvariants({ starter: 1490, basic: 1900, pro: 3900 }).length === 1) // KINEO-STUDIO39-OMNI16-0812
checa('o invariante ACUSA a tabela velha do Studio ($59 contra a tabela de $39)', m.checkSettlementInvariants({ starter: 900, basic: 1900, pro: 5900 }).length >= 1) // KINEO-STUDIO39-OMNI16-0812
checa('fórmula: termina em ,90 e nunca abaixo de R$ 1,90', m.usdToBrlMinor(490) === 2490 && m.usdToBrlMinor(1990) === 9990 && m.usdToBrlMinor(0) === 190 && m.usdToBrlMinor(1) === 190)
checa('plano: anual em BRL vem da TABELA (12 × mensal × 0,70 até ,90), não da fórmula sobre o anual em USD', m.planSettlementAmountMinor('starter', 'annual', 'brl', 9999) === 37790 && m.usdToBrlMinor(9999) !== 37790) // KINEO-PRECO-MERCADO-0411 — a 50% a fórmula sobre 5400 coincide com a tabela (R$ 269,90); o valor em USD passado é ignorado
checa('plano em USD: devolve o próprio preço de lista', m.planSettlementAmountMinor('pro', 'monthly', 'usd', 5490) === 5490 && m.settlementAmountMinor(2990, 'usd') === 2990)

// a decisão
const dec = (i) => m.resolveSettlementCurrency(i)
checa('americano (IP US, en-US) → USD', dec({ ipCountry: 'US', acceptLanguage: 'en-US,en;q=0.9' }).currency === 'usd')
checa('brasileiro (IP BR) → BRL por país', (() => { const d = dec({ ipCountry: 'BR', acceptLanguage: 'en-US' }); return d.currency === 'brl' && d.reason === 'ip_country' })())
checa('brasileiro em viagem (IP US, navegador pt-BR) → BRL por idioma', (() => { const d = dec({ ipCountry: 'US', acceptLanguage: 'pt-BR,pt;q=0.9,en;q=0.8' }); return d.currency === 'brl' && d.reason === 'language' })())
checa('português de Portugal (pt-PT) NÃO vira BRL', dec({ ipCountry: 'PT', acceptLanguage: 'pt-PT,pt;q=0.9' }).currency === 'usd')
checa('recusa anterior de cartão BR em sessão USD → BRL, mesmo com IP e idioma americanos', (() => { const d = dec({ ipCountry: 'US', acceptLanguage: 'en-US', priorBrazilianCardFailure: true }); return d.currency === 'brl' && d.reason === 'prior_br_card_failure' })())
checa('forçado pela casa (?currency=usd) vence tudo', dec({ ipCountry: 'BR', acceptLanguage: 'pt-BR', priorBrazilianCardFailure: true, forced: 'usd' }).currency === 'usd')
checa('forçado com lixo (?currency=eur) é ignorado', dec({ ipCountry: 'BR', forced: 'eur' }).currency === 'brl' && dec({ ipCountry: 'US', forced: 'eur' }).currency === 'usd')
checa('Índia segue em USD nesta versão (o trilho local da Índia é o Dodo)', dec({ ipCountry: 'IN', acceptLanguage: 'hi-IN,en;q=0.8' }).currency === 'usd')
checa('sem cabeçalho nenhum → USD', dec({}).currency === 'usd')

// a linha honesta
checa('formato brasileiro: R$ 49,90', m.formatSettlementMoney('brl', 4990) === 'R$ 49,90')
checa('nota só existe para quem paga em reais', m.settlementNote(4990, 'brl', 'mo') === 'Charged in BRL: R$ 49,90/mo' && m.settlementNote(4990, 'usd', 'mo') === null)

console.log('== a rota de checkout usa a decisão ==')
const rt = rd('app/api/stripe/checkout/route.ts')
checa('importa da fonte única', /import \{ planSettlementAmountMinor, resolveSettlementCurrency, settlementAmountMinor \} from '@\/lib\/settlementCurrency'/.test(rt))
checa('plano: decide DEPOIS de conhecer a pessoa (a recusa anterior é por user_id)', rt.indexOf('priorBrazilianCardFailure: await priorBrazilianCardFailure(user.id)') > rt.indexOf("const { data: { user }, error: authError } = await supabase.auth.getUser()"))
checa('plano: preço de lista (USD) continua sendo `unitAmount`; a cobrança é `chargeAmount` pela tabela', /const chargeAmount = tier === 'autopilot'\n\s+\? settlementAmountMinor\(unitAmount, chargeCurrency\)\n\s+: planSettlementAmountMinor\(tier, isAnnual \? 'annual' : 'monthly', chargeCurrency, unitAmount, annualOffer \? 'welcome' : 'regular'\)/.test(rt))
checa('plano: a linha da Stripe nasce na moeda de liquidação', /price_data: \{\n\s+currency: chargeCurrency,\n\s+product_data: \{\n\s+name: isAnnual \? `\$\{plan\.name\} \(Annual\)` : plan\.name,/.test(rt) && /unit_amount: chargeAmount,\n\s+recurring: \{ interval \},/.test(rt))
checa('plano: nenhuma linha de plano ficou em `currency,` cru dentro de price_data', !/price_data: \{\n\s+currency,\n/.test(rt))
// KINEO-LEVA-2410: a amostra transporta a ordem no mesmo objeto; moeda/valor seguem os cobrados.
checa('plano: success_url leva a moeda e o valor COBRADOS (telemetria e valor de conversão honestos)', /success_url: buildSubscriptionCheckoutSuccessUrl\(\{\n\s+adsSampleOrder: req\.nextUrl\.searchParams\.get\('ads_sample_order'\),\n\s+appUrl,\n\s+tier,\n\s+currency: chargeCurrency,\n\s+amount: chargeAmount,\n\s+\}\)/.test(rt))
checa('plano: cancel_url carrega settle=<moeda> para a tela de retorno', /cancel_url: `\$\{appUrl\}\/checkout\/cancelled\?tier=\$\{tier\}&billing=\$\{billing\}&currency=\$\{currency\}&settle=\$\{chargeCurrency\}/.test(rt))
checa('plano: metadata da sessão grava moeda, motivo e preço de lista em USD', /settlement_currency: chargeCurrency,\n\s+settlement_reason: settlement\.reason,\n\s+list_price_usd_minor: String\(unitAmount\),/.test(rt))
checa('plano: a chave de idempotência mudou de versão e inclui a liquidação (sessão USD antiga não é reaproveitada)', /version: 8,[\s\S]{0,400}settlement_currency: chargeCurrency,\n\s+charge_amount: chargeAmount,/.test(rt))
checa('plano: reparo de "cannot combine currencies" cria o cliente novo pela moeda COBRADA', /\.update\(`\$\{user\.id\}:\$\{chargeCurrency\}:\$\{priorCustomerId\}`\)/.test(rt) && /currency_repair: chargeCurrency/.test(rt))
checa('plano: link privado do pack de $5 fica em USD (o cupom é em dólar)', /forced: privatePackPromo \? 'usd' : req\.nextUrl\.searchParams\.get\('currency'\)/.test(rt))
checa('Price id do Autopilot (USD) só entra quando a sessão é USD', /tier === 'autopilot' && chargeCurrency === 'usd' \? autopilotPriceIdOverride\(currency\) : null/.test(rt))
{
  const n = (rt.match(/const chargeAmount = settlementAmountMinor\(unitAmount, chargeCurrency\)/g) || []).length
  // KINEO-STUDIO-ADS-2026-09-25 — reancorado com motivo: o passe do Studio Ads é o 6º builder avulso e decide a moeda igual.
  // KINEO-PACOTE-3-FILMES-1610 — reancorado com motivo: o pacote "3 filmes" (US$ 19) é o 7º builder avulso e decide a moeda igual.
  checa('SKUs avulsos (pack, $2,90, top-up, piloto, atacado, passe do Studio Ads, pacote 3 filmes): 7 builders decidem a moeda', n === 7)
  const nCur = (rt.match(/^\s+currency: chargeCurrency,$/gm) || []).length
  const nAmt = (rt.match(/^\s+unit_amount: chargeAmount,$/gm) || []).length
  checa('SKUs avulsos: price_data E chave de idempotência usam a moeda/valor cobrados (6×2 + plano)', nCur >= 13 && nAmt >= 13)
  checa('nenhum `unit_amount: unitAmount,` cru sobrou fora da assinatura de idempotência do plano', (rt.match(/^\s+unit_amount: unitAmount,$/gm) || []).length === 1)
}
checa('rede de segurança: lê checkout_payment_failed por user_id + card_country BR + moeda usd, via service role, e falha fechada', /async function priorBrazilianCardFailure\(userId: string\): Promise<boolean>/.test(rt) && /\.eq\('name', 'checkout_payment_failed'\)\n\s+\.eq\('user_id', userId\)\n\s+\.eq\('metadata->>card_country', 'BR'\)\n\s+\.eq\('metadata->>currency', 'usd'\)/.test(rt) && /\} catch \{\n\s+return false\n\s+\}/.test(rt.slice(rt.indexOf('async function priorBrazilianCardFailure'), rt.indexOf('async function priorBrazilianCardFailure') + 1200)))
checa('a rota NÃO fixa payment_method_types (a Stripe escolhe pela moeda: Pix só em BRL)', !/^[ \t]*payment_method_types:/m.test(rt))

console.log('== webhook e régua ==')
const wh = rd('app/api/stripe/webhook/route.ts')
const cp = rd('lib/checkoutPricing.ts')
checa('renovação passa a moeda da fatura pela régua com moeda', /const renewalCredits = cotaDaAssinatura\(renewalTier, subscription\.metadata, renewalCreditsForInvoice\(renewalTier, invoice\.amount_paid, invoice\.currency\)\)/.test(wh) && /import \{ renewalCreditsForInvoice \} from '@\/lib\/settlementCurrency'/.test(wh))
// KINEO-PRECO-V8-A-2026-09-28 — reancorado com motivo: o vigente em reais é R$ 274,90; quem paga a tabela V5 (R$ 199,90)
// comprou 300 e MANTÉM; só abaixo do piso V5 cai para o legado V6 (180).
checa('régua executada: fatura em reais no preço vigente (R$ 274,90) → grant vigente 300', m.renewalCreditsForInvoice('pro', 27490, 'brl') === 300)
checa('régua executada: fatura em reais na tabela V5 (R$ 199,90, assinante de antes de 28/09) → mantém 300', m.renewalCreditsForInvoice('pro', 19990, 'brl') === 300)
checa('régua executada: fatura em reais abaixo do piso V5 (R$ 149,90) → legado 180', m.renewalCreditsForInvoice('pro', 14990, 'brl') === 180)
checa('régua executada: R$ 49,90 no Starter NÃO é comparado com 1290 de dólar (e mantém 60)', m.renewalCreditsForInvoice('starter', 4990, 'brl') === 60)
checa('régua executada: fatura em dólar delega à fonte única (5900 no Studio = 300; 3990 = V5, mantém 300; 2900 = legado 180)', m.renewalCreditsForInvoice('pro', 5900, 'usd') === 300 && m.renewalCreditsForInvoice('pro', 3990, 'usd') === 300 && m.renewalCreditsForInvoice('pro', 2900, 'USD') === 180 && m.renewalCreditsForInvoice('pro', 2900, null) === 180)
checa('o tipo de exibição continua USD-only (nenhuma tela reabriu multi-moeda)', /export type CheckoutCurrency = 'usd'$/m.test(cp))

console.log('== telas ==')
const geo = rd('app/api/geo/route.ts')
checa('/api/geo devolve settlement_currency (IP + idioma; só exibição)', /settlement_currency: settlement\.currency/.test(geo) && /resolveSettlementCurrency\(\{ ipCountry: country, acceptLanguage: req\.headers\.get\('accept-language'\) \}\)/.test(geo))
const pr = rd('app/pricing/PricingClient.tsx')
// KINEO-ANUAL-40OFF-2026-10-05 — o anual ganhou o "≈" na frente (é o anual ÷ 12); a fonte do número é a mesma.
checa('/pricing: o preço grande segue em dólar (p.price / annualPrices) — nada mudou no número', /\? `≈ \$\{annualPrices\[p\.tier as PaidTier\]\.perMonth\}`\n\s+: p\.price\}/.test(pr))
// 25/09: o merge visual do GPT trocou a cor fixa #86868b por var(--muted) (tema claro/escuro); a condição é o contrato, a classe não.
// KINEO-PRICING-LETRA-12-1211 — a linha "Charged in BRL" subiu de 11,5 px para 12 px (nenhum texto do /pricing abaixo de 12 px); a regra (só com /api/geo = brl) não muda.
checa('/pricing: a linha "Charged in BRL" só aparece quando o /api/geo diz brl', /\{settlementCurrency === 'brl' \? \(\n\s+<div className="mt-1 text-\[12px\] font-medium text-\[(#86868b|var\(--muted\))\]" data-testid="settlement-note">/.test(pr))
checa('/pricing: a linha usa a TABELA (planSettlementAmountMinor) — mensal e anual', /planSettlementAmountMinor\(\n\s+p\.tier as PaidTier,\n\s+billing === 'annual' \? 'annual' : 'monthly',\n\s+'brl',/.test(pr))
checa('/pricing: estado nasce em usd (americano nunca vê a linha, nem por um frame)', /useState<SettlementCurrency>\('usd'\)/.test(pr))
const cc = rd('app/checkout/cancelled/page.tsx')
checa('/checkout/cancelled: com settle=brl diz o valor exato em reais', /const settleBrl = searchParams\.get\('settle'\) === 'brl'/.test(cc) && /Your card is charged in Brazilian reais: \$\{settleBrlFirst\}\$\{settleBrlLabel\}/.test(cc) && /const settleBrlFirst = settleBrl && primeiroMes\n/.test(cc))
checa('/checkout/cancelled: sem settle, o texto é o de sempre', /: renewalCopyBase\n/.test(cc))

console.log(`\n${ok} ok · ${falhas.length} falhas`)
for (const f of falhas) console.log('  ✗', f)
process.exit(falhas.length ? 1 : 0)

// KINEO-STUDIO39-OMNI16-0812 [dono 08/12 ~23:30: "A e A"; 09/12 ~00:35: "Eu só vou abaixar o preço do estúdio, não vou mexer nos vídeos
// ainda. 39, 320 créditos."] — guardião sem rede do Studio de US$ 39 / 320.
// Trava: (1) o preço e o grant novos e cada campo derivado (anual 30%, boas-vindas 50%, reais pela fórmula da casa);
// (2) a escada: US$/crédito do Studio abaixo do Creator; (3) a margem no pior caso; (4) QUEM JÁ ASSINA O STUDIO DE US$ 59 MANTÉM 470
// em toda fatura que esse preço cobrou (mensal e anual, dólar e reais, renovação e recarga anual — Stripe, Dodo e PayPal); (5) o espelho
// em reais do legado; (6) o filme padrão de 15 s (Omni) INALTERADO em 10 créditos e o trial em 10 (o código "OMNI16" ficou só no nome:
// o Omni a 16 saiu da entrega por ordem do dono); (7) a mensagem do motor só-Studio lê o preço da fonte; (8) a lista de valores
// ocupados do Studio Ads é legível pelos guardiões que a leem por regex.
// Cada trava tem um mutante que precisa ficar vermelho.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const FONTES = {
  preco: 'lib/checkoutPricing.ts',
  moeda: 'lib/settlementCurrency.ts',
  recarga: 'lib/billing/annualRefill.ts',
  gate: 'lib/enginePlanGate.ts',
  custo: 'lib/credits/engineCost.ts',
  teste: 'lib/freeTierOffer.ts',
  grant: 'lib/payments/grant.ts',
  paypalCat: 'lib/paypalCatalog.ts',
  paypal: 'lib/paypal.ts',
  paypalVenda: 'lib/payments/paypal.ts',
  dodo: 'app/api/dodo/webhook/route.ts',
  ads: 'lib/ads/offer.ts',
  dodoCat: 'lib/dodoCatalog.ts',
  dodoCheckout: 'app/api/dodo/checkout/route.ts',
  pricing: 'app/pricing/PricingClient.tsx',
  stripeWebhook: 'app/api/stripe/webhook/route.ts',
  cancelSave: 'app/api/stripe/cancel-save/route.ts',
  trial: 'lib/reverseTrial.ts',
}

async function avalia(trocas = {}) {
  const falhas = []
  const checa = (n, c) => { if (!c) falhas.push(n) }
  const aplica = (rel, text) => (trocas[rel.replace(/\\/g, '/')] ? trocas[rel.replace(/\\/g, '/')](text) : text)
  const texto = (rel) => aplica(rel, lf(rel))
  const carrega = createOfflineLoader({ source: aplica })
  const P = carrega(FONTES.preco), S = carrega(FONTES.moeda), A = carrega(FONTES.recarga), G = carrega(FONTES.gate)
  const C = carrega(FONTES.custo), T = carrega(FONTES.teste), GR = carrega(FONTES.grant), PC = carrega(FONTES.paypalCat)
  const D = carrega(FONTES.dodoCat)

  // (1) preço e grant novos
  checa('Studio mensal US$ 39 (3900) e 320 créditos', P.TIER_PRICES.pro.usd === 3900 && P.TIER_CREDITS.pro === 320)
  checa('Starter e Creator intocados (900/40 e 1900/150)', P.TIER_PRICES.starter.usd === 900 && P.TIER_CREDITS.starter === 40 && P.TIER_PRICES.basic.usd === 1900 && P.TIER_CREDITS.basic === 150)
  checa('anual normal do Studio US$ 328 (12 × 39 × 0,70 = 327,60, a régua do Creator: 159,60 → 160)', P.ANNUAL_PRICES.pro.usd === 32800 && P.ANNUAL_PRICES.basic.usd === 16000)
  checa('anual de boas-vindas do Studio US$ 234 (12 × 39 × 0,50)', P.ANNUAL_WELCOME_PRICES.pro.usd === 23400)
  checa('reais: mensal R$ 194,90 = usdToBrlMinor(3900), a fórmula do Creator (1900 → R$ 94,90)', S.BRL_PLAN_PRICES_MINOR.pro.monthly === 19490 && S.usdToBrlMinor(3900) === 19490 && S.BRL_PLAN_PRICES_MINOR.basic.monthly === S.usdToBrlMinor(1900))
  checa('reais: anual R$ 1.637,90 e boas-vindas R$ 1.169,90', S.BRL_PLAN_PRICES_MINOR.pro.annual === 163790 && S.brlAnnualFromMonthly(19490) === 163790 && S.BRL_ANNUAL_WELCOME_MINOR.pro === 116990)
  checa('espelhos de reais em checkoutPricing = settlementCurrency', P.ANNUAL_BRL_CURRENT_MINOR.pro === S.BRL_PLAN_PRICES_MINOR.pro.annual && P.ANNUAL_WELCOME_BRL_MINOR.pro === S.BRL_ANNUAL_WELCOME_MINOR.pro)
  checa('invariantes da casa vazios (preço e liquidação)', P.checkPricingInvariants().length === 0 && S.checkSettlementInvariants({ starter: 900, basic: 1900, pro: 3900 }).length === 0)

  // (7) a mensagem do motor só-Studio lê o preço da fonte (nada digitado)
  const msg = G.engineGateMessage('hollywood')
  checa('a mensagem do motor só-Studio diz "$39/mo" e é formatCheckoutMoney(TIER_PRICES.pro), sem preço digitado no módulo',
    msg.includes(`(${P.formatCheckoutMoney('usd', P.TIER_PRICES.pro.usd)}/mo, every engine)`) && msg.includes('($39/mo, every engine)') &&
    !/\$\d+(?:\.\d+)?\/mo/.test(texto(FONTES.gate)) && /from '@\/lib\/checkoutPricing'/.test(texto(FONTES.gate)))

  // (2) escada e (3) margem
  const porCredito = (t) => P.TIER_PRICES[t].usd / 100 / P.TIER_CREDITS[t]
  checa('US$/crédito: Studio (0,1219) abaixo do Creator (0,1267), Creator abaixo do Starter', porCredito('pro') < porCredito('basic') && porCredito('basic') < porCredito('starter'))
  checa('pior caso do Studio fica positivo (líquido 37,57 contra COGS 36,87)', P.netAfterStripeUsd(39) - P.worstCaseCogsUsd(320) > 0)

  // (4) o Studio de US$ 59 segue com 470 — Stripe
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

  // (4) o Studio de US$ 59 segue com 470 — Dodo e PayPal (a mesma regra de legado; o resto, o grant de hoje como antes)
  const alt = P.creditosDoTrilhoAlternativo0812
  checa('trilhos alternativos: Studio a 5900 / 49600 / 35400 → 470; a 3900 / 32800 / 23400, sem valor ou outro valor → 320',
    alt('pro', 5900) === 470 && alt('pro', 49600) === 470 && alt('pro', 35400) === 470 && alt('pro', 3900) === 320 && alt('pro', 32800) === 320 &&
    alt('pro', 23400) === 320 && alt('pro', null) === 320 && alt('pro', undefined) === 320 && alt('pro', 5490) === 320)
  checa('trilhos alternativos: Starter e Creator seguem o grant de hoje em qualquer valor (5900 no Creator → 150)', alt('basic', 5900) === 150 && alt('starter', 900) === 40 && alt('basic', 1900) === 150)
  checa('PayPal: paypalPlanCreditsFor = a mesma regra (5900 → 470, 3900 → 320, sem valor → 320)', PC.paypalPlanCreditsFor('pro', 5900) === 470 && PC.paypalPlanCreditsFor('pro', 3900) === 320 && PC.paypalPlanCreditsFor('pro', null) === 320 && PC.paypalPlanCreditsFor('basic', 5900) === 150)

  // Dodo, EXECUTADO: a ativação e a renovação gravam 470 numa cobrança de US$ 59 e 320 no preço novo.
  const dodoFalso = (row) => {
    const gravado = {}
    const q = {
      select() { return q }, eq() { return q }, is() { return q },
      single: async () => ({ data: { credit_rule: null, ...row }, error: null }), maybeSingle: async () => ({ data: { id: 'u', credit_rule: null }, error: null }), // KINEO-CREDITO-POR-SEGUNDO-2612 — conta sem carimbo
      update(patch) { Object.assign(gravado, patch); return q },
    }
    return { db: { from: () => q }, gravado }
  }
  const dodoRenova = async (valor) => { const f = dodoFalso({ video_credits: 7 }); await GR.renewSubscriptionCredits(f.db, { userId: 'u', tier: 'pro', subscriptionId: 's', subscriptionColumn: 'dodo_subscription_id', valorPagoUsdMinor: valor, regra: 'filme' }); return f.gravado.video_credits }
  const dodoAtiva = async (valor) => { const f = dodoFalso({ video_credits: 7, plan: 'free', is_pro: false }); await GR.grantSubscriptionPlan(f.db, { userId: 'u', tier: 'pro', subscriptionId: 's', subscriptionColumn: 'dodo_subscription_id', valorPagoUsdMinor: valor, regra: 'filme' }); return f.gravado.video_credits }
  checa('Dodo (executado): renovação de US$ 59 → 470; de US$ 39 → 320; sem valor → 320', (await dodoRenova(5900)) === 470 && (await dodoRenova(3900)) === 320 && (await dodoRenova(null)) === 320)
  checa('Dodo (executado): ativação de US$ 59 soma 470; de US$ 39 soma 320', (await dodoAtiva(5900)) === 477 && (await dodoAtiva(3900)) === 327)
  const dodo = texto(FONTES.dodo)
  checa('Dodo: o webhook passa o valor da assinatura para a ativação e a renovação',
    /grantSubscriptionPlan\(admin, \{ userId: resolved\.userId, tier, subscriptionId, subscriptionColumn: SUBSCRIPTION_COLUMN, valorPagoUsdMinor, regra \}\)/.test(dodo) &&
    /renewSubscriptionCredits\(admin, \{ userId: resolved\.userId, tier, subscriptionId, subscriptionColumn: SUBSCRIPTION_COLUMN, valorPagoUsdMinor, regra \}\)/.test(dodo))

  // PayPal, EXECUTADO: lib/paypal.ts com o updatePaymentProfile falso (a renovação e a ativação usam o snapshot do perfil).
  const paypalCom = (perfil) => {
    const visto = {}
    const L = createOfflineLoader({ source: aplica, mocks: { './payments/alternative': {
      updatePaymentProfile: async (_admin, _user, fn) => { Object.assign(visto, fn(perfil)) },
      grantAlternativePack: async () => {}, paymentError: (c) => new Error(c), GrantNotAppliedError: class extends Error {},
    }, '@/lib/credits/regraDaConta2701': { porContaNaRegra: async () => 'filme', regraDaConta: async () => 'filme', regraGravada: () => 'filme' } } }) // KINEO-CREDITO-POR-SEGUNDO-2612 — conta sem carimbo: a conta de hoje
    return { PP: L(FONTES.paypal), visto }
  }
  {
    const a1 = paypalCom({ video_credits: 0, paypal_subscription_id: 'sub' }); await a1.PP.renewSubscriptionCredits({}, 'u', 'pro', 5900)
    const a2 = paypalCom({ video_credits: 0, paypal_subscription_id: 'sub' }); await a2.PP.renewSubscriptionCredits({}, 'u', 'pro', 3900)
    const a3 = paypalCom({ video_credits: 0, paypal_subscription_id: 'sub' }); await a3.PP.activateSubscription({}, 'u', 'pro', 'sub', 49600)
    const a4 = paypalCom({ video_credits: 5, paypal_subscription_id: null }); await a4.PP.activateSubscription({}, 'u', 'pro', 'sub', 3900)
    checa('PayPal (executado): renovação de US$ 59 → 470, de US$ 39 → 320; venda anual de US$ 496 na assinatura de sempre → 470; 1ª venda de US$ 39 soma 320',
      a1.visto.video_credits === 470 && a2.visto.video_credits === 320 && a3.visto.video_credits === 470 && a4.visto.video_credits === 325)
  }
  const venda = texto(FONTES.paypalVenda)
  checa('PayPal: a venda passa o valor (USD conferido) à ativação e registra o grant real',
    /const valorPagoUsdMinor = Math\.round\(Number\(sale\.amount\?\.total\) \* 100\)/.test(venda) && venda.includes('await activateSubscription(db, userId, mapped.tier, subId, valorPagoUsdMinor, regra)') &&
    venda.includes('credits_granted: await paypalQuotaFor(db, userId, mapped.tier, valorPagoUsdMinor, regra)')) // KINEO-CREDITO-POR-SEGUNDO-2612

  // (5) espelho em reais
  checa('espelho do legado em reais = os valores que o Studio de US$ 59 cobrava e o mesmo grant',
    JSON.stringify(S.LEGACY_STUDIO_59_0812_BRL_MINOR) === JSON.stringify([29490, 247790, 176990]) && S.LEGACY_STUDIO_59_0812_CREDITS_BRL === P.LEGACY_STUDIO_59_0812_CREDITS &&
    P.LEGACY_STUDIO_59_0812_BRL_ANUAL.every((v) => S.LEGACY_STUDIO_59_0812_BRL_MINOR.includes(v)) && JSON.stringify(P.LEGACY_STUDIO_59_0812_USD_MINOR) === JSON.stringify([5900, 49600, 35400]))

  // (6) o filme padrão de 15 s (Omni) NÃO muda nesta entrega (dono 09/12 ~00:35: "Eu só vou abaixar o preço do estúdio, não vou mexer nos vídeos ainda").
  const cc = C.creditCostForDuration
  checa('Omni 15 s INALTERADO: 10 créditos para quem paga e para quem não paga (FILME_PADRAO_15S_CREDITOS_0212 = 10); 35 s = 21, 60 s = 35',
    cc('cinematic_ai', true, 15) === 10 && cc('cinematic_ai', false, 15) === 10 && C.FILME_PADRAO_15S_CREDITOS_0212 === 10 && cc('cinematic_ai', true, 35) === 21 && cc('cinematic_ai', true, 60) === 35)
  checa('o trial segue em 10 créditos e paga EXATAMENTE 1 filme grátis de 15 s',
    /^export const TRIAL_CREDIT_CAP = 10$/m.test(texto(FONTES.trial)) && T.TRIAL_GRANT_CREDITS_COPY === 10 && T.TRIAL_FREE_FILM_CREDITS === 10 && T.TRIAL_SEEDANCE15_FILMS === 1)
  checa('o débito continua só por debitVideoCredits: nenhum rpc de débito nos arquivos de grant desta entrega',
    !texto(FONTES.grant).includes("rpc('debit_video_credits'") && !texto(FONTES.paypal).includes("rpc('debit_video_credits'"))

  // (9) VOLTA do revisor, 09/12 — item 1: a 1ª compra na Stripe pelo VALOR da sessão (sessão de US$ 59 aberta antes do deploy ou
  // recuperada pelo link de 30 dias entrega 470, como a renovação dela).
  const pv = S.creditosPeloValorDoPlano0812
  checa('1ª compra: Studio de US$ 59 em dólar (5900 / 49600 / 35400) e em reais (29490 / 247790 / 176990) → 470',
    pv('pro', 5900, 'usd') === 470 && pv('pro', 49600, 'usd') === 470 && pv('pro', 35400, 'USD') === 470 &&
    pv('pro', 29490, 'brl') === 470 && pv('pro', 247790, 'brl') === 470 && pv('pro', 176990, 'BRL') === 470)
  checa('1ª compra: preço novo e o resto = o grant de hoje (3900 → 320; R$ 194,90 → 320; 5900 em reais, euro ou sem valor → 320; Creator a 5900 → 150)',
    pv('pro', 3900, 'usd') === 320 && pv('pro', 19490, 'brl') === 320 && pv('pro', 5900, 'brl') === 320 && pv('pro', 5900, 'eur') === 320 &&
    pv('pro', null, 'usd') === 320 && pv('basic', 5900, 'usd') === 150 && pv('starter', 900, 'usd') === 40)
  const wh = texto(FONTES.stripeWebhook)
  checa('webhook da Stripe: o grant da 1ª compra (checkout.session.completed) e o credits_granted do evento leem o valor da sessão',
    // KINEO-CREDITO-POR-SEGUNDO-2612 — a mesma conta, agora por dentro de cotaDaAssinatura (só a sessão com o carimbo 'segundo' sai dela)
    (wh.match(/const planCredits = cotaDaAssinatura\(tier, session\.metadata, creditosPeloValorDoPlano0812\(tier, session\.amount_subtotal \?\? session\.amount_total, session\.currency\)\)/g) || []).length === 2 &&
    !/const planCredits = TIER_CREDITS\[tier\]/.test(wh))

  // item 2: a Dodo só vende o Studio quando o produto de lá cobra o preço da tela. Dono 09/12: "troquei o Studio na Dodo para 39" → aberto.
  // Um mundo com a constante em false (abaixo) prova que voltar a false esconde o caminho de novo.
  const naoReprecado = createOfflineLoader({ source: (rel, text) => {
    const t = aplica(rel, text)
    return rel.replace(/\\/g, '/') === FONTES.dodoCat
      ? t.replace('export const DODO_STUDIO_REPRECADO = true', 'export const DODO_STUDIO_REPRECADO = false').replace("export const DODO_STUDIO_REPRECADO_EM: string | null = '2026-12-09T04:17:00Z'", 'export const DODO_STUDIO_REPRECADO_EM: string | null = null')
      : t
  } })(FONTES.dodoCat)
  checa('Dodo: DODO_STUDIO_REPRECADO = true com a hora da troca (09/12 04:17 UTC); Studio, Starter e Creator saem pela Dodo',
    D.DODO_STUDIO_REPRECADO === true && D.DODO_STUDIO_REPRECADO_EM === '2026-12-09T04:17:00Z' && D.dodoVendeOPlano0812('pro') === true && D.dodoVendeOPlano0812('studio') === true &&
    D.dodoVendeOPlano0812('starter') === true && D.dodoVendeOPlano0812('basic') === true && D.dodoVendeOPlano0812('creator') === true)
  checa('Dodo com a constante em false: o Studio NÃO sai (pro / studio); Starter e Creator saem',
    naoReprecado.dodoVendeOPlano0812('pro') === false && naoReprecado.dodoVendeOPlano0812('studio') === false &&
    naoReprecado.dodoVendeOPlano0812('starter') === true && naoReprecado.dodoVendeOPlano0812('basic') === true && naoReprecado.dodoVendeOPlano0812('creator') === true)
  const dc = texto(FONTES.dodoCheckout)
  checa('Dodo: a rota recusa o Studio antes de abrir a Dodo e manda ao /pricing (botão da Stripe)',
    dc.includes("if (sku === 'studio' && !dodoVendeOPlano0812(sku)) return NextResponse.redirect(new URL('/pricing?tier=pro&from=dodo_studio_reprecando', req.url), 303)") &&
    dc.indexOf("if (sku === 'studio' && !dodoVendeOPlano0812(sku))") < dc.indexOf('createDodoCheckout('))
  const pc = texto(FONTES.pricing)
  checa('Dodo: os 2 links UPI do /pricing passam por dodoVendeOPlano0812(p.tier); o botão da Stripe segue sem essa condição',
    (pc.match(/\/api\/dodo\/checkout\?tier=\$\{p\.tier\}/g) || []).length === 2 && (pc.match(/dodoVendeOPlano0812\(p\.tier\)/g) || []).length === 2 &&
    pc.includes("onClick={() => handleBuy(p.tier as PaidTier)}") && pc.includes('onBuy={() => handleBuy(tier)}') && !/dodoVendeOPlano0812[^\n]*handleBuy/.test(pc))

  // item 3: Studio da Dodo sem valor em USD (moeda local): nascida antes da troca (ou sem data legível) segue com 470; depois, o grant de hoje.
  const vd = D.valorUsdDaAssinaturaDodo0812
  checa('Dodo sem valor em USD, já repreçado: Studio criado antes da troca ou sem data → 5900 (470); depois → null (320); com USD → o valor; Starter / Creator → null',
    vd('pro', 'INR', null, '2026-12-01T00:00:00Z') === 5900 && vd('pro', 'INR', null, 'lixo') === 5900 && vd('pro', null, null, null) === 5900 &&
    vd('pro', 'INR', null, '2026-12-20T00:00:00Z') === null && vd('pro', 'USD', 3900, '2026-12-01T00:00:00Z') === 3900 && vd('pro', 'usd', 5900, null) === 5900 &&
    vd('basic', 'INR', 1900, null) === null && vd('starter', 'BRL', null, null) === null &&
    PC.paypalPlanCreditsFor('pro', vd('pro', 'INR', null, '2026-12-01T00:00:00Z')) === 470 && PC.paypalPlanCreditsFor('pro', vd('pro', 'INR', null, '2026-12-20T00:00:00Z')) === 320)
  const vn = naoReprecado.valorUsdDaAssinaturaDodo0812
  checa('Dodo sem valor em USD, com a constante em false: todo Studio é o produto de US$ 59 → 5900 (470), qualquer data',
    vn('pro', 'INR', null, '2026-12-20T00:00:00Z') === 5900 && vn('pro', null, null, null) === 5900 && vn('basic', 'INR', null, null) === null)
  checa('Dodo: o webhook passa o valor por valorUsdDaAssinaturaDodo0812 (moeda, recurring_pre_tax_amount, created_at)',
    dodo.includes("const valorPagoUsdMinor = valorUsdDaAssinaturaDodo0812(tier, str(data, 'currency'), num(data, 'recurring_pre_tax_amount'), str(data, 'created_at'))"))

  // item 4: a tela de cancelamento mostra a cota real (470 no legado), pelo mesmo helper do webhook.
  const cs = texto(FONTES.cancelSave)
  checa('cancel-save: a cota vem de creditosPeloValorDoPlano0812 com o preço e a moeda da assinatura',
    cs.includes('const planQuota = tier ? cotaNaConta(tier, carimbos, creditosPeloValorDoPlano0812(tier, valorDoPlanoMinor, moedaDoPlano), lerRegraDoCredito(profile?.credit_rule)) : 0') &&
    cs.includes("valorDoPlanoMinor = typeof unit === 'number' ? unit : null") && cs.includes('const unit = sub.items?.data?.[0]?.price?.unit_amount') &&
    cs.includes('moedaDoPlano = sub.items?.data?.[0]?.price?.currency ?? sub.currency ?? null'))

  // (8) a lista de ocupados do Studio Ads, lida como os guardiões leem (regex + split por vírgula)
  const ocupados = ((texto(FONTES.ads).match(/ONE_TIME_USD_MINOR_OCCUPIED: readonly number\[\] = \[([^\]]*)\]/) || [])[1] || '').split(',').map((s) => s.trim()).filter(Boolean).map(Number).filter((n) => Number.isFinite(n))
  checa('Studio Ads: a leitura por regex vê o Studio de US$ 39 (3900 / 23400 / 32800), o de US$ 59 (5900 / 35400 / 49600) e o 1º número (290)',
    [290, 3900, 23400, 32800, 5900, 35400, 49600].every((n) => ocupados.includes(n)) && ocupados.length === 25)
  return falhas
}

const troca = (rel, de, para) => ({ [rel]: (t) => { if (!t.includes(de)) throw new Error(`mutante sem alvo em ${rel}: ${de}`); return t.replace(de, para) } })

const base = await avalia()
for (const f of base) console.log('  FALHA ' + f)
console.log(base.length === 0 ? '  ok  fonte real: todas as travas verdes' : `  ${base.length} falha(s) na fonte real`)

const mutantes = [
  ['Studio de volta a 470 créditos', troca(FONTES.preco, '  pro: 320,', '  pro: 470,')],
  ['Studio a US$ 49', troca(FONTES.preco, '  pro: { usd: 3900 },', '  pro: { usd: 4900 },')],
  ['sem o degrau de US$ 59 em dólar', troca(FONTES.preco, "  if (tier === 'pro' && LEGACY_STUDIO_59_0812_USD_MINOR.includes(amountPaidMinor)) return LEGACY_STUDIO_59_0812_CREDITS // KINEO-STUDIO39-OMNI16-0812\n", '')],
  ['sem o degrau de US$ 59 em reais (renovação)', troca(FONTES.moeda, "  if (tier === 'pro' && typeof amountPaidMinor === 'number' && LEGACY_STUDIO_59_0812_BRL_MINOR.includes(amountPaidMinor)) return LEGACY_STUDIO_59_0812_CREDITS_BRL // KINEO-STUDIO39-OMNI16-0812\n", '')],
  ['sem o degrau de US$ 59 em reais (recarga anual)', troca(FONTES.recarga, "    if (cur === 'brl' && tier === 'pro' && LEGACY_STUDIO_59_0812_BRL_ANUAL.includes(annualAmountMinor)) return LEGACY_STUDIO_59_0812_CREDITS\n", '')],
  ['reais do Studio pela tabela velha', troca(FONTES.moeda, 'pro: { monthly: 19490, annual: 163790 },', 'pro: { monthly: 29490, annual: 247790 },')],
  ['boas-vindas em reais esquecida', troca(FONTES.moeda, 'basic: 56990, pro: 116990 }', 'basic: 56990, pro: 176990 }')],
  ['espelho do grant legado em reais divergente', troca(FONTES.moeda, 'export const LEGACY_STUDIO_59_0812_CREDITS_BRL = 470', 'export const LEGACY_STUDIO_59_0812_CREDITS_BRL = 320')],
  ['mensagem do motor com "$59" digitado', troca(FONTES.gate, "(${formatCheckoutMoney('usd', TIER_PRICES.pro.usd)}/mo, every engine)", '($59/mo, every engine)')],
  ['mensagem do motor com "$39" digitado (preço fora da fonte)', troca(FONTES.gate, "(${formatCheckoutMoney('usd', TIER_PRICES.pro.usd)}/mo, every engine)", '($39/mo, every engine)')],
  ['Omni 15 s sobe para 16 (o dono não mexe nos vídeos agora)', troca(FONTES.custo, 'export const FILME_PADRAO_15S_CREDITOS_0212 = 10', 'export const FILME_PADRAO_15S_CREDITOS_0212 = 16')],
  ['trial aumentado para 16', troca(FONTES.trial, 'export const TRIAL_CREDIT_CAP = 10', 'export const TRIAL_CREDIT_CAP = 16')],
  ['trilhos alternativos sem o degrau de US$ 59', troca(FONTES.preco, "  if (tier === 'pro' && typeof valorPagoUsdMinor === 'number' && LEGACY_STUDIO_59_0812_USD_MINOR.includes(valorPagoUsdMinor)) return LEGACY_STUDIO_59_0812_CREDITS\n", '')],
  ['Dodo ativa e renova pelo TIER_CREDITS de hoje', troca(FONTES.grant, 'creditosDoTrilhoAlternativo0812(input.tier, input.valorPagoUsdMinor), conta)', 'creditosDoTrilhoAlternativo0812(input.tier, null), conta)')], // KINEO-CREDITO-POR-SEGUNDO-2612 — um lugar só
  ['webhook da Dodo não passa o valor', troca(FONTES.dodo, "num(data, 'recurring_pre_tax_amount'), str(data, 'created_at'))", "null, str(data, 'created_at'))")],
  ['PayPal ativa e renova pelo grant de hoje', troca(FONTES.paypal, 'paypalPlanCreditsFor(tier, valorPagoUsdMinor), conta)', 'PAYPAL_PLAN_CREDITS[tier], conta)')], // KINEO-CREDITO-POR-SEGUNDO-2612 — um lugar só
  ['a venda do PayPal não passa o valor', troca(FONTES.paypalVenda, 'await activateSubscription(db, userId, mapped.tier, subId, valorPagoUsdMinor, regra)', 'await activateSubscription(db, userId, mapped.tier, subId, null, regra)')],
  ['débito fora de debitVideoCredits no grant da Dodo', troca(FONTES.grant, "import type { SupabaseClient } from '@supabase/supabase-js'", "import type { SupabaseClient } from '@supabase/supabase-js'\nconst _x = (db: any) => db.rpc('debit_video_credits', {})")],
  ['1ª compra na Stripe de volta ao TIER_CREDITS (grant)', troca(FONTES.stripeWebhook, '        const planCredits = cotaDaAssinatura(tier, session.metadata, creditosPeloValorDoPlano0812(tier, session.amount_subtotal ?? session.amount_total, session.currency))', '        const planCredits = TIER_CREDITS[tier]')],
  ['credits_granted da 1ª compra de volta ao TIER_CREDITS', troca(FONTES.stripeWebhook, '  const planCredits = cotaDaAssinatura(tier, session.metadata, creditosPeloValorDoPlano0812(tier, session.amount_subtotal ?? session.amount_total, session.currency)) // KINEO-CREDITO-POR-SEGUNDO-2612\n  const introCreditsRaw', '  const planCredits = TIER_CREDITS[tier]\n  const introCreditsRaw')],
  ['1ª compra em reais sem o legado', troca(FONTES.moeda, "LEGACY_STUDIO_59_0812_BRL_MINOR.includes(valorMinor) ? LEGACY_STUDIO_59_0812_CREDITS_BRL : TIER_CREDITS[tier]", 'TIER_CREDITS[tier]')],
  ['1ª compra em dólar sem o legado', troca(FONTES.moeda, "if (cur === 'usd') return creditosDoTrilhoAlternativo0812(tier, valorMinor)", "if (cur === 'usd') return TIER_CREDITS[tier]")],
  ['Studio da Dodo fechado de novo sem ordem', troca(FONTES.dodoCat, 'export const DODO_STUDIO_REPRECADO = true', 'export const DODO_STUDIO_REPRECADO = false')],
  ['a constante não manda mais no Studio da Dodo', troca(FONTES.dodoCat, '  if (tier === \'pro\' || tier === \'studio\') return DODO_STUDIO_REPRECADO && DODO_STUDIO_REPRECADO_EM !== null', '  if (tier === \'pro\' || tier === \'studio\') return true')],
  ['rota da Dodo sem a trava do Studio', troca(FONTES.dodoCheckout, "  if (sku === 'studio' && !dodoVendeOPlano0812(sku)) return", "  if (false && !dodoVendeOPlano0812(sku)) return")],
  ['card novo do /pricing mostra o UPI do Studio', troca(FONTES.pricing, "!affiliateOnCard(p.tier) && dodoVendeOPlano0812(p.tier) ? (", '!affiliateOnCard(p.tier) ? (')],
  ['card antigo do /pricing mostra o UPI do Studio', troca(FONTES.pricing, "!planSwitch.subscribed && dodoVendeOPlano0812(p.tier) && (", '!planSwitch.subscribed && (')],
  ['Dodo sem valor em USD derruba o Studio a 320', troca(FONTES.dodoCat, '  if (!DODO_STUDIO_REPRECADO || DODO_STUDIO_REPRECADO_EM === null) return legado', '  if (!DODO_STUDIO_REPRECADO || DODO_STUDIO_REPRECADO_EM === null) return null')],
  ['Dodo depois da troca: data ao contrário', troca(FONTES.dodoCat, 'criada < Date.parse(DODO_STUDIO_REPRECADO_EM)', 'criada > Date.parse(DODO_STUDIO_REPRECADO_EM)')],
  ['webhook da Dodo volta à leitura só em USD', troca(FONTES.dodo, "valorUsdDaAssinaturaDodo0812(tier, str(data, 'currency'), num(data, 'recurring_pre_tax_amount'), str(data, 'created_at'))", "((str(data, 'currency') ?? 'USD').toUpperCase() === 'USD' ? num(data, 'recurring_pre_tax_amount') : null)")],
  ['cancel-save mostra o TIER_CREDITS', troca(FONTES.cancelSave, 'const planQuota = tier ? cotaNaConta(tier, carimbos, creditosPeloValorDoPlano0812(tier, valorDoPlanoMinor, moedaDoPlano), lerRegraDoCredito(profile?.credit_rule)) : 0', 'const planQuota = tier ? TIER_CREDITS[tier] : 0')],
  ['cancel-save não lê o preço da assinatura', troca(FONTES.cancelSave, "valorDoPlanoMinor = typeof unit === 'number' ? unit : null", 'valorDoPlanoMinor = null')],
  ['comentário colado de volta na lista do Studio Ads', troca(FONTES.ads, '35400, 49600,\n  3900,', '35400, 49600, // comentário colado\n  3900,')],
]
let mortos = 0
for (const [nome, t] of mutantes) {
  let falhas
  try { falhas = await avalia(t) } catch (e) {
    if (/mutante sem alvo/.test(String(e?.message))) { console.log(`  FALHA ${e.message}`); continue } // alvo sumiu = mutante não prova nada
    falhas = ['erro: ' + e.message]
  }
  if (falhas.length > 0) { mortos++; console.log(`  ok  mutante morto: ${nome}`) } else console.log(`  FALHA mutante VIVO: ${nome}`)
}
console.log(`\n${base.length === 0 ? 'fonte verde' : 'fonte VERMELHA'} · ${mortos}/${mutantes.length} mutantes mortos`)
process.exit(base.length === 0 && mortos === mutantes.length ? 0 : 1)

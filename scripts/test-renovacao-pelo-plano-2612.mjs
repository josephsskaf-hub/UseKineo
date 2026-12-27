// RENOVACAO-PELO-PLANO-2612 — a cota de uma renovação é a do plano renovado, pelo preço cheio dele, e nunca pelo total da fatura. O webhook de verdade (app/api/stripe/webhook), com a conta e as
// assinaturas em memória. Sem rede. Cada contraprova estraga uma linha e tem de acusar.
//   1. o mesmo plano dá a mesma cota com desconto de Natal, cupom, crédito guardado na Stripe (inteiro ou em parte), rateio para mais ou para menos, e fatura normal;
//   2. quem assinou num preço antigo segue com a cota dele, em dólar e em reais, no mês e no ano;
//   3. quem trocou de plano na hora entre a virada e a cobrança recebe a cota do plano em que está.
import assert from 'node:assert/strict'
import { avisa, banco } from './test-support/aviso-da-stripe-2612.mjs'
import { MIN, U, mundo } from './test-support/mundo-da-troca-2612.mjs'

const WEBHOOK = 'app/api/stripe/webhook/route.ts', COTA = 'lib/billing/cotaDaRenovacao2612.ts', RESGATE = 'lib/billing/starterRescueServer.ts'
/** Uma conta com uma assinatura, e a fatura de renovação que a Stripe acabou de receber. */
async function renova({ tier, preco, moeda = 'usd', pago = preco, ano = false, regra, saldo = 0, naConta = null, extra = {}, fatura = {} }, troca) {
  const conta = { id: U, email: 'pessoa@exemplo.test', plan: tier, stripe_customer_id: 'cus_1', stripe_subscription_id: 'sub_1', video_credits: saldo, credit_rule: naConta }, linhas = { profiles: [conta], events: [], stripe_events: [] }
  const m = { troca, hora: { agora: Date.parse('2026-12-27T12:00:00Z') }, banco: banco(linhas), subs: { sub_1: { id: 'sub_1', customer: 'cus_1', status: 'active', metadata: { supabase_user_id: U, tier, ...(regra ? { credit_rule: regra } : {}), ...extra }, items: { data: [{ id: 'si_1', price: { unit_amount: preco, currency: moeda, recurring: { interval: ano ? 'year' : 'month' } } }] } } } }
  const r = await avisa(m, 'invoice.payment_succeeded', { id: 'in_1', billing_reason: 'subscription_cycle', subscription: 'sub_1', amount_paid: pago, total: pago, currency: moeda, created: Math.floor(m.hora.agora / 1000), ...fatura }); assert.equal(r.status, 200)
  return { saldo: conta.video_credits, plano: conta.plan, registro: linhas.events.find((e) => e.name === 'subscription_invoice_paid')?.metadata }
}
/** O mesmo preço cheio, com o total que cada situação deixa na fatura. */
const FATURAS = { normal: (p) => p, 'desconto de Natal, 30%': (p) => Math.round(p * 0.7), 'cupom de 50%': (p) => Math.round(p * 0.5), 'cupom de 10%': (p) => Math.round(p * 0.9), 'crédito na Stripe cobre tudo': () => 0, 'crédito na Stripe cobre uma parte': (p) => p - Math.min(p - 1, 500), 'rateio a pagar': (p) => p + 1234, 'rateio a devolver': (p) => p - Math.min(p - 1, 345), 'um centavo a mais': (p) => p + 1, 'um centavo a menos': (p) => p - 1, 'o valor do Studio de US$ 59': () => 5900 }
/** [plano, preço cheio, moeda, cota] — os de hoje e os de cada época que alguém ainda paga. */
const PRECOS = [['starter', 900, 'usd', 40], ['starter', 990, 'usd', 60], ['starter', 1290, 'usd', 60], ['starter', 700, 'usd', 60], ['basic', 1900, 'usd', 150], ['basic', 1990, 'usd', 150], ['basic', 1500, 'usd', 150], ['pro', 3900, 'usd', 320], ['pro', 3990, 'usd', 300], ['pro', 5490, 'usd', 300], ['pro', 2900, 'usd', 180], ['pro', 5900, 'usd', 470], ['business', 8400, 'usd', 500], ['autopilot', 29900, 'usd', 400], ['autopilot_lite', 5900, 'usd', 160],
  ['starter', 4490, 'brl', 40], ['starter', 4990, 'brl', 60], ['basic', 9490, 'brl', 150], ['pro', 19490, 'brl', 320], ['pro', 19990, 'brl', 300], ['pro', 14990, 'brl', 180], ['pro', 29490, 'brl', 470], ['business', 41990, 'brl', 500]]
const ANUAIS = [['starter', 7600, 'usd', 40], ['starter', 5400, 'usd', 40], ['pro', 32800, 'usd', 320], ['pro', 23400, 'usd', 320], ['pro', 49600, 'usd', 470], ['pro', 35400, 'usd', 470], ['pro', 163790, 'brl', 320], ['pro', 247790, 'brl', 470]]

const cenas = {
  // qualquer total, a mesma cota
  faturas: async (troca) => {
    for (const [lista, ano] of [[PRECOS, false], [ANUAIS, true]]) for (const [tier, preco, moeda, cota] of lista) for (const [nome, total] of Object.entries(FATURAS)) {
      const pago = total(preco), r = await renova({ tier, preco, moeda, pago, ano }, troca), diz = `${tier} ${preco} ${moeda}, ${nome} (${pago})`
      assert.equal(r.saldo, cota, diz); assert.deepEqual([r.registro.credits_granted, r.registro.amount_paid, r.registro.plan_price, r.registro.tier], [cota, pago, preco, tier], diz)
    }
  },
  // o que passa de uma cota continua, e a assinatura por segundo recebe a cota dela
  saldoERegra: async (troca) => {
    assert.equal((await renova({ tier: 'pro', preco: 3900, pago: 4900, saldo: 1000 }, troca)).saldo, 1000); assert.equal((await renova({ tier: 'pro', preco: 3900, pago: 4900, saldo: 310 }, troca)).saldo, 320)
    for (const [nome, total] of Object.entries(FATURAS)) { const r = await renova({ tier: 'starter', preco: 900, pago: total(900), regra: 'segundo', naConta: 'segundo' }, troca); assert.equal(r.saldo, 60, nome) }
    const c = await renova({ tier: 'starter', preco: 900, pago: 630, naConta: 'segundo' }, troca); assert.deepEqual([c.saldo, c.registro.credits_granted, c.registro.credits_paid], [69, 69, 40], 'vendida por filme numa conta por segundo')
    // assinatura sem preço que se leia: a cota de hoje do plano, nunca a do total
    for (const preco of [null, undefined]) assert.equal((await renova({ tier: 'pro', preco, pago: 2730 }, troca)).saldo, 320)
  },
  // depois de subir ou descer: o acerto da troca entra na fatura seguinte e não muda a cota. Na primeira hora do mês, vale o plano em que a conta está
  depoisDaTroca: async (troca) => {
    const ciclo = (m, pago) => { m.sub.latest_invoice.status = 'paid'; return m.avisa({ id: m.sub.latest_invoice.id, billing_reason: 'subscription_cycle', subscription: 'sub_1', amount_paid: pago, currency: 'usd', created: Math.floor(m.hora.agora / 1000) }) }
    for (const [de, para, acerto, cota] of [['starter', 'pro', 1500, 320], ['starter', 'pro', 2000, 320], ['basic', 'pro', 700, 320], ['pro', 'starter', -300, 40], ['pro', 'starter', -900, 40], ['basic', 'starter', -100, 40], ['pro', 'basic', -1000, 150]]) {
      const m = mundo({ troca, conta: { plan: de, video_credits: 0 } }), preco = m.L('lib/checkoutPricing.ts').TIER_PRICES[para].usd, nome = [de, para, acerto].join(' '); assert.equal((await m.clica(para)).status, 200); assert.equal(m.perfil.plan, para); m.perfil.video_credits = 0
      m.vira(); assert.equal((await ciclo(m, preco + acerto)).status, 200); assert.deepEqual(m.fim(), [para, cota, para], nome); m.perfil.video_credits = 0; m.vira(); await ciclo(m, preco); assert.equal(m.perfil.video_credits, cota, nome + ': e no mês seguinte')
    }
    // desceu na primeira hora: a fatura nasceu com o preço do Studio, e o dinheiro dele volta como crédito. A cota é a do Starter
    { const m = mundo({ troca, conta: { plan: 'pro', video_credits: 0 } }); m.vira(); m.hora.agora += 20 * MIN; await m.clica('starter'); await ciclo(m, 3900); assert.deepEqual(m.fim(), ['starter', 40, 'starter']) }
    // subir na primeira hora espera a cobrança do mês (SUBIDA-MES-NOVO-2612): entra a cota do Starter, e a subida leva à do Studio, uma vez
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 0 } }); m.vira(); assert.equal((await m.clica('pro')).body.error, 'renewal_in_progress'); await ciclo(m, 900); assert.deepEqual(m.fim(), ['starter', 40, 'starter']); assert.equal((await m.confirma('pro')).status, 200); assert.deepEqual(m.fim(), ['pro', 320, 'pro']) }
  },
  // a troca para o Starter depois da renovação recusada: a cota é a que a tela mostrou, com crédito guardado na Stripe ou sem
  resgate: async (troca) => {
    for (const pago of [900, 500, 1]) for (const [regra, cota] of [[undefined, 40], ['segundo', 60]]) {
      const agora = Date.parse('2026-12-27T12:00:00Z'), r = await renova({ tier: 'starter', preco: 900, pago, regra, naConta: regra ?? null, extra: { kineo_starter_rescue_at: new Date(agora).toISOString(), kineo_starter_rescue_from: 'pro', kineo_starter_rescue_invoice: 'in_0' }, fatura: { billing_reason: 'subscription_update' } }, troca)
      assert.deepEqual([r.saldo, r.registro.credits_granted, r.registro.starter_rescue], [cota, cota, true], `${pago} ${regra}`)
    }
  },
}
const PLANO = 'cotaDaRenovacao(renewalTier, subscription)', contraprovas = [
  ['a renovação olha o total da fatura', WEBHOOK, PLANO, 'cotaDaRenovacao(renewalTier, { ...subscription, items: { data: [{ price: { unit_amount: invoice.amount_paid, currency: invoice.currency } }] } })', 'faturas'],
  ['depois de subir, a renovação olha o total', WEBHOOK, PLANO, 'cotaDaRenovacao(renewalTier, { ...subscription, items: { data: [{ price: { unit_amount: invoice.amount_paid, currency: invoice.currency } }] } })', 'depoisDaTroca'],
  ['o registro não guarda o preço cheio', WEBHOOK, '            plan_price: renewalPlanPrice,', '           ', 'faturas'],
  ['todo mundo recebe a cota de hoje', COTA, 'renewalCreditsForInvoice(tier, preco, plano?.currency)', 'renewalCreditsForInvoice(tier, null, plano?.currency)', 'faturas'],
  ['preço em reais comparado com a tabela em dólar', COTA, 'renewalCreditsForInvoice(tier, preco, plano?.currency)', "renewalCreditsForInvoice(tier, preco, 'usd')", 'faturas'],
  ['a assinatura por segundo recebe a cota por filme', COTA, 'cotaDaAssinatura(tier, sub.metadata, renewalCreditsForInvoice(tier, preco, plano?.currency))', 'renewalCreditsForInvoice(tier, preco, plano?.currency)', 'saldoERegra'],
  ['o resgate olha o total da fatura', RESGATE, "creditosDoPlano('starter', 'filme'), conta)", '(input.amountPaid === 900 ? 40 : 60), conta)', 'resgate'],
]
const [soCena, semContra] = process.argv.slice(2), rodar = Object.keys(cenas).filter((c) => !soCena || c === soCena); assert.ok(rodar.length, 'cena que não existe')
for (const nome of rodar) { try { await cenas[nome]() } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } }
let vivas = 0, acusadas = 0
if (semContra !== '0') for (const c of contraprovas.filter((c) => rodar.includes(c[4]))) { try { await cenas[c[4]](c); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { if (/sem âncora única/.test(e.message)) throw e; acusadas++; if (process.env.VER_CONTRAPROVAS) console.log(`· ${c[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 170)}`) } }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`)
console.log(`renovação pelo plano: ${rodar.length} cenas certas, ${acusadas} contraprovas acusadas`)
process.exit(0)

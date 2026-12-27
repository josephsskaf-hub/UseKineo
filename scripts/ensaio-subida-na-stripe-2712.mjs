// SUBIDA-MES-NOVO-2612 · DESCONTO-DA-SUBIDA-2712 — o ensaio na Stripe de verdade, em MODO DE TESTE. A rota de troca de plano deste código fala com a Stripe; a conta e o banco ficam na memória.
// Confere o que nenhum teste de mentira prova: a Stripe aceita a linha negativa no mesmo pedido que muda o plano, cobra o que a pergunta mostrou, e um cartão recusado não deixa nada para trás.
//   STRIPE_TEST_KEY=<chave de teste, sk_test_...> node scripts/ensaio-subida-na-stripe-2712.mjs
// Só aceita chave de teste: não cobra ninguém. Cria pessoas de teste, cada uma com o próprio relógio, e apaga tudo no fim. Não é teste da porta: depende da rede.
import assert from 'node:assert/strict'
import Stripe from 'stripe'
import { mundo } from './test-support/mundo-da-troca-2612.mjs'

const chave = process.env.STRIPE_TEST_KEY ?? '', NOME = 'ensaio da subida de plano', DIA = 86_400
if (!/^[sr]k_test_/.test(chave)) { console.error('Falta STRIPE_TEST_KEY, com uma chave de teste (sk_test_...). Chave de produção não é aceita.'); process.exit(2) }
const stripe = new Stripe(chave, { apiVersion: '2024-06-20' }), dolar = (c) => (c < 0 ? '-' : '') + 'US$ ' + (Math.abs(c) / 100).toFixed(2), dorme = (ms) => new Promise((r) => setTimeout(r, ms)), relogios = []
const PRECO = { starter: 900, basic: 1900, pro: 3900, business: 8400 }, COTA = { starter: 40, basic: 150, pro: 320, business: 500 }

/** Uma pessoa de teste com o plano pago há `dias`, `usou` créditos do mês, e a rota em volta dela. */
async function pessoa(plano, { usou = 0, dias = 0, cupom } = {}) {
  const comeco = Math.floor(Date.now() / 1000), relogio = await stripe.testHelpers.testClocks.create({ frozen_time: comeco, name: NOME }); relogios.push(relogio.id)
  const cliente = await stripe.customers.create({ test_clock: relogio.id, name: NOME, payment_method: 'pm_card_visa', invoice_settings: { default_payment_method: 'pm_card_visa' } }), produto = await stripe.products.create({ name: 'Ensaio: ' + plano })
  const sub = await stripe.subscriptions.create({ customer: cliente.id, items: [{ price_data: { currency: 'usd', product: produto.id, unit_amount: PRECO[plano], recurring: { interval: 'month' } } }], metadata: { supabase_user_id: 'u1', tier: plano }, ...(cupom ? { discounts: [{ coupon: cupom }] } : {}) })
  assert.equal(sub.status, 'active'); const agora = sub.current_period_start + dias * DIA, avanca = async (quando) => { await stripe.testHelpers.testClocks.advance(relogio.id, { frozen_time: quando }); while ((await stripe.testHelpers.testClocks.retrieve(relogio.id)).status !== 'ready') await dorme(2000) }
  if (dias) await avanca(agora)
  const m = mundo({ stripeDeFora: stripe, conta: { plan: plano, video_credits: COTA[plano], stripe_subscription_id: sub.id, stripe_customer_id: cliente.id } }); m.hora.agora = agora * 1000; if (usou) m.gasta(usou)
  /** O que a Stripe tem agora: o preço, o mês, a última fatura, o que espera a próxima, e quanto seria a próxima cobrança. */
  const naStripe = async () => { const s = await stripe.subscriptions.retrieve(sub.id, { expand: ['latest_invoice'] }), f = s.latest_invoice, itens = (await stripe.invoiceItems.list({ customer: cliente.id, pending: true })).data; return { motivo: f.billing_reason, guardado: itens.reduce((soma, i) => soma + i.amount, 0), preco: s.items.data[0].price.unit_amount, plano: s.metadata.tier, comecou: s.current_period_start, acaba: s.current_period_end, fatura: f.id, situacao: f.status, pagou: f.amount_paid, linhas: f.lines.data.map((l) => [l.type, l.proration, l.amount]), esperando: itens.length, seguinte: (await stripe.invoices.createPreview({ customer: cliente.id, subscription: sub.id })).total } }
  const cartao = async (qual) => { const c = await stripe.paymentMethods.attach(qual, { customer: cliente.id }); await stripe.customers.update(cliente.id, { invoice_settings: { default_payment_method: c.id } }) }
  return { m, sub, agora, naStripe, cartao, avanca }
}
const cupom = async (duration) => (await stripe.coupons.create({ percent_off: 30, duration, name: NOME })).id
/** Pergunta, confirma, e confere na Stripe que cobrou o que mostrou, que o mês novo começou e que nada ficou para trás. `mensal` = a próxima cobrança, se não for o preço cheio. */
async function sobe(p, para, espera, mensal = PRECO[para]) {
  const { status, body: b } = await p.m.previa(para); assert.equal(status, 200, 'a pergunta não apareceu: ' + JSON.stringify(b)); if (espera !== undefined) assert.equal(b.charge.minor, espera, `a pergunta diz ${dolar(b.charge.minor)}, e a regra dá ${dolar(espera)}`)
  const r = await p.m.pede(para, { from: b.from, credits: b.credits_today, charge: b.charge }), s = await p.naStripe(); assert.equal(r.status, 200, 'a cobrança não passou: ' + JSON.stringify(r.body))
  assert.deepEqual([s.situacao, s.pagou, s.preco, s.plano, s.esperando, s.seguinte], ['paid', b.charge.minor, PRECO[para], para, 0, mensal], JSON.stringify(s)); assert.ok(Math.abs(s.comecou - p.agora) < 60, 'o mês novo começa hoje'); assert.ok(Math.abs(Date.parse(b.renews_at) / 1000 - s.acaba) < DIA, 'a data que mostrou é a da próxima cobrança'); assert.equal(p.m.perfil.video_credits, COTA[para])
  return `pagou ${dolar(s.pagou)}, linhas ${JSON.stringify(s.linhas)}, próxima ${dolar(s.seguinte)}`
}
const cenas = {
  'usou metade dos créditos no 1º dia': async () => sobe(await pessoa('basic', { usou: 75 }), 'pro', 3900 - 950),
  'usou tudo: paga o plano novo inteiro': async () => sobe(await pessoa('basic', { usou: 150 }), 'pro', 3900),
  'não usou nada, no dia 15: desconta os dias': async () => { const p = await pessoa('basic', { dias: 15 }), s = p.sub; return sobe(p, 'pro', 3900 - Math.round(1900 * (s.current_period_end - p.agora) / (s.current_period_end - s.current_period_start))) },
  'entrou com cupom de 30% no 1º mês: desconta do que pagou': async () => sobe(await pessoa('basic', { cupom: await cupom('once') }), 'pro', 3900 - 1330),
  'cupom que vale para sempre, com algo a descontar: não troca sozinho, e nada muda': async () => {
    const p = await pessoa('basic', { usou: 75, cupom: await cupom('forever') }), antes = await p.naStripe(), r = await p.m.previa('pro'); assert.deepEqual([r.status, r.body.error], [409, 'payment_needs_support'], JSON.stringify(r)); assert.deepEqual(await p.naStripe(), antes)
    // por que não troca: o mesmo pedido, feito direto, diz se a Stripe aplica o cupom também à nossa linha (a documentação diz que sim)
    const casa = await stripe.products.create({ name: 'Ensaio: desconto' }), feita = await stripe.subscriptions.update(p.sub.id, { items: [{ id: p.sub.items.data[0].id, price_data: { currency: 'usd', product: casa.id, unit_amount: 3900, recurring: { interval: 'month' } } }], proration_behavior: 'none', billing_cycle_anchor: 'now', payment_behavior: 'error_if_incomplete', add_invoice_items: [{ price_data: { currency: 'usd', product: casa.id, unit_amount: -665 } }], expand: ['latest_invoice'] })
    return `recusou como devia. O pedido direto cobrou ${dolar(feita.latest_invoice.total)}: ${feita.latest_invoice.total === 2730 - 665 ? 'o cupom NÃO toca na nossa linha' : 'o cupom toca na nossa linha, e a pergunta mostraria ' + dolar(2730 - 665)}`
  },
  'cupom que vale para sempre, e usou tudo: sobe com o cupom no mês novo': async () => sobe(await pessoa('basic', { usou: 150, cupom: await cupom('forever') }), 'pro', 2730, 2730),
  'cupom que vale para sempre, para o Business: o cupom sai na mesma troca, e o desconto vai inteiro': async () => sobe(await pessoa('basic', { usou: 75, cupom: await cupom('forever') }), 'business', 8400 - 665),
  'entrou com cupom no Studio, desceu e subiu no dia 15: volta metade do que pagou': async () => { const p = await pessoa('pro', { dias: 15, cupom: await cupom('once') }), s = p.sub; assert.equal((await p.m.pede('basic')).status, 200); const guardado = (await p.naStripe()).guardado; return `a descida guardou ${dolar(guardado)}; ` + await sobe(p, 'business', 8400 - Math.round(2730 * (s.current_period_end - p.agora) / (s.current_period_end - s.current_period_start))) },
  'para o Business': async () => sobe(await pessoa('pro', { usou: 160 }), 'business', 8400 - 1950),
  'desceu e subiu no mesmo mês, com tudo usado: nada volta': async () => { const p = await pessoa('pro', { usou: 320 }), d = await p.m.pede('starter'); assert.equal(d.status, 200, JSON.stringify(d.body)); assert.ok((await p.naStripe()).esperando > 0, 'a descida deixa um acerto à espera'); return sobe(p, 'business', 8400) },
  'cartão recusado: nada muda, e nada fica à espera': async () => {
    const p = await pessoa('basic', { usou: 75 }), antes = await p.naStripe(); await p.cartao('pm_card_chargeCustomerFail'); const recusa = await p.m.confirma('pro'), depois = await p.naStripe()
    assert.deepEqual([recusa.status, recusa.body.error], [402, 'payment_failed'], JSON.stringify(recusa)); assert.deepEqual([depois.preco, depois.plano, depois.acaba, depois.esperando, depois.seguinte], [antes.preco, antes.plano, antes.acaba, 0, antes.seguinte], JSON.stringify(depois)); assert.deepEqual([p.m.perfil.plan, p.m.perfil.video_credits], ['basic', 75])
    await p.cartao('pm_card_visa'); p.m.hora.agora += 60_000; return 'recusado sem deixar nada; depois, com outro cartão: ' + await sobe(p, 'pro', 3900 - 950)
  },
  'cartão recusado, e ela não tenta de novo: a renovação cobra a mensalidade inteira': async () => {
    const p = await pessoa('basic', { usou: 75 }); await p.cartao('pm_card_chargeCustomerFail'); assert.equal((await p.m.confirma('pro')).status, 402); await p.cartao('pm_card_visa'); await p.avanca(p.sub.current_period_end + 7200); const s = await p.naStripe()
    assert.deepEqual([s.motivo, s.situacao, s.pagou, s.linhas.length, s.esperando], ['subscription_cycle', 'paid', 1900, 1, 0], JSON.stringify(s)); return `a renovação cobrou ${dolar(s.pagou)}`
  },
  'desceu, e a subida foi recusada: o que a descida guardou continua lá': async () => {
    const p = await pessoa('pro', { usou: 100 }); assert.equal((await p.m.pede('starter')).status, 200); const antes = await p.naStripe(); assert.ok(antes.guardado < 0); await p.cartao('pm_card_chargeCustomerFail'); assert.equal((await p.m.confirma('business')).status, 402); const s = await p.naStripe()
    assert.deepEqual([s.guardado, s.esperando, s.preco, s.plano], [antes.guardado, antes.esperando, 900, 'starter'], JSON.stringify(s)); return `continuam guardados ${dolar(s.guardado)}`
  },
}
let ruins = 0
try { for (const [nome, cena] of Object.entries(cenas)) try { console.log(`ok   ${nome}: ${await cena()}`) } catch (e) { ruins++; console.log(`RUIM ${nome}: ${e.message}`) } } finally { for (const id of relogios) await stripe.testHelpers.testClocks.del(id).catch((e) => console.log('ficou um relógio de teste: ' + id + ' ' + e.message)) }
console.log(ruins ? `${ruins} de ${Object.keys(cenas).length} cenas ruins: não publicar` : `ensaio na Stripe: ${Object.keys(cenas).length} cenas certas`); process.exit(ruins ? 1 : 0)

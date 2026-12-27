// TROCA-SOBE-E-DESCE-2612 — quantos créditos uma troca de plano dá, e para qual assinatura ela vale. A rota, a conta do período, o Business e as telas de verdade (o aviso de sem crédito, os cartões do
// app, a página de planos e a tela de cancelar), com a Stripe, o banco e o navegador de mentira. Sem rede. Cada contraprova estraga uma linha e tem de acusar.
//   1. a troca dá a cota do plano novo menos a maior já dada no mesmo período pago, nunca menos que zero; renovou e pagou, a conta recomeça; descer não tira crédito;
//   2. a tela mostra o número que o servidor dá, e só ele: se mudou desde a confirmação, nada é feito e ela pergunta de novo;
//   3. a troca vale para a assinatura que a pessoa viu. "Aperte de novo" só termina a troca que a Stripe já fez, e nunca pede nada novo a ela.
// Rodar uma parte só: node scripts/test-troca-sobe-e-desce-2612.mjs <cena> [0 = sem contraprovas]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { MES, MIN, RESERVA, ROTA, TEXTOS, U, copia, mundo, porta, registro, respira } from './test-support/mundo-da-troca-2612.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const CONTA = 'lib/billing/cotaDoPeriodo2612.ts', BUSINESS = 'lib/billing/trocaBusiness.ts', AVISO = 'components/billing/SubscriberUpgradeNudge.tsx', DEGRAU = 'lib/billing/subscriberUpgrade.ts', PLANOS = 'app/pricing/PricingClient.tsx', CARTOES = 'components/PricingCards.tsx', CANCELAR = 'components/billing/CancelSaveFlow.tsx'
const fora = { message: 'timeout' }, tentos = (n) => { let k = 0; return () => (k++ < n ? fora : null) }
const soma = (m) => m.eventos.map((e) => e.metadata.credits_delta)
/** O mesmo mundo de novo, com outra conta: a rota não guarda nada. */
const zera = (m, plan, video_credits, metadata = {}) => { Object.assign(m.perfil, { plan, video_credits, stripe_subscription_id: 'sub_1' }); m.sub.metadata = { supabase_user_id: U, tier: plan, ...metadata }; m.eventos.length = 0; m.pedidos.length = 0 }
/** Pergunta e clica: a prévia não muda nada, e diz o que o clique dá. */
const troca1 = async (m, tier) => {
  const antes = m.perfil.video_credits, estado = JSON.stringify([m.perfil, m.sub, m.pedidos.length, m.eventos.length]), p = await m.previa(tier); assert.equal(p.status, 200, JSON.stringify(p.body)); assert.equal(JSON.stringify([m.perfil, m.sub, m.pedidos.length, m.eventos.length]), estado, 'a prévia só lê')
  const r = await m.clica(tier, { credits: p.body.credits_today }); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(m.perfil.video_credits - antes, p.body.credits_today, `a prévia de ${tier} disse ${p.body.credits_today}`); assert.equal(m.perfil.plan, tier); return p.body.credits_today
}

const cenas = {
  // Studio → Starter → Studio, três vezes no mesmo mês: nada entra na volta, e nada sai na ida. Por etapas entra só o que falta
  sobeEDesce: async (troca) => {
    const m = mundo({ troca, conta: { plan: 'pro', video_credits: 100 } }), C = m.C, fim = String(m.sub.current_period_end)
    for (let k = 1; k <= 3; k++) { assert.equal(await troca1(m, 'starter'), 0); assert.equal(await troca1(m, 'pro'), 0, `${k}ª volta`) }
    assert.deepEqual([m.fim(), soma(m)], [['pro', 100, 'pro'], [0, 0, 0, 0, 0, 0]]); assert.deepEqual([m.sub.metadata.period_quota, m.sub.metadata.period_quota_paid_until, m.sub.metadata.plan_change_credits, m.sub.metadata.outra], [String(C.pro), fim, '0', 'fica'])
    for (const [de, passos, somas] of [['starter', ['basic', 'pro'], [110, 170]], ['starter', ['pro', 'starter', 'basic', 'pro'], [280, 0, 0, 0]], ['basic', ['starter', 'pro', 'basic', 'pro'], [0, 170, 0, 0]], ['starter', ['basic', 'starter', 'pro'], [110, 0, 170]]]) {
      zera(m, de, C[de]); for (const p of passos) await troca1(m, p); assert.deepEqual(soma(m), somas, [de, ...passos].join(' → ')); assert.equal(m.perfil.video_credits, Math.max(C[de], ...passos.map((p) => C[p])))
    }
    // todos os caminhos de até cinco trocas: o que entrou no mês é a maior cota por onde a conta passou, e o saldo nunca desce
    const planos = ['starter', 'basic', 'pro']; let caminhos = 0
    for (const de of planos) for (let n = 0; n < 32; n++) { zera(m, de, C[de]); let onde = de, maior = C[de], antes = C[de]; for (let k = 0; k < 5; k++) { onde = planos.filter((p) => p !== onde)[(n >> k) & 1]; await m.clica(onde); maior = Math.max(maior, C[onde]); assert.ok(m.perfil.video_credits >= antes); antes = m.perfil.video_credits } assert.equal(m.perfil.video_credits, maior, de + n); caminhos++ }
    assert.equal(caminhos, 96)
  },
  // a virada do período no meio. Na primeira hora do mês novo a Stripe já mudou as datas e ainda não cobrou: vale o mês pago, que é o anterior. Cobrou, recomeça
  virada: async (troca) => {
    const m = mundo({ troca, conta: { plan: 'pro', video_credits: 100 } })
    await troca1(m, 'starter'); m.vira(); assert.equal(await troca1(m, 'pro'), 0, 'virou e ainda não cobrou'); await troca1(m, 'starter'); m.cobra(900); assert.equal(m.perfil.video_credits, 100); assert.equal(await troca1(m, 'pro'), 280, 'mês novo, pago'); assert.equal(await troca1(m, 'starter'), 0); assert.equal(await troca1(m, 'pro'), 0)
    // desceu na primeira hora, e o mês foi cobrado depois: a cota que entrou foi a do Starter, então subir dá o que falta
    zera(m, 'pro', 0); m.vira(); await troca1(m, 'starter'); m.cobra(3900); const entrou = m.perfil.video_credits; assert.ok(entrou > 0 && entrou < 100); assert.equal(await troca1(m, 'pro'), 280)
    // subiu e desceu na primeira hora: uma vez só, e a cobrança não abre outra
    zera(m, 'starter', 5); m.vira(); assert.deepEqual([await troca1(m, 'pro'), await troca1(m, 'starter'), await troca1(m, 'pro')], [280, 0, 0]); m.cobra(900); assert.deepEqual([await troca1(m, 'starter'), await troca1(m, 'pro')], [0, 0])
    // três meses seguidos subindo e descendo: a renovação dá a cota, e as trocas não somam nada
    zera(m, 'pro', 320); for (let mes = 0; mes < 3; mes++) { m.vira(); m.cobra(3900); for (let k = 0; k < 2; k++) { await troca1(m, 'starter'); await troca1(m, 'pro') } } assert.equal(m.perfil.video_credits, 320)
    // vira entre a leitura e a troca na Stripe: a marca continua sendo a do mês pago
    { let vez = 0; const v = mundo({ troca, conta: { plan: 'pro', video_credits: 0 }, noMeioDaStripe: () => { if (vez++ === 0) v.vira() } }), fim = String(v.sub.current_period_end); await v.clica('starter'); assert.equal(v.sub.metadata.period_quota_paid_until, fim); assert.equal(v.sub.current_period_start, Number(fim)); assert.equal(await troca1(v, 'pro'), 0) }
    // sem a marca, ou com uma que não se lê, vale a cota do plano de agora
    const fim = m.sub.current_period_end; for (const marca of [{}, { period_quota: '320' }, { period_quota: '320', period_quota_paid_until: String(fim - MES) }, { period_quota: '320', period_quota_paid_until: 'x' }, { period_quota: '-5', period_quota_paid_until: String(fim) }, { period_quota: 'abc', period_quota_paid_until: String(fim) }, { period_quota: '', period_quota_paid_until: String(fim) }]) { zera(m, 'starter', 40, marca); m.sub.latest_invoice = { id: 'x', status: 'paid', billing_reason: 'subscription_cycle' }; assert.equal(await troca1(m, 'pro'), 280, JSON.stringify(marca)) }
    // qual mês está pago, pela última fatura
    const P = m.L(CONTA), s = (latest_invoice) => P.pagoAte({ current_period_start: 10, current_period_end: 20, latest_invoice }); for (const [f, ate] of [[null, 20], [undefined, 20], ['in_1', 20], [{ billing_reason: 'subscription_cycle', status: 'paid' }, 20], [{ billing_reason: 'subscription_cycle', status: 'draft' }, 10], [{ billing_reason: 'subscription_cycle', status: 'open' }, 10], [{ billing_reason: 'subscription_cycle', status: 'void' }, 10], [{ billing_reason: 'subscription_update', status: 'draft' }, 20], [{ billing_reason: 'subscription_create', status: 'paid' }, 20]]) assert.equal(s(f), ate, JSON.stringify(f)); assert.equal(P.pagoAte({}), null)
    assert.deepEqual(copia(P.creditosDaTroca({ status: 'active', metadata: { period_quota: '320', period_quota_paid_until: '' } }, 40, 150)), { creditos: 110, marca: { period_quota: '150', period_quota_paid_until: '', plan_change_credits: '110' } }, 'sem datas, vale o plano de agora')
  },
  // no teste a troca não dá crédito e não marca nada; acabou e pagou, a conta é a de sempre
  teste: async (troca) => {
    const m = mundo({ troca, trial: true, conta: { plan: 'pro_trial', video_credits: 80 } }); assert.equal((await m.previa('starter')).body.credits_today, 0); assert.equal((await m.clica('starter')).status, 200); assert.deepEqual([m.fim(), m.sub.metadata.period_quota, m.pedidos[0].metadata.plan_change_credits], [['starter_trial', 80, 'starter'], undefined, '0'])
    m.vira(); m.cobra(900); assert.equal(m.perfil.plan, 'starter'); assert.equal(await troca1(m, 'pro'), 280)
  },
  // duas abas, com as idas e voltas no meio
  duasAbas: async (troca) => {
    // a conta já teve 320 neste mês e está no Starter: as duas abas pedem planos diferentes ao mesmo tempo, e nenhuma soma
    const volta = porta(), m = mundo({ troca, conta: { plan: 'pro', video_credits: 100 }, naStripe: (_p, n) => (n === 2 ? volta.p : null) }); await m.clica('starter'); const primeira = m.clica('pro'); await respira(); assert.deepEqual((await m.clica('basic')).body, { error: 'switch_in_progress' }); volta.abre(); assert.equal((await primeira).status, 200); assert.equal((await m.clica('basic')).status, 200); assert.deepEqual([m.fim(), soma(m)], [['basic', 100, 'basic'], [0, 0, 0]])
    // o retorno invertido com ida e volta: a primeira resposta chega depois de a reserva vencer, com a conta já de volta ao plano de onde ela saiu
    for (const caminho of [['starter', 'basic'], ['starter'], ['basic']]) {
      const tarde = porta(), n = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: (_p, k) => (k === 1 ? tarde.p : null) }), atrasada = n.clica('pro'); await respira(); n.hora.agora += n.L(RESERVA).RESERVA_DA_TROCA_MS + 1
      for (const p of caminho) { const r = await n.clica(p); assert.equal(r.status, p === 'basic' && caminho.length === 1 ? 409 : 200, JSON.stringify(r.body)) } const antes = copia([n.fim(), n.pedidos.length]); tarde.abre(); const r = await atrasada
      if (caminho.length === 1 && caminho[0] === 'basic') { assert.deepEqual([r.status, n.fim()], [503, ['basic', 150, 'pro']], 'passou da hora de gravar'); assert.equal((await n.clica('pro')).status, 200); assert.deepEqual([n.fim(), n.pedidos.length], [['pro', 320, 'pro'], 1]); continue }
      assert.equal(r.status, 503); assert.deepEqual([n.fim(), n.pedidos.length], antes, caminho.join()); assert.equal(n.perfil.video_credits, 320, 'uma diferença só'); assert.equal(n.perfil.plan, n.sub.metadata.tier)
    }
    // dentro do prazo ela grava
    { const p = porta(), n = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: () => p.p }), a = n.clica('pro'); await respira(); n.hora.agora += n.L(ROTA).maxDuration * 1000; p.abre(); assert.equal((await a).status, 200); assert.deepEqual(n.fim(), ['pro', 320, 'pro']) }
    // a tela prometeu +110, e outra aba já tinha levado os créditos do mês: nada é feito, e o número de agora vale na confirmação seguinte
    const v = mundo({ troca, conta: { plan: 'starter', video_credits: 40 } }), prometido = (await v.previa('basic')).body.credits_today; assert.equal(prometido, 110); await v.clica('pro'); await v.clica('starter'); const velho = copia([v.fim(), v.pedidos.length, v.sub]); assert.deepEqual(await v.clica('basic', { credits: prometido }), { status: 409, body: { error: 'confirm_again' } }); assert.deepEqual([v.fim(), v.pedidos.length, v.sub], velho); assert.deepEqual(v.reservas, []); assert.equal(await troca1(v, 'basic'), 0)
  },
  // a troca que parou entre a Stripe e a conta: entra o que ela mesma escreveu na assinatura, e não a diferença entre os planos
  parou: async (troca) => {
    const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoGravar: tentos(5) }); assert.equal((await m.clica('pro')).body.error, 'account_update_pending'); assert.equal((await m.previa('pro')).body.credits_today, 280); assert.equal((await m.previa('basic')).body.credits_today, 280, 'primeiro termina, depois desce'); assert.equal((await m.previa('basic')).body.direction, 'upgrade'); assert.equal((await m.clica('pro', { credits: 280 })).status, 200); assert.deepEqual([m.fim(), m.pedidos.length], [['pro', 320, 'pro'], 1])
    // parou na volta de um sobe e desce: não há nada a dar
    let cai = false; const n = mundo({ troca, conta: { plan: 'pro', video_credits: 100 }, aoGravar: () => (cai ? fora : null) }); await n.clica('starter'); cai = true; assert.equal((await n.clica('pro')).status, 503); cai = false; assert.equal((await n.previa('pro')).body.credits_today, 0); assert.equal((await n.clica('pro')).status, 200); assert.deepEqual([n.fim(), n.pedidos.length], [['pro', 100, 'pro'], 2])
    // o clique seguinte é em outro plano: termina e troca, e o número prometido é a soma das duas
    const o = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoGravar: tentos(5) }); await o.clica('basic'); assert.equal((await o.previa('pro')).body.credits_today, 280); assert.equal((await o.clica('pro', { credits: 280 })).status, 200); assert.deepEqual([o.fim(), soma(o)], [['pro', 320, 'pro'], [0, 110, 170]])
    // troca parada de antes desta regra, sem o número: a diferença entre os planos, que é também o teto de um número velho
    for (const [marca, da] of [[{}, 170], [{ plan_change_credits: '280' }, 170], [{ plan_change_credits: 'x' }, 170], [{ plan_change_credits: '0' }, 0], [{ plan_change_credits: '60' }, 60]]) { zera(m, 'basic', 150, { tier: 'pro', plan_changed_from: 'basic', ...marca }); assert.equal((await m.clica('pro')).status, 200); assert.deepEqual([m.fim(), m.pedidos.length], [['pro', 150 + da, 'pro'], 0], JSON.stringify(marca)) }
    // no teste, nada fica por dar
    const t = mundo({ troca, trial: true, conta: { plan: 'starter_trial', video_credits: 80 }, assinatura: { metadata: { supabase_user_id: U, tier: 'pro', plan_changed_from: 'starter' } } }); assert.equal((await t.clica('pro')).status, 200); assert.equal(t.perfil.video_credits, 80)
  },
  // a conta passa para outra assinatura no meio da troca, ou entre a falha e o clique: a outra não é tocada, e a resposta não promete terminar nada
  outraAssinatura: async (troca) => {
    const ref = async (m) => (await m.estado()).body.subscription_ref, intacta = (m, id = 'sub_2') => { assert.equal(m.subs[id].metadata.tier, 'starter', 'a outra assinatura não muda'); assert.deepEqual([m.perfil.plan, m.perfil.video_credits], ['starter', 60]); assert.ok(m.pedidos.every((p) => p.id === 'sub_1')) }
    // entrou antes de a conta gravar
    const m = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: () => { m.entraOutra() } }), A = await ref(m), r = await m.clica('pro', { subscription_ref: A }); assert.deepEqual([r.status, r.body], [409, { error: 'subscription_changed' }]); intacta(m); assert.equal(m.eventos.at(-1).metadata.other_subscription, true); assert.notEqual(await ref(m), A)
    for (const mais of [{ subscription_ref: A }, { subscription_ref: A, resume: true }, { subscription_ref: A, preview: true }]) assert.deepEqual((await m.clica('pro', mais)).body, { error: 'subscription_changed' }, JSON.stringify(mais)); assert.deepEqual((await m.clica('starter', { subscription_ref: A })).body, { error: 'subscription_changed' }, 'nem quando o plano dela já é o pedido'); assert.equal(m.pedidos.length, 1); intacta(m)
    // entrou entre a falha e o clique
    const n = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoGravar: tentos(5) }), B = await ref(n); assert.deepEqual((await n.clica('pro', { subscription_ref: B })).body, { error: 'account_update_pending', tier: 'pro' }); n.entraOutra(); for (const mais of [{ resume: true }, {}]) assert.deepEqual((await n.clica('pro', { subscription_ref: B, ...mais })).body, { error: 'subscription_changed' }); assert.equal(n.pedidos.length, 1); intacta(n); assert.deepEqual(n.reservas, [])
    // sem ninguém no meio, "aperte de novo" termina, sem pedir nada à Stripe
    const o = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoGravar: tentos(5) }), O = await ref(o); await o.clica('pro', { subscription_ref: O }); assert.deepEqual((await o.clica('pro', { subscription_ref: O, resume: true })).body, { ok: true, tier: 'pro', plan: 'pro', credits: 320, trialing: false }); assert.equal(o.pedidos.length, 1)
    // a mesma assinatura, e outra aba já terminou e desceu: apertar de novo não é uma troca nova
    const p = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoGravar: tentos(5) }), Q = await ref(p); await p.clica('pro', { subscription_ref: Q }); await p.clica('starter'); const antes = copia([p.fim(), p.pedidos.length]); assert.deepEqual(await p.clica('pro', { subscription_ref: Q, resume: true }), { status: 409, body: { error: 'confirm_again' } }); assert.deepEqual([p.fim(), p.pedidos.length], antes)
    // nem quando não há nada parado
    const q = mundo({ troca, conta: { plan: 'basic', video_credits: 150 } }); assert.deepEqual((await q.clica('pro', { resume: true })).body, { error: 'confirm_again' }); assert.deepEqual([q.fim(), q.pedidos.length], [['basic', 150, 'basic'], 0])
    // de ou para o Business, a mesma coisa; e a referência não mostra o id
    const w = mundo({ troca, conta: { plan: 'basic', video_credits: 150 } }), W = await ref(w); assert.match(W, /^[0-9a-f]{24}$/); assert.ok(!JSON.stringify(await w.estado()).includes('sub_1')); w.entraOutra(); for (const mais of [{}, { preview: true }]) assert.deepEqual((await w.clica('business', { subscription_ref: W, ...mais })).body, { error: 'subscription_changed' }); assert.equal(w.pedidos.length, 0); assert.equal((await w.clica('business', { subscription_ref: await ref(w) })).status, 200); assert.equal(w.pedidos[0].id, 'sub_2')
    // e quando a outra entra enquanto a Stripe cobra o Business: o plano dele não vai para a conta que está nela
    { const y = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: () => { y.entraOutra() } }), r = await y.clica('business', { subscription_ref: await ref(y) }); assert.deepEqual([r.status, r.body], [409, { error: 'subscription_changed' }]); intacta(y); assert.deepEqual([y.eventos.at(-1).metadata.profile_updated, y.eventos.at(-1).metadata.other_subscription], [false, true]) }
    assert.equal((await mundo({ troca, conta: { stripe_subscription_id: null } }).estado()).body.subscription_ref, null)
  },
  // o Business: a subida dá 500 menos a maior cota do mês pago, quando a fatura dela é paga. A descida só vale na renovação, então cada mês de Business é pago inteiro
  business: async (troca) => {
    const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 } }), C = m.C, B = m.L(BUSINESS), decide = (metadata = m.sub.metadata) => B.businessUpgradeGrantDecision({ billingReason: 'subscription_update', invoice: { total: 5000, created: Math.floor(m.hora.agora / 1000) }, subscription: { id: 'sub_1', metadata } })
    for (const [de, passos, da] of [['starter', [], 460], ['basic', [], 350], ['pro', [], 180], ['starter', ['pro', 'starter'], 180], ['starter', ['basic', 'starter'], 350], ['pro', ['starter'], 180]]) {
      const nome = [de, ...passos, 'business'].join(' → '); zera(m, de, C[de]); m.sub.latest_invoice = { id: 'in_1', status: 'paid', billing_reason: 'subscription_cycle' }; for (const p of passos) await m.clica(p); assert.equal((await m.previa('business')).body.credits_after_payment, da, nome); const r = await m.clica('business'); assert.deepEqual([r.status, r.body.credits_pending], [200, da], nome)
      const d = decide(); assert.deepEqual([d.grant, d.credits], [true, da], nome); m.perfil.video_credits += d.credits; assert.equal(m.perfil.video_credits, 500, nome + ': 500 no mês'); assert.equal(m.sub.metadata.period_quota, '500')
      // descer agora só agenda: a assinatura e a conta seguem no Business, e não há como subir duas vezes no mesmo mês
      const antes = JSON.stringify(m.sub.metadata); assert.equal((await m.clica('starter')).body.scheduled_tier, 'starter'); assert.equal(JSON.stringify(m.sub.metadata), antes); assert.equal((await m.clica('business')).body.error, 'same_plan')
      // virou e pagou o Starter: subir de novo é outro mês de Business, cobrado, e dá a diferença inteira
      Object.assign(m.sub.metadata, copia(m.agendado.at(-1).phases[1].metadata)); m.vira(); m.cobra(900); assert.equal(m.perfil.plan, 'starter'); assert.equal((await m.previa('business')).body.credits_after_payment, 460)
    }
    const meta = { tier: 'business', business_upgrade_from: 'starter', business_upgrade_at: new Date(m.hora.agora).toISOString() }
    for (const [escrito, da] of [[undefined, 460], ['180', 180], ['9999', 460], ['x', 460], ['-1', 460], ['0', null]]) { const d = decide({ ...meta, ...(escrito === undefined ? {} : { business_upgrade_credits: escrito }) }); assert.deepEqual([d.grant, d.credits ?? null], [da !== null, da], String(escrito)) }
  },
  // sorteio: duas abas com telas velhas, o banco e a Stripe falhando, o mês virando, outra assinatura entrando e respostas que chegam tarde demais, tudo misturado. Em qualquer mistura: a Stripe só troca
  // a assinatura que a pessoa confirmou, repetir nunca pede nada a ela, sucesso = conta e Stripe no mesmo plano, entra o que a tela disse, e num mês pago entra exatamente até a maior cota por onde passou
  sorteio: async (troca) => {
    let s = 11, cliques = 0; const sorte = (n) => ((s = (s * 48271) % 2147483647) % n), COTA = mundo({ troca }).C, PRECO = mundo({ troca }).L('lib/checkoutPricing.ts').TIER_PRICES, PLANOS = ['starter', 'basic', 'pro'], foi = {}
    for (let caso = 0; caso < 150; caso++) {
      let quedas = 0, perde = false, espera = null, outra = false; const inicio = PLANOS[sorte(3)], historia = [inicio], visto = {}
      const m = mundo({ troca, conta: { plan: inicio, video_credits: COTA[inicio] }, aoGravar: () => (quedas > 0 ? (quedas--, fora) : null), naStripe: () => { if (espera) return espera.p; if (perde) { perde = false; throw new Error('resposta perdida') } } }), dela = () => m.subs[m.perfil.stripe_subscription_id], porCobrar = () => dela().latest_invoice.billing_reason === 'subscription_cycle' && dela().latest_invoice.status !== 'paid'
      const mes = (plano) => { const c = m.perfil.stripe_subscription_id + '/' + (porCobrar() ? dela().current_period_start : dela().current_period_end), v = (visto[c] ??= { base: COTA[m.perfil.plan], topo: COTA[m.perfil.plan], dado: 0 }); if (plano) v.topo = Math.max(v.topo, COTA[plano]); return v }
      const abre = async (a) => { const e = (await m.estado()).body; Object.assign(a, { ref: e.subscription_ref, tier: e.tier, pendente: null, numero: {} }); for (const p of PLANOS) if (p !== a.tier) a.numero[p] = (await m.previa(p)).body.credits_today }, abas = [{}, {}], conta = (v, ganhou) => { v.dado += ganhou; assert.ok(ganhou >= 0 && v.dado <= v.topo - v.base, JSON.stringify([caso, v, historia])) }; for (const a of abas) await abre(a)
      for (let k = 0; k < 14; k++) {
        const op = sorte(20), a = abas[sorte(2)], alvo = PLANOS.filter((p) => p !== a.tier)[sorte(2)]
        if (op < 11) {
          const repete = a.pendente === alvo, n = m.pedidos.length, vale = (await m.estado()).body.subscription_ref, antes = m.perfil.video_credits, v = mes(); if (sorte(5) === 0) quedas = 5; if (sorte(9) === 0) perde = true
          const r = await m.clica(alvo, { subscription_ref: a.ref, ...(repete ? { resume: true } : { credits: a.numero[alvo] }) }), ganhou = m.perfil.video_credits - antes; quedas = 0; perde = false; cliques++; historia.push([alvo, repete, r.status, r.body.error, ganhou].join(' ')); const erro = r.body.error ?? 'certo'; foi[erro] = (foi[erro] ?? 0) + 1
          for (const p of m.pedidos.slice(n)) { assert.equal(repete, false, 'repetir não chama a Stripe'); assert.equal(a.ref, vale, 'só a assinatura confirmada'); mes(p.metadata.tier) } conta(v, ganhou)
          if (r.status === 200) { assert.deepEqual([m.perfil.plan, dela().metadata.tier], [alvo, alvo]); assert.ok(v.dado >= COTA[alvo] - v.base, 'nunca menos do que o plano pede: ' + JSON.stringify([caso, v, historia])); if (!repete) assert.equal(ganhou, a.numero[alvo], 'entrou o que a tela disse'); await abre(a) } else if (erro === 'account_update_pending') a.pendente = r.body.tier; else if (/changed|again|same/.test(erro)) await abre(a)
          assert.deepEqual(m.reservas, [])
        } else if (op < 13) await abre(a)
        else if (op < 15) { if (!outra && !porCobrar()) { mes(); m.vira(); historia.push('virou') } } else if (op < 17) { if (!outra && porCobrar()) { m.cobra(PRECO[m.sub.metadata.tier].usd); mes(); historia.push('cobrou') } }
        else if (op === 17) { if (!outra && sorte(3) === 0) { outra = true; m.entraOutra('sub_2', { plan: PLANOS[sorte(3)], video_credits: m.perfil.video_credits + 40 }); mes(); historia.push('outra ' + m.perfil.plan) } } else if (op === 18) m.perfil.video_credits = Math.max(0, m.perfil.video_credits - sorte(80))
        else { // responde tarde demais, com outra aba no meio
          const v = mes(), antes = m.perfil.video_credits, n = m.pedidos.length; espera = porta(); const lenta = m.clica(alvo, { subscription_ref: a.ref }); await respira(); const p = espera; espera = null
          if (m.pedidos.length > n) { mes(alvo); m.hora.agora += 10 * MIN; const b = abas.find((x) => x !== a); for (let j = 0; j <= sorte(3); j++) { await abre(b); const t2 = PLANOS.filter((q) => q !== b.tier)[sorte(2)]; if ((await m.clica(t2, { subscription_ref: b.ref, credits: b.numero[t2] })).status === 200) mes(t2) } const fica = copia([m.perfil, m.pedidos.length]); p.abre(); assert.notEqual((await lenta).status, 200); assert.deepEqual([m.perfil, m.pedidos.length], fica, 'quem chega tarde não grava') } else { p.abre(); await lenta }
          conta(v, m.perfil.video_credits - antes); for (const x of abas) await abre(x); historia.push('tarde')
        }
      }
    }
    if (!troca) { assert.ok(cliques > 1000); for (const e of ['certo', 'account_update_pending', 'subscription_changed', 'confirm_again', 'stripe_update_failed']) assert.ok(foi[e] > 20, e + ' quase não aconteceu: ' + foi[e]) }
  },
  // as frases: o número do servidor, a frase curta quando é zero, e tudo nas línguas do catálogo
  frases: async (troca) => {
    const T = mundo({ troca }).L(TEXTOS), D = mundo({ troca }).L(DEGRAU), ativo = { subscribed: true, tier: 'starter', status: 'active' }, dito = [], ui = (t) => { dito.push(t); return t }, diz = (c, s = ativo) => T.planSwitchConfirmText(s, 'Studio', '$39', c, ui)
    assert.equal(diz({ direction: 'upgrade', creditsToday: 280 }), 'Switch to Studio for $39/month? It takes effect now: +280 credits today, and the price difference is prorated on your next invoice.')
    assert.equal(diz({ direction: 'upgrade', creditsToday: 0 }), 'Switch to Studio for $39/month? It takes effect now, and the price difference is prorated on your next invoice. Your plan credits for this month were already added. New ones come at your next renewal.')
    assert.equal(diz({ direction: 'downgrade', creditsToday: 0 }), 'Switch to Studio for $39/month? It takes effect now, and the price difference is prorated on your next invoice. You keep the credits you have.')
    assert.equal(diz(null), 'Switch to Studio for $39/month? It takes effect now, and the price difference is prorated on your next invoice.'); assert.doesNotMatch(diz(null, { ...ativo, status: 'trialing' }), /credit/)
    assert.equal(T.PLAN_SWITCH_COPY.upgrade, D.SUBSCRIBER_UPGRADE_COPY.confirm, 'a mesma frase nas duas telas')
    const pv = { direction: 'upgrade', currency: 'usd', chargedNowMinor: 5000, monthlyMinor: 8400, creditsAfterPayment: 180, creditsPerMonth: 0, effectiveAt: null }; assert.match(T.businessSwitchConfirmText(pv, 'Business'), /— and \+180 credits are added as soon as the payment goes through\. Then \$84\.00\/month\.$/); for (const f of [T.businessSwitchConfirmText, T.businessSwitchDoneText]) { assert.doesNotMatch(f({ ...pv, creditsAfterPayment: 0 }, 'Business'), /\+0/); assert.ok(f({ ...pv, creditsAfterPayment: 0 }, 'Business').includes(T.PLAN_SWITCH_COPY.alreadyGiven)) }
    const linguas = JSON.parse(fs.readFileSync('lib/ui/refinementCopy.json', 'utf8')), he = fs.readFileSync('lib/ui/interface/he.ts', 'utf8'), marcas = (s) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join(); assert.equal(Object.keys(linguas).length, 16)
    for (const f of [...Object.values(T.PLAN_SWITCH_COPY), ...['subscription_changed', 'confirm_again', 'account_update_pending'].map((e) => T.planSwitchErrorText(e))]) { for (const [l, frases] of Object.entries(linguas)) { assert.ok(frases[f], l + ': ' + f); assert.equal(marcas(frases[f]), marcas(f), l); assert.equal(frases[f] === f, l === 'en', l) } assert.ok(he.includes(`'${f}': '`), 'he: ' + f) }
    // só promete apertar de novo quem pode terminar; os outros dois mandam conferir
    assert.match(T.planSwitchErrorText('account_update_pending'), /Press the same button again.*not be charged twice/); for (const e of ['subscription_changed', 'confirm_again']) { assert.doesNotMatch(T.planSwitchErrorText(e), /same button|charged twice|Nothing was changed/); assert.match(T.planSwitchErrorText(e), /Check (your|the) plan/); assert.equal(T.planSwitchNeedsRefresh(e), true) } assert.equal(T.planSwitchNeedsRefresh('account_update_pending'), false)
    // o aviso de sem crédito: o número é o do servidor; zero vira frase no lugar do botão; sem o número, a troca não é oferecida
    const oferta = (creditsToday, topupAllowed = true, state = ativo) => copia(D.subscriberUpgradeOffer({ state, creditsToday, pricesMinor: { starter: 900, basic: 1900, pro: 3900 }, topupAllowed })); assert.deepEqual(oferta(73), { kind: 'switch', from: 'starter', to: 'basic', creditsToday: 73, priceMinor: 1900, topup: true }); assert.deepEqual([oferta(0), oferta(0, false), oferta(null), oferta(NaN), oferta(null, false)], [{ kind: 'already_given', from: 'starter', to: 'basic', topup: true }, { kind: 'already_given', from: 'starter', to: 'basic', topup: false }, { kind: 'topup_only', from: 'starter' }, { kind: 'topup_only', from: 'starter' }, { kind: 'none' }])
  },
  // as telas de verdade sobre a rota de verdade: o que a pessoa lê, o que ela confirma e o que entra
  telas: async (troca) => {
    const fontes = troca && /\.tsx$/.test(troca[1]) ? { [troca[1]]: estraga(troca) } : {}, noServidor = Object.keys(fontes).length ? undefined : troca
    for (const [nome, { arquivo, props, botao, texto }] of Object.entries(TELAS)) if (!troca || !Object.keys(fontes).length || troca[1] === arquivo) {
      const T = async (o = {}, antes = async () => {}) => { const m = mundo({ troca: noServidor, conta: { plan: 'starter', video_credits: 0 }, ...o }); await antes(m); return tela(m, arquivo, props, fontes) }
      // sobe para o próximo degrau: a pergunta traz o número, e é ele que entra
      { const t = await T(), P = t.m.C.basic - t.m.C.starter; if (texto) assert.equal(t.lê(botao), `Switch to Creator now — +${P} credits today`, nome); await t.clica(botao); assert.equal(t.perguntas.length, 1, nome); assert.ok(t.perguntas[0].includes(`+${P} credits today`), nome + ': ' + t.perguntas[0]); assert.deepEqual(t.m.fim(), ['basic', P, 'basic'], nome); assert.equal(t.pedidos.at(-1).credits, P); assert.ok(t.tudo().includes(`redits: ${P}`) || t.tudo().includes(`Balance: ${P} credits`), nome) }
      // disse não: nada muda
      { const t = await T(); t.responde(false); await t.clica(botao); assert.deepEqual([t.m.fim(), t.m.pedidos.length], [['starter', 0, 'starter'], 0], nome) }
      // os créditos do mês já entraram: nenhuma promessa. O aviso troca o botão pela frase; as outras telas dizem na pergunta
      { const t = await T({ conta: { plan: 'pro', video_credits: 0 } }, (m) => m.clica('starter')), frase = 'Your plan credits for this month were already added. New ones come at your next renewal.'
        if (texto) { assert.equal(t.tem(botao), false, nome); assert.ok(t.tudo().includes(frase), nome); assert.ok(t.tem((p) => p['data-kineo'] === 'subscriber-upgrade-plans'), 'e a saída para os planos fica'); assert.doesNotMatch(t.tudo(), /\+\d+ credits today/) } else { await t.clica(botao); assert.ok(t.perguntas[0].endsWith(frase), nome + ': ' + t.perguntas[0]); assert.doesNotMatch(t.perguntas[0], /\+\d/); assert.deepEqual(t.m.fim(), ['basic', 0, 'basic']) } }
      // a assinatura trocou e a conta não gravou: o mesmo botão termina, sem outra pergunta e sem outra troca na Stripe
      { let cai = true; const t = await T({ aoGravar: () => (cai ? fora : null) }); await t.clica(botao); assert.ok(t.tudo().includes('Press the same button again to finish it.'), nome); cai = false; await t.clica(botao); assert.deepEqual([t.perguntas.length, t.m.pedidos.length, t.m.fim()], [1, 1, ['basic', 110, 'basic']], nome); assert.equal(t.pedidos.at(-1).resume, true) }
      // outra assinatura entra entre a falha e o clique: o botão não toca nela, a tela diz por quê, lê de novo, e a próxima troca é outra pergunta
      { let cai = true; const t = await T({ aoGravar: () => (cai ? fora : null) }); await t.clica(botao); cai = false; t.m.entraOutra(); await t.clica(botao); assert.deepEqual([t.perguntas.length, t.m.pedidos.length, t.m.subs.sub_2.metadata.tier], [1, 1, 'starter'], nome); assert.ok(t.tudo().includes('The subscription on your account changed, so this switch was not applied to it.'), nome); assert.doesNotMatch(t.tudo(), /Press the same button again/)
        await t.clica(botao); assert.deepEqual([t.perguntas.length, t.m.pedidos.length, t.m.pedidos.at(-1).id, t.m.fim().slice(0, 2)], [2, 2, 'sub_2', ['basic', 170]], nome + ': confirmou a outra') }
      // entrou enquanto a Stripe respondia: a resposta já é a dela
      { let vez = 0; const t = await T({ naStripe: () => { if (vez++ === 0) t.m.entraOutra() } }); await t.clica(botao); assert.ok(t.tudo().includes('The subscription on your account changed'), nome); assert.deepEqual([t.m.pedidos.length, t.m.subs.sub_2.metadata.tier, t.m.perfil.video_credits], [1, 'starter', 60], nome) }
      // a tela ficou aberta e outra aba usou os créditos do mês: o número velho não vale
      if (texto) { const t = await T(); await t.m.clica('pro'); await t.m.clica('starter'); const n = t.m.pedidos.length; await t.clica(botao); assert.equal(t.m.pedidos.length, n, nome); assert.ok(t.tudo().includes('Your plan changed after this page was opened')); assert.equal(t.tem(botao), false, 'e agora diz que já entraram') }
    }
    if (!troca || troca[1] === CANCELAR || troca[1] === ROTA) await cancelar(fontes, noServidor)
  },
}

/** Cada tela que troca de plano, e o botão que leva do Starter ao Creator. */
const escrita = (t) => (p, tipo) => tipo === 'button' && t.test(textoDe(p.children)), textoDe = (no) => (no == null || typeof no === 'boolean' ? '' : Array.isArray(no) ? no.map(textoDe).join('') : typeof no === 'object' ? textoDe(no.props?.children) : String(no))
const TELAS = {
  'o aviso de sem crédito': { arquivo: AVISO, props: { surface: 'teste', topup: true }, botao: (p) => p['data-kineo'] === 'subscriber-upgrade-switch', texto: true },
  'os cartões do app': { arquivo: CARTOES, props: {}, botao: escrita(/^Switch to Creator$/) },
  'a página de planos': { arquivo: PLANOS, props: { contaAberta: true }, botao: escrita(/^Switch to Creator$/) },
}
function navegador(m, fontes) {
  const aba = abrir({ fontes }), perguntas = [], pedidos = []; let resposta = true
  Object.assign(globalThis.document, { getElementById: () => null, documentElement: { dataset: {}, style: {}, setAttribute() {}, getAttribute: () => null, classList: { add() {}, remove() {}, contains: () => false } }, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }), head: { appendChild() {} } })
  Object.assign(globalThis.window, { confirm: (t) => { perguntas.push(t); return resposta }, dispatchEvent: () => true })
  const sb = aba.m('@/lib/supabase/client'), cria = sb.createClient; sb.createClient = () => { const c = cria(); Object.assign(c.auth, { getSession: async () => ({ data: { session: { user: { id: U } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }); return c }
  globalThis.fetch = async (url, init = {}) => {
    const rota = String(url).split('?')[0], corpo = init.body ? JSON.parse(init.body) : null; if (corpo && !corpo.preview && rota === '/api/stripe/change-plan') pedidos.push(corpo)
    const r = rota === '/api/stripe/change-plan' ? (init.method === 'POST' ? await m.R.POST({ json: async () => corpo }) : await m.R.GET()) : rota === '/api/stripe/cancel-save' ? await m.L('app/api/stripe/cancel-save/route.ts').GET() : { status: 404, body: {} }
    return { ok: r.status < 400, status: r.status, json: async () => copia(r.body) }
  }
  return { m, aba, perguntas, pedidos, responde: (r) => { resposta = r }, tudo: () => aba.achar((p, t) => ['p', 'button', 'span', 'div', 'a', 'h2', 'h3', 'strong'].includes(t)).map((n) => aba.texto(n)).join('\n'), tem: (b) => aba.achar(b).length > 0, lê: (b) => aba.texto(aba.um(b, 'botão')), clica: async (b) => { const [no] = aba.achar(b); assert.ok(no, 'o botão está na tela'); no.props.onClick({ preventDefault() {}, stopPropagation() {}, currentTarget: { focus() {} }, target: {} }); for (let i = 0; i < 6; i++) { await respira(); await aba.assentar() } } }
}
async function tela(m, arquivo, props, fontes) {
  console.warn = () => {}; const erros = console.error; console.error = () => {}; const t = navegador(m, fontes); await t.aba.montar(React.createElement(t.aba.m(arquivo.replace(/\.tsx$/, '')).default, props)); for (let i = 0; i < 4; i++) { await respira(); await t.aba.assentar() }
  console.error = erros; return t
}
/** "Before you go": a descida para o Starter vale para a assinatura que a tela mostrou, e o mesmo botão só termina a que já foi feita. */
async function cancelar(fontes, troca) {
  const abre = async (o) => { const t = await tela(mundo({ troca, conta: { plan: 'pro', video_credits: 90 }, assinatura: { items: { data: [{ id: 'si_1', price: { id: 'price_1', currency: 'usd', unit_amount: 3900, recurring: { interval: 'month' } } }] } }, ...o }), CANCELAR, { onClose() {} }, fontes); await t.clica((p, tipo) => tipo === 'button' && /expensive/i.test(textoDe(p.children))); return t }, botao = escrita(/^Switch to Starter/)
  { const t = await abre({}); await t.clica(botao); assert.deepEqual(t.m.fim(), ['starter', 90, 'starter']); assert.ok(t.tudo().includes('Every credit you had is still in your balance')) }
  { let cai = true; const t = await abre({ aoGravar: () => (cai ? fora : null) }); await t.clica(botao); assert.ok(t.tudo().includes('Press the same button again to finish it.')); cai = false; await t.clica(botao); assert.deepEqual([t.m.fim(), t.m.pedidos.length, t.pedidos.at(-1).resume], [['starter', 90, 'starter'], 1, true]) }
  { let cai = true; const t = await abre({ aoGravar: () => (cai ? fora : null) }); await t.clica(botao); cai = false; t.m.entraOutra('sub_2', { plan: 'basic', video_credits: 150 }); await t.clica(botao); assert.deepEqual([t.m.pedidos.length, t.m.subs.sub_2.metadata.tier, t.m.perfil.plan], [1, 'basic', 'basic']); assert.ok(t.tudo().includes('The subscription on your account changed')); await t.clica(botao); assert.deepEqual([t.m.pedidos.at(-1).id, t.m.perfil.plan, t.m.perfil.video_credits], ['sub_2', 'starter', 150], 'e a troca seguinte é a que a tela mostra agora') }
}
const estraga = ([nome, arquivo, de, para]) => { const t = fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n'); assert.equal(t.split(de).length, 2, `contraprova "${nome}" sem âncora única`); return t.replace(de, () => para) }

const contraprovas = [
  ['a troca dá a diferença entre os planos', CONTA, 'const creditos = Math.max(0, cotaNova - jaDada)', 'const creditos = Math.max(0, cotaNova - cotaDeAgora)', 'sobeEDesce'],
  ['a maior cota do mês não fica marcada', ROTA, '        ...marca,\n', '', 'sobeEDesce'],
  ['a marca guarda só a cota do plano novo', CONTA, '[COTA]: String(Math.max(jaDada, cotaNova))', '[COTA]: String(cotaNova)', 'sobeEDesce'],
  ['descer e subir tira crédito', CONTA, 'const creditos = Math.max(0, cotaNova - jaDada)', 'const creditos = cotaNova - jaDada', 'sobeEDesce'],
  ['a prévia diz a diferença entre os planos', ROTA, 'credits_today: prometidos', 'credits_today: Math.max(0, creditosDoPlano(target, regra) - creditosDoPlano(currentTier ?? target, regra))', 'sobeEDesce'],
  ['a marca vale para sempre', CONTA, 'ate !== null && sub.metadata?.[PAGO_ATE] === String(ate) ?', 'ate !== null ?', 'virada'],
  ['o mês novo vale antes de ser cobrado', CONTA, "fatura?.billing_reason === 'subscription_cycle' && fatura.status !== 'paid'", 'false as boolean', 'virada'],
  ['a fatura não é lida', ROTA, ", { expand: ['latest_invoice'] })", ')', 'virada'],
  ['qualquer fatura aberta segura o mês', CONTA, "fatura?.billing_reason === 'subscription_cycle' && ", 'fatura && ', 'virada'],
  ['o teste marca a cota do plano', CONTA, "return { creditos: 0, marca: { [DA_TROCA]: '0' } }", "return { creditos: 0, marca: { [COTA]: String(cotaNova), [PAGO_ATE]: String(pagoAte(sub)), [DA_TROCA]: '0' } }", 'teste'],
  ['quem responde depois da hora ainda grava', ROTA, "    if (Date.now() > input.writeUntil) { motivo = 'the reservation of this switch expired'; break }\n", '', 'duasAbas'],
  ['a hora de gravar passa antes de a rota acabar', RESERVA, 'gravaAte: agoraMs + RESERVA_DA_TROCA_MS - FOLGA_MS', 'gravaAte: agoraMs + 1000', 'duasAbas'],
  ['o número velho da tela é aceito', ROTA, '(input.seenCredits !== null && !businessMove && input.seenCredits !== prometidos)', 'false', 'duasAbas'],
  ['a troca parada dá a diferença entre os planos', CONTA, 'return Math.min(diferenca, inteiro(sub.metadata?.[DA_TROCA]) ?? diferenca)', 'return diferenca', 'parou'],
  ['um número velho passa da diferença', CONTA, 'return Math.min(diferenca, inteiro(sub.metadata?.[DA_TROCA]) ?? diferenca)', 'return inteiro(sub.metadata?.[DA_TROCA]) ?? diferenca', 'parou'],
  ['a prévia esquece o que a troca parada deve', ROTA, 'credits_today: prometidos', 'credits_today: creditos', 'parou'],
  ['o teste parado ganha a diferença', CONTA, "  if (sub.status === 'trialing') return 0\n", '', 'parou'],
  ['a outra assinatura é trocada no clique seguinte', ROTA, "  if (seenRef && seenRef !== referenciaDaAssinatura(profile.stripe_subscription_id)) return NextResponse.json({ error: 'subscription_changed' }, { status: 409 })\n", '', 'outraAssinatura'],
  ['a mudança de assinatura promete terminar', ROTA, "return motivo ? (outra ? 'other_subscription' : 'pending')", "return motivo ? 'pending'", 'outraAssinatura'],
  ['apertar de novo vira troca nova', ROTA, '(input.resumeOnly && parada !== target) || ', '', 'outraAssinatura'],
  ['o Business entra na conta que já está em outra assinatura', ROTA, '{ stripe_subscription_id: sub.id }).select', '{}).select', 'outraAssinatura'],
  ['a referência é a mesma para todas', RESERVA, '.update(`subscription_ref:${assinatura}`)', ".update('subscription_ref')", 'outraAssinatura'],
  ['a referência mostra o id', RESERVA, "createHash('sha256').update(`subscription_ref:${assinatura}`).digest('hex').slice(0, 24)", 'assinatura', 'outraAssinatura'],
  ['no sorteio, a marca vale para sempre', CONTA, 'ate !== null && sub.metadata?.[PAGO_ATE] === String(ate) ?', 'ate !== null ?', 'sorteio'],
  ['no sorteio, repetir vira troca nova', ROTA, '(input.resumeOnly && parada !== target) || ', '', 'sorteio'],
  ['o Business dá a diferença entre os planos', ROTA, 'const troca = creditosDaTroca(sub, creditosDoPlano(from, regra)', 'const troca = creditosDaTroca({}, creditosDoPlano(from, regra)', 'business'],
  ['a assinatura do Business guarda outro número', BUSINESS, 'String(troca?.creditos ?? businessUpgradeCredits(from, lerRegraDoCredito(existing?.credit_rule)))', 'String(businessUpgradeCredits(from, lerRegraDoCredito(existing?.credit_rule)))', 'business'],
  ['o webhook ignora o número da subida', BUSINESS, 'const credits = Math.min(escrito, businessUpgradeCredits(from, soldBy))', 'const credits = businessUpgradeCredits(from, soldBy)', 'business'],
  ['o número da subida não tem teto', BUSINESS, 'const credits = Math.min(escrito, businessUpgradeCredits(from, soldBy))', 'const credits = Number.isFinite(escrito) ? escrito : businessUpgradeCredits(from, soldBy)', 'business'],
  ['o Business não marca a cota do mês', BUSINESS, '    ...troca?.marca, // TROCA-SOBE-E-DESCE-2612\n', '', 'business'],
  ['zero créditos vira +0', TEXTOS, 'upgrade && credits.creditsToday > 0 ?', 'upgrade ?', 'frases'],
  ['o aviso oferece uma troca de zero créditos', DEGRAU, "  if (creditsToday <= 0) return { kind: 'already_given', from, to, topup: input.topupAllowed }\n", '', 'frases'],
  ['o aviso oferece sem saber o número', DEGRAU, 'creditsToday === null || !Number.isFinite(creditsToday) || ', 'creditsToday === null || ', 'frases'],
  ['a tela do aviso calcula sozinha', AVISO, 'setCreditsToday(preview?.ok ? preview.creditsToday : null)', 'setCreditsToday(110)', 'telas'],
  ['o aviso não manda o número que mostrou', AVISO, 'credits: resume ? null : offer.creditsToday, resume', 'resume', 'telas'],
  ['o aviso não manda a assinatura', AVISO, '{ ref: current.ref, credits:', '{ credits:', 'telas'],
  ['o aviso pergunta de novo para terminar', AVISO, 'const resume = unfinished === offer.to', 'const resume = false as boolean && unfinished === offer.to', 'telas'],
  ['o aviso não lê de novo', AVISO, '    if (planSwitchNeedsRefresh(result.error)) setReads((n) => n + 1)\n', '', 'telas'],
  ['o aviso não diz que já entraram', AVISO, "          {offer.kind === 'already_given' && (", '          {false && (', 'telas'],
  ['os cartões não guardam a troca por terminar', CARTOES, "    setUnfinishedSwitch(result.status === 'error' ? result.unfinished : null)\n", '', 'telas'],
  ['os cartões não leem de novo', CARTOES, '    if (planSwitchNeedsRefresh(result.error)) setPlanSwitch(await fetchPlanSwitchState())\n  }', '  }', 'telas'],
  ['os planos não guardam a troca por terminar', PLANOS, "    setUnfinishedSwitch(result.status === 'error' ? result.unfinished : null)\n", '', 'telas'],
  ['os planos não leem de novo', PLANOS, '    if (planSwitchNeedsRefresh(result.error)) setPlanSwitch(await fetchPlanSwitchState())\n  }', '  }', 'telas'],
  ['a tela de cancelar não manda a assinatura', CANCELAR, 'subscription_ref: info.subscriptionRef ?? undefined, ', '', 'telas'],
  ['a tela de cancelar pede outra troca para terminar', CANCELAR, 'resume: unfinished || undefined', 'resume: undefined', 'telas'],
  ['a tela de cancelar não lê de novo', CANCELAR, '        if (now?.ok) setInfo(now as SaveInfo)\n', '', 'telas'],
]
const [soCena, semContra] = process.argv.slice(2), rodar = Object.keys(cenas).filter((c) => !soCena || c === soCena); assert.ok(rodar.length, 'cena que não existe')
for (const nome of rodar) { try { await cenas[nome]() } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } }
let vivas = 0, acusadas = 0; const calada = console.error
if (semContra !== '0') for (const c of contraprovas.filter((c) => rodar.includes(c[4]))) { console.error = () => {}; try { await cenas[c[4]](c); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { if (/sem âncora única/.test(e.message)) throw e; acusadas++; if (process.env.VER_CONTRAPROVAS) console.log(`· ${c[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 170)}`) } console.error = calada }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`); void registro; void MIN
console.log(`troca que sobe e desce: ${rodar.length} cenas certas, ${acusadas} contraprovas acusadas`)
process.exit(0)

// TROCA-SOBE-E-DESCE-2612 — quantos créditos uma troca de plano dá, e para qual assinatura ela vale. A rota, a conta do período, o Business e as telas de verdade (o aviso de sem crédito, os cartões do
// app, a página de planos e a tela de cancelar), com a Stripe, o banco e o navegador de mentira. Sem rede. Cada contraprova estraga uma linha e tem de acusar.
//   1. a troca dá a cota do plano novo menos o que sobra da maior já dada no mesmo período pago, nunca menos que zero; renovou e pagou, a conta recomeça; descer não tira crédito;
//   2. a tela mostra o número que o servidor dá, e só ele: se os créditos, o plano de onde sai ou a cobrança de hoje mudaram desde a confirmação, nada é feito e ela pergunta de novo;
//   3. a troca vale para a assinatura que a pessoa viu. "Aperte de novo" só termina a troca que a Stripe já fez, e nunca pede nada novo a ela.
// Quanto a subida cobra, o que ela dá e o que acontece se o banco cair: scripts/test-subida-mes-novo-2612.mjs.
// Rodar uma parte só: node scripts/test-troca-sobe-e-desce-2612.mjs <cena> [0 = sem contraprovas, ou 1/3 = o primeiro terço delas]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { MES, MIN, RESERVA, ROTA, TEXTOS, U, copia, mundo, porta, registro, respira } from './test-support/mundo-da-troca-2612.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const CONTA = 'lib/billing/cotaDoPeriodo2612.ts', BUSINESS = 'lib/billing/trocaBusiness.ts', WEBHOOK = 'app/api/stripe/webhook/route.ts', AVISO = 'components/billing/SubscriberUpgradeNudge.tsx', DEGRAU = 'lib/billing/subscriberUpgrade.ts', PLANOS = 'app/pricing/PricingClient.tsx', CARTOES = 'components/PricingCards.tsx', CANCELAR = 'components/billing/CancelSaveFlow.tsx'
const fora = { message: 'timeout' }, tentos = (n) => { let k = 0; return () => (k++ < n ? fora : null) }
const soma = (m) => m.eventos.map((e) => e.metadata.credits_delta)
const zera = (m, plan, video_credits, metadata = {}) => m.zera(plan, video_credits, metadata)
/** Pergunta e clica: a prévia não muda nada, e diz o que o clique dá. */
const troca1 = async (m, tier) => {
  const antes = m.perfil.video_credits, estado = JSON.stringify([m.perfil, m.sub, m.pedidos.length, m.eventos.length]), p = await m.previa(tier); assert.equal(p.status, 200, JSON.stringify(p.body)); assert.equal(JSON.stringify([m.perfil, m.sub, m.pedidos.length, m.eventos.length]), estado, 'a prévia só lê')
  const r = await m.clica(tier, { from: p.body.from, credits: p.body.credits_today, charge: p.body.charge }); assert.equal(r.status, 200, JSON.stringify(r.body)); m.hora.agora += MIN; assert.equal(m.perfil.video_credits - antes, p.body.credits_today, `a prévia de ${tier} disse ${p.body.credits_today}`); assert.equal(m.perfil.plan, tier); return p.body.credits_today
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
    await troca1(m, 'starter'); m.vira(); assert.equal(await troca1(m, 'pro'), 0, 'virou e ainda não cobrou'); await troca1(m, 'starter'); m.cobra(); assert.equal(m.perfil.video_credits, 100); assert.equal(await troca1(m, 'pro'), 280, 'mês novo, pago'); assert.equal(await troca1(m, 'starter'), 0); assert.equal(await troca1(m, 'pro'), 0)
    // desceu na primeira hora, e o mês foi cobrado depois: a cota que entrou foi a do Starter, então subir dá o que falta
    zera(m, 'pro', 0); m.vira(); await troca1(m, 'starter'); m.cobra(); const entrou = m.perfil.video_credits; assert.ok(entrou > 0 && entrou < 100); assert.equal(await troca1(m, 'pro'), 280)
    // subir na primeira hora espera a cota do mês. Depois dela é uma vez só
    zera(m, 'starter', 5); m.vira(); assert.deepEqual(await m.previa('pro'), { status: 409, body: { error: 'renewal_in_progress' } }); m.cobra(); assert.deepEqual([await troca1(m, 'pro'), await troca1(m, 'starter'), await troca1(m, 'pro'), await troca1(m, 'starter')], [280, 0, 0, 0]); assert.equal(m.perfil.video_credits, 320)
    // três meses seguidos subindo e descendo: a renovação dá a cota, e as trocas não somam nada
    zera(m, 'pro', 320); for (let mes = 0; mes < 3; mes++) { m.vira(); m.cobra(); for (let k = 0; k < 2; k++) { await troca1(m, 'starter'); await troca1(m, 'pro') } } assert.equal(m.perfil.video_credits, 320)
    // vira entre a leitura e a troca na Stripe: a marca continua sendo a do mês pago
    { let vez = 0; const v = mundo({ troca, conta: { plan: 'pro', video_credits: 0 }, noMeioDaStripe: () => { if (vez++ === 0) v.vira() } }), fim = String(v.sub.current_period_end); v.hora.agora = (Number(fim) - 30) * 1000; await v.clica('starter'); assert.equal(v.sub.metadata.period_quota_paid_until, fim); assert.equal(v.sub.current_period_start, Number(fim)); assert.equal(await troca1(v, 'pro'), 0) }
    // sem a marca, ou com uma que não se lê, vale a cota do plano de agora
    zera(m, 'pro', 0); const fim = m.sub.current_period_end; for (const marca of [{}, { period_quota: '320' }, { period_quota: '320', period_quota_paid_until: String(fim - MES) }, { period_quota: '320', period_quota_paid_until: 'x' }, { period_quota: '-5', period_quota_paid_until: String(fim) }, { period_quota: 'abc', period_quota_paid_until: String(fim) }, { period_quota: '', period_quota_paid_until: String(fim) }]) { zera(m, 'starter', 40, marca); assert.equal(await troca1(m, 'pro'), 280, JSON.stringify(marca)) }
    // qual mês está pago, pela última fatura
    const P = m.L(CONTA), s = (latest_invoice) => P.pagoAte({ current_period_start: 10, current_period_end: 20, latest_invoice }); for (const [f, ate] of [[null, 20], [undefined, 20], ['in_1', 20], [{ billing_reason: 'subscription_cycle', status: 'paid' }, 20], [{ billing_reason: 'subscription_cycle', status: 'draft' }, 10], [{ billing_reason: 'subscription_cycle', status: 'open' }, 10], [{ billing_reason: 'subscription_cycle', status: 'void' }, 10], [{ billing_reason: 'subscription_update', status: 'draft' }, 20], [{ billing_reason: 'subscription_create', status: 'paid' }, 20]]) assert.equal(s(f), ate, JSON.stringify(f)); assert.equal(P.pagoAte({}), null)
    assert.deepEqual(copia(P.creditosDaTroca({ status: 'active', metadata: { period_quota: '320', period_quota_paid_until: '' } }, 40, 150)), { creditos: 110, jaDada: 40, marca: { period_quota: '150', period_quota_paid_until: '', plan_change_credits: '110' } }, 'sem datas, vale o plano de agora')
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
    // o retorno invertido com ida e volta: a subida foi cobrada, e a resposta chega depois de a reserva vencer. As outras abas primeiro terminam a que já foi cobrada, sem pedir outra, e só então trocam. A
    // resposta atrasada não muda nada
    for (const caminho of [['starter', 'basic'], ['starter'], []]) {
      const tarde = porta(), n = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: (_p, k) => (k === 1 ? tarde.p : null) }), atrasada = n.clica('pro'); await respira(); assert.equal(n.pedidos.length, 1); n.hora.agora += n.L(RESERVA).RESERVA_DA_TROCA_MS + 1
      for (const outro of ['starter', 'business']) assert.deepEqual(await n.clica(outro), { status: 409, body: { error: 'confirm_again' } }); assert.equal(n.pedidos.length, 1); assert.equal((await n.clica('pro', { resume: true })).status, 200); assert.deepEqual([n.fim(), n.pedidos.length], [['pro', 320, 'pro'], 1])
      for (const p of caminho) assert.equal((await n.clica(p)).status, 200); const antes = copia([n.fim(), n.pedidos.length, n.avisos.length]); tarde.abre(); await atrasada; assert.deepEqual([n.fim(), n.pedidos.length, n.avisos.length], antes, caminho.join()); assert.equal(n.perfil.video_credits, 320, 'uma vez só')
    }
    // uma descida que responde depois da hora não grava por cima do que outra aba fez
    { const tarde = porta(), n = mundo({ troca, conta: { plan: 'pro', video_credits: 90 }, naStripe: (_p, k) => (k === 1 ? tarde.p : null) }), atrasada = n.clica('starter'); await respira(); n.hora.agora += n.L(RESERVA).RESERVA_DA_TROCA_MS + 1; tarde.abre(); assert.equal((await atrasada).status, 503, 'passou da hora de gravar'); assert.deepEqual(n.fim(), ['pro', 90, 'starter']); assert.equal((await n.clica('starter')).status, 200); assert.deepEqual([n.fim(), n.pedidos.length], [['starter', 90, 'starter'], 1]) }
    // dentro do prazo ela grava
    { const p = porta(), n = mundo({ troca, conta: { plan: 'pro', video_credits: 90 }, naStripe: () => p.p }), a = n.clica('starter'); await respira(); n.hora.agora += n.L(ROTA).maxDuration * 1000; p.abre(); assert.equal((await a).status, 200); assert.deepEqual(n.fim(), ['starter', 90, 'starter']) }
    // a tela prometeu +110, e outra aba já tinha levado os créditos do mês: nada é feito, e o número de agora vale na confirmação seguinte
    const v = mundo({ troca, conta: { plan: 'starter', video_credits: 40 } }), prometido = (await v.previa('basic')).body.credits_today; assert.equal(prometido, 110); await v.clica('pro'); await v.clica('starter'); const velho = copia([v.fim(), v.pedidos.length, v.sub]); assert.deepEqual(await v.clica('basic', { credits: prometido }), { status: 409, body: { error: 'confirm_again' } }); assert.deepEqual([v.fim(), v.pedidos.length, v.sub], velho); assert.deepEqual(v.reservas, []); assert.equal(await troca1(v, 'basic'), 0)
  },
  // a troca sem cobrança que parou entre a Stripe e a conta: a conta acompanha primeiro. A subida, que cobra, está em test-subida-mes-novo-2612 (bancoCai)
  parou: async (troca) => {
    // parou numa descida ou na volta de um sobe e desce: não há nada a dar, e o mesmo clique termina sem pedir nada à Stripe
    let cai = false; const n = mundo({ troca, conta: { plan: 'pro', video_credits: 100 }, aoGravar: () => (cai ? fora : null) }); for (const alvo of ['starter', 'pro']) { cai = true; assert.equal((await n.clica(alvo)).body.error, 'account_update_pending'); const pedidos = n.pedidos.length; cai = false; assert.equal((await n.previa(alvo)).body.credits_today, 0); assert.equal((await n.clica(alvo, { credits: 0, charge: undefined })).status, 200); assert.deepEqual([n.fim(), n.pedidos.length], [[alvo, 100, alvo], pedidos]) }
    // parou na descida, e o clique seguinte é uma subida: termina a primeira, e cobra a segunda pelo que ela mostrou
    { const o = mundo({ troca, conta: { plan: 'pro', video_credits: 30 }, aoGravar: tentos(5) }); await o.clica('starter'); const r = await o.confirma('business'); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.deepEqual([o.fim(), o.pedidos.map((p) => p.metadata.tier), o.avisos.length], [['business', 500, 'business'], ['starter', 'business'], 1]) }
    // uma troca parada de antes de a subida cobrar no dia: a conta recebe o que ela escreveu na assinatura, até a diferença entre os planos, que é também o que vale sem o número
    const m = mundo({ troca }); for (const [marca, da] of [[{}, 170], [{ plan_change_credits: '280' }, 170], [{ plan_change_credits: 'x' }, 170], [{ plan_change_credits: '0' }, 0], [{ plan_change_credits: '60' }, 60]]) { zera(m, 'basic', 150, { tier: 'pro', plan_changed_from: 'basic', ...marca }); assert.deepEqual([(await m.previa('pro')).body.credits_today, (await m.previa('pro')).body.charge], [da, undefined]); assert.equal((await m.clica('pro', { credits: da, charge: undefined })).status, 200); assert.deepEqual([m.fim(), m.pedidos.length], [['pro', 150 + da, 'pro'], 0], JSON.stringify(marca)) }
    zera(m, 'starter', 40, { tier: 'basic', plan_changed_from: 'starter', plan_change_credits: '110' }); { const p = await m.previa('pro'); assert.deepEqual([p.body.direction, p.body.credits_today], ['upgrade', 280], 'primeiro termina, depois sobe: a prévia soma as duas'); assert.equal((await m.confirma('pro')).status, 200); assert.deepEqual([m.fim(), soma(m)], [['pro', 320, 'pro'], [110, 170]]) }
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
    const n = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoConceder: tentos(1) }), B = await ref(n); assert.deepEqual((await n.clica('pro', { subscription_ref: B })).body, { error: 'account_update_pending', tier: 'pro' }); n.entraOutra(); for (const mais of [{ resume: true }, {}]) assert.deepEqual((await n.clica('pro', { subscription_ref: B, ...mais })).body, { error: 'subscription_changed' }); assert.equal(n.pedidos.length, 1); intacta(n); assert.deepEqual(n.reservas, [])
    // sem ninguém no meio, "aperte de novo" termina, sem pedir nada à Stripe
    const o = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoConceder: tentos(1) }), O = await ref(o); await o.clica('pro', { subscription_ref: O }); assert.deepEqual((await o.clica('pro', { subscription_ref: O, resume: true })).body, { ok: true, tier: 'pro', plan: 'pro', credits: 320, trialing: false }); assert.equal(o.pedidos.length, 1)
    // a mesma assinatura, e outra aba já terminou e desceu: apertar de novo não é uma troca nova
    const p = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoConceder: tentos(1) }), Q = await ref(p); await p.clica('pro', { subscription_ref: Q }); await p.clica('pro', { resume: true }); await p.clica('starter'); const antes = copia([p.fim(), p.pedidos.length]); assert.deepEqual(await p.clica('pro', { subscription_ref: Q, resume: true }), { status: 409, body: { error: 'confirm_again' } }); assert.deepEqual([p.fim(), p.pedidos.length], antes)
    // nem quando não há nada parado
    const q = mundo({ troca, conta: { plan: 'basic', video_credits: 150 } }); assert.deepEqual((await q.clica('pro', { resume: true })).body, { error: 'confirm_again' }); assert.deepEqual([q.fim(), q.pedidos.length], [['basic', 150, 'basic'], 0])
    // de ou para o Business, a mesma coisa; e a referência não mostra o id
    const w = mundo({ troca, conta: { plan: 'basic', video_credits: 150 } }), W = await ref(w); assert.match(W, /^[0-9a-f]{24}$/); assert.ok(!JSON.stringify(await w.estado()).includes('sub_1')); w.entraOutra(); for (const mais of [{}, { preview: true }]) assert.deepEqual((await w.clica('business', { subscription_ref: W, ...mais })).body, { error: 'subscription_changed' }); assert.equal(w.pedidos.length, 0); assert.equal((await w.clica('business', { subscription_ref: await ref(w) })).status, 200); assert.equal(w.pedidos[0].id, 'sub_2')
    // e quando a outra entra enquanto a Stripe cobra o Business: o plano dele não vai para a conta que está nela
    { const y = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: () => { y.entraOutra() } }), r = await y.clica('business', { subscription_ref: await ref(y) }); assert.deepEqual([r.status, r.body], [409, { error: 'subscription_changed' }]); intacta(y); assert.deepEqual([y.eventos.at(-1).metadata.profile_updated, y.eventos.at(-1).metadata.other_subscription], [false, true]) }
    // numa descida, que não cobra, a mesma coisa
    { const d = mundo({ troca, conta: { plan: 'pro', video_credits: 90 }, naStripe: () => { d.entraOutra() } }), r = await d.clica('starter'); assert.deepEqual([r.status, r.body], [409, { error: 'subscription_changed' }]); intacta(d); assert.equal(d.eventos.at(-1).metadata.other_subscription, true) }
    assert.equal((await mundo({ troca, conta: { stripe_subscription_id: null } }).estado()).body.subscription_ref, null)
  },
  // descer do Business só agenda: a assinatura e a conta seguem nele até a virada, e não há como subir duas vezes no mesmo mês. Virou e pagou o Starter, subir de novo é outro mês, cobrado inteiro
  business: async (troca) => {
    const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 } }); assert.equal(await troca1(m, 'business'), 460); const antes = copia([m.fim(), m.sub, m.pedidos.length])
    for (const alvo of ['pro', 'starter']) { const p = await m.previa(alvo); assert.deepEqual([p.body.direction, p.body.charged_now_minor, p.body.credits_today, p.body.effective_at], ['downgrade', 0, undefined, new Date(m.sub.current_period_end * 1000).toISOString()]); assert.equal((await m.confirma(alvo)).body.scheduled_tier, alvo) } assert.deepEqual([m.fim(), m.sub, m.pedidos.length], antes); assert.equal((await m.clica('business')).body.error, 'same_plan')
    // o mês virou entre a pergunta e o clique: o dia que a pessoa leu já passou, e nada é agendado sem perguntar de novo
    { const n = mundo({ troca, conta: { plan: 'business', video_credits: 90 } }), p = await n.previa('starter'), leu = { from: 'business', credits: 0, effective_at: p.body.effective_at }; n.vira(); n.cobra(); assert.deepEqual(await n.clica('starter', leu), { status: 409, body: { error: 'confirm_again' } }); assert.equal(n.agendado.length, 0); const q = await n.previa('starter'); assert.notEqual(q.body.effective_at, leu.effective_at); assert.equal((await n.clica('starter', { ...leu, effective_at: q.body.effective_at })).body.effective_at, q.body.effective_at); assert.equal(n.agendado.length, 1) }
    m.desce(); m.vira(); m.cobra(); assert.deepEqual(m.fim(), ['starter', 500, 'starter'], 'o que passa de uma cota continua'); m.gasta(460); assert.equal(await troca1(m, 'business'), 500); assert.equal(m.avisos.length, 2)
  },
  // a confirmação do Business leva o que a pessoa leu: a assinatura, o plano de onde sai e os créditos. Mudou qualquer um, nada é feito, mesmo com a cobrança de agora
  businessConfirma: async (troca) => {
    const m = mundo({ troca, conta: { plan: 'pro', video_credits: 0 } }), leu = (p) => ({ from: p.body.from, credits: p.body.credits_today }), velha = async (alvo, mexe) => { const p = await m.previa(alvo); assert.equal(p.status, 200, JSON.stringify(p.body)); await mexe(); m.hora.agora += MIN; const antes = copia([m.fim(), m.sub, m.pedidos.length, m.agendado.length]); assert.deepEqual(await m.clica(alvo, { ...leu(p), charge: (await m.previa(alvo)).body.charge }), { status: 409, body: { error: 'confirm_again' } }); assert.deepEqual([m.fim(), m.sub, m.pedidos.length, m.agendado.length], antes); return p }
    // outra aba desceu para o Creator: os créditos são os mesmos 500, mas a cobrança seria outra
    const p = await velha('business', () => m.clica('basic')); assert.deepEqual(leu(p), { from: 'pro', credits: 500 }); assert.deepEqual(leu(await m.previa('business')), { from: 'basic', credits: 500 })
    // outra aba subiu: o plano e os créditos mudaram
    zera(m, 'starter', 0); assert.equal((await velha('business', () => m.clica('basic'))).body.credits_today, 500)
    // o plano confere mas o mês virou e foi pago: agora dá outro número, e a pergunta é outra
    zera(m, 'pro', 0); await m.clica('starter'); assert.equal((await velha('business', () => { m.vira(); m.cobra() })).body.credits_today, 500)
    // um filme cobrado entre a pergunta e o clique: a cota que ainda sobrava mudou
    zera(m, 'starter', 40); assert.equal((await velha('basic', () => m.gasta(18))).body.credits_today, 110); assert.equal((await m.previa('basic')).body.credits_today, 128)
    // sem ninguém no meio, vale: a subida cobra e a descida agenda
    zera(m, 'pro', 0); assert.equal((await m.confirma('business')).status, 200); assert.equal(m.perfil.plan, 'business'); assert.equal((await m.clica('starter', { from: 'business', credits: 0 })).body.scheduled_tier, 'starter')
  },
  // a subida cobra hoje, e só cobra o que a pessoa leu: o valor, a moeda e o mês. Mudou um deles, nada é cobrado e a pergunta é outra
  cobrancaConfirmada: async (troca) => { for (const [de, alvo] of [['pro', 'business'], ['starter', 'basic']]) {
    const abre = (o = {}) => { const m = mundo({ troca, conta: { plan: de, video_credits: 0 }, ...o }); m.perfil.video_credits = m.C[de]; return m }, cheio = (m) => m.C[alvo], poe = (m, amount) => m.F.deixa(m.sub, [{ type: 'invoiceitem', proration: false, amount, discount_amounts: [], period: { start: 0, end: 0 }, price: { unit_amount: amount, product: 'prod_outra' } }]), pergunta = async (m) => { const { status, body } = await m.previa(alvo); assert.equal(status, 200, JSON.stringify(body)); assert.equal(body.charge.minor, body.charged_now_minor); return { from: body.from, credits: body.credits_today, charge: body.charge } }
    const recusa = async (m, leu, nome) => { const antes = copia([m.fim(), m.sub, m.pedidos.length, m.avisos.length]); assert.deepEqual(await m.clica(alvo, leu), { status: 409, body: { error: 'confirm_again' } }, nome); assert.deepEqual([m.fim(), m.sub, m.pedidos.length, m.avisos.length], antes, nome); assert.deepEqual(m.reservas, []) }
    // a prévia da última hora do mês, e o mês vira e é pago antes do clique: a mesma assinatura, o mesmo plano e os mesmos créditos, e a cobrança é outra
    { const m = abre(); m.hora.agora = (m.sub.current_period_end - 3600) * 1000; const leu = await pergunta(m); assert.ok(m.PRECO[alvo] - leu.charge.minor < 10, String(leu.charge.minor)); m.vira(); m.cobra(); const agora = await pergunta(m); assert.deepEqual([agora.from, agora.credits], [leu.from, leu.credits]); assert.ok(leu.charge.minor - agora.charge.minor > m.PRECO[de] * 0.9); await recusa(m, leu, 'virou o mês'); assert.equal((await m.clica(alvo, agora)).status, 200); assert.deepEqual([m.avisos.length, m.avisos[0].total], [1, agora.charge.minor]) }
    // no mesmo mês: outra cobrança à espera da fatura, ou outra moeda, até com o mesmo número
    { const m = abre(), leu = await pergunta(m); poe(m, 700); await recusa(m, leu, 'cobraria mais'); m.F.esperando.length = 0; poe(m, -700); await recusa(m, leu, 'cobraria menos'); m.F.esperando.length = 0; m.sub.items.data[0].price.currency = 'brl'; await recusa(m, leu, 'outra moeda'); await recusa(m, { ...leu, charge: { ...leu.charge, currency: 'brl' } }, 'a moeda certa com o valor da outra'); poe(m, leu.charge.minor - (await pergunta(m)).charge.minor); assert.equal((await pergunta(m)).charge.minor, leu.charge.minor); await recusa(m, leu, 'outra moeda, com o mesmo número') }
    // o mês é outro, e o valor por acaso é o mesmo
    { const m = abre(), leu = await pergunta(m); m.sub.current_period_end += 86_400; poe(m, leu.charge.minor - (await pergunta(m)).charge.minor); assert.equal((await pergunta(m)).charge.minor, leu.charge.minor); await recusa(m, leu, 'outro mês, com o mesmo número') }
    // sem a cobrança que leu, com uma que não se lê, de um instante que ainda não chegou, ou velha
    { const m = abre(), leu = await pergunta(m), c = leu.charge; for (const charge of [undefined, null, 'x', {}, { ...c, minor: undefined }, { ...c, minor: String(c.minor) }, { ...c, minor: c.minor - 1 }, { ...c, at: undefined }, { ...c, at: c.at + 1 }, { ...c, at: c.at - 40 * 60 }, { ...c, period_end: c.period_end + 1 }, { ...c, currency: 'eur' }, { ...c, balance: undefined }, { ...c, balance: c.balance + 1 }, { ...c, renews: undefined }, { ...c, renews: '2027-01-01' }]) await recusa(m, { ...leu, charge }, JSON.stringify(charge ?? null)); m.hora.agora += 30 * MIN + 1000; await recusa(m, leu, 'passou de meia hora') }
    // confirmou dentro da meia hora: cobra ao centavo o que leu, e não o valor de agora
    { const m = abre(); let leu, k = 0; do { m.hora.agora += k ? -28 * MIN : 0; leu = await pergunta(m); m.hora.agora += 29 * MIN } while ((await pergunta(m)).charge.minor === leu.charge.minor && ++k < 90); assert.notEqual((await pergunta(m)).charge.minor, leu.charge.minor); assert.equal((await m.clica(alvo, leu)).status, 200); assert.deepEqual([m.avisos[0].total, m.pedidos[0].add_invoice_items[0].price_data.unit_amount], [leu.charge.minor, leu.charge.minor - m.PRECO[alvo]]) }
    // a mesma confirmação enviada outra vez, até com a conta ainda no plano de antes: uma cobrança só
    { const m = abre({ aoConceder: tentos(1) }), leu = await pergunta(m); assert.equal((await m.clica(alvo, leu)).status, 503); assert.equal((await m.clica(alvo, leu)).status, 200); assert.equal((await m.clica(alvo, leu)).body.error, 'same_plan'); assert.deepEqual([m.avisos.length, m.pedidos.length, m.fim()], [1, 1, [alvo, cheio(m), alvo]]) }
    // cartão recusado: nada muda. Com outro cartão é outra pergunta e outro pedido, mesmo no minuto seguinte
    { const m = abre(); m.cartao.recusa = true; const leu = await pergunta(m), antes = copia([m.fim(), m.sub]); assert.deepEqual(await m.clica(alvo, leu), { status: 402, body: { error: 'payment_failed' } }); assert.deepEqual([m.fim(), m.sub, m.pedidos.length], [...antes, 0]); m.cartao.recusa = false; m.hora.agora += 20_000; assert.equal((await m.clica(alvo, await pergunta(m))).status, 200); assert.equal(m.avisos.length, 1) }
  } },
  // as frases: o número do servidor, a frase curta quando é zero, e tudo nas línguas do catálogo
  frases: async (troca) => {
    const T = mundo({ troca }).L(TEXTOS), D = mundo({ troca }).L(DEGRAU), ativo = { subscribed: true, tier: 'starter', status: 'active' }, dito = [], ui = (t) => { dito.push(t); return t }, diz = (c, s = ativo) => T.planSwitchConfirmText(s, 'Studio', '$39', c, ui)
    const sobe = { direction: 'upgrade', currency: 'usd', chargedNowMinor: 3450, monthlyMinor: 3900, creditsAfterPayment: 280, creditsTotal: 350, renewsAt: '2027-01-26T21:00:00.000Z', creditsPerMonth: 0, effectiveAt: null }
    assert.equal(diz({ direction: 'upgrade', creditsToday: 280, upgrade: sobe }), 'Switch to Studio? You pay $34.50 today and get +280 credits now, 350 in total. Your new month starts today, and the next payment is $39.00 on January 26, 2027.'); assert.ok(dito.includes(T.PLAN_SWITCH_COPY.upgrade), 'na língua da pessoa')
    assert.equal(diz({ direction: 'upgrade', creditsToday: 280, upgrade: { ...sobe, alreadyPaid: true, chargedNowMinor: 0 } }), 'Finish your switch to Studio? It was already paid, so nothing is charged now. You get +280 credits.')
    // o motivo do valor, em uma linha: a parte que não usou, nada a tirar, ou os dias, quando são eles a menor parte. A de quem já pagou não tem motivo a dar
    const comMotivo = (off) => diz({ direction: 'upgrade', creditsToday: 280, upgrade: { ...sobe, off: { minor: 950, by: 'credits', used: 75, quota: 150, ...off } } }).split('\n\n'), motivo = (off) => comMotivo(off)[1]; assert.equal(comMotivo()[0], diz({ direction: 'upgrade', creditsToday: 280, upgrade: sobe }))
    assert.deepEqual([motivo(), motivo({ used: 150, minor: 0 }), motivo({ used: 30, by: 'days' }), motivo({ used: 0, by: 'days', minor: 1900 })], ['You used 75 of 150 credits this month, so we take off the unused part: $9.50.', 'You used all 150 credits this month, so there is nothing to take off.', 'We take off the days left in your current month: $9.50.', 'We take off the days left in your current month: $19.00.'])
    for (const off of [{ minor: 0, by: 'days', used: 0 }, { minor: 0, by: 'days', used: 75 }, { minor: 0, by: 'days', used: 150 }, { minor: 0, used: 0 }, { minor: 0, used: 149 }]) assert.deepEqual(comMotivo(off), [diz({ direction: 'upgrade', creditsToday: 280, upgrade: sobe })], 'sem nada a tirar, só o preço: ' + JSON.stringify(off))
    for (const f of ['offPart', 'offNone', 'offDays']) assert.ok(dito.includes(T.PLAN_SWITCH_COPY[f]), 'o motivo sai na língua da pessoa: ' + f); assert.equal(diz({ direction: 'upgrade', creditsToday: 280, upgrade: { ...sobe, alreadyPaid: true, off: { minor: 950, by: 'credits', used: 75, quota: 150 } } }).includes('take off'), false)
    assert.match(createOfflineLoader({ source: (a, f) => (troca && troca[1] === a ? f.replace(troca[2], () => troca[3]) : f), globals: { document: { documentElement: { lang: 'pt' } } } })(TEXTOS).businessSwitchConfirmText(sobe, 'Studio'), /on 26 de janeiro de 2027\.$/, 'a data na língua da página')
    assert.equal(diz({ direction: 'upgrade', creditsToday: 0 }), 'Switch to Studio for $39/month? It takes effect now, and the price difference is prorated on your next invoice. Your plan credits for this month were already added. New ones come at your next renewal.')
    assert.equal(diz({ direction: 'downgrade', creditsToday: 0 }), 'Switch to Studio for $39/month? It takes effect now, and the price difference is prorated on your next invoice. You keep the credits you have.')
    assert.equal(diz(null), 'Switch to Studio for $39/month? It takes effect now, and the price difference is prorated on your next invoice.'); assert.doesNotMatch(diz(null, { ...ativo, status: 'trialing' }), /credit/)
    // uma pergunta que cobra hoje e não diz as quatro coisas não sai: o valor de hoje, os créditos com que a pessoa fica, a mensalidade e a nova data
    for (const parte of ['{today}', '{credits}', '{total}', '{price}', '{date}']) assert.ok(T.PLAN_SWITCH_COPY.upgrade.includes(parte), parte); assert.equal(D.SUBSCRIBER_UPGRADE_COPY.confirm, undefined, 'o aviso não tem pergunta própria')
    { const pt = (f) => (f === T.PLAN_SWITCH_COPY.upgrade ? 'Mudar para o {plan}? Hoje {today}, depois {price}.' : f), lidas = [], daRede = (corpo) => (corpo.preview ? { ok: true, direction: 'upgrade', currency: 'usd', charged_now_minor: 4500, charge: {}, monthly_minor: 8400, credits_today: 180, credits_now: 0, renews_at: sobe.renewsAt } : { ok: true, tier: 'business', credits: 500 }), F = createOfflineLoader({ source: (a, f) => (troca && troca[1] === a ? f.replace(troca[2], () => troca[3]) : f), globals: { fetch: async (_u, i) => ({ ok: true, status: 200, json: async () => daRede(JSON.parse(i.body)) }) } })(TEXTOS); await F.confirmAndSwitchBusiness({ tier: 'business', planName: 'Business', ui: pt, confirm: (f) => { lidas.push(f); return true } }); assert.deepEqual(lidas, ['Mudar para o Business? Hoje $45.00, depois $84.00.'], 'o Business também pergunta na língua da pessoa') }
    assert.equal(T.businessSwitchConfirmText({ ...sobe, currency: 'brl', monthlyMinor: 41990, chargedNowMinor: 23000 }, 'Business'), 'Switch to Business? You pay R$ 230,00 today and get +280 credits now, 350 in total. Your new month starts today, and the next payment is R$ 419,90 on January 26, 2027.'); assert.equal(T.businessSwitchDoneText(sobe, 'Business', 500), 'Done — you are now on Business. Credits: 500.'); assert.match(T.businessSwitchConfirmText({ ...sobe, direction: 'downgrade', effectiveAt: '2027-01-22T04:26:40.000Z', creditsPerMonth: 40, monthlyMinor: 900 }, 'Starter'), /^Switch to Starter \(\$9\.00\/month\)\? Nothing is charged today\. You keep Business and your credits until January 22, 2027;/)
    const linguas = JSON.parse(fs.readFileSync('lib/ui/refinementCopy.json', 'utf8')), he = fs.readFileSync('lib/ui/interface/he.ts', 'utf8'), marcas = (s) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join(); assert.equal(Object.keys(linguas).length, 16)
    for (const f of [...Object.values(T.PLAN_SWITCH_COPY), D.SUBSCRIBER_UPGRADE_COPY.terms, ...['subscription_changed', 'confirm_again', 'account_update_pending', 'renewal_in_progress', 'payment_failed', 'subscription_canceling'].map((e) => T.planSwitchErrorText(e))]) { for (const [l, frases] of Object.entries(linguas)) { assert.ok(frases[f], l + ': ' + f); assert.equal(marcas(frases[f]), marcas(f), l); assert.equal(frases[f] === f, l === 'en', l) } assert.ok(he.includes(`'${f}': '`), 'he: ' + f) }
    // as páginas que convidam o assinante a subir dizem a mesma regra da pergunta
    for (const a of ['app/api/stripe/checkout/route.ts', 'app/business/page.tsx', 'components/pricing/PricingBusinessBlock.tsx']) { const texto = fs.readFileSync(a, 'utf8'); assert.doesNotMatch(texto, /only the price difference|unused days/, a); assert.match(texto, /oday you pay Business minus the unused part of your current plan, and a new month starts/, a) }
    // só promete apertar de novo quem pode terminar; os outros dois mandam conferir
    assert.match(T.planSwitchErrorText('account_update_pending'), /Press the same button again.*not be charged twice/); for (const e of ['subscription_changed', 'confirm_again']) { assert.doesNotMatch(T.planSwitchErrorText(e), /same button|charged twice|Nothing was changed/); assert.match(T.planSwitchErrorText(e), /Check (your|the) plan/); assert.equal(T.planSwitchNeedsRefresh(e), true) } assert.equal(T.planSwitchNeedsRefresh('account_update_pending'), false); for (const e of ['renewal_in_progress', 'payment_failed']) assert.match(T.planSwitchErrorText(e), /[Nn]othing (was )?changed/)
    // o aviso de sem crédito: o número é o do servidor; zero vira frase no lugar do botão; sem o número, a troca não é oferecida
    const oferta = (creditsToday, topupAllowed = true, state = ativo) => copia(D.subscriberUpgradeOffer({ state, creditsToday, pricesMinor: { starter: 900, basic: 1900, pro: 3900 }, topupAllowed })); assert.deepEqual(oferta(73), { kind: 'switch', from: 'starter', to: 'basic', creditsToday: 73, priceMinor: 1900, topup: true }); assert.deepEqual([oferta(0), oferta(0, false), oferta(null), oferta(NaN), oferta(null, false)], [{ kind: 'already_given', from: 'starter', to: 'basic', topup: true }, { kind: 'already_given', from: 'starter', to: 'basic', topup: false }, { kind: 'topup_only', from: 'starter' }, { kind: 'topup_only', from: 'starter' }, { kind: 'none' }])
  },
  // as telas de verdade sobre a rota de verdade: o que a pessoa lê, o que ela confirma e o que entra
  telas: async (troca) => {
    const daTela = troca && (/\.tsx$/.test(troca[1]) || troca[1] === TEXTOS), fontes = daTela ? { [troca[1]]: estraga(troca) } : {}, noServidor = daTela ? undefined : troca
    for (const [nome, { arquivo, props, botao, texto }] of Object.entries(TELAS)) if (!daTela || troca[1] === TEXTOS || troca[1] === arquivo) {
      const T = async (o = {}, antes = async () => {}) => { const m = mundo({ troca: noServidor, conta: { plan: 'starter', video_credits: 0 }, ...o }); await antes(m); return tela(m, arquivo, props, fontes) }
      // sobe para o próximo degrau: a pergunta traz o que ela paga hoje, os créditos e a nova data, e é isso que acontece. Sem nada do mês sobrando, a cota inteira
      { const t = await T(), P = t.m.C.basic; const escrito = t.tudo(); if (texto) assert.equal(t.lê(botao), `Switch to Creator now — +${P} credits today`, nome); await t.clica(botao); assert.equal(t.perguntas.length, 1, nome)
        const [pago] = t.m.avisos, dolar = (n) => '$' + (n / 100).toFixed(2); assert.equal(t.perguntas[0], `Switch to Creator? You pay ${dolar(pago.total)} today and get +${P} credits now, ${P} in total. Your new month starts today, and the next payment is $19.00 on ${new Date(t.m.sub.current_period_end * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}.\n\nYou used all 40 credits this month, so there is nothing to take off.`, nome); assert.deepEqual([pago.total, t.pedidos.at(-1).charge.minor], [1900, 1900]); if (texto) assert.ok(escrito.includes(`${dolar(pago.total)} today, then $19.00/month. Your new month starts today.`), 'antes do clique o aviso já diz quanto'); assert.deepEqual(t.m.fim(), ['basic', P, 'basic'], nome); assert.deepEqual([t.pedidos.at(-1).credits, t.pedidos.at(-1).from], [P, 'starter'], nome); assert.ok(t.tudo().includes(`redits: ${P}`) || t.tudo().includes(`Balance: ${P} credits`), nome) }
      // com créditos do mês por usar: a pergunta diz quantos usou e quanto sai, e é isso que é cobrado. Com mais créditos que dias, diz os dias
      for (const [usou, dias, sai, motivo] of [[10, 25, 675, 'You used 10 of 40 credits this month, so we take off the unused part: $6.75.'], [4, 15, 450, 'We take off the days left in your current month: $4.50.']]) { const t = await T({}, (m) => { m.perfil.video_credits = 40; m.hora.agora = (m.sub.current_period_end - dias * 86_400) * 1000; m.gasta(usou) }); await t.clica(botao); assert.equal(t.perguntas[0].split('\n\n')[1], motivo, nome); assert.ok(t.perguntas[0].includes(`You pay $${((1900 - sai) / 100).toFixed(2)} today`), t.perguntas[0]); assert.deepEqual([t.m.avisos[0].total, t.m.fim()], [1900 - sai, ['basic', 150, 'basic']]) }
      // o mês saiu de graça: a pergunta traz só o preço, com ou sem créditos usados
      for (const usou of [0, 10, 40]) { const t = await T({}, (m) => { m.perfil.video_credits = 40; m.F.cupomDoMes = 100; if (usou) m.gasta(usou) }); await t.clica(botao); assert.doesNotMatch(t.perguntas[0], /\$0\.00|take off|You used/, nome + ' ' + usou); assert.ok(t.perguntas[0].includes('You pay $19.00 today') && t.perguntas[0].endsWith('.')); assert.equal(t.m.avisos[0].total, 1900) }
      // quem paga em reais lê tudo em reais
      if (texto) { const t = await T({}, (m) => { const S = m.L('lib/settlementCurrency.ts'); Object.assign(m.sub.items.data[0].price, { currency: 'brl', unit_amount: S.planSettlementAmountMinor('starter', 'monthly', 'brl', 900) }) }); assert.match(t.tudo(), /R\$ \d+,\d\d today, then R\$ \d+,\d\d\/month\./); assert.doesNotMatch(t.tudo(), /[^R]\$\d/); await t.clica(botao); assert.match(t.perguntas[0], /You pay R\$ \d+,\d\d today .* the next payment is R\$ \d+,\d\d on /); assert.equal(t.m.perfil.plan, 'basic') }
      // disse não: nada muda
      { const t = await T(); t.responde(false); await t.clica(botao); assert.deepEqual([t.m.fim(), t.m.pedidos.length], [['starter', 0, 'starter'], 0], nome) }
      // os créditos do mês já entraram: nenhuma promessa. O aviso troca o botão pela frase; as outras telas dizem na pergunta
      { const t = await T({ conta: { plan: 'pro', video_credits: 0 } }, (m) => m.clica('starter')), frase = 'Your plan credits for this month were already added. New ones come at your next renewal.'
        if (texto) { assert.equal(t.tem(botao), false, nome); assert.ok(t.tudo().includes(frase), nome); assert.ok(t.tem((p) => p['data-kineo'] === 'subscriber-upgrade-plans'), 'e a saída para os planos fica'); assert.doesNotMatch(t.tudo(), /\+\d+ credits today/) } else { await t.clica(botao); assert.ok(t.perguntas[0].endsWith(frase), nome + ': ' + t.perguntas[0]); assert.doesNotMatch(t.perguntas[0], /\+\d/); assert.deepEqual(t.m.fim(), ['basic', 0, 'basic']) } }
      // a assinatura trocou e a conta não gravou: o mesmo botão termina, sem outra pergunta e sem outra troca na Stripe
      { let cai = true; const t = await T({ aoConceder: () => (cai ? fora : null) }); await t.clica(botao); assert.ok(t.tudo().includes('Press the same button again to finish it.'), nome); cai = false; await t.clica(botao); assert.deepEqual([t.perguntas.length, t.m.pedidos.length, t.m.fim()], [1, 1, ['basic', 150, 'basic']], nome); assert.equal(t.pedidos.at(-1).resume, true) }
      // o cartão foi recusado: a frase diz que nada mudou, e o botão continua lá
      { const t = await T(); t.m.cartao.recusa = true; await t.clica(botao); assert.ok(t.tudo().includes('Your card was declined. Nothing changed'), nome); assert.deepEqual([t.m.fim(), t.m.avisos.length], [['starter', 0, 'starter'], 0]); assert.equal(t.tem(botao), true) }
      // outra assinatura entra entre a falha e o clique: o botão não toca nela, a tela diz por quê, lê de novo, e a próxima troca é outra pergunta
      { let cai = true; const t = await T({ aoConceder: () => (cai ? fora : null) }); await t.clica(botao); cai = false; t.m.entraOutra(); await t.clica(botao); assert.deepEqual([t.perguntas.length, t.m.pedidos.length, t.m.subs.sub_2.metadata.tier], [1, 1, 'starter'], nome); assert.ok(t.tudo().includes('The subscription on your account changed, so this switch was not applied to it.'), nome); assert.doesNotMatch(t.tudo(), /Press the same button again/)
        await t.clica(botao); assert.deepEqual([t.perguntas.length, t.m.pedidos.length, t.m.pedidos.at(-1).id, t.m.fim().slice(0, 2)], [2, 2, 'sub_2', ['basic', 170]], nome + ': confirmou a outra') }
      // entrou enquanto a Stripe respondia: a resposta já é a dela
      { let vez = 0; const t = await T({ naStripe: () => { if (vez++ === 0) t.m.entraOutra() } }); await t.clica(botao); assert.ok(t.tudo().includes('The subscription on your account changed'), nome); assert.deepEqual([t.m.pedidos.length, t.m.subs.sub_2.metadata.tier, t.m.perfil.video_credits], [1, 'starter', 60], nome) }
      // o Business na página de planos: a resposta se perde depois da cobrança; o mesmo botão diz que já está pago, termina, e nada é cobrado de novo
      if (arquivo === PLANOS) { let vez = 0; const t = await T({ conta: { plan: 'basic', video_credits: 0 }, naStripe: () => { if (vez++ === 0) throw new Error('resposta perdida') } }), b = escrita(/^Switch to Business$/); await t.clica(b); assert.ok(t.perguntas[0].includes(`You pay $${(t.m.avisos[0].total / 100).toFixed(2)} today and get +500 credits now, 500 in total.`), 'a pergunta diz o que foi cobrado: ' + t.perguntas[0]); assert.deepEqual(t.m.fim(), ['basic', 0, 'business']); t.m.hora.agora += 3 * MIN; await t.clica(b); assert.equal(t.perguntas[1], 'Finish your switch to Business? It was already paid, so nothing is charged now. You get +500 credits.'); assert.deepEqual([t.m.pedidos.length, t.m.fim(), t.pedidos.at(-1).from, t.pedidos.at(-1).credits], [1, ['business', 500, 'business'], 'basic', 500]); assert.ok(t.tudo().includes('Done — you are now on Business. Credits: 500.')); await t.m.avisa(t.m.avisos[0]); assert.equal(t.m.perfil.video_credits, 500)
        // e a tela velha: outra aba subiu para o Studio entre a pergunta e o clique
        const v = await T({ conta: { plan: 'basic', video_credits: 0 } }); v.antesDeResponder(() => v.m.clica('pro')); await v.clica(b); assert.deepEqual([v.m.pedidos.length, v.m.perfil.plan], [1, 'pro']); assert.ok(v.tudo().includes('Your plan changed after this page was opened'), nome); v.m.hora.agora += MIN; await v.clica(b); assert.match(v.perguntas[1], /\+180 credits now, 500 in total/); assert.deepEqual(v.m.fim(), ['business', 500, 'business']) }
      // a descida do Business: a pergunta diz o dia, o mês vira antes do clique, e nada é agendado com o dia velho
      if (!texto) { const t = await T({ conta: { plan: 'business', video_credits: 90 } }), desce = escrita(/^Switch to Starter$/); t.antesDeResponder(() => { t.m.vira(); t.m.cobra() }); await t.clica(desce); assert.match(t.perguntas[0], /You keep Business and your credits until January 22, 2027/); assert.equal(t.m.agendado.length, 0, nome); assert.ok(t.tudo().includes('Your plan changed after this page was opened'), nome); await t.clica(desce); assert.match(t.perguntas[1], /until February 21, 2027/); assert.equal(t.m.agendado.length, 1, nome) }
      // a renovação do mês ainda está entrando: a tela diz para esperar, e nada é cobrado
      if (arquivo === PLANOS) { const t = await T({}, (m) => m.vira()); await t.clica(botao); assert.deepEqual([t.perguntas.length, t.m.pedidos.length], [0, 0]); assert.ok(t.tudo().includes('Your plan is renewing right now, so nothing was changed.')) }
      // a tela mostra o Creator e outra aba já foi para o Business: a descida desta tela é outra, com os mesmos zero créditos, e não é agendada sem perguntar
      if (!texto) { const t = await T({ conta: { plan: 'basic', video_credits: 0 } }), desce = escrita(/^Switch to Starter$/); t.antesDeResponder(async () => { assert.equal((await t.m.clica('business')).status, 200) }); await t.clica(desce); assert.deepEqual([t.pedidos[0].from, t.pedidos[0].credits], ['basic', 0], nome); assert.deepEqual([t.m.agendado.length, t.m.pedidos.length, t.m.perfil.plan], [0, 1, 'business'], nome + ': nada foi agendado'); assert.ok(t.tudo().includes('Your plan changed after this page was opened'), nome) }
      // a tela ficou aberta e outra aba usou os créditos do mês: a pergunta é a de agora, sem o número velho do botão
      if (texto) { const t = await T(); await t.m.clica('pro'); await t.m.clica('starter'); t.responde(false); assert.ok(t.lê(botao).includes('+150')); await t.clica(botao); assert.ok(t.perguntas[0].endsWith('Your plan credits for this month were already added. New ones come at your next renewal.'), t.perguntas[0]); assert.doesNotMatch(t.perguntas[0], /\+\d/); assert.equal(t.m.fim()[1], 320) }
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
  const aba = abrir({ fontes }), perguntas = [], pedidos = []; let resposta = true, noMeio = null
  Object.assign(globalThis.document, { getElementById: () => null, documentElement: { dataset: {}, style: {}, setAttribute() {}, getAttribute: () => null, classList: { add() {}, remove() {}, contains: () => false } }, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }), head: { appendChild() {} } })
  Object.assign(globalThis.window, { confirm: (t) => { perguntas.push(t); return resposta }, dispatchEvent: () => true })
  const sb = aba.m('@/lib/supabase/client'), cria = sb.createClient; sb.createClient = () => { const c = cria(); Object.assign(c.auth, { getSession: async () => ({ data: { session: { user: { id: U } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }); return c }
  globalThis.fetch = async (url, init = {}) => {
    const rota = String(url).split('?')[0], corpo = init.body ? JSON.parse(init.body) : null; if (corpo && !corpo.preview && rota === '/api/stripe/change-plan') { pedidos.push(corpo); const f = noMeio; noMeio = null; await f?.() }
    const r = rota === '/api/stripe/change-plan' ? (init.method === 'POST' ? await m.R.POST({ json: async () => corpo }) : await m.R.GET()) : rota === '/api/stripe/cancel-save' ? await m.L('app/api/stripe/cancel-save/route.ts').GET() : { status: 404, body: {} }
    return { ok: r.status < 400, status: r.status, json: async () => copia(r.body) }
  }
  return { m, aba, perguntas, pedidos, responde: (r) => { resposta = r }, /** Outra aba faz isto entre a pergunta desta tela e o pedido dela. */ antesDeResponder: (f) => { noMeio = f }, tudo: () => aba.achar((p, t) => ['p', 'button', 'span', 'div', 'a', 'h2', 'h3', 'strong'].includes(t)).map((n) => aba.texto(n)).join('\n'), tem: (b) => aba.achar(b).length > 0, lê: (b) => aba.texto(aba.um(b, 'botão')), clica: async (b) => { const [no] = aba.achar(b); assert.ok(no, 'o botão está na tela'); no.props.onClick({ preventDefault() {}, stopPropagation() {}, currentTarget: { focus() {} }, target: {} }); for (let i = 0; i < 6; i++) { await respira(); await aba.assentar() } } }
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
  // outra aba foi para o Business: a descida que esta tela explicou era imediata, e a de agora seria agendada
  { const t = await abre({}); assert.equal((await t.m.clica('business')).status, 200); await t.clica(botao); assert.deepEqual([t.pedidos[0].from, t.pedidos[0].effective_at, t.m.agendado.length, t.m.perfil.plan], ['pro', undefined, 0, 'business']); assert.ok(t.tudo().includes('Your plan changed after this page was opened')) }
  // quem está no Business e quer sair: a tela diz até quando ele vale, e o mês vira antes do clique
  { const t = await abre({ conta: { plan: 'business', video_credits: 90 }, assinatura: {} }); assert.ok(t.tudo().includes('January 22, 2027')); t.antesDeResponder(() => { t.m.vira(); t.m.cobra() }); await t.clica(botao); assert.deepEqual([t.pedidos[0].effective_at, t.m.agendado.length], ['2027-01-22T04:26:40.000Z', 0]); assert.ok(t.tudo().includes('Your plan changed after this page was opened')); assert.ok(t.tudo().includes('February 21, 2027'), 'e a tela já mostra o dia novo'); await t.clica(botao); assert.equal(t.m.agendado.length, 1) }
}
const estraga = ([nome, arquivo, de, para]) => { const t = fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n'); assert.equal(t.split(de).length, 2, `contraprova "${nome}" sem âncora única`); return t.replace(de, () => para) }

const contraprovas = [
  ['a troca dá a diferença entre os planos', CONTA, 'const creditos = Math.max(0, cotaNova - jaDada)', 'const creditos = Math.max(0, cotaNova - cotaDeAgora)', 'sobeEDesce'],
  ['a maior cota do mês não fica marcada', ROTA, '        ...marca,\n', '', 'sobeEDesce'],
  ['a marca guarda só a cota do plano novo', CONTA, '[COTA]: String(Math.max(jaDada, cotaNova))', '[COTA]: String(cotaNova)', 'sobeEDesce'],
  ['descer e subir tira crédito', CONTA, 'const creditos = Math.max(0, cotaNova - jaDada)', 'const creditos = cotaNova - jaDada', 'sobeEDesce'],
  ['a prévia diz a diferença entre os planos', ROTA, "? 'downgrade' : 'upgrade',\n      credits_today: prometidos", "? 'downgrade' : 'upgrade',\n      credits_today: Math.max(0, creditosDoPlano(target, regra) - creditosDoPlano(currentTier ?? target, regra))", 'sobeEDesce'],
  ['a marca vale para sempre', CONTA, 'ate !== null && sub.metadata?.[PAGO_ATE] === String(ate) ?', 'ate !== null ?', 'virada'],
  ['o mês novo vale antes de ser cobrado', CONTA, "fatura?.billing_reason === 'subscription_cycle' && fatura.status !== 'paid'", 'false as boolean', 'virada'],
  ['a fatura não é lida', ROTA, ", { expand: ['latest_invoice'] })", ')', 'virada'],
  ['qualquer fatura aberta segura o mês', CONTA, "fatura?.billing_reason === 'subscription_cycle' && ", 'fatura && ', 'virada'],
  ['o teste marca a cota do plano', CONTA, "return { creditos: 0, jaDada: cotaDeAgora, marca: { [DA_TROCA]: '0' } }", "return { creditos: 0, jaDada: cotaDeAgora, marca: { [COTA]: String(cotaNova), [PAGO_ATE]: String(pagoAte(sub)), [DA_TROCA]: '0' } }", 'teste'],
  ['quem responde depois da hora ainda grava', ROTA, "    if (Date.now() > input.writeUntil) { motivo = 'the reservation of this switch expired'; break }\n", '', 'duasAbas'],
  ['a hora de gravar passa antes de a rota acabar', RESERVA, 'gravaAte: agoraMs + RESERVA_DA_TROCA_MS - FOLGA_MS', 'gravaAte: agoraMs + 1000', 'duasAbas'],
  ['o número velho da tela é aceito', ROTA, '(input.seenCredits !== null && input.seenCredits !== prometidos)', 'false', 'duasAbas'],
  ['a troca parada dá a diferença entre os planos', CONTA, 'return Math.min(diferenca, inteiro(sub.metadata?.[DA_TROCA]) ?? diferenca)', 'return diferenca', 'parou'],
  ['um número velho passa da diferença', CONTA, 'return Math.min(diferenca, inteiro(sub.metadata?.[DA_TROCA]) ?? diferenca)', 'return inteiro(sub.metadata?.[DA_TROCA]) ?? diferenca', 'parou'],
  ['a prévia esquece o que a troca parada deve', ROTA, "? 'downgrade' : 'upgrade',\n      credits_today: prometidos", "? 'downgrade' : 'upgrade',\n      credits_today: creditos", 'parou'],
  ['o teste parado ganha a diferença', CONTA, "  if (sub.status === 'trialing') return 0\n", '', 'parou'],
  ['a outra assinatura é trocada no clique seguinte', ROTA, "  if (seenRef && seenRef !== referenciaDaAssinatura(profile.stripe_subscription_id)) return NextResponse.json({ error: 'subscription_changed' }, { status: 409 })\n", '', 'outraAssinatura'],
  ['a mudança de assinatura promete terminar', ROTA, "return motivo ? (outra ? 'other_subscription' : 'pending')", "return motivo ? 'pending'", 'outraAssinatura'],
  ['apertar de novo vira troca nova', ROTA, '(input.resumeOnly && parada !== target) || ', '', 'outraAssinatura'],
  ['a referência é a mesma para todas', RESERVA, '.update(`subscription_ref:${assinatura}`)', ".update('subscription_ref')", 'outraAssinatura'],
  ['a referência mostra o id', RESERVA, "createHash('sha256').update(`subscription_ref:${assinatura}`).digest('hex').slice(0, 24)", 'assinatura', 'outraAssinatura'],
  ['o plano que a tela mostrou não é conferido', ROTA, '(input.seenFrom !== null && input.seenFrom !== anyTierOfPlan(profile.plan)) || ', '', 'businessConfirma'],
  ['os créditos do Business não são conferidos', ROTA, '(input.seenCredits !== null && input.seenCredits !== prometidos)', '(input.seenCredits !== null && !businessMove && input.seenCredits !== prometidos)', 'businessConfirma'],
  ['a prévia do Business esquece a troca parada', ROTA, 'credits_today: input.promised', 'credits_today: creditosNaRegra(input.ganha, regra, input.naConta)', 'parou'],
  ['a prévia do Business diz o plano da Stripe', ROTA, 'from: anyTierOfPlan(input.planBefore)', 'from', 'parou'],
  ['a tela do Business não manda o que mostrou', TEXTOS, ', from: pv.preview.from ?? undefined, credits: pv.preview.creditsAfterPayment, charge: pv.preview.charge,', ',', 'telas'],
  ['a pergunta não diz o motivo do valor', TEXTOS, 'if (!off || (off.minor <= 0', 'if (off !== undefined || (off.minor <= 0', 'frases'],
  ['a pergunta mostra um desconto de US$ 0,00', TEXTOS, ' || (off.minor <= 0 && !usedAll)', '', 'frases'],
  ['o motivo sai em inglês para todos', TEXTOS, 'fill(ui(why), {', 'fill(why, {', 'frases'],
  ['quem usou tudo lê que ainda há parte a tirar', TEXTOS, "off?.by === 'credits' && off.used >= off.quota", 'false as boolean', 'frases'],
  ['o motivo fala dos créditos quando foram os dias', TEXTOS, "off.by === 'days' ? PLAN_SWITCH_COPY.offDays : ", '', 'frases'],
  ['cobra sem conferir o valor', ROTA, 'if (dueMinor !== seen?.minor || renewsAt', 'if (renewsAt', 'cobrancaConfirmada'],
  ['cobra sem conferir a moeda', ROTA, 'seen.currency !== currency || ', '', 'cobrancaConfirmada'],
  ['cobra sem conferir o mês', ROTA, 'seen.period_end !== sub.current_period_end || ', '', 'cobrancaConfirmada'],
  ['a cobrança lida vale para sempre', ROTA, ' || nowSec - at > CHARGE_SHOWN_FOR_S', '', 'cobrancaConfirmada'],
  ['vale um instante que ainda não chegou', ROTA, 'at > nowSec || ', '', 'cobrancaConfirmada'],
  ['cobra o valor de agora, e não o que leu', ROTA, 'dias: falta(at), diasNaDescida: falta(espera.desde ?? at)', 'dias: falta(nowSec), diasNaDescida: falta(espera.desde ?? nowSec)', 'cobrancaConfirmada'],
  ['a chave do pedido volta a ser por minuto', BUSINESS, '${amountMinor}:${at}`', '${amountMinor}:${Math.floor(at / 120)}`', 'cobrancaConfirmada'],
  ['os cartões e os planos não dizem de onde a pessoa sai', TEXTOS, '{ ref: state.ref, from: state.tier, credits, charge, resume }', '{ ref: state.ref, credits, charge, resume }', 'telas'],
  ['a tela de cancelar não diz de onde a pessoa sai', CANCELAR, ' from: info.tier ?? undefined,', '', 'telas'],
  ['a pergunta do Business já pago fala em cobrar', TEXTOS, 'ui(preview.alreadyPaid ? PLAN_SWITCH_COPY.finish : PLAN_SWITCH_COPY.upgrade)', 'ui(PLAN_SWITCH_COPY.upgrade)', 'telas'],
  ['o aviso oferece uma troca de zero créditos', DEGRAU, "  if (creditsToday <= 0) return { kind: 'already_given', from, to, topup: input.topupAllowed }\n", '', 'frases'],
  ['o aviso oferece sem saber o número', DEGRAU, 'creditsToday === null || !Number.isFinite(creditsToday) || ', 'creditsToday === null || ', 'frases'],
  ['a tela do aviso calcula sozinha', AVISO, 'setPreview(asked?.ok ? asked : null)', "setPreview({ direction: 'upgrade', creditsToday: 110 })", 'telas'],
  ['o aviso não lê de novo', AVISO, '    if (planSwitchNeedsRefresh(result.error)) setReads((n) => n + 1)\n', '', 'telas'],
  ['o aviso não diz que já entraram', AVISO, "          {offer.kind === 'already_given' && (", '          {false && (', 'telas'],
  ['os cartões não guardam a troca por terminar', CARTOES, "    setUnfinishedSwitch(result.status === 'error' ? result.unfinished : null)\n", '', 'telas'],
  ['os cartões não leem de novo', CARTOES, '    if (planSwitchNeedsRefresh(result.error)) setPlanSwitch(await fetchPlanSwitchState())\n  }', '  }', 'telas'],
  ['os planos não guardam a troca por terminar', PLANOS, "    setUnfinishedSwitch(result.status === 'error' ? result.unfinished : null)\n", '', 'telas'],
  ['os planos não leem de novo', PLANOS, '    if (planSwitchNeedsRefresh(result.error)) setPlanSwitch(await fetchPlanSwitchState())\n  }', '  }', 'telas'],
  ['a tela de cancelar não manda a assinatura', CANCELAR, 'subscription_ref: info.subscriptionRef ?? undefined, ', '', 'telas'],
  ['a tela de cancelar pede outra troca para terminar', CANCELAR, 'resume: unfinished || undefined', 'resume: undefined', 'telas'],
  ['a tela de cancelar não lê de novo', CANCELAR, '        if (now?.ok) setInfo(now as SaveInfo)\n', '', 'telas'],
  ['as telas não mandam a cobrança que mostraram', TEXTOS, 'charge: confirmed.charge, ', '', 'telas'],
  ['as telas não mandam os créditos que mostraram', TEXTOS, 'credits: confirmed.credits ?? undefined, ', '', 'telas'],
  ['as telas não mandam a assinatura que mostram', TEXTOS, 'subscription_ref: confirmed.ref ?? undefined, from', 'from', 'telas'],
  ['o mesmo botão pergunta de novo para terminar', TEXTOS, 'const resume = input.unfinished === tier', 'const resume = (false as boolean) && input.unfinished === tier', 'telas'],
  ['o aviso esquece a troca por terminar', AVISO, '    setUnfinished(result.unfinished)\n', '', 'telas'],
  ['o aviso não diz quanto a pessoa paga hoje', AVISO, 'up?.chargedNowMinor ?? 0', '0', 'telas'],
  ['o aviso diz a mensalidade em dólar a quem paga em reais', AVISO, 'price: up ? switchMoneyLabel(up.currency, up.monthlyMinor) : price', 'price', 'telas'],
  ['a pergunta não soma o saldo que a pessoa já tem', TEXTOS, 'creditsTotal: credits + Number(data.credits_now ?? 0)', 'creditsTotal: credits', 'telas'],
  ['a descida é agendada para um dia que a pessoa não leu', ROTA, '  if (input.seenDate !== null && input.seenDate !== effectiveAt)', '  if (false as boolean)', 'business'],
  ['a tela não manda o dia da descida', TEXTOS, ', effective_at: pv.preview.effectiveAt ?? undefined }', ' }', 'telas'],
  ['a tela de cancelar não manda o dia da descida', CANCELAR, " effective_at: (info.downgrade.timing === 'period_end' && info.periodEnd) || undefined,", '', 'telas'],
  ['a pergunta do Business sai em inglês para todos', TEXTOS, 'businessSwitchConfirmText(pv.preview, input.planName, input.ui)', 'businessSwitchConfirmText(pv.preview, input.planName)', 'frases'],
  ['a data sai sempre em inglês', TEXTOS, "(typeof document !== 'undefined' && document.documentElement?.lang) || 'en-US'", "'en-US'", 'frases'],
  ['a pergunta que cobra sai em inglês para todos', TEXTOS, 'if (credits?.upgrade) return businessSwitchConfirmText(credits.upgrade, planName, ui)', 'if (credits?.upgrade) return businessSwitchConfirmText(credits.upgrade, planName)', 'frases'],
]
const [soCena, semContra] = process.argv.slice(2), rodar = Object.keys(cenas).filter((c) => !soCena || c === soCena); assert.ok(rodar.length, 'cena que não existe')
for (const nome of rodar) { try { await cenas[nome]() } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } }
let vivas = 0, acusadas = 0; const calada = console.error
const [qual, de] = /^\d\/\d$/.test(semContra ?? '') ? semContra.split('/').map(Number) : [1, 1]
if (semContra !== '0') for (const c of contraprovas.filter((c) => rodar.includes(c[4])).filter((_, i) => i % de === qual - 1)) { console.error = () => {}; try { await cenas[c[4]](c); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { if (/sem âncora única/.test(e.message)) throw e; acusadas++; if (process.env.VER_CONTRAPROVAS) console.log(`· ${c[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 170)}`) } console.error = calada }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`); void registro; void MIN
console.log(`troca que sobe e desce: ${rodar.length} cenas certas, ${acusadas} contraprovas acusadas`)
process.exit(0)

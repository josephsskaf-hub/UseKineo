// TROCA-DE-PLANO-SALDO-2612 — trocar de plano soma a diferença de crédito sobre o saldo de agora, uma vez só, e a conta fica no plano que a Stripe tem. Roda a rota de verdade
// (app/api/stripe/change-plan) com a Stripe e o banco de mentira: um filme cobrado ou devolvido enquanto a Stripe responde não se perde; duas abas pedindo planos diferentes não se cruzam; e uma troca
// que parou entre a Stripe e a conta termina no clique seguinte, sem nova cobrança. Sem rede. Cada contraprova estraga uma linha e tem de acusar.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const ROTA = 'app/api/stripe/change-plan/route.ts', LIDO = 'lib/payments/sobreOLido.ts', RESERVA = 'lib/billing/reservaDaTroca2612.ts', TEXTOS = 'lib/growth/planSwitch.ts', CANCELAR = 'app/api/stripe/cancel-save/route.ts', U = 'u1', copia = (x) => JSON.parse(JSON.stringify(x)), MIN = 60_000

/** Um mundo: a conta, a Stripe (que aplica o pedido e chama `naStripe` antes de responder) e o banco (que chama `aoLer` e `aoGravar`). `hora` = o relógio, em ms, que só anda quando a cena manda. */
function mundo({ conta = {}, trial = false, naStripe = () => {}, aoLer = () => {}, aoGravar = () => {}, aoReservar = () => null, aoSoltar = () => null, assinatura = {}, troca } = {}) {
  const perfil = { id: U, plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_1', paypal_subscription_id: null, video_credits: 60, credit_rule: null, ...conta }, eventos = [], pedidos = [], reservas = [], caminho = []
  let leituras = 0, gravacoes = 0; const hora = { agora: Date.parse('2026-12-26T21:00:00Z') }
  class Relogio extends Date { constructor(...a) { if (a.length) super(...a); else super(hora.agora) } static now() { return hora.agora } }
  const tabelaDeReservas = () => { let op = null, linha = null; const filtros = [], b = { insert: (l) => { op = 'insert'; linha = copia(l); return b }, delete: () => { op = 'delete'; return b }, eq: (k, v) => { filtros.push((l) => l[k] === v); return b }, lt: (k, v) => { filtros.push((l) => l[k] < v); return b },
    then: (ok, ruim) => Promise.resolve().then(() => {
      if (op === 'insert') { const erro = aoReservar(); if (erro) return { error: erro }; if (reservas.some((l) => l.id === linha.id)) return { error: { code: '23505', message: 'duplicate key' } }; reservas.push(linha); caminho.push('reserva'); return { error: null } }
      const erro = aoSoltar(); if (erro) return { error: erro }; for (let i = reservas.length - 1; i >= 0; i--) if (filtros.every((f) => f(reservas[i]))) { reservas.splice(i, 1); caminho.push('solta') } return { error: null }
    }).then(ok, ruim) }; return b }
  const db = { from: (t) => { if (t === 'stripe_events') return tabelaDeReservas(); assert.equal(t, 'profiles'); let patch = null; const filtros = [], b = { select: () => b, update: (p) => { patch = p; return b }, eq: (k, v) => { filtros.push([k, v]); return b }, is: (k, v) => { filtros.push([k, v]); return b },
    maybeSingle: async () => {
      if (!patch) { const erro = aoLer(++leituras, perfil); return erro ? { data: null, error: erro } : { data: copia(perfil), error: null } }
      const erro = aoGravar(++gravacoes, perfil, patch); if (erro) return { data: null, error: erro }
      if (!filtros.every(([k, v]) => (perfil[k] ?? null) === (v ?? null))) return { data: null, error: null }
      Object.assign(perfil, copia(patch)); caminho.push('conta ' + patch.plan); return { data: { id: U }, error: null }
    } }; return b } }
  const sub = { id: 'sub_1', status: trial ? 'trialing' : 'active', schedule: null, metadata: { supabase_user_id: U, tier: String(perfil.plan).replace(/_trial$/, ''), outra: 'fica' }, items: { data: [{ id: 'si_1', price: { recurring: { interval: 'month' } } }] }, ...assinatura }
  const stripe = { subscriptions: { retrieve: async () => { caminho.push('lê a Stripe'); return copia(sub) }, update: async (id, p) => { pedidos.push(copia({ id, ...p })); sub.metadata = copia(p.metadata); caminho.push('Stripe ' + p.metadata.tier); await naStripe(perfil, pedidos.length, p.metadata.tier) } }, products: { search: async () => ({ data: [{ id: 'prod' }] }) }, subscriptionSchedules: {}, invoices: { createPreview: async () => ({ amount_due: 100 }) } }
  const source = (a, t) => { if (!troca || troca[1] !== a) return t; assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única`); return t.replace(troca[2], () => troca[3]) }
  const L = createOfflineLoader({ source, globals: { Date: Relogio, setTimeout: (f) => setTimeout(f, 0) }, env: { NEXT_PUBLIC_SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y' }, mocks: { 'next/server': { NextResponse: { json: (body, i) => ({ status: i?.status ?? 200, body }) } }, '@supabase/supabase-js': { createClient: () => db },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: U } } }) }, from: db.from }) }, '@/lib/stripe': { stripe }, '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(copia(e)) } } } })
  const R = L(ROTA); return { perfil, eventos, pedidos, reservas, caminho, sub, hora, R, L, C: L('lib/checkoutPricing.ts').TIER_CREDITS, clica: async (tier, mais = {}) => copia(await R.POST({ json: async () => ({ tier, ...mais }) })), fim: () => [perfil.plan, perfil.video_credits, sub.metadata.tier] }
}
const registro = (m) => { const e = m.eventos.at(-1); return [e.name, e.metadata.ok, e.metadata.from, e.metadata.to, e.metadata.credits_before, e.metadata.credits_delta, e.metadata.profile_updated] }
/** Uma porta que abre quando a cena manda. */
const porta = () => { let abre; const p = new Promise((r) => { abre = r }); return { p, abre } }, respira = () => new Promise((r) => setTimeout(r, 5))

const cenas = {
  // sem ninguém no meio: o pedido à Stripe, o saldo, a resposta e o registro de sempre, e a ordem de tudo
  sempre: async (troca) => {
    const m = mundo({ troca }), C = m.C, r = await m.clica('basic'), soma = C.basic - C.starter; assert.ok(soma > 0)
    assert.deepEqual([r.status, r.body], [200, { ok: true, tier: 'basic', plan: 'basic', credits: 60 + soma, trialing: false }]); assert.deepEqual(m.fim(), ['basic', 60 + soma, 'basic']); assert.deepEqual(registro(m), ['plan_changed', true, 'starter', 'basic', 60, soma, true]); assert.equal(m.eventos.length, 1)
    assert.equal(m.pedidos.length, 1); const { metadata, ...p } = m.pedidos[0]; assert.deepEqual(p, { id: 'sub_1', items: [{ id: 'si_1', price_data: { currency: 'usd', product: 'prod', unit_amount: m.L('lib/checkoutPricing.ts').TIER_PRICES.basic.usd, recurring: { interval: 'month' } }, quantity: 1 }], proration_behavior: 'create_prorations' })
    assert.deepEqual([metadata.tier, metadata.plan_credits, metadata.outra, metadata.plan_changed_from], ['basic', String(C.basic), 'fica', 'starter'])
    assert.deepEqual([m.caminho, m.reservas], [['reserva', 'lê a Stripe', 'Stripe basic', 'conta basic', 'solta'], []], 'a reserva vem antes da Stripe e sai depois da conta')
    // descer não tira crédito, e no teste não entra nenhum
    const d = mundo({ troca, conta: { plan: 'pro', video_credits: 77 } }); assert.equal((await d.clica('starter')).body.credits, 77); assert.deepEqual(d.fim(), ['starter', 77, 'starter']); assert.equal(registro(d)[5], 0)
    const t = mundo({ troca, trial: true, conta: { plan: 'basic_trial', video_credits: 80 } }), rt = await t.clica('pro'); assert.deepEqual([rt.body.plan, rt.body.credits, t.fim()], ['pro_trial', 80, ['pro_trial', 80, 'pro']]); assert.equal(t.pedidos[0].proration_behavior, 'none')
    // conta com o saldo vazio no banco
    const v = mundo({ troca, conta: { video_credits: null } }); await v.clica('basic'); assert.deepEqual(v.fim(), ['basic', soma, 'basic'])
    // o que o perfil recusa sozinho não reserva nem chega à Stripe; a recusa que depende da Stripe solta a reserva
    for (const [conta, tier, erro, caminho] of [[{}, 'starter', 'same_plan', []], [{ stripe_subscription_id: null }, 'basic', 'no_subscription', []], [{ stripe_subscription_id: null, paypal_subscription_id: 'p' }, 'basic', 'paypal_subscription', []], [{}, 'basic', 'subscription_not_active', ['reserva', 'lê a Stripe', 'solta']], [{}, 'basic', 'not_owner', ['reserva', 'lê a Stripe', 'solta']], [{}, 'basic', 'annual_needs_support', ['reserva', 'lê a Stripe', 'solta']]]) {
      const o = mundo({ troca, conta, assinatura: { subscription_not_active: { status: 'past_due' }, not_owner: { metadata: { supabase_user_id: 'outra', tier: 'starter' } }, annual_needs_support: { items: { data: [{ id: 'si_1', price: { recurring: { interval: 'year' } } }] } } }[erro] ?? {} }), x = await o.clica(tier); assert.equal(x.body.error, erro); assert.deepEqual([o.caminho, o.reservas], [caminho, []], erro)
    }
    // a Stripe recusou: nada mudou, a resposta diz isso, e a reserva sai
    const s = mundo({ troca, naStripe: () => { s.sub.metadata.tier = 'starter'; throw new Error('cartão') } }), rs = await s.clica('basic'); assert.deepEqual([rs.status, rs.body.error, s.reservas], [502, 'stripe_update_failed', []]); assert.deepEqual(s.fim(), ['starter', 60, 'starter'])
  },
  // um filme cobrado ou devolvido enquanto a Stripe responde: 60, menos 15, mais a diferença
  noMeio: async (troca) => {
    for (const delta of [-15, 35]) {
      const m = mundo({ troca, naStripe: (p) => { p.video_credits += delta } }), soma = m.C.basic - m.C.starter, r = await m.clica('basic')
      assert.deepEqual([m.fim(), r.body.credits], [['basic', 60 + delta + soma, 'basic'], 60 + delta + soma], `na Stripe ${delta}`); assert.deepEqual(registro(m).slice(4), [60 + delta, soma, true])
      // e entre a leitura e a gravação
      const g = mundo({ troca, aoGravar: (vez, p) => { if (vez === 1) p.video_credits += delta } }); assert.equal((await g.clica('basic')).body.credits, 60 + delta + soma); assert.deepEqual(g.fim(), ['basic', 60 + delta + soma, 'basic'], `na gravação ${delta}`)
    }
    const d = mundo({ troca, conta: { plan: 'pro' }, naStripe: (p) => { p.video_credits -= 15 } }); assert.equal((await d.clica('starter')).body.credits, 45); assert.deepEqual(d.fim(), ['starter', 45, 'starter'], 'descer com um débito no meio')
  },
  // duas abas saindo do mesmo plano. A Stripe recebe uma troca por vez: a outra é recusada sem chegar a ela, e a conta e a Stripe terminam no mesmo plano, com a diferença uma vez
  duasAbas: async (troca) => {
    for (const [a, b] of [['pro', 'starter'], ['starter', 'pro'], ['pro', 'pro']]) {
      const volta = porta(), m = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: (_p, n) => (n === 1 ? volta.p : null) }), nome = a + ' e ' + b, ganhou = Math.max(0, m.C[a] - m.C.basic)
      const primeira = m.clica(a); await respira(); const segunda = await m.clica(b); assert.deepEqual([segunda.status, segunda.body, m.pedidos.length], [409, { error: 'switch_in_progress' }, 1], nome); volta.abre(); assert.equal((await primeira).status, 200)
      assert.deepEqual([m.fim(), m.reservas], [[a, 150 + ganhou, a], []], nome); assert.deepEqual(m.eventos.map((e) => [e.metadata.to, e.metadata.credits_delta]), [[a, ganhou]])
      // e depois dela a segunda aba pode: parte do plano em que a conta está
      const depois = await m.clica(b); if (a === b) assert.equal(depois.body.error, 'same_plan'); else assert.deepEqual([depois.status, m.fim()], [200, [b, 150 + ganhou + Math.max(0, m.C[b] - m.C[a]), b]], nome + ', depois')
    }
    // a segunda aba leu a conta antes, e a primeira terminou inteira entre a leitura e a reserva: o perfil é lido de novo
    const m = mundo({ troca, conta: { plan: 'basic', video_credits: 150 } }); let entrou = false; const antes = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoReservar: () => { if (!entrou) { entrou = true; Object.assign(antes.perfil, { plan: 'pro', video_credits: 320 }); antes.sub.metadata = { ...antes.sub.metadata, tier: 'pro', plan_changed_from: 'basic' } } return null } })
    assert.deepEqual((await antes.clica('pro')).body, { error: 'same_plan', tier: 'pro' }); assert.deepEqual([antes.fim(), antes.pedidos.length, antes.reservas], [['pro', 320, 'pro'], 0, []]); void m
    // de ou para o Business é a mesma reserva: enquanto uma troca corre, nada chega à Stripe; a prévia, que só lê, não reserva
    const w = porta(), n = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: (_p, n) => (n === 1 ? w.p : null) }), p1 = n.clica('pro'); await respira(); assert.deepEqual((await n.clica('business')).body, { error: 'switch_in_progress' }); w.abre(); await p1; assert.deepEqual(n.fim(), ['pro', 320, 'pro'])
    const v = mundo({ troca, conta: { plan: 'basic' } }); await v.clica('business', { preview: true }).catch(() => null); assert.ok(!v.caminho.includes('reserva'), 'a prévia não reserva')
  },
  // a Stripe trocou e a conta não gravou (banco fora, conta que não para de mudar, servidor caído no meio): a resposta não é de sucesso, e o clique seguinte termina sem pedir nada de novo à Stripe
  parou: async (troca) => {
    const fora = { message: 'timeout' }, tentos = (n) => { let k = 0; return () => (k++ < n ? fora : null) }
    for (const [nome, o] of Object.entries({ 'sem gravar': { aoGravar: tentos(5) }, 'sem ler': { aoLer: (vez) => (vez > 2 && vez <= 7 ? fora : null) }, 'não para de mudar': { aoGravar: (vez, p) => { if (vez <= 5) p.video_credits += 1 } } })) {
      const m = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, ...o }), r = await m.clica('pro'), saldo = m.perfil.video_credits; assert.deepEqual([r.status, r.body], [503, { error: 'account_update_pending', tier: 'pro' }], nome); assert.deepEqual([m.fim(), m.reservas], [['basic', saldo, 'pro'], []], nome)
      assert.deepEqual([registro(m)[1], registro(m)[5], registro(m)[6], m.eventos.at(-1).metadata.stripe_updated], [false, 0, false, true], nome); const texto = m.L(TEXTOS).planSwitchErrorText('account_update_pending'); assert.match(texto, /was switched.*Press the same button again.*not be charged twice/); assert.doesNotMatch(texto, /Nothing was changed/)
      // o mesmo clique de novo: a Stripe já está lá
      const s = await m.clica('pro'); assert.deepEqual([s.status, s.body, m.pedidos.length], [200, { ok: true, tier: 'pro', plan: 'pro', credits: saldo + 170, trialing: false }, 1], nome); assert.deepEqual(m.fim(), ['pro', saldo + 170, 'pro']); assert.deepEqual([...registro(m), m.eventos.at(-1).metadata.resumed], ['plan_changed', true, 'basic', 'pro', saldo, 170, true, true]); assert.equal((await m.clica('pro')).body.error, 'same_plan')
    }
    // a outra tela que troca de plano usa o mesmo texto, que está em todas as línguas do menu
    { const texto = mundo({ troca }).L(TEXTOS).planSwitchErrorText('account_update_pending'), linguas = JSON.parse(fs.readFileSync('lib/ui/refinementCopy.json', 'utf8')); assert.match(fs.readFileSync('components/billing/CancelSaveFlow.tsx', 'utf8'), /data\?\.error === 'account_update_pending'\s+\? planSwitchErrorText\(data\.error\)/); for (const [l, frases] of Object.entries(linguas)) assert.ok(frases[texto] && (l === 'en' || frases[texto] !== texto), l); assert.ok(fs.readFileSync('lib/ui/interface/he.ts', 'utf8').includes(`'${texto}': '`)) }
    // o clique seguinte é em outro plano: a conta primeiro alcança a Stripe, com a diferença que foi paga, e só então troca
    const m = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoGravar: tentos(5) }); await m.clica('pro'); const r = await m.clica('starter'); assert.deepEqual([r.status, m.fim(), m.pedidos.map((p) => [p.metadata.plan_changed_from, p.metadata.tier])], [200, ['starter', 320, 'starter'], [['basic', 'pro'], ['pro', 'starter']]]); assert.deepEqual(m.eventos.map((e) => [e.metadata.ok, e.metadata.to, e.metadata.credits_delta]), [[false, 'pro', 0], [true, 'pro', 170], [true, 'starter', 0]])
    // uma troca para baixo que parou também termina, sem crédito; no teste, também
    const d = mundo({ troca, conta: { plan: 'pro', video_credits: 90 }, aoGravar: tentos(5) }); await d.clica('starter'); assert.equal((await d.clica('starter')).status, 200); assert.deepEqual([d.fim(), d.pedidos.length], [['starter', 90, 'starter'], 1])
    const t = mundo({ troca, trial: true, conta: { plan: 'starter_trial', video_credits: 80 }, aoGravar: tentos(5) }); await t.clica('pro'); assert.deepEqual([(await t.clica('pro')).body, t.pedidos.length], [{ ok: true, tier: 'pro', plan: 'pro_trial', credits: 80, trialing: true }, 1])
    // e continua sem dar: continua sem sucesso, e nada foi somado
    const c = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoGravar: () => fora }); await c.clica('pro'); assert.deepEqual((await c.clica('starter')).body, { error: 'account_update_pending', tier: 'pro' }); assert.deepEqual([c.fim(), c.pedidos.length, c.reservas], [['basic', 150, 'pro'], 1, []])
    // a conta gravou e só a resposta se perdeu: é sucesso, uma vez, mesmo com um filme cobrado depois
    const g = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoGravar: (vez, p, patch) => { if (vez !== 1) return null; Object.assign(p, copia(patch)); p.video_credits -= 10; return fora } }), rg = await g.clica('pro'); assert.deepEqual([rg.body.credits, g.fim(), registro(g).slice(4)], [310, ['pro', 310, 'pro'], [140, 170, true]])
    // a resposta da Stripe se perdeu depois de ela trocar: o clique seguinte termina
    const s = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: () => { throw new Error('socket hang up') } }); assert.equal((await s.clica('pro')).body.error, 'stripe_update_failed'); assert.deepEqual([(await s.clica('pro')).status, s.fim(), s.pedidos.length], [200, ['pro', 320, 'pro'], 1])
    // plano diferente do da Stripe que não veio de uma troca nossa: ninguém mexe, a troca parte do plano da conta
    for (const metadata of [{ supabase_user_id: U, tier: 'pro' }, { supabase_user_id: U, tier: 'pro', plan_changed_from: 'starter' }, { supabase_user_id: U, plan_changed_from: 'basic' }, { supabase_user_id: U, tier: 'business', plan_changed_from: 'basic' }]) { const x = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, assinatura: { metadata } }); assert.equal((await x.clica('starter')).status, 200); assert.deepEqual([x.fim(), x.eventos.length], [['starter', 150, 'starter'], 1], JSON.stringify(metadata)) }
  },
  // a reserva de quem caiu no meio vence, e mesmo que ele ainda esteja vivo e responda por último, a conta fica no plano da Stripe com a diferença uma vez só
  reserva: async (troca) => {
    const R = mundo({ troca }).L(RESERVA); assert.ok(R.RESERVA_DA_TROCA_MS >= 2 * mundo({ troca }).R.maxDuration * 1000, 'a reserva dura mais que a rota')
    const volta = porta(), m = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: (_p, n) => (n === 1 ? volta.p : null) }), atrasada = m.clica('pro'); await respira()
    m.hora.agora += R.RESERVA_DA_TROCA_MS; assert.equal((await m.clica('starter')).status, 409, 'no último instante ela ainda vale'); m.hora.agora += 1
    assert.equal((await m.clica('starter')).status, 200); assert.deepEqual(m.fim(), ['starter', 320, 'starter'], 'terminou a parada e trocou'); m.reservas.push({ id: 'plan_switch:sub_1', received_at: new Date(m.hora.agora).toISOString() }) // e já há uma terceira troca em curso
    volta.abre(); assert.deepEqual([(await atrasada).status, m.fim()], [503, ['starter', 320, 'starter']], 'o retorno invertido não soma e não muda o plano'); assert.equal(m.reservas.length, 1, 'a atrasada não solta a reserva de outra troca')
    // sem reservar, nada é pedido à Stripe; sem soltar, a troca vale e a reserva vence sozinha
    const f = mundo({ troca, aoReservar: () => ({ code: '57014', message: 'timeout' }) }), rf = await f.clica('basic'); assert.deepEqual([rf.status, rf.body, f.caminho], [503, { error: 'try_again' }, []]); const l = mundo({ troca, aoLer: (vez) => (vez === 2 ? { message: 'timeout' } : null) }); assert.deepEqual([(await l.clica('basic')).status, l.pedidos.length, l.reservas], [503, 0, []])
    let presa = true; const s = mundo({ troca, aoSoltar: () => (presa ? { message: 'timeout' } : null) }); assert.equal((await s.clica('basic')).status, 200); assert.equal(s.reservas.length, 1); presa = false; assert.equal((await s.clica('pro')).status, 409); s.hora.agora += R.RESERVA_DA_TROCA_MS + 1; assert.equal((await s.clica('pro')).status, 200); assert.deepEqual([s.fim(), s.reservas], [['pro', 60 + s.C.pro - s.C.starter, 'pro'], []])
    // cada assinatura tem a sua
    let ids = []; const o = mundo({ troca, naStripe: () => { ids = o.reservas.map((l) => l.id) } }); o.reservas.push({ id: 'plan_switch:sub_2', received_at: new Date(o.hora.agora).toISOString() }); assert.equal((await o.clica('basic')).status, 200); assert.deepEqual([ids, o.reservas.map((l) => l.id)], [['plan_switch:sub_2', 'plan_switch:sub_1'], ['plan_switch:sub_2']])
  },
  // a conta mudou de assinatura no meio: nada é somado, a resposta não é de sucesso, e o registro diz que o perfil não mudou
  outraAssinatura: async (troca) => {
    const casos = { 'outra assinatura': [{ stripe_subscription_id: 'sub_2', plan: 'pro', video_credits: 320 }, ['pro', 320]], 'outra, com o mesmo plano': [{ stripe_subscription_id: 'sub_2' }, ['starter', 60]], 'sem assinatura': [{ stripe_subscription_id: null, plan: 'free', is_pro: false }, ['free', 60]] }
    for (const [nome, [muda, fica]] of Object.entries(casos)) { const m = mundo({ troca, naStripe: (p) => { Object.assign(p, muda) } }), r = await m.clica('basic'); assert.deepEqual([r.status, r.body.error], [503, 'account_update_pending'], nome); assert.deepEqual(m.fim().slice(0, 2), fica, nome); assert.deepEqual([registro(m)[1], registro(m)[5], registro(m)[6]], [false, 0, false], nome) }
    const a = mundo({ troca, aoLer: (vez, p) => { if (vez === 2) p.stripe_subscription_id = 'sub_2' } }); assert.deepEqual([(await a.clica('basic')).body, a.pedidos.length, a.reservas], [{ error: 'switch_in_progress' }, 0, []], 'mudou antes de a troca começar')
  },
  // KINEO-CREDITO-POR-SEGUNDO-2612 — a diferença é a da regra com que a assinatura foi vendida, na unidade da conta: também com duas abas, com a troca parada e com a conta mudando de regra no meio.
  // [a assinatura, a conta, basic → pro, starter → basic, starter → business, a cota do Starter]
  naUnidadeDaConta: async (troca) => {
    const S = { credit_rule: 'segundo' }, assinada = (marca, tier, mais = {}) => ({ metadata: { supabase_user_id: U, tier, ...marca }, collection_method: 'charge_automatically', customer: 'cus', current_period_start: 1, current_period_end: 2_000_000_000, items: { data: [{ id: 'si_1', price: { id: 'p', currency: 'usd', unit_amount: 1900, recurring: { interval: 'month' } } }] }, ...mais })
    for (const [marca, conta, proDeBasic, basicDeStarter, businessDeStarter, starter] of [[{}, {}, 170, 110, 460, 40], [S, S, 170, 90, 440, 60], [{}, S, 292, 189, 789, 69]]) {
      const nome = JSON.stringify([marca, conta]), abre = (plan, video_credits, mais = {}) => mundo({ troca, conta: { plan, video_credits, ...conta }, assinatura: assinada(marca, plan), ...mais })
      { const m = abre('starter', 7); assert.equal((await m.clica('basic')).body.credits, 7 + basicDeStarter, nome); assert.deepEqual([m.fim(), registro(m)[5], m.pedidos[0].metadata.credit_rule, m.pedidos[0].metadata.plan_credits], [['basic', 7 + basicDeStarter, 'basic'], basicDeStarter, marca.credit_rule, '150'], nome); await m.clica('starter'); assert.equal(m.pedidos[1].metadata.plan_credits, marca === S ? '60' : '40', nome) }
      // as duas abas do mesmo plano, com a resposta da primeira chegando por último e a reserva dela já vencida
      { const volta = porta(), m = abre('basic', 150, { naStripe: (_p, n) => (n === 1 ? volta.p : null) }), primeira = m.clica('pro'); await respira(); assert.equal((await m.clica('starter')).status, 409, nome); m.hora.agora += 10 * MIN; assert.equal((await m.clica('starter')).status, 200); volta.abre(); assert.equal((await primeira).status, 503); assert.deepEqual(m.fim(), ['starter', 150 + proDeBasic, 'starter'], nome + ': uma diferença só') }
      // o que as telas prometem é o que entra
      { const m = abre('starter', 7), r = await m.clica('business', { preview: true }); assert.deepEqual([r.status, r.body.credits_after_payment], [200, businessDeStarter], nome); const d = abre('business', 7), rd = await d.clica('starter', { preview: true }); assert.deepEqual([rd.status, rd.body.credits_per_month, d.pedidos.length], [200, starter, 0], nome)
        const tela = await abre('basic', 7).L(CANCELAR).GET(); assert.deepEqual([tela.status, tela.body.cheapest.creditsPerMonth], [200, starter], nome) }
    }
    // outra compra muda a conta para 'segundo' enquanto a Stripe responde, ou bem na hora de gravar: a diferença entra na unidade nova
    for (const quando of ['naStripe', 'aoGravar']) { let vez = 0; const m = mundo({ troca, conta: { plan: 'basic', video_credits: 0 }, [quando]: (a, b) => { if (vez++ === 0) Object.assign(quando === 'naStripe' ? a : b, S) } }); assert.equal((await m.clica('pro')).status, 200, quando); assert.deepEqual(m.fim(), ['pro', 292, 'pro'], quando) }
    // sem ler a regra da conta nada entra e a resposta não é de sucesso; quando ela se lê, o clique seguinte termina
    const m = mundo({ troca, conta: { plan: 'basic', video_credits: 150, credit_rule: 'outra' } }); assert.equal((await m.clica('pro')).body.error, 'account_update_pending'); assert.deepEqual(m.fim(), ['basic', 150, 'pro']); m.perfil.credit_rule = null; assert.equal((await m.clica('pro')).status, 200); assert.deepEqual([m.fim(), m.pedidos.length], [['pro', 320, 'pro'], 1])
  },
}
const contraprovas = [
  ['soma ao saldo lido antes da Stripe', ROTA, '    before = Number(agora.video_credits ?? 0)\n', '', 'noMeio'],
  ['grava sem conferir o saldo', ROTA, '...(delta > 0 ? { video_credits: agora.video_credits, credit_rule: agora.credit_rule } : {}) },', '},', 'noMeio'],
  ['a gravação não confere nada', LIDO, 'return Object.entries(lido).reduce(', 'return Object.entries({}).reduce(', 'noMeio'],
  ['duas trocas ao mesmo tempo', ROTA, "  if (reserva === 'ocupada') return NextResponse.json({ error: 'switch_in_progress' }, { status: 409 })\n", "  if (reserva === 'ocupada') return runSwitch({ ...pedido, subscriptionId, profile: profile as SwitchProfile, admin })\n", 'duasAbas'],
  ['a reserva é da conta de todo mundo', RESERVA, '`plan_switch:${assinatura}`', "'plan_switch'", 'reserva'],
  ['com a reserva na mão o perfil não é lido de novo', ROTA, 'return refusedByProfile(agora, pedido) ?? (await runSwitch({ ...pedido, subscriptionId, profile: agora, admin }))', 'return await runSwitch({ ...pedido, subscriptionId, profile: profile as SwitchProfile, admin })', 'duasAbas'],
  ['a reserva não sai no fim', ROTA, '    await reserva.solta()\n', '', 'sempre'],
  ['a reserva nunca vence', RESERVA, "    if (vez === 1) {", '    if (false as boolean) {', 'reserva'],
  ['a reserva vence na hora', RESERVA, '.lt(\'received_at\', vencida)', ".lt('received_at', '9999')", 'duasAbas'],
  ['solta a reserva de outra troca', RESERVA, ".eq('id', id).eq('received_at', feita)", ".eq('id', id)", 'reserva'],
  ['sem conseguir reservar, troca assim mesmo', ROTA, "  if (reserva === 'falhou') return NextResponse.json({ error: 'try_again' }, { status: 503 })\n", "  if (reserva === 'falhou') return runSwitch({ ...pedido, subscriptionId, profile: profile as SwitchProfile, admin })\n", 'reserva'],
  ['a prévia reserva', ROTA, '  if (wantsPreview) return runSwitch(', '  if (false as boolean) return runSwitch(', 'duasAbas'],
  ['a troca parada fica parada', ROTA, 'const parada = admin ? stoppedSwitch(sub, currentTier) : null', 'const parada = null as CheckoutTier | null', 'parou'],
  ['qualquer plano diferente vale como troca parada', ROTA, ' && sub.metadata?.plan_changed_from === currentTier ? naStripe', ' ? naStripe', 'parou'],
  ['responde sucesso sem a conta gravada', ROTA, "  if (!conta) return NextResponse.json({ error: 'account_update_pending', tier: target }, { status: 503 })\n", "  if (!conta) return NextResponse.json({ ok: true, tier: target, plan: target, credits: 0, trialing })\n", 'parou'],
  ['a que continua parada segue adiante', ROTA, "    if (!conta) return NextResponse.json({ error: 'account_update_pending', tier: parada }, { status: 503 })\n", '    if (!conta) return NextResponse.json({ ok: true })\n', 'parou'],
  ['a mesma troca vai duas vezes à Stripe', ROTA, "    if (parada === target) return NextResponse.json({ ok: true, tier: target, plan: conta.plan, credits: conta.credits, trialing: sub.status === 'trialing' })\n", '', 'parou'],
  ['a resposta perdida do banco vira erro', ROTA, 'if (tentou && agora.plan === plan', 'if (false && agora.plan === plan', 'parou'],
  ['o banco fora não é tentado de novo', ROTA, 'volta <= 5 && motivo; volta++', 'volta <= 9 && motivo; volta++', 'parou'],
  ['a mensagem diz que nada mudou', TEXTOS, "    case 'account_update_pending': return ", "    case 'outra_coisa': return ", 'parou'],
  ['grava por cima do plano que mudou', ROTA, "if (agora.plan !== profile.plan || agora.stripe_subscription_id !== input.subscriptionId) {", 'if (agora.stripe_subscription_id !== input.subscriptionId) {', 'reserva'],
  ['grava por cima de outra assinatura', ROTA, "if (agora.plan !== profile.plan || agora.stripe_subscription_id !== input.subscriptionId) {", 'if (agora.plan !== profile.plan) {', 'outraAssinatura'],
  ['começa a troca na assinatura de antes', ROTA, "    if (agora.stripe_subscription_id && agora.stripe_subscription_id !== subscriptionId) return NextResponse.json({ error: 'switch_in_progress' }, { status: 409 })\n", '', 'outraAssinatura'],
  ['descer tira crédito', ROTA, 'Math.max(0, creditosDoPlano(to, soldBy) - creditosDoPlano(from, soldBy))', 'creditosDoPlano(to, soldBy) - creditosDoPlano(from, soldBy)', 'sempre'],
  ['o teste ganha a diferença', ROTA, 'const difference = !trialing && from ?', 'const difference = from ?', 'sempre'],
  // KINEO-CREDITO-POR-SEGUNDO-2612
  ['a diferença entra sem conversão', ROTA, 'delta = creditosNaRegra(difference, soldBy, naConta)', 'delta = difference', 'naUnidadeDaConta'],
  ['a diferença sai da tabela de hoje', ROTA, 'const regra = lerRegraDoCredito(sub.metadata?.credit_rule) // KINEO-CREDITO-POR-SEGUNDO-2612 — trocar', "const regra = 'filme' as RegraDoCredito // trocar", 'naUnidadeDaConta'],
  ['grava por cima de outra regra', ROTA, 'video_credits: agora.video_credits, credit_rule: agora.credit_rule }', 'video_credits: agora.video_credits }', 'naUnidadeDaConta'],
  ['grava sem saber a regra da conta', ROTA, "    if (!naConta) { motivo = 'the credit rule of the account could not be read'; continue }\n    delta = creditosNaRegra(difference, soldBy, naConta)", "    delta = creditosNaRegra(difference, soldBy, naConta ?? 'filme')", 'naUnidadeDaConta'],
  ['a prévia da subida promete a conta da assinatura', ROTA, 'creditosNaRegra(businessUpgradeCredits(from, regra), regra, input.naConta)', 'businessUpgradeCredits(from, regra)', 'naUnidadeDaConta'],
  ['a prévia da descida promete a conta da assinatura', ROTA, 'credits_per_month: creditosNaRegra(creditosDoPlano(target, regra), regra, input.naConta)', 'credits_per_month: creditosDoPlano(target, regra)', 'naUnidadeDaConta'],
  ['a tela de cancelar promete a conta da assinatura', CANCELAR, 'creditosNaRegra(creditosDoPlano(CHEAPEST_TIER, regraDaAssinatura), regraDaAssinatura, naConta)', 'creditosDoPlano(CHEAPEST_TIER, regraDaAssinatura)', 'naUnidadeDaConta'],
  ['o registro diz que gravou sem ter gravado', ROTA, 'profile_updated: !motivo', 'profile_updated: true', 'outraAssinatura'],
]
for (const [nome, cena] of Object.entries(cenas)) { try { await cena() } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } }
let vivas = 0
for (const c of contraprovas) { try { await cenas[c[4]](c); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { if (/sem âncora única/.test(e.message)) throw e; if (process.env.VER_CONTRAPROVAS) console.log(`· ${c[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 170)}`) } }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`)
console.log(`troca de plano: ${Object.keys(cenas).length} cenas certas, ${contraprovas.length} contraprovas acusadas`)

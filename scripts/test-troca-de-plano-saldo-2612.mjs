// TROCA-DE-PLANO-SALDO-2612 — trocar de plano soma a diferença de crédito sobre o saldo de agora, uma vez só. Roda a rota de verdade (app/api/stripe/change-plan) com a Stripe e o banco
// de mentira: um filme cobrado ou devolvido enquanto a Stripe responde não se perde, e dois cliques não somam duas vezes. Sem rede. Cada contraprova estraga uma linha e tem de acusar.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const ROTA = 'app/api/stripe/change-plan/route.ts', LIDO = 'lib/payments/sobreOLido.ts', U = 'u1', copia = (x) => JSON.parse(JSON.stringify(x))

/** Um mundo: a conta, a Stripe (que chama `naStripe` enquanto responde) e o banco (que chama `aoLer` e `aoGravar`). */
function mundo({ conta = {}, trial = false, naStripe = () => {}, aoLer = () => {}, aoGravar = () => {}, troca } = {}) {
  const perfil = { id: U, plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_1', paypal_subscription_id: null, video_credits: 60, credit_rule: null, ...conta }, eventos = [], pedidos = []
  let leituras = 0, gravacoes = 0
  const db = { from: () => { let patch = null; const filtros = [], b = { select: () => b, update: (p) => { patch = p; return b }, eq: (k, v) => { filtros.push([k, v]); return b }, is: (k, v) => { filtros.push([k, v]); return b },
    maybeSingle: async () => {
      if (!patch) { const erro = aoLer(++leituras, perfil); return erro ? { data: null, error: erro } : { data: copia(perfil), error: null } }
      const erro = aoGravar(++gravacoes, perfil); if (erro) return { data: null, error: erro }
      if (!filtros.every(([k, v]) => (perfil[k] ?? null) === (v ?? null))) return { data: null, error: null }
      Object.assign(perfil, copia(patch)); return { data: { id: U }, error: null }
    } }; return b } }
  const sub = { id: 'sub_1', status: trial ? 'trialing' : 'active', schedule: null, metadata: { supabase_user_id: U, tier: 'starter', outra: 'fica' }, items: { data: [{ id: 'si_1', price: { recurring: { interval: 'month' } } }] } }
  const stripe = { subscriptions: { retrieve: async () => copia(sub), update: async (id, p) => { pedidos.push(copia({ id, ...p })); await naStripe(perfil, pedidos.length) } }, products: { search: async () => ({ data: [{ id: 'prod' }] }) }, subscriptionSchedules: {} }
  const source = (a, t) => { if (!troca || troca[1] !== a) return t; assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única`); return t.replace(troca[2], () => troca[3]) }
  const L = createOfflineLoader({ source, env: { NEXT_PUBLIC_SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y' }, mocks: { 'next/server': { NextResponse: { json: (body, i) => ({ status: i?.status ?? 200, body }) } }, '@supabase/supabase-js': { createClient: () => db },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: U } } }) }, from: db.from }) }, '@/lib/stripe': { stripe }, '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(copia(e)) } } } })
  const POST = L(ROTA).POST; return { perfil, eventos, pedidos, L, clica: async (tier) => copia(await POST({ json: async () => ({ tier }) })), fim: () => [perfil.plan, perfil.video_credits] }
}
const registro = (m) => { const e = m.eventos.at(-1); return [e.name, e.metadata.ok, e.metadata.from, e.metadata.to, e.metadata.credits_before, e.metadata.credits_delta, e.metadata.profile_updated] }

const cenas = {
  // sem ninguém no meio: o pedido à Stripe, o saldo, a resposta e o registro de sempre
  sempre: async (troca) => {
    const m = mundo({ troca }), C = m.L('lib/checkoutPricing.ts').TIER_CREDITS, r = await m.clica('basic'), soma = C.basic - C.starter; assert.ok(soma > 0)
    assert.deepEqual([r.status, r.body], [200, { ok: true, tier: 'basic', plan: 'basic', credits: 60 + soma, trialing: false }]); assert.deepEqual(m.fim(), ['basic', 60 + soma]); assert.deepEqual(registro(m), ['plan_changed', true, 'starter', 'basic', 60, soma, true])
    assert.equal(m.pedidos.length, 1); const { metadata, ...p } = m.pedidos[0]; assert.deepEqual(p, { id: 'sub_1', items: [{ id: 'si_1', price_data: { currency: 'usd', product: 'prod', unit_amount: m.L('lib/checkoutPricing.ts').TIER_PRICES.basic.usd, recurring: { interval: 'month' } }, quantity: 1 }], proration_behavior: 'create_prorations' })
    assert.deepEqual([metadata.tier, metadata.plan_credits, metadata.outra, metadata.plan_changed_from], ['basic', String(C.basic), 'fica', 'starter'])
    // descer não tira crédito, e no teste não entra nenhum
    const d = mundo({ troca, conta: { plan: 'pro', video_credits: 77 } }); assert.equal((await d.clica('starter')).body.credits, 77); assert.deepEqual(d.fim(), ['starter', 77]); assert.equal(registro(d)[5], 0)
    const t = mundo({ troca, trial: true, conta: { plan: 'basic_trial', video_credits: 80 } }), rt = await t.clica('pro'); assert.deepEqual([rt.body.plan, rt.body.credits, t.fim()], ['pro_trial', 80, ['pro_trial', 80]]); assert.equal(t.pedidos[0].proration_behavior, 'none')
    // conta com o saldo vazio no banco
    const v = mundo({ troca, conta: { video_credits: null } }); await v.clica('basic'); assert.deepEqual(v.fim(), ['basic', soma])
  },
  // um filme cobrado ou devolvido enquanto a Stripe responde: 60, menos 15, mais a diferença
  noMeio: async (troca) => {
    for (const delta of [-15, 35]) {
      const m = mundo({ troca, naStripe: (p) => { p.video_credits += delta } }), C = m.L('lib/checkoutPricing.ts').TIER_CREDITS, soma = C.basic - C.starter, r = await m.clica('basic')
      assert.deepEqual([m.fim(), r.body.credits], [['basic', 60 + delta + soma], 60 + delta + soma], `na Stripe ${delta}`); assert.deepEqual(registro(m).slice(4), [60 + delta, soma, true])
      // e entre a leitura e a gravação
      const g = mundo({ troca, aoGravar: (vez, p) => { if (vez === 1) p.video_credits += delta } }); assert.equal((await g.clica('basic')).body.credits, 60 + delta + soma); assert.deepEqual(g.fim(), ['basic', 60 + delta + soma], `na gravação ${delta}`)
    }
    const d = mundo({ troca, conta: { plan: 'pro' }, naStripe: (p) => { p.video_credits -= 15 } }); assert.equal((await d.clica('starter')).body.credits, 45); assert.deepEqual(d.fim(), ['starter', 45], 'descer com um débito no meio')
  },
  // dois cliques: o mesmo plano soma uma vez; dois planos seguidos somam a diferença até o último
  doisCliques: async (troca) => {
    let solta; const osDois = new Promise((r) => { solta = r }), espera = async (_p, n) => { if (n === 2) solta(); await osDois }
    const m = mundo({ troca, naStripe: espera }), C = m.L('lib/checkoutPricing.ts').TIER_CREDITS, rs = await Promise.all([m.clica('basic'), m.clica('basic')]); assert.deepEqual(rs.map((r) => r.status), [200, 200]); assert.deepEqual(m.fim(), ['basic', 60 + C.basic - C.starter])
    assert.deepEqual(m.eventos.map((e) => e.metadata.credits_delta).sort((a, b) => a - b), [0, C.basic - C.starter]); assert.ok(m.eventos.every((e) => e.metadata.profile_updated)); for (const r of rs) assert.equal(r.body.credits, 60 + C.basic - C.starter)
    const s = mundo({ troca, naStripe: async (_p, n) => { if (n === 1) await s.clica('basic') } }); await s.clica('pro'); assert.deepEqual(s.fim(), ['pro', 60 + C.pro - C.starter], 'subiu para um, e para o outro no meio')
    // o outro clique somou e a pessoa gastou exatamente a diferença, tudo entre a leitura e a gravação deste: o saldo é o mesmo, e o plano diz que já entrou
    const g = mundo({ troca, aoGravar: (vez, p) => { if (vez === 1) p.plan = 'basic' } }); assert.equal((await g.clica('basic')).body.credits, 60); assert.deepEqual(g.fim(), ['basic', 60]); assert.equal(registro(g)[5], 0)
  },
  // a conta mudou de assinatura no meio, não deu para ler ou gravar, ou não para de mudar: nada é somado, e o registro diz que o perfil não mudou
  semGravar: async (troca) => {
    const casos = { 'outra assinatura': { naStripe: (p) => { Object.assign(p, { stripe_subscription_id: 'sub_2', plan: 'pro', video_credits: 320 }) }, fica: ['pro', 320] }, 'sem assinatura': { naStripe: (p) => { Object.assign(p, { stripe_subscription_id: null, plan: 'free', is_pro: false }) }, fica: ['free', 60] },
      'sem ler': { aoLer: (vez) => (vez > 1 ? { message: 'timeout' } : null), fica: ['starter', 60] }, 'sem gravar': { aoGravar: () => ({ message: 'timeout' }), fica: ['starter', 60] }, 'sem a regra do crédito': { conta: { credit_rule: 'outra' }, fica: ['starter', 60] }, 'não para de mudar': { aoGravar: (_v, p) => { p.video_credits += 1 }, fica: ['starter', 65] } }
    for (const [nome, { fica, ...o }] of Object.entries(casos)) { const m = mundo({ troca, ...o }), r = await m.clica('basic'); assert.deepEqual(m.fim(), fica, nome); assert.deepEqual([registro(m)[5], registro(m)[6]], [0, false], nome); assert.equal(r.body.credits, nome === 'não para de mudar' ? 64 : fica[1], nome) }
  },
}
const contraprovas = [
  ['soma ao saldo lido antes da Stripe', ROTA, '    before = Number(agora.video_credits ?? 0)\n', '    before = input.balanceRead\n', 'noMeio'],
  ['grava sem conferir o saldo', ROTA, '...(delta > 0 ? { video_credits: agora.video_credits, credit_rule: agora.credit_rule } : {}) },', '},', 'noMeio'],
  ['a gravação não confere nada', LIDO, 'return Object.entries(lido).reduce(', 'return Object.entries({}).reduce(', 'noMeio'],
  ['a diferença sai do plano de antes, e o segundo clique soma de novo', ROTA, 'input.creditsFrom(tierOfPlan(agora.plan))', "input.creditsFrom('starter')", 'doisCliques'],
  ['grava sem conferir o plano', ROTA, '{ plan: agora.plan, stripe_subscription_id', '{ stripe_subscription_id', 'doisCliques'],
  ['grava por cima de outra assinatura', ROTA, "    if (agora.stripe_subscription_id !== input.subscriptionId) return { before, delta: 0, error: 'the account has another subscription now' }\n", '', 'semGravar'],
  ['descer tira crédito', ROTA, 'Math.max(0, creditosDoPlano(target, regra) - creditosDoPlano(from, regra))', 'creditosDoPlano(target, regra) - creditosDoPlano(from, regra)', 'sempre'],
  ['o teste ganha a diferença', ROTA, '(!trialing && from ?', '(from ?', 'sempre'],
  ['o registro diz que gravou sem ter gravado', ROTA, 'profile_updated: !profileError', 'profile_updated: true', 'semGravar'],
]
for (const [nome, cena] of Object.entries(cenas)) { try { await cena() } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } }
let vivas = 0
for (const c of contraprovas) { try { await cenas[c[4]](c); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { if (/sem âncora única/.test(e.message)) throw e; if (process.env.VER_CONTRAPROVAS) console.log(`· ${c[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 170)}`) } }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`)
console.log(`troca de plano: ${Object.keys(cenas).length} cenas certas, ${contraprovas.length} contraprovas acusadas`)

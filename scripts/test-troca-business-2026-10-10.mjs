// KINEO-TROCA-BUSINESS-2026-10-10 — guardião da troca de plano de/para o Business (US$ 84/mês, 500 créditos).
//
// Prova, EXECUTANDO os módulos pelo carregador offline da casa (scripts/test-support/offline-ts-loader.mjs) — a rota
// /api/stripe/change-plan com Stripe/Supabase de mentira, a concessão do webhook (applyBusinessUpgradeGrant) com um
// banco de mentira e o lado do cliente (lib/growth/planSwitch.ts) com um fetch de mentira — e lendo o que não roda fora
// do servidor (readFileSync: o fio do webhook, o checkout, o /pricing e o /business):
//   (1) SUBIDA (SUBIDA-MES-NOVO-2612, igual em todos os planos): a Stripe cobra hoje e o mês novo começa no dia ('none'
//       + billing_cycle_anchor 'now' + 'error_if_incomplete', chave de idempotência); cartão recusado = 402 e nada muda; a prévia
//       não troca nada. Quanto cobra e o que dá: scripts/test-subida-mes-novo-2612.mjs;
//   (2) CRÉDITOS e plano só com a fatura paga, juntos, pela função do banco grant_purchase_2612, na rota ou no aviso, uma vez
//       por troca: a decisão exige billing_reason 'subscription_update', o carimbo da subida e a fatura da hora dela;
//   (3) DESCIDA: agendada para o fim do período pago (Subscription Schedule, proration 'none'), sem crédito retirado
//       nem cobrança hoje; as trocas de sempre (Starter/Creator/Studio) seguem com a regra de antes;
//   (4) ANUAL recusado com motivo próprio (o suporte segue o caminho do anual) e teste de 7 dias recusado;
//   (5) afiliado: a fatura da subida paga comissão com o tier da assinatura viva (Business = 20%);
//   (6) TELA: quem assina vê "Switch to Business"/"Current plan" e troca com a prévia (preço e créditos); o checkout e o
//       /business deixam de mandar o assinante Stripe ao suporte;
//   (7) Business sem promoção: a subida remove todo desconto (assinatura e item) e a prévia mostra o preço cheio;
//   (8) mutantes: cada regra quebrada fica vermelha, e cada mutante prova que aplicou.
// Estilo readFileSync + transpile; nenhum import com alias @/ no guardião.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { rpcDaRegra } from './test-support/regra-no-banco-2612.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(ROOT)
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
let pass = 0
let fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m) } else { fail++; console.log('  FAIL ' + m) } }
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)))

const F = {
  LIB: 'lib/billing/trocaBusiness.ts',
  ROUTE: 'app/api/stripe/change-plan/route.ts',
  WEBHOOK: 'app/api/stripe/webhook/route.ts',
  SWITCH: 'lib/growth/planSwitch.ts',
  PCLIENT: 'app/pricing/PricingClient.tsx',
  CARDS: 'components/PricingCards.tsx',
  BLOCK: 'components/pricing/PricingBusinessBlock.tsx',
  CHECKOUT: 'app/api/stripe/checkout/route.ts',
  PAGE: 'app/business/page.tsx',
  BIZ: 'lib/businessPlan.ts',
  PRICING: 'lib/checkoutPricing.ts',
}
const src = (over, rel) => (over[rel] !== undefined ? over[rel] : read(rel))

// ── banco de mentira (o suficiente do PostgREST que a rota e a concessão usam) ──────────────────────────────────────
function makeDb(seed = {}, hooks = {}) {
  const tables = {}
  for (const [name, rows] of Object.entries(seed)) tables[name] = new Map(rows.map((r) => [r.id, clone(name === 'profiles' ? { credit_rule: null, ...r } : r)])) // KINEO-CREDITO-POR-SEGUNDO-2612 — a coluna existe no banco, vazia na conta de hoje
  const vivas = (name) => { const t = (tables[name] ??= new Map()), l = [...t.values()]; l.push = (x) => { t.set(x.id, x); return t.size }; return l }
  const rpc = rpcDaRegra(() => vivas('profiles'), () => vivas('events'), () => vivas('stripe_events'))
  return {
    tables,
    rpc: async (name, args) => hooks.rpc?.(name, args, tables) ?? rpc(name, args), // SUBIDA-MES-NOVO-2612 — o plano e os créditos entram pela função do banco
    row: (name, id) => tables[name]?.get(id) ?? null,
    from(name) {
      const t = (tables[name] ??= new Map())
      const q = { op: 'select', filters: [], lt: [], patch: null, row: null, single: false }
      const run = () => {
        if (hooks.before) { const r = hooks.before(name, q, tables); if (r) return r }
        const match = (row) => q.filters.every(([k, v]) => row[k] === v)
        if (q.op === 'insert') {
          if (t.has(q.row.id)) return { data: null, error: { code: '23505', message: 'duplicate key' } }
          t.set(q.row.id, clone(q.row))
          return { data: null, error: null }
        }
        if (q.op === 'update') {
          const hit = [...t.values()].filter(match)
          for (const r of hit) Object.assign(r, clone(q.patch))
          return { data: q.single ? (hit[0] ? { id: hit[0].id } : null) : hit.map((r) => ({ id: r.id })), error: null }
        }
        if (q.op === 'delete') { for (const [id, r] of t) if (match(r) && q.lt.every(([k, v]) => r[k] < v)) t.delete(id); return { data: null, error: null } }
        const hit = [...t.values()].filter(match)
        return { data: q.single ? (hit[0] ? clone(hit[0]) : null) : hit.map(clone), error: null }
      }
      const b = {
        select() { return b },
        insert(row) { q.op = 'insert'; q.row = row; return b },
        update(patch) { q.op = 'update'; q.patch = patch; return b },
        eq(k, v) { q.filters.push([k, v]); return b },
        is(k, v) { q.filters.push([k, v]); return b }, // TROCA-DE-PLANO-SALDO-2612 — a reserva da troca entra e sai de stripe_events
        lt(k, v) { q.lt.push([k, v]); return b },
        gte() { return b },
        delete() { q.op = 'delete'; return b },
        maybeSingle() { q.single = true; return Promise.resolve(run()) },
        then(res, rej) { return Promise.resolve(run()).then(res, rej) },
      }
      return b
    },
  }
}

// ── Stripe de mentira para a rota ───────────────────────────────────────────────────────────────────────────────────
const NOW_SEC = Math.floor(Date.now() / 1000)
const PERIOD_START = NOW_SEC - 10 * 86400
const PERIOD_END = NOW_SEC + 20 * 86400
function makeSub(o = {}) {
  return {
    id: 'sub_1', object: 'subscription', status: o.status ?? 'active', customer: 'cus_1',
    collection_method: 'charge_automatically', cancel_at_period_end: Boolean(o.canceling), schedule: o.schedule ?? null,
    discount: o.discounted ? { id: 'di_welcome', coupon: { id: 'WELCOME20' } } : null,
    discounts: o.discounted ? ['di_welcome'] : [],
    current_period_start: PERIOD_START, current_period_end: PERIOD_END,
    latest_invoice: { id: 'in_1', status: 'paid', billing_reason: 'subscription_create', lines: { data: [{ type: 'subscription', proration: false, amount: o.amount ?? 900, discount_amounts: [], period: { start: PERIOD_START, end: PERIOD_END }, price: { unit_amount: o.amount ?? 900, product: 'prod_plano' } }] } },
    metadata: { supabase_user_id: 'u1', tier: o.tier ?? 'starter', affiliate_system: 'kineo' },
    items: { data: [{ id: 'si_1', quantity: 1, discounts: o.discounted ? ['di_item'] : [], price: { id: 'price_cur', currency: o.currency ?? 'usd', unit_amount: o.amount ?? 900, recurring: { interval: o.interval ?? 'month' } } }] },
  }
}
function makeStripe(sub, o = {}) {
  const calls = []
  return {
    calls,
    subscriptions: {
      async retrieve(id) { calls.push({ op: 'subscriptions.retrieve', id }); return clone(sub) },
      async update(id, params, opts) {
        calls.push({ op: 'subscriptions.update', id, params: clone(params), idempotencyKey: opts?.idempotencyKey ?? null })
        if (o.cardError) throw Object.assign(new Error('Your card was declined.'), { type: 'StripeCardError', code: 'card_declined' })
        return { ...clone(sub), metadata: params.metadata ?? sub.metadata, latest_invoice: { id: 'in_up', status: 'paid', amount_paid: 3700, currency: 'usd', created: NOW_SEC, billing_reason: 'subscription_update' } }
      },
    },
    products: {
      async search(params) { calls.push({ op: 'products.search', params: clone(params) }); return { data: [{ id: 'prod_house' }] } },
      async create(params) { calls.push({ op: 'products.create', params: clone(params) }); return { id: 'prod_new' } },
      async retrieve(id) { return { id, active: true } },
    },
    invoices: {
      async createPreview(params) { calls.push({ op: 'invoices.createPreview', params: clone(params) }); return { amount_due: 3700, total: 3700, lines: { data: [{ type: 'invoiceitem', proration: false, amount: -400, period: { start: NOW_SEC, end: NOW_SEC }, price: null }, { type: 'subscription', proration: false, amount: 4100, period: { start: NOW_SEC, end: NOW_SEC + 30 * 86400 } }] } } },
    },
    invoiceItems: { async list(params) { calls.push({ op: 'invoiceItems.list', params: clone(params) }); return { data: [] } } },
    subscriptionSchedules: {
      async create(params, opts) {
        calls.push({ op: 'schedules.create', params: clone(params), idempotencyKey: opts?.idempotencyKey ?? null })
        return { id: 'sub_sched_1', status: 'active', metadata: {}, phases: [{ start_date: PERIOD_START, end_date: PERIOD_END, items: [{ price: 'price_cur', quantity: 1 }] }] }
      },
      async update(id, params) {
        calls.push({ op: 'schedules.update', id, params: clone(params) })
        if (o.scheduleUpdateFails) throw Object.assign(new Error('bad phases'), { type: 'StripeInvalidRequestError' })
        return { id }
      },
      async release(id) { calls.push({ op: 'schedules.release', id }); return { id, status: 'released' } },
      async retrieve(id) {
        calls.push({ op: 'schedules.retrieve', id })
        return {
          id, status: 'active', metadata: o.foreignSchedule ? {} : { kineo_source: 'change-plan' },
          current_phase: { start_date: PERIOD_START, end_date: PERIOD_END },
          phases: [{ start_date: PERIOD_START, end_date: PERIOD_END, items: [{ price: 'price_cur', quantity: 1 }] }, { start_date: PERIOD_END, end_date: PERIOD_END + 30 * 86400, items: [{ price: 'price_old_target', quantity: 1 }] }],
        }
      },
    },
  }
}

/** Roda a rota com um mundo de mentira. Devolve resposta, chamadas à Stripe, perfil depois e eventos. */
async function runRoute(over, o) {
  const profile = { id: 'u1', plan: o.plan, is_pro: true, stripe_subscription_id: 'sub_1', stripe_customer_id: 'cus_1', paypal_subscription_id: null, video_credits: o.credits }
  const db = makeDb({ profiles: [profile] })
  const stripe = makeStripe(makeSub(o.sub ?? {}), o.stripe ?? {})
  const events = []
  const load = createOfflineLoader({
    mocks: {
      'next/server': { NextResponse: { json: (body, init) => ({ status: init?.status ?? 200, body }) } },
      '@supabase/supabase-js': { createClient: () => db },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) }, from: (t) => db.from(t) }) },
      '@/lib/stripe': { stripe },
      '@/lib/serverEvents': { writeServerEvent: async (e) => { events.push(clone(e)) } },
    },
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://fake.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'svc' },
    source: (rel, text) => (over[rel] !== undefined ? over[rel] : text),
  })
  const route = load('@/' + F.ROUTE)
  const res = o.method === 'GET'
    ? await route.GET()
    : await route.POST({ json: async () => ((o.body.tier === 'business' || o.sobe) && !o.body.preview ? { charge: { minor: 3700, currency: o.sub?.currency ?? 'usd', period_end: PERIOD_END, at: NOW_SEC, balance: o.credits, renews: new Date((NOW_SEC + 30 * 86400) * 1000).toISOString().slice(0, 10) }, ...o.body } : o.body) }) // TROCA-SOBE-E-DESCE-2612 — a tela devolve a cobrança que a prévia mostrou
  return { res, calls: stripe.calls, profile: db.row('profiles', 'u1'), events }
}
const callsOf = (calls, op) => calls.filter((c) => c.op === op)

// ── concessão do webhook com banco de mentira ────────────────────────────────────────────────────────────────────────
function grantInput(decision) {
  return { userId: 'u1', subscription: { id: 'sub_1', customer: 'cus_1', metadata: { tier: 'business' } }, upgrade: decision.upgrade, invoice: { id: 'in_up', amount_paid: 3700, currency: 'usd' }, path: '/api/stripe/webhook' }
}

/** Todas as checagens; devolve os rótulos que falharam (o caminho real exige lista vazia). */
async function runChecks(over = {}, verbose = false) {
  const failed = []
  const check = (c, m) => { if (verbose) ok(c, m); if (!c) failed.push(m) }
  let L, P, S
  try {
    const load = createOfflineLoader({ mocks: { '@/lib/stripe': { stripe: {} } }, source: (rel, text) => (over[rel] !== undefined ? over[rel] : text) })
    L = load('@/' + F.LIB); P = load('@/' + F.PRICING)
  } catch (e) {
    check(false, 'carregar lib/billing/trocaBusiness.ts: ' + (e && e.message))
    return failed
  }

  // (1)(2)(3) a regra, executada
  check(L.BUSINESS_UPGRADE_PRORATION === 'none', '(1) subida: a Stripe não faz rateio (o desconto é uma linha nossa)')
  check(L.BUSINESS_UPGRADE_PAYMENT_BEHAVIOR === 'error_if_incomplete', '(1) subida: cartão recusado = a Stripe não aplica (error_if_incomplete)')
  check(L.BUSINESS_DOWNGRADE_PRORATION === 'none', '(3) descida sem rateio (nada devolvido, nada cobrado hoje)')
  check(L.businessSwitchDirection('starter', 'business') === 'upgrade' && L.businessSwitchDirection('pro', 'business') === 'upgrade', '(1) escada → business = subida')
  check(L.businessSwitchDirection('business', 'basic') === 'downgrade', '(3) business → escada = descida')
  check(L.businessSwitchDirection('business', 'business') === null && L.businessSwitchDirection('autopilot', 'business') === null && L.businessSwitchDirection('starter', 'pro') === null, '(1) fora da regra: mesmo plano, autopilot, troca comum')
  const TC = P.TIER_CREDITS
  const meta = L.businessUpgradeMetadata({ supabase_user_id: 'u1', affiliate_system: 'kineo', tier: 'starter' }, 'starter', 'business', '2026-10-10T12:00:00.000Z', 455)
  check(meta.supabase_user_id === 'u1' && meta.affiliate_system === 'kineo' && meta.tier === 'business' && meta.plan_credits === String(TC.business) && meta.business_upgrade_from === 'starter' && meta.business_upgrade_at === '2026-10-10T12:00:00.000Z' && meta.plan_changed_at === meta.business_upgrade_at && meta.business_upgrade_credits === '455', '(2) metadata da subida: dono preservado, tier business, carimbo da troca')
  const k1 = L.businessUpgradeIdempotencyKey('sub_1', 'si_1', 'starter', 8400, 1_000_000)
  check(k1 === L.businessUpgradeIdempotencyKey('sub_1', 'si_1', 'starter', 8400, 1_000_000) && k1 !== L.businessUpgradeIdempotencyKey('sub_1', 'si_1', 'starter', 8400, 1_000_001), '(1) chave de idempotência da Stripe: a mesma confirmação = uma cobrança; outra prévia = outro pedido')
  const UP_AT = '2026-10-10T12:00:00.000Z'
  const upSec = Date.parse(UP_AT) / 1000
  const liveMeta = { tier: 'business', plan_changed_at: UP_AT, business_upgrade_from: 'starter', business_upgrade_at: UP_AT, business_upgrade_credits: '460' }
  const dec = (billingReason, total, created, metadata = liveMeta) => L.businessUpgradeGrantDecision({ billingReason, invoice: { total, created }, subscription: { id: 'sub_1', metadata } })
  const d0 = dec('subscription_update', 3700, upSec + 5)
  check(d0.grant === true && d0.upgrade.credits === 460 && d0.upgrade.key === `troca_business_granted:sub_1:${UP_AT}`, '(2) fatura paga da subida → concede o que a tela prometeu, chave por troca')
  check(dec('subscription_cycle', 8400, upSec + 5).grant === false && dec('subscription_create', 8400, upSec + 5).grant === false, '(2) só a fatura da troca (subscription_update) concede a diferença')
  check(dec('subscription_update', 3700, upSec - 3600).grant === false, '(2) fatura anterior à troca não concede')
  check(dec('subscription_update', 15000, upSec + 7200).grant === false, '(2) fatura de outra troca, horas depois, não concede')
  check(dec('subscription_update', 3700, upSec + 5, { ...liveMeta, tier: 'pro', plan_changed_at: '2026-10-10T18:00:00.000Z' }).grant === false, '(2) depois da descida (tier pro com carimbo velho) nada concede')
  check(dec('subscription_update', 3700, upSec + 5, { tier: 'basic' }).grant === false, '(2) troca comum / anual (subscription_update sem carimbo) nada concede')
  const phases = L.businessDowngradePhases({ currentPriceId: 'price_cur', currentStart: 1, currentEnd: 2, target: 'pro', currency: 'usd', productId: 'prod_x', unitAmount: 5490, phaseMetadata: L.businessDowngradePhaseMetadata('pro', 'x', 'y') })
  check(phases.length === 2 && phases[0].items[0].price === 'price_cur' && phases[0].end_date === 2 && phases[1].iterations === 1 && phases[1].proration_behavior === 'none' && phases[1].metadata.tier === 'pro' && phases[1].metadata.plan_credits === String(TC.pro), '(3) Schedule: Business até o fim do período, plano novo depois, cota nova na metadata da fase')

  // (2) a concessão, executada com banco de mentira
  {
    const db = makeDb({ profiles: [{ id: 'u1', video_credits: 60, plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_1', stripe_customer_id: 'cus_1' }] })
    const r1 = await L.applyBusinessUpgradeGrant(db, grantInput(d0))
    const p1 = db.row('profiles', 'u1')
    check(r1.status === 'granted' && p1.video_credits === 520 && p1.plan === 'business', '(2) fatura paga: saldo 60 → 520, plano business')
    const led = db.row('events', d0.upgrade.ledgerId)
    check(led && led.name === 'business_upgrade_credits_granted' && led.metadata.credits_granted === true && led.metadata.credits_delta === 460 && led.metadata.stripe_invoice_id === 'in_up', '(2) registro da concessão gravado (com a fatura e o que entrou)')
    const r2 = await L.applyBusinessUpgradeGrant(db, grantInput(d0))
    db.tables.events.delete(d0.upgrade.ledgerId) // o registro não chegou a ser gravado: a marca da função, sozinha, também segura
    const r3 = await L.applyBusinessUpgradeGrant(db, grantInput(d0))
    check(r2.status === 'already_granted' && r3.status === 'already_granted' && db.row('profiles', 'u1').video_credits === 520, '(2) reentrega da Stripe não concede de novo')
  }
  {
    const db = makeDb({ profiles: [{ id: 'u1', video_credits: 60, plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_1', stripe_customer_id: 'cus_1' }] }, { rpc: async () => ({ data: null, error: { message: 'db down' } }) })
    let threw = false
    try { await L.applyBusinessUpgradeGrant(db, grantInput(d0)) } catch { threw = true }
    check(threw && db.row('profiles', 'u1').video_credits === 60 && db.row('events', d0.upgrade.ledgerId) === null, '(2) erro de banco: lança (webhook 500 → reenvio), nada concedido, nada registrado')
  }

  // (1)(3)(4) a rota, executada
  let up
  try {
    up = await runRoute(over, { plan: 'starter', credits: 60, body: { tier: 'business' } })
  } catch (e) {
    check(false, '(1) rota executa a subida: ' + (e && e.message))
    return failed
  }
  const upd = callsOf(up.calls, 'subscriptions.update')
  const p0 = upd[0]?.params
  check(up.res.status === 200 && up.res.body.ok === true && up.res.body.tier === 'business' && up.res.body.plan === 'business', '(1) subida responde ok (tier business)')
  check(upd.length === 1 && p0.proration_behavior === 'none' && p0.billing_cycle_anchor === 'now' && p0.payment_behavior === 'error_if_incomplete' && Boolean(upd[0].idempotencyKey) && JSON.stringify(p0.add_invoice_items) === JSON.stringify([{ price_data: { currency: 'usd', product: 'kineo_plan_adjustment', unit_amount: -600 }, quantity: 1 }]), '(1) Stripe: sem rateio dela, o desconto (20 de 30 dias de US$ 9) no mesmo pedido, mês novo hoje, error_if_incomplete e chave de idempotência')
  check(p0 && p0.items[0].id === 'si_1' && p0.items[0].price_data.unit_amount === 8400 && p0.items[0].price_data.recurring.interval === 'month' && p0.metadata.tier === 'business' && p0.metadata.business_upgrade_from === 'starter' && p0.metadata.supabase_user_id === 'u1', '(1) item vira US$ 84/mês, metadata carimbada com a troca')
  check(up.profile.video_credits === up.res.body.credits && up.profile.video_credits === TC.business + 20, '(1)(2) com a fatura paga a rota entrega: a cota inteira do Business, e os 20 que não eram do plano ficam')
  check(up.profile.plan === 'business', '(1) plano vira business com a fatura da troca paga')
  // KINEO-TROCA-BUSINESS-2026-10-10 — Business sem promoção: a subida apaga desconto da assinatura e do item; a prévia não herda desconto.
  check(L.BUSINESS_CLEAR_DISCOUNTS === '' && JSON.stringify(L.discountRefsOf({ discount: { id: 'di_a' }, discounts: ['di_a', { id: 'di_b' }] }, { discounts: ['di_c'] })) === JSON.stringify(['di_a', 'di_b', 'di_c']), '(7) discountRefsOf conta os descontos da assinatura e do item, sem dobrar')
  const disc = await runRoute(over, { plan: 'basic', credits: 90, body: { tier: 'business' }, sub: { discounted: true, amount: 1990 } })
  const dp = callsOf(disc.calls, 'subscriptions.update')[0]?.params
  check(dp && dp.discounts === '' && dp.items?.[0]?.discounts === '', '(7) subida para o Business remove os descontos da assinatura E do item (discounts vazio)')
  const discEv = disc.events.find((e) => e.name === 'plan_changed')
  check(discEv && JSON.stringify(discEv.metadata.discounts_removed) === JSON.stringify(['di_welcome', 'di_item']), '(7) o evento registra os descontos removidos')
  const discPv = await runRoute(over, { plan: 'basic', credits: 90, body: { tier: 'business', preview: true }, sub: { discounted: true, amount: 1990 } })
  const dpvp = callsOf(discPv.calls, 'invoices.createPreview')[0]?.params
  check(dpvp && dpvp.discounts === '' && dpvp.subscription_details?.items?.[0]?.discounts === '' && callsOf(discPv.calls, 'subscriptions.update').length === 0, '(7) prévia sem desconto herdado (preço cheio do Business), sem trocar nada')
  const upEv = up.events.find((e) => e.name === 'plan_changed')
  check(upEv && upEv.metadata.ok === true && upEv.metadata.credits_delta === TC.business - TC.starter && upEv.metadata.new_month === true && upEv.metadata.charged_now_minor === 3700 && upEv.metadata.stripe_invoice_id === 'in_up', '(1) evento plan_changed: cobrado agora, mês novo e os créditos que entraram')
  const pv = await runRoute(over, { plan: 'pro', credits: 120, body: { tier: 'business', preview: true } })
  check(pv.res.status === 200 && pv.res.body.preview === true && pv.res.body.charged_now_minor === 3700 && pv.res.body.credits_today === TC.business - 120 && pv.res.body.renews_at === new Date((NOW_SEC + 30 * 86400) * 1000).toISOString(), '(1) prévia: cobrado agora (fatura de prévia), créditos e a nova data')
  check(callsOf(pv.calls, 'subscriptions.update').length === 0 && callsOf(pv.calls, 'invoices.createPreview')[0]?.params?.subscription_details?.proration_behavior === 'none' && pv.profile.video_credits === 120 && pv.profile.plan === 'pro', '(1) prévia não troca nada')
  const card = await runRoute(over, { plan: 'basic', credits: 90, body: { tier: 'business' }, stripe: { cardError: true } })
  check(card.res.status === 402 && card.res.body.error === 'payment_failed' && card.profile.plan === 'basic' && card.profile.video_credits === 90, '(1) cartão recusado: 402, plano e saldo intactos')
  const annual = await runRoute(over, { plan: 'pro', credits: 300, body: { tier: 'business' }, sub: { interval: 'year', amount: 46116 } })
  check(annual.res.status === 409 && annual.res.body.error === 'business_annual_needs_support' && callsOf(annual.calls, 'subscriptions.update').length === 0, '(4) anual → 409 business_annual_needs_support, nada cobrado')
  const trial = await runRoute(over, { plan: 'starter_trial', credits: 80, body: { tier: 'business' }, sub: { status: 'trialing' } })
  check(trial.res.status === 409 && trial.res.body.error === 'business_after_trial' && callsOf(trial.calls, 'subscriptions.update').length === 0, '(4) teste de 7 dias → 409 business_after_trial (não existe business_trial)')
  const down = await runRoute(over, { plan: 'business', credits: 420, body: { tier: 'pro' }, sub: { tier: 'business', amount: 8400 } })
  const sc = callsOf(down.calls, 'schedules.create')[0]
  const su = callsOf(down.calls, 'schedules.update')[0]?.params
  check(down.res.status === 200 && down.res.body.scheduled_tier === 'pro' && down.res.body.effective_at === new Date(PERIOD_END * 1000).toISOString(), '(3) descida responde agendada para o fim do período pago')
  check(callsOf(down.calls, 'subscriptions.update').length === 0 && sc?.params?.from_subscription === 'sub_1', '(3) descida NÃO troca o item agora: nasce um Schedule da assinatura')
  check(su && su.end_behavior === 'release' && su.proration_behavior === 'none' && su.phases?.[0]?.end_date === PERIOD_END && su.phases?.[1]?.metadata?.tier === 'pro' && su.phases?.[1]?.items?.[0]?.price_data?.unit_amount === P.TIER_PRICES.pro.usd && su.metadata?.kineo_source === 'change-plan', '(3) Schedule: Business até a virada, Studio depois, sem rateio, marcado como nosso')
  check(down.profile.plan === 'business' && down.profile.video_credits === 420, '(3) descida: plano e créditos intactos até a renovação (nada retirado)')
  const dpv = await runRoute(over, { plan: 'business', credits: 420, body: { tier: 'basic', preview: true }, sub: { tier: 'business', amount: 8400 } })
  check(dpv.res.body.preview === true && dpv.res.body.charged_now_minor === 0 && dpv.res.body.credits_per_month === TC.basic && callsOf(dpv.calls, 'schedules.create').length === 0, '(3) prévia da descida: nada cobrado, cota nova, nada agendado')
  const dfail = await runRoute(over, { plan: 'business', credits: 420, body: { tier: 'starter' }, sub: { tier: 'business', amount: 8400 }, stripe: { scheduleUpdateFails: true } })
  check(dfail.res.status === 502 && callsOf(dfail.calls, 'schedules.release').some((c) => c.id === 'sub_sched_1'), '(3) Schedule que falha pela metade é solto (assinatura como estava)')
  const resched = await runRoute(over, { plan: 'business', credits: 420, body: { tier: 'basic' }, sub: { tier: 'business', amount: 8400, schedule: 'sub_sched_old' } })
  check(resched.res.status === 200 && callsOf(resched.calls, 'schedules.release').length === 0 && callsOf(resched.calls, 'schedules.create').length === 0 && callsOf(resched.calls, 'schedules.update')[0]?.id === 'sub_sched_old' && callsOf(resched.calls, 'schedules.update')[0]?.params?.phases?.[1]?.metadata?.tier === 'basic' && callsOf(resched.calls, 'schedules.update')[0]?.params?.phases?.[0]?.end_date === PERIOD_END, '(3) nova descida reescreve as fases do Schedule nosso (não solta, não cria outro)')
  const reschedFail = await runRoute(over, { plan: 'business', credits: 420, body: { tier: 'starter' }, sub: { tier: 'business', amount: 8400, schedule: 'sub_sched_old' }, stripe: { scheduleUpdateFails: true } })
  check(reschedFail.res.status === 502 && callsOf(reschedFail.calls, 'schedules.release').length === 0, '(3) reescrita recusada: a descida de antes continua valendo (nada solto)')
  const afterTurn = await runRoute(over, { plan: 'pro', credits: 300, body: { tier: 'basic' }, sub: { tier: 'pro', amount: 5490, schedule: 'sub_sched_done' } })
  check(afterTurn.res.status === 200 && callsOf(afterTurn.calls, 'schedules.release').some((c) => c.id === 'sub_sched_done') && callsOf(afterTurn.calls, 'subscriptions.update').length === 1, '(3) já no plano novo: o Schedule nosso é solto antes da troca de sempre')
  const foreign = await runRoute(over, { plan: 'business', credits: 420, body: { tier: 'basic' }, sub: { tier: 'business', amount: 8400, schedule: 'sub_sched_x' }, stripe: { foreignSchedule: true } })
  check(foreign.res.status === 409 && foreign.res.body.error === 'schedule_needs_support' && callsOf(foreign.calls, 'schedules.release').length === 0, '(3) Schedule alheio não é mexido (suporte)')
  const old = await runRoute(over, { plan: 'starter', credits: 60, sobe: true, body: { tier: 'pro' } })
  const oldUpd = callsOf(old.calls, 'subscriptions.update')[0]?.params
  check(old.res.status === 200 && oldUpd?.proration_behavior === 'none' && oldUpd?.billing_cycle_anchor === 'now' && !('discounts' in oldUpd) && old.profile.plan === 'pro' && old.profile.video_credits === 60 + (TC.pro - TC.starter), '(1) Starter → Studio sobe pela mesma regra, e o desconto da pessoa fica')
  const desce = await runRoute(over, { plan: 'pro', credits: 60, body: { tier: 'starter' }, sub: { tier: 'pro', amount: 3900 } })
  const desceUpd = callsOf(desce.calls, 'subscriptions.update')[0]?.params
  check(desce.res.status === 200 && desceUpd?.proration_behavior === 'create_prorations' && !('billing_cycle_anchor' in desceUpd) && desce.profile.plan === 'starter' && desce.profile.video_credits === 60, '(3) descida comum (Studio → Starter) segue a regra de antes')
  const notSupported = await runRoute(over, { plan: 'starter', credits: 60, body: { tier: 'pro', preview: true } })
  check(notSupported.res.status === 200 && notSupported.res.body.preview === true && notSupported.res.body.credits_today === TC.pro - TC.starter && callsOf(notSupported.calls, 'subscriptions.update').length === 0 && notSupported.profile.plan === 'starter' && notSupported.profile.video_credits === 60, '(1) prévia de outra subida: diz os créditos de hoje e não troca nada') // TROCA-SOBE-E-DESCE-2612
  const get = await runRoute(over, { method: 'GET', plan: 'business', credits: 10 })
  check(get.res.body.subscribed === true && get.res.body.tier === 'business' && get.calls.length === 0, '(6) GET: assinante do Business aparece (sem chamar a Stripe)')

  // (2)(5) o fio do webhook
  const wh = src(over, F.WEBHOOK)
  const iUpd = wh.indexOf("        if (billingReason === 'subscription_update') {\n")
  const iEnd = wh.indexOf('const subscriptionId = typeof invoice.subscription', iUpd)
  const branch = iUpd > 0 && iEnd > iUpd ? wh.slice(iUpd, iEnd) : ''
  check(/businessUpgradeGrantDecision\(\{\n\s+billingReason,/.test(branch), '(2) webhook: a fatura da troca passa pela decisão da subida')
  check(/trocaGrant = await applyBusinessUpgradeGrant\(supabase, \{/.test(branch) && /throw new RetryableEntitlementError\(`Plan upgrade grant failed/.test(branch), '(2) webhook: concessão idempotente; falha = reenvio da Stripe')
  check(branch.includes('if (!trocaDecision.grant || !trocaUserId) {') && branch.indexOf('applyBusinessUpgradeGrant(') > branch.indexOf('if (!trocaDecision.grant || !trocaUserId) {') && /stripeSubscriptionKeepsAccess\(trocaSubscription\.status\)/.test(branch), '(2) webhook: só concede depois da decisão e com a assinatura com acesso')
  check(/await recordAffiliateCommission\(supabase, \{ userId: trocaUserId, externalId: invoice\.id \?\? trocaSubscriptionId, amountGross: invoice\.amount_paid \?\? 0,[^\n]*plan: trocaSubscription\.metadata\?\.tier \}\)/.test(branch), '(5) webhook: comissão da fatura da subida com o tier da assinatura viva (Business = 20%)')
  check(/\n\s+break\n\s+\}\n\s*$/.test(branch), '(2) a fatura da troca nunca cai na renovação (break antes do grant de renovação)')

  // (6) a tela e as portas
  const sw = src(over, F.SWITCH)
  let S2
  try {
    const fetchLog = []
    const fetchMock = async (url, init) => {
      fetchLog.push(JSON.parse(init?.body ?? '{}'))
      const body = JSON.parse(init?.body ?? '{}')
      const data = body.preview
        ? { ok: true, preview: true, direction: 'upgrade', currency: 'usd', charged_now_minor: 3700, charge: { minor: 3700 }, monthly_minor: 8400, credits_today: 440, credits_now: 60, renews_at: '2026-11-10T00:00:00.000Z' }
        : { ok: true, tier: 'business', credits: 500 }
      return { ok: true, status: 200, json: async () => data }
    }
    const load = createOfflineLoader({ globals: { fetch: fetchMock }, source: (rel, text) => (over[rel] !== undefined ? over[rel] : text) })
    S2 = load('@/' + F.SWITCH)
    const st = { subscribed: true, tier: 'starter', status: 'active' }
    check(S2.planSwitchLabel(st, 'business', 'Business') === 'Switch to Business' && S2.planSwitchLabel({ subscribed: true, tier: 'business', status: 'active' }, 'business', 'Business') === 'Current plan', '(6) rótulos: "Switch to Business" / "Current plan"')
    const up = { direction: 'upgrade', currency: 'usd', chargedNowMinor: 3700, monthlyMinor: 8400, creditsAfterPayment: 440, creditsTotal: 500, renewsAt: '2026-11-10T00:00:00.000Z', creditsPerMonth: 0, effectiveAt: null }
    const t = S2.businessSwitchConfirmText(up, 'Business')
    check(t.includes('You pay $37.00 today') && t.includes('+440 credits now, 500 in total') && t.includes('the next payment is $84.00 on November 10, 2026'), '(6) confirmação da subida: o que paga hoje, os créditos, a mensalidade e a nova data')
    const dt = S2.businessSwitchConfirmText({ ...up, direction: 'downgrade', chargedNowMinor: 0, monthlyMinor: 5490, creditsPerMonth: 300, effectiveAt: '2026-11-01T00:00:00.000Z' }, 'Studio')
    check(dt.includes('Nothing is charged today') && dt.includes('November 1, 2026') && dt.includes('300 credits a month'), '(6) confirmação da descida: nada hoje, data da virada e a cota nova')
    check(/annual/i.test(S2.planSwitchErrorText('business_annual_needs_support')) && /support@usekineo\.com/.test(S2.planSwitchErrorText('business_annual_needs_support')), '(4)(6) anual: texto honesto, suporte segue o caminho')
    let asked = null
    const done = await S2.confirmAndSwitchBusiness({ tier: 'business', planName: 'Business', confirm: (x) => { asked = x; return true } })
    check(done.status === 'done' && asked && asked.includes('$37.00') && fetchLog.length === 2 && fetchLog[0].preview === true && fetchLog[1].tier === 'business' && !fetchLog[1].preview && fetchLog[1].charge?.minor === 3700 && done.notice.includes('Credits: 500'), '(6) fluxo: prévia → confirmação com os números → troca, que devolve a cobrança mostrada')
    fetchLog.length = 0
    const cancelled = await S2.confirmAndSwitchBusiness({ tier: 'business', planName: 'Business', confirm: () => false })
    check(cancelled.status === 'cancelled' && fetchLog.length === 1 && fetchLog[0].preview === true, '(6) "Cancelar" na confirmação = nenhuma troca')
  } catch (e) {
    check(false, '(6) planSwitch executa: ' + (e && e.message))
  }
  check(!/^import /m.test(sw), '(6) planSwitch segue sem imports (roda cru nos guardiões)')
  const pc = src(over, F.PCLIENT)
  const iBuy = pc.indexOf('  function handleBuy(tier: BuyableTier')
  const iBizBranch = pc.indexOf("    if (planSwitch.subscribed && tier === 'business') {\n      void handleBusinessSwitch('business', 'Business')\n      return\n    }", iBuy)
  const iCheckout = pc.indexOf('const started = checkout.launch(', iBuy)
  check(iBuy > 0 && iBizBranch > iBuy && iCheckout > iBizBranch, '(6) /pricing: assinante clica "Business" → troca, nunca checkout')
  check(/planSwitch\.tier === 'business'\) \{ void handleBusinessSwitch\(tier, planName\); return \}/.test(pc), '(6) /pricing: descida do Business pelos 3 cartões passa pela troca do Business')
  check(/<PricingBusinessBlock onBuy=\{\(\) => handleBuy\('business'\)\}[^\n]*switchLabel=\{switching === 'business' \? 'Switching…' : planSwitchLabel\(planSwitch, 'business', 'Business'\)\}/.test(pc), '(6) bloco Business recebe o rótulo da troca')
  check(/confirmAndSwitchBusiness\(\{ tier, planName: name,/.test(src(over, F.CARDS)), '(6) cards do app: descida do Business pela mesma troca')
  const block = src(over, F.BLOCK)
  check(/\{pending \? 'Opening secure checkout…' : switchLabel \?\? 'Get Business →'\}/.test(block) && !/support@/.test(block), '(6) bloco: "Switch to Business" para quem assina, sem caminho de suporte')
  const co = src(over, F.CHECKOUT)
  const selfServe = /const BUSINESS_SWITCH_SELF_SERVE_MESSAGE =\n\s+'([^']*)'/.exec(co)
  check(selfServe && /Switch to Business/.test(selfServe[1]) && !/support@/.test(selfServe[1]), '(6) checkout: mensagem ao assinante Stripe aponta a troca, não o suporte')
  check(/return redirectError\(BUSINESS_SWITCH_SELF_SERVE_MESSAGE\)/.test(co) && !/BUSINESS_SWITCH_BY_SUPPORT_MESSAGE/.test(co), '(6) checkout: o ramo da assinatura Stripe usa a mensagem da troca')
  const page = src(over, F.PAGE)
  check(/href=\{BUSINESS_SWITCH_HREF\}/.test(page) && /BUSINESS_SWITCH_HREF = '\/pricing#business'/.test(src(over, F.BIZ)) && /id="business"/.test(block), '(6) /business: "Already on a Kineo plan? Switch to Business" leva ao bloco do /pricing')
  // no caminho da subida e do Business o saldo só muda pela função do banco
  const route = src(over, F.ROUTE)
  const iBiz = route.indexOf('async function businessSwitch(')
  check(iBiz > 0 && !/video_credits/.test(route.slice(iBiz)), '(1)(2) businessSwitch não escreve video_credits (créditos só pela função do banco)')
  return failed
}

console.log('— caminho real')
const real = await runChecks({}, true)
ok(real.length === 0, `caminho real: ${real.length} falhas`)

// ── mutantes ────────────────────────────────────────────────────────────────────────────────────────────────────────
function mutate(rel, from, to) {
  const orig = read(rel)
  if (!orig.includes(from)) return { applied: false }
  const next = orig.split(from).join(to)
  return { applied: next !== orig, over: { [rel]: next } }
}
const MUTANTS = [
  ['subida mantém o cupom da assinatura', F.ROUTE, "        ...noPromotion, // Business sem promoção: cupom/código da assinatura sai na subida\n", '', /\(7\) subida para o Business remove/],
  ['subida mantém o desconto do item', F.ROUTE, "      quantity: 1,\n      ...noPromotion,\n", "      quantity: 1,\n", /\(7\) subida para o Business remove|\(7\) prévia sem desconto/],
  ['prévia herda o desconto', F.ROUTE, "        ...noPromotion,\n        ...(conta.linha ?", "        ...(conta.linha ?", /\(7\) prévia sem desconto/],
  ['a Stripe também faz o rateio', F.LIB, "export const BUSINESS_UPGRADE_PRORATION = 'none' as const", "export const BUSINESS_UPGRADE_PRORATION = 'create_prorations' as const", /\(1\) subida: a Stripe não faz rateio|\(1\) Stripe: sem rateio/],
  ['cartão recusado deixa a troca pela metade', F.LIB, "export const BUSINESS_UPGRADE_PAYMENT_BEHAVIOR = 'error_if_incomplete' as const", "export const BUSINESS_UPGRADE_PAYMENT_BEHAVIOR = 'allow_incomplete' as const", /error_if_incomplete/],
  ['rota credita antes da fatura paga', F.ROUTE, "const answer = invoice?.status === 'paid' && upgrade ? await finishUpgrade(", "await input.admin.from('profiles').update({ video_credits: input.creditsBefore + input.ganha }).eq('id', userId)\n    const answer = invoice?.status === 'paid' && upgrade ? await finishUpgrade(", /não escreve video_credits|a rota entrega/],
  ['decisão aceita a fatura de outra troca', F.LIB, ' && elapsed <= 30 * 60 * 1000 + BUSINESS_UPGRADE_SKEW_MS', '', /fatura de outra troca/],
  ['decisão aceita a renovação como subida', F.LIB, "  if (input.billingReason !== 'subscription_update') return { grant: false, reason: 'not_subscription_update' }\n", '', /só a fatura da troca/],
  ['chave da concessão por entrega (não por troca)', F.LIB, 'p_session: upgrade.key,', 'p_session: upgrade.key + Math.random(),', /reentrega da Stripe não concede de novo/],
  ['o mês não recomeça', F.ROUTE, ", billing_cycle_anchor: 'now' as const }", ' }', /mês novo hoje/],
  ['descida imediata com rateio', F.LIB, "export const BUSINESS_DOWNGRADE_PRORATION = 'none' as const", "export const BUSINESS_DOWNGRADE_PRORATION = 'create_prorations' as const", /\(3\) descida sem rateio|\(3\) Schedule/],
  ['anual deixa de ter motivo próprio', F.ROUTE, "    if (businessMove) return NextResponse.json({ error: 'business_annual_needs_support', interval }, { status: 409 })\n", '', /\(4\) anual → 409/],
  ['teste de 7 dias sobe para o Business', F.ROUTE, "  if (sub.status === 'trialing' || input.inTrial) return NextResponse.json({ error: 'business_after_trial' }, { status: 409 })\n", '', /\(4\) teste de 7 dias/],
  ['prévia passa a trocar', F.ROUTE, '    if (input.preview) {\n      return NextResponse.json({\n        ok: true, preview: true, direction, from: anyTierOfPlan(input.planBefore)', '    if (input.preview && false) {\n      return NextResponse.json({\n        ok: true, preview: true, direction, from: anyTierOfPlan(input.planBefore)', /prévia/],
  ['descida pendente é solta antes de reescrever', F.ROUTE, "      if (kind === 'own' && !onBusiness) await stripe.subscriptionSchedules.release(scheduleRef)", "      if (kind === 'own') await stripe.subscriptionSchedules.release(scheduleRef)", /reescreve as fases|descida de antes continua/],
  ['webhook concede sem a decisão', F.WEBHOOK, '            if (!trocaDecision.grant || !trocaUserId) {', '            if (!trocaUserId) {', /só concede depois da decisão/],
  ['comissão da subida sem o plano', F.WEBHOOK, "attributionSystem: trocaSubscription.metadata?.affiliate_system, plan: trocaSubscription.metadata?.tier })", 'attributionSystem: trocaSubscription.metadata?.affiliate_system })', /\(5\) webhook: comissão/],
  ['/pricing manda o assinante ao checkout do Business', F.PCLIENT, "    if (planSwitch.subscribed && tier === 'business') {\n      void handleBusinessSwitch('business', 'Business')\n      return\n    }\n", '', /\(6\) \/pricing: assinante clica/],
  ['checkout volta a mandar ao suporte', F.CHECKOUT, '      return redirectError(BUSINESS_SWITCH_SELF_SERVE_MESSAGE) // KINEO-TROCA-BUSINESS-2026-10-10', '      return redirectError(BUSINESS_SWITCH_PAYPAL_MESSAGE) // KINEO-TROCA-BUSINESS-2026-10-10', /\(6\) checkout: o ramo/],
  ['confirmação esconde a cobrança de agora', F.SWITCH, 'You pay {today} today and get', 'You pay the difference and get', /confirmação da subida/],
]
console.log('— mutantes')
for (const [name, rel, from, to, expect] of MUTANTS) {
  const m = mutate(rel, from, to)
  ok(m.applied, `mutante aplicou: ${name}`)
  if (!m.applied) continue
  const failed = await runChecks(m.over)
  ok(failed.some((f) => expect.test(f)), `mutante fica vermelho: ${name} → [${failed.slice(0, 3).join(' | ')}]`)
}

console.log(`\n${pass} ok, ${fail} falhas`)
process.exit(fail === 0 ? 0 : 1)

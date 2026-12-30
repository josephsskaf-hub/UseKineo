// KINEO-INDIA-B-0912 [dono 09/12 ~02h: "libera criadores, B"] — guardião sem rede do teste de preço da Índia (opção B):
// Starter ₹549 / 40 · Creator ₹1.149 / 90 · Studio ₹2.399 / 190, 14 dias, só pela Dodo (UPI), decidido no servidor.
// EXECUTA o código de verdade (lib, /api/geo, /api/dodo/checkout e /api/dodo/webhook) com banco, Dodo e Next falsos:
//   (1) travas de país: IP = IN e cadastro = IN quando existir, na tela (geo) e no checkout;
//   (2) créditos: INDIA_CREDITS na compra (soma, idempotente) e na renovação (saldo absoluto), margem ≥ 10% no pior caso;
//   (3) interruptor desligado, data vencida ou produto faltando = nada muda (sem oferta, checkout recusa, global igual);
//   (4) Starter, Creator e Studio globais intactos: checkoutPricing com e sem o bloco indiano dá as mesmas tabelas, e a
//       assinatura global da Dodo continua dando TIER_CREDITS;
//   (5) o corpo da Dodo: ₹, só UPI, país travado em IN, produto lido da env;
//   (6) a tela não digita preço e o botão de compra global continua.
// Cada trava tem um mutante que precisa ficar vermelho.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const F = {
  preco: 'lib/checkoutPricing.ts',
  india: 'lib/indiaPrice0912.ts',
  grant: 'lib/payments/grant.ts',
  geo: 'app/api/geo/route.ts',
  checkout: 'app/api/dodo/checkout/route.ts',
  webhook: 'app/api/dodo/webhook/route.ts',
  dodo: 'lib/dodo.ts',
  catalogo: 'lib/dodoCatalog.ts',
  pricing: 'app/pricing/PricingClient.tsx',
  events: 'app/api/events/route.ts',
}
const BLOCO_INDIA = /\n\/\/ ═══ KINEO-INDIA-B-0912[\s\S]*$/
const SECRET = 'whsec_' + Buffer.from('segredo-de-teste-india-0912').toString('base64')
const PRODUTOS = { DODO_PRODUCT_IN_STARTER: 'prod_in_s', DODO_PRODUCT_IN_CREATOR: 'prod_in_c', DODO_PRODUCT_IN_STUDIO: 'prod_in_p' }
const ENV_ON = { DODO_MODE: 'live', DODO_API_KEY: 'k_live', INDIA_PRICE_TEST_LIVE: 'on', ...PRODUTOS, DODO_WEBHOOK_SECRET: SECRET, NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'srk' }
const ANTES_DO_FIM = Date.parse('2026-12-15T12:00:00Z')

// ── Next falso ──────────────────────────────────────────────────────────────
class FakeResponse {
  constructor(body, init = {}) { this.kind = 'raw'; this.body = body; this.status = init.status ?? 200 }
  static json(body, init = {}) { const r = new FakeResponse(body, init); r.kind = 'json'; return r }
  static redirect(url, init) { const r = new FakeResponse(null, {}); r.kind = 'redirect'; r.url = String(url); r.status = typeof init === 'number' ? init : init?.status ?? 307; return r }
}
function fakeReq({ url, headers = {}, body = '' }) {
  const u = new URL(url)
  const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]))
  return {
    url, headers: { get: (n) => h[n.toLowerCase()] ?? null },
    nextUrl: { searchParams: u.searchParams, origin: u.origin, pathname: u.pathname, search: u.search },
    cookies: { get: () => undefined },
    text: async () => body, json: async () => JSON.parse(body || 'null'),
  }
}

// ── Banco falso (profiles, events, dodo_events) ─────────────────────────────
function fakeDb(profiles = {}) {
  const db = { profiles: structuredClone(profiles), events: [], dodo_events: new Set() }
  const from = (table) => {
    const st = { table, op: 'select', filters: [], patch: null, row: null }
    const match = (row) => st.filters.every(([k, v]) => row[k] === v)
    const run = (mode) => {
      if (st.op === 'insert') {
        if (table === 'dodo_events') { if (db.dodo_events.has(st.row.id)) return { error: { code: '23505', message: 'dup' } }; db.dodo_events.add(st.row.id); return { error: null } }
        if (table === 'events') { db.events.push(st.row); return { error: null } }
        return { error: null }
      }
      if (st.op === 'delete') { if (table === 'dodo_events') for (const [, v] of st.filters) db.dodo_events.delete(v); return { error: null } }
      if (table === 'events') return { data: db.events.filter((e) => e.name === st.filters.find(([k]) => k === 'name')?.[1]).filter((e) => !st.contains || Object.entries(st.contains).every(([k, v]) => e.metadata?.[k] === v)), error: null }
      const rows = Object.entries(db.profiles).map(([id, r]) => ({ id, credit_rule: null, ...r })) /* KINEO-CREDITO-POR-SEGUNDO-2612: a coluna existe e nasce vazia */.filter(match)
      if (st.op === 'update') for (const r of rows) Object.assign(db.profiles[r.id], st.patch)
      const out = rows.map((r) => (st.op === 'update' ? { id: r.id } : { ...r, ...(db.profiles[r.id] ?? {}) }))
      if (mode === 'one') return { data: out[0] ?? null, error: out.length || st.maybe ? null : { message: 'no row' } }
      return { data: out, error: null }
    }
    const b = {
      insert(row) { st.op = 'insert'; st.row = row; return Promise.resolve(run()) },
      select() { return b }, update(p) { st.op = 'update'; st.patch = p; return b }, delete() { st.op = 'delete'; return b },
      eq(k, v) { st.filters.push([k, v]); return b }, is() { return b }, limit() { return b }, contains(_c, v) { st.contains = v; return b },
      single() { return Promise.resolve(run('one')) }, maybeSingle() { st.maybe = true; return Promise.resolve(run('one')) },
      then(res, rej) { return Promise.resolve(run()).then(res, rej) },
    }
    return b
  }
  return { db, client: { from } }
}

function mundo({ trocas = {}, env = ENV_ON, now = ANTES_DO_FIM, profiles = {}, user = null, fetchImpl = null } = {}) {
  const aplica = (rel, text) => (trocas[rel] ? trocas[rel](text) : text)
  const { db, client } = fakeDb(profiles)
  const fetchCalls = []
  const fetchFake = fetchImpl ?? (async (url, init) => { fetchCalls.push({ url, body: JSON.parse(init.body) }); return { ok: true, status: 200, text: async () => JSON.stringify({ session_id: 'cks_1', checkout_url: 'https://checkout.dodopayments.com/s/1' }) } })
  const RealDate = Date
  class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [now])) } static now() { return now } }
  const userClient = { auth: { getUser: async () => ({ data: { user }, error: null }) }, from: client.from }
  const carrega = createOfflineLoader({
    source: aplica, env,
    globals: { fetch: fetchFake, Date: FakeDate, Response: class {} },
    mocks: {
      'next/server': { NextResponse: FakeResponse, NextRequest: class {} },
      '@supabase/supabase-js': { createClient: () => client },
      '@/lib/supabase/server': { createClient: () => userClient },
    },
  })
  return { carrega, db, fetchCalls }
}

async function avalia(trocas = {}) {
  const falhas = []
  const checa = (n, c) => { if (!c) falhas.push(n) }
  const tenta = async (n, fn) => { try { checa(n, await fn()) } catch (e) { falhas.push(`${n} (estourou: ${e?.message ?? e})`) } }
  const texto = (rel) => (trocas[rel] ? trocas[rel](lf(rel)) : lf(rel))

  // (2) números e margem
  const { carrega } = mundo({ trocas })
  const P = carrega(F.preco), I = carrega(F.india)
  checa('preços indianos ₹549 / ₹1.149 / ₹2.399 em paise', P.INDIA_PRICES_INR_MINOR.starter === 54900 && P.INDIA_PRICES_INR_MINOR.basic === 114900 && P.INDIA_PRICES_INR_MINOR.pro === 239900)
  checa('créditos indianos 40 / 90 / 190 (opção B)', P.INDIA_CREDITS.starter === 40 && P.INDIA_CREDITS.basic === 90 && P.INDIA_CREDITS.pro === 190)
  checa('cada sku indiano dá INDIA_CREDITS do seu plano', I.indiaSkuCredits('starter_in') === P.INDIA_CREDITS.starter && I.indiaSkuCredits('creator_in') === P.INDIA_CREDITS.basic && I.indiaSkuCredits('studio_in') === P.INDIA_CREDITS.pro)
  checa('margem no pior caso ≥ 10% nos 3 planos (taxa 8% + US$ 0,15, câmbio 88, 0,116/crédito)', ['starter', 'basic', 'pro'].every((t) => P.indiaWorstCaseMargin(t) >= 0.1) && P.checkIndiaPriceInvariants().length === 0)
  checa('rótulos em ₹ montados das constantes: ₹549 / ₹1,149 / ₹2,399', JSON.stringify(I.indiaOfferForDisplay().plans.map((p) => p.priceLabel)) === JSON.stringify(['₹549', '₹1,149', '₹2,399']))
  checa('GST por fora: o produto da Dodo sem imposto incluso e a tela diz "+ GST"', P.INDIA_PRICE_TAX_INCLUSIVE === false && I.indiaOfferForDisplay().plans.every((p) => p.taxLabel === '+ GST'))
  checa('campanha india30_v1 e fim do teste 14 dias depois de 09/12 (23/12 23:59 em Brasília)', P.INDIA_PRICE_TEST_CAMPAIGN === 'india30_v1' && P.INDIA_PRICE_TEST_ENDS_AT === '2026-12-24T02:59:59Z')

  // (1) e (3) a decisão pura
  const el = (ip, signup, env = ENV_ON, now = ANTES_DO_FIM) => I.indiaPriceEligibility({ ipCountry: ip, signupCountry: signup, env, nowMs: now })
  checa('IP IN sem país no cadastro → vê', el('IN', null).ok === true && el('in', '').ok === true)
  checa('IP IN e cadastro IN → vê', el('IN', 'IN').ok === true)
  checa('IP de fora → não vê (ip_not_in), mesmo com cadastro IN', el('US', 'IN').reason === 'ip_not_in' && el(null, 'IN').reason === 'ip_not_in' && el('', null).reason === 'ip_not_in')
  checa('cadastro de fora → não vê (signup_not_in), mesmo com IP IN', el('IN', 'US').reason === 'signup_not_in' && el('IN', 'br').reason === 'signup_not_in')
  const { INDIA_PRICE_TEST_LIVE: _sw, ...semSwitch } = ENV_ON
  checa('interruptor ausente ou ≠ on → desligado', el('IN', 'IN', semSwitch).reason === 'switch_off' && el('IN', 'IN', { ...ENV_ON, INDIA_PRICE_TEST_LIVE: 'true' }).reason === 'switch_off' && el('IN', 'IN', { ...ENV_ON, INDIA_PRICE_TEST_LIVE: 'off' }).reason === 'switch_off')
  checa('depois da data de fim → desligado sozinho', el('IN', 'IN', ENV_ON, Date.parse('2026-12-24T03:00:00Z')).reason === 'ended')
  const { DODO_PRODUCT_IN_STUDIO: _p, ...semStudio } = ENV_ON
  checa('falta um produto indiano → nada (products_missing)', el('IN', 'IN', semStudio).reason === 'products_missing')
  const { DODO_API_KEY: _k, ...semChave } = ENV_ON
  checa('Dodo sem chave → nada (dodo_off)', el('IN', 'IN', semChave).reason === 'dodo_off')

  // (5) corpo da Dodo
  const corpo = I.buildIndiaCheckoutBody({ productId: 'p', customer: { email: 'a@b.c' }, returnUrl: 'https://x/r', cancelUrl: 'https://x/c', metadata: {} })
  checa('corpo: ₹, só UPI, país IN travado, sem cupom e sem troca de moeda',
    corpo.billing_currency === 'INR' && JSON.stringify(corpo.allowed_payment_method_types) === JSON.stringify(['upi_collect', 'upi_intent']) &&
    corpo.billing_address?.country === 'IN' && corpo.feature_flags?.allow_customer_editing_country === false &&
    corpo.feature_flags?.allow_discount_code === false && corpo.feature_flags?.allow_currency_selection === false)

  // (4) globais intactos: o arquivo com e sem o bloco indiano
  const semBloco = mundo({ trocas: { ...trocas, [F.preco]: (t) => (trocas[F.preco] ? trocas[F.preco](t) : t).replace(BLOCO_INDIA, '\n') } }).carrega(F.preco)
  for (const nome of ['TIER_PRICES', 'TIER_CREDITS', 'ANNUAL_PRICES', 'ANNUAL_WELCOME_PRICES', 'INTRO_PRICES', 'PACK_CREDITS', 'PACK_PRICE_MINOR']) {
    checa(`global intacto pelo bloco indiano: ${nome}`, JSON.stringify(P[nome]) === JSON.stringify(semBloco[nome]))
  }
  checa('o bloco indiano mora no fim do arquivo (o guardião o recorta)', BLOCO_INDIA.test(texto(F.preco)) && semBloco.INDIA_CREDITS === undefined)
  const Cat = carrega(F.catalogo)
  checa('assinatura global da Dodo continua dando TIER_CREDITS (starter/creator/studio)', Cat.dodoSkuCredits('starter') === P.TIER_CREDITS.starter && Cat.dodoSkuCredits('creator') === P.TIER_CREDITS.basic && Cat.dodoSkuCredits('studio') === P.TIER_CREDITS.pro)
  const D = carrega(F.dodo)
  checa('a lista global de envs da Dodo continua com as 12 de sempre (as indianas são à parte)', D.DODO_ENV_NAMES.length === 12 && !D.DODO_ENV_NAMES.some((n) => /_IN_/.test(n)))

  // (1)(3) /api/geo executado
  const geo = async (opts, ip = 'IN') => (await mundo({ trocas, ...opts }).carrega(F.geo).GET(fakeReq({ url: 'https://www.usekineo.com/api/geo', headers: { 'x-vercel-ip-country': ip } }))).body
  await tenta('geo: IN, ligado, visitante sem conta → oferta com 3 planos em ₹', async () => { const b = await geo({}); return b.india_offer?.plans?.length === 3 && b.india_offer.plans[0].priceLabel === '₹549' && b.india_offer.plans[1].credits === 90 })
  await tenta('geo: IN logado com cadastro IN → oferta', async () => (await geo({ user: { id: 'u1' }, profiles: { u1: { signup_country: 'IN' } } })).india_offer !== null)
  await tenta('geo: IN logado com cadastro US → sem oferta', async () => (await geo({ user: { id: 'u1' }, profiles: { u1: { signup_country: 'US' } } })).india_offer === null)
  await tenta('geo: IP US → sem oferta', async () => (await geo({}, 'US')).india_offer === null)
  await tenta('geo: interruptor desligado → sem oferta e o resto da resposta igual', async () => {
    const off = await geo({ env: semSwitch }), on = await geo({})
    const { india_offer: a, ...restoOff } = off, { india_offer: _b, ...restoOn } = on
    return a === null && JSON.stringify(restoOff) === JSON.stringify(restoOn)
  })
  await tenta('geo: depois do fim → sem oferta', async () => (await geo({ now: Date.parse('2026-12-25T00:00:00Z') })).india_offer === null)
  await tenta('geo: Dodo em modo de teste → sem oferta (como o UPI de hoje)', async () => (await geo({ env: { ...ENV_ON, DODO_MODE: 'test', DODO_API_KEY_TEST: 'kt', DODO_PRODUCT_IN_STARTER_TEST: 'a', DODO_PRODUCT_IN_CREATOR_TEST: 'b', DODO_PRODUCT_IN_STUDIO_TEST: 'c' } })).india_offer === null)

  for (const price of ['', '&price=india']) {
    for (const auth of [false, true]) await tenta('UPI: aviso na volta ' + price + (auth ? ' login' : ' indisponível'), async () => {
      const w = mundo({ trocas, env: { ...ENV_ON, DODO_PRODUCT_STARTER: 'pdt_test' },
        user: auth ? null : { id: 'u1' }, profiles: { u1: { signup_country: 'IN' } },
        fetchImpl: async () => { throw new Error('offline') } })
      const r = await w.carrega(F.checkout).GET(fakeReq({ url: 'https://example.test/api/dodo/checkout?tier=starter&resumed=1' + price, headers: { 'x-vercel-ip-country': 'IN' } }))
      const back = new URL(r.url)
      return back.pathname === '/pricing' && back.searchParams.get('checkout_error') === (auth ? 'Sign in to continue' : 'Could not start the payment. Please try again.')
    })
  }

  // (1)(3)(5) /api/dodo/checkout?price=india executado
  const compra = async (opts, ip = 'IN', tier = 'basic') => {
    const w = mundo({ trocas, user: { id: 'u1', email: 'cliente@exemplo.in', user_metadata: {} }, profiles: { u1: { signup_country: 'IN' } }, ...opts })
    const res = await w.carrega(F.checkout).GET(fakeReq({ url: `https://www.usekineo.com/api/dodo/checkout?price=india&tier=${tier}`, headers: { 'x-vercel-ip-country': ip } }))
    return { res, ...w }
  }
  await tenta('checkout: IN + cadastro IN → Dodo com o produto indiano do Creator, ₹ e só UPI; evento com país e plano', async () => {
    const { res, fetchCalls, db } = await compra({})
    const b = fetchCalls[0]?.body, ev = db.events.find((e) => e.name === 'india_price_checkout_started')
    return res.kind === 'redirect' && res.status === 307 && fetchCalls.length === 1 && b.product_cart[0].product_id === 'prod_in_c' &&
      b.billing_currency === 'INR' && JSON.stringify(b.allowed_payment_method_types) === '["upi_collect","upi_intent"]' &&
      b.metadata.sku === 'creator_in' && b.metadata.tier === 'basic' && b.metadata.ip_country === 'IN' && b.metadata.signup_country === 'IN' && b.metadata.price_campaign === 'india30_v1' &&
      ev?.metadata?.plan === 'basic' && ev.metadata.ip_country === 'IN' && ev.metadata.signup_country === 'IN' && ev.metadata.currency === 'inr' && ev.metadata.amount_total === 114900 && ev.metadata.credits === 90
  })
  await tenta('checkout: IN sem país no cadastro → abre (Starter, 40)', async () => { const { fetchCalls } = await compra({ profiles: { u1: { signup_country: null } } }, 'IN', 'starter'); return fetchCalls[0]?.body?.product_cart?.[0]?.product_id === 'prod_in_s' && fetchCalls[0].body.metadata.pack_credits === '40' })
  await tenta('checkout: IP de fora → recusa, volta ao /pricing global, não chama a Dodo', async () => { const { res, fetchCalls, db } = await compra({}, 'US'); return res.kind === 'redirect' && /\/pricing\?from=india_price_unavailable/.test(res.url) && fetchCalls.length === 0 && db.events.some((e) => e.name === 'india_price_checkout_refused' && e.metadata.reason === 'ip_not_in') })
  await tenta('checkout: cadastro de fora (US) com IP IN → recusa, não chama a Dodo', async () => { const { res, fetchCalls, db } = await compra({ profiles: { u1: { signup_country: 'US' } } }); return res.kind === 'redirect' && fetchCalls.length === 0 && db.events.some((e) => e.metadata?.reason === 'signup_not_in') })
  await tenta('checkout: interruptor desligado → recusa, não chama a Dodo', async () => { const { res, fetchCalls, db } = await compra({ env: semSwitch }); return res.kind === 'redirect' && fetchCalls.length === 0 && db.events.some((e) => e.metadata?.reason === 'switch_off') })
  await tenta('checkout: depois do fim → recusa', async () => { const { fetchCalls, db } = await compra({ now: Date.parse('2026-12-30T00:00:00Z') }); return fetchCalls.length === 0 && db.events.some((e) => e.metadata?.reason === 'ended') })
  await tenta('checkout: sem um dos produtos → recusa (nada muda sem os ids)', async () => { const { fetchCalls, db } = await compra({ env: semStudio }, 'IN', 'starter'); return fetchCalls.length === 0 && db.events.some((e) => e.metadata?.reason === 'products_missing') })
  await tenta('checkout global: ?tier=creator sem price=india → produto global em USD', async () => {
    const w = mundo({ trocas, env: { ...ENV_ON, DODO_PRODUCT_CREATOR: 'prod_global_c' }, user: { id: 'u1', email: 'cliente@exemplo.in', user_metadata: {} }, profiles: { u1: { signup_country: 'IN' } } })
    await w.carrega(F.checkout).GET(fakeReq({ url: 'https://www.usekineo.com/api/dodo/checkout?tier=creator', headers: { 'x-vercel-ip-country': 'IN' } }))
    const b = w.fetchCalls[0]?.body
    return b?.product_cart?.[0]?.product_id === 'prod_global_c' && b.billing_currency === 'USD' && b.allowed_payment_method_types === undefined
  })

  // (2) webhook executado
  const assinado = (D2, body) => { const id = 'wh_' + Math.random().toString(36).slice(2), ts = String(Math.floor(ANTES_DO_FIM / 1000)); return { 'webhook-id': id, 'webhook-timestamp': ts, 'webhook-signature': 'v1,' + D2.signDodoWebhook(SECRET, id, ts, body) } }
  const webhook = async (w, type, data) => {
    const D2 = w.carrega(F.dodo), body = JSON.stringify({ type, data })
    return (await w.carrega(F.webhook).POST(fakeReq({ url: 'https://www.usekineo.com/api/dodo/webhook', headers: assinado(D2, body), body }))).body
  }
  const md = (sku, tier) => ({ supabase_user_id: 'u1', sku, tier, ip_country: 'IN', signup_country: 'IN', price_campaign: 'india30_v1' })
  await tenta('webhook: compra do Creator indiano soma 90 (não 150) e marca plano; reenvio com o mesmo id não soma de novo', async () => {
    const w = mundo({ trocas, profiles: { u1: { video_credits: 5, plan: 'free', is_pro: false, dodo_subscription_id: null } } })
    const r1 = await webhook(w, 'subscription.active', { subscription_id: 'sub_in_1', metadata: md('creator_in', 'basic'), billing: { country: 'IN' } })
    const r2 = await webhook(w, 'subscription.active', { subscription_id: 'sub_in_1', metadata: md('creator_in', 'basic'), billing: { country: 'IN' } })
    const p = w.db.profiles.u1, ev = w.db.events.find((e) => e.name === 'india_price_subscription_granted')
    return r1.india === true && r2.resumed === true && p.video_credits === 5 + P.INDIA_CREDITS.basic && p.plan === 'basic' && p.is_pro === true && p.has_paid === true && p.dodo_subscription_id === 'sub_in_1' &&
      ev?.metadata?.plan === 'basic' && ev.metadata.ip_country === 'IN' && ev.metadata.signup_country === 'IN' && ev.metadata.credits === 90
  })
  await tenta('webhook: renovação do Studio indiano deixa o saldo em 190 (absoluto), 1 token de Studio', async () => {
    const w = mundo({ trocas, profiles: { u1: { video_credits: 3, plan: 'pro', is_pro: true, dodo_subscription_id: 'sub_in_2' } } })
    await webhook(w, 'subscription.renewed', { subscription_id: 'sub_in_2', metadata: md('studio_in', 'pro') })
    return w.db.profiles.u1.video_credits === P.INDIA_CREDITS.pro && w.db.profiles.u1.cinematic_tokens === 1
  })
  await tenta('webhook: renovação indiana DEPOIS do fim do teste segue com os créditos indianos (pelo produto)', async () => {
    const w = mundo({ trocas, env: semSwitch, now: Date.parse('2027-01-10T00:00:00Z'), profiles: { u1: { video_credits: 0, plan: 'starter', is_pro: true, dodo_subscription_id: 'sub_in_3' } } })
    const D2 = w.carrega(F.dodo), body = JSON.stringify({ type: 'subscription.renewed', data: { subscription_id: 'sub_in_3', metadata: md('starter_in', 'starter') } })
    const id = 'wh_late', ts = String(Math.floor(Date.parse('2027-01-10T00:00:00Z') / 1000))
    await w.carrega(F.webhook).POST(fakeReq({ url: 'https://x/api/dodo/webhook', headers: { 'webhook-id': id, 'webhook-timestamp': ts, 'webhook-signature': 'v1,' + D2.signDodoWebhook(SECRET, id, ts, body) }, body }))
    return w.db.profiles.u1.video_credits === P.INDIA_CREDITS.starter
  })
  await tenta('webhook: cobrança indiana com país de fora → india_price_leak, sem crédito automático', async () => {
    const w = mundo({ trocas, profiles: { u1: { video_credits: 0, plan: 'free', is_pro: false, dodo_subscription_id: null } } })
    const r = await webhook(w, 'subscription.active', { subscription_id: 'sub_x', metadata: md('studio_in', 'pro'), billing: { country: 'US' } })
    return r.held === 'india_price_leak' && w.db.profiles.u1.video_credits === 0 && w.db.profiles.u1.is_pro === false && w.db.events.some((e) => e.name === 'india_price_leak')
  })
  await tenta('webhook: assinatura GLOBAL do Creator continua dando TIER_CREDITS.basic', async () => {
    const w = mundo({ trocas, profiles: { u1: { video_credits: 0, plan: 'free', is_pro: false, dodo_subscription_id: null } } })
    await webhook(w, 'subscription.active', { subscription_id: 'sub_g', metadata: { supabase_user_id: 'u1', sku: 'creator', tier: 'basic' } })
    return w.db.profiles.u1.video_credits === P.TIER_CREDITS.basic
  })
  await tenta('webhook: payment_success leva país do cadastro e a campanha', async () => {
    const w = mundo({ trocas, profiles: { u1: { video_credits: 0 } } })
    await webhook(w, 'payment.succeeded', { payment_id: 'pay_1', subscription_id: 'sub_in_1', currency: 'INR', total_amount: 135582, tax: 20682, metadata: md('creator_in', 'basic') })
    const e = w.db.events.find((x) => x.name === 'payment_success')
    return e?.metadata?.signup_country === 'IN' && e.metadata.price_campaign === 'india30_v1' && e.metadata.ip_country === 'IN' && e.metadata.tier === 'basic'
  })
  // [revisor 09/12] o MRR e as vendas do /admin leem amount_total como centavos de US$ (só convertem brl): INR tem de chegar convertido
  await tenta('webhook: payment_success em INR grava centavos de US$ sem GST (₹1.149 → 1306) e o cobrado ao lado', async () => {
    const w = mundo({ trocas, profiles: { u1: { video_credits: 0 } } })
    await webhook(w, 'payment.succeeded', { payment_id: 'pay_2', subscription_id: 'sub_in_1', currency: 'INR', total_amount: 135582, tax: 20682, metadata: md('creator_in', 'basic') })
    const m = w.db.events.find((x) => x.name === 'payment_success')?.metadata
    return m?.currency === 'usd' && m.amount_total === Math.round(114900 / P.INR_PER_USD_HOUSE) && m.charged_currency === 'inr' && m.charged_amount_minor === 135582
  })
  await tenta('webhook: payment_success em USD continua igual', async () => {
    const w = mundo({ trocas, profiles: { u1: { video_credits: 0 } } })
    await webhook(w, 'payment.succeeded', { payment_id: 'pay_3', subscription_id: 'sub_g', currency: 'USD', total_amount: 1900, metadata: { supabase_user_id: 'u1', sku: 'creator', tier: 'basic' } })
    const m = w.db.events.find((x) => x.name === 'payment_success')?.metadata
    return m?.currency === 'usd' && m.amount_total === 1900 && m.charged_currency === undefined
  })
  // [revisor 09/12] o link estático da Dodo (/buy/<produto>?metadata_sku=...) deixa o comprador escrever o metadata: o PRODUTO manda
  await tenta('webhook: produto indiano do Studio com metadata sku global "studio" → india_price_leak, nada de 320', async () => {
    const w = mundo({ trocas, profiles: { u1: { video_credits: 0, plan: 'free', is_pro: false, dodo_subscription_id: null } } })
    const r = await webhook(w, 'subscription.active', { subscription_id: 'sub_f', product_id: 'prod_in_p', metadata: { supabase_user_id: 'u1', sku: 'studio', tier: 'pro' }, billing: { country: 'IN' } })
    return r.held === 'india_price_leak' && w.db.profiles.u1.video_credits === 0 && w.db.profiles.u1.is_pro === false && w.db.events.some((e) => e.name === 'india_price_leak' && e.metadata.reason === 'product_sku_mismatch')
  })
  await tenta('webhook: produto indiano do Starter com metadata "studio_in" → india_price_leak (não sobe para 190)', async () => {
    const w = mundo({ trocas, profiles: { u1: { video_credits: 0, plan: 'free', is_pro: false, dodo_subscription_id: null } } })
    const r = await webhook(w, 'subscription.active', { subscription_id: 'sub_f2', product_id: 'prod_in_s', metadata: md('studio_in', 'pro'), billing: { country: 'IN' } })
    return r.held === 'india_price_leak' && w.db.profiles.u1.video_credits === 0
  })
  await tenta('webhook: produto indiano com o metadata certo → concede (com product_id no payload)', async () => {
    const w = mundo({ trocas, profiles: { u1: { video_credits: 0, plan: 'free', is_pro: false, dodo_subscription_id: null } } })
    await webhook(w, 'subscription.active', { subscription_id: 'sub_ok', product_id: 'prod_in_c', metadata: md('creator_in', 'basic'), billing: { country: 'IN' } })
    return w.db.profiles.u1.video_credits === P.INDIA_CREDITS.basic
  })

  // (6) tela
  const pr = texto(F.pricing)
  checa('tela: nenhum preço em ₹ digitado fora de comentário (o rótulo vem do /api/geo)', !/₹\s?\d/.test(pr.replace(/^\s*\/\/.*$/gm, '')))
  checa('tela: o preço indiano só acende com india_offer do servidor (estado começa null)', /useState<IndiaOffer0912 \| null>\(null\)/.test(pr) && /setIndiaOffer\(offer\)/.test(pr))
  checa('tela: o link vai ao checkout indiano do servidor', /\/api\/dodo\/checkout\?price=india&tier=\$\{plan\.tier\}/.test(pr))
  // KINEO-PRECOS-CARTAS-2312: a página pública tem um cartão por plano; o preço em ₹ entra na nota dele (e na entrada da prévia).
  checa('tela: o preço em ₹ no cartão de cada plano e na entrada da prévia', /:\s*indiaPlanNote0912\(tier\)\}\s+renewal=\{[^\n]+\}\s+filmCost=\{[^\n]+\}\s+envioNativo=\{watchPricing \|\| planSwitch\.subscribed \? undefined : acaoNativa\(tier\)\}\s+ctaLabel=/.test(pr) && /\{props\.note \? <div className="pc-nota">\{props\.note\}<\/div> : null\}/.test(texto('components/pricing/PlanoEmCartas.tsx')) &&
    (pr.match(/note=\{indiaPlanNote0912/g) || []).length === 1 && texto('components/pricing/PricingPlanEntry.tsx').includes('{note ? note(tier) : null}'))
  checa('tela: o botão de compra global continua (handleBuy no cartão)', /onBuy=\{\(\) => handleBuy\(tier\)\}/.test(pr))
  checa('eventos de checkout e concessão indianos são só do servidor', ['india_price_checkout_started', 'india_price_checkout_refused', 'india_price_subscription_granted', 'india_price_leak'].every((n) => texto(F.events).includes(`'${n}'`)))
  return falhas
}

const MUTANTES = {
  'cartão sem o preço indiano': { [F.pricing]: t => t.replace('indiaPlanNote0912(tier)', 'undefined') },
  'prévia perde o preço indiano': { [F.pricing]: t => t.replace('note={indiaPlanNote0912}', 'note={undefined}') },
  'cadastro ignorado na decisão': { [F.india]: (t) => t.replace("if (signup !== null && signup !== 'IN') return { ok: false, reason: 'signup_not_in' }", '') },
  'IP ignorado na decisão': { [F.india]: (t) => t.replace("if (pais(input.ipCountry) !== 'IN') return { ok: false, reason: 'ip_not_in' }", '') },
  'interruptor ligado por padrão': { [F.india]: (t) => t.replace(".toLowerCase() !== 'on') return 'switch_off'", ".toLowerCase() === 'never') return 'switch_off'") },
  'data de fim ignorada': { [F.india]: (t) => t.replace('nowMs >= ends', 'false') },
  'oferta com produto faltando': { [F.india]: (t) => t.replace("if (missing.length > 0) return { ok: false, reason: 'products_missing', missingEnv: missing }", '') },
  'Creator indiano com 150 créditos': { [F.preco]: (t) => t.replace('INDIA_CREDITS: Readonly<Record<CheckoutTier, number>> = { starter: 40, basic: 90,', 'INDIA_CREDITS: Readonly<Record<CheckoutTier, number>> = { starter: 40, basic: 150,') },
  'bloco indiano mexe no Starter global': { [F.preco]: (t) => t + '\n;(TIER_PRICES as any).starter.usd = 549\n' },
  'webhook sem o ramo indiano': { [F.webhook]: (t) => t.replace('if (skuIn && subscriptionId) {', 'if (false) {') },
  'webhook dá o grant global ao produto indiano': { [F.india]: (t) => t.replace('return INDIA_CREDITS[DODO_INDIA_SKU_TO_TIER[sku]]', 'return [40, 150, 470][DODO_INDIA_SKUS.indexOf(sku)]') },
  'renovação soma em vez de zerar': { [F.grant]: (t) => t.replace('const after = input.renewal ? credits : before + credits', 'const after = before + credits') },
  'vazamento ganha crédito': { [F.webhook]: (t) => t.replace("if (productMismatch || (billingCountry !== null && billingCountry !== 'IN')) {", 'if (productMismatch) {') },
  'checkout pula a decisão do cadastro': { [F.checkout]: (t) => t.replace('if (!eligible.ok) return refuse(eligible.reason, user.id, signupCountry)', '') },
  'checkout pula o portão do interruptor': { [F.checkout]: (t) => t.replace('if (!ready.ok) return refuse(ready.reason, null, null, { missing_env: ready.missingEnv })', '').replace('if (!eligible.ok) return refuse(eligible.reason, user.id, signupCountry)', '') },
  'Dodo aceita cartão no preço indiano': { [F.india]: (t) => t.replace("INDIA_PAYMENT_METHODS = ['upi_collect', 'upi_intent']", "INDIA_PAYMENT_METHODS = ['upi_collect', 'upi_intent', 'credit', 'debit']") },
  'país da cobrança editável': { [F.india]: (t) => t.replace('allow_customer_editing_country: false', 'allow_customer_editing_country: true') },
  'geo mostra a oferta sem conferir o cadastro': { [F.geo]: (t) => t.replace('return indiaPriceEligibility({ ipCountry, signupCountry }).ok ? indiaOfferForDisplay() : null', 'return indiaOfferForDisplay()') },
  'geo mostra a oferta com o interruptor desligado': { [F.geo]: (t) => t.replace("if (ipCountry !== 'IN' || dodoMode() !== 'live' || !indiaOfferReady().ok) return null", "if (ipCountry !== 'IN') return null").replace('return indiaPriceEligibility({ ipCountry, signupCountry }).ok ? indiaOfferForDisplay() : null', 'return indiaOfferForDisplay()') },
  'tela digita o preço em ₹': { [F.pricing]: (t) => t.replace('India price: {plan.priceLabel}/month {plan.taxLabel}', 'India price: ₹549/month {plan.taxLabel}') },
  'GST incluso sem baixar os créditos': { [F.preco]: (t) => t.replace('INDIA_PRICE_TAX_INCLUSIVE = false', 'INDIA_PRICE_TAX_INCLUSIVE = true') },
  'payment_success em INR sem conversão': { [F.webhook]: (t) => t.replace("if (currency !== 'inr') return { amount_total: charged, currency }", 'return { amount_total: charged, currency }') },
  'webhook confia no metadata e não no produto': { [F.webhook]: (t) => t.replace("const productSkuIn = indiaSkuForProductId(str(data, 'product_id'))", 'const productSkuIn = null as null | ReturnType<typeof indiaSkuForProductId>') },
  'produto indiano com metadata trocado ganha': { [F.webhook]: (t) => t.replace('const productMismatch = productSkuIn !== null && metaSkuIn !== productSkuIn', 'const productMismatch = false') },
  'payment_success sem país do cadastro': { [F.webhook]: (t) => t.replace("signup_country: dodoMetadataString(data, 'signup_country'), // KINEO-INDIA-B-0912 — o corte", "// KINEO-INDIA-B-0912 — o corte") },
}

const base = await avalia()
console.log(`original: ${base.length === 0 ? 'VERDE' : 'VERMELHO'}`)
for (const f of base) console.log('  ✗', f)
let mortos = 0
for (const [nome, trocas] of Object.entries(MUTANTES)) {
  for (const [rel, fn] of Object.entries(trocas)) if (fn(lf(rel)) === lf(rel)) { console.log(`  ✗ mutante "${nome}" não achou o trecho em ${rel}`); base.push(`mutante sem alvo: ${nome}`) }
  const r = await avalia(trocas)
  if (r.length > 0) mortos++
  else console.log(`  ✗ mutante sobreviveu: ${nome}`)
}
console.log(`mutantes mortos: ${mortos}/${Object.keys(MUTANTES).length}`)
process.exit(base.length === 0 && mortos === Object.keys(MUTANTES).length ? 0 : 1)

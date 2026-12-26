// KINEO-CREDITO-POR-SEGUNDO-2612 — prova da mudança "um crédito, um segundo". Cada parte roda o código de verdade e traz contraprovas: o mesmo exame,
// com uma linha do código estragada de propósito, tem de acusar. Sem rede, sem banco de fora, sem chave.
// Uso: node scripts/test-credito-por-segundo-2612.mjs            (tudo)
//      node scripts/test-credito-por-segundo-2612.mjs regra      (só as partes cujo nome começa assim)
//      node scripts/test-credito-por-segundo-2612.mjs pedido 0   (só o exame), pedido 2/5 (só essa fatia das contraprovas), pedido montagem (só essa cena)
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { bancoDoCredito, cenasDoPedido } from './test-support/pedido-credito-2612.mjs'
import { ENV_FALSO, bancoFalso } from './test-support/rota-do-filme-2412.mjs'
import { telasDoCredito } from './test-support/telas-credito-2612.mjs'
import ts from 'typescript'

const ler = (arquivo) => fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n')
const partes = []
/** exame(m, cena): m.load(opcoes) carrega o TypeScript do site e m.fonte(arquivo) lê o texto, os dois já com a contraprova aplicada. `cena` = só aquele pedaço. */
const parte = (nome, exame, contraprovas) => partes.push({ nome, exame, contraprovas })
function mundo(troca) {
  const aplica = (arquivo, texto) => {
    if (!troca || arquivo !== troca[1]) return texto
    assert.equal(texto.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única em ${arquivo}`)
    return texto.replace(troca[2], () => troca[3])
  }
  return { load: (opcoes = {}) => createOfflineLoader({ ...opcoes, source: aplica }), fonte: (arquivo) => aplica(arquivo, ler(arquivo)), source: aplica }
}

const REGRA = 'lib/credits/regraDoCredito2701.ts', CUSTO = 'lib/credits/engineCost.ts'
const VIRADA = Date.UTC(2027, 0, 1, 5, 0, 0) // meia-noite em Nova York (UTC-5 em janeiro)

// ── 1. a regra: quem nasce em qual, e como se lê ────────────────────────────────────────────────────────────────────────────────
parte('regra', ({ load }) => {
  const R = load()(REGRA)
  assert.equal(R.VIRADA_DO_CREDITO_2701_MS, VIRADA)
  assert.equal(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', dateStyle: 'short', timeStyle: 'medium' }).format(R.VIRADA_DO_CREDITO_2701_MS), '1/1/27, 12:00:00 AM')
  // antes da virada nada muda, para ninguém; a partir dela, só quem chega
  for (const antes of [0, Date.UTC(2026, 11, 26), VIRADA - 60_000, VIRADA - 1]) assert.equal(R.regraDeQuemChega(antes), 'filme', String(antes))
  for (const depois of [VIRADA, VIRADA + 1, Date.UTC(2027, 5, 1)]) assert.equal(R.regraDeQuemChega(depois), 'segundo', String(depois))
  for (const ilegivel of [NaN, undefined, null, Date.parse('x')]) assert.equal(R.regraDeQuemChega(ilegivel), 'filme', String(ilegivel))
  // a chave desligada: ninguém mais nasce em 'segundo', em data nenhuma, e quem já está nela continua lendo 'segundo'
  assert.equal(R.regraDeQuemChega(VIRADA + 1, false), 'filme')
  assert.equal(R.lerRegraDoCredito('segundo'), 'segundo')
  for (const x of [null, undefined, '', 'filme', 'Segundo', 'segundo ', 'SEGUNDO', true, 1, {}, ['segundo'], { credit_rule: 'segundo' }]) assert.equal(R.lerRegraDoCredito(x), 'filme', JSON.stringify(x))
  // o carimbo: em 'filme' não vai nada, e é isso que deixa tudo o que sai antes da virada igual ao de hoje
  assert.equal(JSON.stringify(R.carimboDaRegra('filme')), '{}'); assert.equal(JSON.stringify(R.carimboDaRegra('segundo')), '{"credit_rule":"segundo"}')
  // a cota: só o Starter muda
  const { TIER_CREDITS } = load()('lib/checkoutPricing.ts')
  assert.deepEqual([TIER_CREDITS.starter, TIER_CREDITS.basic, TIER_CREDITS.pro, TIER_CREDITS.business], [40, 150, 320, 500])
  for (const t of Object.keys(TIER_CREDITS)) { assert.equal(R.creditosDoPlano(t, 'filme'), TIER_CREDITS[t], t); assert.equal(R.creditosDoPlano(t, 'segundo'), t === 'starter' ? 60 : TIER_CREDITS[t], t) }
  // a assinatura sem carimbo segue a conta de hoje, inclusive a cota antiga de quem pagou outro preço (470 do Studio de US$ 59)
  for (const m of [null, undefined, {}, { credit_rule: 'filme' }, { credit_rule: 'outra' }]) { assert.equal(R.cotaDaAssinatura('pro', m, 470), 470); assert.equal(R.cotaDaAssinatura('starter', m, 40), 40) }
  assert.equal(R.cotaDaAssinatura('starter', { credit_rule: 'segundo' }, 40), 60); assert.equal(R.cotaDaAssinatura('basic', { credit_rule: 'segundo' }, 150), 150)
}, [
  ['a virada adianta uma hora', REGRA, '2027-01-01T05:00:00Z', '2027-01-01T04:00:00Z'],
  ['a virada na meia-noite de Londres', REGRA, '2027-01-01T05:00:00Z', '2027-01-01T00:00:00Z'],
  ['a virada só vale um instante depois', REGRA, 'quandoMs >= VIRADA', 'quandoMs > VIRADA'],
  ['a chave desligada não desliga', REGRA, 'return ligado && quandoMs', 'return quandoMs'],
  ['qualquer texto vira segundo', REGRA, "return valor === 'segundo' ? 'segundo' : 'filme'", "return valor ? 'segundo' : 'filme'"],
  ['o carimbo sai também em filme', REGRA, "? { credit_rule: 'segundo' } : {}", "? { credit_rule: 'segundo' } : { credit_rule: 'filme' as never }"],
  ['o Starter fica com 40', REGRA, 'STARTER_CREDITOS_POR_SEGUNDO_2701 = 60', 'STARTER_CREDITOS_POR_SEGUNDO_2701 = 40'],
  ['todo plano ganha 60', REGRA, "regra === 'segundo' && tier === 'starter' ?", "regra === 'segundo' ?"],
  ['a cota antiga some', REGRA, ': contaDeHoje', ': creditosDoPlano(tier, regra)'],
])

// ── 2. o preço do filme ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// A tabela de hoje, tirada da main a57672199 antes da mudança (conta paga, sem a chave do Kling 4 pago).
const SEGUNDOS = [8, 10, 15, 16, 30, 35, 45, 60, 75, 90, 180, 240]
const HOJE = {
  fast: [1, 1, 2, 2, 3, 3, 4, 5, 7, 8, 15, 15], basic: [2, 2, 2, 3, 4, 5, 6, 8, 10, 12, 24, 24], basic_ai: [2, 2, 2, 3, 4, 5, 6, 8, 10, 12, 24, 24], pro: [2, 2, 3, 3, 5, 6, 8, 10, 13, 15, 30, 30],
  cinematic_ai: [6, 6, 10, 10, 18, 21, 27, 35, 44, 53, 105, 105], cinematic_kling: [13, 13, 19, 20, 38, 44, 57, 75, 94, 113, 225, 225], cinematic_veo: [17, 17, 25, 27, 50, 59, 75, 100, 125, 150, 300, 300],
  cinematic_sora: [17, 17, 25, 27, 50, 59, 75, 100, 125, 150, 300, 300], cinematic_hollywood: [25, 25, 38, 40, 75, 88, 113, 150, 188, 225, 450, 450], cinematic_h3: [8, 8, 12, 12, 23, 27, 34, 45, 57, 68, 135, 135],
  cinematic_h3max: [10, 10, 15, 16, 30, 35, 45, 60, 75, 90, 180, 180], cinematic_omni: [25, 25, 38, 40, 75, 88, 113, 150, 188, 225, 450, 450], cinematic_s25: [25, 25, 38, 40, 75, 88, 113, 150, 188, 225, 450, 450],
  avatar: [19, 19, 28, 30, 55, 65, 83, 110, 138, 165, 330, 330], presenter: [12, 12, 18, 19, 35, 41, 53, 70, 88, 105, 210, 210],
}
const POR_SEGUNDO = [10, 10, 15, 16, 30, 35, 45, 60, 75, 90, 180, 180]
parte('custo', ({ load }) => {
  const { creditCostForDuration: custo } = load()(CUSTO)
  for (const [q, tabela] of Object.entries(HOJE)) SEGUNDOS.forEach((s, i) => {
    for (const pago of [true, false]) {
      const hoje = q === 'fast' && !pago ? 0 : tabela[i]
      assert.equal(custo(q, pago, s), hoje, `${q} ${s} s sem dizer a regra`)
      assert.equal(custo(q, pago, s, 'filme'), hoje, `${q} ${s} s em 'filme'`)
      assert.equal(custo(q, pago, s, 'segundo'), q === 'cinematic_ai' ? POR_SEGUNDO[i] : hoje, `${q} ${s} s em 'segundo'`)
    }
  })
  assert.equal(custo('cinematic_ai', true, 15.2, 'segundo'), 16, 'arredonda para cima'); assert.equal(custo('cinematic_ai', true, NaN, 'segundo'), 60, 'duração ilegível vale 60 s, como hoje')
  // o que cabe em cada plano, com os números que o dono aprovou
  const { creditosDoPlano } = load()(REGRA), cabem = (t, r) => [15, 30, 60].map((s) => Math.floor(creditosDoPlano(t, r) / custo('cinematic_ai', true, s, r)))
  assert.deepEqual([cabem('starter', 'filme'), cabem('starter', 'segundo')], [[4, 2, 1], [4, 2, 1]]); assert.deepEqual([cabem('basic', 'filme'), cabem('basic', 'segundo')], [[15, 8, 4], [10, 5, 2]]); assert.deepEqual([cabem('pro', 'filme'), cabem('pro', 'segundo')], [[32, 17, 9], [21, 10, 5]])
  // a imagem em 1080p segue sendo o dobro, e a conta assinada fecha nas duas regras, também no filme que encurtou
  const H = load()('lib/create/hd1080Filme2412.ts')
  for (const r of ['filme', 'segundo']) {
    const p = (s) => custo('cinematic_ai', true, s, r)
    for (const s of [30, 60]) { assert.equal(H.sobretaxaHd1080_2412(p(s), s, true), p(s)); assert.equal(H.sobretaxaAssinadaDoHd1080_2412({ ...H.reciboDoHd1080_2412(p(s) * 2, s, s, p), duration: s }, p(s) * 2), p(s), `${r} ${s}`) }
    assert.equal(p(60) * 2 - H.sobretaxaAssinadaDoHd1080_2412({ ...H.reciboDoHd1080_2412(p(60) * 2, 60, 35, p), duration: 35 }, p(60) * 2), p(35), `${r}: encurtou de 60 para 35 s`)
  }
  // o Kling 4 pago não muda, com a chave dele ligada
  const comKling4 = load({ env: { KLING4_PAID_LIVE: 'true' } })(CUSTO).creditCostForDuration
  for (const r of ['filme', 'segundo']) assert.deepEqual([15, 30, 60].map((s) => comKling4('cinematic_hollywood', true, s, r)), [45, 80, 150], r)
}, [
  ['quem não diz a regra cai em segundo', CUSTO, "regra: 'filme' | 'segundo' = 'filme'", "regra: 'filme' | 'segundo' = 'segundo'"],
  ['os outros motores também mudam', CUSTO, "if (quality === 'cinematic_ai' && regra === 'segundo') return", "if (regra === 'segundo') return"],
  ['arredonda para baixo', CUSTO, "regra === 'segundo') return Math.ceil(clamped)", "regra === 'segundo') return Math.floor(clamped)"],
  ['o filme de 15 s segue a 10', CUSTO, "if (quality === 'cinematic_ai' && regra === 'segundo') return", "if (quality === 'cinematic_ai' && regra === 'segundo' && seconds !== 15) return"],
  ['a conta de segundo vaza para filme', CUSTO, "if (quality === 'cinematic_ai' && regra === 'segundo') return", "if (quality === 'cinematic_ai') return"],
])

// ── 3. o caixa ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// A abertura da sessão, a compra (logada e sem login), a renovação e a troca de plano, com as rotas de verdade: scripts/test-support/caixa-credito-2612.mjs.
parte('caixa', () => { try { execFileSync(process.execPath, ['--max-old-space-size=900', 'scripts/test-compra-sem-login-2026-10-06.mjs', '--credito-por-segundo-2612'], { encoding: 'utf8', stdio: 'pipe' }) } catch (e) { throw new Error(String(e.stdout ?? '') + String(e.stderr ?? e.message)) } }, [])

/** Banco de mentira: tabelas em memória, só com o que estas rotas usam. `falhas` = quantas leituras da regra ainda dão erro; `semColuna` = a migração não rodou. */
function banco(tabelas, { falhas = 0, semColuna = false } = {}) {
  const escritas = []
  return { tabelas, escritas, from(t) {
    const onde = []; let muda = null, cols = ''
    const roda = () => {
      if (t === 'profiles' && cols === 'credit_rule') { if (semColuna) return { data: null, error: { code: '42703' } }; if (falhas > 0) { falhas--; return { data: null, error: { code: '57014', message: 'timeout' } } } }
      const l = (tabelas[t] ??= []).filter((x) => onde.every((f) => f(x)))
      if (muda && l.length) { l.forEach((x) => Object.assign(x, muda)); escritas.push([t, muda]) }
      return { data: l.map((x) => ({ ...x })), error: null }
    }
    const um = async () => { const r = roda(); return r.error ? r : { data: r.data[0] ?? null, error: null } }
    const q = { select: (c) => { if (!muda) cols = c; return q }, eq: (c, v) => (onde.push((x) => (x[c] ?? null) === v), q), is: (c, v) => (onde.push((x) => (x[c] ?? null) === v), q), in: (c, vs) => (onde.push((x) => vs.includes(x[c])), q),
      order: () => q, limit: () => q, range: () => q, update: (p) => { muda = p; return q }, insert: async (r) => { (tabelas[t] ??= []).push(r); escritas.push([t, r]); return { data: null, error: null } }, single: um, maybeSingle: um, then: (a, b) => Promise.resolve(roda()).then(a, b) }
    return q
  } }
}
/** Os filtros que só o filme da semana usa (datas, contagem, metadata->>), por cima do banco de mentira. */
const comFiltros = (db) => (t) => {
  const q = db.from(t), campo = (x, c) => (c.includes('->>') ? x.metadata?.[c.split('->>')[1]] : x[c]), onde = []; let conta = false, limite = Infinity, muda = null
  const linhas = () => (db.tabelas[t] ?? []).filter((x) => onde.every((f) => f(x))).slice(0, limite)
  const p = { select: (_c, o) => { conta ||= Boolean(o?.count); return p }, update: (v) => { muda = v; return p }, eq: (c, v) => (onde.push((x) => campo(x, c) === v), p), neq: (c, v) => (onde.push((x) => campo(x, c) !== v), p), in: (c, vs) => (onde.push((x) => vs.includes(campo(x, c))), p), gte: (c, v) => (onde.push((x) => campo(x, c) >= v), p), lt: (c, v) => (onde.push((x) => campo(x, c) < v), p), lte: (c, v) => (onde.push((x) => campo(x, c) <= v), p), not: () => p, order: () => p, range: () => p, limit: (n) => { limite = n; return p },
    maybeSingle: async () => ({ data: linhas()[0] ?? null, error: null }), insert: (r) => q.insert(r), then: (a, b) => { const l = linhas(); if (muda) l.forEach((x) => Object.assign(x, muda)); return Promise.resolve({ data: l, error: null, count: conta ? l.length : null }).then(a, b) } }
  return p
}
const pessoa = (marca = {}) => ({ id: '00000000-0000-4000-8000-00000000000a', email: 'a@exemplo.test', plan: 'free', is_pro: false, video_credits: 15, ...marca })
const U = pessoa().id, CHAVES = { NEXT_PUBLIC_SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y', CRON_SECRET: 'z' }

// ── 3b. PayPal, Dodo e Apple: a cota segue a regra que a conta já tem; a compra por eles não escreve a regra ─────────────────────
const DODO = 'lib/payments/grant.ts', PAYPAL = 'lib/paypal.ts', APPLE = 'lib/payments/apple/apply.ts', APPLE_SRV = 'lib/payments/apple/server.ts', APPLE_ANO = 'app/api/cron/apple-annual-refill/route.ts', CONTA = 'lib/credits/regraDaConta2701.ts'
const APPLE_LIB = { '@apple/app-store-server-library': { Environment: {}, SignedDataVerifier: class {}, VerificationException: class extends Error {}, VerificationStatus: {} } }
parte('trilhos', async ({ load }) => {
  const L = load({ mocks: APPLE_LIB, env: CHAVES })
  const dodo = L(DODO), paypal = L(PAYPAL), { handleSignedTransaction } = L(APPLE), { appleDeps } = L(APPLE_SRV), { regraDaConta } = L(CONTA)
  const compra = {
    dodo: (db) => dodo.grantSubscriptionPlan(db, { userId: U, tier: 'starter', subscriptionId: 's', subscriptionColumn: 'dodo_subscription_id', valorPagoUsdMinor: 900 }),
    paypal: (db) => paypal.activateSubscription(db, U, 'starter', 's', 900),
    apple: async (db) => {
      const agora = Date.now(), tx = { environment: 'Production', productId: 'com.usekineo.app.starter.monthly', transactionId: 't', originalTransactionId: 'o', purchaseDate: agora, expiresDate: agora + 30 * 86_400_000, signedDate: agora, type: 'Auto-Renewable Subscription', inAppOwnershipType: 'PURCHASED', appAccountToken: U, price: 9000, currency: 'USD' }
      const jws = ['{}', JSON.stringify(tx), 'x'].map((x) => Buffer.from(x).toString('base64url')).join('.')
      db.rpc = async (_n, a) => { const c = db.tabelas.profiles[0]; c.video_credits += a.p_credits; return { data: { state: 'granted', after: c.video_credits }, error: null } }
      const r = await handleSignedTransaction(jws, U, { ...appleDeps(db, '/teste'), verifierFor: () => ({ transaction: async () => tx }) }); if (r.status !== 200) throw new Error('apple ' + r.status)
    },
  }
  for (const [trilho, faz] of Object.entries(compra)) {
    for (const [marca, cota, opcoes] of [[{ credit_rule: 'segundo' }, 60], [{ credit_rule: null }, 40], [{}, 40, { semColuna: true }]]) {
      const db = banco({ profiles: [pessoa(marca)] }, opcoes); await faz(db)
      assert.equal(db.tabelas.profiles[0].video_credits, 15 + cota, `${trilho} ${JSON.stringify(marca)}`); assert.equal(db.tabelas.profiles[0].credit_rule, marca.credit_rule, trilho)
    }
    const db = banco({ profiles: [pessoa({ credit_rule: 'segundo' })] }, { falhas: 1 })
    await assert.rejects(faz(db), (e) => (trilho === 'apple' ? /apple 500/.test(e.message) : trilho === 'paypal' ? e instanceof L('lib/payments/alternative.ts').GrantNotAppliedError : e instanceof dodo.RetryableGrantError), `${trilho} sem leitura`)
    assert.equal(db.tabelas.profiles[0].video_credits, 15, `${trilho} não concede no escuro`); await faz(db); assert.equal(db.tabelas.profiles[0].video_credits, 75, `${trilho} no reenvio`)
  }
  { const db = banco({ profiles: [pessoa({ credit_rule: 'segundo', video_credits: 2 })] }); await dodo.renewSubscriptionCredits(db, { userId: U, tier: 'starter', subscriptionId: 's', subscriptionColumn: 'dodo_subscription_id', valorPagoUsdMinor: 900 }); assert.equal(db.tabelas.profiles[0].video_credits, 60, 'renovação da Dodo') }
  assert.equal(await regraDaConta(banco({ profiles: [] }), U), 'filme'); assert.equal(await regraDaConta({ from() { throw new Error('fora do ar') } }, U), null)
  // a recarga mensal do anual da Apple
  for (const [marca, cota] of [[{ credit_rule: 'segundo' }, 60], [{}, 40]]) {
    const inicio = new Date(Date.now() - 40 * 86_400_000).toISOString(), fim = new Date(Date.now() + 300 * 86_400_000).toISOString(), pedidos = []
    const db = Object.assign(banco({ profiles: [pessoa(marca)], apple_subscriptions: [{ environment: 'Production', original_transaction_id: 'o', product_id: 'com.usekineo.app.starter.yearly', yearly: true, status: 'active', period_started_at: inicio, expires_at: fim, grace_until: null, last_transaction_id: 't', user_id: U }] }), { rpc: async (nome, a) => { pedidos.push([nome, a.p_credits]); return { data: { state: 'granted' }, error: null } } })
    const rota = load({ mocks: { ...APPLE_LIB, 'next/server': { NextResponse: { json: (b, i) => ({ body: b, status: i?.status ?? 200 }) } }, '@supabase/supabase-js': { createClient: () => db } }, env: { ...CHAVES, KINEO_APPLE_PURCHASE: 'enabled' } })(APPLE_ANO)
    const r = await rota.GET({ headers: { get: () => 'Bearer z' }, nextUrl: new URL('https://x.test/?confirm=SEND') })
    assert.equal(r.status, 200); assert.equal(JSON.stringify(pedidos), JSON.stringify([['apple_refill_month', cota]]), 'recarga do anual da Apple')
  }
}, [
  ['a Dodo ignora a regra', DODO, 'return await cotaPelaConta(admin, input.userId, input.tier, creditosDoTrilhoAlternativo0812(input.tier, input.valorPagoUsdMinor))', 'return creditosDoTrilhoAlternativo0812(input.tier, input.valorPagoUsdMinor)'],
  ['o PayPal ignora a regra', PAYPAL, 'return await cotaPelaConta(admin, userId, tier, paypalPlanCreditsFor(tier, valorPagoUsdMinor))', 'return paypalPlanCreditsFor(tier, valorPagoUsdMinor)'],
  ['o PayPal fica preso quando a leitura falha', PAYPAL, "throw new GrantNotAppliedError('payment_profile_unavailable')", "throw new Error('credit_rule_unavailable')"],
  ['a Apple ignora a regra', APPLE, 'p_credits: await deps.creditsFor(p.userId, p.product)', 'p_credits: p.product.credits'],
  ['o anual da Apple ignora a regra', APPLE_ANO, 'p_credits: credits })', 'p_credits: product.credits })'],
  ['leitura que falha vira filme', CONTA, "'PGRST204' ? 'filme' : null", "'PGRST204' ? 'filme' : 'filme'"],
  ['banco sem a coluna derruba a compra', CONTA, "error.code === '42703' || error.code === 'PGRST204' ? 'filme' : null", 'null'],
])

// ── 3c. a assinatura no resto do ano: recarga mensal do anual, troca para o anual, Business e resgate para o Starter ──────────────
const RECARGA = 'app/api/cron/annual-credit-refill/route.ts', ANUAL = 'lib/billing/annualSwitch.ts', BUSINESS = 'lib/billing/trocaBusiness.ts', RESGATE = 'lib/billing/starterRescueServer.ts'
parte('assinatura', async ({ load }) => {
  const S = { credit_rule: 'segundo' }
  for (const [marca, cota] of [[{}, 40], [S, 60]]) {
    const inicio = Math.floor((Date.now() - 40 * 86_400_000) / 1000), db = banco({ profiles: [pessoa({ plan: 'starter', video_credits: 3, stripe_subscription_id: 'sub_a' })] })
    const sub = { id: 'sub_a', currency: 'usd', current_period_start: inicio, metadata: { tier: 'starter', supabase_user_id: U, ...marca }, items: { data: [{ price: { recurring: { interval: 'year' }, unit_amount: load()('lib/checkoutPricing.ts').ANNUAL_PRICES.starter.usd, currency: 'usd' } }] } }
    const rota = load({ mocks: { 'next/server': { NextResponse: { json: (b, i) => ({ body: b, status: i?.status ?? 200 }) } }, '@supabase/supabase-js': { createClient: () => db }, '@/lib/stripe': { stripe: { subscriptions: { list: async function* () { yield sub } } } } }, env: CHAVES })(RECARGA)
    const r = await rota.GET({ headers: { get: () => 'Bearer z' }, nextUrl: new URL('https://x.test/?confirm=SEND') })
    assert.equal(r.status, 200); assert.equal(db.tabelas.profiles[0].video_credits, cota, 'recarga do anual ' + JSON.stringify(marca))
    // troca do mensal para o anual: os três números são a cota da assinatura
    const troca = load()(ANUAL).annualSwitchCredits('starter', 900, 7600, 'usd', { tier: 'starter', ...marca }); assert.deepEqual([troca.perMonthToday, troca.perMonthAfter, troca.same], [cota, cota, true], JSON.stringify(marca))
    // Business: a diferença sai da cota que a pessoa tem (500 − 40 = 460; 500 − 60 = 440), na subida e no aviso da fatura
    const B = load()(BUSINESS), meta = B.businessUpgradeMetadata({ tier: 'starter', ...marca }, 'starter', '2027-02-01T00:00:00.000Z')
    assert.deepEqual([meta.business_upgrade_credits, meta.plan_credits, meta.credit_rule], [String(500 - cota), '500', marca.credit_rule])
    const decide = B.businessUpgradeGrantDecision({ billingReason: 'subscription_update', invoice: { total: 100, created: Date.parse('2027-02-01T00:01:00Z') / 1000 }, subscription: { id: 'sub_b', metadata: meta } }); assert.deepEqual([decide.grant, decide.credits], [true, 500 - cota])
    assert.equal(B.businessDowngradePhaseMetadata('starter', 'a', 'b', marca.credit_rule ?? 'filme').plan_credits, String(cota))
    // resgate para o Starter depois da renovação recusada
    const db2 = banco({ profiles: [pessoa({ plan: 'pro', video_credits: 1, stripe_subscription_id: 'sub_c', stripe_customer_id: 'cus_c' })] })
    const R = load({ mocks: { '@/lib/stripe': { stripe: {} }, '@/lib/serverEvents': { writeServerEvent: async () => true } } })(RESGATE)
    await R.applyStarterRescueGrant(db2, { userId: U, subscriptionId: 'sub_c', customerId: 'cus_c', invoiceId: 'in_c', amountPaid: 900, currency: 'usd', billingReason: 'subscription_update', metadata: { tier: 'starter', ...marca }, path: '/x' })
    assert.equal(db2.tabelas.profiles[0].video_credits, cota, 'resgate ' + JSON.stringify(marca))
  }
}, [
  ['a recarga do anual ignora o carimbo', RECARGA, "cotaDaAssinatura(tier, sub.metadata, annualRefillCredits(tier, yearly.price?.unit_amount ?? null, yearly.price?.currency ?? sub.currency ?? 'usd'))", "annualRefillCredits(tier, yearly.price?.unit_amount ?? null, yearly.price?.currency ?? sub.currency ?? 'usd')"],
  ['a troca para o anual ignora o carimbo', ANUAL, 'cotaDaAssinatura(tier, metadata, annualRefillCredits(tier, annualMinor, currency))', 'annualRefillCredits(tier, annualMinor, currency)'],
  ['o Business soma pela conta de hoje', BUSINESS, 'const credits = businessUpgradeCredits(from, lerRegraDoCredito(meta.credit_rule))', 'const credits = businessUpgradeCredits(from)'],
  ['a descida do Business anuncia a cota de hoje', BUSINESS, 'plan_credits: String(creditosDoPlano(target, regra))', "plan_credits: String(creditosDoPlano(target, 'filme'))"],
  ['o resgate concede a cota de hoje', RESGATE, "cotaDaAssinatura('starter', input.metadata, renewalCreditsForInvoice('starter', input.amountPaid, input.currency))", "renewalCreditsForInvoice('starter', input.amountPaid, input.currency)"],
])

// ── 4. a coluna da conta, num Postgres de verdade em memória ────────────────────────────────────────────────────────────────────
// O retrato de public.profiles e a tranca de 22/12 são os do banco no ar; a migração nova roda por cima deles. PGlite é obrigatório: esta prova nunca é pulada.
const MIGRACAO = 'migrations_pending/2026-12-26_credito_por_segundo_2612.sql', DESFAZER = 'migrations_pending/2026-12-26_credito_por_segundo_2612_DESFAZER.sql', TRANCA = 'supabase/migrations/20261222202755_conta_trancada_2212.sql'
const EU = '00000000-0000-4000-8000-00000000000a', OUTRA = '00000000-0000-4000-8000-00000000000b'
async function postgres(comTranca = true) {
  const onde = process.env.KINEO_PGLITE_PATH
  const { PGlite } = await import(onde ? pathToFileURL(onde + '/dist/index.js').href : '@electric-sql/pglite')
  const pg = new PGlite()
  await pg.exec(ler('scripts/test-support/conta-trancada-base-2212.sql')); if (comTranca) await pg.exec('begin;' + ler(TRANCA) + 'commit;')
  await pg.exec(`insert into auth.users (id, email) values ('${EU}', 'a@exemplo.test'), ('${OUTRA}', 'b@exemplo.test')`)
  const roda = (sql) => pg.exec('begin;' + sql + '\n;commit;').catch(async (e) => { await pg.exec('rollback'); throw e })
  /** Um comando com a chave de quem está logado (ou com a do servidor), como o site faz. */
  const como = async (papel, sql) => { await pg.exec('begin'); try { await pg.exec(`set local role ${papel}; select set_config('request.jwt.claim.sub', '${EU}', true)`); const r = await pg.query(sql); await pg.exec('commit'); return r.rows } catch (e) { await pg.exec('rollback'); throw e } }
  const regra = async (id = EU) => (await pg.query('select credit_rule r from public.profiles where id = $1', [id])).rows[0].r
  return { pg, roda, como, regra }
}
parte('banco', async ({ fonte }) => {
  const { pg, roda, como, regra } = await postgres()
  await roda(fonte(MIGRACAO)); assert.equal(await regra(), null, 'ninguém muda com a migração'); await roda(fonte(MIGRACAO)); assert.equal(await regra(), null, 'rodar de novo não muda nada')
  // a pessoa não escolhe a própria regra: nem sozinha, nem junto de um campo que ela pode mudar, nem depois de o servidor gravar
  await como('authenticated', `update public.profiles set credit_rule = 'segundo', name = 'Ana' where id = '${EU}'`); assert.equal(await regra(), null); assert.equal((await pg.query('select name from public.profiles where id = $1', [EU])).rows[0].name, 'Ana', 'o campo dela muda')
  await como('service_role', `update public.profiles set credit_rule = 'segundo' where id = '${EU}'`); assert.equal(await regra(), 'segundo', 'o servidor grava')
  for (const v of ["'filme'", 'null', "'outra'"]) { await como('authenticated', `update public.profiles set credit_rule = ${v} where id = '${EU}'`); assert.equal(await regra(), 'segundo', v) }
  await como('authenticated', `update public.profiles set credit_rule = 'segundo' where id = '${OUTRA}'`); assert.equal(await regra(OUTRA), null, 'nem a de outra pessoa')
  await assert.rejects(como('anon', `insert into public.profiles (id, credit_rule) values ('${EU}', 'filme')`), /permission denied/); await assert.rejects(como('authenticated', `insert into public.profiles (id, credit_rule) values ('${EU}', 'filme')`), /permission denied/)
  assert.deepEqual(await como('authenticated', 'select id, credit_rule from public.profiles'), [{ id: EU, credit_rule: 'segundo' }], 'ela lê só a própria')
  // só os dois valores entram, e a conta nova nasce sem regra
  for (const v of ["'outra'", "''", "'Segundo'"]) await assert.rejects(como('service_role', `update public.profiles set credit_rule = ${v} where id = '${OUTRA}'`), /profiles_credit_rule_2612/, v)
  await como('service_role', `update public.profiles set credit_rule = 'filme' where id = '${OUTRA}'`); assert.equal(await regra(OUTRA), 'filme')
  // o desfazer recusa com gente na regra nova e, sem ninguém, tira a coluna
  await assert.rejects(roda(fonte(DESFAZER)), /accounts on the per-second rule/); assert.equal(await regra(), 'segundo')
  await como('service_role', 'update public.profiles set credit_rule = null'); await roda(fonte(DESFAZER)); await assert.rejects(regra(), /credit_rule/)
  // sem a tranca de 22/12 a migração não entra pela metade
  const semTranca = await postgres(false); await assert.rejects(semTranca.roda(fonte(MIGRACAO)), /guard is not in place/); await assert.rejects(semTranca.regra(), /credit_rule/)
}, [
  ['qualquer texto entra na coluna', MIGRACAO, "check (credit_rule is null or credit_rule in ('filme', 'segundo'))", 'check (true)'],
  ['a migração entra sem a tranca', MIGRACAO, "raise exception 'credit_rule: the profiles guard is not in place, nothing was changed'", "raise notice 'segue'"],
  ['a coluna nasce em segundo para todos', MIGRACAO, 'add column if not exists credit_rule text;', "add column if not exists credit_rule text default 'segundo';"],
  ['o desfazer apaga a regra de quem comprou', DESFAZER, "raise exception 'credit_rule: there are accounts on the per-second rule, nothing was changed'", "raise notice 'segue'"],
])

// ── 5. a regra anda presa ao pedido: as rotas inteiras ───────────────────────────────────────────────────────────────────────────
const ROTA = 'app/api/generate-video-cinematic/route.ts', MONTA = 'app/api/compose/route.ts', FILA = 'app/api/cron/resume-parked-renders/route.ts', COMPLETA = 'lib/filmComplete/server.ts'
parte('pedido', async (m, cena) => { for (const [nome, f] of Object.entries(cenasDoPedido)) if (!cena || cena === nome) { try { await f({ ...m, credito: bancoDoCredito }) } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } } }, [
  ['a rota cobra pela tabela de hoje', ROTA, 'custoPorDuracao(quality, pago, segundos, regraDoCredito)', 'custoPorDuracao(quality, pago, segundos)', 'preco'],
  ['o filme grátis da conta nova sai pela tabela de hoje', ROTA, 'custoPorDuracao(quality, pago, segundos, regraDoCredito)', 'custoPorDuracao(quality, pago, segundos)', 'filmeGratis'],
  ['a resposta assinada sai sem a regra', ROTA, 'response = { ...response, ...carimboDaRegra(regraDoCredito) }', 'response = { ...response }', 'preco'],
  ['a resposta de hoje ganha um campo novo', ROTA, 'response = { ...response, ...carimboDaRegra(regraDoCredito) }', 'response = { ...response, credit_rule: regraDoCredito }', 'preco'],
  ['sem ler a regra, cobra no escuro', ROTA, 'if (!regraLida2612) return', 'if (false as boolean) return', 'semLer'],
  ['a repetição pergunta a regra à conta', ROTA, 'pedido2412?.response ? lerRegraDoCredito(pedido2412.response.credit_rule) : ', '', 'repete'],
  ['o pedido pendente muda de preço', ROTA, 'if (pelaOutra === pedido2412.creditCost) cost = pelaOutra', 'if (false as boolean) cost = pelaOutra', 'pendente'],
  ['a diferença do filme encurtado sai pela tabela de hoje', ROTA, 'const precoEntregue = creditCostForDuration(costQuality, true, duration)', 'const precoEntregue = custoPorDuracao(costQuality, true, duration)', 'encurta'],
  ['a fila guarda o filme sem a regra', ROTA, '...carimboDaRegra(regraDoCredito) /* KINEO-CREDITO-POR-SEGUNDO-2612 — a retomada cobra pela regra deste pedido */, ', '', 'fila'],
  ['a retomada ignora a regra do pedido', ROTA, 'regraDaFila2612 ? lerRegraDoCredito(regraDaFila2612) : ', '', 'fila'],
  ['o robô não diz a regra', FILA, "'x-kineo-service-credit-rule': regra, ", '', 'fila'],
  ['o cabeçalho vale para qualquer um', ROTA, "isServiceJob ? req.headers.get('x-kineo-service-credit-rule') : null", "req.headers.get('x-kineo-service-credit-rule')", 'cabecalho'],
  ['a montagem confere pela tabela de hoje', MONTA, 'lerRegraDoCredito(cinematicBirthClaim?.response?.credit_rule))', "'filme')", 'montagem'],
  ['a montagem confere sempre por segundo', MONTA, 'lerRegraDoCredito(cinematicBirthClaim?.response?.credit_rule))', "'segundo')", 'montagem'],
  ['a versão completa reserva pela tabela de hoje', COMPLETA, 'cost: filmCompleteReserveCredits(intent) })', 'cost: FILM_COMPLETE_RESERVE_CREDITS })', 'completa'],
  ['a regra da compra não fica no pedido da versão completa', COMPLETA, '...carimboDaRegra(lerRegraDoCredito(session.metadata?.credit_rule)) /* KINEO-CREDITO-POR-SEGUNDO-2612 */ } })', '} })', 'completa'],
])

// ── 5b. o conector do Claude e o pedido infantil: dizem e separam o que a rota do filme vai cobrar daquela conta ─────────────────
const CONECTOR = 'lib/mcp/studioMcp.ts', FERRAMENTAS = 'lib/mcp/studioTools.ts', INFANTIL = 'lib/kidsVenda/cron.ts', ESTADO = 'app/api/compose/status/[renderId]/route.ts'
parte('chamadores', async ({ load, fonte }) => {
  const soltos = { globals: { Response, AbortSignal, AbortController, setTimeout, clearTimeout, URL, Headers }, env: ENV_FALSO, evaluationTimeoutMs: 60_000 }
  for (const [marca, de15, de30] of [[null, 10, 18], ['segundo', 15, 30]]) {
    const conta = (saldo) => bancoFalso({ profiles: [{ id: U, email: 'a@exemplo.test', plan: 'creator', has_paid: true, video_credits: saldo, credit_rule: marca }], events: [], mcp_studio_jobs: [] }, {}, { id: U })
    const L = load({ ...soltos, mocks: { '@/lib/mcp/studioSession': { mintUserSession: async () => ({ ok: false, error: 'x' }) }, '@/lib/plan': { fetchUserPlan: async () => ({ tier: 'creator' }) }, '@/app/api/admin/_shared/mrr': { isPayingPlan: () => true } } })
    const T = L(FERRAMENTAS), M = L(CONECTOR), ctx = (saldo) => ({ db: conta(saldo), userId: U, email: 'a@exemplo.test', origin: 'https://x.test', publicOrigin: 'https://x.test' })
    // o que a pessoa lê: a conta e a lista de ferramentas
    const lida = await T.studioAccount(ctx(100), []); assert.equal(lida.data.engines.find((e) => e.engine === 'seedance').durations.find((d) => d.seconds === 15).credits, de15); assert.match(lida.data.note, new RegExp(`film costs ${de15} credits`))
    const pedidos = [], fala = (saldo, args, nome = 'kineo_create_video') => M.handleStudioMessage(nome === 'lista' ? { jsonrpc: '2.0', id: 1, method: 'tools/list' } : { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: nome, arguments: args } }, { user: { id: U, email: 'a' }, pausedEngines: [], plansUrl: 'https://x.test/pricing', counts: async () => ({ toolCallsLastHour: 0, createsLastHour: 0, activeJobs: 0 }), balance: () => T.studioBalance(ctx(saldo)), creditRule: async () => marca ?? 'filme', account: async () => lida, createVideo: async (i, custo) => { pedidos.push([i.duration, custo]); return { ok: true, data: {} } }, videoStatus: async () => lida, listVideos: async () => lida })
    assert.match(JSON.stringify((await fala(0, {}, 'lista')).response), new RegExp(`15s: ${de15} cr, 30s: ${de30} cr`))
    // o que ela pode pedir: 12 créditos pagam 15 s só na regra de hoje; sem dizer o tamanho, sai o maior que cabe pela regra dela
    const curto = await fala(12, { idea: 'a baker', duration: 15 }); assert.equal(curto.trace.ok, marca === null, JSON.stringify(curto.response).slice(0, 300)); if (marca) assert.match(JSON.stringify(curto.response), /costs 15 credits and the account has 12/)
    await fala(32, { idea: 'a baker' }); assert.deepEqual(pedidos.at(-1), marca ? [30, 30] : [35, 21])
    // o pedido infantil financia o preço da conta dona do pedido, na duração do pedido
    const pedido = { id: '44444444-4444-4444-8444-444444444444', user_id: U, kind: 'pack', status: 'active', videos_total: 1, videos_delivered: 0, duration: 15, language: 'en', character: 'leo', theme: 'colors', cycle_index: 0, cycle_credits_funded: 0, next_run_at: null, created_at: new Date().toISOString() }
    const K = load({ ...soltos, globals: { ...soltos.globals, crypto: globalThis.crypto }, mocks: { '@/lib/autopilot/session': { mintUserSession: async () => ({ cookie: 'x' }), callAsUser: async ({ path }) => (path.includes('story') ? { ok: true, status: 200, body: { script: 'Leo counts the red apples.' } } : { ok: true, status: 200, body: { credits_charged: 1 } }) }, '@/lib/serverEvents': { writeServerEvent: async () => true } } })
    const { KIDS_ORDERS_TABLE, KIDS_RUNS_TABLE } = K('lib/kidsVenda/server.ts'), t = { [KIDS_ORDERS_TABLE]: [{ ...pedido, duration: 35 }, pedido], [KIDS_RUNS_TABLE]: [], events: [], videos: [], credit_debits: [], profiles: [{ id: U, email: 'a@exemplo.test', video_credits: 0, credit_rule: marca }] }
    t[KIDS_ORDERS_TABLE][0].id = '55555555-5555-4555-8555-555555555555'
    const r = await K(INFANTIL).kidsPass({ db: bancoFalso(t, {}, { id: U }), baseUrl: 'https://x.test', deadline: Date.now() + 600_000, sessions: new Map() })
    assert.equal(r.dispatch.started, 2, JSON.stringify(r)); assert.deepEqual(t[KIDS_RUNS_TABLE].map((x) => x.credits_funded).sort((a, b) => a - b), marca ? [15, 35] : [10, 21]); assert.equal(t.profiles[0].video_credits, marca ? 50 : 31)
  }
  // o estado só calcula preço quando o pedido não tem o custo gravado; aí a regra é a assinada no filme
  assert.ok(fonte(ESTADO).includes('const cost = intentCost ?? creditCostForDuration(quality, fastIsPaidUser, duration, lerRegraDoCredito(prepaidCinematicClaim?.response?.credit_rule))'))
}, [
  ['o conector confere o saldo pela tabela de hoje', CONECTOR, 'const estimate = estimateCredits(input.engine, input.duration, bal.regra)', 'const estimate = estimateCredits(input.engine, input.duration)'],
  ['o conector escolhe o tamanho pela tabela de hoje', CONECTOR, 'estimateCredits(engine, d, bal.regra) <= bal.credits', 'estimateCredits(engine, d) <= bal.credits'],
  ['a lista de ferramentas mostra o preço de hoje', CONECTOR, 'regra: await deps.creditRule?.()', 'regra: undefined'],
  ['a conta no conector mostra o preço de hoje', FERRAMENTAS, 'engineCatalog(pausedEngines, undefined, regra)', 'engineCatalog(pausedEngines)'],
  ['o pedido infantil financia pela tabela de hoje', INFANTIL, "creditCostForDuration('cinematic_ai', true, order.duration, regra)", "creditCostForDuration('cinematic_ai', true, order.duration)"],
  ['o estado calcula sem a regra', ESTADO, ', lerRegraDoCredito(prepaidCinematicClaim?.response?.credit_rule))', ')'],
])

// ── 6. a conta grátis: criada depois da virada nasce na regra nova, com o preço do filme grátis de 15 s ─────────────────────────
const TESTE = 'lib/reverseTrial.ts', OFERTA = 'lib/freeTierOffer.ts', SEMANA = 'lib/freeWeeklyFilmGrant.ts', REFAZER = 'lib/growth/refazerPrimeiroFilme.ts'
parte('gratis', async ({ load }) => {
  const relogio = (quando) => class extends Date { constructor(...a) { if (a.length) super(...a); else super(quando) } static now() { return quando } }
  const mundoGratis = (quando, conta, opcoes) => { const db = banco({ profiles: [conta], events: [] }, opcoes); return { db, L: load({ mocks: { '@supabase/supabase-js': { createClient: () => db } }, env: { ...CHAVES, KINEO_REVERSE_TRIAL_ENABLED: 'true' }, globals: { Date: relogio(quando), Response, crypto: globalThis.crypto } }) } }
  const nova = (marca = {}) => ({ ...pessoa({ video_credits: 0, trial_status: null, has_paid: false, trial_credits_used: 0, trial_credits_granted: 0 }), ...marca })
  for (const [criada, cota, regra] of [[VIRADA - 1, 10, undefined], [VIRADA, 15, 'segundo'], [VIRADA + 40 * 86_400_000, 15, 'segundo']]) {
    const custo15 = load()(CUSTO).creditCostForDuration('cinematic_ai', true, 15, regra ?? 'filme'), quando = criada + 60_000, iso = new Date(criada).toISOString()
    // cadastro que dá o filme na hora, ou que o deixa a um clique: nos dois, a conta recebe o preço exato do filme grátis dela
    const { db, L } = mundoGratis(quando, nova()), T = L(TESTE), r = await T.maybeActivateReverseTrial({ userId: U, email: 'a@example.org', userCreatedAt: iso, country: 'US' })
    if (r.reason === 'on_request') { assert.equal(db.tabelas.profiles[0].credit_rule, regra); assert.equal((await T.claimOnRequestTrial(U)).claimed, true) } else assert.equal(r.activated, true, r.reason)
    const c = db.tabelas.profiles[0]; assert.deepEqual([c.trial_status, c.video_credits, c.trial_credits_granted, c.credit_rule], ['active', cota, cota, regra], iso); assert.equal(c.video_credits - custo15, 0, 'o filme grátis zera a conta')
    assert.equal(db.tabelas.events.find((e) => e.name === 'trial_credits_granted').metadata.credits, cota); assert.equal(T.isTrialActive({ ...c, trial_credits_used: cota }), false, 'e encerra o teste')
    // o clique para pedir o filme, na conta que nasceu sem ele; sem conseguir ler a regra, nada é dado
    const p = mundoGratis(quando, nova({ trial_status: 'on_request', credit_rule: regra })); assert.equal((await p.L(TESTE).claimOnRequestTrial(U)).claimed, true); assert.deepEqual([p.db.tabelas.profiles[0].video_credits, p.db.tabelas.profiles[0].trial_credits_granted], [cota, cota])
    const cego = mundoGratis(quando, nova({ trial_status: 'on_request', credit_rule: regra }), { falhas: 1 }); assert.deepEqual([(await cego.L(TESTE).claimOnRequestTrial(U)).reason, cego.db.tabelas.profiles[0].video_credits], ['read_error', 0])
    // quem não ganha filme grátis também nasce marcado, para a tela dizer o preço certo
    for (const [email, pais, status] of [['a@mailinator.com', 'US', 'blocked'], ['a@example.org', 'NG', 'region_paid_only']]) { const s = mundoGratis(quando, nova()); await s.L(TESTE).maybeActivateReverseTrial({ userId: U, email, userCreatedAt: iso, country: pais }); assert.deepEqual([s.db.tabelas.profiles[0].trial_status, s.db.tabelas.profiles[0].credit_rule], [status, regra], status) }
    // quem comprou sem conta, numa sessão aberta antes da virada, e só entra depois dela, fica com a regra da compra
    for (const email of ['a@mailinator.com', 'a@example.org']) { const s = mundoGratis(quando, { ...nova(), plan: 'starter', has_paid: true, is_pro: true, video_credits: 40 }); await s.L(TESTE).maybeActivateReverseTrial({ userId: U, email, userCreatedAt: iso, country: 'US' }); assert.deepEqual([s.db.tabelas.profiles[0].credit_rule, s.db.tabelas.profiles[0].video_credits], [undefined, 40], email) }
    // o filme grátis da semana completa até o preço dele, sem acumular
    const antiga = nova({ trial_status: 'expired', credit_rule: regra, video_credits: 3, created_at: new Date(criada - 40 * 86_400_000).toISOString() })
    const s = mundoGratis(quando, antiga); s.db.tabelas.events.push({ id: 'e0', user_id: U, name: 'free_weekly_film_granted', created_at: new Date(quando - 9 * 86_400_000).toISOString(), metadata: { country: 'US' } })
    assert.equal(s.L('lib/freeWeeklyFilm.ts').freeWeeklyTopUp(3, regra), cota - 3); assert.equal(s.L('lib/freeWeeklyFilm.ts').freeWeeklyTopUp(cota, regra), 0)
    const semana = await s.L(SEMANA).grantFreeWeeklyFilm(Object.assign(Object.create(s.db), { from: comFiltros(s.db) }), async () => true, { userId: U, country: 'US', now: quando }); assert.deepEqual([semana.reason, semana.granted, s.db.tabelas.profiles[0].video_credits], ['granted', cota - 3, cota])
  }
  // conta de antes da virada que só entra depois dela continua na regra de hoje
  { const { db, L } = mundoGratis(VIRADA + 3_600_000, nova()); const T = L(TESTE), r = await T.maybeActivateReverseTrial({ userId: U, email: 'a@example.org', userCreatedAt: new Date(VIRADA - 3_600_000).toISOString(), country: 'US' }); if (r.reason === 'on_request') await T.claimOnRequestTrial(U); assert.deepEqual([db.tabelas.profiles[0].video_credits, db.tabelas.profiles[0].credit_rule], [10, undefined]) }
  // refazer o 1º filme devolve o que ele custa na regra da conta, até o mês do Starter dela
  const { creditosDoRefazer: volta } = load()(REFAZER)
  assert.deepEqual([volta(0), volta(9, 'cinematic_ai'), volta(10, 'cinematic_ai'), volta(35, 'cinematic_ai'), volta(150, 'cinematic_hollywood')], [10, 10, 10, 35, 40])
  assert.deepEqual([volta(0, null, 'segundo'), volta(10, 'cinematic_ai', 'segundo'), volta(15, 'cinematic_ai', 'segundo'), volta(60, 'cinematic_ai', 'segundo'), volta(150, 'cinematic_hollywood', 'segundo'), volta(5, 'clip', 'segundo')], [15, 15, 15, 60, 60, 5])
}, [
  ['a conta nova nasce sem a marca', TESTE, '          ...marcaDaRegra, // KINEO-CREDITO-POR-SEGUNDO-2612 — na MESMA escrita do crédito\n', ''],
  ['a conta nova recebe 10', OFERTA, "return regra === 'segundo' ? creditCostForDuration('cinematic_ai', true, TRIAL_FREE_FILM_SECONDS, regra) : TRIAL_GRANT_CREDITS_COPY", 'return TRIAL_GRANT_CREDITS_COPY'],
  ['a regra da conta sai da hora do login', TESTE, 'regraDeQuemChega(createdAt)', 'regraDeQuemChega(Date.now())'],
  ['a conta barrada nasce sem a marca', TESTE, "update(marcaDaRegra).eq('id', args.userId).eq('plan', 'free')", "update({}).eq('id', args.userId).eq('plan', 'free')"],
  ['o primeiro acesso troca a regra de quem já comprou', TESTE, "update(marcaDaRegra).eq('id', args.userId).eq('plan', 'free')", "update(marcaDaRegra).eq('id', args.userId)"],
  ['a conta de país pago nasce sem a marca', TESTE, '{ trial_status: REGION_PAID_ONLY_TRIAL_STATUS, ...marcaDaRegra }', '{ trial_status: REGION_PAID_ONLY_TRIAL_STATUS }'],
  ['o pedido do filme ignora a regra da conta', TESTE, 'const creditoInicial = creditosDaContaNova(regraDoCredito)\n    for', "const creditoInicial = creditosDaContaNova('filme')\n    for"],
  ['o filme da semana completa pela tabela de hoje', SEMANA, 'freeWeeklyTopUp(balance, regra)', 'freeWeeklyTopUp(balance)'],
  ['refazer devolve 10 na regra nova', REFAZER, "if (regra === 'segundo') {", "if (regra === 'segundo' && (false as boolean)) {"],
])

// ── 7. as telas: planos, home, Studio, desenho e conta com a regra certa ─────────────────────────────────────────────────────────
const LEITOR = 'lib/credits/regraNaTelaServer2701.ts', PLANOS = 'app/pricing/PricingClient.tsx', LAYOUT = 'app/(dashboard)/layout.tsx', CRIAR = 'app/create/[tab]/page.tsx', PAGINA_DE_PLANOS = 'app/pricing/page.tsx'
const TELA_DE_HOJE = { conta: 'filme', compra: 'filme' }, TELA_NOVA = { conta: 'segundo', compra: 'segundo' }, ANTIGA_COMPRANDO = { conta: 'filme', compra: 'segundo' }
/** As contas que uma tela faz. Nestes arquivos, toda chamada delas leva a regra, ou usa o gancho que já a carrega. */
const CONTAS_DE_TELA = new Set(['creditosPorFilme', 'filmesPorTamanho', 'contaDeFilmes', 'alternativasDoPlano', 'planValueForPage', 'twoProductsModelForPage', 'cartoonPlans', 'precoDoGenerate', 'custoDoMotor', 'custoNoBotao', 'kidsCartoonCost', 'creditsPerReferenceVideo', 'videosPerMonth', 'filmsAndScenes', 'filmsOn', 'imagesFor', 'nanoBananasFor', 'voiceoversFor', 'bestCostPerFilm', 'conversionPlan', 'filmsLikeThis', 'getPostVideoCapacity', 'mrrFilmCapacity', 'calculatePlanFit', 'calculateLimitPurchaseFit', 'firstPurchaseCredits', 'cleanUpsellOffer', 'cleanUpsellFilmCost', 'filmCompleteCopy', 'filmCompleteStarterNumbers', 'filmReadyStarterFilmsLine', 'sameFilmCopy', 'readyCreditsLine', 'decideTrialBalanceBridge', 'decideTrialRepeatBeforeCheckout', 'selectedEpisodeOffer', 'starterMonthlyTerms', 'describeSeedanceMix', 'planLimitFor', 'planCapacityLine', 'seasonGuide', 'firstFilmOffer', 'repeatFilmCredits', 'custoDoEpisodio', 'serieEpisodeCost'])
const TELAS = [PLANOS, 'app/KineoLanding.tsx', 'app/(dashboard)/generate/GenerateClient.tsx', 'app/(dashboard)/studio/StudioClient.tsx', 'app/(dashboard)/studio/create/page.tsx', 'app/(dashboard)/account/AccountClient.tsx', 'app/(dashboard)/history/HistoryClient.tsx', 'app/checkout/cancelled/page.tsx', 'app/film-complete/page.tsx',
  'app/api/next-action/route.ts', 'app/api/season/route.ts', 'app/api/generate-video-fast/route.ts', 'app/api/gpt/handoff/go/route.ts', 'lib/library/libraryEpisode2Server.ts', 'lib/library/seasonGuide.ts', 'lib/billing/loadCreditBalanceNotice.ts', 'lib/growth/mrrFirstFilm.ts', 'components/MrrFirstFilm.tsx', 'components/library/LibraryCinema0912.tsx', 'lib/serieAuto/serieAuto.ts', 'lib/serieAuto/cron.ts',
  ...['pricing/PlanoEmCartas', 'pricing/CreditosPorMotor', 'pricing/PlanValueStage', 'pricing/PlanFilmExample', 'pricing/PricingPlanEntry', 'homeZero/Planos', 'homeZero/TamanhoDoFilme', 'studio/StudioSimples', 'create/StudioNaMoldura', 'fluxoA/FilmeNoFluxo', 'fluxoA/CartoonNoFluxo', 'kidsCartoon/KidsCartoonTemplate', 'kidsCartoon/CartoonPlanDialog', 'AccountPanel', 'billing/SubscriberUpgradeNudge', 'CreditsTopupModal', 'CreditMinutesSummary', 'WelcomeOfferModal', 'ExitIntentOffer', 'PricingCards', 'TrialDowngradeModal', 'checkout/VoltaDosPlanos', 'checkout/ValorNoCheckout', 'offers/ConversionUpgrade', 'offers/ContinuationCreditModal', 'growth/PlanFitCard', 'growth/MrrEpisodeValue', 'growth/RecurringPlanValue', 'growth/SameFilmDownloadOffer', 'FilmReadyFullVersionUpsell'].map((c) => `components/${c}.tsx`)]
/** O que não depende da regra: outro motor, ou oferta que não está à venda. */
const SEM_REGRA = /^'(?:cinematic_hollywood|presenter|fast|studioLead)'?|INTRO_CREDITS|TOPUP_CREDITS|CARD_TRIAL|, 'fast'\)?$|'cinematic_hollywood'$/
parte('telas', async (m) => {
  const relogio = (quando) => class extends Date { constructor(...a) { if (a.length) super(...a); else super(quando) } static now() { return quando } }
  const bancoDaTela = (perfil, erro = null) => { const p = {}; for (const f of ['select', 'eq', 'is', 'in', 'order', 'limit', 'gte', 'not']) p[f] = () => p; p.maybeSingle = p.single = async () => ({ data: erro ? null : perfil, error: erro }); p.then = (a, b) => Promise.resolve({ data: perfil ? [perfil] : [], error: erro, count: 0 }).then(a, b); return { auth: { getUser: async () => ({ data: { user: perfil ? { id: U, email: 'a@exemplo.test' } : null }, error: null }) }, from: () => p } }
  // o servidor decide as duas regras de cada tela
  const conta = (credit_rule, plan = 'free', is_pro = false) => ({ id: U, credit_rule, plan, is_pro })
  for (const [quando, perfil, regras, erro] of [
    [VIRADA - 1, null, TELA_DE_HOJE], [VIRADA - 1, conta(null), TELA_DE_HOJE], [VIRADA - 1, conta(null, 'basic', true), TELA_DE_HOJE], [VIRADA - 1, conta(null), TELA_DE_HOJE, { code: '42703' }],
    [VIRADA, null, TELA_NOVA], [VIRADA, conta(null), ANTIGA_COMPRANDO], [VIRADA, conta('segundo'), TELA_NOVA], [VIRADA, conta(null, 'basic', true), TELA_DE_HOJE], [VIRADA, conta('filme', 'pro'), TELA_DE_HOJE], [VIRADA, conta('segundo', 'starter', true), TELA_NOVA], [VIRADA, conta(null), TELA_NOVA, { code: '57014' }]]) {
    const db = bancoDaTela(perfil, erro), ler = m.load({ mocks: { '@/lib/supabase/server': { createClient: () => db } }, globals: { Date: relogio(quando) } })(LEITOR).regrasNaTela, nome = JSON.stringify([quando - VIRADA, perfil, erro])
    assert.deepEqual({ ...await ler() }, regras, nome); assert.deepEqual({ ...await ler(db, perfil && { id: U }) }, regras, nome)
  }
  // as telas de verdade
  const trocas = Object.fromEntries([...TELAS, 'components/pricing/TwoProductsPricing.tsx', 'lib/marketingPrice.ts', 'lib/contaDeFilmes.ts', 'lib/create/filmNaMoldura.ts', 'lib/credits/regraNaTela2701.ts', LEITOR, PAGINA_DE_PLANOS, 'app/page.tsx', LAYOUT, CRIAR, 'app/checkout/cancelled/layout.tsx', 'app/film-complete/layout.tsx'].map((a) => [a, m.fonte(a)]))
  process.env.KINEO_REVERSE_TRIAL_ENABLED = 'true'
  const t = telasDoCredito(trocas), uso = telasDoCredito(trocas, 'tab=usage')
  const cartoes = { filme: ['4 films a month 15 seconds, 10 credits each', '15 films a month 15 seconds, 10 credits each', '32 films a month 15 seconds, 10 credits each', '40 credits every month'], segundo: ['4 films a month 15 seconds, 15 credits each', '10 films a month 15 seconds, 15 credits each', '21 films a month 15 seconds, 15 credits each', '60 credits every month'] }
  const mostra = (texto, frases, nome) => frases.forEach((f) => assert.ok(texto.includes(f), `${nome}: falta "${f}"`))
  for (const tela of ['planos', 'home', 'studio', 'desenho']) assert.equal(t[tela](TELA_DE_HOJE), t[tela](null), `${tela}: a regra de hoje é a tela de hoje`)
  assert.equal(uso.conta(TELA_DE_HOJE), uso.conta(null)); assert.equal(t.textosDaHome('filme'), t.textosDaHome())
  for (const tela of ['planos', 'home']) { mostra(t[tela](TELA_DE_HOJE), cartoes.filme, tela); for (const v of [TELA_NOVA, ANTIGA_COMPRANDO]) mostra(t[tela](v), cartoes.segundo, tela) }
  mostra(t.planos(TELA_DE_HOJE), ['A 15-second standard film costs 10 credits', 'Standard = 35 credits, Kling 4.0 = 150', 'Creator includes 150 (≈4 standard films)', '7 AI cartoons · 35 s', '(10 free credits'], 'planos')
  mostra(t.planos(TELA_NOVA), ['A 15-second standard film costs 15 credits', 'Standard = 60 credits, Kling 4.0 = 150', 'Starter includes 60 credits/month (≈1 standard film)', 'Creator includes 150 (≈2 standard films)', '4 AI cartoons · 35 s', '(15 free credits', 'Standard · 60 s 1 2 5'], 'planos')
  mostra(t.textosDaHome('segundo'), ['≈ 2 finished films', '≈ 5 finished films', 'Starter at $9.00 for 60 credits', 'New accounts get 15 credits'], 'home'); mostra(t.textosDaHome('filme'), ['≈ 4 finished films', 'Starter at $9.00 for 40 credits', 'New accounts get 10 credits'], 'home')
  // o botão mostra o preço desta conta: a antiga continua na dela, mesmo com os planos já na regra nova
  assert.equal(t.studio(ANTIGA_COMPRANDO), 'Generate 35 for 60 s'); assert.equal(t.studio(TELA_NOVA), 'Generate 60 for 60 s'); assert.equal(t.desenho(ANTIGA_COMPRANDO), 'Make 21 for 35 s'); assert.equal(t.desenho(TELA_NOVA), 'Make 35 for 35 s')
  mostra(uso.conta(TELA_DE_HOJE), ['Monthly allowance 40', 'Creator 4 AI films / month · 150 credits'], 'conta'); mostra(uso.conta(ANTIGA_COMPRANDO), ['Monthly allowance 40', 'Creator 2 AI films / month'], 'conta'); mostra(uso.conta(TELA_NOVA), ['Monthly allowance 60', 'Starter 1 AI film / month · 60 credits', 'Creator 2 AI films / month · 150 credits', 'Studio 5 AI films / month · 320 credits'], 'conta')
  { const { filmesPorTamanho, contaDeFilmes } = t.carrega('lib/contaDeFilmes'), tabela = (regra, creditos) => creditos.map((c) => [15, 30, 60].map((s) => filmesPorTamanho(c, s, regra))); assert.deepEqual(tabela('segundo', [60, 150, 320]), [[4, 2, 1], [10, 5, 2], [21, 10, 5]], 'os números aprovados'); assert.deepEqual(tabela(undefined, [40, 150, 320]), [[4, 2, 1], [15, 8, 4], [32, 17, 9]]); assert.deepEqual([contaDeFilmes(320, 'segundo').padrao60, contaDeFilmes(320, 'segundo').kling60, contaDeFilmes(320).kling60], [5, 2, 2]) }
  // cada página entrega a regra lida no servidor
  const { RegrasDoCredito } = t.carrega('lib/credits/regraNaTela2701'), acha = (e) => (!e || typeof e !== 'object' ? null : e.type === RegrasDoCredito ? e.props.valor : [e.props?.children].flat(9).map(acha).find(Boolean) ?? null)
  const semLer = { conta: 'segundo', compra: 'segundo' }, paginas = telasDoCredito(trocas, '', { '@/lib/supabase/server': { __esModule: true, createClient: () => bancoDaTela(conta('segundo', 'starter', true)) }, 'next/headers': { __esModule: true, headers: () => new Headers(), cookies: () => ({ get: () => undefined, getAll: () => [] }) } })
  const achaNela = (e, R = paginas.carrega('lib/credits/regraNaTela2701').RegrasDoCredito) => (!e || typeof e !== 'object' ? null : e.type === R ? e.props.valor : [e.props?.children].flat(9).map((x) => achaNela(x, R)).find(Boolean) ?? null)
  assert.deepEqual({ ...achaNela(await paginas.carrega('app/page').default({ searchParams: {} })) }, semLer, 'home'); assert.deepEqual({ ...achaNela(await paginas.carrega('app/(dashboard)/layout').default({ children: null })) }, semLer, 'telas de dentro')
  assert.deepEqual({ ...achaNela(await paginas.carrega('app/create/[tab]/page').default({ params: { tab: 'film' }, searchParams: {} })) }, semLer, 'criar'); { const p = paginas.carrega('app/pricing/page').default({ searchParams: {} }); assert.deepEqual({ ...achaNela(await p.type(p.props)) }, semLer, 'planos') }
  for (const l of ['app/checkout/cancelled/layout', 'app/film-complete/layout']) assert.deepEqual({ ...achaNela(await paginas.carrega(l).default({ children: null })) }, semLer, l)
  void acha
  // página pública não usa a peça do painel logado: o Next guarda uma lista de arquivos por peça, e a página baixaria o painel inteiro (app/CascaDaHome.tsx)
  for (const [tela, fachada] of [['app/page.tsx', 'CascaDaHome'], [PAGINA_DE_PLANOS, 'RegrasDosPlanos'], ['app/checkout/cancelled/layout.tsx', 'RegrasDoCancelado'], ['app/film-complete/layout.tsx', 'RegrasDaVersaoCompleta']])
    assert.ok(m.fonte(tela).includes(`import { RegrasDoCredito } from './${fachada}'`), `${tela}: a peça do painel`)
  // e nenhuma conta de tela ficou sem a regra
  for (const arquivo of TELAS) {
    const fonte = ts.createSourceFile(arquivo, m.fonte(arquivo), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX), gancho = /useCustoDoFilme\(\)/.test(fonte.text), faltas = []
    const olha = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
        const nome = n.expression.text, args = n.arguments.map((a) => a.getText(fonte)).join(', ')
        if (CONTAS_DE_TELA.has(nome) && !/regra|Regra/.test(args) && !SEM_REGRA.test(args) && !(nome === 'custoDoMotor' && gancho)) faltas.push(`${nome}(${args.slice(0, 60)})`)
        if (nome === 'creditCostForDuration' && !gancho && !/regra|Regra/.test(args)) faltas.push(`${nome}(${args.slice(0, 60)})`)
      }
      if (ts.isImportSpecifier(n) && n.name.text === 'TIER_CREDITS' && !['app/(dashboard)/account/AccountClient.tsx', 'components/AccountPanel.tsx', 'components/pricing/PlanValueStage.tsx', 'components/offers/ContinuationCreditModal.tsx', 'components/FilmReadyFullVersionUpsell.tsx'].includes(arquivo)) faltas.push('TIER_CREDITS sem regra')
      ts.forEachChild(n, olha)
    }
    olha(fonte); assert.deepEqual(faltas, [], `${arquivo}: conta de tela sem a regra`)
  }
}, [
  ['quem já assina vê os planos pela regra nova', LEITOR, 'compra: assina ? conta : deQuemChega', 'compra: deQuemChega'],
  ['a conta antiga vê o próprio preço pela regra nova', LEITOR, 'const conta = lerRegraDoCredito(data.credit_rule)', 'const conta = deQuemChega'],
  ['o cartão de planos conta filmes pela tabela de hoje', 'components/pricing/PlanoEmCartas.tsx', 'props.segundos, useRegraDaCompra())', 'props.segundos)'],
  ['os planos da home contam filmes pela tabela de hoje', 'components/homeZero/Planos.tsx', 'tamanho, regra)', 'tamanho)'],
  ['o preço de cada filme na home é o de hoje', 'components/homeZero/TamanhoDoFilme.tsx', 'creditosPorFilme(segundos, regra)', 'creditosPorFilme(segundos)'],
  ['o Starter aparece com 40 na regra nova', 'lib/credits/regraNaTela2701.ts', 'return creditosDosPlanos(useRegraDaCompra())', "return creditosDosPlanos('filme')"],
  ['o botão do Studio mostra o preço de hoje', 'lib/create/filmNaMoldura.ts', 'f.duracao, f.regra) :', 'f.duracao) :'],
  ['o botão do desenho mostra o preço da compra, não o da conta', 'components/kidsCartoon/KidsCartoonTemplate.tsx', "import { useRegraDaConta } from '@/lib/credits/regraNaTela2701'", "import { useRegraDaCompra as useRegraDaConta } from '@/lib/credits/regraNaTela2701'"],
  ['a conta mostra a cota do plano pela regra da compra', 'app/(dashboard)/account/AccountClient.tsx', 'planLimitFor(tier, regraDaConta)', 'planLimitFor(tier, regraDaCompra)'],
  ['a página de planos não entrega a regra', PAGINA_DE_PLANOS, 'const plans = <PlanosNaRegra>{pagina}</PlanosNaRegra>', 'const plans = <>{pagina}</>'],
  ['a tela de criar não entrega a regra', CRIAR, '<RegrasDoCredito valor={await regrasNaTela()}>', '<RegrasDoCredito valor={{ conta: "filme", compra: "filme" }}>'],
  ['as telas de dentro não entregam a regra', LAYOUT, 'valor={await regrasNaTela(supabase, user)}', "valor={{ conta: 'filme', compra: 'filme' }}"],
  ['a página de planos usa a peça do painel logado', PAGINA_DE_PLANOS, "from './RegrasDosPlanos'", "from '@/lib/credits/regraNaTela2701'"],
  ['o aviso de saldo baixo usa o preço de hoje', 'lib/billing/loadCreditBalanceNotice.ts', 'creditCostForDuration(quality, true, film.duration, regra)', 'creditCostForDuration(quality, true, film.duration)'],
  ['uma conta do filme pronto fica sem a regra', 'app/(dashboard)/generate/GenerateClient.tsx', 'kineo1Allowed: kineo1Shown, regra: regraDaCompra })', 'kineo1Allowed: kineo1Shown })'],
])

// ── quem roda ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const [, , filtro = '', pedaco = 'tudo'] = process.argv
const fatia = /^([1-9])\/([1-9])$/.exec(pedaco)?.slice(1).map(Number), soCena = pedaco !== 'tudo' && pedaco !== '0' && !fatia ? pedaco : undefined
const erros = []
let provas = 0
for (const { nome, exame, contraprovas } of partes.filter((p) => p.nome.startsWith(filtro))) {
  if (!fatia) try { await exame(mundo(), soCena) } catch (e) { erros.push(nome); console.log(`FALHOU ${nome}: ${String(e?.stack ?? e).split('\n').slice(0, 6).join(' | ')}`); continue }
  let vivas = 0
  const provar = pedaco === '0' ? [] : contraprovas.filter((t, i) => (fatia ? i % fatia[1] === fatia[0] - 1 : !soCena || t[4] === soCena))
  for (const troca of provar) {
    let acusou = null
    try { await exame(mundo(troca), troca[4]) } catch (e) { acusou = String(e?.message ?? e) }
    if (acusou === null) { vivas++; erros.push(`${nome}: ${troca[0]}`); console.log(`CONTRAPROVA VIVA ${nome}: ${troca[0]}`) }
    else if (/sem âncora única/.test(acusou)) { vivas++; erros.push(`${nome}: ${troca[0]}`); console.log(`CONTRAPROVA SEM ALVO ${nome}: ${acusou}`) }
    else provas++
  }
  if (!vivas) console.log(`ok ${nome} (${provar.length} contraprovas)`)
}
if (erros.length) { console.log(`${erros.length} problema(s)`); process.exit(1) }
console.log(`crédito por segundo: tudo certo, ${provas} contraprovas acusadas`)

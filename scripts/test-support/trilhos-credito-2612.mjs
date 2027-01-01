// KINEO-CREDITO-POR-SEGUNDO-2612 — comprar e renovar por Dodo, PayPal e Apple, com as rotas de verdade (abrir o caixa e receber o aviso) sobre um banco de mentira e a
// rede dos três fornecedores de mentira. Roda por scripts/test-credito-por-segundo-2612.mjs (parte "trilhos").
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import fs from 'node:fs'
import { bancoFalso } from './rota-do-filme-2412.mjs'
import { convertido, semEssaFuncao, trocaDeRegra } from './regra-no-banco-2612.mjs'

export const VIRADA = Date.UTC(2027, 0, 1, 5, 0, 0)
const MIN = 60_000, HORA = 60 * MIN, DIA = 24 * HORA, U = '00000000-0000-4000-8000-00000000000a', OUTRA = '00000000-0000-4000-8000-00000000000b', SEGREDO = 'whsec_' + Buffer.from('teste').toString('base64')
const APPLE_LIB = { '@apple/app-store-server-library': { Environment: {}, SignedDataVerifier: class {}, VerificationException: class extends Error {}, VerificationStatus: {} } }
const ENV = { NEXT_PUBLIC_SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y', DODO_MODE: 'live', DODO_API_KEY: 'k', DODO_WEBHOOK_SECRET: SEGREDO, DODO_PRODUCT_STARTER: 'pdt_starter', DODO_PRODUCT_CREATOR: 'pdt_creator', DODO_PRODUCT_STUDIO: 'pdt_studio', PAYPAL_CLIENT_ID: 'c', PAYPAL_CLIENT_SECRET: 's', PAYPAL_WEBHOOK_ID: 'w' }
const PRECO = { starter: 900, basic: 1900, pro: 3900 }, NOME = { starter: 'starter', basic: 'creator', pro: 'studio' }

/** A conta de créditos que a página mostra nesta hora a quem chega, e que o botão dela põe no endereço de todo mundo (lib/growth/checkoutSubmit1012.ts). A Apple não tem página: ver regraNaApple. */
const copia = (x) => JSON.parse(JSON.stringify(x)), daPagina = (quando) => (quando >= VIRADA ? 'segundo' : 'filme'), noEndereco = (cr) => (cr === null ? '' : '&cr=' + cr)
/** As colunas de profiles no banco no ar (o retrato de 22/12, mais a da Apple e as desta mudança). Pedir outra dá erro, como lá. */
const COLUNAS = new Set([...fs.readFileSync('scripts/test-support/conta-trancada-base-2212.sql', 'utf8').split('create table public.profiles (')[1].split('\n);')[0].matchAll(/(?:^|,)\s*([a-z_0-9]+) (?:uuid|text|integer|boolean|timestamptz|jsonb)/g)].map((x) => x[1]).concat('apple_site_quota', 'credit_rule'))
assert.ok(COLUNAS.has('video_credits') && COLUNAS.has('dodo_subscription_id') && COLUNAS.size > 60, 'colunas de profiles: ' + COLUNAS.size)
/** Uma conta, um relógio que anda, e os três fornecedores. `m` é o mundo do teste (o código do site, com a contraprova da vez). */
/** `muda` = uma mudança nas fontes do site: (arquivo, texto) => texto. */
export function mundoDosTrilhos({ loadCom }, { agora, perfil = {}, semConta = false, montada, muda = (_a, texto) => texto, ambiente = {} }) {
  const hora = { agora }, enviados = [], assinaturas = new Map()
  class Relogio extends Date { constructor(...a) { if (a.length) super(...a); else super(hora.agora) } static now() { return hora.agora } }
  const t = { profiles: semConta ? [] : [{ id: U, email: 'a@exemplo.test', plan: 'free', is_pro: false, has_paid: false, video_credits: 35, credit_rule: null, stripe_subscription_id: null, paypal_subscription_id: null, dodo_subscription_id: null, ...perfil }],
    events: [], dodo_events: [], paypal_config: [], paypal_events: [], apple_events: [], apple_grants: [], apple_subscriptions: [] }
  // o que apple_apply_transaction faz, no que interessa à cota: conta que não existe, assinatura de outra conta, já concedida ou bloqueada, prazo vencido ou período mais velho; senão soma ou renova
  const aplicaApple = (a) => {
    const c = t.profiles.find((p) => p.id === a.p_user), s = t.apple_subscriptions.find((x) => x.original_transaction_id === a.p_original_id), g = t.apple_grants.find((x) => x.key === `${a.p_environment}/${a.p_transaction_id}/0`), diz = (data) => ({ data, error: null })
    if (!c) return diz({ state: 'orphan' }); if (s && s.user_id !== a.p_user) return diz({ state: 'other_account' }); if (g) return diz(g.mode === 'blocked' ? { state: 'recorded', reason: 'refunded' } : { state: 'already_granted', after: c.video_credits }); if (Date.parse(a.p_expires) <= hora.agora || (s && Date.parse(a.p_started) < Date.parse(s.period_started_at))) return diz({ state: 'recorded', reason: 'late' })
    c.video_credits = s && a.p_reason === 'RENEWAL' ? Math.max(c.video_credits, a.p_credits) : c.video_credits + a.p_credits; Object.assign(c, { plan: a.p_plan, is_pro: true, has_paid: true }); if (s) Object.assign(s, { last_transaction_id: a.p_transaction_id, period_started_at: a.p_started, expires_at: a.p_expires })
    t.apple_grants.push({ key: `${a.p_environment}/${a.p_transaction_id}/0`, environment: a.p_environment, original_transaction_id: a.p_original_id, mode: 'add', credits: a.p_credits }); if (!s) t.apple_subscriptions.push({ environment: a.p_environment, original_transaction_id: a.p_original_id, user_id: a.p_user, status: 'active', period_started_at: a.p_started, expires_at: a.p_expires, grace_until: null }); return diz({ state: 'granted', after: c.video_credits })
  }
  /** grant_apple_purchase_2612: a mesma concessão, com a troca de regra da conta e a marca da assinatura junto (KINEO-COMPRA-APPLE-2712). No banco de verdade: scripts/test-compra-apple-2712.mjs. */
  const aplicaComMarca = ({ p_unit, p_sold_by, ...a }) => {
    const c = t.profiles.find((p) => p.id === a.p_user), regra = c?.credit_rule ?? 'filme'; if (c && regra !== p_unit && p_sold_by !== 'segundo') return { data: { state: 'changed' }, error: null }
    const s = t.apple_subscriptions.find((x) => x.original_transaction_id === a.p_original_id), entra = Date.parse(a.p_expires) > hora.agora && !t.apple_grants.some((x) => x.key === `${a.p_environment}/${a.p_transaction_id}/0`) && !(s && (s.user_id !== a.p_user || Date.parse(a.p_started) < Date.parse(s.period_started_at)))
    const entregou = t.apple_grants.some((x) => x.original_transaction_id === a.p_original_id && x.mode !== 'blocked'); if (c && a.p_reason === 'RENEWAL') { if (entregou === Boolean(p_sold_by)) return { data: { state: 'changed' }, error: null }; if (!entregou) a = { ...a, p_reason: 'PURCHASE' } }
    if (c && p_sold_by === 'segundo' && regra === 'filme' && entra) troca({ p_user: a.p_user, p_rule: 'segundo', p_meta: { source: 'apple', reference: `${a.p_environment}/${a.p_transaction_id}` } })
    const r = aplicaApple(a); if (r.data.state === 'granted' && p_sold_by) t.apple_subscriptions.find((x) => x.original_transaction_id === a.p_original_id).credit_rule = p_sold_by === 'filme' && p_unit === 'segundo' ? 'filme' : null; return r }
  const troca = trocaDeRegra(() => t.profiles, () => t.events, () => t.apple_subscriptions), funcoes = { set_credit_rule_2612: troca, grant_apple_purchase_2612: aplicaComMarca }, rpc = Object.fromEntries(Object.entries(funcoes).map(([nome, f]) => [nome, (a) => semEssaFuncao(nome, a) ?? f(a)]))
  const db = bancoFalso(t, rpc, { id: U, email: 'a@exemplo.test' }), tabela = db.from, semColuna = { data: null, error: { code: '42703', message: 'column does not exist' } }, para = new Proxy({}, { get: (_o, k) => (k === 'then' ? (ok) => Promise.resolve(semColuna).then(ok) : () => para) })
  db.from = (tab) => { const q = tabela(tab); return tab !== 'profiles' ? q : new Proxy(q, { get: (o, k) => (k === 'select' ? (c, op) => (c === '*' || String(c).split(',').every((x) => COLUNAS.has(x.trim())) ? o.select(c, op) : para) : o[k]) }) }
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } })
  const rede = async (url, init = {}) => {
    const corpo = init.body && /^\{/.test(String(init.body)) ? JSON.parse(init.body) : null, u = String(url), post = init.method === 'POST'
    if (/dodopayments\.com\/checkouts$/.test(u)) { enviados.push(corpo); return json({ session_id: 'ses', checkout_url: 'https://pay.test/dodo' }) }
    if (/oauth2\/token$/.test(u)) return json({ access_token: 't', expires_in: 3600 }); if (/verify-webhook-signature$/.test(u)) return json({ verification_status: 'SUCCESS' })
    if (/catalogs\/products$/.test(u)) return json({ id: 'PROD' }); if (/billing\/plans$/.test(u)) return json({ id: 'P-' + corpo.name })
    if (post && /billing\/subscriptions$/.test(u)) { enviados.push(corpo); return json({ links: [{ rel: 'approve', href: 'https://pay.test/paypal' }] }) }
    const s = /billing\/subscriptions\/([\w-]+)$/.exec(u); if (s) return json(assinaturas.get(s[1])); const v = /payments\/sale\/([\w-]+)$/.exec(u); if (v) return json(assinaturas.get(v[1]))
    throw new Error('rede não prevista ' + u)
  }
  const NextResponse = { json: (body, i) => ({ body, status: i?.status ?? 200 }), redirect: (url, i) => ({ cookies:{set(){}}, url: String(url), status: typeof i === 'number' ? i : i?.status ?? 307 }) }
  // Replay pre-0101 subscriptions, including already subscribed owners.
  // The current price and approval gates are exercised by test-paypal-na-tela-0101.
  const legacyPayPal = {
    '@/lib/payments/paypalScreen0101': {
      screenTerms: async (_req,_db,_user,tier) => ({first:PRECO[tier],full:PRECO[tier],credits:40,film:null}),
      checkPlan: async () => {}, paypalMetric: async () => {},
    },
    '@/lib/payments/paypalApproval0101': { approval: async (_db,_user,order,create) => {
      const result = await create('fixture')
      const sent = enviados.at(-1)
      assert.ok(sent.custom_id.endsWith('|0101'))
      sent.custom_id = sent.custom_id.slice(0,-5)
      const tier = Object.keys(PRECO).find(k => PRECO[k] === order.full)
      t.paypal_config.find(r => r.value === sent.plan_id).key = L('lib/paypalCatalog.ts').paypalPlanConfigKey(tier, 'monthly')
      return result.links[0].href
    } },
  }
  const carrega = (quando) => loadCom(muda, { env: { ...ENV, ...ambiente, ...(quando ? { KINEO_MONTADA_EM_MS: String(quando) } : {}) }, globals: { Date: Relogio, Response, Headers, AbortSignal, fetch: rede }, mocks: { ...APPLE_LIB, ...legacyPayPal, 'next/server': { NextResponse }, '@supabase/supabase-js': { createClient: () => db }, '@/lib/supabase/server': { createClient: () => db } } })
  let L = carrega(montada)
  const pedido = (url, corpo = '', cabecalhos = {}) => ({ url, nextUrl: new URL(url), headers: new Headers({ 'x-vercel-ip-country': 'US', ...cabecalhos }), cookies: { get: () => undefined }, text: async () => corpo, json: async () => JSON.parse(corpo) })
  let aviso = 0
  const avisaDodo = (type, data, id = 'wh_' + ++aviso) => { const corpo = JSON.stringify({ type, data }), ts = String(Math.floor(hora.agora / 1000)), sig = createHmac('sha256', Buffer.from(SEGREDO.slice(6), 'base64')).update(`${id}.${ts}.${corpo}`).digest('base64'); return L('app/api/dodo/webhook/route.ts').POST(pedido('https://x.test/api/dodo/webhook', corpo, { 'webhook-id': id, 'webhook-timestamp': ts, 'webhook-signature': 'v1,' + sig })) }
  const avisaPaypal = (venda, id = 'EVT-' + ++aviso) => L('app/api/paypal/webhook/route.ts').POST(pedido('https://x.test/api/paypal/webhook', JSON.stringify({ id, event_type: 'PAYMENT.SALE.COMPLETED', resource: { id: venda } }), Object.fromEntries(['auth-algo', 'cert-url', 'transmission-id', 'transmission-sig', 'transmission-time'].map((k) => ['paypal-' + k, 'x']))))
  const transacao = (id, tier, extra = {}) => ({ environment: 'Production', productId: `com.usekineo.app.${NOME[tier]}.monthly`, transactionId: id, originalTransactionId: 'orig', purchaseDate: hora.agora, originalPurchaseDate: extra.purchaseDate ?? hora.agora, expiresDate: hora.agora + 30 * DIA, signedDate: hora.agora, type: 'Auto-Renewable Subscription', inAppOwnershipType: 'PURCHASED', appAccountToken: U, price: PRECO[tier] * 10, currency: 'USD', ...extra })
  const avisaApple = (tx) => { const jws = ['{}', JSON.stringify(tx), 'x'].map((x) => Buffer.from(x).toString('base64url')).join('.'); return L('lib/payments/apple/apply.ts').handleSignedTransaction(jws, U, { ...L('lib/payments/apple/server.ts').appleDeps(db, '/teste'), verifierFor: () => ({ transaction: async () => tx }) }) }
  /** O aviso da Apple, sem o app: a outra porta. */
  const noticiaApple = (tx, tipo = 'SUBSCRIBED') => { const jws = ['{}', JSON.stringify({ data: { environment: 'Production' } }), 'x'].map((x) => Buffer.from(x).toString('base64url')).join('.'); return L('lib/payments/apple/apply.ts').handleNotification(jws, { ...L('lib/payments/apple/server.ts').appleDeps(db, '/teste'), verifierFor: () => ({ transaction: async () => tx, notification: async () => ({ notificationUUID: 'n' + ++aviso, signedDate: hora.agora, notificationType: tipo, data: { signedTransactionInfo: 'x' } }) }) }) }
  const m = { hora, t, db, L, enviados, pedido,
    /** A versão nova do site entra no ar: daqui em diante quem responde é ela. */
    publica: (quando) => { L = m.L = carrega(quando) },
    /** Outra compra, em outro caixa, leva a conta para a regra nova. */
    outraCompra: () => rpc.set_credit_rule_2612({ p_user: U, p_rule: 'segundo', p_meta: { source: 'stripe', reference: 'cs' } }),
    abre: (caixa, resto) => L(`app/api/${caixa}/checkout/route.ts`).GET(pedido(`https://x.test/api/${caixa}/checkout?${caixa === 'paypal' ? 'from=card_recovery&' : ''}${resto}`)), assinaturas, avisaDodo, avisaPaypal, avisaApple, noticiaApple, transacao, conta: () => t.profiles[0], estado: () => [t.profiles[0].video_credits, t.profiles[0].credit_rule],
    trocas: () => t.events.filter((e) => e.name === 'credit_rule_changed').map(({ metadata: x }) => [x.from, x.to, x.before, x.after, x.source, x.reference]), concedido: () => t.events.filter((e) => e.name === 'payment_success').at(-1)?.metadata.credits_granted,
    /** As próximas `vezes` leituras da regra (ou confirmações da troca, ou concessões da Apple) respondem isto. */
    falha: (resposta, vezes = 1, onde = 'leitura') => { let falta = vezes; const funcao = { troca: 'set_credit_rule_2612', apple: 'grant_apple_purchase_2612' }[onde]; if (funcao) { const r = rpc[funcao]; rpc[funcao] = (a) => (falta-- > 0 ? resposta : r(a)); return } const from = db.from; db.from = (tab) => { const q = from(tab); return tab !== 'profiles' ? q : new Proxy(q, { get: (o, k) => (k === 'select' ? (c, op) => (/credit_rule/.test(c) && falta-- > 0 ? { eq: () => ({ maybeSingle: async () => resposta }) } : o.select(c, op)) : o[k]) }) } },
    /** Alguém mexe na conta logo depois de o aviso ler o saldo. */
    noMeio: (mexe) => { let vez = 1; const from = db.from; db.from = (tab) => { const q = from(tab); return tab !== 'profiles' ? q : new Proxy(q, { get: (o, k) => (k === 'select' ? (c, op) => { const r = o.select(c, op); if (!/video_credits/.test(c) || !/plan/.test(c) || vez-- <= 0) return r; return new Proxy(r, { get: (p, z) => (z === 'eq' ? (...a) => { const e = p.eq(...a); const um = (f) => () => e[f]().then((x) => { mexe(t.profiles[0]); return x }); return { single: um('single'), maybeSingle: um('maybeSingle') } } : p[z]) }) } : o[k]) }) } } }
  /** A compra inteira em cada caixa: abre em `abre`, paga em `paga`. Devolve o que repete o mesmo aviso. */
  m.compra = {
    dodo: async (tier, { abre = hora.agora, paga = abre + MIN, cr = daPagina(abre), entre = async () => {} } = {}) => {
      hora.agora = abre; const n = enviados.length, r = await L('app/api/dodo/checkout/route.ts').GET(pedido(`https://x.test/api/dodo/checkout?tier=${tier}${noEndereco(cr)}`)); assert.equal(enviados.length, n + 1, 'a Dodo abriu: ' + JSON.stringify(r)); const md = enviados.at(-1).metadata
      await entre(); hora.agora = paga; const data = { subscription_id: 'sub_d', product_id: 'pdt_' + NOME[tier], created_at: new Date(paga).toISOString(), currency: 'USD', recurring_pre_tax_amount: PRECO[tier], metadata: md }
      const faz = async () => { const a = await avisaDodo('subscription.active', data); hora.agora = paga + 5 * MIN; const b = await avisaDodo('payment.succeeded', { payment_id: 'pay', subscription_id: 'sub_d', metadata: md, total_amount: PRECO[tier], currency: 'USD' }), c = await avisaDodo('subscription.renewed', data); hora.agora = paga; return [a.status, b.status, c.status] }
      const s = await faz(); return { status: s, repete: faz, renova: async (quando) => { hora.agora = quando; return (await avisaDodo('subscription.renewed', data)).status }, md }
    },
    paypal: async (tier, { abre = hora.agora, paga = abre + MIN, cr = daPagina(abre), entre = async () => {} } = {}) => {
      hora.agora = abre; const n = enviados.length, r = await L('app/api/paypal/checkout/route.ts').GET(pedido(`https://x.test/api/paypal/checkout?from=card_recovery&tier=${tier}&billing=monthly${noEndereco(cr)}`)); assert.equal(enviados.length, n + 1, 'o PayPal abriu: ' + JSON.stringify(r)); const s = enviados.at(-1)
      await entre(); hora.agora = paga; assinaturas.set('SUB', { id: 'SUB', status: 'ACTIVE', custom_id: s.custom_id, plan_id: s.plan_id }); const venda = (id) => { assinaturas.set(id, { id, state: 'completed', billing_agreement_id: 'SUB', amount: { total: (PRECO[tier] / 100).toFixed(2), currency: 'USD' } }); return id }
      const faz = async () => [(await avisaPaypal(venda('SALE1'))).status], st = await faz(); return { status: st, repete: faz, renova: async (quando) => { hora.agora = quando; return (await avisaPaypal(venda('SALE2'))).status }, custom: s.custom_id }
    },
    apple: async (tier, { abre = hora.agora, paga = abre + MIN } = {}) => { hora.agora = paga; const tx = transacao('t1', tier), faz = async () => [(await avisaApple(tx)).status]; const st = await faz(); return { status: st, repete: faz, renova: async (quando) => { hora.agora = quando; return (await avisaApple(transacao('t2', tier, { transactionReason: 'RENEWAL', originalPurchaseDate: paga }))).status } } },
  }
  return m
}
const CAIXAS = ['dodo', 'paypal', 'apple'], certos = (r) => assert.ok(r.status.every((s) => s === 200), JSON.stringify(r.status))

export const cenasDosTrilhos = {
  // quem chega: antes da virada tudo como hoje; depois, a cota da regra nova e o saldo antigo convertido uma vez, com o registro. O mesmo aviso de novo não muda nada
  chega: async (mundo) => {
    for (const caixa of CAIXAS) for (const [agora, perfil, fica, regra, troca] of [
      // a Apple não sabe que tela a pessoa viu: conta que ainda é por filme compra por filme nas primeiras 48 horas, e o app mostra isso (cena "tela")
      ...(caixa === 'apple' ? [[VIRADA + HORA, {}, 35 + 40, null, false], [VIRADA + 48 * HORA, {}, 60 + 60, 'segundo', true]] : [[VIRADA + HORA, {}, 60 + 60, 'segundo', true]]),
      [VIRADA - DIA, {}, 35 + 40, null, false], [VIRADA + 40 * DIA, { video_credits: 100 }, convertido(100) + 60, 'segundo', true], [VIRADA + 40 * DIA, { credit_rule: 'segundo', video_credits: 15 }, 15 + 60, 'segundo', false], [VIRADA + 40 * DIA, { video_credits: 0 }, 60, 'segundo', true]]) {
      const m = mundoDosTrilhos(mundo, { agora, perfil }), antes = m.conta().video_credits, nome = `${caixa} ${JSON.stringify([agora - VIRADA, perfil])}`, r = await m.compra[caixa]('starter'); certos(r)
      const ref = { dodo: 'sub_d', paypal: 'SUB', apple: 'Production/t1' }[caixa], registro = troca ? [['filme', 'segundo', antes, convertido(antes), caixa, ref]] : []
      assert.deepEqual(m.estado(), [fica, regra], nome); assert.deepEqual(m.trocas(), registro, nome); assert.equal(m.conta().plan, 'starter')
      certos({ status: await r.repete() }); assert.deepEqual(m.estado(), [fica, regra], nome + ' de novo'); assert.deepEqual(m.trocas(), registro)
      assert.equal(antes + (m.L('lib/admin/ledgerGrants.ts').summarizeLedgerGrants(m.t.events).get(U)?.total ?? 0) + (regra ? 60 : 40), fica, 'o painel do admin explica o saldo inteiro')
      if (caixa === 'paypal') assert.equal(m.concedido(), regra ? 60 : 40, 'o registro da venda diz o que foi concedido')
    }
    // Creator e Studio: mesma cota nas duas regras, e o saldo antigo convertido do mesmo jeito
    for (const caixa of CAIXAS) for (const [tier, cota] of [['basic', 150], ['pro', 320]]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + 2 * DIA, perfil: { video_credits: 41 } }); certos(await m.compra[caixa](tier)); assert.deepEqual(m.estado(), [convertido(41) + cota, 'segundo'], caixa + tier) }
  },
  // vale o que estava na tela: caixa aberto antes da virada e pago depois é compra de hoje
  naTela: async (mundo) => { for (const caixa of ['dodo', 'paypal']) { const m = mundoDosTrilhos(mundo, { agora: VIRADA - MIN }); certos(await m.compra[caixa]('starter', { abre: VIRADA - MIN, paga: VIRADA + 3 * HORA })); assert.deepEqual(m.estado(), [75, null], caixa); assert.deepEqual(m.trocas(), []) } },
  // sem a prova da conta que a página mostrou, nada é aberto: a pessoa volta aos planos, que mostram a de hoje. A aba de antes compra pela de antes por 48 horas, e a versão do
  // site montada antes da virada vende como sempre, com qualquer marca
  prova: async (mundo) => {
    for (const caixa of ['dodo', 'paypal']) {
      for (const [depois, cr] of [[0, null], [10 * MIN, null], [10 * MIN, ''], [10 * MIN, 'outra'], [48 * HORA, 'filme'], [49 * HORA, 'filme'], [60 * DIA, 'filme'], [60 * DIA, null]]) {
        const m = mundoDosTrilhos(mundo, { agora: VIRADA + depois }), nome = `${caixa} ${JSON.stringify([depois / HORA, cr])}`, r = await m.abre(caixa, 'tier=starter&billing=monthly' + noEndereco(cr)); assert.deepEqual([m.enviados, m.t.events, m.estado()], [[], [], [35, null]], nome + ': nada foi aberto')
        const volta = new URL(r.url); assert.equal(volta.pathname, '/pricing', nome); assert.match(volta.searchParams.get('checkout_error'), /^Plan credits changed on January 1, 2027\. See what each plan gives now, then choose yours\.$/, nome)
      }
      for (const [abre, cr, paga, regra] of [[47 * HORA, 'filme', 70 * HORA, null], [48 * HORA - 1, 'filme', 71 * HORA, null], [10 * MIN, 'filme', HORA, null], [49 * HORA, 'segundo', 50 * HORA, 'segundo'], [90 * DIA, 'segundo', 91 * DIA, 'segundo']]) {
        const m = mundoDosTrilhos(mundo, { agora: VIRADA + abre }); certos(await m.compra[caixa]('starter', { abre: VIRADA + abre, paga: VIRADA + paga, cr })); assert.deepEqual(m.estado(), regra ? [120, 'segundo'] : [75, null], `${caixa} ${JSON.stringify([abre / HORA, cr])}`)
      }
      for (const agora of [VIRADA - DIA, VIRADA + MIN, VIRADA + 10 * DIA]) for (const cr of [null, 'filme', 'segundo', 'outra']) { const m = mundoDosTrilhos(mundo, { agora, montada: VIRADA - 2 * DIA }); certos(await m.compra[caixa]('starter', { cr })); assert.deepEqual(m.estado(), [75, null], `${caixa}, versão de antes ${JSON.stringify([agora - VIRADA, cr])}`) }
      const nova = mundoDosTrilhos(mundo, { agora: VIRADA + MIN, montada: VIRADA + 1 }); certos(await nova.compra[caixa]('starter')); assert.deepEqual(nova.estado(), [120, 'segundo'], caixa)
    }
    // o login do PayPal no meio do caminho leva a mesma conta, e só ela
    const intencao = mundoDosTrilhos(mundo, { agora: VIRADA }).L('lib/paypalCheckoutIntent.ts').resolvePaypalCheckoutIntent; for (const [cr, leva] of [['segundo', 'segundo'], ['filme', 'filme'], ['outra', null], [null, null]]) assert.equal(new URL(intencao(new URLSearchParams('tier=basic&billing=annual' + noEndereco(cr))).resumePath, 'https://x.test').searchParams.get('cr'), leva)
    // a Apple não tem endereço, e o app não manda marca: vale a hora da compra e a conta. A versão de antes da virada vende por filme em qualquer hora
    for (const [montada, regra, quando, fica] of [[VIRADA, null, 0, [75, null]], [VIRADA, null, 48 * HORA - 2 * MIN, [75, null]], [VIRADA, null, 48 * HORA, [120, 'segundo']], [VIRADA, 'segundo', 0, [95, 'segundo']], [VIRADA - DIA, null, 0, [75, null]], [VIRADA - DIA, null, 60 * DIA, [75, null]], [VIRADA - DIA, 'segundo', 60 * DIA, [35 + 69, 'segundo']]]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + quando, montada, perfil: { credit_rule: regra } }); certos(await m.compra.apple('starter')); assert.deepEqual(m.estado(), fica, 'Apple ' + JSON.stringify([montada - VIRADA, regra, quando])) }
  },
  // o que vai para o fornecedor: a Dodo leva a regra por escrito nas duas, com selo, e o resto do pedido é o de hoje; o PayPal, antes da virada, é igual ao de hoje
  porEscrito: async (mundo) => {
    for (const [agora, regra] of [[VIRADA - 1, 'filme'], [VIRADA, 'segundo']]) {
      const m = mundoDosTrilhos(mundo, { agora }), { md: { credit_rule, credit_rule_at, credit_rule_seal, ...resto } } = await m.compra.dodo('starter'), inicio = m.t.events.find((e) => e.name === 'dodo_checkout_started').metadata, cota = regra === 'segundo' ? 60 : 40
      assert.deepEqual([credit_rule, credit_rule_at], [regra, String(agora)]); assert.match(credit_rule_seal, /^[\w-]{32}$/); assert.deepEqual(resto, { supabase_user_id: U, sku: 'starter', tier: 'starter', pack: '', pack_credits: String(cota), ip_country: 'US', mode: 'live', browser_session_id: '' }); assert.deepEqual([inicio.credits, inicio.credit_rule], [cota, regra])
      const p = await mundoDosTrilhos(mundo, { agora }).compra.paypal('starter'); assert.equal(p.custom, regra === 'segundo' ? U + '|segundo' : U)
    }
  },
  // quem já assina compra pela conta que a tela mostrou a ela, com qualquer marca da página, e o que fica escrito é o que entra. Sem ler a conta, nada é aberto
  assinante: async (mundo) => {
    const agora = VIRADA + 20 * DIA, velho = { plan: 'basic', is_pro: true, video_credits: 7 }, novo = { ...velho, credit_rule: 'segundo' }
    for (const caixa of ['dodo', 'paypal']) for (const cr of ['segundo', 'filme', 'outra', null]) for (const [perfil, regra, cota] of [[velho, 'filme', 40], [novo, 'segundo', 60]]) {
      const m = mundoDosTrilhos(mundo, { agora, perfil }), r = await m.compra[caixa]('starter', { cr }), nome = caixa + JSON.stringify([cr, regra]); certos(r); assert.deepEqual([m.estado(), m.trocas()], [[7 + cota, perfil.credit_rule ?? null], []], nome)
      if (caixa === 'dodo') assert.deepEqual([r.md.credit_rule, r.md.pack_credits, m.t.events.find((e) => e.name === 'dodo_checkout_started').metadata.credits], [regra, String(cota), cota], nome); else assert.deepEqual([r.custom, m.concedido()], [regra === 'segundo' ? U + '|segundo' : U, cota], nome)
    }
    for (const caixa of ['dodo', 'paypal']) { const m = mundoDosTrilhos(mundo, { agora, perfil: velho }); m.falha({ data: null, error: { code: '57014' } }, 9); const r = await m.abre(caixa, 'tier=starter&billing=monthly&cr=segundo'); assert.deepEqual([m.enviados, m.t.events], [[], []], caixa); assert.equal(new URL(r.url).searchParams.get('checkout_error'), 'We could not read your account just now. Nothing was charged. Please try again.') }
    const m = mundoDosTrilhos(mundo, { agora }), post = (cr) => m.L('app/api/dodo/checkout/route.ts').POST(m.pedido('https://x.test/api/dodo/checkout?x=1' + noEndereco(cr), '{"tier":"starter"}')); assert.equal((await post(null)).status, 409); assert.equal((await post('segundo')).status, 200); m.falha({ data: null, error: { code: '57014' } }, 9); assert.equal((await post('segundo')).status, 503)
  },
  // vendida por filme (aba de antes, até 48 h) numa conta que já é por segundo: a cota entra convertida, na compra e na renovação, e a conta não volta
  porFilmeNaConta: async (mundo) => {
    for (const caixa of ['dodo', 'paypal']) for (const [tier, cota] of [['starter', 69], ['basic', 258], ['pro', 549]]) {
      const m = mundoDosTrilhos(mundo, { agora: VIRADA + 3 * HORA, perfil: { credit_rule: 'segundo', video_credits: 15 } }), r = await m.compra[caixa](tier, { cr: 'filme' }), nome = caixa + tier; certos(r); assert.deepEqual([m.estado(), m.trocas()], [[15 + cota, 'segundo'], []], nome); if (caixa === 'paypal') assert.equal(m.concedido(), cota)
      certos({ status: await r.repete() }); assert.deepEqual(m.estado(), [15 + cota, 'segundo'], nome + ' de novo'); m.conta().video_credits = 3; assert.equal(await r.renova(VIRADA + 32 * DIA), 200); assert.deepEqual([m.estado(), m.trocas()], [[cota, 'segundo'], []], nome + ' renovação')
    }
    // o plano indiano só foi vendido por filme
    for (const [credit_rule, cota] of [[null, 40], ['segundo', 69]]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + DIA, perfil: { credit_rule, video_credits: 5 } }), G = m.L('lib/payments/grant.ts'), pede = (renewal) => G.grantIndiaPlan0912(m.db, { userId: U, tier: 'starter', credits: 40, subscriptionId: 'in', subscriptionColumn: 'dodo_subscription_id', renewal }); await pede(false); assert.equal(m.conta().video_credits, 5 + cota); await pede(false); assert.equal(m.conta().video_credits, 5 + cota); await pede(true); assert.equal(m.conta().video_credits, cota) }
  },
  // duas páginas abertas antes de assinar, uma por regra, e as duas pagas: em qualquer ordem a conta fica igual, com até 1 crédito de arredondamento
  duasPaginas: async (mundo) => {
    const mundoNovo = () => mundoDosTrilhos(mundo, { agora: VIRADA + HORA, perfil: { video_credits: 3 } }), fim = {}
    for (const [porSegundo, porFilme] of [['dodo', 'paypal'], ['paypal', 'dodo']]) {
      const a = mundoNovo(); let r2; const r1 = await a.compra[porSegundo]('starter', { cr: 'segundo', entre: async () => { certos(r2 = await a.compra[porFilme]('starter', { cr: 'filme' })) } }); certos(r1); fim.filmeAntes = a.estado()
      const b = mundoNovo(); let r4; const r3 = await b.compra[porFilme]('starter', { cr: 'filme', entre: async () => { certos(r4 = await b.compra[porSegundo]('starter', { cr: 'segundo' })) } }); certos(r3); fim.segundoAntes = b.estado()
      assert.deepEqual(fim, { filmeAntes: [convertido(43) + 60, 'segundo'], segundoAntes: [convertido(3) + 60 + 69, 'segundo'] }, porSegundo); assert.ok(Math.abs(fim.filmeAntes[0] - fim.segundoAntes[0]) <= 1); assert.deepEqual([a.trocas().length, b.trocas().length], [1, 1])
      for (const [m, rs] of [[a, [r1, r2]], [b, [r3, r4]]]) { const antes = m.estado(); for (const r of rs) certos({ status: await r.repete() }); assert.deepEqual(m.estado(), antes, 'os avisos de novo') }
    }
  },
  // o número que a tela mostra para cada forma de pagar é o que ela concede: conta nova, antiga, de cortesia (plano sem assinatura), e quem já assina um plano, nas duas regras
  tela: async (mundo) => {
    for (const agora of [VIRADA - DIA, VIRADA + DIA + HORA]) for (const perfil of [{}, { credit_rule: 'segundo' }, { plan: 'basic', is_pro: true }, { plan: 'basic', is_pro: true, credit_rule: 'segundo' }, { plan: 'pro', is_pro: false }]) for (const caixa of CAIXAS) for (const tier of ['starter', 'basic', 'pro']) {
      if (agora < VIRADA && perfil.credit_rule) continue // ninguém está na regra nova antes da virada
      const m = mundoDosTrilhos(mundo, { agora, perfil: { video_credits: 7, ...perfil } }), { compra } = await m.L('lib/credits/regraNaTelaServer2701.ts').regrasNaTela(m.db, { id: U }), mostra = caixa === 'apple' ? m.L('lib/payments/apple/telaDoApp.ts').numerosDoApp(m.conta(), agora).plan_credits[tier] : m.L('lib/credits/regraDoCredito2701.ts').creditosDosPlanos(compra)[tier]
      certos(await m.compra[caixa](tier)); const [saldo] = m.estado(), convertidos = m.trocas().length ? convertido(7) : 7
      assert.equal(saldo - convertidos, mostra, `${caixa} ${tier} ${JSON.stringify([agora - VIRADA, perfil])}`); if (perfil.is_pro) assert.deepEqual([m.estado()[1], m.trocas()], [perfil.credit_rule ?? null, []], 'quem já assina fica na regra dela')
    }
  },
  // renovação: a cota da regra com que a assinatura foi vendida, na unidade da conta, nunca a data
  renova: async (mundo) => {
    // vendida por filme, e a conta passa para a regra nova por outra compra: a renovação vale o que foi pago
    for (const caixa of CAIXAS) for (const [tier, cota, convertida] of [['starter', 40, 69], ['basic', 150, 258]]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA - 10 * DIA, perfil: { video_credits: 0 } }), r = await m.compra[caixa](tier); assert.deepEqual(m.estado(), [cota, null]); m.outraCompra(); assert.deepEqual(m.estado(), [convertida, 'segundo'], caixa); m.conta().video_credits = 3; assert.equal(await r.renova(VIRADA + 20 * DIA), 200); assert.deepEqual([m.estado(), m.trocas().length], [[convertida, 'segundo'], 1], `${caixa} ${tier}: renovação depois da troca`) }
    // o aviso da compra por segundo se perdeu e só a renovação chegou: a conta muda antes de receber
    for (const caixa of ['dodo', 'paypal']) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + DIA, perfil: { video_credits: 10 } }), r = await m.compra[caixa]('starter'); Object.assign(m.conta(), { credit_rule: null, video_credits: 10 }); m.t.events.length = 0; assert.equal(await r.renova(VIRADA + 31 * DIA), 200); assert.deepEqual([m.estado(), m.trocas()[0].slice(0, 4)], [[60, 'segundo'], ['filme', 'segundo', 10, 18]], caixa) }
    for (const caixa of CAIXAS) for (const [compraEm, cota] of [[VIRADA - 10 * DIA, 40], [VIRADA + 2 * DIA, 60]]) { const m = mundoDosTrilhos(mundo, { agora: compraEm, perfil: { video_credits: 0 } }), r = await m.compra[caixa]('starter'); m.conta().video_credits = 3; assert.equal(await r.renova(compraEm + 30 * DIA), 200); assert.deepEqual(m.estado(), [cota, cota === 60 ? 'segundo' : null], `${caixa} ${cota}`); assert.equal(m.trocas().length, cota === 60 ? 1 : 0) }
    // assinante antigo da Apple com a renovação atrasada: o plano caiu e a Apple cobrou dias depois. É renovação, e a conta não muda de regra
    const m = mundoDosTrilhos(mundo, { agora: VIRADA - 20 * DIA, perfil: { video_credits: 0 } }), r = await m.compra.apple('starter'); Object.assign(m.conta(), { plan: 'free', is_pro: false, video_credits: 2 }); assert.equal(await r.renova(VIRADA + 15 * DIA), 200); assert.deepEqual(m.estado(), [40, null])
  },
  // sem ler a regra, ou sem o banco confirmar a troca, nada é concedido e o fornecedor reenvia; no reenvio, a conta certa, uma vez
  semLer: async (mundo) => {
    const erros = [{ data: null, error: { code: '57014' } }, { data: null, error: { code: '42703' } }, { data: null, error: { code: 'PGRST204' } }, { data: {}, error: null }]
    for (const caixa of CAIXAS) for (const [agora, fica, regra] of [[VIRADA + 3 * DIA, 120, 'segundo'], [VIRADA - DIA, 75, null]]) for (const erro of erros) {
      const m = mundoDosTrilhos(mundo, { agora }), nome = caixa + JSON.stringify([agora - VIRADA, erro]); const arma = async () => m.falha(erro, caixa === 'paypal' && erro.data ? 2 : 1) /* a 1ª leitura do PayPal é a do dono; a regra sai da seguinte */; if (caixa === 'apple') await arma(); const r = await m.compra[caixa]('starter', { entre: arma }); assert.equal(r.status[0], 500, nome)
      if (caixa !== 'dodo') assert.deepEqual(m.estado(), [35, null], nome) // na Dodo, o aviso seguinte da mesma compra já entrega
      certos({ status: await r.repete() }); assert.deepEqual(m.estado(), [fica, regra], nome)
    }
    for (const caixa of CAIXAS) for (const erro of [{ data: null, error: { code: 'PGRST202' } }, { data: null, error: null }, { data: { changed: false, rule: null }, error: null }]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + 3 * DIA }); m.falha(erro, 1, caixa === 'apple' ? 'apple' : 'troca'); const r = await m.compra[caixa]('starter'); assert.equal(r.status[0], 500, caixa); if (caixa === 'apple') assert.deepEqual([m.estado(), m.trocas()], [[35, null], []], 'a Apple troca a regra junto com a concessão, ou nada'); certos({ status: await r.repete() }); assert.deepEqual(m.estado(), [120, 'segundo'], caixa); assert.equal(m.trocas().length, 1) }
    // a renovação também para
    for (const caixa of CAIXAS) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + 3 * DIA, perfil: { video_credits: 0 } }), r = await m.compra[caixa]('starter'); m.conta().video_credits = 3; m.falha(erros[1], 1); assert.equal(await r.renova(VIRADA + 33 * DIA), 500, caixa); assert.equal(m.conta().video_credits, 3); assert.equal(await r.renova(VIRADA + 33 * DIA), 200); assert.equal(m.conta().video_credits, 60) }
  },
  // um filme cobrado ou estornado entre a leitura e a soma, e dois avisos juntos: nada se perde e nada entra em dobro
  noMesmoInstante: async (mundo) => {
    for (const delta of [-30, 21]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + DIA }); m.noMeio((c) => { c.video_credits += delta }); certos(await m.compra.dodo('starter')); assert.deepEqual(m.estado(), [120 + delta, 'segundo'], `Dodo ${delta}`) }
    for (const delta of [-30, 21]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + DIA }); let vez = 0; const from = m.db.from; m.db.from = (tab) => { const q = from(tab); return tab !== 'profiles' ? q : new Proxy(q, { get: (o, k) => (k === 'update' ? (v) => { if (vez++ === 0) m.conta().video_credits += delta; return o.update(v) } : o[k]) }) }
      const r = await m.compra.paypal('starter'); assert.equal(r.status[0], 500, 'o PayPal reenvia'); assert.deepEqual(m.estado(), [60 + delta, 'segundo']); certos({ status: await r.repete() }); assert.deepEqual(m.estado(), [120 + delta, 'segundo'], `PayPal ${delta}`) }
    // outra compra muda a regra da conta entre a leitura e a gravação de uma renovação por filme: nada é gravado, e no reenvio a cota entra convertida
    { const m = mundoDosTrilhos(mundo, { agora: VIRADA + HORA, perfil: { video_credits: 0 } }), r = await m.compra.dodo('starter', { cr: 'filme' }), from = m.db.from; let vez = 0; m.db.from = (tab) => { const q = from(tab); return tab !== 'profiles' ? q : new Proxy(q, { get: (o, k) => (k === 'update' ? (v) => { if (vez++ === 0) m.outraCompra(); return o.update(v) } : o[k]) }) }; assert.equal(await r.renova(VIRADA + 31 * DIA), 500, 'a renovação da Dodo espera o reenvio'); assert.deepEqual(m.estado(), [69, 'segundo']); assert.equal(await r.renova(VIRADA + 31 * DIA), 200); assert.deepEqual(m.estado(), [69, 'segundo']) }
    const m = mundoDosTrilhos(mundo, { agora: VIRADA + DIA }), r = await m.compra.dodo('starter', {}); m.conta().video_credits = 0; const juntos = await Promise.all([r.repete(), r.repete()]); assert.ok(juntos.flat().every((s) => s === 200)); assert.deepEqual(m.estado(), [0, 'segundo'], 'a compra que já entrou não entra de novo, nem com o saldo gasto')
    const n = mundoDosTrilhos(mundo, { agora: VIRADA + DIA }), data = { subscription_id: 'sub_d', created_at: new Date(VIRADA + DIA).toISOString(), currency: 'USD', recurring_pre_tax_amount: 900, metadata: { supabase_user_id: U, sku: 'starter', credit_rule: 'segundo' } }
    const [a, b] = await Promise.all([n.avisaDodo('subscription.active', data), n.avisaDodo('subscription.renewed', data)]); assert.deepEqual([a.status, b.status], [200, 200]); assert.deepEqual(n.estado(), [120, 'segundo'], 'ativação e 1ª cobrança juntas'); assert.equal(n.trocas().length, 1)
  },
  // outra compra muda a regra da conta entre a leitura e a soma de uma cota por filme: lê de novo, e a cota entra convertida, mesmo com o saldo em zero, que a conversão não muda
  regraNoMeio: async (mundo) => {
    for (const [saldo, fica] of [[35, 60 + 69], [0, 69]]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + HORA, perfil: { video_credits: saldo } }); m.noMeio(() => m.outraCompra()); certos(await m.compra.dodo('starter', { cr: 'filme' })); assert.deepEqual(m.estado(), [fica, 'segundo'], 'Dodo ' + saldo) }
    for (const [saldo, fica] of [[35, 60 + 69], [0, 69]]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + HORA, perfil: { video_credits: saldo } }), from = m.db.from; let vez = 0; m.db.from = (tab) => { const q = from(tab); return tab !== 'profiles' ? q : new Proxy(q, { get: (o, k) => (k === 'update' ? (v) => { if (vez++ === 0) m.outraCompra(); return o.update(v) } : o[k]) }) }; const r = await m.compra.paypal('starter', { cr: 'filme' }); assert.equal(r.status[0], 500, 'o PayPal reenvia'); certos({ status: await r.repete() }); assert.deepEqual(m.estado(), [fica, 'segundo'], 'PayPal ' + saldo) }
  },
  // a assinatura do PayPal continua sendo de quem comprou, com ou sem a regra ao lado da conta: a promoção do Kling 4.0 confere o dono nela
  donoNoPaypal: async (mundo) => {
    for (const agora of [VIRADA - DIA, VIRADA + DIA]) {
      const m = mundoDosTrilhos(mundo, { agora }), r = await m.compra.paypal('basic'), iso = (ms) => new Date(ms).toISOString(); certos(r)
      Object.assign(m.assinaturas.get('SUB'), { start_time: iso(agora), billing_info: { next_billing_time: iso(agora + 30 * DIA), last_payment: { time: iso(agora), amount: { value: '19.00' } } } })
      const dono = (id) => m.L('lib/kling4PromoServer.ts').resolveKling4PaidSubscription(m.db, id, agora + HORA); assert.equal((await dono(U))?.provider, 'paypal', r.custom); m.assinaturas.get('SUB').custom_id = r.custom.replace(U, OUTRA); assert.equal(await dono(U), null, 'a de outra conta não vale')
    }
  },
  // a página mostrou uma conta, e a versão nova entrou no ar antes de o aviso chegar, dias depois da virada: vale a que a página mostrou
  trocaDeVersao: async (mundo) => {
    const abre = VIRADA + 80 * HORA, nova = abre + 30 * MIN
    for (const caixa of ['dodo', 'paypal']) for (const cr of [null, 'filme']) { const m = mundoDosTrilhos(mundo, { agora: abre, montada: VIRADA - 2 * DIA }), r = await m.compra[caixa]('starter', { cr, paga: abre + HORA, entre: async () => m.publica(nova) }); certos(r); assert.deepEqual([m.estado(), m.trocas()], [[75, null], []], caixa); m.conta().video_credits = 2; assert.equal(await r.renova(abre + 31 * DIA), 200); assert.deepEqual(m.estado(), [40, null], caixa + ': e a renovação também') }
    // a Apple: vale a hora daquela compra e a conta de quem comprou, por mais tarde que o aviso chegue; e o que outra conta viu não decide nada
    for (const [regra, comprada, fica, vendida] of [[null, VIRADA - 1, [75, null], 'filme'], [null, VIRADA, [75, null], 'filme'], [null, VIRADA + 48 * HORA - 1, [75, null], 'filme'], [null, VIRADA + 48 * HORA, [120, 'segundo'], 'segundo'], [null, abre, [120, 'segundo'], 'segundo'], ['segundo', VIRADA - 1, [35 + 69, 'segundo'], 'filme'], ['segundo', VIRADA, [95, 'segundo'], 'segundo'], ['segundo', abre, [95, 'segundo'], 'segundo']]) for (const outra of [false, true]) for (const porta of ['avisaApple', 'noticiaApple']) {
      const nome = 'Apple ' + JSON.stringify([regra, comprada - VIRADA, outra, porta]), m = mundoDosTrilhos(mundo, { agora: abre + 3 * HORA, montada: nova, perfil: { credit_rule: regra } }); if (outra) m.t.events.push({ id: 'outra', name: 'trial_credits_granted', user_id: OUTRA, created_at: new Date(VIRADA).toISOString(), metadata: { credits: 15, credit_rule: 'segundo' } })
      const tx = m.transacao('t1', 'starter', { purchaseDate: comprada }); assert.equal((await m[porta](tx)).status, 200); assert.deepEqual(m.estado(), fica, nome); assert.equal(m.t.events.filter((e) => e.name === 'payment_success')[0].metadata.credit_rule, vendida === 'segundo' ? 'segundo' : undefined, nome)
      // a outra porta com a mesma compra não soma, e o app continua sendo de quem comprou
      assert.equal((await m[porta === 'avisaApple' ? 'noticiaApple' : 'avisaApple'](tx)).status, 200); assert.deepEqual(m.estado(), fica, nome + ': as duas portas'); assert.equal((await m.avisaApple({ ...tx, transactionId: 't9', appAccountToken: OUTRA })).status, 403, nome)
    }
    // o primeiro aviso se perdeu e chegou a renovação: a assinatura que ainda não temos entra pela compra que a começou, numa conta de cada regra
    for (const [comecou, regra, fica, marca] of [[-5 * DIA, null, [40, null], null], [HORA, null, [40, null], null], [10 * DIA, null, [60, 'segundo'], null], [-5 * DIA, 'segundo', [69, 'segundo'], 'filme'], [10 * DIA, 'segundo', [60, 'segundo'], null]]) {
      const m = mundoDosTrilhos(mundo, { agora: VIRADA + 40 * DIA, perfil: { video_credits: 0, credit_rule: regra } }), nome = JSON.stringify([comecou, regra]), renova = (id) => m.noticiaApple(m.transacao(id, 'starter', { transactionReason: 'RENEWAL', originalPurchaseDate: VIRADA + comecou }), 'DID_RENEW'); assert.equal((await renova('t2')).status, 200); assert.deepEqual([m.estado(), m.t.apple_subscriptions[0].credit_rule ?? null], [fica, marca], nome)
      m.conta().video_credits = 1; m.hora.agora += 30 * DIA; assert.equal((await renova('t3')).status, 200); assert.equal(m.estado()[0], fica[0], nome + ': a seguinte')
    }
  },
  // a assinatura da Apple que a conta já tinha fica marcada como vendida por filme quando outra compra muda a conta; comprar de novo por ela tira a marca; e a compra antiga que chega tarde a põe
  marcaDaApple: async (mundo) => {
    const marca = (m) => m.t.apple_subscriptions[0]?.credit_rule ?? null, m = mundoDosTrilhos(mundo, { agora: VIRADA - 5 * DIA, perfil: { video_credits: 0 } }), dia = (n) => VIRADA + n * DIA, renova = async (w, id) => { w.conta().video_credits = 1; assert.equal((await w.avisaApple(w.transacao(id, 'starter', { transactionReason: 'RENEWAL' }))).status, 200); return w.estado()[0] }
    certos(await m.compra.apple('starter')); m.outraCompra(); assert.equal(marca(m), 'filme'); m.hora.agora = dia(25); assert.equal(await renova(m, 't2'), 69)
    m.hora.agora = dia(30); m.conta().video_credits = 0; assert.equal((await m.avisaApple(m.transacao('t3', 'starter'))).status, 200); assert.deepEqual([m.estado(), marca(m)], [[60, 'segundo'], null], 'comprou de novo por segundo'); m.hora.agora = dia(60); assert.equal(await renova(m, 't4'), 60)
    // a compra antiga, por filme, chega outra vez depois da nova, nas duas portas: a assinatura continua vendida por segundo
    for (const porta of ['avisaApple', 'noticiaApple']) { assert.equal((await m[porta](m.transacao('t1', 'starter', { purchaseDate: VIRADA - 5 * DIA }))).status, 200); assert.deepEqual([m.estado()[1], marca(m)], ['segundo', null], porta) } m.hora.agora = dia(90); assert.equal(await renova(m, 't5'), 60)
    // o caminho inverso: quem assina por filme comprou pela Apple, e a conta passou para 'segundo' depois. Uma compra que nunca entrou, ainda no prazo mas de um período mais velho, chega agora. O banco a
    // recusa, e a marca, a conta e o saldo ficam como estão, nas duas portas; a renovação seguinte é a de quem comprou por filme
    for (const porta of ['avisaApple', 'noticiaApple']) { const c = mundoDosTrilhos(mundo, { agora: dia(10), perfil: { video_credits: 0, is_pro: true, plan: 'starter' } }); assert.equal((await c.avisaApple(c.transacao('f1', 'starter'))).status, 200); c.outraCompra(); assert.deepEqual([c.estado(), marca(c)], [[69, 'segundo'], 'filme']); c.hora.agora = dia(12); const velha = c.transacao('s0', 'starter', { purchaseDate: dia(5), expiresDate: dia(35) }), antes = copia([c.conta(), c.t.apple_subscriptions, c.t.apple_grants]); assert.equal((await c[porta](velha)).status, 200); assert.deepEqual(copia([c.conta(), c.t.apple_subscriptions, c.t.apple_grants]), antes, porta); for (const [id, d] of [['f2', 40], ['f3', 70]]) { c.hora.agora = dia(d); assert.deepEqual([await renova(c, id), marca(c)], [69, 'filme'], porta + ' ' + id) } }
    { const c = mundoDosTrilhos(mundo, { agora: dia(12), perfil: { video_credits: 100 } }); c.t.apple_subscriptions.push({ environment: 'Production', original_transaction_id: 'orig', user_id: U, status: 'expired', period_started_at: new Date(dia(10)).toISOString(), expires_at: new Date(dia(11)).toISOString(), credit_rule: null }); assert.equal((await c.avisaApple(c.transacao('s0', 'starter', { purchaseDate: dia(5), expiresDate: dia(35) }))).status, 200); assert.deepEqual([c.estado(), marca(c), c.trocas()], [[100, null], null, []], 'e não muda a conta de quem ainda está por filme') }
    // a conta muda de regra entre a leitura e a concessão: nada entra com a conta errada, a cota é contada de novo ali mesmo, e entra uma vez, na unidade certa e pela regra da hora da compra
    { const c = mundoDosTrilhos(mundo, { agora: dia(9), perfil: { video_credits: 0, is_pro: true, plan: 'basic' } }), rpc = c.db.rpc; let vez = 1; c.db.rpc = async (nome, a) => { if (nome === 'grant_apple_purchase_2612' && vez-- > 0) c.outraCompra(); return rpc(nome, a) }; const tx = c.transacao('t1', 'starter'); for (const de of ['a compra', 'o mesmo aviso']) { assert.equal((await c.avisaApple(tx)).status, 200, de); assert.deepEqual([c.estado(), marca(c), c.t.apple_grants.length], [[69, 'segundo'], 'filme', 1], de) } }
    // e quando o aviso da antiga chega entre a nova começar e o banco conceder
    { const c = mundoDosTrilhos(mundo, { agora: dia(1), perfil: { video_credits: 0, credit_rule: 'segundo' } }), velha = c.transacao('v1', 'starter', { purchaseDate: VIRADA - HORA }); assert.equal((await c.avisaApple(velha)).status, 200); c.hora.agora = dia(3); const rpc = c.db.rpc; let vez = 1; c.db.rpc = async (nome, a) => { if (nome === 'grant_apple_purchase_2612' && a.p_transaction_id === 'n1' && vez-- > 0) { c.db.rpc = rpc; assert.equal((await c.avisaApple(velha)).status, 200); assert.equal(marca(c), 'filme') } return rpc(nome, a) }; assert.equal((await c.avisaApple(c.transacao('n1', 'starter'))).status, 200); assert.equal(marca(c), null, 'comprada por segundo') }
    // comprada por filme e entregue depois que a conta mudou: a cota entra convertida, e as renovações também
    const n = mundoDosTrilhos(mundo, { agora: dia(2), perfil: { video_credits: 0, credit_rule: 'segundo', is_pro: true, plan: 'starter' } }), tarde = n.transacao('t1', 'starter', { purchaseDate: VIRADA - HORA })
    assert.equal((await n.avisaApple(tarde)).status, 200); assert.equal((await n.avisaApple(tarde)).status, 200); assert.deepEqual([n.estado(), marca(n)], [[69, 'segundo'], 'filme']); n.hora.agora = dia(31); assert.equal(await renova(n, 't2'), 69)
    // quem já assina por filme e compra pela Apple depois da virada segue por filme; quando a conta mudar, a marca entra
    const v = mundoDosTrilhos(mundo, { agora: dia(9), perfil: { video_credits: 0, is_pro: true, plan: 'basic' } }); certos(await v.compra.apple('starter')); assert.deepEqual([v.estado(), marca(v)], [[40, null], null]); v.outraCompra(); certos({ status: [(await v.avisaApple(v.transacao('t1', 'starter', { purchaseDate: dia(9) + MIN }))).status] }); assert.deepEqual([v.estado(), marca(v)], [[69, 'segundo'], 'filme'], 'o mesmo aviso depois da troca não tira a marca')
  },
  // o selo: o que o caixa escreveu vale, a qualquer hora; metadata sem selo, mexido ou de outra pessoa não decide, e vale a data da assinatura, que é da Dodo
  seloDaDodo: async (mundo) => {
    const D = mundoDosTrilhos(mundo, { agora: VIRADA + 90 * DIA }).L('lib/payments/dodoRegra2612.ts'), abre = VIRADA + 40 * DIA, iso = (ms) => new Date(ms).toISOString(), certo = { supabase_user_id: U, sku: 'starter', ...D.regraNoMetadataDodo(U, 'starter', 'filme', abre, 'chave') }
    const le = (md, criada = iso(abre + HORA), agora = VIRADA + 400 * DIA, chave = 'chave') => D.regraDaAssinaturaDodo((c) => md[c] ?? null, criada, agora, chave); assert.equal(le(certo), 'filme', 'quem já assinava, meses depois da virada'); assert.equal(le(certo, null), 'filme', 'sem a data')
    for (const [nome, md] of Object.entries({ semSelo: { ...certo, credit_rule_seal: undefined }, seloCurto: { ...certo, credit_rule_seal: certo.credit_rule_seal.slice(1) }, outraConta: { ...certo, supabase_user_id: OUTRA }, outroPlano: { ...certo, sku: 'creator' }, outraHora: { ...certo, credit_rule_at: String(abre + 1) }, inventado: { supabase_user_id: U, sku: 'starter', credit_rule: 'filme' } })) assert.equal(le(md), 'segundo', nome)
    assert.equal(le(certo, undefined, undefined, 'outra chave'), 'segundo'); assert.ok(!('credit_rule_seal' in D.regraNoMetadataDodo(U, 'starter', 'filme', abre, ''))); assert.equal(le({ ...certo, credit_rule_seal: createHmac('sha256', '').update(`kineo-dodo-credit-rule:v1:${U}:starter:filme:${abre}`).digest('base64url').slice(0, 32) }, undefined, undefined, ''), 'segundo', 'sem segredo no servidor, nem o selo da chave vazia vale'); for (const criada of [abre + 49 * HORA, abre - 2 * HORA]) assert.equal(le(certo, iso(criada)), 'segundo', 'o selo de uma página não vale para outra')
    const seg = { supabase_user_id: U, sku: 'starter', ...D.regraNoMetadataDodo(U, 'starter', 'segundo', abre, 'chave') }; assert.equal(le(seg), 'segundo'); assert.equal(le({ ...seg, credit_rule: 'filme' }), 'segundo', 'a regra trocada no metadata')
  },
  // sem selo, o metadata da Dodo não decide sozinho: fora do dia da virada, vale a data da assinatura
  carimboDaDodo: async (mundo) => {
    const { regraDoCaixaDodo: regra, dodoRenovou } = mundoDosTrilhos(mundo, { agora: VIRADA + 90 * DIA }).L('lib/dodoCatalog.ts'), iso = (ms) => new Date(ms).toISOString()
    for (const [carimbo, criada, certa] of [[null, VIRADA - 1, 'filme'], ['segundo', VIRADA - 1, 'filme'], [null, VIRADA, 'filme'], ['segundo', VIRADA, 'segundo'], [null, VIRADA + 3 * DIA - 1, 'filme'], [null, VIRADA + 3 * DIA, 'segundo'], ['filme', VIRADA + 30 * DIA, 'segundo'], ['outra', VIRADA + 30 * DIA, 'segundo'], ['segundo', VIRADA + 30 * DIA, 'segundo']]) assert.equal(regra(carimbo, iso(criada)), certa, JSON.stringify([carimbo, criada - VIRADA]))
    for (const ilegivel of [null, undefined, '', 'x']) { assert.equal(regra(null, ilegivel, VIRADA - 1), 'filme'); assert.equal(regra(null, ilegivel, VIRADA + 4 * DIA), 'segundo') }
    // com a chave desligada, ninguém mais entra na regra nova; quem abriu o caixa nela recebe o que viu
    const semChave = mundo.loadCom((a, texto) => (a === 'lib/credits/regraDoCredito2701.ts' ? texto.replace('CREDITO_POR_SEGUNDO_2701_LIGADO: boolean = true', 'CREDITO_POR_SEGUNDO_2701_LIGADO: boolean = false') : texto))('lib/dodoCatalog.ts').regraDoCaixaDodo
    assert.equal(semChave(null, iso(VIRADA + 3 * DIA)), 'filme'); assert.equal(semChave('segundo', iso(VIRADA + 3 * DIA)), 'segundo')
    for (const [tipo, criada, agora, certo] of [['subscription.active', VIRADA, VIRADA + 90 * DIA, false], ['subscription.renewed', VIRADA, VIRADA + 5 * MIN, false], ['subscription.renewed', VIRADA, VIRADA + 19 * DIA, false], ['subscription.renewed', VIRADA, VIRADA + 28 * DIA, true], ['subscription.renewed', NaN, VIRADA, true]]) assert.equal(dodoRenovou(tipo, Number.isNaN(criada) ? null : iso(criada), agora), certo, JSON.stringify([tipo, agora - criada]))
  },
  // a chave da compra pela Apple mora no código, antes e depois da virada, com ou sem a venda por segundo, e nenhuma variável do servidor a muda: as duas portas, a recarga do ano, a leitura de quem paga
  // por ela e a renovação do site respondem juntas
  appleDesligada: async (mundo) => {
    const troca = (arquivo, de, para) => (a, texto) => { if (a !== arquivo) return texto; assert.equal(texto.split(de).length, 2, de); return texto.replace(de, para) }, fecha = troca('lib/payments/apple/chave.ts', 'COMPRA_PELA_APPLE_LIGADA: boolean = true', 'COMPRA_PELA_APPLE_LIGADA: boolean = false'), porFilme = troca('lib/credits/regraDoCredito2701.ts', 'CREDITO_POR_SEGUNDO_2701_LIGADO: boolean = true', 'CREDITO_POR_SEGUNDO_2701_LIGADO: boolean = false')
    for (const agora of [VIRADA - 5 * DIA, VIRADA + DIA]) for (const [nome, muda, ambiente, liga] of [['como está', undefined, undefined, true], ['com a variável antiga desligada', undefined, 'disabled', true], ['sem a regra por segundo', porFilme, undefined, true], ['fechada', fecha, undefined, false], ['fechada, com a variável antiga ligada', fecha, 'enabled', false]]) {
      const m = mundoDosTrilhos(mundo, { agora, muda, ambiente: { KINEO_APPLE_PURCHASE: ambiente, CRON_SECRET: 'c' } }), onde = nome + (agora - VIRADA); m.t.apple_subscriptions.push({ environment: 'Production', original_transaction_id: 'o', user_id: U, status: 'active', expires_at: new Date(agora + DIA).toISOString(), grace_until: null })
      assert.equal(m.L('lib/payments/apple/viva.ts').applePurchaseEnabled(), liga, onde); assert.deepEqual(JSON.parse(JSON.stringify(m.L('lib/credits/renewalBalance.ts').siteRenewalMark(60))), liga ? { apple_site_quota: 60 } : {}, onde)
      for (const porta of ['transactions', 'notifications']) assert.equal((await m.L(`app/api/apple/${porta}/route.ts`).POST(m.pedido('https://x.test/api/apple/' + porta, '{}'))).status === 404, !liga, onde + porta)
      assert.equal((await m.L('app/api/cron/apple-annual-refill/route.ts').GET(m.pedido('https://x.test/', '', { authorization: 'Bearer c' }))).body?.skipped === 'disabled', !liga, onde); assert.equal(await m.L('lib/payments/apple/viva.ts').hasLiveAppleSubscription(U, m.db, agora), liga, onde)
    }
  },
  // a Apple só troca a regra da conta que vai receber: assinatura de outra pessoa, transação reembolsada, vencida ou já concedida não mexem em nada; conta apagada segue o caminho dela
  appleQueNaoConcede: async (mundo) => {
    const agora = VIRADA + 45 * DIA, casos = { outraConta: [(m) => m.t.apple_subscriptions.push({ environment: 'Production', original_transaction_id: 'orig', user_id: OUTRA }), {}, 403], reembolsada: [(m) => m.t.apple_grants.push({ key: 'Production/t1/0', mode: 'blocked' }), {}, 200], vencida: [() => {}, { purchaseDate: agora - 31 * DIA, expiresDate: agora - 1 }, 200] }
    for (const [nome, [arma, extra, status]] of Object.entries(casos)) { const m = mundoDosTrilhos(mundo, { agora, perfil: { video_credits: 100 } }); arma(m); const r = await m.avisaApple(m.transacao('t1', 'starter', extra)); assert.equal(r.status, status, nome); assert.deepEqual([m.estado(), m.trocas()], [[100, null], []], nome) }
    const m = mundoDosTrilhos(mundo, { agora, semConta: true }), r = await m.avisaApple(m.transacao('t1', 'starter')); assert.equal(r.status, 400); assert.equal(r.body.error, 'account_not_found')
  },
}

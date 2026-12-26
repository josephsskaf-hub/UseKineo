// KINEO-CREDITO-POR-SEGUNDO-2612 — comprar e renovar por Dodo, PayPal e Apple, com as rotas de verdade (abrir o caixa e receber o aviso) sobre um banco de mentira e a
// rede dos três fornecedores de mentira. Roda por scripts/test-credito-por-segundo-2612.mjs (parte "trilhos").
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import fs from 'node:fs'
import { bancoFalso } from './rota-do-filme-2412.mjs'
import { convertido, trocaDeRegra } from './regra-no-banco-2612.mjs'

export const VIRADA = Date.UTC(2027, 0, 1, 5, 0, 0)
const MIN = 60_000, HORA = 60 * MIN, DIA = 24 * HORA, U = '00000000-0000-4000-8000-00000000000a', OUTRA = '00000000-0000-4000-8000-00000000000b', SEGREDO = 'whsec_' + Buffer.from('teste').toString('base64')
const APPLE_LIB = { '@apple/app-store-server-library': { Environment: {}, SignedDataVerifier: class {}, VerificationException: class extends Error {}, VerificationStatus: {} } }
const ENV = { NEXT_PUBLIC_SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y', DODO_MODE: 'live', DODO_API_KEY: 'k', DODO_WEBHOOK_SECRET: SEGREDO, DODO_PRODUCT_STARTER: 'pdt_starter', DODO_PRODUCT_CREATOR: 'pdt_creator', DODO_PRODUCT_STUDIO: 'pdt_studio', PAYPAL_CLIENT_ID: 'c', PAYPAL_CLIENT_SECRET: 's', PAYPAL_WEBHOOK_ID: 'w', KINEO_APPLE_PURCHASE: 'enabled' }
const PRECO = { starter: 900, basic: 1900, pro: 3900 }, NOME = { starter: 'starter', basic: 'creator', pro: 'studio' }

/** A conta de créditos que a página mostra nesta hora, e que o botão dela põe no endereço (lib/growth/checkoutSubmit1012.ts). */
const daPagina = (quando) => (quando >= VIRADA ? 'segundo' : 'filme'), noEndereco = (cr) => (cr === null ? '' : '&cr=' + cr)
/** As colunas de profiles no banco no ar (o retrato de 22/12, mais a da Apple e as desta mudança). Pedir outra dá erro, como lá. */
const COLUNAS = new Set([...fs.readFileSync('scripts/test-support/conta-trancada-base-2212.sql', 'utf8').split('create table public.profiles (')[1].split('\n);')[0].matchAll(/(?:^|,)\s*([a-z_0-9]+) (?:uuid|text|integer|boolean|timestamptz|jsonb)/g)].map((x) => x[1]).concat('apple_site_quota', 'credit_rule', 'credit_rule_since'))
assert.ok(COLUNAS.has('video_credits') && COLUNAS.has('dodo_subscription_id') && COLUNAS.size > 60, 'colunas de profiles: ' + COLUNAS.size)
/** Uma conta, um relógio que anda, e os três fornecedores. `m` é o mundo do teste (o código do site, com a contraprova da vez). */
export function mundoDosTrilhos({ load }, { agora, perfil = {}, semConta = false, montada }) {
  const hora = { agora }, enviados = [], assinaturas = new Map()
  class Relogio extends Date { constructor(...a) { if (a.length) super(...a); else super(hora.agora) } static now() { return hora.agora } }
  const t = { profiles: semConta ? [] : [{ id: U, email: 'a@exemplo.test', plan: 'free', is_pro: false, has_paid: false, video_credits: 35, credit_rule: null, stripe_subscription_id: null, paypal_subscription_id: null, dodo_subscription_id: null, ...perfil }],
    events: [], dodo_events: [], paypal_config: [], paypal_events: [], apple_events: [], apple_grants: [], apple_subscriptions: [] }
  // o que apple_apply_transaction faz, no que interessa à cota: conta que não existe, assinatura de outra conta, já concedida ou bloqueada, prazo vencido; senão soma ou renova
  const aplicaApple = (a) => {
    const c = t.profiles.find((p) => p.id === a.p_user), s = t.apple_subscriptions.find((x) => x.original_transaction_id === a.p_original_id), g = t.apple_grants.find((x) => x.key === `${a.p_environment}/${a.p_transaction_id}/0`), diz = (data) => ({ data, error: null })
    if (!c) return diz({ state: 'orphan' }); if (s && s.user_id !== a.p_user) return diz({ state: 'other_account' }); if (g) return diz(g.mode === 'blocked' ? { state: 'recorded', reason: 'refunded' } : { state: 'already_granted', after: c.video_credits }); if (Date.parse(a.p_expires) <= hora.agora) return diz({ state: 'recorded', reason: 'late' })
    c.video_credits = s && a.p_reason === 'RENEWAL' ? Math.max(c.video_credits, a.p_credits) : c.video_credits + a.p_credits; Object.assign(c, { plan: a.p_plan, is_pro: true, has_paid: true })
    t.apple_grants.push({ key: `${a.p_environment}/${a.p_transaction_id}/0`, mode: 'add', credits: a.p_credits }); if (!s) t.apple_subscriptions.push({ environment: a.p_environment, original_transaction_id: a.p_original_id, user_id: a.p_user, status: 'active', expires_at: a.p_expires, grace_until: null }); return diz({ state: 'granted', after: c.video_credits })
  }
  const rpc = { set_credit_rule_2612: trocaDeRegra(() => t.profiles, () => t.events), apple_apply_transaction: aplicaApple }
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
  const NextResponse = { json: (body, i) => ({ body, status: i?.status ?? 200 }), redirect: (url, i) => ({ url: String(url), status: typeof i === 'number' ? i : i?.status ?? 307 }) }
  const L = load({ env: montada ? { ...ENV, KINEO_MONTADA_EM_MS: String(montada) } : ENV, globals: { Date: Relogio, Response, Headers, AbortSignal, fetch: rede }, mocks: { ...APPLE_LIB, 'next/server': { NextResponse }, '@supabase/supabase-js': { createClient: () => db }, '@/lib/supabase/server': { createClient: () => db } } })
  const pedido = (url, corpo = '', cabecalhos = {}) => ({ url, nextUrl: new URL(url), headers: new Headers({ 'x-vercel-ip-country': 'US', ...cabecalhos }), cookies: { get: () => undefined }, text: async () => corpo, json: async () => JSON.parse(corpo) })
  let aviso = 0
  const avisaDodo = (type, data, id = 'wh_' + ++aviso) => { const corpo = JSON.stringify({ type, data }), ts = String(Math.floor(hora.agora / 1000)), sig = createHmac('sha256', Buffer.from(SEGREDO.slice(6), 'base64')).update(`${id}.${ts}.${corpo}`).digest('base64'); return L('app/api/dodo/webhook/route.ts').POST(pedido('https://x.test/api/dodo/webhook', corpo, { 'webhook-id': id, 'webhook-timestamp': ts, 'webhook-signature': 'v1,' + sig })) }
  const avisaPaypal = (venda, id = 'EVT-' + ++aviso) => L('app/api/paypal/webhook/route.ts').POST(pedido('https://x.test/api/paypal/webhook', JSON.stringify({ id, event_type: 'PAYMENT.SALE.COMPLETED', resource: { id: venda } }), Object.fromEntries(['auth-algo', 'cert-url', 'transmission-id', 'transmission-sig', 'transmission-time'].map((k) => ['paypal-' + k, 'x']))))
  const transacao = (id, tier, extra = {}) => ({ environment: 'Production', productId: `com.usekineo.app.${NOME[tier]}.monthly`, transactionId: id, originalTransactionId: 'orig', purchaseDate: hora.agora, expiresDate: hora.agora + 30 * DIA, signedDate: hora.agora, type: 'Auto-Renewable Subscription', inAppOwnershipType: 'PURCHASED', appAccountToken: U, price: PRECO[tier] * 10, currency: 'USD', ...extra })
  const avisaApple = (tx) => { const jws = ['{}', JSON.stringify(tx), 'x'].map((x) => Buffer.from(x).toString('base64url')).join('.'); return L('lib/payments/apple/apply.ts').handleSignedTransaction(jws, U, { ...L('lib/payments/apple/server.ts').appleDeps(db, '/teste'), verifierFor: () => ({ transaction: async () => tx }) }) }
  const m = { hora, t, db, L, enviados, abre: (caixa, resto) => L(`app/api/${caixa}/checkout/route.ts`).GET(pedido(`https://x.test/api/${caixa}/checkout?${resto}`)), assinaturas, avisaDodo, avisaPaypal, avisaApple, transacao, conta: () => t.profiles[0], estado: () => [t.profiles[0].video_credits, t.profiles[0].credit_rule],
    trocas: () => t.events.filter((e) => e.name === 'credit_rule_changed').map(({ metadata: x }) => [x.from, x.to, x.before, x.after, x.source, x.reference]), concedido: () => t.events.filter((e) => e.name === 'payment_success').at(-1)?.metadata.credits_granted,
    /** As próximas `vezes` leituras da regra (ou confirmações da troca) respondem isto. */
    falha: (resposta, vezes = 1, onde = 'leitura') => { let falta = vezes; if (onde === 'troca') { const r = rpc.set_credit_rule_2612; rpc.set_credit_rule_2612 = (a) => (falta-- > 0 ? resposta : r(a)); return } const from = db.from; db.from = (tab) => { const q = from(tab); return tab !== 'profiles' ? q : new Proxy(q, { get: (o, k) => (k === 'select' ? (c, op) => (/credit_rule/.test(c) && falta-- > 0 ? { eq: () => ({ maybeSingle: async () => resposta }) } : o.select(c, op)) : o[k]) }) } },
    /** Alguém mexe na conta logo depois de o aviso ler o saldo. */
    noMeio: (mexe) => { let vez = 1; const from = db.from; db.from = (tab) => { const q = from(tab); return tab !== 'profiles' ? q : new Proxy(q, { get: (o, k) => (k === 'select' ? (c, op) => { const r = o.select(c, op); if (!/video_credits/.test(c) || !/plan/.test(c) || vez-- <= 0) return r; return new Proxy(r, { get: (p, z) => (z === 'eq' ? (...a) => { const e = p.eq(...a); const um = (f) => () => e[f]().then((x) => { mexe(t.profiles[0]); return x }); return { single: um('single'), maybeSingle: um('maybeSingle') } } : p[z]) }) } : o[k]) }) } } }
  /** A compra inteira em cada caixa: abre em `abre`, paga em `paga`. Devolve o que repete o mesmo aviso. */
  m.compra = {
    dodo: async (tier, { abre = hora.agora, paga = abre + MIN, cr = daPagina(abre) } = {}) => {
      hora.agora = abre; const n = enviados.length, r = await L('app/api/dodo/checkout/route.ts').GET(pedido(`https://x.test/api/dodo/checkout?tier=${tier}${noEndereco(cr)}`)); assert.equal(enviados.length, n + 1, 'a Dodo abriu: ' + JSON.stringify(r)); const md = enviados.at(-1).metadata
      hora.agora = paga; const data = { subscription_id: 'sub_d', product_id: 'pdt_' + NOME[tier], created_at: new Date(paga).toISOString(), currency: 'USD', recurring_pre_tax_amount: PRECO[tier], metadata: md }
      const faz = async () => { const a = await avisaDodo('subscription.active', data); hora.agora = paga + 5 * MIN; const b = await avisaDodo('payment.succeeded', { payment_id: 'pay', subscription_id: 'sub_d', metadata: md, total_amount: PRECO[tier], currency: 'USD' }), c = await avisaDodo('subscription.renewed', data); hora.agora = paga; return [a.status, b.status, c.status] }
      const s = await faz(); return { status: s, repete: faz, renova: async (quando) => { hora.agora = quando; return (await avisaDodo('subscription.renewed', data)).status }, md }
    },
    paypal: async (tier, { abre = hora.agora, paga = abre + MIN, cr = daPagina(abre) } = {}) => {
      hora.agora = abre; const n = enviados.length, r = await L('app/api/paypal/checkout/route.ts').GET(pedido(`https://x.test/api/paypal/checkout?tier=${tier}&billing=monthly${noEndereco(cr)}`)); assert.equal(enviados.length, n + 1, 'o PayPal abriu: ' + JSON.stringify(r)); const s = enviados.at(-1)
      hora.agora = paga; assinaturas.set('SUB', { id: 'SUB', status: 'ACTIVE', custom_id: s.custom_id, plan_id: s.plan_id }); const venda = (id) => { assinaturas.set(id, { id, state: 'completed', billing_agreement_id: 'SUB', amount: { total: (PRECO[tier] / 100).toFixed(2), currency: 'USD' } }); return id }
      const faz = async () => [(await avisaPaypal(venda('SALE1'))).status], st = await faz(); return { status: st, repete: faz, renova: async (quando) => { hora.agora = quando; return (await avisaPaypal(venda('SALE2'))).status }, custom: s.custom_id }
    },
    apple: async (tier, { abre = hora.agora, paga = abre + MIN } = {}) => { hora.agora = paga; const tx = transacao('t1', tier), faz = async () => [(await avisaApple(tx)).status]; const st = await faz(); return { status: st, repete: faz, renova: async (quando) => { hora.agora = quando; return (await avisaApple(transacao('t2', tier, { transactionReason: 'RENEWAL' }))).status } } },
  }
  return m
}
const CAIXAS = ['dodo', 'paypal', 'apple'], certos = (r) => assert.ok(r.status.every((s) => s === 200), JSON.stringify(r.status))

export const cenasDosTrilhos = {
  // quem chega: antes da virada tudo como hoje; depois, a cota da regra nova e o saldo antigo convertido uma vez, com o registro. O mesmo aviso de novo não muda nada
  chega: async (mundo) => {
    for (const caixa of CAIXAS) for (const [agora, perfil, fica, regra, troca] of [
      [VIRADA - DIA, {}, 35 + 40, null, false], [VIRADA + HORA, {}, 60 + 60, 'segundo', true], [VIRADA + 40 * DIA, { video_credits: 100 }, convertido(100) + 60, 'segundo', true], [VIRADA + 40 * DIA, { credit_rule: 'segundo', video_credits: 15 }, 15 + 60, 'segundo', false], [VIRADA + 40 * DIA, { video_credits: 0 }, 60, 'segundo', true]]) {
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
    // a Apple não tem endereço: vale a versão no ar na hora da compra
    for (const [montada, fica] of [[VIRADA - DIA, [75, null]], [VIRADA, [120, 'segundo']]]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + HORA, montada }); certos(await m.compra.apple('starter')); assert.deepEqual(m.estado(), fica) }
  },
  // antes da virada, o que vai para o fornecedor é igual ao de hoje
  semCarimbo: async (mundo) => {
    for (const [agora, marca] of [[VIRADA - 1, undefined], [VIRADA, 'segundo']]) {
      const m = mundoDosTrilhos(mundo, { agora }), d = await m.compra.dodo('starter'); assert.equal(d.md.credit_rule, marca); assert.equal(d.md.pack_credits, marca ? '60' : '40'); assert.equal(m.t.events.find((e) => e.name === 'dodo_checkout_started').metadata.credits, marca ? 60 : 40); if (!marca) assert.ok(!('credit_rule' in d.md))
      const p = await mundoDosTrilhos(mundo, { agora }).compra.paypal('starter'); assert.equal(p.custom, marca ? U + '|segundo' : U)
    }
  },
  // o número que a tela mostra para cada forma de pagar é o que ela concede: conta nova, antiga, de cortesia (plano sem assinatura), e quem já assina um plano, nas duas regras
  tela: async (mundo) => {
    for (const agora of [VIRADA - DIA, VIRADA + DIA + HORA]) for (const perfil of [{}, { credit_rule: 'segundo' }, { plan: 'basic', is_pro: true }, { plan: 'basic', is_pro: true, credit_rule: 'segundo' }, { plan: 'pro', is_pro: false }]) for (const caixa of CAIXAS) for (const tier of ['starter', 'basic', 'pro']) {
      if (agora < VIRADA && perfil.credit_rule) continue // ninguém está na regra nova antes da virada
      const m = mundoDosTrilhos(mundo, { agora, perfil: { video_credits: 7, ...perfil } }), { compra } = await m.L('lib/credits/regraNaTelaServer2701.ts').regrasNaTela(m.db, { id: U }), mostra = m.L('lib/credits/regraDoCredito2701.ts').creditosDosPlanos(compra)[tier]
      certos(await m.compra[caixa](tier)); const [saldo] = m.estado(), convertidos = m.trocas().length ? convertido(7) : 7
      assert.equal(saldo - convertidos, mostra, `${caixa} ${tier} ${JSON.stringify([agora - VIRADA, perfil])}`); if (perfil.is_pro) assert.deepEqual([m.estado()[1], m.trocas()], [perfil.credit_rule ?? null, []], 'quem já assina fica na regra dela')
    }
  },
  // renovação: a regra que a conta já tem, nunca a data
  renova: async (mundo) => {
    for (const caixa of CAIXAS) for (const [compraEm, cota] of [[VIRADA - 10 * DIA, 40], [VIRADA + 2 * DIA, 60]]) { const m = mundoDosTrilhos(mundo, { agora: compraEm, perfil: { video_credits: 0 } }), r = await m.compra[caixa]('starter'); m.conta().video_credits = 3; assert.equal(await r.renova(compraEm + 30 * DIA), 200); assert.deepEqual(m.estado(), [cota, cota === 60 ? 'segundo' : null], `${caixa} ${cota}`); assert.equal(m.trocas().length, cota === 60 ? 1 : 0) }
    // assinante antigo da Apple com a renovação atrasada: o plano caiu e a Apple cobrou dias depois. É renovação, e a conta não muda de regra
    const m = mundoDosTrilhos(mundo, { agora: VIRADA - 20 * DIA, perfil: { video_credits: 0 } }), r = await m.compra.apple('starter'); Object.assign(m.conta(), { plan: 'free', is_pro: false, video_credits: 2 }); assert.equal(await r.renova(VIRADA + 15 * DIA), 200); assert.deepEqual(m.estado(), [40, null])
  },
  // sem ler a regra, ou sem o banco confirmar a troca, nada é concedido e o fornecedor reenvia; no reenvio, a conta certa, uma vez
  semLer: async (mundo) => {
    const erros = [{ data: null, error: { code: '57014' } }, { data: null, error: { code: '42703' } }, { data: null, error: { code: 'PGRST204' } }, { data: {}, error: null }]
    for (const caixa of CAIXAS) for (const [agora, fica, regra] of [[VIRADA + DIA, 120, 'segundo'], [VIRADA - DIA, 75, null]]) for (const erro of erros) {
      const m = mundoDosTrilhos(mundo, { agora }), nome = caixa + JSON.stringify([agora - VIRADA, erro]); m.falha(erro, 1); const r = await m.compra[caixa]('starter'); assert.equal(r.status[0], 500, nome)
      if (caixa !== 'dodo') assert.deepEqual(m.estado(), [35, null], nome) // na Dodo, o aviso seguinte da mesma compra já entrega
      certos({ status: await r.repete() }); assert.deepEqual(m.estado(), [fica, regra], nome)
    }
    for (const caixa of CAIXAS) for (const erro of [{ data: null, error: { code: 'PGRST202' } }, { data: null, error: null }, { data: { changed: false, rule: null }, error: null }]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + DIA }); m.falha(erro, 1, 'troca'); const r = await m.compra[caixa]('starter'); assert.equal(r.status[0], 500, caixa); certos({ status: await r.repete() }); assert.deepEqual(m.estado(), [120, 'segundo'], caixa); assert.equal(m.trocas().length, 1) }
    // a renovação também para
    for (const caixa of CAIXAS) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + DIA, perfil: { video_credits: 0 } }), r = await m.compra[caixa]('starter'); m.conta().video_credits = 3; m.falha(erros[1], 1); assert.equal(await r.renova(VIRADA + 31 * DIA), 500, caixa); assert.equal(m.conta().video_credits, 3); assert.equal(await r.renova(VIRADA + 31 * DIA), 200); assert.equal(m.conta().video_credits, 60) }
  },
  // um filme cobrado ou estornado entre a leitura e a soma, e dois avisos juntos: nada se perde e nada entra em dobro
  noMesmoInstante: async (mundo) => {
    for (const delta of [-30, 21]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + DIA }); m.noMeio((c) => { c.video_credits += delta }); certos(await m.compra.dodo('starter')); assert.deepEqual(m.estado(), [120 + delta, 'segundo'], `Dodo ${delta}`) }
    for (const delta of [-30, 21]) { const m = mundoDosTrilhos(mundo, { agora: VIRADA + DIA }); let vez = 0; const from = m.db.from; m.db.from = (tab) => { const q = from(tab); return tab !== 'profiles' ? q : new Proxy(q, { get: (o, k) => (k === 'update' ? (v) => { if (vez++ === 0) m.conta().video_credits += delta; return o.update(v) } : o[k]) }) }
      const r = await m.compra.paypal('starter'); assert.equal(r.status[0], 500, 'o PayPal reenvia'); assert.deepEqual(m.estado(), [60 + delta, 'segundo']); certos({ status: await r.repete() }); assert.deepEqual(m.estado(), [120 + delta, 'segundo'], `PayPal ${delta}`) }
    const m = mundoDosTrilhos(mundo, { agora: VIRADA + DIA }), r = await m.compra.dodo('starter', {}); m.conta().video_credits = 0; const juntos = await Promise.all([r.repete(), r.repete()]); assert.ok(juntos.flat().every((s) => s === 200)); assert.deepEqual(m.estado(), [0, 'segundo'], 'a compra que já entrou não entra de novo, nem com o saldo gasto')
    const n = mundoDosTrilhos(mundo, { agora: VIRADA + DIA }), data = { subscription_id: 'sub_d', created_at: new Date(VIRADA + DIA).toISOString(), currency: 'USD', recurring_pre_tax_amount: 900, metadata: { supabase_user_id: U, sku: 'starter', credit_rule: 'segundo' } }
    const [a, b] = await Promise.all([n.avisaDodo('subscription.active', data), n.avisaDodo('subscription.renewed', data)]); assert.deepEqual([a.status, b.status], [200, 200]); assert.deepEqual(n.estado(), [120, 'segundo'], 'ativação e 1ª cobrança juntas'); assert.equal(n.trocas().length, 1)
  },
  // a assinatura do PayPal continua sendo de quem comprou, com ou sem a regra ao lado da conta: a promoção do Kling 4.0 confere o dono nela
  donoNoPaypal: async (mundo) => {
    for (const agora of [VIRADA - DIA, VIRADA + DIA]) {
      const m = mundoDosTrilhos(mundo, { agora }), r = await m.compra.paypal('basic'), iso = (ms) => new Date(ms).toISOString(); certos(r)
      Object.assign(m.assinaturas.get('SUB'), { start_time: iso(agora), billing_info: { next_billing_time: iso(agora + 30 * DIA), last_payment: { time: iso(agora), amount: { value: '19.00' } } } })
      const dono = (id) => m.L('lib/kling4PromoServer.ts').resolveKling4PaidSubscription(m.db, id, agora + HORA); assert.equal((await dono(U))?.provider, 'paypal', r.custom); m.assinaturas.get('SUB').custom_id = r.custom.replace(U, OUTRA); assert.equal(await dono(U), null, 'a de outra conta não vale')
    }
  },
  // o metadata da Dodo não decide sozinho: fora do dia da virada, vale a data da assinatura
  carimboDaDodo: async (mundo) => {
    const { regraDoCaixaDodo: regra, dodoRenovou } = mundoDosTrilhos(mundo, { agora: VIRADA + 90 * DIA }).L('lib/dodoCatalog.ts'), iso = (ms) => new Date(ms).toISOString()
    for (const [carimbo, criada, certa] of [[null, VIRADA - 1, 'filme'], ['segundo', VIRADA - 1, 'filme'], [null, VIRADA, 'filme'], ['segundo', VIRADA, 'segundo'], [null, VIRADA + 3 * DIA - 1, 'filme'], [null, VIRADA + 3 * DIA, 'segundo'], ['filme', VIRADA + 30 * DIA, 'segundo'], ['outra', VIRADA + 30 * DIA, 'segundo'], ['segundo', VIRADA + 30 * DIA, 'segundo']]) assert.equal(regra(carimbo, iso(criada)), certa, JSON.stringify([carimbo, criada - VIRADA]))
    for (const ilegivel of [null, undefined, '', 'x']) { assert.equal(regra(null, ilegivel, VIRADA - 1), 'filme'); assert.equal(regra(null, ilegivel, VIRADA + 4 * DIA), 'segundo') }
    // com a chave desligada, ninguém mais entra na regra nova; quem abriu o caixa nela recebe o que viu
    const semChave = mundo.loadCom((a, texto) => (a === 'lib/credits/regraDoCredito2701.ts' ? texto.replace('CREDITO_POR_SEGUNDO_2701_LIGADO: boolean = true', 'CREDITO_POR_SEGUNDO_2701_LIGADO: boolean = false') : texto))('lib/dodoCatalog.ts').regraDoCaixaDodo
    assert.equal(semChave(null, iso(VIRADA + 3 * DIA)), 'filme'); assert.equal(semChave('segundo', iso(VIRADA + 3 * DIA)), 'segundo')
    for (const [tipo, criada, agora, certo] of [['subscription.active', VIRADA, VIRADA + 90 * DIA, false], ['subscription.renewed', VIRADA, VIRADA + 5 * MIN, false], ['subscription.renewed', VIRADA, VIRADA + 19 * DIA, false], ['subscription.renewed', VIRADA, VIRADA + 28 * DIA, true], ['subscription.renewed', NaN, VIRADA, true]]) assert.equal(dodoRenovou(tipo, Number.isNaN(criada) ? null : iso(criada), agora), certo, JSON.stringify([tipo, agora - criada]))
  },
  // a Apple só troca a regra da conta que vai receber: assinatura de outra pessoa, transação reembolsada, vencida ou já concedida não mexem em nada; conta apagada segue o caminho dela
  appleQueNaoConcede: async (mundo) => {
    const agora = VIRADA + 45 * DIA, casos = { outraConta: [(m) => m.t.apple_subscriptions.push({ environment: 'Production', original_transaction_id: 'orig', user_id: OUTRA }), {}, 403], reembolsada: [(m) => m.t.apple_grants.push({ key: 'Production/t1/0', mode: 'blocked' }), {}, 200], vencida: [() => {}, { purchaseDate: agora - 31 * DIA, expiresDate: agora - 1 }, 200] }
    for (const [nome, [arma, extra, status]] of Object.entries(casos)) { const m = mundoDosTrilhos(mundo, { agora, perfil: { video_credits: 100 } }); arma(m); const r = await m.avisaApple(m.transacao('t1', 'starter', extra)); assert.equal(r.status, status, nome); assert.deepEqual([m.estado(), m.trocas()], [[100, null], []], nome) }
    const m = mundoDosTrilhos(mundo, { agora, semConta: true }), r = await m.avisaApple(m.transacao('t1', 'starter')); assert.equal(r.status, 400); assert.equal(r.body.error, 'account_not_found')
  },
}

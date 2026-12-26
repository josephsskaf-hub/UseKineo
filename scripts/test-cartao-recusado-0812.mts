// KINEO-RENOVACAO-RECUSADA-0812 — guardião da Div. 4 (receita): o clique do "Update card" passa por nós, e a recusa por
// falta de saldo oferece o Starter em vez de perder o cliente. Sem rede, sem banco, sem credencial. Prova EXECUTANDO os
// módulos (TS transpilado; '@/…' trocado por dublês onde há I/O):
//   (1) decisões puras: quem recebe a oferta (só insufficient_funds, Creator/Studio mensal, em cobrança, sem cupom…) e
//       qual fatura concede a cota do Starter no webhook (carimbo + tier starter + paga + janela);
//   (2) carta en/pt/es: sem os parâmetros novos é BYTE A BYTE a de antes; com o link assinado o botão vira a nossa rota (só
//       https://www.usekineo.com/api/billing/renewal-pay); com a oferta, 2º botão para a página logada, sem número;
//   (3) link assinado: HMAC confere, id trocado não confere, sem segredo não assina;
//   (4) rota do clique executada: assinatura inválida → rota do portal SEM chamar a Stripe; válida → relê a fatura, destino
//       passa por renewalPayUrl (host falso cai no portal), dono vem do cliente da fatura (nunca de ?u=), evento gravado;
//   (5) a troca executada (Stripe/banco dublês): UM update com proration none + anchor now + error_if_incomplete no preço
//       do Starter de lib/checkoutPricing (USD e BRL); só com a nova fatura PAGA anula a recusada; cartão recusado = 402,
//       nada anulado, nada no perfil; bloqueios = 409 sem update; créditos nunca tocados pela rota;
//   (6) a concessão do webhook: cota do Starter (não a do plano antigo), régua da renovação, idempotente por fatura;
//   (7) ligações: webhook (ramo da troca dentro de subscription_update, antes do Business, com break), carta do webhook e da
//       rodada, banner e /api/me/subscription; nenhuma chamada de cobrança fora do módulo da troca;
//   (8) mutantes: cada regra quebrada fica vermelha.
// Rodar: npx tsx scripts/test-cartao-recusado-0812.mts   ·   DRYRUN_CARTAS=<pasta> grava as 6 cartas em HTML (en/pt/es × com/sem Starter).
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const ROOT = process.cwd()
const require = createRequire(path.join(ROOT, 'package.json'))
const ts = require('typescript')
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
let pass = 0
let fail = 0
const ok = (c: unknown, m: string) => { if (c) { pass++; console.log('  ok  ' + m) } else { fail++; console.log('  FAIL ' + m) } }

const PURE = 'lib/billing/starterRescue.ts'
const SERVER = 'lib/billing/starterRescueServer.ts'
const EMAIL = 'lib/billing/renewalFailedEmail.ts'
const LINK = 'lib/billing/renewalPayLink.ts'
const ROUTE = 'app/api/billing/renewal-pay/route.ts'
const POST = 'app/api/stripe/rescue-starter/route.ts'
const HOOK = 'app/api/stripe/webhook/route.ts'
const FOLLOW = 'lib/billing/renewalFailedFollowUp.ts'
const ME = 'app/api/me/subscription/route.ts'
const BANNER = 'components/RenewalDeclinedBanner.tsx'
const PAGE = 'app/(dashboard)/account/keep-going/page.tsx'
const CLIENT = 'app/(dashboard)/account/keep-going/KeepGoingClient.tsx'

const HOSTED = 'https://invoice.stripe.com/i/acct_TEST/test_YWNjdF8xTkxCVGs'
const PORTAL = 'https://www.usekineo.com/api/stripe/portal/update-card?utm_source=lifecycle&utm_medium=email&utm_campaign=renewal_failed'
const STARTER_URL = 'https://www.usekineo.com/account/keep-going?utm_source=lifecycle&utm_medium=email&utm_campaign=renewal_failed_starter'
const count = (hay: string, needle: string) => hay.split(needle).length - 1

type Over = Record<string, string>
type Stubs = Record<string, unknown>

function resolveAlias(name: string): string {
  const base = name.slice(2)
  for (const cand of [base + '.ts', base + '.tsx', base + '/index.ts']) if (fs.existsSync(path.join(ROOT, cand))) return cand
  throw new Error('não achei ' + name)
}

function load(rel: string, over: Over, stubs: Stubs, cache = new Map<string, unknown>()): any {
  if (cache.has(rel)) return cache.get(rel)
  const src = over[rel] ?? read(rel)
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  const mod = { exports: {} as Record<string, unknown> }
  cache.set(rel, mod.exports)
  const req = (name: string) => {
    if (name in stubs) return stubs[name]
    if (name.startsWith('node:') || name === 'crypto') return require(name)
    let target: string
    if (name.startsWith('@/')) target = resolveAlias(name)
    else if (name.startsWith('./')) target = path.posix.join(path.posix.dirname(rel), name.slice(2) + '.ts')
    else throw new Error(`${rel}: import inesperado ${name}`)
    return load(target, over, stubs, cache)
  }
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req)
  cache.set(rel, mod.exports)
  return mod.exports
}

const PRICING = () => load('lib/checkoutPricing.ts', {}, {})
const SETTLE = () => load('lib/settlementCurrency.ts', {}, {})

// ── Dublês ──────────────────────────────────────────────────────────────────────────────────────────────────────────
function nextServerStub() {
  return {
    NextResponse: {
      redirect: (url: string | URL, status = 307) => {
        const headers = new Map<string, string>()
        return { kind: 'redirect', status, location: String(url), headers: { set: (k: string, v: string) => headers.set(k.toLowerCase(), v), get: (k: string) => headers.get(k.toLowerCase()) } }
      },
      json: (body: unknown, init?: { status?: number }) => ({ kind: 'json', status: init?.status ?? 200, body }),
    },
  }
}

type Row = Record<string, any>
function supabaseStub(tables: Record<string, Row[]>, log: { writes: Array<[string, string, Row]> }) {
  for (const p of tables.profiles ?? []) p.credit_rule ??= null // KINEO-CREDITO-POR-SEGUNDO-2612 — a coluna existe no banco, vazia na conta de hoje
  const from = (table: string) => {
    const filters: Array<[string, unknown]> = []
    let op: 'select' | 'update' | 'insert' = 'select'
    let payload: Row = {}
    let lim = Infinity
    const rows = () => (tables[table] ??= []).filter((r) => filters.every(([k, v]) => r[k] === v))
    const run = () => {
      if (op === 'update') {
        const hit = rows()
        for (const r of hit) Object.assign(r, payload)
        log.writes.push([table, 'update', payload])
        return { data: hit.map((r) => ({ id: r.id })), error: null }
      }
      if (op === 'insert') {
        const t = (tables[table] ??= [])
        if (payload.id && t.some((r) => r.id === payload.id)) return { data: null, error: { code: '23505', message: 'dup' } }
        t.push({ ...payload })
        log.writes.push([table, 'insert', payload])
        return { data: null, error: null }
      }
      return { data: rows().slice(0, lim), error: null }
    }
    const q: any = {
      select: () => q,
      update: (p: Row) => { op = 'update'; payload = p; return q },
      insert: (p: Row) => { op = 'insert'; payload = p; return q },
      eq: (k: string, v: unknown) => { filters.push([k, v]); return q },
      is: (k: string, v: unknown) => { filters.push([k, v]); return q },
      limit: (n: number) => { lim = n; return q },
      maybeSingle: async () => { const r = run(); return { data: Array.isArray(r.data) ? r.data[0] ?? null : r.data, error: r.error } },
      single: async () => { const r = run(); return { data: Array.isArray(r.data) ? r.data[0] ?? null : r.data, error: r.error } },
      then: (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => Promise.resolve(run()).then(res, rej),
    }
    return q
  }
  return { from }
}

function baseSub(over: Row = {}): Row {
  return {
    id: 'sub_X',
    status: 'past_due',
    customer: 'cus_X',
    collection_method: 'charge_automatically',
    cancel_at_period_end: false,
    cancel_at: null,
    schedule: null,
    pause_collection: null,
    discount: null,
    discounts: [],
    latest_invoice: 'in_OLD123',
    metadata: { supabase_user_id: 'u-1', tier: 'basic' },
    items: { data: [{ id: 'si_1', quantity: 1, discounts: [], price: { id: 'price_creator', unit_amount: 1900, currency: 'usd', recurring: { interval: 'month', interval_count: 1 } } }] },
    ...over,
  }
}

function stripeWorld(opts: { sub?: Row; oldInvoice?: Row; updateThrows?: Row | null; newInvoiceStatus?: string } = {}) {
  const calls: Array<[string, ...unknown[]]> = []
  let sub = opts.sub ?? baseSub()
  const invoices: Record<string, Row> = {
    in_OLD123: opts.oldInvoice ?? { id: 'in_OLD123', status: 'open', billing_reason: 'subscription_cycle', customer: 'cus_X', hosted_invoice_url: HOSTED },
  }
  const stripe = {
    subscriptions: {
      retrieve: async (id: string) => { calls.push(['subscriptions.retrieve', id]); return JSON.parse(JSON.stringify(sub)) },
      update: async (id: string, params: Row, o: Row) => {
        calls.push(['subscriptions.update', id, params, o])
        if (opts.updateThrows) throw Object.assign(new Error(opts.updateThrows.message ?? 'declined'), opts.updateThrows)
        const it = params.items[0]
        const newInv = { id: 'in_NEW1', status: opts.newInvoiceStatus ?? 'paid', amount_paid: it.price_data.unit_amount, billing_reason: 'subscription_update' }
        invoices.in_NEW1 = newInv
        sub = { ...sub, status: newInv.status === 'paid' ? 'active' : sub.status, metadata: params.metadata, latest_invoice: 'in_NEW1', items: { data: [{ ...sub.items.data[0], price: { id: 'price_new', unit_amount: it.price_data.unit_amount, currency: it.price_data.currency, recurring: { interval: 'month', interval_count: 1 } } }] } }
        return { ...sub, latest_invoice: newInv }
      },
    },
    invoices: {
      retrieve: async (id: string) => { calls.push(['invoices.retrieve', id]); if (!invoices[id]) throw new Error('No such invoice'); return { ...invoices[id] } },
      voidInvoice: async (id: string) => { calls.push(['invoices.voidInvoice', id]); invoices[id].status = 'void'; return invoices[id] },
    },
    products: {},
  }
  return { stripe, calls, invoices, getSub: () => sub }
}

function serverStubs(w: ReturnType<typeof stripeWorld>, events: Row[]) {
  return {
    '@/lib/stripe': { stripe: w.stripe },
    '@/lib/serverEvents': { writeServerEvent: async (e: Row) => { events.push(e); return true } },
    '@/lib/billing/annualSwitchCore': {
      houseProductFor: async (tier: string) => { w.calls.push(['houseProductFor', tier]); return { id: `kineo_plan_${tier}`, created: false } },
      stripeErrorShape: (e: any) => ({ type: e?.type ?? null, code: e?.code ?? null, decline_code: e?.decline_code ?? null, status: null, message: String(e?.message ?? e) }),
    },
  }
}

const savedEnv = { CRON_SECRET: process.env.CRON_SECRET, RENEWAL_LINK_SECRET: process.env.RENEWAL_LINK_SECRET, SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL }
function withSecret<T>(secret: string | null, fn: () => T): T {
  process.env.RENEWAL_LINK_SECRET = secret ?? ''
  process.env.CRON_SECRET = ''
  process.env.SUPABASE_SERVICE_ROLE_KEY = ''
  try { return fn() } finally { /* restaurado no fim */ }
}

async function problems(over: Over = {}): Promise<string[]> {
  const p: string[] = []
  const P = load(PURE, over, {})
  const E = load(EMAIL, over, {})
  const pricing = PRICING()
  const settle = SETTLE()

  // ── (1) decisões puras ──────────────────────────────────────────────────────────────────────────────────────────
  const facts = (o: Row = {}) => ({ ...P.starterRescueFactsFrom({ sub: baseSub(o.sub ?? {}), invoice: o.invoice ?? { status: 'open', billing_reason: 'subscription_cycle' }, profilePlan: o.plan ?? 'basic' }), ...(o.f ?? {}) })
  if (!P.starterRescueOffered(facts(), 'insufficient_funds')) p.push('Creator mensal com falta de saldo não recebe a oferta')
  if (!P.starterRescueOffered(facts({ sub: { metadata: { tier: 'pro' } }, plan: 'pro' }), 'insufficient_funds')) p.push('Studio com falta de saldo não recebe a oferta')
  for (const c of ['card_restricted', 'expired_card', 'processing_error', null, undefined]) {
    if (P.starterRescueOffered(facts(), c)) p.push(`oferta com motivo ${String(c)} (só falta de saldo)`)
  }
  const blocked: Array<[string, Row]> = [
    ['já Starter', { sub: { metadata: { tier: 'starter' } }, plan: 'starter' }],
    ['Business', { sub: { metadata: { tier: 'business' } }, plan: 'business' }],
    ['Autopilot', { sub: { metadata: { tier: 'autopilot' } }, plan: 'autopilot' }],
    ['tier ambíguo', { sub: { metadata: { tier: 'pro' } }, plan: 'basic' }],
    ['assinatura ativa', { sub: { status: 'active' } }],
    ['cancelada', { sub: { status: 'canceled' } }],
    ['fatura paga', { invoice: { status: 'paid', billing_reason: 'subscription_cycle' } }],
    ['fatura de troca', { invoice: { status: 'open', billing_reason: 'subscription_update' } }],
    ['anual', { sub: { items: { data: [{ id: 'si_1', quantity: 1, price: { currency: 'usd', recurring: { interval: 'year', interval_count: 1 } } }] } } }],
    ['2 itens', { sub: { items: { data: [{ id: 'a', quantity: 1, price: { currency: 'usd', recurring: { interval: 'month' } } }, { id: 'b', quantity: 1, price: { currency: 'usd', recurring: { interval: 'month' } } }] } } }],
    ['moeda eur', { sub: { items: { data: [{ id: 'si_1', quantity: 1, price: { currency: 'eur', recurring: { interval: 'month', interval_count: 1 } } }] } } }],
    ['cupom', { sub: { discounts: ['di_1'] } }],
    ['cancelamento marcado', { sub: { cancel_at_period_end: true } }],
    ['cancel_at', { sub: { cancel_at: 1999999999 } }],
    ['schedule', { sub: { schedule: 'sub_sched_1' } }],
    ['pausada', { sub: { pause_collection: { behavior: 'void' } } }],
    ['cobrança por fatura enviada', { sub: { collection_method: 'send_invoice' } }],
    ['interruptor', { f: { live: false } }],
  ]
  for (const [label, o] of blocked) if (P.starterRescueOffered(facts(o), 'insufficient_funds')) p.push(`oferta indevida: ${label}`)
  const foreign = P.starterRescueFactsFrom({ sub: baseSub(), invoice: { status: 'open', billing_reason: 'subscription_cycle' }, profilePlan: 'basic', userId: 'u-OUTRO' })
  if (!P.starterRescueBlockers(foreign).includes('not_owner')) p.push('conta logada diferente do dono da assinatura não bloqueia')

  const stamp = '2026-12-08T20:00:00.000Z'
  const stampSec = Date.parse(stamp) / 1000
  const meta = { tier: 'starter', [P.STARTER_RESCUE_AT_KEY]: stamp }
  const dec = (br: string, paid: number, created: number, m: Row = meta) => P.starterRescueGrantDecision({ billingReason: br, invoice: { amount_paid: paid, created, subscription: 'sub_X' }, subscription: { id: 'sub_X', metadata: m } })
  if (!dec('subscription_update', 900, stampSec + 3).grant) p.push('fatura da troca paga não concede')
  if (dec('subscription_cycle', 900, stampSec + 3).grant) p.push('renovação comum entra no ramo da troca')
  if (dec('subscription_update', 0, stampSec + 3).grant) p.push('fatura zerada concede')
  if (dec('subscription_update', 900, stampSec + 2 * 3600).grant) p.push('fatura de outra troca (horas depois) herda o carimbo')
  if (dec('subscription_update', 900, stampSec - 3600).grant) p.push('fatura anterior ao carimbo concede')
  if (dec('subscription_update', 900, stampSec + 3, { tier: 'basic', [P.STARTER_RESCUE_AT_KEY]: stamp }).grant) p.push('carimbo velho com tier ≠ starter concede')
  if (dec('subscription_update', 900, stampSec + 3, { tier: 'starter' }).grant) p.push('troca comum para Starter (sem carimbo) concede')

  // ── (2) a carta ─────────────────────────────────────────────────────────────────────────────────────────────────
  const TRACKED = 'https://www.usekineo.com/api/billing/renewal-pay?i=in_ABC123&s=xxxxxxxxxxxxxxxxxxxxxx&src=email&stage=first'
  for (const lang of ['en', 'pt', 'es']) {
    for (const stage of ['first', 'reminder', 'final']) {
      const legacy = E.renewalFailedEmailMessage({ language: lang, tier: 'basic', hostedInvoiceUrl: HOSTED, reasonCategory: 'insufficient_funds', stage })
      const same = E.renewalFailedEmailMessage({ language: lang, tier: 'basic', hostedInvoiceUrl: HOSTED, reasonCategory: 'insufficient_funds', stage, payLinkUrl: null, starterOffer: false })
      if (legacy.html !== same.html || legacy.text !== same.text || legacy.subject !== same.subject) p.push(`${lang}/${stage}: sem link assinado e sem oferta a carta mudou`)
      const tracked = E.renewalFailedEmailMessage({ language: lang, tier: 'basic', hostedInvoiceUrl: HOSTED, reasonCategory: 'insufficient_funds', stage, payLinkUrl: TRACKED })
      if (!tracked.html.includes(`href="${TRACKED.replace(/&/g, '&amp;')}"`) || count(tracked.text, TRACKED) !== 1 || tracked.text.includes(HOSTED)) p.push(`${lang}/${stage}: link assinado não vira o botão (ou a fatura crua continua)`)
      if (tracked.text.split('\n').filter((l: string) => l.startsWith('http')).length !== 1) p.push(`${lang}/${stage}: mais de um link no texto sem a oferta`)
      if ((tracked.html.match(/<a\s/g) || []).length !== 1 || tracked.html.includes('keep-going') || tracked.text.includes('keep-going')) p.push(`${lang}/${stage}: sem a oferta a carta mostra o Starter`)
      if (!/no sign-in|sem precisar entrar|sin iniciar sesión/i.test(tracked.text)) p.push(`${lang}/${stage}: com o link assinado perdeu o "sem login" da fatura`)
      for (const bad of ['https://www.usekineo.com.evil.example/api/billing/renewal-pay?i=x', 'http://www.usekineo.com/api/billing/renewal-pay?i=x', 'https://evil.example/api/billing/renewal-pay?i=x', 'https://www.usekineo.com/api/billing/renewal-payX?i=x', 'javascript:alert(1)']) {
        const m = E.renewalFailedEmailMessage({ language: lang, tier: 'basic', hostedInvoiceUrl: HOSTED, stage, payLinkUrl: bad })
        if (!m.html.includes(`href="${HOSTED}"`)) p.push(`${lang}/${stage}: link de fora aceito como botão: ${bad}`)
      }
      const offer = E.renewalFailedEmailMessage({ language: lang, tier: 'basic', hostedInvoiceUrl: HOSTED, reasonCategory: 'insufficient_funds', stage, payLinkUrl: TRACKED, starterOffer: true })
      const c = E.RENEWAL_FAILED_COPY[lang]
      if ((offer.html.match(/<a\s/g) || []).length !== 2) p.push(`${lang}/${stage}: com a oferta não são exatamente 2 botões`)
      if (!offer.html.includes(`href="${STARTER_URL.replace(/&/g, '&amp;')}"`) || count(offer.text, STARTER_URL) !== 1) p.push(`${lang}/${stage}: 2º botão não leva à página logada do Starter`)
      if (!offer.html.includes(c.starterButton) || !offer.text.includes(c.starterLine)) p.push(`${lang}/${stage}: 2º botão sem o texto da língua`)
      if (/\$\s?\d|R\$|\d\s?%|\b\d+\s?(credits|créditos)|discount|desconto|descuento|coupon|cupom|cupón/i.test(offer.text + offer.html)) p.push(`${lang}/${stage}: a oferta digita preço/cota/desconto na carta`)
      if (offer.html.indexOf(TRACKED.replace(/&/g, '&amp;')) > offer.html.indexOf(STARTER_URL.replace(/&/g, '&amp;'))) p.push(`${lang}/${stage}: o Starter veio antes do "Update card"`)
    }
  }
  if (E.RENEWAL_FAILED_COPY.en.starterButton !== 'Switch to Starter and keep going') p.push('botão em inglês não é o pedido ("Switch to Starter and keep going")')
  if (new Set(['en', 'pt', 'es'].map((l) => E.RENEWAL_FAILED_COPY[l].starterButton)).size !== 3) p.push('2º botão não traduzido')

  // ── (3) link assinado ───────────────────────────────────────────────────────────────────────────────────────────
  const L = load(LINK, over, {})
  withSecret('segredo-de-teste', () => {
    const url = L.renewalPayLinkUrl({ invoiceId: 'in_ABC123', source: 'email', stage: 'reminder' })
    if (typeof url !== 'string' || !E.isRenewalPayLinkUrl(url)) p.push('link assinado do e-mail não é aceito pela carta')
    const u = new URL(String(url))
    if (u.searchParams.get('i') !== 'in_ABC123' || u.searchParams.get('stage') !== 'reminder' || u.searchParams.get('src') !== 'email') p.push('link assinado sem fatura/etapa/origem')
    if (!L.verifyRenewalPayLink('in_ABC123', u.searchParams.get('s'))) p.push('assinatura válida não confere')
    if (L.verifyRenewalPayLink('in_ABC124', u.searchParams.get('s'))) p.push('assinatura de outra fatura confere (troca de id)')
    if (L.verifyRenewalPayLink('in_ABC123', 'x'.repeat(22)) || L.verifyRenewalPayLink('in_ABC123', '') || L.verifyRenewalPayLink('in_ABC123', null)) p.push('assinatura falsa/vazia confere')
    if (L.verifyRenewalPayLink('in_ABC123', 'abc') || L.verifyRenewalPayLink('in_ABC123', String(u.searchParams.get('s')) + 'A')) p.push('assinatura de outro tamanho confere')
    if (L.renewalPayLinkUrl({ invoiceId: 'sub_123', source: 'email' }) !== null || L.renewalPayLinkUrl({ invoiceId: null, source: 'email' }) !== null) p.push('assina algo que não é id de fatura')
    const b = L.renewalPayLinkUrl({ invoiceId: 'in_ABC123', source: 'banner' })
    if (typeof b !== 'string' || !b.startsWith('/api/billing/renewal-pay?')) p.push('link do banner não é relativo à nossa rota')
  })
  withSecret(null, () => {
    if (L.renewalPayLinkUrl({ invoiceId: 'in_ABC123', source: 'email' }) !== null) p.push('sem segredo o link é assinado (literal?)')
    if (L.verifyRenewalPayLink('in_ABC123', 'qualquer')) p.push('sem segredo a rota aceita qualquer assinatura')
  })

  // ── (4) a rota do clique, executada ─────────────────────────────────────────────────────────────────────────────
  try {
    process.env.RENEWAL_LINK_SECRET = 'segredo-de-teste'
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://db.example'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'svc'
    const run = async (query: string, hosted: string | null, invoiceExists = true, ua = 'Mozilla/5.0 (iPhone)') => {
      const events: Row[] = []
      const calls: string[] = []
      const log = { writes: [] as Array<[string, string, Row]> }
      const tables = { profiles: [{ id: 'u-dono', stripe_customer_id: 'cus_X' }, { id: 'u-atacante', stripe_customer_id: 'cus_OUTRO' }] }
      const R = load(ROUTE, over, {
        'next/server': nextServerStub(),
        '@supabase/supabase-js': { createClient: () => supabaseStub(tables, log) },
        '@/lib/stripe': { stripe: { invoices: { retrieve: async (id: string) => { calls.push(id); if (!invoiceExists) throw new Error('No such invoice'); return { id, status: 'open', customer: 'cus_X', hosted_invoice_url: hosted } } } } },
        '@/lib/serverEvents': { writeServerEvent: async (e: Row) => { events.push(e); return true } },
      })
      const req = { nextUrl: new URL('https://www.usekineo.com/api/billing/renewal-pay?' + query), headers: new Headers({ 'user-agent': ua }) }
      const res = await R.GET(req)
      return { res, events, calls, log }
    }
    const L2 = load(LINK, over, {})
    const good = new URL(String(L2.renewalPayLinkUrl({ invoiceId: 'in_ABC123', source: 'email', stage: 'first' }))).search.slice(1)
    const r1 = await run(good + '&u=u-atacante', HOSTED)
    if (r1.res.status !== 302 || r1.res.location !== HOSTED) p.push(`rota: link válido não responde 302 para a fatura (${r1.res.status} ${r1.res.location})`)
    if (r1.calls.join() !== 'in_ABC123') p.push('rota: não relê a fatura assinada na Stripe')
    const ev = r1.events[0]
    if (r1.events.length !== 1 || ev?.name !== 'billing_update_card_opened') p.push('rota: abertura sem billing_update_card_opened')
    if (ev?.userId !== 'u-dono') p.push(`rota: dono não veio do cliente da fatura (veio ${ev?.userId})`)
    if (ev?.metadata?.outcome !== 'hosted_invoice' || ev?.metadata?.source !== 'email' || ev?.metadata?.stage !== 'first' || ev?.metadata?.invoice_id !== 'in_ABC123') p.push('rota: evento sem desfecho/origem/etapa/fatura')
    if (ev?.metadata?.likely_bot !== false) p.push('rota: pessoa marcada como robô')
    const r2 = await run(good.replace(/s=[^&]+/, 's=' + 'A'.repeat(22)), HOSTED)
    if (r2.res.location !== PORTAL || r2.calls.length !== 0 || r2.events[0]?.metadata?.outcome !== 'invalid_link' || r2.events[0]?.userId !== null) p.push('rota: assinatura falsa não cai no portal sem chamar a Stripe')
    const r3 = await run(good, 'https://evil.example/pay')
    if (r3.res.location !== PORTAL || r3.events[0]?.metadata?.outcome !== 'portal_fallback') p.push('rota: virou redirect aberto (destino não validado por renewalPayUrl)')
    const r4 = await run(good, 'https://invoice.stripe.com.evil.example/i/x')
    if (r4.res.location !== PORTAL) p.push('rota: host parecido com o da Stripe aceito')
    const r5 = await run(good, HOSTED, false)
    if (r5.res.location !== PORTAL || r5.events[0]?.metadata?.outcome !== 'stripe_error') p.push('rota: fatura indisponível não cai no portal')
    const r6 = await run('i=in_ABC123', HOSTED)
    if (r6.res.location !== PORTAL || r6.calls.length !== 0) p.push('rota: link sem assinatura chama a Stripe')
    const r7 = await run(good, HOSTED, true, 'Mozilla/5.0 (compatible; Barracuda Link Scanner)')
    if (r7.events[0]?.metadata?.likely_bot !== true) p.push('rota: scanner de e-mail não marcado (medição suja)')
    if (r1.log.writes.length !== 0) p.push('rota: GET escreveu no banco além do evento')
    if (r1.res.headers.get('cache-control') !== 'no-store') p.push('rota: redirect pode ficar em cache')
  } catch (err) {
    p.push('rota do clique lançou: ' + (err instanceof Error ? err.message : String(err)))
  }

  // ── (5) a troca, executada ──────────────────────────────────────────────────────────────────────────────────────
  const starterUsd = pricing.TIER_PRICES.starter.usd
  const starterBrl = settle.planSettlementAmountMinor('starter', 'monthly', 'brl', starterUsd)
  const runSwitch = async (o: Parameters<typeof stripeWorld>[0] = {}, profile: Row = {}) => {
    const w = stripeWorld(o)
    const events: Row[] = []
    const log = { writes: [] as Array<[string, string, Row]> }
    const tables = { profiles: [{ id: 'u-1', plan: 'basic', video_credits: 120, stripe_customer_id: 'cus_X', stripe_subscription_id: 'sub_X', ...profile }] }
    const S = load(SERVER, over, serverStubs(w, events))
    const out = await S.runStarterRescue({ admin: supabaseStub(tables, log), userId: 'u-1', nowMs: Date.parse('2026-12-08T20:00:00Z') })
    return { out, w, events, log, tables }
  }
  try {
    const ok1 = await runSwitch()
    const upd = ok1.w.calls.find((c) => c[0] === 'subscriptions.update')
    const params = (upd?.[2] ?? {}) as Row
    if (ok1.out.status !== 200 || ok1.out.kind !== 'switched') p.push(`troca: caso feliz não troca (${ok1.out.kind} ${ok1.out.status})`)
    if (ok1.w.calls.filter((c) => c[0] === 'subscriptions.update').length !== 1) p.push('troca: não é UM update')
    if (params.proration_behavior !== 'none' || params.billing_cycle_anchor !== 'now' || params.payment_behavior !== 'error_if_incomplete') p.push('troca: update sem proration none / anchor now / error_if_incomplete')
    const it = params.items?.[0] ?? {}
    if (it.id !== 'si_1' || it.price_data?.unit_amount !== starterUsd || it.price_data?.currency !== 'usd' || it.price_data?.recurring?.interval !== 'month' || it.quantity !== 1) p.push('troca: item não é o Starter mensal pelo preço de lib/checkoutPricing')
    if (it.price_data?.product !== 'kineo_plan_starter') p.push('troca: preço fora do Product da casa do Starter')
    if (params.metadata?.tier !== 'starter' || params.metadata?.kineo_starter_rescue_invoice !== 'in_OLD123' || !params.metadata?.kineo_starter_rescue_at || params.metadata?.supabase_user_id !== 'u-1' || params.metadata?.plan_credits !== String(pricing.TIER_CREDITS.starter)) p.push('troca: metadata sem tier/carimbo/dono/cota no MESMO update')
    if (!String((upd?.[3] as Row)?.idempotencyKey ?? '').startsWith('kineo-starter-rescue-v1:sub_X:in_OLD123:')) p.push('troca: sem chave de idempotência')
    const iUpd = ok1.w.calls.findIndex((c) => c[0] === 'subscriptions.update')
    const iVoid = ok1.w.calls.findIndex((c) => c[0] === 'invoices.voidInvoice')
    if (iVoid < 0 || ok1.w.calls[iVoid][1] !== 'in_OLD123') p.push('troca: fatura recusada não anulada depois de pagar o Starter')
    else if (iVoid < iUpd) p.push('troca: anulou a fatura ANTES da cobrança do Starter (irreversível pela metade)')
    const profileWrites = ok1.log.writes.filter(([t]) => t === 'profiles')
    if (profileWrites.length !== 1 || profileWrites[0][2].plan !== 'starter' || 'video_credits' in profileWrites[0][2]) p.push('troca: a rota mexeu no saldo (ou não pôs o plano)')
    if (!ok1.events.some((e) => e.name === 'renewal_starter_switch' && e.metadata?.ok === true && e.metadata?.old_invoice_voided === true)) p.push('troca: sem evento do desfecho')

    const brl = await runSwitch({ sub: baseSub({ items: { data: [{ id: 'si_1', quantity: 1, discounts: [], price: { id: 'p', unit_amount: 9990, currency: 'brl', recurring: { interval: 'month', interval_count: 1 } } }] } }) })
    const brlParams = (brl.w.calls.find((c) => c[0] === 'subscriptions.update')?.[2] ?? {}) as Row
    if (brlParams.items?.[0]?.price_data?.unit_amount !== starterBrl || brlParams.items?.[0]?.price_data?.currency !== 'brl') p.push('troca: assinatura em reais não cobra o Starter da tabela em reais')

    const declined = await runSwitch({ updateThrows: { type: 'StripeCardError', code: 'card_declined', decline_code: 'insufficient_funds', message: 'Your card has insufficient funds.' } })
    if (declined.out.status !== 402 || (declined.out.body as Row).nothing_changed !== true) p.push(`troca: cartão recusado não é 402 "nada mudou" (${declined.out.status})`)
    if (declined.w.calls.some((c) => c[0] === 'invoices.voidInvoice')) p.push('troca: cartão recusado e a fatura antiga foi anulada')
    if (declined.log.writes.some(([t]) => t === 'profiles')) p.push('troca: cartão recusado e o perfil mudou')
    if (!declined.events.some((e) => e.name === 'renewal_starter_switch' && e.metadata?.ok === false && e.metadata?.outcome === 'payment_failed' && e.metadata?.subscription_unchanged === true)) p.push('troca: recusa sem evento conferindo que a assinatura ficou igual')

    const unpaid = await runSwitch({ newInvoiceStatus: 'open' })
    if (unpaid.w.calls.some((c) => c[0] === 'invoices.voidInvoice')) p.push('troca: anulou a fatura antiga sem a nova paga')

    for (const [label, sub] of [['cupom', baseSub({ discounts: ['di_1'] })], ['já Starter', baseSub({ metadata: { tier: 'starter', supabase_user_id: 'u-1' } })], ['ativa', baseSub({ status: 'active' })], ['outro dono', baseSub({ metadata: { tier: 'basic', supabase_user_id: 'u-OUTRO' } })]] as Array<[string, Row]>) {
      const b = await runSwitch({ sub }, label === 'já Starter' ? { plan: 'starter' } : {})
      if (b.w.calls.some((c) => c[0] === 'subscriptions.update')) p.push(`troca: ${label} chegou ao update`)
      if (b.out.status !== 409) p.push(`troca: ${label} não responde 409 (${b.out.status})`)
    }
    const again = await runSwitch({ sub: baseSub({ status: 'active', metadata: { tier: 'starter', supabase_user_id: 'u-1', kineo_starter_rescue_invoice: 'in_OLD123' } }) }, { plan: 'starter' })
    if (again.out.kind !== 'already_switched' || again.w.calls.some((c) => c[0] === 'subscriptions.update')) p.push('troca: 2º clique depois de trocar cobra de novo')
    const paidMeanwhile = await runSwitch({ oldInvoice: { id: 'in_OLD123', status: 'open', billing_reason: 'subscription_cycle' } })
    if (!paidMeanwhile.w.calls.some((c) => c[0] === 'invoices.retrieve' && c[1] === 'in_OLD123')) p.push('troca: não relê a fatura antiga antes de anular')
  } catch (err) {
    p.push('troca lançou: ' + (err instanceof Error ? err.message : String(err)))
  }

  // ── (6) a concessão do webhook ──────────────────────────────────────────────────────────────────────────────────
  try {
    const events: Row[] = []
    const w = stripeWorld()
    const S = load(SERVER, over, serverStubs(w, events))
    const tables: Record<string, Row[]> = { profiles: [{ id: 'u-1', plan: 'starter', video_credits: 30, stripe_customer_id: 'cus_X', stripe_subscription_id: 'sub_X' }], stripe_events: [] }
    const log = { writes: [] as Array<[string, string, Row]> }
    const sb = supabaseStub(tables, log)
    const args = { userId: 'u-1', subscriptionId: 'sub_X', customerId: 'cus_X', invoiceId: 'in_NEW1', amountPaid: starterUsd, currency: 'usd', billingReason: 'subscription_update', path: '/api/stripe/webhook' }
    const g1 = await S.applyStarterRescueGrant(sb, args)
    const quota = pricing.TIER_CREDITS.starter
    if (g1.status !== 'granted' || g1.credits !== quota) p.push(`concessão: não é a cota do Starter (${g1.credits} ≠ ${quota})`)
    if (g1.credits === pricing.TIER_CREDITS.basic) p.push('concessão: deu a cota do Creator')
    if (tables.profiles[0].video_credits !== Math.max(30, quota) || tables.profiles[0].plan !== 'starter') p.push(`concessão: saldo fora da régua da renovação (${tables.profiles[0].video_credits})`)
    if (!tables.stripe_events.some((r) => r.id === 'renewal_granted:in_NEW1')) p.push('concessão: sem a chave de idempotência da renovação')
    tables.profiles[0].video_credits = 5
    const g2 = await S.applyStarterRescueGrant(sb, args)
    if (g2.status !== 'already_granted' || tables.profiles[0].video_credits !== 5) p.push('concessão: 2º envio da mesma fatura concede de novo')
    const g3 = await S.applyStarterRescueGrant(sb, { ...args, invoiceId: 'in_NEW2', subscriptionId: 'sub_OUTRA' })
    if (g3.status !== 'mismatch') p.push('concessão: assinatura de outro perfil concede')
    const brlGrant = await S.applyStarterRescueGrant(supabaseStub({ profiles: [{ id: 'u-1', video_credits: 0, stripe_subscription_id: 'sub_X' }], stripe_events: [] }, { writes: [] }), { ...args, invoiceId: 'in_BRL', amountPaid: starterBrl, currency: 'brl' })
    if (brlGrant.credits !== quota) p.push('concessão: Starter em reais não recebe a cota do Starter')
  } catch (err) {
    p.push('concessão lançou: ' + (err instanceof Error ? err.message : String(err)))
  }

  // ── (7) ligações ────────────────────────────────────────────────────────────────────────────────────────────────
  const src = (f: string) => over[f] ?? read(f)
  const hook = src(HOOK)
  const iUpd = hook.indexOf("        if (billingReason === 'subscription_update') {\n")
  const iEnd = hook.indexOf('const subscriptionId = typeof invoice.subscription', iUpd)
  const branch = iUpd > 0 && iEnd > iUpd ? hook.slice(iUpd, iEnd) : ''
  const iDec = branch.indexOf('const rescueDecision = starterRescueGrantDecision({')
  const iGrant = branch.indexOf('rescueGrant = await applyStarterRescueGrant(supabase, {')
  const iBiz = branch.indexOf('businessUpgradeGrantDecision({')
  if (iDec < 0 || iGrant < iDec || iBiz < iGrant) p.push('webhook: a fatura da troca para o Starter não passa pela decisão antes do Business')
  if (!/\n\s+if \(rescueDecision\.grant\) \{\n\s+entitlementPending = true\n/.test(branch)) p.push('webhook: a concessão do Starter não depende da decisão')
  const rescueBlock = iDec > 0 ? branch.slice(iDec, iBiz) : ''
  if (!/stripeSubscriptionKeepsAccess\(rescueSubscription\.status\)/.test(rescueBlock) || !/isProtectedProfile\(supabase, \{ userId: rescueUserId \}\)/.test(rescueBlock)) p.push('webhook: concessão do Starter sem conferir acesso/conta protegida')
  if (!/throw new RetryableEntitlementError\(`Starter rescue grant failed/.test(rescueBlock)) p.push('webhook: falha da concessão não pede reenvio à Stripe')
  if (!/\n\s+break\n\s+\}\n\s+\}\n/.test(rescueBlock)) p.push('webhook: o ramo da troca não termina em break (cairia no Business/renovação)')
  if (!/\n\s+break\n\s+\}\n\s*$/.test(branch)) p.push('webhook: subscription_update perdeu o break final')
  const helperStart = hook.indexOf('async function sendRenewalFailedEmailOnce(')
  const helper = helperStart < 0 ? '' : hook.slice(helperStart, hook.indexOf('\n}\n', helperStart) + 3)
  if (!helper.includes("    const payLinkUrl = renewalPayLinkUrl({ invoiceId, source: 'email', stage: 'first' })\n") || !helper.includes('      payLinkUrl,\n      starterOffer,\n')) p.push('webhook: 1º aviso sem o link assinado / sem a oferta')
  if (!helper.includes('    const starterOffer = input.starterFacts ? starterRescueOffered(input.starterFacts, reasonCategory) : false\n')) p.push('webhook: oferta não decidida pela regra pura com o motivo')
  if (!hook.includes('starterFacts: starterRescueFactsFrom({ sub: failedSubscription, invoice, profilePlan: dunningOwner?.plan ?? null }),')) p.push('webhook: carta não recebe os fatos da assinatura viva')
  const follow = src(FOLLOW)
  if (!follow.includes("renewalPayLinkUrl({ invoiceId, source: 'email', stage: decision.stage })") || !follow.includes('      payLinkUrl,\n      starterOffer,\n') || !/starterRescueOffered\(starterRescueFactsFrom\(\{ sub, invoice,/.test(follow)) p.push('rodada: lembretes sem link assinado / sem a oferta')
  const me = src(ME)
  if (!me.includes("          if (payUrl) payLinkUrl = renewalPayLinkUrl({ invoiceId: invoice.id, source: 'banner' })\n")) p.push('/api/me/subscription não entrega o link assinado do banner')
  if (!/starterOffer = starterRescueOffered\(/.test(me) || !me.includes('decline.category')) p.push('/api/me/subscription não decide a oferta pela regra com o motivo')
  const banner = src(BANNER)
  if (!banner.includes('    if (payUrl && payLinkUrl) {\n      window.location.assign(payLinkUrl)\n')) p.push('banner não passa pela rota de clique')
  if (!banner.includes('j.payLinkUrl.startsWith(`${RENEWAL_PAY_LINK_PATH}?`)')) p.push('banner aceita link de clique de qualquer lugar')
  if (!banner.includes('{starterOffer && (') || !banner.includes('{STARTER_RESCUE_BANNER_CTA}') || !banner.includes('STARTER_RESCUE_PAGE_PATH')) p.push('banner sem o 2º botão do Starter')
  const post = src(POST)
  if (!post.includes('const { data: { user } } = await supabase.auth.getUser()') || !post.includes('runStarterRescue({ admin, userId: user.id })') || /req\.(json|nextUrl)|searchParams/.test(post)) p.push('rota da troca: usuário não vem só de auth.getUser (ou lê parâmetro do pedido)')
  const page = src(PAGE)
  if (!page.includes('if (!user) redirect(') || /runStarterRescue|subscriptions\.update/.test(page)) p.push('página do Starter: sem login obrigatório, ou troca no GET')
  const client = src(CLIENT)
  if (/\$\s?\d|\b(9|19|59)\b(\.\d\d)?\s*(\/|a month|per month)/.test(client)) p.push('tela do Starter digita preço literal')
  const server = src(SERVER)
  if (!/TIER_PRICES\.starter\.usd/.test(server) || !/creditosDoPlano\('starter', /.test(server) || /unit_amount:\s*\d/.test(server)) p.push('troca: preço/cota fora de lib/checkoutPricing (literal?)')
  if (/video_credits/.test(server.slice(server.indexOf('export async function runStarterRescue'), server.indexOf('export type StarterRescueGrantResult')))) p.push('troca: a rota toca video_credits')
  if (/debitVideoCredits|\.rpc\(/.test(server)) p.push('troca: débito/rpc de crédito no módulo da troca')
  const mutating = /\.(update|create|del|cancel|pay|voidInvoice|finalizeInvoice|markUncollectible)\(/
  for (const f of [ROUTE, ME, FOLLOW, LINK, PURE, EMAIL]) {
    const lines = src(f).split('\n').filter((l) => /stripe\./.test(l) && mutating.test(l) && !/^\s*\/\//.test(l))
    if (lines.length) p.push(`${f} muda algo na Stripe: ${lines[0].trim()}`)
  }
  const linkSrc = src(LINK)
  if (/'[^']*kineo[^']*secret[^']*'|LAST_RESORT/i.test(linkSrc)) p.push('link assinado com segredo literal')
  return p
}

async function main() {
  console.log('TESTE cartão recusado 08/12 — clique medido + Starter em vez de perder o cliente')
  const real = await problems()
  ok(real.length === 0, '(1–7) decisões, carta, link assinado, rota do clique, troca, concessão e ligações' + (real.length ? ' → ' + real.join(' | ') : ''))

  const mutants: Array<[string, string, string, string]> = [
    ['M1 oferta para qualquer motivo', PURE, '  if (reasonCategory !== STARTER_RESCUE_REASON) return false\n', ''],
    ['M2 oferta com cupom', PURE, "  if (f.discountCount !== 0) b.push('has_discount')\n", ''],
    ['M3 oferta fora da cobrança', PURE, "  if (f.subscriptionStatus !== 'past_due') b.push('not_dunning')\n", ''],
    ['M4 concessão sem janela', PURE, '  if (createdMs < stampMs - STARTER_RESCUE_GRANT_WINDOW_BEFORE_MS || createdMs > stampMs + STARTER_RESCUE_GRANT_WINDOW_AFTER_MS) {\n', '  if (false) {\n'],
    ['M5 concessão sem tier starter', PURE, "  if (meta.tier !== STARTER_RESCUE_TARGET_TIER) return { grant: false, reason: 'not_starter' }\n", ''],
    ['M6 carta aceita link de outro host', EMAIL, '    return u.protocol === \'https:\' && u.origin === RENEWAL_FAILED_SITE && u.pathname === RENEWAL_PAY_LINK_PATH\n', "    return u.protocol === 'https:' && u.pathname === RENEWAL_PAY_LINK_PATH\n"],
    ['M7 carta sempre com o Starter', EMAIL, '  const starter = input.starterOffer === true\n', '  const starter = true\n'],
    ['M8 carta digita o preço', EMAIL, "    starterLine: 'Tight month? You can move to the Starter plan instead. It costs less,", "    starterLine: 'Tight month? You can move to the Starter plan for $9 instead. It costs less,"],
    ['M9 assina com literal', LINK, "  const s = process.env.RENEWAL_LINK_SECRET || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || ''\n", "  const s = process.env.RENEWAL_LINK_SECRET || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'kineo-renewal-pay-v1'\n"],
    ['M10 verificação aceita qualquer assinatura', LINK, '  if (a.length !== b.length) return false\n', '  if (a.length !== b.length) return true\n'],
    ['M11 rota sem conferir assinatura', ROUTE, "  if (!verifyRenewalPayLink(invoiceId, q.get('s'))) {\n", '  if (!invoiceId) {\n'],
    ['M12 rota vira redirect aberto', ROUTE, '    destination = renewalPayUrl(invoice.hosted_invoice_url)\n', '    destination = String(invoice.hosted_invoice_url)\n'],
    ['M13 rota confia em ?u=', ROUTE, '  const userId = await ownerOfCustomer(customerId)\n', "  const userId = q.get('u') ?? await ownerOfCustomer(customerId)\n"],
    ['M14 rota grava outro evento', ROUTE, '    name: BILLING_UPDATE_CARD_OPENED_EVENT,\n    userId,\n', "    name: 'billing_card_page',\n    userId,\n"],
    ['M15 troca com proration', SERVER, "      proration_behavior: 'none',\n", "      proration_behavior: 'create_prorations',\n"],
    ['M16 troca allow_incomplete', SERVER, "      payment_behavior: 'error_if_incomplete',\n", "      payment_behavior: 'allow_incomplete',\n"],
    ['M17 anula antes de cobrar', SERVER, '  let updated: Stripe.Subscription\n  try {\n', '  await voidOldInvoice(oldInvoice.id)\n  let updated: Stripe.Subscription\n  try {\n'],
    ['M18 anula sem a nova paga', SERVER, "  if (!newInvoicePaid) {\n", '  if (false) {\n'],
    ['M19 preço do Creator', SERVER, "  return planSettlementAmountMinor('starter', 'monthly', currency === 'brl' ? 'brl' : 'usd', TIER_PRICES.starter.usd)\n", "  return planSettlementAmountMinor('basic', 'monthly', currency === 'brl' ? 'brl' : 'usd', TIER_PRICES.basic.usd)\n"],
    ['M20 rota dá créditos', SERVER, "  const { error: planError } = await admin.from('profiles').update({ plan: STARTER_RESCUE_TARGET_TIER, is_pro: true }).eq('id', userId)\n", "  const { error: planError } = await admin.from('profiles').update({ plan: STARTER_RESCUE_TARGET_TIER, is_pro: true, video_credits: planCredits }).eq('id', userId)\n"],
    ['M21 concessão com a cota do plano antigo', SERVER, "input.metadata, renewalCreditsForInvoice('starter', input.amountPaid, input.currency)", "input.metadata, renewalCreditsForInvoice('basic', input.amountPaid, input.currency)"],
    ['M22 concessão sem idempotência', SERVER, "    if (done?.id === grantKey) return { status: 'already_granted' }\n", ''],
    ['M23 troca ignora bloqueios', SERVER, '  if (blockers.length > 0 || !oldInvoice?.id) {\n', '  if (!oldInvoice?.id) {\n'],
    ['M24 webhook sem o ramo da troca', HOOK, '            if (rescueDecision.grant) {\n', '            if (false) {\n'],
    ['M25 webhook: ramo da troca sem break', HOOK, "              if (rescueGrant.status !== 'mismatch') await recordAffiliateCommission(", "              if (rescueGrant.status !== 'mismatch') void (", ],
    ['M26 webhook sem link assinado', HOOK, "    const payLinkUrl = renewalPayLinkUrl({ invoiceId, source: 'email', stage: 'first' })\n", '    const payLinkUrl = null\n'],
    ['M27 banner direto na Stripe', BANNER, '    if (payUrl && payLinkUrl) {\n', '    if (false && payLinkUrl) {\n'],
    ['M28 rota da troca lê usuário do corpo', POST, '    const out = await runStarterRescue({ admin, userId: user.id })\n', "    const out = await runStarterRescue({ admin, userId: (await req.json()).userId })\n"],
  ]
  for (const [label, file, from, to] of mutants) {
    const original = read(file)
    if (!original.includes(from)) { ok(false, `(${label}) âncora do mutante não encontrada — reancore`); continue }
    let mutated = original.replace(from, to)
    if (label.startsWith('M25')) mutated = mutated.replace(/(void \([^\n]*\n)(\s+)break\n/, '$1')
    if (mutated === original) { ok(false, `(${label}) mutante não aplicou`); continue }
    let bitten = false
    try {
      const why = await problems({ [file]: mutated })
      bitten = why.length > 0
      if (process.env.SHOW_MUTANT_REASONS) console.log('     ↳ ' + why.join(' | '))
    } catch (err) {
      console.log(`    (mutante lançou: ${err instanceof Error ? err.message : String(err)})`)
      bitten = true
    }
    ok(bitten, `(${label}) → vermelho`)
  }

  // Ensaio das cartas (só com DRYRUN_CARTAS): en/pt/es × sem/com o Starter, com link assinado de mentira.
  const dir = process.env.DRYRUN_CARTAS
  if (dir) {
    const E = load(EMAIL, {}, {})
    fs.mkdirSync(dir, { recursive: true })
    const TRACKED = 'https://www.usekineo.com/api/billing/renewal-pay?i=in_DRYRUN0812&s=ASSINATURA_DE_ENSAIO___&src=email&stage=first&utm_source=lifecycle&utm_medium=email&utm_campaign=renewal_failed'
    for (const lang of ['en', 'pt', 'es']) {
      for (const starter of [false, true]) {
        const m = E.renewalFailedEmailMessage({ language: lang, tier: 'basic', hostedInvoiceUrl: HOSTED, reasonCategory: 'insufficient_funds', stage: 'first', payLinkUrl: TRACKED, starterOffer: starter })
        const file = path.join(dir, `carta-${lang}-${starter ? 'com' : 'sem'}-starter.html`)
        fs.writeFileSync(file, `<!DOCTYPE html>\n<html lang="${lang}"><head><meta charset="utf-8"><title>${m.subject}</title></head><body style="background:#f4f4f5;padding:24px">\n<p style="font:12px monospace;color:#555">ENSAIO · assunto: ${m.subject} · de: Joseph at Kineo &lt;joseph@usekineo.com&gt;</p>\n${m.html}\n<pre style="margin-top:32px;font:12px monospace;white-space:pre-wrap;color:#333;border-top:1px solid #ccc;padding-top:12px">${m.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>\n</body></html>\n`)
        console.log('  carta: ' + file)
      }
    }
  }

  { // KINEO-RESGATE-STARTER-REVISAO-0812 — achados do revisor independente
    const srv = read('lib/billing/starterRescueServer.ts')
    ok(srv.includes('const atIso = new Date(Math.floor(nowMs / 600_000) * 600_000).toISOString()'), 'hora da metadata na mesma janela de 10 min da chave (2ª tentativa não quebra a idempotência)')
    const iVoid = srv.indexOf('if (!voided.voided) {')
    const bloco = iVoid >= 0 ? srv.slice(iVoid, iVoid + 1400) : ''
    ok(bloco.includes('auto_advance: false') && bloco.includes('recordAlert('), 'fatura antiga não anulada: para as tentativas da Stripe e grava alerta para a CEO')
    ok(srv.includes("STARTER_RESCUE_ALERT_EVENT = 'billing_manual_check_needed'"), 'alerta com nome fixo billing_manual_check_needed')
  }

  for (const [k, v] of Object.entries(savedEnv)) { if (v === undefined) delete process.env[k]; else process.env[k] = v }
  console.log(`\n  RESULTADO: ${pass} ok · ${fail} falha(s)`)
  process.exit(fail ? 1 : 0)
}

main().catch((err) => { console.error(err); process.exit(1) })

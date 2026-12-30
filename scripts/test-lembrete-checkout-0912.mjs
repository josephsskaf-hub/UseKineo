// Guardião do lembrete de checkout de 09/12 (dono 09/12 ~02:33: "E lembrete, sim, é importante").
// O que mudou e o que este guardião segura:
//  1. o lembrete usa a sessão aberta com mais de 3 h ou uma retomada válida de pelo menos 1 h.
//     Prazo curto ou oferta limitada leva à revisão do plano no /pricing.
//  2. nunca sai para quem pagou: perfil local, assinatura/sessão/intent na Stripe, e pagamento
//     que aparece na Stripe entre a 1ª e a 2ª leitura;
//  3. nunca sai duas vezes: rodada repetida, duas aberturas da mesma conta, duas contas com a mesma caixa;
//  4. nunca sai sem e-mail: convidado (sem conta) e conta sem caixa válida;
//  5. checkout_reminder_sent (só quando a Resend aceitou) e checkout_recovered (webhook, recovered_from)
//     existem, só o servidor os escreve, e o evento de expiração não guarda o e-mail;
//  6. toda sessão de assinatura deixa o link de retomada (exceto a da oferta de 3 h, de propósito) e
//     nenhuma pede consent_collection.promotions: a Stripe só oferece isso a empresa e cliente nos EUA
//     (https://docs.stripe.com/api/checkout/sessions/create.md?query=consent_collection) e a conta é brasileira;
//  7. remetente de atendimento (hello@usekineo.com).
// Rodar: node scripts/test-lembrete-checkout-0912.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const guardado = createOfflineLoader()('lib/billing/pagamentoGuardado3012.ts')

const repo = new URL('../', import.meta.url)
const load = path => readFileSync(new URL(path, repo), 'utf8').replace(/\r\n/g, '\n')
const require = createRequire(import.meta.url)
const hour = 3600000
const FLOOR = Date.parse('2026-12-08T13:30:00.000Z')
const NOW = FLOOR + 72 * hour
const RECOVERY = 'https://checkout.stripe.com/c/pay/cs_live_recovered_fixture'

const sources = {
  core: load('lib/lifecycle/checkoutReminder2611.ts'),
  server: load('lib/lifecycle/checkoutReminder2611Server.ts'),
  webhook: load('app/api/stripe/webhook/route.ts'),
  events: load('app/api/events/route.ts'),
  checkout: load('app/api/stripe/checkout/route.ts'),
  guest: load('lib/stripe/guestCheckout.ts'),
  kids: load('lib/stripe/kidsVendaCheckout.ts'),
}

function compile(source, imports = {}, extra = {}) {
  const module = { exports: {} }
  runInNewContext(ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText, {
    module, exports: module.exports, URL, URLSearchParams, AbortSignal, JSON,
    require: name => {
      if (!Object.hasOwn(imports, name)) throw new Error('Unexpected import ' + name)
      return imports[name]
    },
    ...extra,
  })
  return module.exports
}

// One opening. Options:
//   localPaid       → the local snapshot vetoes it (has_paid, plan, payment event...)
//   stripePaid      → 'always' | 'late' (appears on Stripe after the first read)
//   mailbox         → override the account mailbox ('' = none)
//   guest           → no account (user_id null)
//   recovery        → { url, expiresIn } on the expired Session; status 'open' has none
function opening(id, ageHours, extra = {}) {
  const n = String(id).padStart(12, '0')
  return {
    user_id: extra.guest ? null : extra.user ?? '00000000-0000-4000-8000-' + n,
    created_at: new Date(extra.at ?? NOW - ageHours * hour).toISOString(),
    metadata: { stripe_session_id: extra.session ?? 'cs_live_' + n },
    path: '/api/stripe/checkout', name: 'checkout_started',
    mailbox: extra.mailbox ?? 'person' + id + '@example.invalid',
    customer: 'cus_' + n,
    ...extra,
  }
}

// A ledger that lives across rounds, like public.checkout_reminder_2611.
function makeLedger() {
  return { rows: [] }
}

async function runBatch(src, rows, options = {}) {
  const sent = []
  const events = []
  const logs = []
  const ledger = options.ledger ?? makeLedger()
  const reads = new Map()
  const filters = []
  const chain = {
    select: () => chain,
    eq: (c, v) => { filters.push(['eq', c, v]); return chain },
    in: (c, v) => { filters.push(['in', c, v]); return chain },
    is: () => chain,
    not: (c, op, v) => { filters.push(['not', c, op, v]); return chain },
    gte: (c, v) => { filters.push(['gte', c, v]); return chain },
    lte: (c, v) => { filters.push(['lte', c, v]); return chain },
    abortSignal: () => chain,
    order: () => chain,
    maybeSingle: async () => ({ data: { id: 'synthetic-cutover' } }),
    limit: async () => {
      if (filters.some(([k])=>k==='in') && options.noticeError) return {error:{}, data:null}
      let out = [...rows,...(options.notices || [])]
      for (const [kind, c, a, b] of filters) {
        if (kind === 'in') out = out.filter(r => a.includes(r[c]))
        if (kind === 'eq') out = out.filter(r => r[c] === a)
        if (kind === 'not' && a === 'is' && b === null) out = out.filter(r => r[c] !== null)
        if (kind === 'gte') out = out.filter(r => Date.parse(r[c]) >= Date.parse(a))
        if (kind === 'lte') out = out.filter(r => Date.parse(r[c]) <= Date.parse(a))
      }
      out = [...out].sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at))
      return { data: out.map(({ user_id, created_at, metadata }) => ({ user_id, created_at, metadata })) }
    },
  }
  // The snapshot answers for the account's LATEST opening only, like the SQL.
  const latestOf = user => rows.filter(r => r.user_id === user)
    .sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at))[0]
  const snapshot = (user, session) => {
    const r = latestOf(user)
    if (!r || r.localPaid || r.metadata.stripe_session_id !== session || Date.parse(r.created_at) > now - 1 * hour) return [] // KINEO-LEMBRETE-1H-0912: the SQL floor is 1 hour
    return [{ mailbox: r.mailbox, customer_id: null, started_at: r.created_at, tier: 'starter', billing: 'monthly' }]
  }
  const admin = {
    from: name => {
      // KINEO-LEMBRETE-1H-0912 — the person's own films (newest first), for the thumbnail in the letter.
      if (name === 'profiles') {
        const profile = {select:()=>profile, eq:(_,id)=>({maybeSingle:async()=>({data:{activation_nudge_sent_at:options.activations?.[id]}})})}
        return profile
      }
      if (name === 'videos') {
        const v = { user: null }
        const vchain = {
          select: () => vchain, order: () => vchain, limit: () => vchain,
          eq: (c, val) => { if (c === 'user_id') v.user = val; return vchain },
          abortSignal: async () => ({ data: (options.videos ?? {})[v.user] ?? [], error: null }),
        }
        return vchain
      }
      assert.equal(name, 'events'); filters.length = 0; return chain
    },
    rpc: async (name, p) => {
      if (name === 'checkout_reminder_snapshot_2611') return { data: snapshot(p.p_user, p.p_session) }
      if (name === 'checkout_reminder_claim_2611') {
        // Any row for this account OR this mailbox refuses (sealed or live lease).
        if (ledger.rows.some(x => x.user === p.p_user || x.hash === p.p_hash)) return { data: false }
        ledger.rows.push({ user: p.p_user, hash: p.p_hash, token: p.p_token, sealed: false })
        return { data: true }
      }
      if (name === 'checkout_reminder_seal_2611') {
        const row = ledger.rows.find(x => x.user === p.p_user && x.hash === p.p_hash && x.token === p.p_token && !x.sealed)
        const live = snapshot(p.p_user, p.p_session).some(s => s.mailbox === p.p_mailbox)
        if (!row || !live) return { data: false }
        row.sealed = true
        return { data: true }
      }
      throw new Error('Unexpected RPC ' + name)
    },
  }
  const now = options.now ?? NOW
  const rowBySession = id => rows.find(x => x.metadata.stripe_session_id === id)
  const rowByCustomer = id => rows.find(x => x.customer === id)
  const paidNow = r => r.stripePaid === 'always' || (r.stripePaid === 'late' && (reads.get(r.customer) ?? 0) >= 2)
  const sessionFor = id => {
    const r = rowBySession(id)
    const status = r.status ?? 'expired'
    const recovery = r.recovery && status === 'expired'
      ? { enabled: true, url: r.recovery.url, expires_at: Math.floor((now + r.recovery.expiresIn) / 1000), allow_promotion_codes: false }
      : { enabled: status === 'expired', url: null, expires_at: null }
    return {
      id, customer: r.customer, livemode: true, mode: 'subscription', status,
      ...(status === 'open' && r.openUrl ? { url: r.openUrl, expires_at: Math.floor((now + r.openExpiresIn) / 1000) } : {}), // KINEO-LEMBRETE-1H-0912
      payment_status: 'unpaid', created: Date.parse(r.created_at) / 1000,
      metadata: { supabase_user_id: r.user_id, tier: 'starter', billing: 'monthly', ...r.stamp },
      after_expiration: { recovery },
    }
  }
  const page = data => ({ has_more: false, data })
  const stripe = {
    checkout: { sessions: {
      retrieve: async id => {
        const r = rowBySession(id)
        reads.set(r.customer, (reads.get(r.customer) ?? 0) + 1)
        return sessionFor(id)
      },
      list: async q => {
        const r = rowByCustomer(q.customer)
        const s = sessionFor(r.metadata.stripe_session_id)
        return page([r.stripePaid === 'session' ? { ...s, status: 'complete', payment_status: 'paid' } : { ...s, ...r.live }])
      },
    } },
    subscriptions: { list: async q => page(paidNow(rowByCustomer(q.customer)) ? [{ id: 'sub_fixture', status: 'active' }] : []) },
    paymentIntents: { list: async q => page(rowByCustomer(q.customer).stripePaid === 'intent' ? [{ status: 'succeeded' }] : []) },
  }
  const core = compile(sources.core)
  const authority = compile(load('lib/lifecycle/checkoutReminderCutover2611.ts'))
  const api = compile(src, {
    'server-only': {},
    'node:crypto': require('node:crypto'),
    '@/lib/emailSuppression': { emailFooterText: () => '', emailFooterHtml: () => '', unsubscribeHeaders: () => ({}) }, // KINEO-LEMBRETE-1H-0912: + rodapé HTML
    '@/lib/growth/checkoutFilmProof0912': compile(load('lib/growth/checkoutFilmProof0912.ts')), // KINEO-LEMBRETE-1H-0912
    '@/lib/email/quota': { claimEmailSlot: async () => ({ allowed: true, degraded: false }), recordResendResponse: async () => {} },
    '@/lib/internalAccounts': { isInternalEmail: () => false },
    '@/lib/stripe': { stripe },
    '@/lib/billing/pagamentoGuardado3012': guardado, // JANEIRO-50-3012 — a regra de verdade: em janeiro, o link que cobra mais que a metade não vai na carta
    '@/lib/serverEvents': { writeServerEvent: async e => { events.push(e); return true } },
    '@/lib/lifecycle/suppression': { loadLifecycleSuppression: async () => ({ degraded: false, isSuppressed: () => !!options.suppressed }) },
    './checkoutReminder2611': options.core ?? core,
    './checkoutReminderCutover2611': authority,
  }, {
    Date: class extends Date { static now() { return now } },
    console: { info: (...a) => logs.push(a.join(' ')), warn: () => {}, error: () => {}, log: () => {} },
    process: { env: { STRIPE_SECRET_KEY: 'synthetic', CHECKOUT_REMINDER_MAILBOX_KEY: 'k'.repeat(64), ...(options.env ?? {}) } },
    fetch: async (url, req) => {
      const body = JSON.parse(req.body)
      sent.push({ to: body.to[0], from: body.from, text: body.text, html: body.html })
      return { ok: options.resendOk ?? true, status: options.resendOk === false ? 500 : 200 }
    },
  })
  const result = await api.runCheckoutReminderBatch(admin, 'synthetic-resend')
  return { result, sent, events, logs, ledger }
}

const to = f => f.sent.map(s => s.to).sort()

const cases = {
  'nova janela exige aviso concorrente e preserva as travas': async (src,core)=>{
    const start = Date.parse('2026-12-15T01:00:00Z')
    const row = opening(90,0,{at:start,recovery:{url:RECOVERY,expiresIn:10*24*hour}})
    const notice = {user_id:row.user_id, name:'video_ready_email_sent', created_at:new Date(start+2*hour).toISOString()}
    const run = (age,opts={},item=row) => runBatch(src.server,[item],{core,now:start+age,notices:[notice],...opts})
    const ledger=makeLedger()
    assert.equal((await run(26*hour-1)).sent.length,0)
    const first=await run(26*hour,{ledger})
    assert.equal(first.sent.length,1)
    assert.ok(first.sent[0].text.includes(RECOVERY))
    assert.equal((await run(27*hour,{ledger})).sent.length,0)
    for(const opts of [{suppressed:true},{notices:[]},{noticeError:true},{notices:[{...notice,user_id:'another'}]},{notices:[{...notice,name:'unrelated'}]}])
      assert.equal((await run(27*hour,opts)).sent.length,0)
    for(const opts of [{localPaid:true},{stripePaid:'late'},{created_at:new Date(start-1).toISOString()}])
      assert.equal((await run(27*hour,{}, {...row,...opts})).sent.length,0)
    assert.equal((await run(50*hour+1)).sent.length,0)
    const fallback = await run(27*hour,{notices:[],activations:{[row.user_id]:notice.created_at}},{...row,recovery:null})
    assert.equal(fallback.sent.length,1)
    assert.ok(fallback.sent[0].text.includes('https://www.usekineo.com/pricing?'))
    const fresh=opening(91,0,{at:start+25*hour})
    const both=await runBatch(src.server,[row,fresh],{core,notices:[notice],now:start+27*hour})
    assert.deepEqual(both.sent.map(x=>x.to),[fresh.mailbox,row.mailbox])
  },
  'não manda para quem pagou (perfil, Stripe e pagamento entre as leituras)': async (src, core) => {
    const rows = [
      opening(1, 2, { localPaid: true }),
      opening(2, 3, { stripePaid: 'always' }),
      opening(3, 4, { stripePaid: 'session' }),
      opening(4, 5, { stripePaid: 'intent' }),
      opening(5, 6, { stripePaid: 'late' }),
      opening(6, 7),
    ]
    const f = await runBatch(src.server, rows, { core })
    assert.deepEqual(to(f), ['person6@example.invalid'])
    assert.equal(f.events.length, 1)
  },
  'não manda duas vezes (rodada repetida, duas aberturas, mesma caixa em duas contas)': async (src, core) => {
    const ledger = makeLedger()
    const rows = [
      opening(10, 7, { session: 'cs_live_old10', customer: 'cus_old10', user: '00000000-0000-4000-8000-000000000010', at: NOW - 20 * hour }),
      opening(10, 2),
      opening(11, 3, { mailbox: 'shared@example.invalid' }),
      opening(12, 4, { mailbox: 'shared@example.invalid' }),
    ]
    const first = await runBatch(src.server, rows, { ledger, core })
    assert.deepEqual(to(first), ['person10@example.invalid', 'shared@example.invalid'])
    const second = await runBatch(src.server, rows, { ledger, core })
    assert.deepEqual(second.sent, [])
    assert.equal(second.events.length, 0)
  },
  'não manda sem e-mail (convidado e conta sem caixa válida)': async (src, core) => {
    const rows = [
      opening(20, 2, { guest: true }),
      opening(21, 3, { mailbox: '' }),
      opening(22, 4, { mailbox: 'not-an-address' }),
      opening(23, 5),
    ]
    const f = await runBatch(src.server, rows, { core })
    assert.deepEqual(to(f), ['person23@example.invalid'])
    assert.ok(f.sent.every(s => /@/.test(s.to)))
  },
  'carta leva o link de retomada da Stripe quando ele vive; senão, /pricing': async (src, core) => {
    const rows = [
      opening(30, 2, { recovery: { url: RECOVERY, expiresIn: 20 * 24 * hour } }),
      opening(31, 3, { recovery: { url: RECOVERY, expiresIn: 30 * 60 * 1000 } }),
      opening(32, 4, { recovery: { url: 'https://evil.example/pay', expiresIn: 20 * 24 * hour } }),
    ]
    const f = await runBatch(src.server, rows, { core })
    const by = Object.fromEntries(f.sent.map(s => [s.to, s.text]))
    assert.ok(by['person30@example.invalid'].includes(RECOVERY))
    assert.ok(!by['person30@example.invalid'].includes('/pricing'))
    for (const who of ['person31@example.invalid', 'person32@example.invalid']) {
      assert.ok(by[who].includes('https://www.usekineo.com/pricing?'), who)
      assert.ok(!by[who].includes('stripe.com') && !by[who].includes('evil.example'), who)
    }
    const open = await runBatch(src.server, [opening(33, 2, { status: 'open' })], { core })
    assert.ok(open.sent[0].text.includes('https://www.usekineo.com/pricing?'))
    const links = Object.fromEntries(f.events.map(e => [e.metadata.stripe_session_id, e.metadata.link]))
    assert.deepEqual(links, { cs_live_000000000030: 'stripe_recovery', cs_live_000000000031: 'pricing', cs_live_000000000032: 'pricing' })
  },
  'revisão de plano quando o prazo é curto ou a sessão mudou': async (src, core) => {
    const OPEN = 'https://checkout.stripe.com/c/pay/cs_live_short_fixture'
    const active = { status: 'open', openUrl: OPEN, openExpiresIn: 20 * hour }
    const short = [59,60,74,114,180].map(minutes => ({ openExpiresIn: minutes * 60000 }))
    for (const change of [...short, { stamp: { monthly_first_month_3h: '1' } },
      { stamp: { annual_offer_ends_at: '2026-12-19T03:00:00Z' } },
      { live: { status: 'expired', url: null, after_expiration: null } },
      { live: { expires_at: (NOW + hour) / 1000 } }]) {
      const f = await runBatch(src.server, [opening(90, 2, { ...active, ...change })], { core })
      assert.equal(f.sent.length, 1)
      const mail = f.sent[0]
      const url = new URL(mail.text.split('\n\n').at(-1))
      assert.equal(url.origin + url.pathname, 'https://www.usekineo.com/pricing')
      assert.equal(url.searchParams.get('tier'), 'starter')
      assert.equal(url.searchParams.get('billing'), 'monthly')
      assert.equal(url.searchParams.get('intent_campaign'), 'checkout_reminder_24h_2611')
      assert.equal(f.events.find(e => e.name === 'checkout_reminder_sent')?.metadata.link, 'pricing')
      assert.ok(mail.html.includes(url.toString().replaceAll('&','&amp;')))
      assert.doesNotMatch(mail.text + mail.html, /stripe\.com|cs_live|promo=|intro=|same plan and price|\/api\/stripe/)
    }
    const changed = await runBatch(src.server, [opening(91, 2, { ...active, live: { metadata: { tier:'pro' } } })], { core })
    assert.equal(changed.sent.length, 0)
    const recovery = { enabled:true, url:RECOVERY, expires_at:(NOW + 24 * hour) / 1000 }
    const live = {status:'expired',url:null,after_expiration:{recovery}}
    const renewed = await runBatch(src.server, [opening(92, 2, { ...active, live })], { core })
    assert.ok(renewed.sent[0].text.includes(RECOVERY))
    assert.ok(!renewed.sent[0].text.includes(OPEN))
    const stale = await runBatch(src.server, [opening(93, 2, { ...active, live, stamp:{monthly_first_month_3h:'1'} })], { core })
    assert.ok(stale.sent[0].text.includes('/pricing?'))
  },
  // JANEIRO-50-3012 — a carta de 1º de janeiro sobre um pagamento aberto em dezembro.
  'em janeiro, o pagamento guardado que cobra mais que a metade leva aos planos': async (src, core) => {
    const OPEN = 'https://checkout.stripe.com/c/pay/cs_live_december_fixture'
    const letter = async (now, live) => (await runBatch(src.server, [opening(95, 2, { at: now - 2 * hour, status: 'open', openUrl: OPEN, openExpiresIn: 20 * hour, live })], { core, now })).sent[0].text
    const january = Date.parse('2027-01-01T05:30:00Z'), usd = amount_total => ({ currency: 'usd', amount_total })
    for (const live of [usd(900), usd(630), { currency: 'brl', amount_total: 4490 }]) {
      const text = await letter(january, live)
      assert.ok(text.includes('https://www.usekineo.com/pricing?') && !text.includes('stripe.com'), JSON.stringify(live))
      assert.doesNotMatch(text, /same plan and price/)
    }
    for (const [now, live] of [[january, usd(450)], [january, { currency: 'brl', amount_total: 2245 }], [january - hour, usd(900)], [Date.parse('2027-02-01T05:30:00Z'), usd(900)]]) assert.ok((await letter(now, live)).includes(OPEN), new Date(now).toISOString() + JSON.stringify(live))
  },
  // O lembrete preserva a sessão aberta quando há tempo para usá-la.
  'carta de 1 h leva à sessão aberta e mostra o filme da pessoa, sem desconto': async (src, core) => {
    const OPEN = 'https://checkout.stripe.com/c/pay/cs_live_open_fixture'
    const THUMB = 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/thumbnails/f60.jpg'
    const rows = [
      opening(60, 2, { status: 'open', openUrl: OPEN, openExpiresIn: 20 * hour }),
      opening(61, 3, { status: 'open', openUrl: OPEN, openExpiresIn: 30 * 60 * 1000 }),
      opening(62, 4, { status: 'open', openUrl: 'https://evil.example/pay', openExpiresIn: 20 * hour }),
      opening(63, 0.5, { status: 'open', openUrl: OPEN, openExpiresIn: 23 * hour }),
    ]
    const videos = {
      '00000000-0000-4000-8000-000000000060': [{ title: 'The bulldog <b>mayor</b>', topic: 'x', thumbnail_url: THUMB }],
      '00000000-0000-4000-8000-000000000061': [{ title: 'vendor', thumbnail_url: 'https://fal.media/files/x.jpg' }],
    }
    const f = await runBatch(src.server, rows, { core, videos, env: { NEXT_PUBLIC_SUPABASE_URL: 'https://cqqukkvjjrguayiyjvhh.supabase.co' } })
    const by = Object.fromEntries(f.sent.map(s => [s.to, s]))
    assert.deepEqual(Object.keys(by).sort(), ['person60@example.invalid', 'person61@example.invalid', 'person62@example.invalid'], 'menos de 1 h não recebe')
    assert.ok(by['person60@example.invalid'].text.includes(OPEN), 'sessão aberta é o caminho de volta')
    assert.ok(by['person60@example.invalid'].html.includes('src="' + THUMB + '"'), 'miniatura do filme dela')
    assert.ok(by['person60@example.invalid'].html.includes('href="' + OPEN + '"'), 'um botão para a mesma sessão')
    assert.ok(!by['person60@example.invalid'].html.includes('<b>mayor</b>'), 'título escapado')
    assert.ok(by['person61@example.invalid'].text.includes('https://www.usekineo.com/pricing?'), 'sessão quase vencendo cai no /pricing')
    assert.ok(!by['person61@example.invalid'].html.includes('fal.media'), 'host de fornecedor nunca vai na carta')
    assert.ok(!by['person62@example.invalid'].text.includes('evil.example'), 'só link da Stripe')
    for (const s of f.sent) assert.doesNotMatch(s.text + s.html, /discount|% off|coupon|promo/i, 'sem desconto')
  },
  'checkout_reminder_sent só quando a Resend aceitou, com a sessão e sem a caixa': async (src, core) => {
    const ok = await runBatch(src.server, [opening(40, 2)], { core })
    assert.equal(ok.events.length, 1)
    const [e] = ok.events
    assert.equal(e.name, 'checkout_reminder_sent')
    assert.equal(e.userId, '00000000-0000-4000-8000-000000000040')
    assert.equal(e.metadata.stripe_session_id, 'cs_live_000000000040')
    assert.ok(!JSON.stringify(e).includes('@'), 'caixa no evento')
    const failed = await runBatch(src.server, [opening(41, 2)], { core, resendOk: false })
    assert.equal(failed.sent.length, 1)
    assert.equal(failed.events.length, 0)
  },
  'remetente de atendimento': async (src, core) => {
    const f = await runBatch(src.server, [opening(50, 2)], { core })
    assert.equal(f.sent[0].from, 'Kineo Team <hello@usekineo.com>')
  },
  'webhook: checkout_recovered pelo recovered_from; expiração sem e-mail cru; só o servidor escreve': src => {
    assert.match(src.webhook, /if \(session\.recovered_from && recoveredSeen === 0\) \{\s*await writeServerEvent\(\{\s*name: 'checkout_recovered'/)
    // Reentrega da Stripe retoma a assinatura: uma linha por sessão paga.
    assert.match(src.webhook, /\.eq\('name', 'checkout_recovered'\)\s*\.contains\('metadata', \{ stripe_session_id: session\.id \}\)/)
    assert.match(src.webhook, /recovered_from: session\.recovered_from/)
    assert.match(src.webhook, /customer_email_present: Boolean\(expiredSession\.customer_details\?\.email\)/)
    assert.doesNotMatch(src.webhook, /:\s*expiredSession\.customer_details\?\.email\b(?!\))/)
    for (const name of ['checkout_reminder_sent', 'checkout_recovered']) {
      const list = src.events.slice(src.events.indexOf('const SERVER_ONLY_EVENTS = new Set(['))
      assert.ok(list.slice(0, list.indexOf('])')).includes("'" + name + "'"), name + ' fora do SERVER_ONLY_EVENTS')
    }
  },
  'toda assinatura deixa o link de retomada; nenhuma pede promoções (conta BR)': src => {
    assert.match(src.checkout, /sessionParams\.after_expiration = \{\n\s*recovery: \{\n\s*enabled: true,/)
    assert.match(src.guest, /after_expiration: \{\n\s*recovery: \{ enabled: true, allow_promotion_codes: welcome === null \},/)
    assert.match(src.kids, /mode: 'subscription'[^\n]*after_expiration: \{ recovery: \{ enabled: true \} \}/)
    for (const [file, text] of Object.entries(src)) {
      assert.doesNotMatch(text, /consent_collection[^\n]*promotions|promotions:\s*'auto'/, file)
    }
  },
}

for (const [label, test] of Object.entries(cases)) {
  await test(sources)
  console.log('OK ' + label)
}

// [label, target, [[before, after], ...], case]
const mutants = [
  ['em janeiro a carta leva ao preço de dezembro', 'server', [['if (live.currency && typeof live.amount_total ===', 'if (false && typeof live.amount_total ===']], 'em janeiro, o pagamento guardado que cobra mais que a metade leva aos planos'],
  ['a carta some com o link que já é da metade', 'server', [['firstChargeAmount: live.amount_total }', 'firstChargeAmount: live.amount_total * 2 }']], 'em janeiro, o pagamento guardado que cobra mais que a metade leva aos planos'],
  ['retoma sem prova', 'server', [['!await hadCompetingNotice(admin, candidate.userId, start, Date.now())', 'false']], 'nova janela exige aviso concorrente e preserva as travas'],
  ['permite silêncio curto', 'server', [['now - CHECKOUT_REMINDER_MAX_AGE)', 'now)']], 'nova janela exige aviso concorrente e preserva as travas'],
  ['sessão aberta ignorada (1 h)', 'server', [["  if (session.status === 'open') {", '  if (false) {']], 'carta de 1 h leva à sessão aberta e mostra o filme da pessoa, sem desconto'],
  ['sessão aberta quase vencida', 'server', [['session.expires_at * 1000 - now <= OPEN_SESSION_MIN_LIFE) return null', 'false) return null']], 'carta de 1 h leva à sessão aberta e mostra o filme da pessoa, sem desconto'],
  ['volta à janela de uma hora', 'server', [['<= OPEN_SESSION_MIN_LIFE', '< RECOVERY_MIN_LIFE']], 'revisão de plano quando o prazo é curto ou a sessão mudou'],
  ['link antigo depois de expirar', 'server', [['liveCheckoutUrl(live, Date.now())', 'liveCheckoutUrl(session, Date.now())']], 'revisão de plano quando o prazo é curto ou a sessão mudou'],
  ['perde a proteção da oferta mensal', 'server', [["s.metadata?.monthly_first_month_3h === '1'", 'false']], 'revisão de plano quando o prazo é curto ou a sessão mudou'],
  ['perde a proteção da oferta anual', 'server', [['|| s.metadata?.annual_offer_ends_at', '|| false']], 'revisão de plano quando o prazo é curto ou a sessão mudou'],
  ['carta sem o filme', 'server', [['film: await readOwnFilm(admin, candidate.userId),', 'film: null,']], 'carta de 1 h leva à sessão aberta e mostra o filme da pessoa, sem desconto'],
  ['título sem escape', 'core', [["escapeHtml(film.label) + '</p>'", "film.label + '</p>'"]], 'carta de 1 h leva à sessão aberta e mostra o filme da pessoa, sem desconto'],
  ['pagou na Stripe passa', 'server', [['subscriptions.has_more || subscriptions.data.length || ', 'subscriptions.has_more || ']], 'não manda para quem pagou (perfil, Stripe e pagamento entre as leituras)'],
  ['intent pago passa', 'server', [["!['requires_payment_method', 'canceled'].includes(pi.status)", 'false']], 'não manda para quem pagou (perfil, Stripe e pagamento entre as leituras)'],
  ['sessão paga passa', 'server', [["live.payment_status !== 'unpaid'\n    || (live.status !== 'open' && live.status !== 'expired')", 'false']], 'não manda para quem pagou (perfil, Stripe e pagamento entre as leituras)'],
  ['sem 2ª leitura', 'core', [['const latest = await ports.read(candidate)', 'const latest = first']], 'não manda para quem pagou (perfil, Stripe e pagamento entre as leituras)'],
  ['livro ignorado', 'core', [["    const token = await ports.claim(first)\n    if (!token) return 'busy'", "    const token = 'ignored'"], ["    if (!await ports.seal(latest, token)) return 'busy'", '    await ports.seal(latest, token)']], 'não manda duas vezes (rodada repetida, duas aberturas, mesma caixa em duas contas)'],
  ['sem caixa passa', 'server', [['typeof row.mailbox === \'string\' && isSafeMailbox(row.mailbox) ? row : null', 'row']], 'não manda sem e-mail (convidado e conta sem caixa válida)'],
  ['link de qualquer host', 'core', [["url.hostname.endsWith('.stripe.com')", 'true']], 'carta leva o link de retomada da Stripe quando ele vive; senão, /pricing'],
  ['link quase vencido', 'server', [['recovery.expires_at * 1000 - now < RECOVERY_MIN_LIFE', 'false']], 'carta leva o link de retomada da Stripe quando ele vive; senão, /pricing'],
  ['link nunca usado', 'server', [['recoveryUrl: stripeCheck.recoveryUrl,', 'recoveryUrl: null,']], 'carta leva o link de retomada da Stripe quando ele vive; senão, /pricing'],
  ['evento com outro nome', 'server', [["name: 'checkout_reminder_sent'", "name: 'checkout_reminder'"]], 'checkout_reminder_sent só quando a Resend aceitou, com a sessão e sem a caixa'],
  ['evento sem a Resend aceitar', 'server', [['      if (response.ok) {\n        await writeServerEvent', '      if (true) {\n        await writeServerEvent']], 'checkout_reminder_sent só quando a Resend aceitou, com a sessão e sem a caixa'],
  ['remetente comercial', 'server', [["from: 'Kineo Team <hello@usekineo.com>'", "from: 'Joseph <joseph@usekineo.com>'"]], 'remetente de atendimento'],
  ['webhook sem recovered', 'webhook', [['if (session.recovered_from && recoveredSeen === 0) {', 'if (false) {']], 'webhook: checkout_recovered pelo recovered_from; expiração sem e-mail cru; só o servidor escreve'],
  ['recovered duas vezes na reentrega', 'webhook', [['if (session.recovered_from && recoveredSeen === 0) {', 'if (session.recovered_from) {']], 'webhook: checkout_recovered pelo recovered_from; expiração sem e-mail cru; só o servidor escreve'],
  ['recovered conferido por outra chave', 'webhook', [["eq('name', 'checkout_recovered')\n            .contains('metadata', { stripe_session_id: session.id })", "eq('name', 'checkout_recovered')\n            .contains('metadata', { recovered_from: session.recovered_from })"]], 'webhook: checkout_recovered pelo recovered_from; expiração sem e-mail cru; só o servidor escreve'],
  ['e-mail cru no evento', 'webhook', [['customer_email_present: Boolean(expiredSession.customer_details?.email),', 'customer_email: expiredSession.customer_details?.email,']], 'webhook: checkout_recovered pelo recovered_from; expiração sem e-mail cru; só o servidor escreve'],
  ['navegador cunha checkout_recovered', 'events', [["  'checkout_recovered',\n", '']], 'webhook: checkout_recovered pelo recovered_from; expiração sem e-mail cru; só o servidor escreve'],
  ['Kids sem retomada', 'kids', [[', after_expiration: { recovery: { enabled: true } } }', ' }']], 'toda assinatura deixa o link de retomada; nenhuma pede promoções (conta BR)'],
  ['promoções ligadas na conta BR', 'guest', [['    expires_at: input.expiresAt,\n', "    expires_at: input.expiresAt,\n    consent_collection: { promotions: 'auto' },\n"]], 'toda assinatura deixa o link de retomada; nenhuma pede promoções (conta BR)'],
]

for (const [label, target, swaps, testName] of mutants) {
  let changed = sources[target]
  for (const [before, after] of swaps) {
    assert.ok(changed.includes(before), label + ': âncora sumiu')
    changed = changed.replace(before, () => after)
  }
  assert.notEqual(changed, sources[target], label)
  const mutated = { ...sources, [target]: changed }
  const core = target === 'core' ? compile(changed) : undefined
  await assert.rejects(
    async () => cases[testName](mutated, core),
    error => error?.code === 'ERR_ASSERTION',
    label,
  )
  console.log('MUTANTE REPROVADO ' + label)
}
console.log(Object.keys(cases).length + ' grupos, ' + mutants.length + '/' + mutants.length + ' mutantes')

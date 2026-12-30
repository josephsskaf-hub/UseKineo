import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const guardado = createOfflineLoader()('lib/billing/pagamentoGuardado3012.ts')

const repo = new URL('../', import.meta.url)
// Normalize CRLF so the source mutants match on a Windows checkout too.
const load = path => readFileSync(new URL(path, repo), 'utf8').replace(/\r\n/g, '\n')
const routeOverride = {}
const loadRoute = path => routeOverride[path] ?? load('app/api/' + path + '/route.ts')
const LEGACY_ROUTES = [
  'admin/send-abandon-recovery', 'admin/send-card-declined', 'admin/send-checkout-hot-nudge',
  'admin/send-checkout-recovery', 'admin/send-checkout-rescue',
]
const require = createRequire(import.meta.url)
const coreSource = load('lib/lifecycle/checkoutReminder2611.ts')
const authoritySource = load('lib/lifecycle/checkoutReminderCutover2611.ts')
const serverSource = load('lib/lifecycle/checkoutReminder2611Server.ts')
const recordSource = load('supabase/migrations/20261130160000_checkout_reminder_2611.sql')
// 0812: depois do piso CHECKOUT_REMINDER_OPENED_AFTER (08/12 13:30 UTC) do adaptador.
const startedAt = Date.parse('2026-12-10T21:15:00.000Z')
const hour = 3600000
// KINEO-LEMBRETE-1H-0912 — a carta sai 1 hora depois da abertura (era 24 h).
const DELAY = hour
const candidate = { userId: '00000000-0000-4000-8000-0000000000aa', sessionId: 'cs_live_fixture' }
const alternate = { userId: 'fixture-alias', sessionId: 'cs_live_alt' }
const base = {
  ...candidate, startedAt, mailbox: 'synthetic@example.invalid',
  tier: 'basic', billing: 'annual', consent: 'allowed', payment: 'unpaid',
  identity: 'verified', suppressed: false,
}

function compile(source, imports = {}, extra = {}) {
  const module = { exports: {} }
  runInNewContext(ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText, {
    module, exports: module.exports, URL, URLSearchParams, AbortSignal,
    require: name => {
      if (!Object.hasOwn(imports, name)) throw new Error('Unexpected import ' + name)
      return imports[name]
    },
    ...extra,
  })
  return module.exports
}

function compileFilmProof0912() {
  return compile(load('lib/growth/checkoutFilmProof0912.ts'))
}

function inMemory(options = {}) {
  const entries = []
  const sent = []
  let reads = 0
  let clock = options.now ?? startedAt + DELAY
  const ports = {
    now: () => clock,
    read: async c => ({ ...base, ...c, ...options.first, ...(++reads > 1 ? options.later : {}) }),
    claim: async facts => {
      if (options.claimThrows) throw new Error('temporary RPC failure')
      let row = entries.find(x => x.userId === facts.userId || x.mailbox === facts.mailbox)
      if (row && (row.userId !== facts.userId || row.mailbox !== facts.mailbox
        || row.sealed || row.until > clock)) return null
      if (!row) {
        row = { userId: facts.userId, mailbox: facts.mailbox }
        entries.push(row)
      }
      row.token = Symbol()
      row.until = clock + 90000
      return row.token
    },
    seal: async (facts, token) => {
      if (options.sealFails) return false
      const row = entries.find(x => x.userId === facts.userId && x.mailbox === facts.mailbox)
      if (!row || row.sealed || row.token !== token || row.until <= clock) return false
      row.sealed = true
      return true
    },
    send: async (_, letter) => {
      sent.push(letter)
      if (options.sendThrows) throw new Error('uncertain delivery')
      return options.sendOk ?? true
    },
  }
  return { ports, sent, advance: delta => { clock += delta }, reads: () => reads }
}

const { checkoutReminderAuthority } = compile(authoritySource)

function authorityFixture(mode) {
  const filters = []
  const chain = {
    select: () => chain,
    eq: (column, value) => { filters.push([column, value]); return chain },
    is: () => chain,
    not: () => chain,
    gte: (column, value) => { filters.push([column + '>=', value]); return chain },
    lte: (column, value) => { filters.push([column + '<=', value]); return chain },
    abortSignal: () => chain,
    order: () => chain,
    // 0812: the queue is the window of recent openings (the canary read is gone).
    limit: async () => {
      assert.ok(filters.some(([c, v]) => c === 'name' && v === 'checkout_started'))
      const from = Date.parse(filters.find(([c]) => c === 'created_at>=')?.[1])
      const to = Date.parse(filters.find(([c]) => c === 'created_at<=')?.[1])
      const inside = startedAt >= from && startedAt <= to
      return { data: inside ? [{ user_id: candidate.userId, created_at: new Date(startedAt).toISOString(), metadata: { stripe_session_id: candidate.sessionId } }] : [] }
    },
    maybeSingle: async () => mode === 'authority-unknown'
      ? { error: { code: 'synthetic' } }
      : { data: mode === 'no-cutover' ? null : { id: 'synthetic-cutover' } },
  }
  return name => {
    assert.equal(name, 'events')
    return chain
  }
}

async function fromRouteAdapter(source, mode, core) {
  const sent = []
  const lookups = []
  let snapshotReads = 0
  let stripeLists = 0
  let sealed = false
  const row = {
    mailbox: base.mailbox,
    customer_id: mode === 'profile-without-customer' ? null : mode === 'profile-other-customer' ? 'cus_other' : 'cus_fixture',
    started_at: new Date(startedAt).toISOString(),
    tier: base.tier, billing: base.billing,
  }
  const session = {
    id: candidate.sessionId, customer: mode === 'session-without-customer' ? null : 'cus_fixture', livemode: true, mode: 'subscription',
    status: 'open', payment_status: 'unpaid', created: startedAt / 1000,
    metadata: { supabase_user_id: candidate.userId, tier: row.tier, billing: row.billing },
  }
  const goodPage = data => ({ has_more: false, data })
  const admin = {
    from: authorityFixture(mode),
    rpc: async (name, params) => {
      lookups.push(name)
      if (name === 'checkout_reminder_snapshot_2611') {
        assert.equal(params.p_session, candidate.sessionId)
        snapshotReads++
        return { data: mode === 'payment-in-last-db' && snapshotReads === 4 ? [] : [row] }
      }
      if (name === 'checkout_reminder_claim_2611') return { data: true }
      if (name === 'checkout_reminder_seal_2611') {
        assert.equal(params.p_session, candidate.sessionId)
        assert.equal(params.p_started, row.started_at)
        assert.equal(params.p_tier, row.tier)
        assert.equal(params.p_billing, row.billing)
        if (mode === 'changed-at-seal') return { data: false }
        sealed = true
        return { data: true }
      }
      throw new Error('Unexpected RPC ' + name)
    },
  }
  const stripe = {
    checkout: { sessions: {
      retrieve: async () => session,
      list: async () => {
        stripeLists++
        if (mode === 'payment-in-live-list' && stripeLists === 2) {
          return goodPage([{ ...session, status: 'complete', payment_status: 'paid' }])
        }
        if (mode === 'newer-session' && stripeLists === 2) {
          return goodPage([session, { ...session, id: 'cs_live_reopened' }])
        }
        return goodPage([session])
      },
    } },
    subscriptions: { list: async () => goodPage([]) },
    paymentIntents: { list: async () => goodPage(mode === 'stripe-pending' ? [{ status: 'processing' }] : []) },
  }
  const api = compile(source, {
    'server-only': {},
    'node:crypto': require('node:crypto'),
    '@/lib/emailSuppression': { emailFooterText: () => '', emailFooterHtml: () => '', unsubscribeHeaders: () => ({}) }, // KINEO-LEMBRETE-1H-0912: + rodapé HTML
    '@/lib/growth/checkoutFilmProof0912': compileFilmProof0912(), // KINEO-LEMBRETE-1H-0912: o filme da pessoa na carta
    '@/lib/email/quota': {
      claimEmailSlot: async () => ({ allowed: true, degraded: mode === 'quota-unknown' }),
      recordResendResponse: async () => {},
    },
    '@/lib/internalAccounts': { isInternalEmail: () => mode === 'internal' },
    '@/lib/stripe': { stripe },
    '@/lib/billing/pagamentoGuardado3012': guardado, // JANEIRO-50-3012 — a regra de verdade: em janeiro, o link que cobra mais que a metade não vai na carta
    '@/lib/serverEvents': { writeServerEvent: async () => true },
    '@/lib/lifecycle/suppression': {
      loadLifecycleSuppression: async () => ({ degraded: mode === 'suppression-unknown', isSuppressed: () => false }),
    },
    './checkoutReminder2611': core,
    './checkoutReminderCutover2611': { checkoutReminderAuthority },
  }, {
    Date: class extends Date { static now() { return startedAt + DELAY } },
    process: { env: {
      STRIPE_SECRET_KEY: 'synthetic-key', CHECKOUT_REMINDER_MAILBOX_KEY: 'a'.repeat(32),
      ...(mode === 'canary-self' ? { CHECKOUT_REMINDER_CANARY_USER: candidate.userId } : {}),
      ...(mode === 'canary-other' ? { CHECKOUT_REMINDER_CANARY_USER: '00000000-0000-4000-8000-0000000000bb' } : {}),
      ...(mode === 'canary-invalid' ? { CHECKOUT_REMINDER_CANARY_USER: 'fixture-user' } : {}),
    } },
    fetch: async (...args) => {
      assert.equal(sealed, true)
      sent.push(args)
      if (mode === 'ambiguous-transport') throw new Error('synthetic delivery timeout')
      return { ok: true, status: 200 }
    },
  })
  const result = await api.runCheckoutReminderBatch(admin, 'synthetic-resend')
  return { result, sent, snapshotReads, stripeLists, lookups }
}

const cases = {
  'OFF não toca portas': async core => {
    const f = inMemory()
    assert.equal(await core.runCheckoutReminder(false, candidate, f.ports), 'off')
    assert.equal(f.reads(), 0)
    assert.equal(f.sent.length, 0)
  },
  '59 min e um milissegundo antes são cedo': async core => {
    for (const ms of [60000, 1]) {
      const f = inMemory({ now: startedAt + DELAY - ms })
      assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'blocked')
      assert.equal(f.sent.length, 0)
    }
  },
  '1 hora exata e plano/ciclo original': async core => {
    const f = inMemory()
    assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'sent')
    const url = new URL(f.sent[0].text.split('\n\n').at(-1))
    assert.equal(url.pathname, '/pricing')
    assert.equal(url.searchParams.get('tier'), 'basic')
    assert.equal(url.searchParams.get('billing'), 'annual')
    assert.equal(url.searchParams.get('intent_campaign'), 'checkout_reminder_24h_2611')
  },
  'núcleo sem teto de 48 horas (o teto mora no adaptador desde 0812)': async core => {
    const f = inMemory({ now: startedAt + 7 * 24 * hour })
    assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'sent')
  },
  'mudança de sessão reinicia a janela de 1 hora': async core => {
    const f = inMemory({ first: { startedAt: startedAt + hour, tier: 'pro', billing: 'monthly' } })
    assert.equal(await core.runCheckoutReminder(true, alternate, f.ports), 'blocked')
    f.advance(hour)
    assert.equal(await core.runCheckoutReminder(true, alternate, f.ports), 'sent')
    const url = new URL(f.sent[0].text.split('\n\n').at(-1))
    assert.equal(url.searchParams.get('tier'), 'pro')
    assert.equal(url.searchParams.get('billing'), 'monthly')
  },
  'consentimento, pagamento, identidade e plano em falha fechada': async core => {
    for (const first of [
      { consent: 'blocked' }, { consent: 'unknown' }, { payment: 'unknown' }, { payment: 'paid' },
      { identity: 'unknown' }, { suppressed: true }, { tier: 'legacy' }, { billing: null },
      { userId: alternate.userId }, { sessionId: alternate.sessionId }, { startedAt: NaN },
    ]) {
      const f = inMemory({ first })
      assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'blocked', JSON.stringify(first))
      assert.equal(f.sent.length, 0)
    }
  },
  'mudança no instante final veta envio': async core => {
    for (const later of [
      { payment: 'paid' }, { payment: 'unknown' }, { consent: 'blocked' }, { billing: 'monthly' },
      { tier: 'starter' }, { mailbox: 'new@example.invalid' }, { startedAt: startedAt - 1 },
    ]) {
      const f = inMemory({ later })
      assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'blocked')
      assert.equal(f.reads(), 2)
      assert.equal(f.sent.length, 0)
    }
  },
  'concorrência por conta e caixa em ambas as ordens': async core => {
    for (const pair of [[candidate, candidate], [candidate, alternate], [alternate, candidate]]) {
      const f = inMemory()
      const results = await Promise.all(pair.map(c => core.runCheckoutReminder(true, c, f.ports)))
      assert.equal(results.filter(x => x === 'sent').length, 1)
      assert.equal(f.sent.length, 1)
    }
  },
  'recupera lease anterior ao selo, nunca reusa aceitação incerta': async core => {
    const options = { sealFails: true, sendThrows: true }
    const f = inMemory(options)
    assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'busy')
    assert.equal(f.sent.length, 0)
    options.sealFails = false
    assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'busy')
    f.advance(90000)
    assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'delivery_unknown')
    f.advance(90000)
    assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'busy')
    assert.equal(f.sent.length, 1)
  },
  'falha do claim é repetível sem transporte': async core => {
    const options = { claimThrows: true }
    const f = inMemory(options)
    assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'deferred')
    options.claimThrows = false
    assert.equal(await core.runCheckoutReminder(true, candidate, f.ports), 'sent')
    assert.equal(f.sent.length, 1)
  },
  'adaptador aceita sessão aberta às 24 h e usa selo e leituras frescas': async (core, source) => {
    const f = await fromRouteAdapter(source, 'ok', core)
    assert.equal(f.result.sent, 1)
    assert.equal(f.sent.length, 1)
    assert.equal(f.snapshotReads, 4)
    assert.equal(f.stripeLists, 2)
    assert.equal(f.lookups.filter(n => n === 'checkout_reminder_seal_2611').length, 1)
    const [url, req] = f.sent[0]
    assert.equal(new URL(url).hostname, 'api.resend.com')
    assert.match(req.headers['Idempotency-Key'], /^checkout_reminder_24h_2611\/[a-f0-9]{64}$/)
  },
  'adaptador usa o Customer da sessão quando o perfil não o guardou': async (core, source) => {
    const f = await fromRouteAdapter(source, 'profile-without-customer', core)
    assert.equal(f.result.sent, 1)
    assert.equal(f.sent.length, 1)
    for (const mode of ['profile-other-customer', 'session-without-customer']) {
      const g = await fromRouteAdapter(source, mode, core)
      assert.equal(g.result.sent, 0, mode)
      assert.equal(g.sent.length, 0, mode)
    }
  },
  // 0812: o canário de 30/11 prendeu o lote numa conta só por 8 dias. A variável
  // pode continuar na Vercel: ela não restringe nem pausa mais a fila.
  'canário aposentado: a variável da Vercel não restringe nem pausa a fila': async (core, source) => {
    for (const mode of ['canary-self', 'canary-other', 'canary-invalid']) {
      const f = await fromRouteAdapter(source, mode, core)
      assert.equal(f.result.sent, 1, mode)
      assert.equal(f.sent.length, 1, mode)
      assert.equal(f.result.reason, undefined, mode)
      assert.ok(!f.lookups.includes('checkout_reminder_candidates_2611'), mode)
      assert.equal(f.lookups.filter(n => n === 'checkout_reminder_seal_2611').length, 1, mode)
    }
  },
  'adaptador veta compra tardia, Stripe incerta, reabertura ou supressão': async (core, source) => {
    for (const mode of [
      'payment-in-last-db', 'payment-in-live-list', 'newer-session',
      'stripe-pending', 'internal', 'suppression-unknown', 'quota-unknown', 'changed-at-seal',
      'no-cutover', 'authority-unknown',
    ]) {
      const f = await fromRouteAdapter(source, mode, core)
      assert.equal(f.result.sent, 0, mode)
      assert.equal(f.sent.length, 0, mode)
    }
  },
  'se a chave voltar a OFF, o marco mantém os legados em pausa após aceite incerto': async (core, source) => {
    const f = await fromRouteAdapter(source, 'ambiguous-transport', core)
    assert.equal(f.sent.length, 1)
    assert.equal(f.result.delivery_unknown, 1)
    for (const path of ['cron/send-recovery', ...LEGACY_ROUTES]) {
      const route = loadRoute(path)
      const guards = route.match(/if \(await checkoutReminderAuthority\(admin\) !== 'legacy'\) \{[\s\S]*?\}/g)
      // Extract the real gate up to the immediate transport call, with only a sentinel instead of fetch.
      const send = route.indexOf("const res = await fetch('https://api.resend.com/emails'")
      const index = route.lastIndexOf("if (await checkoutReminderAuthority(admin) !== 'legacy')", send)
      assert.equal(guards?.length, 2, path)
      assert.ok(index > 0 && send > index, path)
      const gate = route.slice(index, send)
      const run = runInNewContext('(async (admin) => {' + gate + 'return "would_send"})', {
        checkoutReminderAuthority,
        NextResponse: { json: x => x.reason },
      })
      assert.equal(await run({ from: authorityFixture('no-cutover') }), 'would_send', path)
      assert.equal(await run({ from: authorityFixture('ambiguous-transport') }), 'checkout_reminder_cutover', path)
      assert.equal(await run({ from: authorityFixture('authority-unknown') }), 'checkout_reminder_cutover', path)
    }
  },
  'rotas legadas têm a mesma chave e SQL limita conta e caixa': async core => {
    for (const route of LEGACY_ROUTES) {
      const source = loadRoute(route)
      assert.match(source, /if \(CHECKOUT_REMINDER_24H_ENABLED\) \{\s*return NextResponse.json\(\{ paused: true/)
    }
    const cron = loadRoute('cron/send-recovery')
    assert.ok(cron.indexOf('if (!isAuthorized(req))') < cron.indexOf('if (CHECKOUT_REMINDER_24H_ENABLED)'))
    assert.match(cron, /if \(CHECKOUT_REMINDER_24H_ENABLED\)[\s\S]*return NextResponse.json\(await runCheckoutReminderBatch/)
    assert.match(recordSource, /user_id uuid primary key,\s*mailbox_hash text not null unique/)
    assert.match(recordSource, /token=p_token\s+and sealed_at is null and lease_until>clock_timestamp\(\)/)
    assert.match(recordSource, /order by e\.created_at desc,e\.id desc limit 1/)
    assert.match(recordSource, /started\.created_at<=now\(\)-interval '24 hours'/)
    assert.match(recordSource, /from public.checkout_reminder_snapshot_2611\(p_user,p_session\) live/)
    assert.doesNotMatch(recordSource, /interval '48 hours'/)
    assert.doesNotMatch(recordSource, /stripe_customer_id is not null|nullif\(btrim\(p\.stripe_customer_id\),''\) is not null/)
    assert.match(recordSource, /revoke all on public\.checkout_reminder_2611 from public, anon, authenticated, service_role;\s*grant select on public\.checkout_reminder_2611 to service_role;/)
    assert.doesNotMatch(recordSource, /grant [a-z, ]*(insert|update|delete)[a-z, ]* on public\.checkout_reminder_2611/)
    assert.equal(recordSource.match(/checkout_reminder_(claim|seal)_2611\([^)]*\)\s*returns boolean\s*language plpgsql security definer set search_path = ''/g)?.length, 2)
  },
  'ON: as 5 rotas legadas pausam sempre, antes de qualquer leitura ou envio': async core => {
    assert.equal(core.CHECKOUT_REMINDER_24H_ENABLED, true)
    for (const path of LEGACY_ROUTES) {
      const route = loadRoute(path)
      const marker = 'if (CHECKOUT_REMINDER_24H_ENABLED) {'
      assert.equal(route.split(marker).length, 2, path)
      const at = route.indexOf(marker)
      const get = route.indexOf('export async function GET(')
      const body = route.indexOf('{', route.indexOf(')', get))
      let depth = 0
      for (const ch of route.slice(body, at)) depth += ch === '{' ? 1 : ch === '}' ? -1 : 0
      // Top level of the handler's try: nothing can skip it.
      assert.equal(depth, 2, path)
      assert.ok(at < route.indexOf('checkoutReminderAuthority(admin)'), path)
      assert.ok(at < route.indexOf("fetch('https://api.resend.com/emails'"), path)
      // Before the pause only the admin/cron check may run: no client, no table/RPC read, no network call.
      assert.ok(!/\b(?:adminClient|createAdminClient)\(|\.from\(|\.rpc\(|\bfetch\(/.test(route.slice(body, at)), path)
      const gate = route.slice(at, route.indexOf('\n    }\n', at) + 6)
      for (const mode of ['no-cutover', 'ambiguous-transport', 'authority-unknown']) {
        const run = runInNewContext('(async (admin) => {' + gate + 'return "would_continue"})', {
          CHECKOUT_REMINDER_24H_ENABLED: core.CHECKOUT_REMINDER_24H_ENABLED,
          checkoutReminderAuthority,
          NextResponse: { json: x => x },
        })
        const out = await run({ from: authorityFixture(mode) })
        assert.deepEqual({ ...out }, { paused: true, sent: 0, reason: 'checkout_reminder_24h_owns_checkout' }, path + ' ' + mode)
      }
    }
  },
  'ON: o cron das horas pares roda só o lote novo e nunca o legado': async core => {
    assert.equal(core.CHECKOUT_REMINDER_24H_ENABLED, true)
    const cron = loadRoute('cron/send-recovery')
    const marker = 'if (CHECKOUT_REMINDER_24H_ENABLED) {'
    assert.equal(cron.split(marker).length, 2)
    const at = cron.indexOf(marker)
    const body = cron.indexOf('{', cron.indexOf(')', cron.indexOf('export async function GET(')))
    let depth = 0
    for (const ch of cron.slice(body, at)) depth += ch === '{' ? 1 : ch === '}' ? -1 : 0
    assert.equal(depth, 1)
    assert.ok(cron.indexOf('if (!isAuthorized(req))') < at)
    const legacy = cron.indexOf("if (await checkoutReminderAuthority(admin) !== 'legacy')")
    assert.ok(at < legacy && at < cron.indexOf("fetch('https://api.resend.com/emails'"))
    const importer = "await import('@/lib/lifecycle/checkoutReminder2611Server')"
    const gate = cron.slice(at, legacy)
    assert.equal(gate.split(importer).length, 2)
    for (const mode of ['ok', 'no-cutover', 'authority-unknown']) {
      const calls = []
      const run = runInNewContext('(async (admin, RESEND_API_KEY) => {' + gate.split(importer).join('await loadServer()') + 'return "legacy_reached"})', {
        CHECKOUT_REMINDER_24H_ENABLED: core.CHECKOUT_REMINDER_24H_ENABLED,
        loadServer: async () => ({ runCheckoutReminderBatch: async (...args) => { calls.push(args); return { batch: mode } } }),
        NextResponse: { json: x => x },
      })
      const admin = { from: authorityFixture(mode) }
      assert.deepEqual({ ...await run(admin, 'synthetic-resend') }, { batch: mode }, mode)
      assert.equal(calls.length, 1, mode)
      assert.equal(calls[0][0], admin)
      assert.equal(calls[0][1], 'synthetic-resend')
    }
  },
  'ON sem marco não reivindica, não sela e não envia': async (core, source) => {
    for (const mode of ['no-cutover', 'authority-unknown']) {
      const f = await fromRouteAdapter(source, mode, core)
      assert.equal(f.result.paused, true, mode)
      assert.equal(f.result.sent, 0, mode)
      assert.equal(f.sent.length, 0, mode)
      assert.deepEqual(f.lookups, [], mode)
    }
    // Positive control: with the marker the same adapter claims and seals once.
    const ok = await fromRouteAdapter(source, 'ok', core)
    assert.equal(ok.lookups.filter(n => n === 'checkout_reminder_claim_2611').length, 1)
    assert.equal(ok.lookups.filter(n => n === 'checkout_reminder_seal_2611').length, 1)
  },
}

const core = compile(coreSource)
for (const [label, test] of Object.entries(cases)) {
  await test(core, serverSource)
  console.log('OK ' + label)
}

const mutants = [
  ['OFF', 'core', 'if (!enabled) return', 'if (false) return', 'OFF não toca portas'],
  ['limiar cedo', 'core', '>= CHECKOUT_REMINDER_DELAY', '>= CHECKOUT_REMINDER_DELAY - 60000', '59 min e um milissegundo antes são cedo'],
  ['limiar estrito', 'core', '>= CHECKOUT_REMINDER_DELAY', '> CHECKOUT_REMINDER_DELAY', '1 hora exata e plano/ciclo original'],
  ['teto antigo', 'core', '&& facts.identity', '&& now - facts.startedAt < 48 * 3600000 && facts.identity', 'núcleo sem teto de 48 horas (o teto mora no adaptador desde 0812)'],
  ['ciclo fixo', 'core', 'billing: facts.billing, intent_campaign', "billing: 'monthly', intent_campaign", '1 hora exata e plano/ciclo original'],
  ['consentimento desconhecido', 'core', "facts.consent === 'allowed'", "facts.consent !== 'blocked'", 'consentimento, pagamento, identidade e plano em falha fechada'],
  ['recheck ausente', 'core', 'const latest = await ports.read(candidate)', 'const latest = first', 'mudança no instante final veta envio'],
  ['sem selo', 'core', "if (!await ports.seal(latest, token)) return 'busy'", '', 'recupera lease anterior ao selo, nunca reusa aceitação incerta'],
  ['selo ou claim duplicado', 'core', "if (!token) return 'busy'", "if (!token) return await ports.send(first, makeReminderLetter(first)) ? 'sent' : 'busy'", 'concorrência por conta e caixa em ambas as ordens'],
  ['autoridade ainda legada', 'server', "await checkoutReminderAuthority(admin) !== 'reminder'", "false", 'adaptador veta compra tardia, Stripe incerta, reabertura ou supressão'],
  ['exige expiração Stripe', 'server', "(session.status !== 'expired' && session.status !== 'open')", "session.status !== 'expired'", 'adaptador aceita sessão aberta às 24 h e usa selo e leituras frescas'],
  ['Stripe paga durante consulta', 'server', "live.payment_status !== 'unpaid'\n    || (live.status !== 'open' && live.status !== 'expired')", "session.payment_status !== 'unpaid'", 'adaptador veta compra tardia, Stripe incerta, reabertura ou supressão'],
  ['ignora compra local tardia', 'server', 'const fresh = await readLocal(admin, candidate)', 'const fresh = local', 'adaptador veta compra tardia, Stripe incerta, reabertura ou supressão'],
  ['aceita Customer de outro perfil', 'server', '(profileCustomer !== null && profileCustomer !== customer)', 'false', 'adaptador usa o Customer da sessão quando o perfil não o guardou'],
  ['volta a exigir Customer no perfil', 'server', 'if (!customer || (profileCustomer', 'if (!profileCustomer || !customer || (profileCustomer', 'adaptador usa o Customer da sessão quando o perfil não o guardou'],
  ['canário volta a prender a fila', 'server', "  const now = Date.now()\n  const { data, error } = await windowCandidates(admin, now)", "  const now = Date.now()\n  if ((process.env.CHECKOUT_REMINDER_CANARY_USER ?? '').trim()) return logged({ paused: true, reason: 'reminder_canary_invalid', sent: 0 })\n  const { data, error } = await windowCandidates(admin, now)", 'canário aposentado: a variável da Vercel não restringe nem pausa a fila'],
  ['chave volta a OFF', 'core', 'export const CHECKOUT_REMINDER_24H_ENABLED = true', 'export const CHECKOUT_REMINDER_24H_ENABLED = false', 'ON: as 5 rotas legadas pausam sempre, antes de qualquer leitura ou envio'],
  ['chave OFF no cron', 'core', 'export const CHECKOUT_REMINDER_24H_ENABLED = true', 'export const CHECKOUT_REMINDER_24H_ENABLED = false', 'ON: o cron das horas pares roda só o lote novo e nunca o legado'],
  ['ON sem marco sela', 'server', "await checkoutReminderAuthority(admin) !== 'reminder'", "await checkoutReminderAuthority(admin) === 'unknown'", 'ON sem marco não reivindica, não sela e não envia'],
  ['ON sem marco, autoridade incerta sela', 'server', "await checkoutReminderAuthority(admin) !== 'reminder'", "await checkoutReminderAuthority(admin) === 'legacy'", 'ON sem marco não reivindica, não sela e não envia'],
  ['rota legada sem pausa', 'route:admin/send-checkout-rescue', "    if (CHECKOUT_REMINDER_24H_ENABLED) {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_24h_owns_checkout' })\n    }\n", '', 'ON: as 5 rotas legadas pausam sempre, antes de qualquer leitura ou envio'],
  ['pausa só para quem não é cron', 'route:admin/send-abandon-recovery', "      }\n    }\n    if (CHECKOUT_REMINDER_24H_ENABLED) {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_24h_owns_checkout' })\n    }\n", "      }\n      if (CHECKOUT_REMINDER_24H_ENABLED) {\n        return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_24h_owns_checkout' })\n      }\n    }\n", 'ON: as 5 rotas legadas pausam sempre, antes de qualquer leitura ou envio'],
  ['leitura antes da pausa', 'route:admin/send-checkout-rescue', '    if (CHECKOUT_REMINDER_24H_ENABLED) {', "    await supabase.from('profiles').select('id')\n    if (CHECKOUT_REMINDER_24H_ENABLED) {", 'ON: as 5 rotas legadas pausam sempre, antes de qualquer leitura ou envio'],
  ['rede antes da pausa', 'route:admin/send-card-declined', '    if (CHECKOUT_REMINDER_24H_ENABLED) {', "    await fetch('https://api.stripe.com/v1/customers')\n    if (CHECKOUT_REMINDER_24H_ENABLED) {", 'ON: as 5 rotas legadas pausam sempre, antes de qualquer leitura ou envio'],
  ['cron ignora a chave', 'route:cron/send-recovery', 'if (CHECKOUT_REMINDER_24H_ENABLED) {', 'if (false) {', 'ON: o cron das horas pares roda só o lote novo e nunca o legado'],
  ['ignora intent pendente Stripe', 'server', "!['requires_payment_method', 'canceled'].includes(pi.status)", "false", 'adaptador veta compra tardia, Stripe incerta, reabertura ou supressão'],
]
for (const [label, target, before, after, testName] of mutants) {
  const route = target.startsWith('route:') ? target.slice(6) : null
  const original = route ? loadRoute(route) : target === 'core' ? coreSource : serverSource
  assert.ok(original.includes(before), label)
  const changed = original.replace(before, () => after)
  assert.notEqual(changed, original, label)
  const subject = target === 'core' ? compile(changed) : core
  if (route) routeOverride[route] = changed
  try {
    await assert.rejects(
      () => cases[testName](subject, target === 'server' ? changed : serverSource),
      error => error?.code === 'ERR_ASSERTION',
      label,
    )
  } finally {
    if (route) delete routeOverride[route]
  }
  console.log('MUTANTE REPROVADO ' + label)
}
console.log(Object.keys(cases).length + ' grupos, ' + mutants.length + '/' + mutants.length + ' mutantes')

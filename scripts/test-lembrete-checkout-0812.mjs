// Guardião do lembrete de checkout depois do conserto de 08/12.
// Defeito: de 30/11 17:57 UTC a 08/12 o lote novo (cron /api/cron/send-recovery) ficou
// preso no canário CHECKOUT_REMINDER_CANARY_USER: considerava só uma conta, com checkout
// de 17/09, que nunca passou dos vetos. Os 6 remetentes antigos estavam pausados pelo
// marco, então ninguém que abandonou o checkout recebeu carta (livro com 0 linhas).
// O que este guardião segura:
//  1. o cron segue registrado no vercel.json e a chave segue ON;
//  2. a variável do canário não restringe nem pausa a fila;
//  3. a fila é a janela de aberturas entre 24 e 48 h, nunca antes do piso de 08/12;
//  4. checkout velho não recebe carta nem se a consulta da janela regredir (veto no read);
//  5. contas vetadas não tomam o lugar de quem pode receber;
//  6. cada rodada deixa uma linha no log da Vercel.
// Rodar: node scripts/test-lembrete-checkout-0812.mjs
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

const sources = {
  core: load('lib/lifecycle/checkoutReminder2611.ts'),
  server: load('lib/lifecycle/checkoutReminder2611Server.ts'),
  cron: load('app/api/cron/send-recovery/route.ts'),
  vercel: load('vercel.json'),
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

// One opening per account. `ok:false` = the snapshot vetoes it (paid, opted out...).
function opening(id, ageHours, extra = {}) {
  const n = String(id).padStart(12, '0')
  return {
    user_id: extra.guest ? null : '00000000-0000-4000-8000-' + n,
    created_at: new Date(extra.at ?? NOW - ageHours * hour).toISOString(),
    metadata: { stripe_session_id: 'cs_live_' + n },
    path: '/api/stripe/checkout', name: 'checkout_started', ok: extra.ok ?? true,
    mailbox: 'person' + id + '@example.invalid',
  }
}

async function runBatch(src, rows, options = {}) {
  const sent = []
  const logs = []
  const lookups = []
  const sealed = new Set()
  const filters = []
  const chain = {
    select: () => chain,
    eq: (c, v) => { filters.push(['eq', c, v]); return chain },
    is: () => chain,
    not: (c, op, v) => { filters.push(['not', c, op, v]); return chain },
    gte: (c, v) => { filters.push(['gte', c, v]); return chain },
    lte: (c, v) => { filters.push(['lte', c, v]); return chain },
    abortSignal: () => chain,
    order: () => chain,
    // Cutover marker read.
    maybeSingle: async () => ({ data: { id: 'synthetic-cutover' } }),
    limit: async () => {
      let out = rows
      if (!options.ignoreFilters) {
        for (const [kind, c, a, b] of filters) {
          if (kind === 'eq') out = out.filter(r => r[c] === a)
          if (kind === 'not' && a === 'is' && b === null) out = out.filter(r => r[c] !== null)
          if (kind === 'gte') out = out.filter(r => Date.parse(r[c]) >= Date.parse(a))
          if (kind === 'lte') out = out.filter(r => Date.parse(r[c]) <= Date.parse(a))
        }
      }
      out = [...out].sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at))
      return { data: out.map(({ user_id, created_at, metadata }) => ({ user_id, created_at, metadata })) }
    },
  }
  const byUser = id => rows.find(r => r.user_id === id)
  const admin = {
    from: name => { assert.equal(name, 'events'); filters.length = 0; return chain },
    rpc: async (name, p) => {
      lookups.push(name)
      if (name === 'checkout_reminder_snapshot_2611') {
        const r = byUser(p.p_user)
        if (!r || !r.ok || r.metadata.stripe_session_id !== p.p_session || Date.parse(r.created_at) > NOW - 1 * hour) return { data: [] }
        return { data: [{ mailbox: r.mailbox, customer_id: null, started_at: r.created_at, tier: 'starter', billing: 'monthly' }] }
      }
      if (name === 'checkout_reminder_claim_2611') return { data: !sealed.has(p.p_user) }
      if (name === 'checkout_reminder_seal_2611') { sealed.add(p.p_user); return { data: true } }
      throw new Error('Unexpected RPC ' + name)
    },
  }
  const sessionFor = id => {
    const r = rows.find(x => x.metadata.stripe_session_id === id)
    return {
      id, customer: 'cus_' + id.slice(-6), livemode: true, mode: 'subscription', status: 'expired',
      payment_status: 'unpaid', created: Date.parse(r.created_at) / 1000,
      metadata: { supabase_user_id: r.user_id, tier: 'starter', billing: 'monthly' },
    }
  }
  let lastRetrieved = null
  const page = data => ({ has_more: false, data })
  const stripe = {
    checkout: { sessions: {
      retrieve: async id => (lastRetrieved = sessionFor(id)),
      list: async () => page([lastRetrieved]),
    } },
    subscriptions: { list: async () => page([]) },
    paymentIntents: { list: async () => page([]) },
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
    '@/lib/serverEvents': { writeServerEvent: async () => true },
    '@/lib/lifecycle/suppression': { loadLifecycleSuppression: async () => ({ degraded: false, isSuppressed: () => false }) },
    './checkoutReminder2611': core,
    './checkoutReminderCutover2611': authority,
  }, {
    Date: class extends Date { static now() { return options.now ?? NOW } },
    console: { info: (...a) => logs.push(a.join(' ')), warn: () => {}, error: () => {}, log: () => {} },
    process: { env: {
      STRIPE_SECRET_KEY: 'synthetic', CHECKOUT_REMINDER_MAILBOX_KEY: 'k'.repeat(64),
      ...(options.canary ? { CHECKOUT_REMINDER_CANARY_USER: options.canary } : {}),
    } },
    fetch: async (url, req) => {
      sent.push(JSON.parse(req.body).to[0])
      return { ok: true, status: 200 }
    },
  })
  const result = await api.runCheckoutReminderBatch(admin, 'synthetic-resend')
  return { result, sent, logs, lookups, filters: [...filters] }
}

const cases = {
  'cron registrado no vercel.json e chave ON': src => {
    const crons = JSON.parse(src.vercel).crons
    const job = crons.find(c => c.path === '/api/cron/send-recovery')
    assert.ok(job, 'cron /api/cron/send-recovery ausente')
    // KINEO-LEMBRETE-1H-0912 — every hour, so the letter leaves ~1 h after the opening (a 24-hour window is checked ~23 times).
    assert.match(job.schedule, /^\d{1,2} \* \* \* \*$/)
    assert.match(src.core, /export const CHECKOUT_REMINDER_24H_ENABLED = true/)
    assert.match(src.cron, /if \(CHECKOUT_REMINDER_24H_ENABLED\) \{\s*const \{ runCheckoutReminderBatch \} = await import\('@\/lib\/lifecycle\/checkoutReminder2611Server'\)/)
  },
  'quem abriu entre 1 e 24 h recebe; antes de 1 h, depois de 24 h e convidado não': async src => {
    const rows = [
      opening(1, 0.5), opening(2, 2), opening(3, 23.5), opening(4, 25), opening(5, 10, { guest: true }),
    ]
    const f = await runBatch(src.server, rows)
    assert.deepEqual(f.sent.sort(), ['person2@example.invalid', 'person3@example.invalid'])
    assert.equal(f.result.sent, 2)
    // The query itself is bounded: the database never hands over the whole history.
    const bound = k => Date.parse(f.filters.find(([kind, c]) => kind === k && c === 'created_at')?.[2])
    assert.equal(bound('gte'), Math.max(NOW - 24 * hour, FLOOR))
    assert.equal(bound('lte'), NOW - 1 * hour)
    assert.ok(!f.lookups.includes('checkout_reminder_candidates_2611'), 'fila sem idade voltou')
  },
  'canário na Vercel não prende nem pausa a fila': async src => {
    for (const canary of ['00000000-0000-4000-8000-0000000000ff', 'not-a-uuid']) {
      const f = await runBatch(src.server, [opening(2, 2)], { canary })
      assert.deepEqual(f.sent, ['person2@example.invalid'], canary)
      assert.equal(f.result.paused, undefined, canary)
    }
    assert.doesNotMatch(src.server, /process.env.CHECKOUT_REMINDER_CANARY_USER/)
  },
  'sem envio retroativo: piso de 08/12 e teto de 24 h valem mesmo se a consulta regredir': async src => {
    // 30/11 to 08/12 abandoners (before the floor) and an August one.
    const old = [opening(10, 0, { at: FLOOR - 10 * hour }), opening(11, 0, { at: Date.parse('2026-12-01T12:00:00Z') }), opening(12, 24 * 120)]
    // KINEO-LEMBRETE-1H-0912: now = floor + 12 h. Without the floor, the 22-hour-old one would qualify.
    const early = await runBatch(src.server, [...old, opening(13, 0, { at: FLOOR + 2 * hour })], { now: FLOOR + 12 * hour })
    assert.deepEqual(early.sent, ['person13@example.invalid'])
    const from = early.filters.find(([k, c]) => k === 'gte' && c === 'created_at')
    assert.ok(from && Date.parse(from[2]) >= FLOOR, 'janela sem piso')
    // A regressed query that ignores the window must still not mail old openings.
    const regressed = await runBatch(src.server, [...old, opening(2, 2)], { ignoreFilters: true })
    assert.deepEqual(regressed.sent, ['person2@example.invalid'])
  },
  'seleção casa com o evento real de checkout': async src => {
    const f = await runBatch(src.server, [opening(2, 2)])
    const eq = f.filters.filter(([k]) => k === 'eq').map(([, c, v]) => c + '=' + v)
    assert.ok(eq.includes('name=checkout_started'))
    assert.ok(eq.includes('path=/api/stripe/checkout'))
    assert.equal(f.sent.length, 1)
  },
  'vetados não tomam a vaga de quem pode receber; no máximo 3 cartas por rodada': async src => {
    const rows = [opening(20, 20, { ok: false }), opening(21, 19, { ok: false }), opening(22, 18, { ok: false }), opening(23, 17, { ok: false }), opening(24, 10)]
    const f = await runBatch(src.server, rows)
    assert.deepEqual(f.sent, ['person24@example.invalid'])
    const many = await runBatch(src.server, [30, 31, 32, 33, 34].map((id, i) => opening(id, 2 + i)))
    assert.equal(many.sent.length, 3)
  },
  'cada rodada deixa uma linha no log da Vercel': async src => {
    const f = await runBatch(src.server, [opening(2, 2)])
    assert.equal(f.logs.length, 1)
    assert.match(f.logs[0], /^\[checkout-reminder\] \{.*"sent":1/)
    const empty = await runBatch(src.server, [])
    assert.match(empty.logs[0], /^\[checkout-reminder\] \{.*"window":0/)
  },
}

for (const [label, test] of Object.entries(cases)) {
  await test(sources)
  console.log('OK ' + label)
}

const mutants = [
  ['cron ausente', 'vercel', '"path": "/api/cron/send-recovery"', '"path": "/api/cron/send-recovery-off"', 'cron registrado no vercel.json e chave ON'],
  ['chave desligada', 'core', 'export const CHECKOUT_REMINDER_24H_ENABLED = true', 'export const CHECKOUT_REMINDER_24H_ENABLED = false', 'cron registrado no vercel.json e chave ON'],
  ['canário volta', 'server', "  const now = Date.now()\n  const { data, error } = await windowCandidates(admin, now)", "  const now = Date.now()\n  if ((process.env.CHECKOUT_REMINDER_CANARY_USER ?? '').trim()) return logged({ paused: true, reason: 'reminder_canary_invalid', sent: 0 })\n  const { data, error } = await windowCandidates(admin, now)", 'canário na Vercel não prende nem pausa a fila'],
  ['seleção nunca casa', 'server', ".eq('name', 'checkout_started')", ".eq('name', 'checkout_start')", 'quem abriu entre 1 e 24 h recebe; antes de 1 h, depois de 24 h e convidado não'],
  ['sem piso de 08/12', 'server', 'from: Math.max(now - CHECKOUT_REMINDER_MAX_AGE, CHECKOUT_REMINDER_OPENED_AFTER)', 'from: now - CHECKOUT_REMINDER_MAX_AGE', 'sem envio retroativo: piso de 08/12 e teto de 24 h valem mesmo se a consulta regredir'],
  ['envio retroativo em massa', 'server', '    if (!insideReminderWindow(Date.parse(fresh.started_at), Date.now())) return null\n', '', 'sem envio retroativo: piso de 08/12 e teto de 24 h valem mesmo se a consulta regredir'],
  ['sem teto de 24 h', 'server', '.gte(\'created_at\', new Date(from).toISOString())', '.gte(\'created_at\', new Date(0).toISOString())', 'quem abriu entre 1 e 24 h recebe; antes de 1 h, depois de 24 h e convidado não'],
  ['vetados tomam a vaga', 'server', 'result.checked >= CHECK_CAP', 'result.checked >= FAMILY_CAP', 'vetados não tomam a vaga de quem pode receber; no máximo 3 cartas por rodada'],
  ['sem teto de cartas', 'server', ' || result.sent + result.delivery_unknown >= FAMILY_CAP', '', 'vetados não tomam a vaga de quem pode receber; no máximo 3 cartas por rodada'],
  ['rodada muda', 'server', "  console.info('[checkout-reminder] ' + JSON.stringify(result))\n", '', 'cada rodada deixa uma linha no log da Vercel'],
]

for (const [label, target, before, after, testName] of mutants) {
  const original = sources[target]
  assert.ok(original.includes(before), label)
  const changed = original.replace(before, () => after)
  assert.notEqual(changed, original, label)
  await assert.rejects(
    async () => cases[testName]({ ...sources, [target]: changed }),
    error => error?.code === 'ERR_ASSERTION',
    label,
  )
  console.log('MUTANTE REPROVADO ' + label)
}
console.log(Object.keys(cases).length + ' grupos, ' + mutants.length + '/' + mutants.length + ' mutantes')

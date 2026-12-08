import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const NOW = Date.now()
const THREE_HOURS_AGO = new Date(NOW - 3 * 3600_000).toISOString()
const ONE_HOUR_AGO = new Date(NOW - 1 * 3600_000).toISOString()
const FUTURE_BAN = new Date(NOW + 48 * 3600_000).toISOString()
const PAST_BAN = new Date(NOW - 24 * 3600_000).toISOString()

function makeAuthAdmin() {
  return {
    admin: {
      async getUserById(id) {
        if (id === 'u-bot') return { data: { user: { id, banned_until: FUTURE_BAN } }, error: null }
        if (id === 'u-expired') return { data: { user: { id, banned_until: PAST_BAN } }, error: null }
        if (id === 'u-err') throw new Error('auth timeout')
        return { data: { user: { id, banned_until: null } }, error: null }
      },
    },
  }
}

const readAllMod = {
  readAll: async build => await build(),
}

// 1. loadLifecycleSuppression suppresses active banned_until and preserves valid / expired / transient error
const supLoader = createOfflineLoader({
  mocks: {
    '@/lib/supabase/readAll': readAllMod,
    '../supabase/readAll': readAllMod,
  },
})
const supMod = supLoader('lib/lifecycle/suppression.ts')
const emptyTableDb = {
  from() {
    const q = {
      select: () => q,
      in: () => q,
      eq: () => q,
      gte: () => q,
      not: () => q,
      order: () => q,
      then: resolve => Promise.resolve({ data: [], error: null, count: 0 }).then(resolve),
    }
    return q
  },
  auth: makeAuthAdmin(),
}

const supRes = await supMod.loadLifecycleSuppression(emptyTableDb, ['u-bot', 'u-real', 'u-expired', 'u-err'])
assert.equal(supRes.isSuppressed('u-bot'), true, 'banned account must be suppressed across lifecycle rules')
assert.equal(supRes.isSuppressed('u-real'), false, 'active account stays eligible')
assert.equal(supRes.isSuppressed('u-expired'), false, 'expired ban becomes eligible again')
assert.equal(supRes.isSuppressed('u-err'), false, 'transient auth error does not drop valid account')

// 2. Runtime test of send-activation-nudge: skips banned user, emails only active user
async function runActivationNudge(transforms = {}) {
  const sentEmails = []
  const fakeFetch = async (url, init) => {
    if (String(url) === 'https://api.resend.com/emails') {
      const payload = JSON.parse(init.body)
      sentEmails.push(...(Array.isArray(payload.to) ? payload.to : [payload.to]))
      return { ok: true, status: 200, text: async () => 'ok' }
    }
    throw new Error('Unexpected fetch URL: ' + url)
  }

  const PROFILES = [
    { id: 'u-bot', email: 'bot@gmail.com', video_credits: 40, plan: 'free', email_opted_out: false, created_at: THREE_HOURS_AGO },
    { id: 'u-real', email: 'real@gmail.com', video_credits: 40, plan: 'free', email_opted_out: false, created_at: THREE_HOURS_AGO },
  ]
  const admin = {
    from(table) {
      const filters = []
      let head = false
      const q = {
        select: (_c, opts) => { if (opts?.head) head = true; return q },
        is: (col, val) => { filters.push(r => (r[col] ?? null) === val); return q },
        eq: (col, val) => { filters.push(r => r[col] === val); return q },
        neq: (col, val) => { filters.push(r => r[col] !== val); return q },
        gt: (col, val) => { filters.push(r => r[col] > val); return q },
        gte: () => q,
        lte: () => q,
        in: (col, vals) => { filters.push(r => vals.includes(r[col])); return q },
        not: () => q,
        order: () => q,
        limit: () => q,
        maybeSingle: async () => {
          if (table === 'profiles') return { data: { signup_utm_campaign: null }, error: null }
          return { data: null, error: null }
        },
        update: () => ({ eq: () => Promise.resolve({ data: null, error: null }) }),
        insert: () => Promise.resolve({ data: null, error: null }),
        then: resolve => {
          if (head) return Promise.resolve({ data: null, error: null, count: 0 }).then(resolve)
          let rows = []
          if (table === 'profiles') rows = PROFILES.filter(r => filters.every(f => f(r)))
          return Promise.resolve({ data: rows, error: null }).then(resolve)
        },
      }
      return q
    },
    auth: makeAuthAdmin(),
  }

  const loader = createOfflineLoader({
    env: {
      CRON_SECRET: 'cron-secret',
      RESEND_API_KEY: 're_test',
      KINEO_LIFECYCLE_EMAILS_ENABLED: 'true',
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'svc-secret',
    },
    globals: {
      fetch: fakeFetch,
      setTimeout: fn => { fn(); return 0 },
    },
    mocks: {
      'next/server': { NextResponse: { json: (body, o = {}) => ({ status: o.status ?? 200, body }) } },
      '@supabase/supabase-js': { createClient: () => admin },
      '@/lib/supabase/readAll': readAllMod,
      '../supabase/readAll': readAllMod,
      '@/lib/lifecycle/freshFetch': { freshFetch: fakeFetch },
      '@/lib/viralTopics': { getViralNowTopics: async () => [{ title: 'Topic 1' }, { title: 'Topic 2' }, { title: 'Topic 3' }] },
      '@/lib/serverEvents': { writeServerEvent: async () => true },
      '@/lib/internalAccounts': { isInternalEmail: () => false },
    },
    source: (rel, src) => (transforms[rel] ? transforms[rel](src) : src),
  })

  const route = loader('app/api/cron/send-activation-nudge/route.ts')
  const res = await route.GET({
    headers: { get: k => (k.toLowerCase() === 'authorization' ? 'Bearer cron-secret' : null) },
    nextUrl: { searchParams: new URLSearchParams() },
  })
  return { res, sentEmails }
}

const nudgeOk = await runActivationNudge()
assert.equal(nudgeOk.res.status, 200)
assert.deepEqual(nudgeOk.sentEmails, ['real@gmail.com'], 'send-activation-nudge must skip banned user and email only active user')

// 3. Runtime test of non-suppression cron: send-blackout-winback
async function runBlackoutWinback(transforms = {}) {
  const sentEmails = []
  const fakeFetch = async (url, init) => {
    if (String(url) === 'https://api.resend.com/emails') {
      const payload = JSON.parse(init.body)
      sentEmails.push(...(Array.isArray(payload.to) ? payload.to : [payload.to]))
      return { ok: true, status: 200, text: async () => 'ok' }
    }
    throw new Error('Unexpected fetch URL: ' + url)
  }

  const admin = {
    from(table) {
      let head = false
      let nameFilter = null
      const q = {
        select: (_c, opts) => { if (opts?.head) head = true; return q },
        eq: (c, v) => { if (c === 'name') nameFilter = v; return q },
        in: (c, vs) => { if (Array.isArray(vs) && vs.includes('openai_hang')) nameFilter = 'markers'; return q },
        gte: () => q,
        lte: () => q,
        gt: () => q,
        order: () => q,
        limit: () => q,
        insert: () => Promise.resolve({ data: null, error: null }),
        then: resolve => {
          if (table === 'videos' && head) return Promise.resolve({ count: 1, error: null }).then(resolve)
          if (table === 'videos') return Promise.resolve({ data: [{ created_at: THREE_HOURS_AGO }], error: null }).then(resolve)
          if (table === 'events' && nameFilter === 'markers') return Promise.resolve({ data: [{ created_at: ONE_HOUR_AGO }], error: null }).then(resolve)
          if (table === 'events' && nameFilter === 'generation_stage_error') {
            return Promise.resolve({ data: [{ user_id: 'u-bot', metadata: {} }, { user_id: 'u-real', metadata: {} }], error: null }).then(resolve)
          }
          if (table === 'profiles') {
            return Promise.resolve({ data: [{ id: 'u-bot', email: 'bot@gmail.com' }, { id: 'u-real', email: 'real@gmail.com' }], error: null }).then(resolve)
          }
          return Promise.resolve({ data: [], error: null }).then(resolve)
        },
      }
      return q
    },
    auth: makeAuthAdmin(),
  }

  const loader = createOfflineLoader({
    env: {
      CRON_SECRET: 'cron-secret',
      RESEND_API_KEY: 're_test',
      KINEO_LIFECYCLE_EMAILS_ENABLED: 'true',
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'svc-secret',
    },
    globals: {
      fetch: fakeFetch,
      setTimeout: fn => { fn(); return 0 },
    },
    mocks: {
      'next/server': { NextResponse: { json: (body, o = {}) => ({ status: o.status ?? 200, body }) } },
      '@supabase/supabase-js': { createClient: () => admin },
      '@/lib/supabase/readAll': readAllMod,
      '@/lib/lifecycle/freshFetch': { freshFetch: fakeFetch },
    },
    source: (rel, src) => (transforms[rel] ? transforms[rel](src) : src),
  })

  const route = loader('app/api/cron/send-blackout-winback/route.ts')
  const res = await route.GET({ headers: { get: k => (k.toLowerCase() === 'authorization' ? 'Bearer cron-secret' : null) } })
  return { res, sentEmails }
}

const bwOk = await runBlackoutWinback()
assert.equal(bwOk.res.status, 200)
assert.deepEqual(bwOk.sentEmails, ['real@gmail.com'], 'send-blackout-winback must skip banned user')

// 4. Verify every cron route that posts to Resend calls loadLifecycleSuppression or readBlockedUserIds
const cronDir = 'app/api/cron'
for (const entry of fs.readdirSync(cronDir)) {
  const file = `${cronDir}/${entry}/route.ts`
  if (!fs.existsSync(file)) continue
  const src = fs.readFileSync(file, 'utf8')
  if (!src.includes('api.resend.com/emails')) continue
  assert.ok(
    src.includes('loadLifecycleSuppression') || src.includes('readBlockedUserIds'),
    `${file} sends email via Resend without loadLifecycleSuppression or readBlockedUserIds`,
  )
}

// 5. Lethal mutants must be caught
const m1 = await runActivationNudge({
  'lib/lifecycle/suppression.ts': s => s.replace('if ((lastEmailAt.get(id) ?? 0) > cutoff || blockedUsers.has(id)) suppressed.add(id)', 'if ((lastEmailAt.get(id) ?? 0) > cutoff) suppressed.add(id)'),
})
assert.ok(m1.sentEmails.includes('bot@gmail.com'), 'M1-suppression-ignores-ban must allow bot email so test catches it')
console.log('  mutant killed: M1-suppression-ignores-ban')

const m2 = await runActivationNudge({
  'lib/admin/filmNotesRead.ts': s => s.replace('return Number.isNaN(parsed) || parsed > now', 'return false'),
})
assert.ok(m2.sentEmails.includes('bot@gmail.com'), 'M2-isUserBannedUntil-false must allow bot email so test catches it')
console.log('  mutant killed: M2-isUserBannedUntil-false')

const m3 = await runBlackoutWinback({
  'app/api/cron/send-blackout-winback/route.ts': s => s.replace('if (blockedUsers.has(p.id)) {', 'if (false) {'),
})
assert.ok(m3.sentEmails.includes('bot@gmail.com'), 'M3-blackout-winback-ignores-ban must allow bot email so test catches it')
console.log('  mutant killed: M3-blackout-winback-ignores-ban')

console.log('ok: regua de ativacao e crons de e-mail pulam contas com banned_until no futuro (3/3 mutantes mortos)')

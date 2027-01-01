import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const user = 'owner', film = '10000000-0000-4000-8000-000000000001', video = '20000000-0000-4000-8000-000000000001'
const source = { width: 720, height: 1280, duration: 15, frame_rate: 24, elements: [
  { type: 'video', source: 'https://v.fal.media/shot.mp4' },
  { type: 'text', track: 9, text: 'usekineo.com/free' }, { type: 'text', text: 'private caption' },
] }
const now = Date.parse('2027-01-01T21:00Z')
function fixture({ fail = '', off = false } = {}) {
  const events = [], files = new Set(), tasks = [], calls = [], alerts = []
  const tables = { events, videos: [{ id: video, render_id: film, user_id: user }], profiles: [{ id: user, plan: 'free' }] }
  const db = {
    storage: {
      createBucket: async (_, opts) => { assert.equal(opts.public, false); return {} },
      from: name => ({
        list: async (dir, o) => ({ data: files.has(name + '/' + dir + '/' + o.search) ? [{ name: o.search }] : [] }),
        upload: async path => { files.add(name + '/' + path); return {} },
        createSignedUrl: async path => ({ data: { signedUrl: 'https://private.invalid/' + name + '/' + path } }),
      }),
    },
    from(name) {
      const filters = []
      let changes, desc, offset = 0, limit = Infinity
      const rows = tables[name]
      const read = () => {
        const list = rows.filter(row => filters.every(test => test(row)))
        if (desc) list.reverse()
        if (changes) for (const row of list) Object.assign(row, changes)
        return structuredClone(list.slice(offset, offset + limit))
      }
      const value = (r,k) => k.startsWith('metadata->>') ? String(r.metadata[k.slice(11)]) : r[k]
      return {
        select() { return this }, order(_, opts) { desc = opts?.ascending === false; return this },
        limit(n) { limit = n; return this }, range(i,j) { offset = i; limit = j-i+1; return this },
        eq(k,v) { filters.push(r => value(r,k) === v); return this },
        is(k,v) { filters.push(r => value(r,k) === String(v)); return this },
        in(k,vs) { filters.push(r => vs.includes(value(r,k))); return this },
        gte(k,v) { filters.push(r => r[k] >= v); return this }, lt(k,v) { filters.push(r => r[k] < v); return this },
        lte(k,v) { filters.push(r => r[k] <= v); return this },
        update(row) { changes = row; return this },
        async insert(row) {
          if (row.id && rows.some(r => r.id === row.id)) return { error: { code: '23505' } }
          rows.push({ created_at: new Date(now + 1).toISOString(), ...structuredClone(row) })
          return {}
        },
        upsert(row) { return this.insert(row) },
        async maybeSingle() { return { data: read()[0] ?? null } },
        then(resolve) { resolve({ data: read() }) },
      }
    },
  }
  const load = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://db.invalid', SUPABASE_SERVICE_ROLE_KEY: 'test', RESEND_API_KEY: 'offline' },
    source: (file, s) => off && file === 'lib/copiaLimpa0712.ts' ? s.replace("'off' | 'on' = 'on'", "'off' | 'on' = 'off'") : s,
    globals: { Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now + 36000000])) } },
      setTimeout, clearTimeout, AbortSignal, fetch: async (url, opt) => {
      if (url.includes('resend.com')) alerts.push(JSON.parse(opt.body).subject)
      return new Response('file')
    } },
    mocks: {
      'next/server': { NextResponse: Response },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: user } } }) } }) },
      '@supabase/supabase-js': { createClient: () => db },
      '@/lib/posResposta': { depoisDaResposta: (_, task) => { tasks.push(task); return true } },
      '@/lib/serverEvents': { writeServerEvent: async e => {
        await db.from('events').insert({ name: e.name, metadata: e.metadata, user_id: e.userId, session_id: e.sessionId })
        return true
      } },
      '@/lib/compose': {
        async submitCreatomateRender(s) {
          calls.push(s)
          if (calls.length === 2 && fail === 'rejected') throw Object.assign(Error(), { ambiguous: false })
          if (calls.length === 2 && fail === 'unknown') throw Object.assign(Error(), { ambiguous: true })
          return film.slice(0,-1) + calls.length
        },
        async pollCreatomateRender(id) {
          return { status: fail === 'terminal' && id.endsWith('2') ? 'failed' : 'succeeded', url: 'https://cdn.invalid/file' }
        },
      },
    },
  })
  const server = load('lib/copiaLimpa0712Server.ts')
  const api = load('lib/filaLimpa0101.ts')
  const pure = load('lib/copiaLimpa0712.ts')
  const compose = async () => {
    calls.push(source)
    await server.pedirCopiaLimpaNoCompose({ userId: user, renderMarcado: film, watermark: true, source })
    await drain()
  }
  const pay = (id = 'session') => server.registrarReciboPago0712({ id, metadata: {
    supabase_user_id: user, ...pure.metadadosDoCheckout0712('test', user, video, film),
  } })
  const get = (id = 'session', who = user) => server.entregarPorSessao0712({ admin: db, userId: who, stripeSessionId: id })
  async function drain() { while (tasks.length) await tasks.shift()() }
  return { load, db, server, api, compose, pay, get, drain, events, files, calls, alerts, profile: tables.profiles[0] }
}

const w = fixture()
await w.compose()
assert.equal(w.calls.length, 1)
assert.equal(w.files.size, 1)
assert.equal((await w.get()).resultado, 'aguardando_pagamento')
assert.equal((await w.server.estadoDoFilme0712({ admin: w.db, userId: user, videoId: video })).status, 'reexport')
await Promise.all([w.pay(), w.pay('repeat')])
await Promise.all([w.drain(), w.get(), w.get('repeat'), w.api.resumeCopies(w.db)])
assert.equal((await w.get()).resultado, 'pronta')
assert.equal((await w.get('repeat')).videoId, video)
assert.equal((await w.get('session','other')).resultado, 'aguardando_pagamento')
assert.equal(w.calls.length, 2)
assert.equal(w.calls[1].elements.length, 2)
assert.match(w.calls[1].elements[0].source, /private.invalid/)
assert.equal(w.calls[1].elements[1].text, 'private caption')
const direct = fixture()
await direct.compose()
const ask = () => direct.load('app/api/compose/copia-limpa/route.ts').POST({ json: async () => ({ render_id: film }) })
assert.equal((await ask()).status, 402)
assert.equal(direct.calls.length, 1)
direct.profile.has_paid = true
await Promise.all([ask(), ask()])
assert.equal((await ask()).status, 200)
assert.equal(direct.calls.length, 2)
const gift = fixture()
await gift.compose()
await gift.load('lib/fonteLimpa0101.ts').transferSource(gift.db, user, film, 'other', video)
assert.equal(gift.calls.length, 1)
assert.equal((await gift.api.prepareCopy(gift.db, 'other', video)).status, 'guardada')
assert.equal(gift.calls.length, 2)
for (const fail of ['terminal','rejected','unknown']) {
  const t = fixture({ fail })
  await t.compose()
  await t.pay()
  await t.api.resumeCopies(t.db)
  await t.api.resumeCopies(t.db)
  assert.ok(t.events.some(e => e.name === 'copia_limpa_falha_0101'))
  assert.equal(t.calls.length, fail === 'unknown' ? 2 : 3)
  if (fail !== 'unknown') assert.equal((await t.get()).resultado, 'pronta')
}
const old = fixture({ off: true })
await old.compose()
assert.equal(old.calls.length, 2)
await old.server.guardarCopiaLimpa0712(old.db, user, film, 0)
const reuse = fixture()
reuse.events.push(...old.events)
for (const path of old.files) reuse.files.add(path)
await reuse.pay()
await reuse.drain()
assert.equal((await reuse.get()).resultado, 'pronta')
assert.equal(reuse.calls.length, 0)
console.log('OK · free, duplicate receipt, reload, closed tab, retry, uncertain acknowledgement, rollback and stored copy')

const m = fixture(), meter = m.load('lib/creatomateUsage0101.ts'), quota = m.load('lib/creatomateQuota.ts')
const at = n => new Date(now + n * 3600000)
assert.equal((await quota.readQuota(m.db, at(0))).estimatedCredits, 7500)
await quota.checkCreatomateQuota(m.db, at(1))
await meter.acceptedRender('marked', source, {})
await meter.acceptedRender('marked', source, {})
await meter.acceptedRender('clean', w.calls[1], { width: 1080, height: 1920, frame_rate: 30, duration: 16.5 })
const logged = m.events.filter(e => e.name === 'creatomate_accepted_0101')
assert.equal(logged.length, 2)
assert.ok(!JSON.stringify(logged).includes('private'))
assert.equal((await quota.readQuota(m.db, at(2))).estimatedCredits, 7500 + 720*1280*24*15/1e8 + 1080*1920*30*16.5/1e8)
const house = m.load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const threshold = fixture()
const gate = threshold.load('lib/creatomateUsage0101.ts')
await gate.acceptedRender('at-limit', { width: 1000, height: 1000, frame_rate: 25, duration: 6000 }, {})
assert.equal(await gate.pauseTest({ email: house }), false)
await gate.acceptedRender('over-limit', source, {})
assert.equal(await gate.pauseTest({ email: house }), true)
assert.equal(await gate.pauseTest({ email: 'customer@example.invalid' }), false)
for (const n of [1,2,3,4]) {
  await meter.acceptedRender('batch'+n,{ width: 1000, height: 1000, frame_rate: 25, duration: 2000 },{})
  await quota.checkCreatomateQuota(m.db, at(2+n))
}
assert.deepEqual(m.events.filter(e => e.name === 'creatomate_quota_alert').map(e => e.metadata.threshold), [70,80,95])
assert.equal(m.alerts.length, 3)
assert.equal((await quota.readQuota(m.db, new Date('2027-01-10T00:00Z'))).estimatedCredits, 0)
assert.equal(await meter.pauseTest({ email: 'test-person@example.invalid' }), false)
assert.equal(await meter.pauseTest({ email: house }), true)
const code = readFileSync('lib/compose.ts','utf8')
let sent = 0
const submit = createOfflineLoader({
  source: () => [
    code.slice(code.indexOf('export class CreatomateSubmitError'),code.indexOf('\n}',code.indexOf('export class CreatomateSubmitError'))+2),
    'const withSnapshotRequest = s => s, CREATOMATE_BASE = "https://local.invalid"',
    code.slice(code.indexOf('export async function submitCreatomateRender'), code.indexOf('export async function pollCreatomateRender')),
  ].join('\n'),
  env: { CREATOMATE_API_KEY: 'offline' },
  globals: { fetch: async () => { sent++; return Response.json([{ id: film }]) } },
  mocks: { '@/lib/creatomateUsage0101': meter },
})('lib/compose.ts').submitCreatomateRender
await assert.rejects(submit(source, undefined, { email: house }), /paused/)
assert.equal(sent, 0)
assert.equal(await submit(source, undefined, { email: 'test-person@example.invalid' }), film)
assert.equal(sent, 1)
assert.equal(m.events.filter(e => e.name === 'creatomate_accepted_0101' && e.session_id === film).length, 1)
await meter.acceptedRender('short', { ...source, duration: null }, {})
assert.equal((await quota.readQuota(m.db, at(10))).incomplete, 1)
await meter.completeDuration('short', 5.5)
assert.equal((await quota.readQuota(m.db, at(10))).incomplete, 0)
console.log('OK · dimensions, dedupe, rollover, alarms and customer exemption')

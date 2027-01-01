import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

import { execFileSync } from 'node:child_process'
import { banco } from './test-support/aviso-da-stripe-2612.mjs'
import { rpcDaRegra } from './test-support/regra-no-banco-2612.mjs'

const hook = 'app/api/stripe/webhook/route.ts'
assert.ok(readFileSync(hook).equals(execFileSync('git',['show','origin/main:' + hook])), 'Webhook bytes differ from origin/main')

const user = '30000000-0000-4000-8000-000000000001', film = '10000000-0000-4000-8000-000000000001', video = '20000000-0000-4000-8000-000000000001'
const source = { width: 720, height: 1280, duration: 15, frame_rate: 24, elements: [
  { type: 'video', source: 'https://v.fal.media/shot.mp4' },
  { type: 'text', track: 9, text: 'usekineo.com/free' }, { type: 'text', text: 'private caption' },
] }
const now = Date.parse('2027-01-01T21:00Z')
function fixture({ fail = '', off = false, onMeter = () => {}, stripe, timers = {} } = {}) {
  let clock = now + 3600000, downloads = 0, queries = 0, n = 0
  const notifications = [], mail = []
  const events = [], files = new Set(), tasks = [], calls = [], alerts = []
  const tables = { events, videos: [{ id: video, render_id: film, user_id: user, created_at:new Date(clock).toISOString() }], profiles: [{ id: user, plan: 'free' }] }
  const db = {
    storage: {
      createBucket: async (name, opts) => { assert.notEqual(name, 'fontes-limpas'); assert.equal(opts.public, false); return {} },
      from: name => ({
        list: async (dir, o) => ({ data: files.has(name + '/' + dir + '/' + o.search) ? [{ name: o.search }] : [] }),
        upload: async path => { files.add(name + '/' + path); return {} },
        createSignedUrl: async path => ({ data: { signedUrl: 'https://private.invalid/' + name + '/' + path } }),
      }),
    },
    from(name) {
      queries++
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
        is(k,v) { filters.push(r => value(r,k) === String(v) || (v === null && value(r,k) === 'undefined')); return this },
        in(k,vs) { filters.push(r => vs.includes(value(r,k))); return this },
        gte(k,v) { filters.push(r => r[k] >= v); return this }, lt(k,v) { filters.push(r => r[k] < v); return this },
        lte(k,v) { filters.push(r => value(r,k) <= v); return this },
        update(row) { changes = row; return this },
        async insert(row) {
          if (fail === 'queue' && row.name === 'copia_limpa_fila_0101' && n++ === 0) return { error: { code: 'busy' } }
          if (row.id && rows.some(r => r.id === row.id)) return { error: { code: '23505' } }
          rows.push({ created_at: new Date(clock).toISOString(), ...structuredClone(row) })
          return {}
        },
        upsert(row) {
          if (row.name === 'creatomate_accepted_0101' && row.session_id === film) {
            return { abortSignal: async signal => {
              onMeter(signal)
              if (fail === 'meter') return { error: { code:'timeout' } }
              return this.insert(row)
            }, then: (resolve) => this.insert(row).then(resolve) }
          }
          const promise = this.insert(row).then(r => r.error?.code === '23505' ? {} : r)
          promise.abortSignal = signal => { assert.ok(signal); return promise }
          return promise
        },
        async maybeSingle() { return { data: read()[0] ?? null } },
        then(resolve) { resolve({ data: read() }) },
      }
    },
  }
  const load = createOfflineLoader({
    env: { STRIPE_SECRET_KEY: stripe ? 'offline' : '', NEXT_PUBLIC_SUPABASE_URL: 'https://db.invalid', SUPABASE_SERVICE_ROLE_KEY: 'test', RESEND_API_KEY: 'offline', CREATOMATE_API_KEY: 'offline' },
    source: (file, s) => off && file === 'lib/copiaLimpa0712.ts' ? s.replace("'off' | 'on' = 'on'", "'off' | 'on' = 'off'") : s,
    globals: { Date: class extends Date { static now() { return clock } constructor(...a) { super(...(a.length ? a : [clock])) } },
      setTimeout, clearTimeout, ...timers, AbortSignal: {timeout: ms => ({ms})}, fetch: async (url, opt) => {
      if (url.includes('fal.media')) { downloads++; if (fail === 'archive') throw Error('unavailable') }
      if (url.includes('resend.com')) { mail.push(JSON.parse(opt.body)); alerts.push(JSON.parse(opt.body).subject) }
      if (url.includes('api.creatomate.com')) return Response.json({ id: film, ...source })
      return new Response('file')
    } },
    mocks: {
      '@/lib/stripe': {stripe},
      '@/lib/founderAlert': { alertFounderOnce: async input => notifications.push(input) },
      'next/server': { NextResponse: { json: Response.json, redirect: url => Response.redirect(url) } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: user } } }) } }) },
      '@supabase/supabase-js': { createClient: () => db },
      '@/lib/posResposta': { depoisDaResposta: (_, task) => { tasks.push(task); return true } },
      '@/lib/serverEvents': { writeServerEvent: async e => {
        if (fail === 'receipt' && e.name === 'copia_limpa_0712_recibo' && n++ === 0) return false
        await db.from('events').insert({ name: e.name, metadata: e.metadata, user_id: e.userId, session_id: e.sessionId })
        return true
      } },
      '@/lib/compose': {
        async submitCreatomateRender(s) {
          calls.push(s)
          if (fail === 'three' && calls.length <= 4) throw Object.assign(Error(), { ambiguous: false })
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
  return { tables, tick: ms => { clock += ms }, downloads: () => downloads, queries: () => queries, notifications, mail, tasks, load, db, server, api, compose, pay, get, drain, events, files, calls, alerts, profile: tables.profiles[0] }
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
  if (fail === 'unknown') {
    t.tick(179999)
    await t.api.resumeCopies(t.db)
    assert.equal(t.calls.length, 2)
    t.tick(1)
    await t.api.resumeCopies(t.db)
    assert.equal(t.calls.length, 3)
  }
  assert.equal((await t.get()).resultado, 'pronta')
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

let elapsed = 0
const m = fixture({onMeter(signal) { elapsed += signal.ms }}), meter = m.load('lib/creatomateUsage0101.ts'), quota = m.load('lib/creatomateQuota.ts')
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
const reads = m.queries()
assert.equal(await meter.pauseTest({ email: 'test-person@example.invalid' }), false)
assert.equal(await meter.pauseTest({ userId: user }), false)
assert.equal(m.queries(), reads)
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
assert.equal(elapsed, 0)
await new Promise(r => setImmediate(r))
assert.equal(m.events.filter(e => e.name === 'creatomate_accepted_0101' && e.session_id === film).length, 0)
await m.drain()
assert.equal(elapsed, 2000)
assert.equal(m.events.filter(e => e.name === 'creatomate_accepted_0101' && e.session_id === film).length, 1)
await meter.acceptedRender('short', { ...source, duration: null }, {})
assert.equal((await quota.readQuota(m.db, at(10))).incomplete, 1)
await meter.completeDuration('short', 5.5)
assert.equal((await quota.readQuota(m.db, at(10))).incomplete, 0)
console.log('OK · dimensions, dedupe, rollover, alarms and customer exemption')

for (const wait of [61000, 1800000]) {
  const t = fixture({ fail:'archive' })
  await t.compose()
  const offer = () => t.server.estadoDoFilme0712({ admin: t.db, userId:user, videoId:video })
  assert.equal((await offer()).checkout_ready, false)
  assert.equal((await t.server.vincularCheckout0712({ userId:user, videoId:video })).ok, false)
  for (let n = 0; n < 5; n++) {
    t.tick(wait)
    await Promise.all([t.api.resumeCopies(t.db), t.api.resumeCopies(t.db)])
    await t.drain()
  }
  assert.equal(t.downloads(), wait === 61000 ? 3 : 1)
  assert.equal((await offer()).status, 'stored')
  await t.pay()
  assert.equal((await t.get()).resultado, 'pronta')
  assert.equal(t.calls.length, 2)
}
const broken = fixture()
await broken.compose()
broken.events.find(r => r.name === 'copia_limpa_fonte_0101').metadata.signature = 'lost'
await broken.pay()
await broken.drain()
assert.equal((await broken.get()).resultado, 'pronta')
for (const fail of ['receipt','queue']) {
  let reads = 0
  const stripe = {
    webhooks: { constructEvent: body => JSON.parse(body) },
    subscriptions: { retrieve: async () => ({ id:'sub_1',status:'active',customer:'cus_1',metadata:session.metadata }) },
    events: { list: async (query,options) => {
      reads++
      assert.equal(options.maxNetworkRetries,0)
      assert.ok(options.timeout <= 20000)
      return {data:[event],has_more:false}
    } },
  }
  const t = fixture({fail,stripe})
  await t.compose()
  const session = {id:'session',mode:'subscription',payment_status:'paid',customer:'cus_1',subscription:'sub_1',
    currency:'usd',amount_total:900,amount_subtotal:900,metadata:{tier:'starter',supabase_user_id:user,
    ...t.load('lib/copiaLimpa0712.ts').metadadosDoCheckout0712('test',user,video,film)}}
  const event = {id:'evt_1',type:'checkout.session.completed',created:Math.floor(now/1000),data:{object:session}}
  Object.assign(t.profile,{email:'buyer@example.invalid',has_paid:false,is_pro:false,credit_rule:null,video_credits:0,stripe_customer_id:'cus_1',stripe_subscription_id:null})
  t.tables.stripe_events=[]
  const db = banco(t.tables)
  db.rpc = rpcDaRegra(()=>t.tables.profiles,()=>t.events,()=>t.tables.stripe_events)
  const load = createOfflineLoader({
    env:{NEXT_PUBLIC_SUPABASE_URL:'https://db.invalid',SUPABASE_SERVICE_ROLE_KEY:'test',STRIPE_WEBHOOK_SECRET:'offline'},
    globals:{setTimeout,clearTimeout,Response,console:{log(){},warn(){},error:console.error}},
    mocks:{'@/lib/stripe':{stripe},'next/server':{NextResponse:Response},'@supabase/supabase-js':{createClient:()=>db},
      '@/lib/copiaLimpa0712Server':t.server},
  })
  const response = await load(hook).POST({text:async()=>JSON.stringify(event),headers:{get:()=> 'signed'}})
  assert.equal(response.status,200)
  assert.equal(t.profile.plan,'starter')
  assert.equal(t.profile.has_paid,true)
  const credits = load('lib/checkoutPricing.ts').TIER_CREDITS.starter
  assert.equal(t.profile.video_credits,credits)
  const count = name => t.events.filter(r=>r.name===name).length
  assert.equal(count('copia_limpa_0712_recibo'),fail==='receipt'?0:1)
  assert.equal(count('copia_limpa_fila_0101'),0)
  await Promise.all([t.api.resumeCopies(t.db),t.api.resumeCopies(t.db)])
  await t.drain()
  assert.equal(reads,1)
  assert.equal(count('copia_limpa_0712_recibo'),1)
  assert.equal(count('copia_limpa_fila_0101'),1)
  t.tick(299999)
  await t.api.resumeCopies(t.db)
  assert.equal(reads,1)
  t.tick(1)
  await t.api.resumeCopies(t.db)
  assert.equal(reads,2)
  assert.equal(t.profile.video_credits,credits)
  assert.equal(count('copia_limpa_0712_recibo'),1)
  assert.equal(count('copia_limpa_fila_0101'),1)
  assert.equal(t.calls.length,2)
  assert.equal((await t.get()).resultado,'pronta')
}
let release, deadline, timeoutMs, tries = 0
const stalled = fixture({
  stripe: {events:{list:async () => {
    tries++
    if (tries === 1) return new Promise(resolve => { release = resolve })
    if (tries === 2) throw Error('offline')
    return {data:[]}
  }}},
  timers:{setTimeout(fn,n){deadline=fn;timeoutMs=n;return 1},clearTimeout(){}},
})
await stalled.compose()
await stalled.pay()
const round = stalled.api.resumeCopies(stalled.db)
await new Promise(resolve => setImmediate(resolve))
assert.equal(stalled.calls.length,2,'A stalled sweep cannot hold the film queue')
assert.equal(timeoutMs,20000)
stalled.tick(timeoutMs)
deadline()
await round
release({data:[],has_more:true})
stalled.tick(280000)
await stalled.api.resumeCopies(stalled.db)
stalled.tick(300000)
await stalled.api.resumeCopies(stalled.db)
assert.equal(tries,3,'A failed Stripe read is retried on the next scheduled sweep')

const missing = fixture()
await missing.compose()
const signed = missing.load('lib/copiaLimpa0712.ts').metadadosDoCheckout0712('test',user,video,film)
async function* paid(status) {
  yield { id:'session', payment_status:status, metadata:{...signed,supabase_user_id:user} }
}
await missing.api.reconcilePaid(missing.db,paid('unpaid'))
assert.equal(missing.calls.length,1)
await missing.api.reconcilePaid(missing.db,paid('paid'))
await missing.api.reconcilePaid(missing.db,paid('paid'))
await missing.drain()
assert.equal(missing.calls.length,2)
assert.equal((await missing.get()).resultado,'pronta')
const late = fixture({fail:'three'})
late.profile.email='owner@example.invalid'
await late.compose()
await late.pay()
await late.drain()
for (let i=0;i<4;i++) await late.api.resumeCopies(late.db)
assert.equal(late.notifications.length,1)
assert.ok(!JSON.stringify(late.notifications).includes('@'))
assert.equal((await late.get()).resultado,'atrasada')
late.tick(3599999)
await late.api.resumeCopies(late.db)
assert.equal(late.calls.length,4)
late.tick(1)
await late.api.resumeCopies(late.db)
await late.api.resumeCopies(late.db)
assert.equal((await late.get()).resultado,'pronta')
assert.equal(late.mail.length,1)
assert.ok(late.mail[0].text.includes('download=1&render_id='+film))
assert.equal(await late.api.canDownload(late.db,'other',film),false)
assert.equal(await late.api.canDownload(late.db,user,film),true)
const download = await late.load('app/api/compose/copia-limpa/route.ts').GET({nextUrl:new URL('https://local.invalid/api/compose/copia-limpa?download=1&render_id='+film)})
assert.match(download.headers.get('location'), /private.invalid\/copias-limpas\//)
const started = fixture(), rollback = fixture({off:true})
await started.compose()
await started.pay()
rollback.events.push(...structuredClone(started.events))
await rollback.api.resumeCopies(rollback.db)
assert.equal((await rollback.get()).resultado,'pronta')
assert.equal(rollback.calls.length,1)
console.log('OK · lost archive, hidden offer, signatures, receipts, recovery, delays, mail and off')

let writes = 0
const meterLost = fixture({fail:'meter',onMeter(){writes++}})
const usage = meterLost.load('lib/creatomateUsage0101.ts')
usage.scheduleUsage(film,source,{})
await meterLost.drain()
assert.equal(writes,1)
assert.equal(meterLost.events.length,0)
await usage.repairUsage(meterLost.db)
await usage.repairUsage(meterLost.db)
assert.equal(meterLost.events.filter(r=>r.name === 'creatomate_accepted_0101').length,1)
const redo = fixture()
const body = readFileSync('lib/freeRedo/filmServer.ts','utf8')
const scene = 'https://v.fal.media/replacement.mp4'
const run = createOfflineLoader({
  source: () => [
    'const lerFonte = async () => ({ok:true,source:' + JSON.stringify(source) + '})',
    'const cenaAssinadaDoPedido = async () => ({}), mover = async () => {}, corpoDoPedido = () => ({}), r = n => n',
    'const trocarCena = (s,c,url) => { s.elements[0].source=url; return { source:s,trocados:1 } }',
    'export ' + body.slice(body.indexOf('async function montar('),body.indexOf('async function entregar(')),
  ].join('\n'),
  mocks:{ '@/lib/fonteLimpa0101':redo.load('lib/fonteLimpa0101.ts') },
})('lib/freeRedo/filmServer.ts')
assert.equal(await run.montar({db:redo.db,submitRender:async()=>film},user,video,{new_clip_url:scene}),202)
await redo.drain()
assert.ok(redo.events.find(e=>e.name==='copia_limpa_fonte_0101').metadata.original.includes(scene))
assert.equal(redo.downloads(),1)
console.log('OK · metering recovery and replacement scene')

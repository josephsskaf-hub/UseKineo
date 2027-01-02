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
function fixture({ fail = '', off = false, onMeter = () => {}, stripe, timers = {}, poll, beforeWrite = () => {}, onBatch = () => {}, production = false } = {}) {
  let clock = now + 3600000, downloads = 0, queries = 0, n = 0
  const notifications = [], mail = []
  const events = [], files = new Set(), tasks = [], calls = [], alerts = []
  const tables = { events, stripe_events: [], videos: [{ id: video, render_id: film, user_id: user, created_at:new Date(clock).toISOString() }], profiles: [{ id: user, plan: 'free' }] }
  const db = {
    storage: {
      createBucket: async (name, opts) => { assert.notEqual(name, 'fontes-limpas'); assert.equal(opts.public, false); return {} },
      from: name => ({
        list: async (dir, o) => ({ data: files.has(name + '/' + dir + '/' + o.search) ? [{ name: o.search }] : [] }),
        upload: async path => {
          if (name === 'fontes-limpas' && fail === 'bucket') return {error:{message:'Bucket not found'}}
          if (name === 'copias-limpas' && fail === 'slow' && n++ < 3) return {error:{message:'retry'}}
          files.add(name + '/' + path); return {} },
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
        in(k,vs) { if (k==='metadata->>stripe_session_id') onBatch(vs); filters.push(r => vs.includes(value(r,k))); return this },
        gte(k,v) { filters.push(r => r[k] >= v); return this }, lt(k,v) { filters.push(r => r[k] < v); return this },
        lte(k,v) { filters.push(r => value(r,k) <= v); return this },
        update(row) { changes = row; return this },
        async insert(row) {
          beforeWrite(row.name)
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
    source: (file, s) => production && file==='lib/copiaLimpa0712Server.ts'
      ? execFileSync('git',['show','origin/main:'+file],{encoding:'utf8'}) : off && file === 'lib/copiaLimpa0712.ts' ? s.replace("'off' | 'on' = 'on'", "'off' | 'on' = 'off'") : s,
    globals: { Date: class extends Date { static now() { return clock } constructor(...a) { super(...(a.length ? a : [clock])) } },
      setTimeout, clearTimeout, ...timers, AbortSignal: {timeout: ms => ({ms})}, fetch: async (url, opt) => {
      if (url.includes('fal.media')) { downloads++; if (fail === 'archive') throw Error('unavailable') }
      if (url.includes('resend.com')) {
        mail.push(JSON.parse(opt.body)); alerts.push(JSON.parse(opt.body).subject)
        if(fail==='mail')return new Response(null,{status:503})
      }
      if (url.includes('api.creatomate.com')) return Response.json({ id: film, ...source })
      return new Response('file')
    } },
    mocks: {
      '@/lib/stripe': {stripe},
      ...(fail === 'bucket' ? {'@/lib/supplier/notify':{notifyFounder:async subject=>{notifications.push(subject);return {delivered:true}}}} : {'@/lib/founderAlert': { alertFounderOnce: async input => notifications.push(input) }}),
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
          if (fail === 'lost' || (calls.length === 2 && fail === 'unknown')) throw Object.assign(Error(), { ambiguous: true })
          return film.slice(0,-1) + calls.length
        },
        async pollCreatomateRender(id) {
          if (poll) return poll(id)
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
  const pay = async (id = 'session') => {
    tables.stripe_events.push({id:'checkout_fulfilled:'+id})
    const saved = await server.registrarReciboPago0712({ id, metadata: {
    supabase_user_id: user, ...pure.metadadosDoCheckout0712('test', user, video, film),
    } })
    if (tasks.length) await tasks.shift()()
    return saved
  }
  const get = (id = 'session', who = user) => server.entregarPorSessao0712({ admin: db, userId: who, stripeSessionId: id })
  async function drain() { while (tasks.length) await tasks.shift()() }
  return { tables, tick: ms => { clock += ms }, downloads: () => downloads, queries: () => queries, notifications, mail, tasks, load, db, server, api, compose, pay, get, drain, events, files, calls, alerts, profile: tables.profiles[0] }
}

const deferred=fixture()
assert.equal(await deferred.server.pedirCopiaLimpaNoCompose({userId:user,renderMarcado:film,watermark:true,source}),'agendada')
assert.equal(deferred.events.length,0,'Compose finishes before the source write')
assert.equal(deferred.tasks.length,1)
await deferred.drain()
assert.ok(deferred.events.some(e=>e.name==='copia_limpa_fonte_0101'))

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
assert.equal(m.queries(), reads)
assert.equal(await meter.pauseTest({ userId: user }), false)
m.profile.email = house
assert.equal(await meter.pauseTest({ userId: user }), false)
assert.equal(m.queries(), reads)
assert.equal(await meter.pauseTest({verifiedHouse:true}),true)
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
await assert.rejects(submit(source, undefined, { verifiedHouse: true }), /paused/)
assert.equal(sent, 0)
const beforeIdOnly=m.queries()
assert.equal(await submit(source, undefined, { userId: user }), film)
assert.equal(m.queries(),beforeIdOnly)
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
  assert.equal((await offer()).checkout_ready, true)
  assert.equal((await t.server.vincularCheckout0712({ userId:user, videoId:video })).ok, true)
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
let baseline
for (const fail of ['main','success','receipt','queue']) {
  const writes=[]
  let granted=false
  const beforeWrite=name=>{ if(!granted) writes.push(name) }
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
  const t = fixture({fail,stripe,production:fail==='main',beforeWrite})
  if (fail !== 'main') await t.compose()
  writes.length=0
  const session = {id:'session',mode:'subscription',payment_status:'paid',customer:'cus_1',subscription:'sub_1',
    currency:'usd',amount_total:900,amount_subtotal:900,metadata:{tier:'starter',supabase_user_id:user,
    ...t.load('lib/copiaLimpa0712.ts').metadadosDoCheckout0712('test',user,video,film)}}
  const event = {id:'evt_1',type:'checkout.session.completed',created:Math.floor(now/1000),data:{object:session}}
  Object.assign(t.profile,{email:'buyer@example.invalid',has_paid:false,is_pro:false,credit_rule:null,video_credits:0,stripe_customer_id:'cus_1',stripe_subscription_id:null})
  t.tables.stripe_events=[]
  const db = banco(t.tables)
  const from=db.from
  db.from=table=>{
    const query=from(table)
    for(const op of ['insert','update','delete','upsert']){
      const fn=query[op]
      if(fn) query[op]=(...args)=>{beforeWrite(table+'.'+op);return fn(...args)}
    }
    return query
  }
  const rpc=rpcDaRegra(()=>t.tables.profiles,()=>t.events,()=>t.tables.stripe_events)
  db.rpc=(name,...args)=>{
    if(name==='grant_purchase_2612') granted=true
    else beforeWrite(name)
    return rpc(name,...args)
  }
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
  assert.equal(granted,true)
  if (fail==='main'){
    assert.ok(writes.includes('copia_limpa_0712_recibo'))
    baseline=writes
    continue
  }
  if (fail!=='receipt') assert.deepEqual(writes,baseline,'Same writes before grant as origin/main')
  const count = name => t.events.filter(r=>r.name===name).length
  assert.equal(count('copia_limpa_0712_recibo'),fail==='receipt'?0:1)
  assert.equal(count('copia_limpa_fila_0101'),0)
  await t.drain().catch(() => { assert.equal(fail,'queue') })
  assert.equal(count('copia_limpa_fila_0101'), fail==='success'?1:0)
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
const job = t => t.events.find(e=>e.name==='copia_limpa_fila_0101').metadata
const resume = t => t.api.resumeCopies(t.db)
const hour = 3600000
const ready={status:'succeeded',url:'https://cdn.invalid/file'}
let rendering=true
const live=fixture({poll:()=>rendering?{status:'rendering'}:ready})
live.profile.email='test@example.invalid'
await live.compose()
await live.api.prepareCopy(live.db,user,film,false,0,video)
live.tick(181000)
await resume(live)
live.tick(181000)
await resume(live)
assert.equal(live.calls.length,2)
assert.equal(job(live).phase,'sent')
assert.equal(job(live).attempts,1)
rendering=false
await resume(live)
assert.equal(job(live).phase,'mail')
assert.equal(live.mail.length,0)
live.tick(180000)
await resume(live)
assert.equal(job(live).phase,'stored')
assert.equal(live.mail.length,1,'Send the promised email even before three failures')
assert.equal(live.calls.length,2)

const stuck=fixture({poll:()=>({status:'rendering'})})
await stuck.compose()
await stuck.api.prepareCopy(stuck.db,user,film,false,0,video)
for (let i=1;i<=3;i++) {
  stuck.tick(600000)
  await resume(stuck)
  assert.equal(job(stuck).phase,'sent')
  assert.equal(stuck.calls.length,i+1)
  stuck.tick(1)
  await resume(stuck)
  assert.equal(job(stuck).attempts,i)
  await resume(stuck)
}
assert.equal(job(stuck).phase,'waiting')
assert.equal(stuck.notifications.length,1)
assert.equal(stuck.calls.length,4)

const prior=fixture()
prior.events.push(...old.events.filter(e=>e.metadata?.render_limpo))
const oldOffer=await prior.server.estadoDoFilme0712({admin:prior.db,userId:user,videoId:video})
assert.equal(oldOffer.status,'stored')
assert.equal(oldOffer.checkout_ready,true)
await prior.pay()
assert.equal((await prior.get()).resultado,'pronta')
assert.equal(prior.calls.length,0,'A live legacy id is reused even with no source')

const slow=fixture({fail:'slow'})
await slow.compose()
await slow.api.prepareCopy(slow.db,user,film)
for(let i=0;i<2;i++){slow.tick(181000);await resume(slow)}
assert.equal(job(slow).phase,'waiting')
assert.equal(job(slow).attempts,3)
assert.equal(slow.notifications.length,1)
slow.tick(hour)
await resume(slow)
assert.equal(slow.calls.length,2)
assert.ok(slow.files.size>=2)

const gone=fixture({poll:()=>{throw Object.assign(Error('missing'),{status:404})}})
await gone.compose()
gone.events.push(...old.events.filter(e=>e.metadata?.render_limpo))
await gone.api.prepareCopy(gone.db,user,film)
assert.equal(job(gone).attempts,1)
assert.equal(gone.calls.length,1,'Inspect the old id before submitting')
for(const attempts of [2,3]){await resume(gone);assert.equal(job(gone).attempts,attempts)}
assert.equal(gone.notifications.length,1)
assert.equal(job(gone).due-job(gone).at,hour)
gone.tick(24*hour)
await resume(gone)
assert.equal(job(gone).due-job(gone).at,24*hour)
assert.equal(gone.notifications.length,1)

const capped=fixture({poll:()=>({status:'failed'})})
await capped.compose()
await capped.pay()
for(let i=0;i<12;i++){
  capped.tick(24*hour)
  await Promise.all([resume(capped),capped.get(),capped.get()])
}
assert.equal(capped.calls.length,9,'One marked render and eight attempts')
assert.equal(job(capped).phase,'stopped')
assert.equal(job(capped).sends,8)
assert.deepEqual(capped.notifications.map(n=>n.kind),['clean_copy_delayed','clean_copy_limit'])
assert.equal((await capped.get()).resultado,'atrasada')

const lost=fixture({fail:'lost'})
await lost.compose()
await lost.api.prepareCopy(lost.db,user,film)
for(const wait of [180000,180000,hour,24*hour]){lost.tick(wait);await resume(lost)}
assert.equal(lost.calls.length,4,'One marked and at most three unconfirmed submissions')
assert.equal(lost.notifications.length,1)

const bucket=fixture({fail:'bucket'})
await bucket.compose()
for(let i=0;i<3;i++){bucket.tick(61000);await resume(bucket);await bucket.drain()}
await new Promise(resolve=>setImmediate(resolve))
assert.equal(bucket.notifications.length,1)
assert.equal(bucket.calls.length,2)
assert.equal(job(bucket).phase,'stored')

const session='cs_test_0123456789abcdef'
const fakePay = async t => {
  const metadata={supabase_user_id:user,...signed}
  assert.equal(await t.server.registrarReciboPago0712({id:session,metadata},'public',false),true)
  await t.api.prepareCopy(t.db,user,film,false,0,video)
}
const returned = async t => t.load('app/api/compose/clean-copy/route.ts').POST({json:async()=>({session_id:session})})
for (const downloaded of [false,true]) {
  let done=false
  const t=fixture({poll:()=>done?ready:{status:'rendering'}})
  t.profile.email='owner@example.invalid'
  await t.compose()
  await fakePay(t)
  t.tick(5000)
  if(downloaded)assert.equal((await returned(t)).status,202)
  t.tick(35000)
  done=true
  await resume(t)
  assert.equal(job(t).phase,'mail')
  if(downloaded)assert.equal((await returned(t)).status,200)
  else t.events.push({name:'copia_limpa_0712_entregue',session_id:video,user_id:'other'})
  t.tick(179999)
  await resume(t)
  assert.equal(t.mail.length,0)
  t.tick(1)
  await Promise.all([resume(t),resume(t)])
  assert.equal(t.mail.length,downloaded?0:1)
  assert.equal(job(t).phase,'stored')
  t.tick(hour)
  await resume(t)
  assert.equal(t.mail.length,downloaded?0:1)
}

const archived=fixture()
archived.profile.email='owner@example.invalid'
await archived.compose()
await archived.api.prepareCopy(archived.db,user,film,false,0,undefined,true)
assert.equal(job(archived).phase,'stored')
archived.tick(hour)
await resume(archived)
assert.equal(archived.mail.length,0)
await fakePay(archived)
archived.tick(180000)
await resume(archived)
assert.equal(archived.mail.length,1)
assert.equal(archived.calls.length,2)

const failedMail=fixture({fail:'mail'})
failedMail.profile.email='owner@example.invalid'
await failedMail.compose()
await fakePay(failedMail)
failedMail.tick(180000)
for(let n=1;n<=6;n++){
  await Promise.all([resume(failedMail),resume(failedMail)])
  failedMail.tick(599999)
  await resume(failedMail)
  assert.equal(failedMail.mail.length,n)
  failedMail.tick(1)
}
await resume(failedMail)
assert.equal(failedMail.mail.length,6)
assert.equal(failedMail.notifications.length,1)
assert.match(failedMail.notifications[0].text,new RegExp(user))
assert.match(failedMail.notifications[0].text,new RegExp(video))

const collection=readFileSync('components/library/VideoCollection.tsx','utf8')
const history=readFileSync('app/(dashboard)/history/HistoryClient.tsx','utf8')
const library=async t=>{
  const seen=[]
  const route=t.load('app/api/compose/clean-copy/route.ts')
  const run=createOfflineLoader({
    source:()=>[
      'export async function download(db,user,video,downloadVideoFile,showToast){',
      'const secret="test",url="local",rows=[video],downloadingId=null,enhUrls={},fileVersions={}',
      'const setDownloadingId=()=>{},setDownloadNotes=()=>{},ui=x=>x,extractTitle=()=>"test",filmSource=x=>x,isWatermarkedFastAsset=()=>true,downloadOutcomeMessage=()=>"saved"',
      collection.slice(collection.indexOf('  const cleanReceipts:'),collection.indexOf('  for (let i = 0; i < renders.length;')),
      history.slice(history.indexOf('  async function handleDownload(video:'),history.indexOf('  // KINEO-ENHANCE-VISIVEL-2026-08-17',history.indexOf('  async function handleDownload(video:'))),
      'await handleDownload(video)}',
    ].join('\n'),
    globals:{...t.load('lib/copiaLimpa0712.ts'),fetch:(path,opt)=>{
      assert.equal(path,'/api/compose/clean-copy')
      assert.equal(opt.method,'POST')
      return route.POST({json:async()=>JSON.parse(opt.body)})
    }},
  })('app/(dashboard)/history/HistoryClient.tsx')
  await run.download(t.db,{id:user},{id:video,video_url:'marked'},async f=>{seen.push(f);return 'blob'},s=>seen.push(s))
  return seen
}
let available=false
const shelf=fixture({poll:()=>available?ready:{status:'rendering'}})
shelf.profile.email='owner@example.invalid'
await shelf.compose()
assert.equal((await library(shelf))[0].url,'marked')
await fakePay(shelf)
const preparing=await library(shelf)
assert.equal(preparing[0].url,'marked')
assert.match(preparing[1],/Preparing your film without the watermark/)
available=true
const clean=await library(shelf)
assert.match(clean[0].url,/private.invalid\/copias-limpas/)
assert.equal(clean[0].exportType,'clean')
shelf.tick(180000)
await resume(shelf)
assert.equal(shelf.mail.length,0)
assert.equal(shelf.calls.length,2)
console.log('OK · closed tab, receipt delivery, concurrent mail, retry interval, private library file')

const paused=fixture({fail:'archive'})
await paused.compose()
paused.tick(40000)
await paused.pay()
assert.equal(paused.calls[1].elements[0].source,source.elements[0].source)
assert.equal((await paused.get()).resultado,'pronta')

const pages=[],batches=[]
const event=(id,created)=>({id:'evt_'+id,created,data:{object:{id,payment_status:'paid',metadata:{...signed,supabase_user_id:user}}}})
const ordered=fixture({onBatch:ids=>batches.push([...ids]),stripe:{events:{list:async params=>{
  pages.push(params.starting_after)
  return params.starting_after?{data:[event('first',1)]}:{data:[event('last',3),event('middle',2)],has_more:true}
}}}})
await ordered.compose()
await ordered.server.registrarReciboPago0712(event('middle',2).data.object,'public',false)
await resume(ordered)
assert.deepEqual(pages,[undefined,'evt_middle'])
assert.deepEqual(batches,[['middle','last'],['first']])
assert.deepEqual(ordered.events.filter(e=>e.name==='copia_limpa_0712_recibo').map(e=>e.metadata.stripe_session_id),['middle','last','first'])

const cursors=[]
const interrupted=fixture({off:true,stripe:{events:{list:async params=>{
  cursors.push(params.starting_after)
  if(!params.starting_after) return {data:[event('newer',3)],has_more:true}
  if(cursors.length===2) interrupted.tick(20001)
  return {data:[event('older',2)],has_more:false}
}}}})
interrupted.profile.email='buyer@example.invalid'
interrupted.events.push(...structuredClone(missing.events.filter(e=>e.name==='copia_limpa_fonte_0101')))
await resume(interrupted)
const receipts=()=>interrupted.events.filter(e=>e.name==='copia_limpa_0712_recibo').map(e=>e.metadata.stripe_session_id)
assert.deepEqual(receipts(),['newer'])
assert.equal(job(interrupted).phase,'queued','OFF recovers the paid order with the tab closed')
await interrupted.drain()
assert.equal(job(interrupted).phase,'mail')
interrupted.tick(180000)
await resume(interrupted)
assert.equal(job(interrupted).phase,'stored')
assert.equal(interrupted.mail.length,1,'A payment recovered after the deadline sends the ready email')
assert.equal(interrupted.calls.length,1)
interrupted.tick(300000)
await resume(interrupted)
assert.deepEqual(cursors,[undefined,'evt_newer','evt_newer'])
assert.deepEqual(receipts(),['newer','older'])
assert.equal(interrupted.calls.length,1)
let ranOut=false
const partial=fixture({stripe:{events:{list:async()=>({data:[event('a',1),event('b',2)]})}},
  beforeWrite:name=>{
    if(name==='copia_limpa_fila_0101' && !ranOut){ranOut=true;partial.tick(20001)}
  }})
await partial.compose()
await resume(partial)
partial.tick(300000)
await resume(partial)
await partial.drain()
assert.deepEqual(partial.events.filter(e=>e.name==='copia_limpa_0712_recibo').map(e=>e.metadata.stripe_session_id),['a','b'])
assert.equal(partial.calls.length,2)
const work=[]
const clip=createOfflineLoader({mocks:{
  '@/lib/clips/freeClipWatermark':{parseBrandMarker:()=>true,cleanClipSourcePath:()=>'',brandFreeClip:d=>d.poll(film)},
  '@/lib/compose':{pollCreatomateRender:async()=>({...ready,exactDurationSeconds:15})},
  '@/lib/posResposta':{depoisDaResposta:(_,fn)=>{work.push(fn);return true}},
  '@/lib/recreate/seuVideo':{},'@/lib/serverEvents':{},
  '@/lib/creatomateUsage0101':{completeDuration:async (id,sec)=>work.push([id,sec])},
}})('lib/clips/freeClipWatermarkServer.ts')
assert.equal((await clip.persistFreeClipWithMark({row:{id:video,user_id:user}})).url,ready.url)
await new Promise(resolve=>setImmediate(resolve))
assert.equal(work.length,1)
await work.shift()()
assert.deepEqual(work,[[film,15]])
console.log('OK · live id, storage retries, missing render, daily recovery, archive alert, pages and clip duration')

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
assert.equal(late.mail.length,0)
late.tick(180000)
await resume(late)
assert.equal(late.mail.length,1)
assert.ok(late.mail[0].text.includes('download=1&render_id='+film))
assert.equal(await late.api.canDownload(late.db,'other',film),false)
assert.equal(await late.api.canDownload(late.db,user,film),true)
const download = await late.load('app/api/compose/copia-limpa/route.ts').GET({nextUrl:new URL('https://local.invalid/api/compose/copia-limpa?download=1&render_id='+film)})
assert.match(download.headers.get('location'), /private.invalid\/copias-limpas\//)
const started = fixture(), rollback = fixture({off:true})
await started.compose()
await started.api.prepareCopy(started.db,user,film,true,0,video)
await started.server.registrarReciboPago0712({id:'session',metadata:{supabase_user_id:user,...started.load('lib/copiaLimpa0712.ts').metadadosDoCheckout0712('test',user,video,film)}})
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
const redo = fixture(), steps=[]
const body = readFileSync('lib/freeRedo/filmServer.ts','utf8')
const scene = 'https://v.fal.media/replacement.mp4'
const run = createOfflineLoader({
  source: () => [
    'const lerFonte = async () => ({ok:true,source:' + JSON.stringify(source) + '})',
    'const cenaAssinadaDoPedido = async () => ({}), mover = async (d,u,v,m,r) => { d.steps.push(r.render_id);return true }, corpoDoPedido = () => ({}), r = n => n',
    'const trocarCena = (s,c,url) => { s.elements[0].source=url; return { source:s,trocados:1 } }',
    'export ' + body.slice(body.indexOf('async function montar('),body.indexOf('async function entregar(')),
  ].join('\n'),
  mocks:{ '@/lib/fonteLimpa0101':redo.load('lib/fonteLimpa0101.ts'),
    '@/lib/posResposta':{depoisDaResposta:(_,task)=>{steps.push('scheduled');redo.tasks.push(task);return true}} },
})('lib/freeRedo/filmServer.ts')
assert.equal(await run.montar({db:redo.db,steps,submitRender:async()=>film},user,video,{new_clip_url:scene}),202)
await new Promise(resolve=>setImmediate(resolve))
assert.deepEqual(steps,[film,'scheduled'])
assert.equal(redo.downloads(),0)
await redo.drain()
assert.ok(redo.events.find(e=>e.name==='copia_limpa_fonte_0101').metadata.original.includes(scene))
assert.equal(redo.downloads(),1)
console.log('OK · metering recovery and replacement scene')

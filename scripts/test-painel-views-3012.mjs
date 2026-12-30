// Offline. Transpile actual routes with an in-memory, unique-key events table.
// node scripts/test-painel-views-3012.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import crypto from 'node:crypto'
import util from 'node:util'
import React from 'react'
import jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

const read = path => readFileSync(path, 'utf8')
const files = {
  admin: 'app/api/admin/visualizacoes-pagas/route.ts', me: 'app/api/affiliate/me/route.ts',
  store: 'lib/affiliatePaidViews.ts', sink: 'app/api/events/route.ts',
  card: 'components/affiliate/PartnerOverview.tsx', page: 'app/(dashboard)/affiliate/page.tsx',
}
const src = Object.fromEntries(Object.entries(files).map(([k, file]) => [k, read(file)]))
const cache = new Map()
function load(code, mocks = {}) {
  if (!cache.has(code)) cache.set(code, ts.transpileModule(code, {
    fileName: 'fixture.tsx', compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText)
  const exports = {}
  const env = { NEXT_PUBLIC_SUPABASE_URL: 'fixture', SUPABASE_SERVICE_ROLE_KEY: 'fixture' }
  Function('require','exports','process','console','fetch',cache.get(code))(id => {
    assert.ok(Object.hasOwn(mocks, id), id)
    return mocks[id]
  }, exports, { env }, { warn() {}, error() {} }, () => assert.fail('network'))
  return exports
}

const offer = load(read('lib/affiliateViewsOffer.ts'))
const pagination = load(read('lib/supabase/readAll.ts'), { '../serverEvents': {} })
const owner = { id:'owner', email:'owner@example.test' }
const stranger = { id:'other', email:'other@example.test' }
const staff = { id:'staff', email:'staff@example.test' }
const post = { affiliate_code:'ALPHA', post_url:'https://www.youtube.com/shorts/clip123' }
const agreement = { ...post, acao:'acordo', posted_on:'2024-12-30' }
const reading = { ...post, acao:'contagem', views:1240, seen_on:'2025-01-09' }
const final = { ...reading, seen_on:'2025-01-29', final:true, views:3500 }
const paid = { ...post, acao:'pago', method:'Wise', paid_on:'2025-02-05', amount_usd:87.5 }

function fixture(source) {
  const tables = { affiliates:[
    { code:'ALPHA', user_id:owner.id, status:'active' },
    { code:'BETA', user_id:stranger.id, status:'active' },
    { code:'BLOCKED', user_id:'blocked', status:'pending' },
    { code:'EMPTY', user_id:null, status:'active' },
  ], events:[] }
  const state = { user:staff, rows:tables.events, reads:[], fail:false, writesFail:false }
  const db = { from(table) {
    const filters = [], sort = []
    const rows = () => (tables[table] ?? []).filter(row => filters.every(f => f(row)))
    return {
      select() { return this },
      in(k, values) { filters.push(r => values.includes(r[k])); return this },
      eq(k, v) {
        filters.push(r => (k === 'metadata->>affiliate_code' ? r.metadata.affiliate_code : r[k]) === v)
        if (table === 'events') state.reads.push([k, v])
        return this
      },
      order(k) { sort.push(k); return this },
      async range(a, b) {
        if (table === 'events' && state.fail) return { error:{message:'offline'} }
        const items = rows()
        for (const k of sort.reverse()) items.sort((a,b) => String(a[k]).localeCompare(String(b[k])))
        return { data:items.slice(a,b+1) }
      },
      async maybeSingle() { return { data:rows()[0] ?? null } },
      then(resolve) { resolve({ count:0 }) },
      async insert(row) {
        assert.equal(table,'events')
        if (state.writesFail) return { error:{code:'offline'} }
        if (state.rows.some(r => r.id === row.id)) return { error:{code:'23505'} }
        state.rows.push({ ...structuredClone(row), created_at:String(state.rows.length).padStart(6,'0') })
        return { error:null }
      },
    }
  }}
  const shared = {
    'next/server':{ NextResponse:Response },
    '@/lib/supabase/server':{ createClient:() => ({ auth:{ getUser:async () => ({ data:{ user:state.user } }) } }) },
    '@/lib/affiliateViewsOffer':offer,
    '@/lib/supabase/readAll':pagination,
  }
  shared['@/lib/affiliatePaidViews'] = load(source.store, shared)
  const admin = load(source.admin, { ...shared, 'node:crypto':crypto, 'node:util':util,
    '@/app/api/admin/_shared/db':{ isAdminEmail:email => email === staff.email, serviceClient:() => db },
  })
  const me = load(source.me, { ...shared, '@supabase/supabase-js':{createClient:() => db},
    '@/lib/affiliateCoupon':{ mintCouponIfMissing:async () => null }, '@/lib/settlementCurrency':{BRL_PER_USD_HOUSE:5},
    '@/lib/affiliateCommission':load(read('lib/affiliateCommission.ts')), '@/lib/partnerPack':{},
    '@/lib/affiliatePostStats':{readAffiliateLinkStats:async () => ({ available:false })},
    '@/lib/partnerStatement':load(read('lib/partnerStatement.ts')),
  })
  const { PaidViewsCard } = load(source.card, { ...shared, react:React, 'react/jsx-runtime':jsx, './partner-overview.css':{} })
  return Object.assign(state, {
    get:admin.GET, post:body => admin.POST({json:async () => body}), me:me.GET,
    render:posts => renderToStaticMarkup(React.createElement(PaidViewsCard,{ posts })),
  })
}

async function browserSink(source) {
  const mocks = Object.fromEntries([...source.sink.matchAll(/from '([^']+)'/g)].map(m => [m[1],{}]))
  const sink = load(source.sink, { ...mocks, 'next/server':{NextResponse:Response} })
  for (const name of ['paid_views_agreement','paid_views_count','paid_views_paid']) {
    for (const field of ['event_name','name']) {
      const response = await sink.POST({nextUrl:{hostname:'www.usekineo.com'}, json:async () => ({ [field]:' '+name+' ', metadata:post })})
      assert.deepEqual(await response.json(), {ok:true,ignored:true,stored:false})
    }
  }
}

async function scenario(source) {
  const f = fixture(source)
  const send = async (body, status = 200) => {
    const before = f.rows.length
    const response = await f.post(body)
    assert.equal(response.status, status, JSON.stringify(body) + ' ' + await response.text())
    if (status !== 200) assert.equal(f.rows.length,before)
  }
  const dashboard = async user => {
    f.user = user
    const res = await f.me()
    f.user = staff
    assert.equal(res.status,200)
    return res.json()
  }
  for (const user of [null,owner,stranger]) {
    f.user = user
    assert.equal((await f.get()).status,403)
    for (const body of [agreement,reading,paid]) await send(body,403)
  }
  f.user = null
  assert.equal((await f.me()).status,401)
  assert.deepEqual((await dashboard(owner)).paidViews,[])
  assert.equal(f.render(undefined),'')
  assert.equal(f.render([]),'')
  for (const affiliate_code of ['UNKNOWN','BLOCKED','EMPTY']) await send({...agreement,affiliate_code},404)
  for (const post_url of ['http://youtube.com/watch?v=abc','https://youtube.com.bad.test/watch?v=abc',
    'https://youtube.com@bad.test/watch?v=abc','https://bad.test@youtube.com/watch?v=abc','https://example.test/abc',
    'https://www.instagram.com/', 'javascript:void(0)']) await send({...agreement,post_url},400)
  for (const posted_on of ['2024-02-30','2099-01-01','2024-1-1','2024-12-30T00:00:00Z']) await send({...agreement,posted_on},400)
  await send({...agreement,cap_usd:500},400)
  await send({...agreement,platform:'TikTok'},400)
  await send({...agreement,platform:['YouTube']},400)
  await send(reading,404)
  await send(paid,404)
  f.writesFail = true
  await send(agreement,503)
  f.writesFail = false
  await Promise.all([send(agreement),send(agreement)])
  assert.equal(f.rows.length,1)
  assert.equal(f.rows[0].user_id,owner.id)
  assert.equal(f.rows[0].name,'paid_views_agreement')
  assert.deepEqual(f.rows[0].metadata,{...post,posted_on:agreement.posted_on,platform:'YouTube',
    rate_usd:offer.VIEWS_OFFER_USD_PER_UNIT,cap_usd:offer.VIEWS_OFFER_CAP_PER_VIDEO_USD,count_on:'2025-01-29'})
  await send({...agreement,posted_on:'2024-12-31'},409)
  await send({...agreement,post_url:'https://youtube.com/watch?v=clip123&feature=share'},409)
  await send({...reading,affiliate_code:'BETA'},404)
  assert.deepEqual((await dashboard(stranger)).paidViews,[])
  const states = []
  async function snapshot(status,amountUsd) {
    f.reads.length=0
    const data = await dashboard(owner)
    assert.ok(f.reads.some(([k,v]) => k==='user_id' && v===owner.id))
    assert.ok(f.reads.some(([k,v]) => k==='metadata->>affiliate_code' && v===post.affiliate_code))
    const [item] = data.paidViews
    assert.equal(item.status,status)
    assert.equal(item.amountUsd,amountUsd)
    states.push(item)
    return f.render([item])
  }
  const initial = await snapshot('counting',null)
  assert.deepEqual(states[0],{ url:post.post_url, platform:'YouTube', postedOn:'2024-12-30', countOn:'2025-01-29',
    rateUsd:offer.VIEWS_OFFER_USD_PER_UNIT,capUsd:offer.VIEWS_OFFER_CAP_PER_VIDEO_USD,
    views:null,seenOn:null,amountUsd:null,status:'counting',paidOn:null })
  assert.match(initial,/Paid views.*target="_blank" rel="noopener noreferrer".*Posted Dec 30.*Views are counted on Jan 29\./)
  assert.doesNotMatch(initial,/\$0|kpartner-meter/)
  for (const views of [-1,0.5,'1240',100000001,null]) await send({...reading,views},400)
  for (const seen_on of ['2024-12-29','2099-02-12','2025-02-29']) await send({...reading,seen_on},400)
  await send({...reading,final:'false'},400)
  await send({...reading,final:true},400)
  await send({...reading,views:0})
  assert.equal((await dashboard(owner)).paidViews[0].amountUsd,0)
  await Promise.all([send(reading),send(reading)])
  assert.equal(f.rows.length,3)
  const counting = await snapshot('counting',31)
  assert.ok(counting.includes('1,240 views · Jan 9') && counting.includes('$31.00 of $100.00') && counting.includes('width:31%'))
  assert.ok(counting.includes('Final count Jan 29. Send us your analytics screenshot that day; we pay by PayPal or Wise with your commission.'))
  await send(paid,409)
  await send(final)
  await send(final)
  assert.match(await snapshot('final',87.5),/Final count confirmed/)
  await send({...final,views:4000},409)
  await send({...final,final:false},409)
  for (const amount_usd of [101,90,80,'87.50']) await send({...paid,amount_usd},400)
  await send({...paid,method:'cash'},400)
  await send({...paid,method:['Wise']},400)
  await send({...paid,paid_on:'2025-01-28'},400)
  const race = await Promise.all([f.post(paid),f.post({...paid,method:'PayPal'})])
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409])
  const accepted = race[0].ok ? paid : {...paid,method:'PayPal'}
  await send(accepted)
  await send({...paid,paid_on:'2025-02-06'},409)
  await send(reading)
  assert.equal(f.rows.length,5)
  assert.equal(f.rows.at(-1).name,'paid_views_paid')
  assert.ok(f.rows.every(r => r.user_id===owner.id))
  const settled = await snapshot('paid',87.5)
  assert.ok(settled.includes('Paid Feb 5 · $87.50') && !settled.includes('screenshot'))
  assert.equal((await (await f.get()).json()).agreements[0].views,3500)
  f.fail=true
  const partial=await dashboard(owner)
  assert.ok(!('paidViews' in partial) && partial.isAffiliate)
  await send(paid,503)
  assert.equal((await f.get()).status,503)
  f.fail=false
  const second = {affiliate_code:'BETA',post_url:'https://www.tiktok.com/@demo/video/123456789'}
  await send({...agreement,...second})
  await send({...final,...second,views:100000000})
  const other = (await dashboard(stranger)).paidViews
  assert.equal(other.length,1)
  assert.equal(other[0].amountUsd,offer.VIEWS_OFFER_CAP_PER_VIDEO_USD)
  assert.equal(other[0].url,second.post_url)
  const payout = {...paid,...second,amount_usd:offer.VIEWS_OFFER_CAP_PER_VIDEO_USD}
  await Promise.all([send(payout),send(payout)])
  assert.equal(f.rows.filter(row => row.name==='paid_views_paid' && row.user_id===stranger.id).length,1)
  assert.equal((await dashboard(owner)).paidViews.length,1)
  for (let i=1;i<=6;i++) await send({...agreement,post_url:'https://instagram.com/reel/id'+i+'/',posted_on:'2025-02-0'+i})
  const latest=(await dashboard(owner)).paidViews
  assert.equal(latest.length,5)
  assert.equal(latest[0].postedOn,'2025-02-06')
  assert.equal((await (await f.get()).json()).agreements.length,8)
  assert.match(source.page,/<FunnelStrip links=\{data.links\} \/>\s*<PaidViewsCard posts=\{data.paidViews\} \/>/)
  return states
}

await browserSink(src)
const states = await scenario(src)
const mutants = [
  ['admin','isAdminEmail(user.email)','true'],
  ['admin',"affiliate.status !== 'active'","false"],
  ['admin','100_000_000','100_000_001'],
  ['admin','amount_usd !== due','false'],
  ['admin','event.name, key, reading','event.name, key, event.metadata'],
  ['me','slice(0, 5)','slice(0, 6)'],
  ['store',".eq('user_id', scope.userId)",''],
  ['store','viewsOfferPayoutUsd(count.views)','count.views'],
  ['card','money.format(post.amountUsd)','money.format(post.amountUsd / 100)'],
  ...['paid_views_agreement','paid_views_count','paid_views_paid'].map(name=>['sink',name,'removed']),
]
for (const [key,from,to] of mutants) {
  const changed={...src,[key]:src[key].replace(from,to)}
  assert.notEqual(changed[key],src[key],from)
  await assert.rejects(() => (key==='sink' ? browserSink : scenario)(changed), assert.AssertionError, from)
}
console.log('PASS admin, account isolation, concurrent retries, payout, /me, four rendered states, browser sink, '+mutants.length+' mutants')

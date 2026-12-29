// GET real, sessão e tabelas em memória. Supabase e rede ficam inacessíveis.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const floor = Date.parse('2026-12-29T12:00:00Z'), day = 86_400_000
let now = floor + day
const at = ms => new Date(now + ms).toISOString()
const id = '11111111-2222-4333-8444-555555555555', previous = '11111111-2222-4333-8444-555555555554'
const film = { id, status: 'completed', user_id: 'A', video_url: 'https://local.invalid/f.mp4', title: 'Paper', render_id: 'r', created_at: at(-3600000) }
let actor, tables, failure, reads
function db(table) {
  reads++
  let rows = tables[table].slice(), fields, scoped = false
  const value = (r, key) => key.split(/->>?/).reduce((obj, field) => obj?.[field], r)
  const api = {
    select(s) { fields = s.split(','); return api },
    eq(k, v) { if (k === 'user_id' && v === actor) scoped = true; rows = rows.filter(r => value(r,k) === v); return api },
    or(expr) { assert.match(expr,/Studio Ads/); rows = rows.filter(r => r.platform !== 'Studio Ads'); return api },
    gte(k,v) { rows = rows.filter(r => value(r,k) >= v); return api },
    in(k, vs) { rows = rows.filter(r => vs.includes(value(r,k))); return api },
    order(k) { rows.sort((a,b) => b[k].localeCompare(a[k])); return api },
    limit(n) { assert.ok(n <= 51); rows = rows.slice(0,n); return api },
    maybeSingle() { return api.then(r => ({ ...r, data: r.data?.[0] ?? null })) },
    then(done) {
      assert.ok(scoped)
      if (failure === table) return done({ error: {} })
      return done({ data: rows.map(r => Object.fromEntries(fields.map(f => {
        const [alias,k = alias] = f.split(':')
        return [alias, value(r,k)]
      }))) })
    },
  }
  return api
}
const route = mutation => createOfflineLoader({
  globals: { Date: class extends Date { static now() { return now } } },
  source: (path,text) => mutation && path === 'lib/growth/trialReadyFilmServer1012.ts' ? text.replace(...mutation) : text,
  env: { NEXT_PUBLIC_SUPABASE_URL: 'https://local.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline' },
  mocks: {
    'next/server': { NextResponse: { json: (body, init) => ({ body, ...init }) } }, 'server-only': {},
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: () => ({ data: { user: actor && { id: actor } } }) } }) },
    '@supabase/supabase-js': { createClient: () => ({ from: db }) },
    '@/lib/jwtSkewFallback': {},
  },
})('app/api/videos/route').GET
const GET = route()
const get = (read = GET) => read({ url: 'https://local.invalid/api/videos?view=return-ready&owner=B' })
const e = (name, metadata = {}, user_id = 'A', date = at(-12000)) => ({ name, metadata, user_id, created_at: date })
const viewed = metadata => e('video_ready_viewed', metadata)
const job = (status, compose = false) => ({ ...e(compose ? 'compose_submission_claim' : 'cinematic_submission_claim', { status }),
  session_id: 'the-generation', path: compose ? '/api/compose' : '/api/generate-video-cinematic' })
let n = 0
async function check(events, expected, fail, row = film, read = GET) {
  n++
  actor = 'A'; failure = fail; reads = 0
  tables = { videos: [{ ...film, id: previous, created_at: new Date(Date.parse(row.created_at)-3600000).toISOString() }, { ...film, user_id: 'B', video_url: 'https://local.invalid/b.mp4', created_at: at(-1000) },
    { ...film, platform: 'Studio Ads', created_at: at(-100) }, row], events }
  const result = await get(read)
  assert.equal(result.headers?.['Cache-Control'], 'private, no-store')
  assert.equal(result.body.owner, 'A')
  assert.equal(result.body.film?.id ?? null, expected, 'caso ' + n)
  if (expected) assert.equal(result.body.film.src, film.video_url)
  assert.ok(reads <= 3)
}
await check([], id)
assert.equal(reads, 2)
for (const name of ['video_ready_viewed','film15_free_film_watched','film_reveal_played_5s','premiere_ready_seen','film_return_shown','film_return_closed','film_return_watched']) {
  await check([e(name, {video_id:id})], null)
  await check([e(name, {video_id:previous}), e(name, {video_id:id},'B')], id)
}
await check([e('premiere_ready_seen', {surface:'film', kind:'video'})], null)
await check([e('premiere_ready_seen', {surface:'clip', kind:'video'})], id)
await check([e('premiere_ready_seen', {}, 'A', at(-3700000))], id)
await check([e('film15_free_film_watched', {source_video_id:id})], null)
await check([e('video_downloaded', {video_id:id})], null)
await check([e('video_downloaded', {video_id:previous})], id)
await check([e('video_downloaded', {video_id:id},'B')], id)
await check([e('video_downloaded'), e('video_download_clicked',{video_id:id}), e('video_download_manual_link_clicked',{video_id:id})], id)
for (const name of ['video_generation_completed','generate_completed']) {
  await check([viewed({attempt_id:'try'}), e(name, {attempt_id:'try', render_id:'r'})], null)
  await check([viewed({attempt_id:'try'}), e(name, {attempt_id:'try', render_id:'other'})], id)
}
for (const status of ['settled','pending','done']) await check([job(status)], null)
await check([job('done', true)], null)
for (const metadata of [{quality_rejection:{reason:'quality'}},{scene_retry:{phase:'pending'}},{scene_failure_finalizer:{started_at:at(-1000)}}]) {
  await check([{...job('done', true), metadata}], id)
}
await check([job('released')], id)
await check([job('settled'), { ...e('generation_stage_error',{generation_id:'the-generation'}), created_at:at(-5000) }], id)
await check([],null,'videos')
await check([],null,'events')
await check([],null,null,{...film, video_url:null})
await check(Array(51).fill(viewed({video_id:previous})),null)
// Exactly at both cutoffs is eligible. A millisecond before either cutoff is not.
for (const [clock, boundary] of [[floor+day, floor],[floor+30*day, floor+16*day]]) {
  now = clock
  for (const delta of [-1,0,1]) {
    await check([],delta < 0 ? null : id,null,{...film,created_at:new Date(boundary+delta).toISOString()})
  }
}
await check([],null,null,{...film,created_at:at(1)})
actor = null
assert.equal((await get()).status, 401)
console.log('OK · GET /api/videos, ' + n + ' casos e sessão ausente, conta, filme, download, espera, janela de 14 dias e piso de 29/12 ao milissegundo')

now = floor + day
await assert.rejects(check([e('video_downloaded',{video_id:id})],null,null,film,route(['if (e.video_id === id)', 'if (false)'])),/caso /)
await assert.rejects(check([e('video_downloaded',{video_id:previous})],id,null,film,route(['if (e.video_id === id)', 'if (true)'])),/caso /)
for (const [clock,boundary,rule] of [[floor+day,floor,'now - returnWindow'],[floor+30*day,floor+16*day,'reliableSince']]) {
  now = clock
  const bad = route(['Math.max(reliableSince, now - returnWindow)',rule])
  await assert.rejects(check([],null,null,{...film,created_at:new Date(boundary-1).toISOString()},bad),/caso /)
}
console.log('OK · quatro mutações detectadas, download perdido, download alheio, sem piso e sem janela')

// The actual transport signs all three events with the same browser visit.
const sent = []
const analytics = createOfflineLoader({ globals: {
  window: { crypto: { randomUUID: () => id }, location: { protocol: 'https:' } },
  document: {}, sessionStorage: { getItem: () => 'this-tab' },
  fetch: async (url, init) => {
    assert.equal(url, '/api/events')
    sent.push(JSON.parse(init.body))
    return { ok:true, json:async()=>({stored:true}) }
  },
} })('lib/analytics')
analytics.observeVisitDocument(true, 'A')
for (const name of ['film_return_shown','film_return_watched','film_return_closed']) {
  assert.equal(await analytics.trackClosedEvent(name,{ video_id:previous, surface:'/studio/create', minutes_since_ready:3 },'/studio/create'),'stored')
  const row = sent.at(-1)
  assert.equal(row.name, name)
  assert.equal(row.session_id, 'this-tab')
  assert.equal(row.path, '/studio/create')
  assert.deepEqual(row.metadata,{ video_id:previous, surface:'/studio/create', minutes_since_ready:3, visit_document:id })
}
console.log('OK · transporte dos três eventos com aba, documento, tela, filme e minutos')

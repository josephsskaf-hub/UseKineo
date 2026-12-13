import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const {loader} = require('../docs/recreate-0911/test-recreate.cjs')
const id = 'f0000000-0000-4000-8000-123456789000'
const now = Date.parse('2026-12-13T13:00:00Z')
const row = { id, user_id: 'a', status:'completed', quality_mode:'cinematic_ai', video_url:'https://video.invalid/ready.mp4', created_at:new Date(now).toISOString() }
const file = 'lib/home/watchReturn1312.ts'
const source = readFileSync(file, 'utf8')
function guard(text) {
  const {homeFilmReturn: home,homeFilmReturnHref: link} = loader({}, {[file]:text})(file)
  assert.deepEqual(home(row,'a',now), {id,expires:now+86400000})
  assert.equal(home(row,'b',now), null, 'other owner')
  assert.equal(home(row,'a',now+86400000), null, 'expired')
  assert.equal(home(row,'a',now-1),null)
  for(const patch of [{id:'?abc'},{created_at:'?'},{video_url:null},{status:'failed'},{quality_mode:'ads_v2'}]) {
    assert.equal(home({...row,...patch},'a',now),null)
  }
  assert.equal(link(id), '/studio/film-ready?v='+id)
  assert.equal(link('bad?id'),null)
}
guard(source)
assert.throws(()=>guard(source.replace('row.user_id !== owner','false')),/other owner/)
assert.throws(()=>guard(source.replace('now < expires','now <= expires')),/expired/)
let actor = 'a'
const client = {
  auth:{getUser:async()=>({data:{user:actor ? {id:actor}:null}})},
  from(table) {
    const found = table === 'videos' ? row : {id:'a',plan:'free'}
    const filters = []
    return {select(){return this},eq(k,v){filters.push([k,v]);return this},async maybeSingle(){return {data:filters.every(([k,v])=>found[k]===v)? found:null}}}
  },
}
const load = loader({
  'next/navigation': {redirect(path){throw Error(path)}},
  '@/lib/supabase/server': {createClient:()=>client},
  '@/lib/growth/ofertaDaRevelacao0912': {ofertaDaRevelacao:()=> 'none'},
  './FilmReadyReveal':()=>null,
})
const page = load('app/(dashboard)/studio/film-ready/page.tsx').default
const open = async v => (await page({searchParams:{v}})).props
const result = await open(id)
assert.equal(result.film.id,id)
assert.equal(result.from,null)
assert.equal((await open(id.replace('f','a'))).film,null)
actor='b'
assert.equal((await open(id)).film,null)
actor=null
await assert.rejects(open(id),e=>e.message==='/login?redirect='+encodeURIComponent('/studio/film-ready?v='+id))
console.log('PASS · 24h, ownership, completion, no asset serialized, correct landing, expired login redirect, wrong film/account, two mutations')

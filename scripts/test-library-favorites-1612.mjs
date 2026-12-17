// Offline only. Real Library route, two simulated account sessions, memory-only store.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const a = '11111111-2222-4333-8444-555555555555'
const b = randomUUID()
const site = 'https://library.invalid'

export function favoriteFixture() {
  const records = new Map()
  const assets = { videos:new Map(), images:new Map(), audios:new Map() }
  let offline = false
  const admin = {
    from(table) {
      assert.equal(table,'events')
      const where = {}
      let start = '', size = 0
      return {
        upsert(data,options) {
          if (offline) return {error:{}}
          assert.equal(options.onConflict,'id')
          for (const row of data) {
            if (options.ignoreDuplicates && records.has(row.id)) continue
            records.set(row.id,row)
          }
          return {error:null}
        },
        select(fields) { assert.equal(fields,'id,metadata'); return this },
        eq(k,v) { where[k] = v; return this },
        order(k) { assert.equal(k,'id'); return this },
        limit(n) { size = n; return this },
        gt(k,v) { assert.equal(k,'id'); start=v; return this },
        then(fn) {
          if (offline) return fn({error:{}})
          assert.ok(where.user_id && where.name && where.path)
          const data = [...records.values()].filter(r => r.id > start && Object.entries(where).every(([k,v])=>r[k]===v))
          fn({data:data.sort((x,y)=>x.id<y.id?-1:1).slice(0,size)})
        },
      }
    }
  }
  const sessions = new Map()
  function api(owner) {
    if (sessions.has(owner)) return sessions.get(owner)
    const user = owner ? {id:owner} : null
    const client = {
      auth: {getUser: async()=>({ data:{user} })},
      from(table) {
        const q = {
          select(k){assert.equal(k,'id');return q},
          eq(k,v){assert.equal(k,'user_id');assert.equal(v,owner);return q},
          in(k,ids){assert.equal(k,'id');return {data:ids.filter(id=>assets[table].get(id)===owner).map(id=>({id}))}},
        }
        return q
      }
    }
    const route = createOfflineLoader({
      env:{NEXT_PUBLIC_SUPABASE_URL:site,SUPABASE_SERVICE_ROLE_KEY:'offline-only'},
      mocks:{
        'next/server':{NextResponse:{json:(body,init)=>JSON.parse(JSON.stringify({body,...init}))}},
        '@/lib/supabase/server':{createClient:()=>client},
        '@supabase/supabase-js':{createClient:()=>admin},
      },
    })('app/api/library/favorites/route')
    sessions.set(owner,route)
    return route
  }
  async function call(owner,body,header=owner,origin=site) {
    const method=body===undefined?'GET':'PUT'
    return api(owner)[method](new Request(site+'/api/library/favorites',{
      method,body:JSON.stringify(body),headers:{origin,'x-library-owner':header,'Content-Type':'application/json'},
    }))
  }
  return {assets,records,call,offline(value){offline=value}}
}

const fixture = favoriteFixture()
const {assets,records,call} = fixture
const [first,second,image,audio,other] = Array.from({length:5},()=>randomUUID())
assets.videos.set(first,a).set(second,a).set(other,b)
assets.images.set(image,a)
assets.audios.set(audio,a)
assert.equal((await call(null)).status,401)
assert.equal((await call(a,undefined,b)).status,403)
assert.equal((await call(a,{id:first,starred:true},b)).status,403)
assert.equal((await call(a,{id:first,starred:true},a,'https://other.invalid')).status,403)
assert.equal((await call(a,{id:other,starred:true})).status,404)
assert.equal((await call(a,{id:first,starred:1})).status,400)
assert.equal((await call(a,{legacy:[first,'bad']})).status,400)
assert.equal((await call(a,{legacy:Array(51).fill(first)})).status,400)
assert.equal(records.size,0)
const migration = await call(a,{legacy:[first,other,image,audio,first]})
assert.deepEqual(migration.body.accepted,[first,image,audio])
assert.equal(records.size,3)
assert.deepEqual((await call(b)).body.favorites,[])
assert.equal((await call(b,{id:other,starred:true})).status,200)
await Promise.all([call(a,{id:first,starred:false}),call(a,{id:second,starred:true})])
await call(a,{id:second,starred:true})
await call(a,{legacy:[first,image]})
const refreshed = await call(a)
assert.equal(refreshed.headers['Cache-Control'],'private, no-store')
assert.deepEqual(refreshed.body.favorites.sort(),[audio,image,second].sort())
assert.deepEqual((await call(b)).body.favorites,[other])
assert.equal(records.size,5)
for (const r of records.values()) {
  assert.equal(r.session_id,null)
  assert.deepEqual(Object.keys(r.metadata).sort(),['asset','starred'])
}
const badId = randomUUID()
records.set(badId,{...records.values().next().value,id:badId,metadata:{asset:other,starred:true}})
const many=Array.from({length:501},()=>randomUUID())
for(const id of many) assets.videos.set(id,a)
for(let i=0;i<many.length;i+=50) assert.equal((await call(a,{legacy:many.slice(i,i+50)})).status,200)
assert.deepEqual((await call(a)).body.favorites.sort(),[audio,image,second,...many].sort())
fixture.offline(true)
assert.equal((await call(a)).status,503)
assert.equal((await call(a,{id:image,starred:false})).status,503)
console.log('PASS favorites API · owner, origin, per-asset writes, legacy merge, removals, 2 pages, false records, unavailable store')

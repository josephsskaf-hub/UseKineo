import assert from 'node:assert/strict'
import { NextRequest, NextResponse } from 'next/server.js'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const { ScreeningRoom } = load('@/lib/originals/room')
const { ORIGINALS_PREVIEW, cartoonStory, filmStory, viewerIdea, artwork, tally, sameChoices } = load('@/lib/originals/story')
const { cartoonMemory, nextCartoonIdeas, nextCartoonDraft } = load('@/lib/kidsCartoon/cartoonSequel')
const { nextEpisodeLine } = load('@/lib/kidsCartoon/seriesPlan')
const { matchDirection,filmDirections } = load('@/lib/growth/filmDirections')
const id='90000000-0000-4000-8000-000000000001'
const user='11111111-2222-4333-8444-555555555555'
const media='https://fixture.supabase.co/storage/v1/object/public/renders/'+user+'/story.mp4'
const film = filmStory('Ship at sea')
assert.equal(ORIGINALS_PREVIEW,false)
assert.equal(tally([3,3,2]).leader,-1)
assert.equal(tally([0,0,0]).leader,-1)
assert.equal(tally([2,4,1]).leader,1)
assert.equal(tally([1,1,1]).percent.reduce((a,b)=>a+b),100)
const memory=cartoonMemory({character:'lumi',language:'en',captions:true,duration:35,script:'Lumi met Fynn. The lantern went dark.'})
const cartoon=cartoonStory(memory)
assert.equal(artwork(cartoon),'forest')
assert.equal(artwork(film),'sea')
assert.equal(artwork(filmStory('Train to Lisbon')),null)
for(const story of [cartoon,film,filmStory('Train to Lisbon'),filmStory('PRIVATE LINE 7')]){
  const ideas=story.paths.map((path,i)=>{
    const text=viewerIdea(story,i)
    assert(text.includes(path.hint) && text.length>path.hint.length)
    assert(!/Fynn|PRIVATE LINE|Lisbon/.test(text))
    return text
  })
  assert.equal(new Set(ideas).size,3)
  assert.throws(()=>viewerIdea(story,3))
}
for (const [i,path] of cartoon.paths.entries()) {
  const choice=nextCartoonIdeas(memory,'en')[i]
  assert.equal(choice.hint,path.hint)
  const draft=nextCartoonDraft(memory,choice,'draft',nextEpisodeLine(id,memory.character))
  assert(draft.idea.includes('Fynn') && draft.idea.includes('Lumi') && draft.idea.includes('lantern went dark'))
  assert.equal(JSON.parse(draft.series).line.parent,id)
  assert.equal(draft.stage,'idle')
  assert.equal(matchDirection(filmDirections('Ship at sea')[i].id, film.paths[i].hint), film.paths[i].hint)
}
assert(!sameChoices(film,cartoon))
assert(!sameChoices(film,filmStory('A night train')))
for (const story of [cartoon,film]) {
  let now=0
  const store=new ScreeningRoom(()=>now)
  assert.equal(store.start(user,id,media,'',story),null)
  assert.equal(store.start(user,id,media,'Name',{...story,paths:[]}),null)
  const r=store.start(user,id,media,'Name',{...story,secret:'private'})
  assert.match(r.token,/^[0-9a-f]{64}$/)
  assert.equal(store.start(user,id,media,'Name',story).token,r.token)
  assert.equal(store.start(user,id,media,'Changed',story),null)
  assert.equal(store.status('other',id),null)
  assert.equal(store.guest('unknown','browser'),null)
  assert.equal(store.guest(r.token,'browser',0),null)
  const watch=store.guest(r.token,'browser')
  for (const privateBit of ['Fynn','lantern went dark','private',id,user,media,r.token,'totals']) {
    assert(!JSON.stringify(watch).includes(privateBit))
  }
  assert.equal(store.source(r.id,'uninvited'),null)
  assert.equal(store.source(r.id,'browser'),media)
  for (const bad of [3,-1,1.5,null,'1']) assert.equal(store.guest(r.token,'browser',bad),null)
  assert.equal(store.guest(r.token,'browser',1).voted,1)
  assert.equal(store.guest(r.token,'browser',0).voted,1)
  assert.deepEqual([...store.status(user,id).totals],[0,1,0])
  assert.equal(store.revoke('other',id,r.id),false)
  assert(store.revoke(user,id,r.id))
  assert.equal(store.guest(r.token,'browser'),null)
  assert.equal(store.source(r.id,'browser'),null)
  const newer=store.start(user,id,media,'New invitation',story)
  assert.notEqual(r.token,newer.token)
  assert(!store.revoke(user,id,r.id))
  assert.equal(store.guest(newer.token,'browser').voted,undefined)
  now=7*86400000-1
  assert.equal(store.source(newer.id,'browser'),media)
  now++
  assert.equal(store.guest(newer.token,'browser',1),null)
  assert.equal(store.source(newer.id,'browser'),null)
  assert.equal(store.status(user,id),null)
}

let caller,src=media,requests=0
function routes(mode, enabled){
  const db={auth:{getUser:async()=>({data:{user:caller && {id:caller}}})},from(table){
    assert.equal(table,'videos')
    const filters={}
    return {select(){return this},eq(k,v){filters[k]=v;return this},async maybeSingle(){
      return {data:filters.id===id && filters.user_id===user && filters.status==='completed'?{video_url:src}:null}
    }}
  }}
  return createOfflineLoader({
    env:{NODE_ENV:mode,NEXT_PUBLIC_KINEO_ORIGINALS_PREVIEW:enabled,NEXT_PUBLIC_SUPABASE_URL:'https://fixture.supabase.co'},
    globals:{Headers,Response,fetch:async(url,opts)=>{
      requests++
      assert.equal(url,media)
      assert.equal(opts.redirect,'error')
      assert.equal(opts.headers.Range,'bytes=0-2')
      return new Response('abc',{status:206,headers:{'Content-Range':'bytes 0-2/6'}})
    }},
    mocks:{'@/lib/supabase/server':{createClient:()=>db},'next/server':{NextResponse}},
  })('@/app/api/originals/route')
}
const start={action:'start',film:id,story:film,title:'The empty ship',consent:true}
const req=(body, cookie='', host='localhost:3000', origin='http://'+host)=>new NextRequest('http://'+host+'/api/originals',{
  method:'POST',headers:{host,origin,'content-type':'application/json',cookie},body:JSON.stringify(body),
})
const get=(key,cookie='')=>new NextRequest('http://localhost:3000/api/originals?id='+key,{headers:{host:'localhost:3000',cookie,range:'bytes=0-2'}})
for (const api of [routes('production','1'),routes('development','0')]){
  assert.equal((await api.POST(req(start))).status,404)
  assert.equal((await api.GET(get('missing'))).status,404)
}
const api=routes('development','1')
assert.equal((await api.POST(req(start,'','example.com'))).status,404)
assert.equal((await api.POST(req(start,'','localhost:3000','https://example.com'))).status,403)
assert.equal((await api.POST(req(start))).status,401)
caller='another'
assert.equal((await api.POST(req(start))).status,404)
caller=user
assert.equal((await api.POST(req({...start,consent:false}))).status,400)
for (const bad of [media.replace(user,'other'),media.replace('fixture.','other.'),'https://example.com/file.mp4']){
  src=bad
  assert.equal((await api.POST(req(start))).status,422)
}
src=media
const {room}=await (await api.POST(req(start))).json()
caller=null
const view=await api.POST(req({action:'watch',token:room.token}))
assert.match(view.headers.get('cache-control'),/no-store/)
const cookie=view.headers.get('set-cookie').split(';')[0]
assert.equal((await api.GET(get(room.id))).status,404)
const partial=await api.GET(get(room.id,cookie))
assert.equal(partial.status,206)
assert.equal(await partial.text(),'abc')
const vote={action:'vote',token:room.token,vote:2}
assert.equal((await api.POST(req(vote))).status,400)
assert.equal((await api.POST(req(vote,cookie))).status,200)
const remove={action:'remove',film:id,id:room.id}
caller='another'
assert.equal((await api.POST(req(remove))).status,404)
caller=user
assert.equal((await api.POST(req(remove))).status,200)
assert.equal((await api.POST(req(vote,cookie))).status,404)
assert.equal((await api.GET(get(room.id,cookie))).status,404)
assert.equal(requests,1)
console.log('PASS Originals · owner/guest, consent, private fields, 3+3 paths, tallies, duplicate, tie, expiry, revocation, media range, production off')

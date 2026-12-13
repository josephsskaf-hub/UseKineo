// Offline. Isolated clients receive only the rows belonging to their own Library.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
const {loader,read}=createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const load=loader({})
const {cartoonSeriesReceipt:issue,attachCartoonSeries:attach}=load('lib/library/cartoonSeriesServer')
const {nextEpisodeLine}=load('lib/kidsCartoon/seriesPlan')
const {cartoonMemory,nextCartoonDraft,nextCartoonIdeas}=load('lib/kidsCartoon/cartoonSequel')
const [first,second,third,other]=Array.from({length:4},()=>randomUUID())
const owner=randomUUID(),secret=randomUUID()
const films=[first,second,third,other].map((id,i)=>({id,canCheckCartoon:true,status:'completed',created_at:new Date(1000*(i+1)).toISOString(),video_url:'fixture'})).reverse()
const raw=films.map(f=>({render_id:'r-'+f.id}))
const birth={kids_cartoon:{character:'lumi',captions:true}}
const rec=(id,parent,user=owner)=>({render_id:'r-'+id,...issue(secret,user,'r-'+id,birth,parent)})
const list=[rec(third,second),rec(second,first)]
const fresh=async(rows,user=owner,collection=films)=>{
  const res=structuredClone(collection)
  const query={from(k){assert.equal(k,'events');return this},select(s){assert.ok(s.includes('cartoon_series'));return this},
    eq(k,v){if(k==='user_id')assert.equal(v,user);return this},not(){return this},order(){return this},limit(){return this},
    abortSignal(){return Promise.resolve({data:rows})}}
  await attach(query,user,secret,res,raw,false)
  return res.map(x=>x.episodeLine)
}
const remote=await fresh(list)
assert.deepEqual(remote,[undefined,{root:first,parent:second,part:3,character:'lumi'},{root:first,parent:first,part:2,character:'lumi'},undefined])
const memory=cartoonMemory({character:'lumi',language:'en',duration:35,script:'Lumi and Fynn. A seed glows.',captions:true})
for(const choice of nextCartoonIdeas(memory,'en')){
  const draft=nextCartoonDraft(memory,choice,randomUUID(),nextEpisodeLine(third,'lumi',remote[1]))
  assert.deepEqual(JSON.parse(draft.series).line,{root:first,parent:third,part:4,character:'lumi'})
  assert.match(draft.idea,/Lumi & Fynn/)
}
const empty=new Array(4).fill(undefined)
assert.deepEqual(await fresh(list,randomUUID()),empty)
assert.deepEqual(await fresh([{...list[0],render_id:'r-'+other}]),empty)
assert.deepEqual(await fresh([rec(first,third)]),empty)
assert.deepEqual(await fresh([rec(third,randomUUID())]),empty)
assert.deepEqual(await fresh([{...list[0],cartoon_series:{...list[0].cartoon_series,character:'tico'}}]),empty)
assert.deepEqual(await fresh([null,{},rec(other,other)]),empty)
assert.deepEqual(issue(secret,owner,'fixture',{},first),{})
assert.deepEqual(issue(secret,owner,'fixture',birth,'bad'),{})
assert.ok(!JSON.stringify(list[1]).includes(first))
const missing=structuredClone(films)
missing[3].video_url=null
assert.deepEqual(await fresh([list[1]],owner,missing),empty)
const local=structuredClone(films)
await attach({from(){throw Error('offline')}},owner,secret,local,raw,false)
assert.deepEqual(local,films)
assert.match(read('app/api/compose/route.ts'),/cartoonSeriesReceipt\(serviceRoleKey, authenticatedUserId, renderId, cinematicBirthClaim\?\.response, body.cartoon_parent\)/)
assert.match(read('components/kidsCartoon/KidsCartoonTemplate.tsx'),/cartoon_parent: r.line.parent/)
assert.match(read('lib/library/libraryEpisode2Server.ts'),/attachCartoonSeries\(reader, userId, svcKey, films, rawRows, coraAllowed\)/)
console.log('PASS · device A receipts → fresh device B, chapters 1→2→3→4. Different owner, forged cast/render, unknown parent, missing video, cycles, non-cartoon and outage isolated.')

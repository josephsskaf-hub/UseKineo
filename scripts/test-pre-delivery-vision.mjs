import assert from 'node:assert/strict'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const file = 'lib/cinematic/preDeliveryVision.ts'
const frames = Array.from({length:16},(_,i) => 'https://v3.fal.media/private-'+i)
const test = n => 'offline-example-'+n
const source = (path,s) => path.endsWith('preDeliveryVision.ts')
  ? s.replace(/(15|35|60): '[0-9a-f]{64}'/g, (_,n) => n+": '"+crypto.createHash('sha256').update(test(n)).digest('hex')+"'")
  : s
const calls = []
let response, jobKey, reserved, writes
const api = createOfflineLoader({source, env:{OPENAI_API_KEY:'offline'},
  mocks:{'@/lib/internalAccounts':{contaDaCasaExata: e => e === 'pilot'}},
  globals:{AbortSignal,Date:class extends Date { static now(){return Date.parse('2026-12-14T03:00:00Z')} },
    fetch: async (url, init) => {
      assert.equal(url,'https://api.openai.com/v1/chat/completions')
      calls.push(JSON.parse(init.body))
      if(response === 'offline') throw new Error('timeout')
      return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(response)}}]})}
    }}
})(file)
const db = { from(table) {
  const filters = {}
  return {
    select(){return this}, eq(k,v){filters[k]=v;return this}, abortSignal(){return this},
    maybeSingle(){
      if(table==='mcp_studio_jobs'){
        assert.equal(filters.user_id,'me')
        assert.equal(filters.generation_id,'original')
        assert.equal(filters.engine,'seedance')
        return {data:{idempotency_key:jobKey}}
      }
      return {data:{metadata:reserved}}
    },
    insert(row){
      if(reserved) return {abortSignal:()=>({error:{code:'23505'}})}
      reserved = row.metadata
      writes.push(row)
      return this
    },
    update(row){reserved=row.metadata;writes.push(row);return this},
  }
}}
const start = Date.parse('2026-12-14T03:00:00Z')
const {reviewBeforeDelivery: run,readVisualVerdict: parse,sampleVisualFrames: sample}=api
for (const n of [15,35,60]){
  const count=n===15?8:12
  const urls=sample(n,frames)
  assert.equal(urls.length,count)
  assert.equal(urls[0],frames[0])
  assert.equal(urls.at(-1),frames.at(-1))
  assert.equal(sample(n,frames.slice(0,7)).length,0)
  assert.equal(sample(n,frames.map(()=>frames[0])).length,0)
  assert.equal(sample(n,['https://fal.media.attacker.example/test',...frames.slice(1)]).length,0)
  const input={db,userId:'me',email:'pilot',generation:'original',ordered:n,actual:n,story:'private story',
    urls:frames,cached:false,prior:null,started:start}
  reserved=null; writes=[]; jobKey='other'
  const base=calls.length
  assert.equal(await run(input),'skip')
  jobKey=test(n)
  assert.equal(await run({...input,email:'external'}),'skip')
  assert.equal(await run({...input,started:start-52500}),'skip')
  assert.equal(await run({...input,cached:true}),'skip')
  assert.equal(writes.length,0)
  assert.equal(calls.length,base)
  response={seen:count,outfits:'?'.repeat(count),costumeChanges:[],padding:"0".repeat(count),hats:"?".repeat(count),rooms:"?".repeat(count),resets:[],visual_tenths:96,findings:[{code:n===15?'identity':n===35?'costume':'location',from:1,to:count,extra:'private note'}]}
  if (n===60) {
    const costume={...response,findings:[],hats:'11???????11?',outfits:'AA???????BB?',resets:[8]}
    assert.equal(parse(costume,count).findings[0].code,'costume')
    assert.equal(parse(costume,count).findings[0].to,10)
    assert.equal(parse({...costume,costumeChanges:[10]},count).verdict,'clear')
    assert.equal(parse({...costume,outfits:'AA???????AA?'},count).verdict,'clear')
    assert.equal(parse({...costume,outfits:''},count),null)
    const observed={...response,findings:[],padding:'000000111000'}
    assert.equal(parse(observed,count).findings[0].code,'framing')
    assert.equal(parse(observed,count).findings[0].from,7)
    assert.equal(parse({...observed,padding:'111111111111'},count).verdict,'clear')
    assert.equal(parse({...observed,padding:'000000?10000'},count).verdict,'clear')
  }
  const replay = {...response,findings:[],hats:'11?00'.padEnd(count,'?'),rooms:'AA?BB?A'.padEnd(count,'?')}
  assert.equal(parse(replay,count).findings.map(f=>f.code).join(','),'costume,location')
  assert.equal(parse({...replay,resets:[4,7]},count).verdict,'clear')
  assert.equal(parse({...replay,hats:'?'},count),null)
  assert.equal(parse({...replay,rooms:'?'},count),null)
  assert.equal(parse({...response,seen:count-1},count),null)
  assert.equal(parse({...response,visual_tenths:102},count),null)
  assert.equal(parse({...response,findings:[{code:'identity',from:1,to:1}]},count),null)
  assert.equal(parse({...response,findings:[{code:'prop',from:1,to:count+1}]},count),null)
  assert.equal(parse({...response,findings:[]},count).verdict,'clear')
  assert.equal(await run(input),'done')
  assert.equal(reserved.verdict,'flagged')
  assert.equal(reserved.findings[0].to,count)
  assert.equal(calls.at(-1).messages[1].content.length,count+1)
  assert.equal(await run(input),'skip')
  assert.equal(calls.length,base+1)
  assert.doesNotMatch(JSON.stringify(writes),/private|fal\.media|pilot@/)
  reserved=writes[0].metadata
  assert.equal(await run({...input,cached:true}),'wait')
  assert.equal(await run(input),'wait')
  reserved=null
  assert.equal(await run({...input,prior:'failed'}),'done')
  assert.equal(reserved.verdict,'existing_gate')
  assert.equal(calls.length,base+1)
  reserved=null;response='offline'
  assert.equal(await run(input),'done')
  assert.equal(reserved.verdict,'unverified')
  console.log(n,'OK - selection, isolation, continuity, privacy, missing evidence, race, existing gate')
}
const route=fs.readFileSync('app/api/compose/status/[renderId]/route.ts','utf8')
const review=route.indexOf('await reviewBeforeDelivery(')
assert.ok(review>0 && review>route.indexOf("if (nudez.acao === 'barra')") && review<route.indexOf('let creditsDeducted ='))
assert.match(route,/nudez\.veredito === 'limpo'.*prepaidCinematicClaim\?\.userId === user\.id/)

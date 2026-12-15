// Offline regression. Exercise the actual writer POST and the narration gates without paid calls.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const {loader,read} = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const story = 'Cora the brown capybara and Mia, a cheerful golden squirrel, wanted one more show. But where were the puppets? Cora reached into her teal satchel. The little golden key was glowing! Mia brushed the leaves aside with her big, fluffy golden tail. She spotted a keyhole in the old tree. Cora turned the key. A tiny door opened onto a sparkling sea. They spun their striped top, and the waves danced to the music. Cora and Mia took turns telling stories with their new ocean stage. What would you show next?'
const long = story + ' ' + 'The two friends waved to the little fish and then they went home together. '.repeat(2).trim()
const short = story.replace('Mia brushed the leaves aside with her big, fluffy golden tail. She', 'Mia')
const request = {character:'cora', duration:35, language:'en', idea:'They took turns keeping the show going. Continue with Cora & Mia (golden squirrel). A golden key appears. It fits a tree trunk. A tiny door opens onto the sea.'}
let queue = []
let calls = 0
const yes = async () => ({ok:true})
const stubs = {
  '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'fixture',email:'test@example.invalid'}}})}})},
  '@/lib/internalAccounts':{isConfirmedFounder:()=>true,isInternalEmail:()=>true,contaDaCasaExata:()=>false},
  '@/lib/kidsVenda/planoDoDesenho':{kidsAcessoAoDesenho:yes,kidsRecusaDeAcesso:()=>null},
  '@/lib/safety/topicModeration':{moderateTopic:yes}, '@/lib/safety/contentModeration':{moderateContent:yes},
  '@/lib/modelRefusal':{looksLikeModelRefusal:()=>false}, '@/lib/serverEvents':{writeServerEvent:async()=>{}},
  '@/lib/openai':{openai:{chat:{completions:{create:async()=>{calls++; return {choices:[{message:{content:queue.shift()}}]}}}}}},
}
const route = 'app/api/kids-cartoon/story/route.ts'
const load = loader(stubs)
const { POST } = load(route)
const {speechRateFor,narrationFitAt} = load('lib/speechRate')
const {selectPersonaForScript} = load('lib/narration/niche-mapping')
const {recusaPorFalaMaior1112} = load('lib/durationFollowsScript')
function admit(text) {
  const p=selectPersonaForScript(text,load('lib/kidsCartoon/kidsCartoon').KIDS_NARRATION_VERTICAL,'cinematic','en')
  const fit=narrationFitAt(text,35,speechRateFor({family:'classic',language:'en',voice:p.voice,personaSpeed:p.defaultSpeed}))
  return !fit.ok?'short':recusaPorFalaMaior1112({speechSeconds:fit.speech,requestedSeconds:35,duracoes:[15,35,60]})?'long':'fits'
}
async function run(handler, drafts, duration=35) {
  calls=0
  queue=drafts.slice()
  const r=await handler({json:async()=>({...request,duration})})
  return {code:r.status, ...await r.json()}
}
assert.equal(admit(story),'fits')
assert.equal(admit(short),'short')
assert.equal(admit(long),'long')
for(const first of [long,short,story]){
  const r=await run(POST,[first,story])
  assert.equal(r.code,200,JSON.stringify(r).slice(0,150))
  assert.equal(calls,first===story?1:2)
  assert.equal(r.script,story)
}
assert.equal((await run(POST,[long,long])).code,502)
assert.equal(calls,2)
for (const seconds of [30,35,45,60]) {
  const { min, max }=load('lib/kidsCartoon/cartoonVoiceBand35').cartoonVoiceBand35(story,'en',seconds)
  const fitting=Array(3).fill(story).join(' ').split(' ').slice(0,Math.floor((min+max)/2)).join(' ')+'.'
  const generated=await run(POST,['Cora is home.',fitting],seconds)
  assert.equal(generated.code,200,seconds+'s writer')
  assert.equal(generated.script,fitting)
  assert.equal(calls,2)
}
const legacy=loader(stubs,{[route]:read(route).replace('if (isMultiBlockDuration(duration)) return cartoonVoiceBand35(idea, language, duration)','').replace('isMultiBlockDuration(request.duration) ? cartoonVoiceBand35(texto, request.language, request.duration) : null','null')})(route).POST
assert.equal((await run(legacy,[long,story])).script,long)
const fifteen=story.split(' ').slice(0,39).join(' ')+'.'
const control=await run(legacy,[fifteen],15)
assert.equal(control.code,200)
assert.deepEqual(await run(POST,[fifteen],15),control)
console.log('PASS · 35s long/short → one rewrite, fitting script unchanged, no truncation, double miss closed, old mismatch reproduced, 15s unchanged.')

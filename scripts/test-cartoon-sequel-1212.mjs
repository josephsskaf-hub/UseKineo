// Offline. No credentials, rendering, analytics or external requests.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
const require = createRequire(import.meta.url)
const { loader, read } = require('../docs/recreate-0911/test-recreate.cjs')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const load = loader({ '@/lib/analytics': {} })
const { cartoonMemory, nextCartoonIdeas, nextCartoonDraft } = load('lib/kidsCartoon/cartoonSequel')
const { readSeries, episodeIdea } = load('lib/kidsCartoon/seriesPlan')
const { saveCartoonReturn, readCartoonReturn } = load('lib/kidsCartoon/cartoonReturnDraft')
const { validateKidsCartoonRequest, kidsStoryWriterPrompt, cartoonCharacters } = load('lib/kidsCartoon/kidsCartoon')
const Sequel = load('components/kidsCartoon/CartoonSequel').default
const storage = new Map()
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
  getItem: id => storage.get(id), setItem: (id, value) => storage.set(id, value), removeItem: id => storage.delete(id),
} })
const end = 'A tiny moon glows above the forest.'
const input = { character: 'lumi', duration: 35, language: 'en', captions: false,
  script: 'Lumi and Fynn share the lantern. ' + end + ' Kindness makes us brave. Can you share?' }
const memory = cartoonMemory(input)
assert.deepEqual(memory.cast, ['lumi', 'fynn'])
assert.equal(memory.ending, end)
assert.equal(nextCartoonIdeas(memory, 'en')[0].title, 'The fallen moon')
assert.deepEqual(cartoonMemory({ ...input, script: 'Fynne and Lumina.' }).cast, ['lumi'])
assert.deepEqual(cartoonMemory({ ...input, language:'pt', script: 'Lumi trouxe uma pipa. Pipa de papel voa no céu.' }).cast, ['lumi'])
for (const bad of [{ character: 'cora' }, { character:'forged' }, { language:'zz' }, { script:'' }, { captions:'yes' }, { duration:60 }]) {
  assert.equal(cartoonMemory({ ...input, ...bad }), null)
}
assert.equal(cartoonMemory({ ...input, character:'cora' }, true).character, 'cora')
for (const surface of ['library','delivery']) {
  const html = renderToStaticMarkup(React.createElement(Sequel, { memory, surface, onChoose: assert.fail }))
  assert.equal(html.match(/data-cartoon-choice=/g)?.length, 3)
  assert.match(html, /Lumi &amp; Fynn/)
  assert.ok(html.includes(end))
  assert.doesNotMatch(html, /\/create\/film|\/api\/|checkout|<form/)
}
let count = 0
for (const lead of cartoonCharacters()) for (const [language, ending] of [
  ['en', end], ['pt','Um floco de neve.'], ['es','La orilla del río.'], ['ja','星'.repeat(350)+'。'],
]) for (const duration of [15,35]) {
  const m = cartoonMemory({ ...input, character: lead.id, duration, language, script: 'Fynn joins in. '+ending })
  const choices = nextCartoonIdeas(m, language === 'ja' ? 'en' : language)
  assert.equal(choices.length, 3)
  assert.equal(new Set(choices.map(c => c.idea)).size, 3)
  for (const choice of choices) {
    const id = randomUUID()
    const draft = nextCartoonDraft(m, choice, id)
    assert.ok(saveCartoonReturn(id, 'owner', draft))
    assert.equal(readCartoonReturn(id, 'other'), null)
    assert.equal(readCartoonReturn(id, null), null)
    const restored = readCartoonReturn(id,'owner')
    assert.equal(restored.idea, episodeIdea(readSeries(restored.series), 1))
    assert.equal(restored.stage,'idle')
    assert.equal(restored.script,'')
    assert.equal(restored.character,lead.id)
    assert.equal(restored.duration,duration)
    assert.equal(restored.language,language)
    assert.equal(restored.captions,false)
    assert.ok(restored.idea.length <= 300 && restored.idea.includes(lead.name) && restored.idea.includes('Fynn'))
    const request = validateKidsCartoonRequest(restored)
    assert.ok(request.ok)
    const prompt = kidsStoryWriterPrompt({ request: request.value, minWords:25, maxWords:40 })
    assert.ok(prompt.user.includes('Fynn') && prompt.system.includes(lead.name))
    count++
  }
}

const db = {}
const owner = 'synthetic-owner'
const base = { userId:owner, status:'settled', response:{ kids_cartoon:{ character:'lumi', captions:false },
  requested_duration:35, language:'en', voiceover_script:input.script, scene_captions:['Different.'] } }
const file = 'lib/library/cartoonSequelServer.ts'
async function verified(claim, source=read(file)) {
  const reader = loader({ '@/lib/cinematic/claim': { loadSettledCinematicClaimForRender: async args => {
    assert.deepEqual(args,{ db, userId:owner, secret:'synthetic',renderId:'render' })
    return { ok:true, claim }
  } } }, { [file]:source })(file)
  return reader.readCartoonMemory(db,owner,'render','synthetic',false)
}
assert.deepEqual(await verified(base),memory)
for (const invalid of [null,{...base,userId:'other'},{...base,status:'released'},{...base,response:null},
  {...base,response:{...base.response,kids_cartoon:null}},
  {...base,response:{...base.response,kids_cartoon:{character:'cora',captions:true}}}]) {
  assert.equal(await verified(invalid),null)
}
for (const [token,invalid] of [['receipt.claim.userId !== userId',{...base,userId:'other'}],
  ["receipt.claim?.status !== 'settled'",{...base,status:'released'}]]) {
  const mutant = read(file).replace(token,'false')
  assert.notEqual(mutant,read(file))
  assert.deepEqual(await verified(invalid,mutant),memory)
}

// Older library items are fetched on demand. Simulate a private video and
// a different owner through the real GET with no connected database.
const id = randomUUID()
let actor = owner, calls = 0
const query = {
  select(){return this}, eq(k,v){this.filters[k]=v;return this},
  async maybeSingle(){
    assert.deepEqual(this.filters,{user_id:actor,id,status:'completed'})
    return {data:actor === owner ? {render_id:'render',video_url:'sample'} : null}
  },
}
const env = process.env
try {
  process.env = { NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY:'synthetic' }
  const {GET} = loader({
    '@/lib/internalAccounts':{isConfirmedFounder:()=>false},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:actor?{id:actor}:null}})},from:table=>{
      assert.equal(table,'videos');return {...query,filters:{}}
    }})},
    '@supabase/supabase-js': {createClient:()=>db},
    '@/lib/cinematic/claim': {loadSettledCinematicClaimForRender:async args=>{
      assert.equal(args.userId,owner);assert.equal(args.renderId,'render');calls++;return {ok:true,claim:base}
    }},
  })('app/api/library/cartoon-sequel/route')
  const get = video=>GET(new Request('https://example.invalid/api/library/cartoon-sequel?video='+video))
  assert.equal((await get('bad')).status,400)
  const response = await get(id)
  assert.match(response.headers.get('cache-control'),/no-store/)
  assert.deepEqual(await response.json(),memory)
  actor='other'
  assert.equal((await get(id)).status,404)
  actor=null
  assert.equal((await get(id)).status,401)
  assert.equal(calls,1)
} finally { process.env=env }
console.log('OK: '+count+' choices through draft and writer, two surfaces, signed receipt boundary, private GET, two mutants')

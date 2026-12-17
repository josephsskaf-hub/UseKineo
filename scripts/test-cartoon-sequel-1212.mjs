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
const { cartoonBeats } = load('lib/kidsCartoon/reviewBeats')
const dragon = 'Fynn enters the meadow. He puffs smoke. He finds a candle. Fynn lights the candle. Fynn giggles and grins, feeling proud. Fynn realized trying something new can be fun. What would you try?'
assert.deepEqual(cartoonBeats(dragon), ['Fynn enters the meadow.', 'He finds a candle.', 'Fynn lights the candle.'])
assert.deepEqual(cartoonBeats('A pergunta?'), ['A pergunta?'])
assert.deepEqual(cartoonBeats('誰が来た？猫が来た。'), ['猫が来た。'])
const key = 'Fynn encontra uma chave. Fynn abre a porta azul. Uma borboleta passa pela porta. Ela pousa no nariz do dragãozinho.'
assert.deepEqual(cartoonBeats(key, 15), ['Fynn encontra uma chave.', 'Fynn abre a porta azul. Uma borboleta passa pela porta.', 'Ela pousa no nariz do dragãozinho.'])
assert.equal(cartoonBeats(dragon, 15).join(' '), dragon)
assert.equal(cartoonBeats('誰が来た？猫が来た。ねこが走る。どこへ？', 15).join(''), '誰が来た？猫が来た。ねこが走る。どこへ？')
assert.deepEqual(cartoonBeats(key, 35), cartoonBeats(key))
assert.deepEqual(cartoonBeats('', 15), [])
const candle = cartoonMemory({...input, character:'fynn', script:dragon})
assert.match(candle.ending, /lights the candle/)
assert.equal(nextCartoonIdeas(candle, 'en')[0].title, 'A wish with wings')
assert.deepEqual(candle.cast, ['fynn'])

assert.deepEqual(memory.cast, ['lumi', 'fynn'])
assert.equal(memory.ending, end)
assert.equal(nextCartoonIdeas(memory, 'en')[0].title, 'The fallen moon')
assert.ok(nextCartoonIdeas({...memory, ending:'At the oak door.'}, 'en').every(c =>
  c.idea.includes('Same place and props.') && c.idea.includes('At the oak door.')))
assert.deepEqual(cartoonMemory({ ...input, script: 'Fynne and Lumina.' }).cast, ['lumi'])
assert.deepEqual(cartoonMemory({ ...input, language:'pt', script: 'Lumi trouxe uma pipa. Pipa de papel voa no céu.' }).cast, ['lumi'])
for (const bad of [{ character: 'cora' }, { character:'forged' }, { language:'zz' }, { script:'' }, { captions:'yes' }, { duration:31 }, { duration:44 }, { duration:90 }]) {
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
// Real collision pattern: catalog Mia is a girl, this guest is a squirrel.
// No prompts, titles or cast in the funnel. A hidden tab isn't an impression.
for (const surface of ['library','delivery']) {
  const events=[], chosen=[]
  let effect, report, changed
  const ref = {current:{}}
  const render = loader({
    react:{useState:()=>[undefined,()=>{}],useEffect:fn=>{ effect=fn },useRef:value=>value===null?ref:{current:value}},
    '@/lib/analytics':{trackClosedEvent:(...args)=>events.push(args)}
  })('components/kidsCartoon/CartoonSequel').default
  const videoId=randomUUID()
  const page=render({memory,surface,videoId,onChoose:c=>chosen.push(c)})
  const group=page.props.children.find(c=>c?.props?.className==='kcs12-choices')
  globalThis.document={visibilityState:'hidden',addEventListener:(_,fn)=>{changed=fn},removeEventListener:()=>{changed=null}}
  globalThis.IntersectionObserver=class {
    constructor(fn){report=fn}
    observe(node){assert.equal(node,ref.current)}
    disconnect(){}
  }
  try {
    const cleanup=effect()
    const show=ratio=>report([{isIntersecting:true,intersectionRatio:ratio}])
    show(1)
    document.visibilityState='visible'
    changed()
    show(.49)
    assert.equal(events.length,0)
    show(.5);show(1)
    const meta={video_id:videoId,surface,suggestion:'continue',format:'cartoon'}
    assert.deepEqual(events,[['film_next_step_shown',meta]])
    for(const [index,b] of group.props.children.entries()) {
      b.props.onClick()
      assert.deepEqual(events.at(-1),['film_next_step_clicked',{...meta,choice:index+1}])
    }
    assert.deepEqual(chosen,nextCartoonIdeas(memory,'en'))
    cleanup()
    assert.equal(changed,null)
    const orphan=render({memory,surface,videoId:'bad',onChoose:c=>chosen.push(c)})
    assert.equal(effect(),undefined)
    orphan.props.children.find(c=>c?.props?.className==='kcs12-choices').props.children[0].props.onClick()
    assert.equal(events.length,4)
    assert.equal(chosen.length,4)
  } finally {
    delete globalThis.document
    delete globalThis.IntersectionObserver
  }
}
const spin = 'With a happy twirl, Mia spun the top, and they both giggled as it whirled faster and faster.'
const cora = { ...input, character: 'cora', script:
  'Cora the capybara brought a spinning top. A new friend, Mia the squirrel, scampered over. ' + spin +
  ' Cora learned that sharing made playtime double the fun. Sharing with friends makes everyone smile. Do you like to share toys too?' }
const duo = cartoonMemory(cora, true)
assert.equal(duo.ending, spin)
assert.deepEqual(duo.cast, ['cora'])
assert.deepEqual(duo.guests, [{ name:'Mia', kind:'squirrel' }])
assert.equal(cartoonMemory(cora, false), null)
for (const surface of ['delivery', 'library']) {
  const html = renderToStaticMarkup(React.createElement(Sequel, { memory:duo, surface, onChoose:assert.fail }))
  assert.match(html, /Cora &amp; Mia \(squirrel\)/)
  assert.doesNotMatch(html, /mia\.webp|\(girl\)/i)
}
const lastScene = 'Cora and Mia took turns telling stories with their new ocean stage.'
const ocean = 'Cora the capybara was excited to visit her friend Mia, a cheerful golden squirrel. ' + lastScene +
  ' Sometimes, solutions come from unexpected places. What story would you tell with a magical door?'
const oceanCast = cartoonMemory({ ...cora, script:ocean }, true)
assert.deepEqual(oceanCast.guests, [{ name:'Mia', kind:'golden squirrel' }])
assert.equal(oceanCast.ending, lastScene)
for (const [language, script, label] of [
  ['en', ocean, 'Mia (golden squirrel)'],
  ['en', 'Mia the playful red squirrel joined Cora.', 'Mia (red squirrel)'],
  ['en', 'Mia is a golden squirrel. Cora waves to Mia.', 'Mia (golden squirrel)'],
  ['pt', 'Mia é uma esquilinha dourada. Cora acenou para Mia.', 'Mia (esquilinha dourada)'],
  ['es', 'Mia es una ardilla dorada. Cora saludó a Mia.', 'Mia (ardilla dorada)'],
  ['en', cora.script, 'Mia (squirrel)'],
  ['en', 'Cora the brown capybara met Mia the golden squirrel at the park. They took turns keeping the show going.', 'Mia (golden squirrel)'],
  ['pt', 'Mia, a esquilinha dourada, girou o pião. Cora sorriu.', 'Mia (esquilinha dourada)'],
  ['es', 'Cora vio a Mia la ardilla dorada. Bailaron juntas.', 'Mia (ardilla dorada)'],
  ['en', 'Leo the little fox found a path. Cora followed.', 'Leo (little fox)'],
  ['en', 'Willa the white rabbit saw Cora. Then the rabbit hid.', 'Willa (white rabbit)'],
  ['en', 'Mia and Cora ran home.', 'Mia'],
]) {
  const m = cartoonMemory({ ...cora, language, script }, true)
  assert.deepEqual(m.cast, ['cora'])
  assert.equal(m.guests.length, 1)
  for (const choice of nextCartoonIdeas(m, language)) {
    const draft = nextCartoonDraft(m, choice, randomUUID())
    assert.equal(episodeIdea(readSeries(draft.series, true), 1), draft.idea)
    const req = validateKidsCartoonRequest(draft, true)
    assert.ok(req.ok)
    const prompt = kidsStoryWriterPrompt({request:req.value, minWords:25, maxWords:40})
    assert.ok(prompt.user.includes(label))
    assert.doesNotMatch(prompt.user,/Mia \(girl\)|Leo \(boy\)/)
  }
}
assert.deepEqual(cartoonMemory({ ...input,script:'Mia the girl found Lumi.' }).cast,['lumi','mia'])
assert.deepEqual(cartoonMemory({ ...input,script:'Mia is a girl. Lumi waves to Mia.' }).cast,['lumi','mia'])
for(const script of ['Mia is not a squirrel. Cora waved.', 'Mia é amiga de uma esquila. Cora sorriu.', 'Mia es una amiga de la ardilla. Cora canta.']) {
  const m = cartoonMemory({ ...cora, script },true)
  assert.equal(m.guests[0].kind,'')
}
const crowded = cartoonMemory({ ...input, script: 'Mia the golden squirrel, Leo the little fox, Willa the white rabbit, Emma the tiny mouse, Zora the little owl. ' + cartoonCharacters().map(c=>c.name).join(' ') + ' ' + 'x'.repeat(600) })
assert.ok(nextCartoonIdeas(crowded, 'en').every(choice => choice.idea.length <= 300 && choice.idea.includes('Mia (golden squirrel)')))
const memoryPath = 'lib/kidsCartoon/cartoonSequel.ts'
for (const [before, after, broken] of [
  ['if (kind && !Object.values', 'if (false && !Object.values', x => x.cast.includes('mia')],
  ['while (action.length', 'if (action.length', x => x.ending !== spin],
]) {
  const mutant = read(memoryPath).replace(before, after)
  assert.notEqual(mutant, read(memoryPath))
  assert.ok(broken(loader({}, { [memoryPath]:mutant })(memoryPath).cartoonMemory(cora, true)))
}

let count = 0
for (const lead of cartoonCharacters()) for (const [language, ending] of [
  ['en', end], ['pt','Um floco de neve.'], ['es','La orilla del río.'], ['ja','星'.repeat(350)+'。'],
]) for (const duration of [15,30,35,45,60]) {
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

// Each fork travels from the actual closing beat to three editable scenes.
for (const [language, hooks] of [
  ['en', ['lantern', 'shadow', 'candle', 'key', 'echo', 'hat', 'moon', 'snow', 'river', 'seed', 'other']],
  ['pt', ['lanterna', 'sombra', 'vela', 'chave', 'eco', 'chapéu', 'lua', 'neve', 'rio', 'semente', 'outro']],
  ['es', ['farol', 'sombra', 'vela', 'llave', 'eco', 'sombrero', 'luna', 'nieve', 'río', 'semilla', 'otro']],
]) {
  const titles = new Set()
  for (const hook of hooks) {
    const m = cartoonMemory({ ...input, language, script: 'Lumi & Fynn. ' + hook + '.' })
    for (const fork of nextCartoonIdeas(m, language)) {
      titles.add(fork.title)
      const draft = nextCartoonDraft(m, fork, randomUUID())
      const plan = readSeries(draft.series)
      assert.equal(plan.character, 'lumi')
      assert.equal(plan.previousEnding, hook + '.')
      assert.ok(plan.episodes[1].every(s => s.trim()))
      assert.ok(draft.idea.includes('Lumi & Fynn'))
      assert.equal(episodeIdea(plan, 1), draft.idea)
      assert.ok(validateKidsCartoonRequest(draft).ok)
    }
  }
  assert.equal(titles.size, 33)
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
let actor = owner, calls = 0, receipt = base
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
      assert.equal(args.userId,owner);assert.equal(args.renderId,'render');calls++;return {ok:true,claim:receipt}
    }},
  })('app/api/library/cartoon-sequel/route')
  const get = video=>GET(new Request('https://example.invalid/api/library/cartoon-sequel?video='+video))
  assert.equal((await get('bad')).status,400)
  const response = await get(id)
  assert.match(response.headers.get('cache-control'),/no-store/)
  assert.deepEqual(await response.json(),memory)
  const playback = id + '&include=playback'
  const play = await get(playback)
  assert.match(play.headers.get('cache-control'), /private, no-store/)
  assert.deepEqual(await play.json(), { owner, id, source: 'sample', cartoon: memory })
  assert.equal((await get(playback + '&video=' + id)).status, 400)
  assert.equal((await get(playback + '&include=setup')).status, 400)
  const setup = id + '&include=setup'
  assert.deepEqual(await (await get(setup)).json(),{cartoon:memory})
  receipt={...base,quality:'cinematic_ai',response:{requested_duration:60,duration:35,language:'es',
    aspect:'16:9',voiceover_script:'private',engine_used:'private'}}
  assert.deepEqual(await (await get(setup)).json(),{cartoon:null,
    settings:{engine:'seedance',seconds:60,language:'es',aspect:'16:9'}})
  assert.equal(await (await get(id)).json(),null)
  receipt={...receipt,userId:'other'}
  assert.deepEqual(await (await get(setup)).json(),{cartoon:null})
  actor='other'
  assert.equal((await get(playback)).status,404)
  assert.equal((await get(setup)).status,404)
  assert.equal((await get(id)).status,404)
  actor=null
  assert.equal((await get(playback)).status,401)
  assert.equal((await get(id)).status,401)
  assert.equal((await get(setup)).status,401)
  assert.equal(calls,6)
} finally { process.env=env }
console.log('OK: '+count+' choices through draft and writer, two surfaces, signed receipt boundary, private GET, four mutants including identity and closing lessons')

{
  const { nextEpisodeLine, rememberEpisode, episodeLinks } = load('lib/kidsCartoon/seriesPlan')
  const ls = {getItem(key){return this[key] ?? null},setItem(key,v){this[key]=v}}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:ls})
  const [first,other,second,third] = Array.from({length:4},()=>randomUUID())
  const next = nextEpisodeLine(first,'lumi')
  assert.equal(next.part,2)
  const plan = nextCartoonDraft(memory,nextCartoonIdeas(memory,'en')[0],randomUUID(),next)
  assert.equal(readSeries(plan.series).line.root,first)
  rememberEpisode(owner,second,'lumi',next)
  rememberEpisode(owner,second,'lumi',nextEpisodeLine(other,'lumi'))
  const follow = nextEpisodeLine(second,'lumi',episodeLinks(owner,'lumi').get(second))
  assert.deepEqual(follow,{part:3,parent:second,root:first,character:'lumi'})
  rememberEpisode(owner,third,'lumi',follow)
  assert.equal(episodeLinks(owner,'lumi').size,2)
  assert.equal(episodeLinks(owner,'fynn').size,0)
  assert.equal(episodeLinks('other','lumi').size,0)
  assert.equal(episodeLinks(null,'lumi').size,0)
  assert.equal(nextEpisodeLine('invalid','lumi'),undefined)
  assert.equal(nextEpisodeLine(second,'fynn',next),undefined)
  assert.equal(readSeries(JSON.stringify({...JSON.parse(plan.series),line:{...next,part:-1}})),null)
  ls.setItem=()=>{throw Error('quota')}
  rememberEpisode(owner,randomUUID(),'lumi',next)
  assert.equal(episodeLinks(owner,'lumi').size,2)
  console.log('OK: separate films, character, owner, invalid links, duplicate callbacks, quota and chapter 3')
}

// Synthetic only. No credentials, provider calls, purchases, users or renders.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const read = f => readFileSync(f, 'utf8').replace(/\r/g, '')
const load = createOfflineLoader()
const { parseUserScript } = load('lib/scriptParser.ts')
const { splitScriptToScenes } = load('lib/broll/scene-splitter.ts')
const { decidirPlanoDeBroll } = load('lib/cinematic/planoDeBroll.ts')
const { newShortPlan, joinWriterBeats, planMatchesScript } = load('lib/cinematic/shortScenePlan.ts')
const { seedanceShortMarkedScenes } = load('lib/durationByEngine.ts')
const { keepShortFilmSections } = load('lib/shortFilmScript.ts')
const writer = read('app/api/generate-script/route.ts')
const client = read('app/(dashboard)/generate/GenerateClient.tsx')
const fn = (text, name, context) => {
  const ast = ts.createSourceFile('source.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const found = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name.text === name)
  assert.ok(found, name)
  const js = ts.transpileModule(found.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  return Function(...Object.keys(context), js + '\nreturn ' + name)(...Object.values(context))
}
const build = fn(writer, 'buildSystemPrompt', {
  minWordsFor: () => 36, maxWordsFor: () => 52, regraDaDataReal: () => 'Today.',
  LANGUAGE_NAMES: { pt: 'Portuguese', es: 'Spanish' }
})
for (const lang of ['pt', 'en', 'es']) {
  const prompt = build(lang, 15, 3, .95, lang, null, { min: 31, max: 32 })
  assert.ok(prompt.includes('31-32 spoken words'))
  assert.doesNotMatch(prompt, /ESCALATION|RHYTHM|MICRO REWARD 3|36-52 spoken|[Uu]se em-dashes/)
  assert.equal((prompt.match(/^\w.*?: \[Pexels: FOOTAGE_CUE\]/gm) ?? []).length, 4)
  for (const sec of [30,35,45,60]) {
    assert.match(build(lang, sec, 3, .95, lang, null), /MICRO REWARD 3:/)
  }
}
const ordinary = { requested: true, seconds: 15, engine: 'cinematic_ai', pasted: false, forceAuthoring: false, dialogue: false, idea: 'Find a star' }
assert.equal(newShortPlan(ordinary), true)
for (const delta of [{ requested:false },{ pasted:true },{ dialogue:true },{ forceAuthoring:true },{ engine:'hollywood' },{ idea:'[Pexels: tree] A tree.' },{idea:'SCENE 1: tree'}, ...[30,35,45,60].map(seconds=>({seconds}))]) {
  assert.equal(newShortPlan({ ...ordinary, ...delta }), false)
}
const example = "HOOK: [Pexels: little dragon] Fynn carries a tiny lamp through the quiet sleeping village.\nMICRO REWARD 1: [Pexels: night sky] A bright star fades just above the red rooftops.\nMICRO REWARD 2: [Pexels: dark tree] Five sleepy birds hear his steps beside the apple tree.\nMICRO REWARD 3: [Pexels: wooden door] A tall door opens at the end of the path.\nESCALATION: [Pexels: glowing chest] Fynn opens the chest and finds a little star inside.\nRHYTHM: [Pexels: pale moon] The moon is pale above the very old yellow house.\nPAYOFF: [Pexels: lamp star] Fynn puts the little star into his lamp and smiles happily."
const frames = text => splitScriptToScenes(text).map((s,i) => ({ sceneNumber:i+1, narration:s.narration }))
const align = (plan, text) => {
  const parsed = parseUserScript(text)
  return decidirPlanoDeBroll({ blocosDoPlano:plan.length, falasDasCenas:seedanceShortMarkedScenes(parsed).map(s=>s.voiceover),
    falasDosBlocos:parsed.segments.map(s=>s.voiceover), verbatim:parsed.hasMarkers })
}
const four = keepShortFilmSections(example).script
// The legacy splitter folds RHYTHM into the previous line. Use a separate
// stale seven-scene draft to reproduce the observed counts, not its content.
const stalePlan = frames(example.replace('RHYTHM:', 'MICRO REWARD 4:'))
assert.equal(stalePlan.length,7)
assert.equal(parseUserScript(four).segments.length,4)
assert.equal(seedanceShortMarkedScenes(parseUserScript(four)).length,3)
assert.equal(align(stalePlan,four).motivo,'contagem_diferente')
assert.equal(align(frames(four),four).aplicar,false)
for (const lines of [
  null,
  ['Fynn vê a lua no lago.', 'O dragão abre a janela azul.', 'Uma estrela pousa na sua mão.', 'Fynn devolve a estrela ao céu.'],
  ['Tico ve la puerta azul.', 'Tico encuentra la llave dorada.', 'La llave abre la puerta.', 'Tico vuelve a casa con su mamá.'],
  ['Mia sees two lost birds.', 'Mia builds a wooden birdhouse.', 'The birds fly into their new home.', 'Mia smiles as they sing.'],
]) {
  let i=0
  const s = lines ? four.replace(/(\[Pexels: [^\]]+\] ).+/g, (_,p) => p + lines[i++]) : four
  const joined = joinWriterBeats(s)
  assert.ok(joined)
  const after = parseUserScript(joined)
  assert.equal(after.narration, parseUserScript(s).narration)
  assert.equal(after.segments[1].pexelsQuery,'night sky, dark tree')
  assert.equal(after.segments[2].voiceover,parseUserScript(s).segments[3].voiceover)
  assert.equal(align(frames(joined),joined).aplicar,true)
  assert.equal(planMatchesScript(joined,frames(joined)),true)
  assert.equal(planMatchesScript(joined,frames(joined).reverse()),false)
  assert.equal(planMatchesScript(joined,frames(joined).map((s,i)=>i===2?{...s,narration:'Different ending.'}:s)),false)
  assert.equal(planMatchesScript(joined,frames(example)),false)
}
for (const bad of [example, 'No cues', 'speed: 0.85\n'+four, four.replace('MICRO REWARD 1','OTHER'), four.replace('[Pexels: night sky]', ''), four+'\nCUSTOM ENDING.']) assert.equal(joinWriterBeats(bad),null)
assert.ok(writer.indexOf('const aligned = shortPlan') > writer.indexOf("outcome: aindaCurto"))
assert.ok(writer.indexOf('if (aligned) script = aligned') < writer.indexOf('name: \'script_written\''))
assert.ok(writer.includes('short_film_in_band:'))
assert.ok(client.includes("aiEngine === 'seedance' && duracaoPedida === 15 && alvoAnalise === 15"))
assert.ok(client.includes('planMatchesScript(trimmed, cinePlan.scenes)'))
// Every planner entry goes through the same request builder: the analysis, the scene review, and the late plan of a 15 s film that had skipped it (AI film and Fast Mode).
const scenePlanning = read('lib/create/scenePlanning.ts')
assert.equal((client.match(/startScenePlanning\(\{/g) ?? []).length, 4)
assert.equal(client.split("startScenePlanning({ script: trimmed, niche: analysis?.niche ?? '', duration, language, ...pedidoComoCliente3112() }, true)").length, 3)
assert.ok(client.includes('startScenePlanning({ script: source, niche, duration: alvoAnalise, language, ...pedidoComoCliente3112() }, !review)'))
assert.ok(client.includes('startScenePlanning({ script: prompt, niche: analysis.niche, duration, language, ...pedidoComoCliente3112() }, false)'))
assert.ok(scenePlanning.includes("body: JSON.stringify({ ...input, tone: 'energetic' })"))
assert.doesNotMatch(client + scenePlanning, /duration: 52,/)
console.log('Writer and planner OK')

const { checkCartoonPlan } = load('lib/kidsCartoon/cartoonPlanCheck.ts')
const reply = (status,data) => ({ status, ok: status===200, json: async () => data })
const yes = reply(200, {cartoon_plan:true})
const no = reply(200, {cartoon_plan:false})
const transient = new Error('Disconnected')
const check = async (queue,expected) => {
  let calls=0
  const status = await checkCartoonPlan(new AbortController().signal,async (url,options)=>{
    assert.equal(url,'/api/kids-venda/status')
    assert.equal(options.method,'GET')
    assert.equal(options.cache,'no-store')
    const r = queue[calls++]
    if (r instanceof Error) throw r
    return r
  })
  assert.equal(status,expected)
  assert.equal(calls,queue.length)
}
for (const err of [transient,reply(502),reply(503),reply(504)]) {
  for (const [result,status] of [[yes,'active'],[no,'eligible'],[reply(401),'sign_in'],[err,'unverified']]) await check([err,result],status)
}
for (const r of [reply(403),reply(429),reply(500),reply(200,{cartoon_plan:'false'}),reply(200,null),reply(200,{})]) await check([r],'unverified')
const aborted = new AbortController()
assert.equal(await checkCartoonPlan(aborted.signal,async()=>{aborted.abort();return no}),'aborted')
assert.equal(await checkCartoonPlan(aborted.signal,async()=>{assert.fail()}),'aborted')
const dialog = read('components/kidsCartoon/CartoonPlanDialog.tsx')
const body = dialog.slice(dialog.indexOf('  async function pay()'),dialog.indexOf('  return (\n    <dialog'))
assert.ok(body.includes("if (status !== 'eligible')"))
assert.equal((body.match(/checkout.launch/g) ?? []).length,1)
assert.equal((body.match(/checkCartoonPlan\(/g) ?? []).length,1)
assert.ok(body.includes('duration, tier, outcome'))
console.log('Plan status checks OK')

// Execute the actual click handler, including the duplicate-click lock and
// expiry path. Fake every external boundary and never invoke a browser.
async function click({ result, saved=true, expired=true, close=false, timeout=false, twice=false, retryGuard=false, currency='usd' }) {
  const launches=[],events=[],problems=[],actions=[]
  const request={current:null},dialog={current:{open:true}}
  let alarm
  const offerSignals=fn(dialogSource,'offerSignals',{
    exposed:{current:'detected'},retried:{current:true},currency,retryGuard,pending:false,current:{episodes:3},
  })
  const pay=fn(body, 'pay', {
    currency,retryGuard,offerSignals,pending:false,request,current:{episodes:3},tier:'basic',duration:15,
    trackClosedEvent:(name,fields,path)=>events.push({name,fields,path}), trackEvent:(name)=>actions.push(name),
    setProblem:v=>problems.push(v), setChecking:()=>{},prepare:()=>saved,dialog,
    setTimeout:handler=>{alarm=handler;return 1},clearTimeout:()=>{},CARTOON_PLAN_CAMPAIGN:'cartoon_series',
    cartoonCheckout:()=>'/offline-only',checkout:{launch:(...a)=>{launches.push(a);return true}},
    actor:'local', URL, window:{location:{origin:'https://kineo.invalid'}}, compareHref:'/pricing',
    editorCheckoutLink:href=>href,
    onActivated:()=>actions.push('active'),onSessionExpired:()=>{actions.push('login');return expired},
    checkCartoonPlan:async ()=>{
      if (close) { dialog.current.open=false;request.current.abort() }
      if (timeout) alarm()
      return result
    },
  })
  const first=pay()
  if (twice) await pay()
  await first
  for (const e of events) {
    assert.equal(e.path,'/create/cartoon')
    assert.deepEqual(e.fields, {duration:15,outcome:e.fields.outcome,tier:'basic',...(e.fields.outcome==='attempt'
      ? {offer_probe:1,offer_in_view:'detected',price_retried:true,offer_status:'enabled'} : {})})
  }
  return { launches:launches.length, outcomes:events.map(e=>e.fields.outcome), problems,actions }
}
const dialogSource=dialog.slice(dialog.indexOf('  function offerSignals()'),dialog.indexOf('  function close()'))
for(const gate of [{retryGuard:true},{currency:null}]){
  const blocked=await click({result:'eligible',twice:true,...gate})
  assert.deepEqual(blocked,{ launches:0,outcomes:[],problems:[],actions:[] })
}
const twice = await click({result:'eligible',twice:true})
assert.equal(twice.launches,1)
assert.deepEqual(twice.outcomes,['attempt'])
assert.deepEqual(twice.actions,['kids_cartoon_checkout_clicked'])
for (const [props,outcome] of [
  [{result:'active'},'active'], [{result:'sign_in'},'sign_in'], [{result:'unverified'},'verify'],
  [{result:'eligible', close:true},'attempt'], [{result:'eligible', timeout:true},'timeout'],
  [{result:'eligible', saved:false},'storage'], [{result:'sign_in', expired:false},'storage'],
]) {
  const r=await click(props)
  assert.equal(r.launches,0)
  assert.equal(r.outcomes.at(-1),outcome)
  if (props.timeout) assert.equal(r.problems.at(-1),'verify')
  if (props.result==='active') assert.deepEqual(r.actions,['active'])
  if (props.result==='sign_in') assert.deepEqual(r.actions,['login'])
}
console.log('Cartoon dialog protections OK')

// Use the real storage functions and real editor handoff. All state stays in memory.
const session = new Map()
const memory = {
  getItem:key=>session.get(key)??null, setItem:(k,v)=>session.set(k,v), removeItem:k=>session.delete(k),
}
const local = createOfflineLoader({globals:{sessionStorage:memory}})
const drafts = local('lib/kidsCartoon/cartoonReturnDraft.ts')
const returns = local('lib/create/editorCheckoutReturn1112.ts')
const plans = local('lib/kidsCartoon/cartoonPlans.ts')
const ref = '5275c159-2e44-4010-b134-565dce4afc6e'
const owner = 'synthetic-a'
const template = read('components/kidsCartoon/KidsCartoonTemplate.tsx')
const keep = template.slice(template.indexOf('  function keepForPlans()'), template.indexOf('  useEffect', template.indexOf('  function keepForPlans()')))
for (const duration of [15,30,35,45,60]) {
  for (const stage of ['idle','review','failed']) {
    const edit = { duration, idea:'A blue door.', ideaId:null, character:'tico', language:'pt', captions:false,
      script:stage==='idle'?'':'Edited.  Do not trim.\nA new ending.', caption:stage==='idle'?'':'My caption' }
    const keepDraft = fn(keep, 'keepForPlans', {
      ...drafts,...returns, ...edit, stage, canReturn:true, reference:ref, actor:owner,
      CHECKOUT_EDITOR_RETURN_1112:true, series:null, tagEditorCheckoutHistory:()=>{},
    })
    assert.equal(keepDraft(),true)
    const back = '/create/cartoon?resume=1&draft='+ref
    assert.equal(returns.editorCheckoutHref(),back)
    assert.equal(drafts.readCartoonReturn(ref,'synthetic-b'),null)
    assert.equal(drafts.readCartoonReturn(ref,null),null)
    assert.equal(drafts.readCartoonReturn(ref,undefined),null)
    const saved = drafts.readCartoonReturn(ref,owner)
    assert.deepEqual({...saved},{...edit,stage:stage==='failed'?'review':stage})
    assert.equal(drafts.cartoonLoginHref(ref,owner,saved),'/login?redirect='+encodeURIComponent(back))
    assert.equal(drafts.matchesCartoonReturn(ref,owner,{generationId:'unrelated',ownerId:owner,character:edit.character,draftRef:ref}),false)
    returns.clearEditorCheckout()
    assert.equal(returns.editorCheckoutHref(),null)
  }
  for (const currency of ['usd','brl']) {
    const offers = plans.cartoonPlans(duration,currency)
    assert.equal(offers.length,3)
    for (const p of offers) {
      assert.ok(p.cost>0 && p.episodes===Math.floor(p.credits/p.cost))
      assert.equal(plans.cartoonCheckout(p.tier),'/api/stripe/checkout?tier='+p.tier+'&billing=monthly&intent_campaign=cartoon_series')
    }
  }
}
assert.equal(drafts.saveCartoonReturn('bad-ref',owner,{}),false)
assert.equal(drafts.saveCartoonReturn(ref,undefined,{}),false)
console.log('Cartoon pricing and return OK')

const judge = load('lib/regua95/juizRegua19.ts')
const sample = { plano:{momentos:[{m:1},{m:2}]}, quadros:[{m:1},{m:1},{m:2}] }
assert.equal(judge.shadowEvidence(sample,{},0).state,'malformed')
assert.equal(judge.shadowEvidence(sample,{defects:[]},0).state,'none_detected')
assert.equal(judge.shadowEvidence(sample,{defects:[{}]},0).state,'discarded_only')
assert.equal(judge.shadowEvidence(sample,{defects:[{}]},1).state,'evidence')
assert.equal(judge.shadowEvidence({...sample,quadros:[{m:1},{m:1},{m:8}]},{defects:[]},0).state,'partial')
assert.equal(judge.nota19([]),8)
const missedMiddle={plano:{momentos:[{m:1,inicio:0,fim:5},{m:2,inicio:5,fim:10},{m:3,inicio:10,fim:15}]},
  quadros:[{m:1,url:'a',sampledSecond:0},{m:2,url:'a',sampledSecond:0},{m:3,url:'c',sampledSecond:10}]}
const claims=[{categoria:'PESSOA_FALTANDO',origem:'visao',quadros:[0,1]},
  {categoria:'CENA_FORA_DO_PEDIDO',origem:'visao',quadros:[1]},
  {categoria:'REPETICAO',origem:'visao',quadros:[0,2]}]
const report=judge.shadowEvidence(missedMiddle,{defects:claims},claims.length,claims)
assert.equal(report.state,'evidence')
assert.deepEqual({...report.sampling_v1},{nominal_moments:2,repeated_sources:1,outside:1,unknown:0,
  interior_gaps:1,presence_unverified:1,scene_unverified:1,repeat_unverified:0})
assert.equal(judge.shadowEvidence(sample,{defects:[]},0,[]).sampling_v1,undefined)
console.log('Preview states OK, score unchanged')

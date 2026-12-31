import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const G = 'app/api/generate-script/route.ts'
const E = 'app/api/expand-script/route.ts'
const C = 'app/(dashboard)/generate/GenerateClient.tsx'
const H = 'lib/scriptAutofit3012.ts'
const source = path => fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
const cues = ['Mara sorts apples on the counter beside the old window in the bakery.',
  'The girl washes a red apple at the pump behind her house.',
  'Her brother cuts fruit into slices with a small knife by the well.',
  'Grandma rolls thin dough across a board on the kitchen table.',
  'The children slide the round pie into a black iron oven.',
  'Steam rises above the golden crust as the door swings open.',
  'A boy carries the pie up the steps to his neighbor.']
const titles = ['HOOK', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'ESCALATION', 'RHYTHM', 'PAYOFF']
function script(n) {
  const last = 'Mara brings the extra pie to the family next door.'
  n -= last.split(' ').length
  return titles.map((h, i) => h + ': [Pexels: ' + cues[i] + '] ' + (i === 6 ? last :
    Array.from({length: Math.floor(n/6) + Number(i < n%6)}, (_, j) => j ? 'apples' : 'Red').join(' ') + '.')).join('\n')
}

import { world } from './test-support/roteiro3012.mjs'
const run = world()
async function matrix(run, seconds, language='en') {
  const options = { language }
  const initial = await run(seconds, [[script(50)],[script(51)]], options)
  const {minWords: min, maxWords: max} = initial
  assert.ok(max >= min && min > 51)
  const short = min - 10
  for (const [first, second, expected, spent = 0, delay = 0] of [
    [short,min,min], [max+12,max,max], [short,min-3,min-3], [short,short-5,short],
    [short,max+25,short], [short,new Error('offline'),short], [short,min,short,30_000,27_001],
    [short,min,min,30_000,26_999], [short,min,short,48_000,0],
  ]) {
    const r = await run(seconds, [[script(first),spent],[typeof second === 'number'?script(second):second,delay]], options)
    assert.equal(r.words,expected, JSON.stringify({seconds,language,min,max,first,second,expected,actual:r.words,spent,delay}))
    assert.equal(r.fits,expected>=min && expected<=max)
    if (first > max) {
      assert.match(r.calls[1].req.messages.at(-1).content,/must lose \d+ words/)
      assert.equal(r.script,script(second))
    }
    if (first < min && second > max) {
      // A segunda tentativa comprida não pode substituir a primeira e ser cortada em seguida.
      assert.equal(r.script,script(first))
      if (language==='en') assert.equal(r.events.find(e=>e.name==='script_written').metadata.length_retry.kept,'first')
    }
    assert.equal(r.event?.metadata.after_words,expected)
    assert.equal(r.calls.length,spent===48000?1:2)
    if (r.calls[1]) {
      assert.equal(r.calls[1].req.model,r.calls[0].req.model)
      assert.ok(r.calls[1].op.timeout <= 57000-spent)
    }
  }
  console.log(seconds, language, min, max)
}
for (const s of [30,35,45,60]) await matrix(run,s)
await matrix(run,90,'pt')
await matrix(run,35,'es')
const sentence = n => Array(n).fill('apples').join(' ') + '.'
const original = sentence(74)
const input = {script:original,baseScript:original,gateWordsPerSecond:2.7}
const expand = (r, candidate) => r(35,[[candidate]],input,E)
const expanded = await expand(run, original+' '+sentence(19)+' '+sentence(69))
assert.equal(expanded.after.words,93)
assert.equal(expanded.outcome,'expanded_ready')
assert.ok(expanded.script.startsWith(original))
assert.match(expanded.calls[0].req.messages[1].content,/HARD MAXIMUM: 95/)

function mutation(path, token, replacement) {
  const s = source(path)
  assert.equal(s.split(token).length,2,token)
  return {[path]:s.replace(token,()=>replacement)}
}
for (const [file,a,b] of [
  [G,'|| acima(retryScript)',''],[G,'contarPiso(retryScript) < contarPiso(script)','false'],
  [G,'if (faixaNossa) {\n      const inteiro0912','if (false) {\n      const inteiro0912'],
  [H,'Date.now() >= end','false'],
]) {
  const mutant = world(mutation(file,a,b))
  await assert.rejects(a.startsWith('contarPiso') ? matrix(mutant,90,'pt') : matrix(mutant,35), assert.AssertionError, a)
}
const unbounded = world(mutation(E,'const tetoDoFilme = longa ?', 'const tetoDoFilme = false ?'))
assert.notEqual((await expand(unbounded,original+' '+sentence(19)+' '+sentence(69))).after.words,93)

// Execute the editor's real effect twice, with a hidden document, then remount
// with the same storage. The mock ledger only accepts a new generation once.
function editor(changes={}) {
  const memory = new Map(), movies = new Map(), sends = []
  const sessionStorage = { getItem:k=>memory.get(k), setItem:(k,v)=>memory.set(k,v), removeItem:k=>memory.delete(k) }
  const load = createOfflineLoader({globals:{sessionStorage},source:(r,s)=>changes[r]??s})
  const helpers = load(H)
  const client = changes[C] ?? source(C)
  const start = client.indexOf('  function currentPlan()')
  assert.ok(start>0)
  const aviso = client.slice(client.indexOf('  const espera3012 ='),client.indexOf('  const premiereMontando ='))
  const modo = client.slice(client.indexOf('  function modoDaConclusao3012'),client.indexOf('  function acceptAuthoredScript'))
  const code = ts.transpileModule(modo+client.slice(start,client.indexOf('  const completionOfferedRef',start)) + aviso,{
    compilerOptions:{target:ts.ScriptTarget.ES2022}
  }).outputText
  const plan = {owner:'reader',script:original,seconds:35,min:90,max:95,attempt:'rejected',engine:'cinematic_ai/seedance',language:'en',cost:35,hd:false}
  const pending = {plan,generation:'next-film',speech:27,missing:16,rate:2.7,started:Date.now()}
  helpers.savePendingFit('order',pending)
  assert.equal(helpers.readPendingFit('order','other','rejected'),null)
  assert.equal(helpers.readPendingFit('order','reader','next-film'),null)
  const ref = current=>({current})
  function mount(extra={}) {
    let sound = 0, refusal = null
    const text = expanded.script
    const env = { ...helpers, ...load('lib/scriptParser.ts'), ...load('lib/textLanguage.ts'),
      document:{hidden:true,title:'Kineo',addEventListener(){},removeEventListener(){}},
      falhaRevisao3012:null,pararRevisao3012:reason=>{refusal=reason},isProcessingPhase:()=>false,showScriptPreview:false,roteiroLongo:null,semDialogo:null,engineFit:null,
      useEffect:effect=>{ const cleanup=effect();if (!cleanup) effect() }, phase:'script_completion', scriptTooShort:{pendingFit:helpers.readPendingFit('order','reader','rejected')},
      currentUserIdRef:ref(plan.owner),generationAttemptRef:ref(plan.attempt),structuredScriptRef:ref(original),
      mode:'cinematic_ai',voiceMode:'narrator',aiEngine:'seedance',writerEngine:'cinematic_ai',duration:35,scriptMode:'ai',language:'en',selectedCost:35,
      hd1080NoFilme:()=>false,outOfCredits:()=>false,expanding:false,authoring:false,expandState:null,
      expandedScript:text,authoredScript:null,authoredStillShort:null,waitAlert:ref(null),completionClickRef:ref(false),
      editorDetachedRef:ref(false),expandedReady:ref(text),expandedIsRewrite:false,isStandaloneHttpUrl:()=>false,
      expandedDurationAdjustment:null,medirRoteiro:()=>null,autoFilm:ref(null),duracaoConfirmadaRef:ref(null),
      confirmouNaRevisaoRef:ref(123),studioOneClickFiredRef:ref(false),studioAutoFirePendingRef:ref(true),
      planoConfirmadoRef:ref(null),setPrompt(){},setPhase(){},setScriptMode(){},setScriptTooShort(){},setExpandedScript(){},
      requestId:'order',capacityLocale:'pt',trackEvent(){},tocarSomDePronto:()=>sound++,
      handleAnalyze:(value,o)=>{
        assert.equal(value,text)
        assert.equal(o.targetSeconds,plan.seconds)
        assert.equal(o.fixarDuracao,true)
        assert.equal(o.scriptModeOverride,'ai')
        assert.equal(o.completionApproved,true)
        assert.equal(o.autoGeneration,pending.generation)
        assert.equal(env.studioOneClickFiredRef.current,true)
        assert.equal(env.confirmouNaRevisaoRef.current,0)
        sends.push(o.autoGeneration)
        if (!movies.has(o.autoGeneration)) movies.set(o.autoGeneration,env.selectedCost)
      }, ...extra }
    Function(...Object.keys(env),code)(...Object.values(env))
    return { sound, title:env.document.title, refusal }
  }
  return {mount,movies,sends,ref,helpers}
}
function checkEditor(changes) {
  const {mount,movies,sends,ref} = editor(changes)
  assert.equal(mount().sound,0)
  assert.deepEqual(sends,['next-film'])
  mount()
  assert.deepEqual([...movies.values()],[35])
  assert.deepEqual(sends,['next-film','next-film'])
  for(const patch of [{structuredScriptRef:ref(original.replace('apples','pears'))},{scriptMode:'verbatim'},
    {selectedCost:36},{selectedCost:34},{hd1080NoFilme:()=>true},{aiEngine:'veo'},{outOfCredits:()=>true},
    {generationAttemptRef:ref('other')},{duration:45},{expandedDurationAdjustment:{effectiveSeconds:30}},
    {expandedIsRewrite:true},{medirRoteiro:()=>({})},{expandedReady:ref(null)},{scriptTooShort:{}},
    ...[89,96,162].map(n=>({expandedReady:ref(sentence(n)),expandedScript:sentence(n)}))]) {
    const fresh=editor(changes)
    const wait=fresh.mount(patch)
    assert.equal(fresh.sends.length,0,JSON.stringify(patch))
    if (patch.expandedScript || patch.expandedDurationAdjustment || patch.expandedIsRewrite) assert.equal(wait.refusal,'expansao')
    if (patch.selectedCost || patch.hd1080NoFilme) assert.equal(wait.refusal,'preco')
    assert.equal(wait.sound,1)
    assert.match(wait.title,/aguarda/)
  }
}
checkEditor()
// Exercise both forms of the server refusal before any generic review handler.
{
  const client = source(C)
  const start = client.indexOf('        if (res.status === 422 && data?.charged !== true && confirmedPlan.current')
  const end = client.indexOf("        if (res.status === 422 && data?.reason === 'dialogue_not_possible')", start)
  assert.ok(start > 0 && end > start)
  const route = client.slice(start,end)
  const plan = { owner:'reader', attempt:'abc', script:original, engine:'cinematic_ai/seedance', seconds:35, language:'en' }
  function refusal(data, change={}) {
    let sent = []
    const env = {res:{status:422}, data, ...createOfflineLoader()(H),
      confirmedPlan:{current:plan},autoFilm:{current:null},currentPlan:()=>({...plan,mode:'ai'}),
      trimmed:original,language:'en',aiEngine:'seedance',analysis:null,duration:35,curtasOk:true,
      reguaDoServidorNaTela:()=>({rate:{wordsPerSecond:2.7}}),
      parseUserScript:t=>({narration:t}),narrationWordCount:t=>t.split(' ').length,
      offerScriptCompletion:(...args)=>sent.push(args), ...change}
    Function(...Object.keys(env),route)(...Object.values(env))
    return sent
  }
  const short={reason:'revisao_3012',motivo:'curto',charged:false,piso:90,palavras:74}
  assert.deepEqual(refusal(short),[[74/2.7,16,2.7]])
  assert.deepEqual(refusal({narrationTooShort:true,speechSeconds:27,missingWords:15,wordsPerSecond:2.8}),[[27,15,2.8]])
  for (const patch of [{charged:true},{motivo:'preco'},{motivo:'longo'}]) assert.deepEqual(refusal({...short,...patch}),[])
  for (const change of [{confirmedPlan:{current:null}},{autoFilm:{current:{}}},{trimmed:'edited'}]) assert.deepEqual(refusal(short,change),[])
}
{
  const {acquireCinematicClaim} = createOfflineLoader()('lib/cinematic/claim.ts')
  const {mount,sends} = editor()
  mount()
  mount()
  const rows = new Map(), charges = []
  const db = {from(table) {
    assert.equal(table,'events')
    let id, duplicate = false
    return {
      insert(row) {
        id = row.id
        duplicate = rows.has(id)
        if (!duplicate) rows.set(id,{...row,created_at:new Date().toISOString()})
        return this
      },
      select(){return this},
      eq(field,value){if(field==='id')id=value;return this},
      async maybeSingle(){return duplicate ? {error:{code:'23505'}} : {data:rows.get(id)}}
    }
  }}
  for (const generationId of sends) {
    const result = await acquireCinematicClaim({db,generationId,userId:'reader',secret:'offline-test',
      creditCost:35,quality:'cinematic_ai',engine:'seedance',fingerprint:'a'.repeat(64)})
    assert.equal(result.kind,charges.length?'pending':'acquired',result.error)
    if(result.kind==='acquired')charges.push(result.claim.creditCost)
  }
  assert.equal(rows.size,1)
  assert.deepEqual(charges,[35])
}
for(const [file,a,b] of [
  [H,'now.script === plan.script','true'],[H,"now.mode === 'ai'",'true'],
  [H,'now.words <= plan.max','true'],[H,'now.words >= plan.min','true'],
  [C,'writerEngine + \'/\' + aiEngine',"writerEngine + '/seedance'"],
  [C,'        studioOneClickFiredRef.current = true\n        studioAutoFirePendingRef.current = false',''],
  [C,'if (proceed) {','if (proceed && !document.hidden) {'],
  [C,'autoGeneration: pending.generation',"autoGeneration: 'new'"],
  [C,'waitAlert.current === scriptTooShort || completionClickRef.current','false'],
  [C,'fixarDuracao: true, targetSeconds: duration, autoGeneration','fixarDuracao: false, targetSeconds: duration, autoGeneration'],
]) assert.throws(()=>checkEditor(mutation(file,a,b)),assert.AssertionError,a)
// Both the immediate and final price guards must fail closed.
assert.throws(()=>checkEditor({
  ...mutation(H,'now.cost === plan.cost','true'),
  ...mutation(C,'plan.cost === selectedCost','true')
}),assert.AssertionError)
assert.match(source(C),/!filmPlanEdit && written && samePlan/)
assert.match(source(C),/sgData\.pastedScript === false/)
assert.match(source(C),/generationAttemptRef\.current = opts\.autoGeneration/)
const server=source('app/api/generate-video-cinematic/route.ts')
assert.ok(server.indexOf("await releaseBirthClaim('narration_too_short_no_charge')")>0 &&
  server.indexOf("await releaseBirthClaim('narration_too_short_no_charge')")<server.indexOf('const upfrontDebit = await ensureCinematicDebit(cost)'))
console.log('OK writer, expansion, hidden editor, replay, mutations')

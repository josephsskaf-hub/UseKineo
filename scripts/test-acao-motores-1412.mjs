// No network or render. Test both the evidence and the data sent to each builder.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs:20000,globals:{AbortSignal,setTimeout,clearTimeout,AbortController} })
const judge=load('lib/juizDoPlano.ts')
const {secoesAReescrever}=load('lib/kling4PlanoDaFala1911.ts')
const {directNarratedShots:direct}=load('lib/cinematic/shotFidelity.ts')
const {prepareKling4PaidFilm:paid}=load('lib/kling4PaidFilm.ts')
const {montarBlocosOmni0612:omni}=load('lib/cinematic/omniMultiBloco0612.ts')
const {REGRAS_DO_ESCRITOR_DE_CENAS:rules}=load('lib/cinematic/cenarioDoFilme.ts')
assert.match(rules,/first visible action.*changed state/)
const speech=['The fox opens the chest.', 'La niña recoge la llave.', 'A menina lê o livro.']
const visuals=['The little red fox watches the wooden chest, slow push-in, warm light.', 'A girl looks at the golden key.', 'A girl gazes at the book.']
const goal=['The little red fox opens the wooden chest, slow push-in, warm light.', 'A girl picks up the golden key.', 'A girl reads the book.']
const script=speech.join(' ')
assert.deepEqual([...direct(visuals,speech,script,false)],goal)
assert.deepEqual([...direct(goal,speech,script,false)],goal)
assert.deepEqual([...direct(visuals,speech,script,true)],visuals)
assert.deepEqual([...direct(visuals,speech,script.replace('opens','closes'),false)],visuals)
assert.deepEqual([...direct(visuals,speech.slice(0,2),script,false)],visuals)
const one=(s,v)=>direct([v],[s],s,false)[0]
for(const [line,v,expected] of [
 ['A raposa abre a porta azul.','The red fox watches the red door.','The red fox opens the blue door.'],
 ['La niña cierra la caja roja.','A girl stares at the blue box.','A girl closes the red box.'],
 ['The girl opens an orange umbrella.','A girl looks at a blue umbrella.','A girl opens an orange umbrella.'],
 ['The girl opens the red box.','A girl watches the box.','A girl opens the red box.'],
 ['The girl opens the red box.','A girl watches the blue chest.'],
 ['The girl opens the red box.','A girl watches the blue box beside the tree.'],
 ['The girl opens the red box.','A boy watches the blue box.'],
 ['A menina não abre a porta.','A girl watches the door.'],
 ['The girl lifts the door.','A girl watches the door.'],
 ['The girl opens the red box.','@Image1 A girl looks at a blue box.'],
 ['A menina levanta o livro.','A girl looks at the book.','A girl lifts the book.'],
 ['El niño lanza la pelota.','A boy watches the ball.','A boy throws the ball.'],
 ['The girl picks up the key.',visuals[1],goal[1]],
 ['The fox does not open the chest.',visuals[0]],['The fox dreams of the chest.',visuals[0]],
 // In a single confirmed action the requested direction wins. Do not
 // reverse a negative, a pinned shot or a story that explicitly needs both.
 ['The fox closes the chest.',goal[0],goal[0].replace('opens','closes')],
 ['The fox opens the chest.',goal[0].replace('opens','closes'),goal[0]],
 ['The fox never closes the chest.',goal[0]],['The dog opens the chest.',visuals[0]],
 ['A girl reads a book.','A girl watches the ball.'],
 ['A girl reads a book.','"A girl watches the book."'],
 ['The fox opens the chest.','@Image1 '+visuals[0]],
 ['The girl opens a book.','The girl watches the book, then leaves.'],
 ['The boy throws the ball.','The girl watches the ball.']
]) assert.equal(one(line,v),expected??v)
const closing='The fox closes the chest.'
assert.deepEqual([...direct([goal[0]],[closing],closing,true)],[goal[0]])
const sequence=[speech[0],closing]
assert.deepEqual([...direct([goal[0],goal[0]],sequence,sequence.join(' '),false)],[goal[0],goal[0]])
const entry={caminho:'kling4_gratis',engine:'kling4',pedido:script,verbatim:true,seconds:15,conferirCenaA2:true,
 cenas:visuals.map((prompt,i)=>({prompt,fala:speech[i]}))}
const first={plano:1,fala:'opens the chest',visual:'watches the wooden chest'}
const second={plano:2,fala:'recoge la llave',visual:'looks at the golden key'}
async function evaluate(votes) {
 let calls=0
 const fetchImpl=async(_u,init)=>{
  const b=JSON.parse(init.body); calls++
  assert.equal(b.n,3)
  assert.ok(b.response_format.json_schema.schema.required.includes('cenas_genericas_a2'))
  assert.ok(b.messages[1].content.includes(speech[1]))
  return {ok:true,json:async()=>({choices:votes.map(c=>({message:{content:JSON.stringify({
   protagonista:'',planos:[],d_sujeito_aparece:'sim',e_final_entrega:'sim',cenas_genericas_a2:c,
  })}}))})}
 }
 const v=await judge.esperarJuizDoPlano(judge.iniciarJuizDoPlano(entry,{apiKey:'fixture',modo:'observe',fetchImpl,waitUntil:null}))
 assert.equal(calls,1)
 return v
}
const hit=await evaluate([[first],[first],[]])
assert.equal(hit.nota,75)
assert.equal(hit.reprovado,true)
assert.deepEqual([...hit.falhas],['f_acao'])
assert.deepEqual([...hit.cenas_reescreveria],[1])
assert.deepEqual([...secoesAReescrever(hit,3,3)],[0])
assert.deepEqual([...secoesAReescrever(hit,3,4)],[])
assert.ok(!JSON.stringify(hit).includes('wooden chest'))
const two=await evaluate([[first,second],[first],[second]])
assert.equal(two.nota,75)
assert.deepEqual([...two.cenas_genericas_a2],[1,2])
for(const item of [{...first,plano:2},{...first,visual:'chair'},{...first,fala:'recoge la llave'},{...first,visual:'the'},{...first,visual:'the chest',fala:'the chest'}]){
 assert.equal((await evaluate([[item],[item],[item]])).nota,100)
}
assert.equal((await evaluate([[first],[second],[]])).nota,100)
assert.equal((await evaluate([[first,first],[],[]])).nota,100)
assert.equal((await evaluate([[first],undefined,undefined])).status,'UNVERIFIED')
assert.equal((await evaluate([[],[],[]])).nota,100)
for(const seconds of [15,30,60]) {
 const chunks=paid({seconds,narration:script,scenes:direct(visuals,speech,script,false).map(prompt=>({prompt,seconds:seconds/3}))})
 assert.equal(chunks.length,seconds/15)
 assert.equal(chunks.map(c=>c.narration).join(' '),script)
 assert.match(chunks[0].input.multi_prompt[0].prompt,/fox opens the wooden chest/)
}
for(const seconds of [30,35,45,60]) for(const aspecto of ['16:9','9:16']){
 const cenas=visuals.map((prompt,i)=>({prompt,voiceover:speech[i],seconds:seconds/3}))
 const req={segundosAlvo:seconds,narracaoCompleta:script,casaExata:false,aspecto,modo:'public',cenas}
 const out=omni(req)
 assert.equal(out.blocos.reduce((s,b)=>s+b.duration,0),seconds)
 assert.match(out.blocos[0].input.prompt,/fox opens the wooden chest/i)
 const pinned=omni({...req,cenas:cenas.map(x=>({...x,stillUrl:'https://example.invalid/ref.jpg'}))})
 assert.doesNotMatch(pinned.blocos[0].input.prompt,/fox opens the wooden chest/i)
}
const route=readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
assert.equal(route.split('\n').filter(l=>l.includes('aoDecidir: registrarJuizPlano')&&l.includes('conferirCenaA2: true')).length,3)
assert.match(route,/vFicha = .*conferirCenaA2: true/)
assert.match(route,/speech1412 = sections1412\?\.timing\.voiceovers/)
assert.match(route,/silenciarFalaNoPrompt\(directedPaid\[i\]\)/)
assert.match(route,/visualPrompt = directed1412\[sceneIndex\]/)
console.log('OK · evidence, per-shot votes, targeted rewrite, references, 3 Kling lengths + 8 external Omni plans')

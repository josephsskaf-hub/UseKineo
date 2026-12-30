// node scripts/test-cena-para-todos-3012.mjs
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mundoDaRota } from './test-support/rota-do-filme-2412.mjs'

const rota = 'app/api/generate-video-cinematic/route.ts'
const email = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const usuario = { id: '11111111-1111-4111-8111-111111111111', email, email_confirmed_at: '2026-01-01', created_at: '2026-01-01' }
const pedido = 'She turns back for her violin. End with Nia playing on the platform as the train disappears.'
const titulos = ['HOOK (0-2s)', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'ESCALATION', 'RHYTHM', 'PAYOFF']
const falas = [
  'Why did Mara bake one more loaf than she could sell?',
  'Each morning she mixed fresh milk into the flour by hand.',
  'She kneaded the dough against the old oak bench beside the window.',
  'She shaped one extra loaf after filling every order for the day.',
  'The last loaf went into the oven before the fire burned out.',
  'One more loaf. No price. Just a towel around the crust.',
  'The last loaf always goes to the doorstep where Mara once found food.',
]
const imagens = [
  'Mara in a blue apron lifts a small copper bowl in the bakery at sunrise.',
  'Mara pours the warm milk into a flour well on the oak bench.',
  'Mara kneads the soft dough against the wooden bench near the window.',
  'Mara shapes a round loaf beside the warm clay oven in the bakery.',
  'Mara slides the last round loaf onto a stone shelf inside the oven.',
  'An extreme close shot shows the yellow fabric tightening between Ivo’s hands above the tiny boat.',
  'Mara places the last loaf on the quiet doorstep in a close shot of her hands.',
]
function sala(fontes = {}) {
  let resposta, sistemas
  const tabelas = { profiles: [{ ...usuario, plan: 'creator', has_paid: true, video_credits: 400, credit_rule: null, trial_status: null }], events: [], videos: [], credit_debits: [] }
  const mundo = mundoDaRota({ usuario, tabelas, rpc: { debit_video_credits_service: () => ({data:400,error:null}), refund_render_credits: () => ({data:400,error:null}) }, segundosDaVoz: 28.5,
    source: (f,t) => fontes[f] ?? t,
    rede: async () => { throw Error('rede proibida') },
    ia: async c => {
      const t = JSON.stringify(c.messages)
      if (/world-class viral/.test(t)) { sistemas.push(c.messages[0].content); return resposta }
      if (/hook_promises_answer/.test(t)) return '{"hook_promises_answer":false,"ends_with_concrete_answer":true}'
      if (/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if (/props master of a short film/.test(t)) return '{"object":null}'
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/You are the casting director/.test(t)) return '{"characters":[]}'
      return null
    } })
  const post = mundo.load(rota).POST
  return async (planos = imagens, original_idea = pedido, duration = 30, extra = {}) => {
    const prompt = planos.map((p,i) => titulos[i] + ': [Pexels: ' + p + '] ' + falas[i]).join('\n\n')
    sistemas = []; resposta = prompt
    const body = { generationId: randomUUID(), prompt, original_idea, duration, engine: 'seedance', voice_mode: 'narrator', language: 'en', script_mode: 'verbatim', look: 'photoreal', look_source: 'create_film', dry_run: true, como_cliente: true, ...extra }
    const res = await post(new mundo.NextRequest('https://www.usekineo.com/api/generate-video-cinematic', { method:'POST', headers:{ 'content-type':'application/json','x-vercel-ip-country':'US' }, body:JSON.stringify(body) }))
    const json = await res.json()
    assert.equal(res.status, 200, JSON.stringify(json).slice(0,450))
    assert.equal(tabelas.credit_debits.length, 0)
    return {...json,sistemas}
  }
}
const O = 'lib/cinematic/omniMultiBloco0612.ts', P = 'lib/cinematic/pessoaDoPedido.ts'
const ler = f => readFileSync(f,'utf8').replaceAll('\r\n','\n')
const base = Object.fromEntries([O,P,rota,'lib/roteiroComCena3012.ts','app/api/generate-script/route.ts'].map(f => [f,execFileSync('git',['show','e20b29c49:'+f],{encoding:'utf8', maxBuffer:4e6}).replaceAll('\r\n','\n')]))
const linhas = j => j.omni_multibloco_0612.blocos.flatMap(b=>b.prompt_completo.split('\n').slice(1))
const casos = [
  ["EN","She turns back for her violin. End with Nia playing on the platform as the train disappears.","the platform as the train","the platform"],
  ["EN","He waits on the platform while the train slows.","the platform while the train","the platform"],
  ["EN","Ivo sings on the platform when the train departs.","the platform when the train","the platform"],
  ["EN","They stand on the platform where the train stops.","the platform where the train stops","the platform"],
  ["EN","Stay on the platform until the train moves.","the platform until the train","the platform"],
  ["EN","Nia kneels on the platform before the train arrives.","the platform before the train","the platform"],
  ["EN","She waits on the platform after the train leaves.","the platform after the train","the platform"],
  ["EN","He sits on the platform and the train vanishes.","the platform and the train","the platform"],
  ["EN","She dances on the platform with the train behind her.","the platform with the train","the platform"],
  ["EN","She leaves in a hurry as the train approaches.","a hurry as the train",null],
  ["EN","She sings in a stylish Johannesburg coffee shop.","a stylish Johannesburg coffee shop","a stylish Johannesburg coffee shop"],
  ["ES","Nia toca en el andén mientras el tren sale.",null,null],
  ["ES","Ivo espera en la estación hasta que llega el tren.",null,null],
  ["ES","Mara canta en un café cuando llega el tren.",null,null],
  ["FR","Nia joue sur le quai pendant que le train part.",null,null],
  ["FR","Il sort du café avant que le train arrive.",null,null],
  ["FR","Elle attend à la gare avec sa sœur.",null,null],
  ["DE","Nia spielt auf dem Bahnsteig, während der Zug abfährt.",null,null],
  ["DE","Sie wartet im Bahnhof, bis der Zug kommt.",null,null],
  ["DE","Er singt im Café und der Zug fährt ab.",null,null],
]
const baixo = 'Low-angle shot looking up at the subject, slow upward tilt. '
const medio = 'Medium shot, subject centered and clearly readable. '
const sopa = 'The dry napkin rests beneath the floating soup bowl inside the open lunch box.'
const alto = 'Mara raises a flag above her head beside the tall oak tree.'
const direcoes = ['close shot','extreme close shot','wide shot','low camera','viewed from overhead','from beside','over the shoulder','in close-up','bird’s-eye view','over-the-shoulder','wide angle','high angle','eye level','tracking shot']
function modulo(f, fontes = {}) {
  return createOfflineLoader({ source: (r,t) => fontes[r] ?? t, evaluationTimeoutMs: 60000 })(f)
}
const onde = fontes => modulo(P,fontes).lugarDoPedido
const antesLugar=onde(base), depoisLugar=onde()
for (const [lingua,frase,antes,depois] of casos) {
  assert.equal(antesLugar(frase),antes,frase)
  assert.equal(depoisLugar(frase),depois,frase)
  console.log(lingua, frase, antes, '→', depois)
}

function conferirCamera(fonte) {
  const mk=modulo(O,{[O]:fonte+'\nexport { camerasDosBlocos3012 }\n'}).camerasDosBlocos3012
  const conferir=mk()
  function testar(eixo,cena,esperado) {
    const plano={prompt:'Photoreal film. '+eixo+cena}
    const maior={nasceu:plano.prompt,inteiro:plano.prompt+' Mouth closed, no speaking.'}
    conferir(plano,maior)
    assert.equal(plano.prompt,'Photoreal film. '+esperado+cena)
    assert.equal(maior.nasceu,plano.prompt)
    assert.equal(maior.inteiro,plano.prompt+' Mouth closed, no speaking.')
  }
  testar(medio,alto,medio)
  testar(medio,alto,'')
  testar(baixo,alto,baixo)
  testar(baixo,alto,'')
  for (const d of direcoes) testar(medio,d+'. '+alto,'')
  for (const lugar of ['on the floor','on the table','on the ground','inside a wooden chest']) testar(baixo,'Mara places the bread '+lugar+'.','')
  testar(baixo,sopa,'')
}
function conferirLugar(fonte) {
  const lugar=onde({[P]:fonte})
  for(const [,frase,,depois] of casos) assert.equal(lugar(frase),depois)
}
conferirCamera(ler(O))
const mutantes=[
  [O,'eixo === anterior','false'],
  [O,'cameraDoAutor2612(cena)','false'],
  [O,'from\\s+beside','from\\s+nowhere'],
  [O,"eixo.startsWith('Low-angle')","false"],
  [O,'|floor|','|'],
  [O,'|table(?:top)?|','|'],
  [O,'|inside|','|'],
  [O,'maior.inteiro = cena','void 0'],
  [O,'maior.nasceu = plano.prompt','void 0'],
  [P,'limparLugar3012(candidatoDoLugar(t))','candidatoDoLugar(t)'],
  [P,'if (!/\\s(?:platform','if (false && !/\\s(?:platform'],
  ...['as','while','when','where','until','before','after','and','with'].map(p=>[P,p+'|','xyz|']),
]
for (const [f,de,para] of mutantes) {
  const s=ler(f),inicio=s.indexOf(f===P?'const ORACAO_3012':'function camerasDosBlocos3012')
  const trecho=s.slice(inicio)
  assert.ok(inicio>0 && trecho.includes(de),de)
  const mutado=s.slice(0,inicio)+trecho.replace(de,para)
  assert.throws(()=> (f===P?conferirLugar:conferirCamera)(mutado),e=>e.code==='ERR_ASSERTION','mutante vivo '+de)
}
console.log('OK',mutantes.length,'mutantes mortos')

const antes=sala(base), depois=sala()
const a=linhas(await antes()), b=linhas(await depois())
assert.equal(a.length,7)
assert.equal(b.length,7)
for (const [i,plano] of b.entries()) {
  assert.ok(a[i].includes('Place: the platform as the train.'))
  assert.ok(plano.includes('Place: the platform.'))
  assert.ok(plano.includes(imagens[i]),plano)
}
assert.ok(a[0].includes(medio) && a[1].includes(medio))
assert.ok(b[0].includes(medio) && !b[1].includes(medio))
assert.ok(a[6].includes(baixo))
assert.ok(!b[5].includes(baixo) && !b[6].includes(baixo))
console.log('Antes',a[6],'Depois',b[6])
const ultimo = async (post, p) => linhas(await post([...imagens.slice(0,6),p], 'A baker makes bread.')).at(-1)
for (const p of [sopa,'Mara drops her copper key on the ground beside the large oak tree.', 'Mara slides the heavy silver spoon across the table beside her sister.']) {
  const de=await ultimo(antes,p), para=await ultimo(depois,p)
  assert.ok(de.includes(baixo),de)
  assert.ok(!para.includes(baixo) && para.includes(p),para)
}
for(const d of direcoes) {
  const p='Mara waves a blue scarf beside the old oak tree, '+d+'.'
  const para=await ultimo(depois,p)
  assert.ok(!para.includes(baixo) && para.includes(d),para)
}
const quinze = async post => (await post(imagens.slice(0,3),'A baker makes bread.',15)).prompt_do_motor
const curto=await quinze(antes)
assert.ok(curto.cenas.length)
assert.equal(JSON.stringify(await quinze(depois)),JSON.stringify(curto))
console.log('15 s idêntico')

const L = 'lib/roteiroComCena3012.ts'
const publico=sala({[L]:ler(L).replace(" = 'internal'\n"," = 'public'\n")})
const ideia = {prompt:'Tell a story of a baker who makes one extra loaf every morning.',script_mode:'ai',language_chosen:true}
for (const [post,extra,ativa] of [[depois,{},false],[depois,{cena_inteira:true},true],[publico,{},true],[publico,{cena_inteira:false},false]]) {
  const j=await post(imagens,'',30,{...ideia,...extra})
  assert.ok(j.sistemas.length)
  assert.equal(j.sistemas[0].includes('12-22 words'),ativa)
  assert.ok(linhas(j).some(l=>l.includes(imagens[1])))
}
console.log('OK · ideia via POST cinematic → POST generate-script')

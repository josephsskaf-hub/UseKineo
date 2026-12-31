// node scripts/test-cena-para-todos-3012.mjs
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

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
    if(extra.aspect && res.status===422) return {...json,sistemas}
    assert.equal(res.status, 200, JSON.stringify(json).slice(0,450))
    assert.equal(tabelas.credit_debits.length, 0)
    return {...json,sistemas}
  }
}
const O = 'lib/cinematic/omniMultiBloco0612.ts', P = 'lib/cinematic/pessoaDoPedido.ts'
const ler = f => readFileSync(f,'utf8').replaceAll('\r\n','\n')
const base = Object.fromEntries([O,P,rota,'lib/cinematic/omniMultiBlocoDespacho0612.ts','lib/escritorDoFilme2512.ts','lib/roteiroComCena3012.ts','app/api/generate-script/route.ts'].map(f => [f,execFileSync('git',['show','f022e82d3:'+f],{encoding:'utf8', maxBuffer:4e6}).replaceAll('\r\n','\n')]))
const linhas = j => j.omni_multibloco_0612.blocos.flatMap(b=>b.prompt_completo.split('\n').slice(1))
// A revisão cita os exemplos, mas não traz o arquivo original da grade.
const manter = [
  'a warm and cozy kitchen','a bright and sunny garden','a dark and narrow alley','a quiet and ancient temple',
  'a cold and empty warehouse','a warm and sunlit coffee shop','a quiet and snowy village','a wood and stone house',
  'a beautiful but realistic house','a small but bright apartment','an old but clean hospital','a once busy train station',
  'a once grand palace','a tiny though spotless restaurant','an after hours bar','the Crown and Anchor pub',
  'the Barnes and Noble store','the Fish and Chips shop','a Mom and Pop shop','the Wine and Cheese bar',
  'a pan y vino bar','a Kaffee und Kuchen café','the garden with the red gate','a Paris café after the war',
  'the Bed and Breakfast hotel','the Sand Creek valley','a black and white café','a rock and roll bar',
  'a hurry as the train approaches', 'a stylish Johannesburg coffee shop',
  ...['after','and','with','but','y','und'].map(x=>'the platform '+x+' the train'),
  'the platform as red train','a paper cabin when the bus',
].map(t=>['She waits in '+t+'.'])
const casos = [
  ...manter, ...['in Paris after the war','at a Bed and Breakfast','in Sand Creek after dark',
  'en el andén mientras el tren sale','en un café cuando llega el tren','sur le quai quand le train part',
  'dans un café avec sa sœur','am Bahnhof, als der Zug kommt','im alten Café und der Zug fährt ab'].map(t=>[t]),
  ...['as','while','when','until','before','where'].map(x=>['Nia waits on the platform '+x+' the train disappears.','the platform']),
  ['He waits in the old cabin when the bus leaves.','the old cabin'],
  ['She stands in the old chapel as the train disappears.','the old chapel'],
  ['She sits in the quiet theater while the train passes.','the quiet theater'],
]
assert.equal(casos.length,56)
const baixo = 'Low-angle shot looking up at the subject, slow upward tilt. '
const medio = 'Medium shot, subject centered and clearly readable. '
const alto = 'Mara raises a flag above her head beside the tall oak tree.'
const comuns = ['Mara steps from inside the bakery','Steam rises from behind the copper kettle','watches from across the snowy river',
  'streams from above','returns from afar','looking up at the towering cathedral spire','looking down at the calm harbor',
  'espresso shot','penalty shot','flu shot','mountain peak in dawn mist','knight in silver armor',
  'Mara in a blue apron gazes up at a towering lighthouse','rocket in the launch pad area','violin in a soaring cathedral',
  'close shot','wide angle','over the shoulder','on the table','inside a lunch box','on the ground',alto,
  alto+' no readable text, letters, numbers, labels or signage anywhere in the frame.',
  alto+' in the first reference image, in the foreground.']
function modulo(f, fontes = {}) {
  return createOfflineLoader({ source: (r,t) => fontes[r] ?? t, evaluationTimeoutMs: 60000 })(f)
}
const antigo=modulo(P,base)
function conferirLugar(fonte) {
  const novo=modulo(P,{[P]:fonte})
  const planos=['A man stands on the stone platform as the dunes stretch beyond.','The wind sweeps across the dunes.','He turns.']
  assert.equal(antigo.lugarAridoDosPlanos(planos),'the stone platform as the dunes')
  assert.equal(novo.lugarAridoDosPlanos(planos,false),antigo.lugarAridoDosPlanos(planos))
  assert.equal(novo.lugarAridoDosPlanos(planos,true),null)
  for (const [frase,corte] of [...casos,...['his','her','their','my','our','your','its','a','an'].map(d=>['On the platform as '+d+' train disappears.','the platform'])]) {
    const antes=antigo.lugarDoPedido(frase)
    if(corte) assert.ok(antes && antes!==corte,frase)
    assert.equal(novo.lugarDoPedido(frase),corte??antes,frase)
    const acoes=[frase,'She turns.'], local=antigo.lugarDasCenas(acoes)
    assert.equal(novo.lugarDasCenas(acoes),local && corte ? corte : local,frase)
    assert.equal(novo.lugarDoPedido(frase,false),antes)
    assert.equal(novo.lugarDasCenas(acoes,null,false),local)
  }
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
  testar(medio,alto,medio)
  testar('',alto,'')
  for (const d of comuns) { testar(medio,d,medio); testar(baixo,d,baixo) }
}
conferirLugar(ler(P))
conferirCamera(ler(O))
function virada(fonte) {
  const cenas=imagens.slice(0,2).map((p,i)=>({prompt:'Photoreal film. '+medio+p,voiceover:falas[i],seconds:15}))
  const {blocos}=modulo(O,{[O]:fonte}).montarBlocosOmni0612({cenas,manualShots:true,modo:'public',segundosAlvo:30,narracaoCompleta:falas.slice(0,2).join(' ')})
  assert.equal(blocos.length,2)
  assert.ok(blocos[0].input.prompt.includes(medio))
  assert.ok(!blocos[1].input.prompt.includes(medio) && blocos[1].input.prompt.includes(imagens[1]))
}
virada(ler(O))
const reiniciada=ler(O).replace('const conferirCamera3012 = camerasDosBlocos3012()','').replace('for (const [i, plano] of planosCurtos.entries())','const conferirCamera3012 = camerasDosBlocos3012()\n    for (const [i, plano] of planosCurtos.entries())')
assert.throws(()=>virada(reiniciada),{code:'ERR_ASSERTION'})
assert.match(ler(rota), /lugarAridoDosPlanos\(scenes\.map\([^\n]+?\), duration > 15\)/)
const mutantes=[
  [P,'lugarDasCenas(planos, null, aparar)','lugarDasCenas(planos)'],
  [O,'eixo === anterior','false'],[O,'eixo === anterior','true'],
  [O,'anterior = undefined','anterior = eixo'],
  [O,'maior.inteiro = semEixo(maior.inteiro)','void 0'],
  [O,'maior.nasceu = plano.prompt','void 0'],
  [P,'return reconhecido ? frente : lugar','return frente'],
  [P,'return reconhecido ? frente : lugar','return lugar'],
  [P,'return reconhecido ? frente : lugar','return reconhecido ? frente : null'],
  [P,'where)','where|after|and|with)'],
  [P,'an?|the|my','red|an?|the|my'],
  ...['as|','while|','when|','until|','before|','where)','their)'].map(p=>[P,p,'xyz'+p.at(-1)]),
]
for (const [f,de,para] of mutantes) {
  const s=ler(f),inicio=s.indexOf(f===P?'function apararLugar3012':'function camerasDosBlocos3012')
  const trecho=s.slice(inicio)
  assert.ok(inicio>0 && trecho.includes(de),de)
  const mutado=s.slice(0,inicio)+trecho.replace(de,para)
  assert.throws(()=> (f===P?conferirLugar:conferirCamera)(mutado),e=>e.code==='ERR_ASSERTION','mutante vivo '+de)
}
console.log('OK',casos.length,'lugares, zero apagados,',mutantes.length,'mutantes mortos')
const L = 'lib/roteiroComCena3012.ts'
const modo=m=>({[L]:ler(L).replace(/^(export const ROTEIRO_COM_CENA_3012: .* = )'[^']+'/m,"$1'"+m+"'")})
const parte=Number(process.env.PARTE || 0), partes=Number(process.env.PARTES || 1)
if(parte===0) {
const antes=sala(base), depois=sala(modo('internal'))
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
const heroico=[...imagens.slice(0,6),alto]
const final=linhas(await depois(heroico,'A baker makes bread.')).at(-1)
assert.ok(final.includes(baixo) && final.includes(alto),final)
const publico=sala(modo('public')), off=sala(modo('off'))
const ideia = {prompt:'Tell a story of a baker who makes one extra loaf every morning.',script_mode:'ai',language_chosen:true}
// A resposta real da rota deve manter a estimativa maior até o JSON final.
const longo3112 = imagens.map((p,i) => titulos[i]+': [Pexels: '+p+'] '+falas[i]).join('\n\n')
  .replace('could sell', 'could sell'+'a'.repeat(611-falas.join(' ').length))
const ensaio3112 = await publico(imagens,'',30,{...ideia,prompt:longo3112})
assert.equal(ensaio3112.speech_seconds_by.letters,36.4)
assert.equal(ensaio3112.speech_seconds,36.4)
assert.equal(ensaio3112.pass,false)
const literal3112 = await publico(imagens,'',30,{prompt:longo3112})
assert.equal(literal3112.speech_seconds_by,undefined)
assert.equal(literal3112.speech_seconds,ensaio3112.speech_seconds_by.words)
const semFormato=sala({...modo('public'),[rota]:ler(rota).replace('...corpo, aspect: aspectRequested,','...corpo,')})
assert.ok((await semFormato(imagens,'',30,{...ideia,aspect:'16:9'})).sistemas[0].includes('12-22 words'))
for (const [post,extra,ativa] of [[depois,{},false],[depois,{cena_inteira:true},true],[publico,{},true],[publico,{cena_inteira:false},false],[off,{cena_inteira:true},false],[publico,{aspect:'16:9'},false],[publico,{aspect:'1:1'},false]]) {
  const j=await post(imagens,'',30,{...ideia,...extra})
  assert.ok(j.sistemas.length)
  assert.equal(j.sistemas[0].includes('12-22 words'),ativa)
  assert.equal(j.sistemas[0].includes('Open the first shot with a visible action'),ativa)
}
}
if (partes===1 || parte===1) {
const dialogo=modulo('lib/cinematic/escritorDeDialogo2511.ts')
const frases=['I found this shell first, my dear friend.','Nobody ever gave me something this very nice.','Fine. Maybe we can share it today.','It looks better with two of us.']
const fala=(await dialogo.escreverDialogo2511({ideia:'An otter refuses to share a shell in a 3D cartoon',segundos:15,regua:'cliente',umPersonagem:true,chamar:async()=>JSON.stringify({
  speakers:[{role:'otter',name:'',age:45,gender:'man',look:'sleek brown fur and a red scarf'}],
  shots:['at the wooden dock','holds the shell tight','looks at the water','smiles at the sunset'].map((c,i)=>({cue:'Otter '+c,lines:[{speaker:'Otter',line:frases[i]}]}))
})})).script
assert.ok(fala)
for(const pago of [true,false]) for(const falado of [true,false]) {
  const idea=falado?'An otter speaks in a warm and cozy kitchen in a 3D cartoon.':pedido
  const script=falado?fala:'A young baker wakes up early in a warm and cozy kitchen. She rolls the dough and shapes a small loaf. Every morning she brings it to the neighbor.'
  const dados={email:'a@example.org',perfil:pago?{plan:'creator',has_paid:true,video_credits:150,trial_status:null}:{},script,idea,
    corpo:falado?{}:{voice_mode:'narrator',dialogue_or_ask:undefined,dialogue_idea:undefined}}
  const rodar=async fontes=>{
    const r=await pedirFilme({...dados,source:(f,t)=>fontes[f]??t})
    assert.equal(r.status,200,JSON.stringify(r.json).slice(0,200))
    assert.equal(r.fala==='falado',falado)
    assert.ok(r.envios.some(t=>t.includes('gemini-omni')))
    return r.pedidos.filter(p=>/fal\.run/.test(p.url)).map(p=>JSON.stringify(p.corpo))
  }
  assert.deepEqual(await rodar(modo('public')),await rodar(base))
  console.log('15 s',pago,falado,'idêntico')
}
}

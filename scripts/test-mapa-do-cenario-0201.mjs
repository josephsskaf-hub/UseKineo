// node scripts/test-mapa-do-cenario-0201.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'
import { pedirFilme, bancoFalso, ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'

const globals = { AbortController, AbortSignal, setTimeout, clearTimeout }
const load = createOfflineLoader({globals})
const modulo = 'lib/mapaDoCenario0201.ts'
const historia = load('lib/historia3112.ts')
const mapa = {...historia,...load(modulo)}
const autor = load('lib/cinematic/cenaDoRoteirista3112.ts')
const casa = load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const ideia = 'A gray tabby jumps onto the dinner table, steals a ham and races between the chairs with the whole family chasing the cat.'
const ceia = {
  start:'One small gray tabby cat faces the near edge of the table, paws on the floor',
  props:['one rectangular dining table in the middle', 'one white platter at the near edge', 'one glazed ham on the platter', 'four chairs around the table'],
  present:'the family seated at the table',counts:'exactly one cat and exactly one ham',
  states:['','the white platter stays empty. The only ham stays in the cat’s mouth',''],changes:[]
}
const gato = {kind:'story',why:'The cat wants dinner first.',given:ideia,object:'ham',arrival:'none',pose:'moving',
  place:'in the dining room under a warm lamp',
  s1:'The small gray tabby cat jumps onto the same dining table',
  s2:'The same cat lifts the whole ham off the white platter with its teeth',
  s3:'The same cat runs between the same chairs carrying the ham as the family gives chase',
  l1:'Our cat never used to join us at the table until tonight.',
  l2:'We blinked just once and the whole ham was gone before we could eat.',
  l3:'Now we all have to catch our dinner before the cat gets away.',map:ceia}
const provas = [
  ['workshop','clockmaker','brass key','workbench','box','locks the box'],
  ['kitchen','baker','wooden spoon','counter','pot','stirs the soup'],
  ['beach','surfer','shell','towel','pail','fills the pail'],
  ['clinic','doctor','pen','desk','tray','signs the form'],
  ['garage','mechanic','wrench','stool','cart','fixes the wheel'],
  ['campsite','hiker','mug','log','crate','pours tea'],
  ['bus','driver','ticket','seat','basket','sorts the tickets'],
  ['store','clerk','ring','shelf','case','closes the case'],
  ['yard','gardener','spade','bench','shed','shuts the door']
]
const roteiro = d=>[1,2,3].map(i=>({voiceover:d['l'+i],pexelsQuery:d['s'+i]+', '+d.place}))
const historias = [gato,...provas.map(([onde,quem,o,de,para,fim])=>({
  place:'in the '+onde+' with warm light from the left',
  s1:'The '+quem+' in a red shirt reaches for the '+o+' on the '+de,
  s2:'The same '+quem+' picks up the '+o+' and sets the '+o+' on the '+para,
  s3:'The '+quem+' turns back to the same '+para+' and '+fim,
  map:{start:'The '+quem+' stands by the '+de,props:['one '+de+' on the left','one '+o+' on the '+de,'one '+para+' to the right'],
    present:'',counts:'exactly one '+quem+' and exactly one '+o,states:['','the '+de+' is empty and the '+o+' stays on the '+para,''],changes:[]}
}))]
function verificar(h) {
  for(const chave of [h.MAPA_DO_CENARIO_0201,h.FOTO_QWEN_0201,'internal','public','off']){
    assert.ok(['internal','public','off'].includes(chave))
    for(const a of [false,true]) for(const b of [false,true]) assert.equal(h.mapaAtivo0201(a,b,chave),chave==='public'||(chave==='internal'&&a&&b))
  }
  assert.equal(h.mapaAtivo0201(true,true,'off'),false)
  assert.equal(h.lerMapa0201({...ceia,props:Array.from({length:7},(_,i)=>String(i))}),undefined)
  assert.equal(h.lerMapa0201({...ceia,states:['x']}),undefined)
  assert.equal(h.lerMapa0201({...ceia,start:'[Pexels: new scene]'}),undefined)
  assert.match(h.instrucaoMapa0201,/Exclude newcomers.*deliveries, gifts, magic/)
  assert.ok(h.instrucaoMapa0201.includes('the same [name]'))
  const states=["Ana holds the only key","João holds the only key","the only key lies on the mat"]
  const chave=h.montarMapa0201("Film\nAna picks up the key.\nAna gives João the key.\nJoão drops the key.",{...ceia,states})
  assert.match(h.instrucaoMapa0201,/Each transfer replaces that object's previous state/)
  assert.ok(!chave.includes('to the last frame'))
  for(const [i,linha] of chave.split('\n').slice(1).entries()){
    assert.equal(linha.split(' STATE ')[1],'from scene '+(i+1)+' until the next change to each object: '+states[i]+'.')
  }
  for(const d of historias){
    const m = h.lerMapa0201(d.map)
    const cena = autor.pistasDoRoteirista3112({segundos:15,classico:true,narrado:true},{hasMarkers:true,segments:roteiro(d)})
    assert.ok(cena,d.place)
    const texto = ['15-second vertical 9:16 film, 3 shots with hard cuts. The provided image is the first frame.',
      ...cena.pistas.map((p,i)=>[0,4,9][i]+'-'+[4,9,15][i]+' s (shot '+(i+1)+', hard cut): Photoreal film. '+p+'.')].join('\n')
    const sem = autor.umaTomada3112(texto,cena)
    const com = h.montarMapa0201(sem,m)
    assert.equal(autor.umaTomada3112(texto,cena,null,false,null,false,null,'',m),com)
    const [cabeca,...linhas] = com.split('\n')
    const foto = h.fotoMapa0201(m,d.place,'Watercolor')
    for(const t of [m.start,...m.props,m.present]) assert.ok(cabeca.includes(t)&&foto.includes(t),t)
    assert.ok(foto.includes('Watercolor') && !foto.includes(m.states[1]))
    assert.ok(cabeca.includes(m.counts+' in the whole film')&&cabeca.includes('THE SET:')&&cabeca.includes('THE CAST ALREADY PRESENT:'))
    assert.match(cabeca,/No object or piece of furniture ever appears, vanishes, fades, doubles, changes size or slides by itself\./)
    assert.ok(linhas[1].includes(d.s2+'. STATE from scene 2 until the next change to each object: '+m.states[1]))
    assert.ok(!linhas[0].includes('STATE')&&!linhas[2].includes('STATE')&&linhas[2].includes(d.s3))
    assert.ok(com.length<4500)
    assert.equal(h.montarMapa0201(sem),sem)
    assert.equal(h.montarMapa0201('x'.repeat(4400)+sem,m),'x'.repeat(4400)+sem)
    const novo = {...m,changes:[{part:3,start:'outside near the gate',props:['one silver latch'],present:''}]}
    const corte = autor.umaTomada3112(texto,cena,null,false,null,'person',{lido:true,after:3,quantos:1,ages:true},'',novo)
    assert.match(corte,/TWO continuous shots.*age or life stage/)
    assert.equal(corte.indexOf('silver latch')>corte.indexOf('9-15 s: hard cut:'),true)
    assert.ok(!h.fotoMapa0201(novo,d.place,'').includes('latch'))
  }
}
verificar(mapa)
for(const condicao of ['casa === true','ensaio']){
  const h=createOfflineLoader({globals,source:(f,t)=>f==='lib/historia3112.ts'?t.replace('casa === true && ensaio',condicao):t})('lib/historia3112.ts')
  assert.throws(()=>verificar({...mapa,...h}),assert.AssertionError)
}
const fonte=readFileSync(modulo,'utf8')
for(const [de,para] of [

  ['l.props.length <= 6','true'],['m.states.length !== 3','false'],
  ['Exclude newcomers','Include newcomers'],['the same [name]','a [name]'],
  ['...m.props, m.present, estilo','estilo'],['...l.props].join','...[]].join'],
  ['THE CAST ALREADY PRESENT','CAST'],['No object','An object'],['const estado = trechos[i]','const estado = ""'],
  ['until the next change to each object','to the last frame'],['Each transfer replaces','Each transfer keeps'],
  ['<= 4500','<= 20000'],['m.counts +','"" +']
]){
  assert.ok(fonte.includes(de),de)
  const mutante=createOfflineLoader({source:(f,t)=>f===modulo?t.replace(de,para):t})(modulo)
  assert.throws(()=>verificar({...historia,...mutante}),assert.AssertionError,de)
}
console.log('PASS dez lugares, estados, limites, salto e mutantes')

const id='11111111-1111-4111-8111-111111111111'
const arquivos=new Map(), armazenamento={env:ENV_FALSO,db:bancoFalso({},null,{id},arquivos)}
const usuario={id,email:casa}
const modoConjunto=modo=>(f,t)=>f==='lib/historia3112.ts'||f===modulo?t.replace(/(export const (?:MAPA_DO_CENARIO_0201|FOTO_QWEN_0201|CENA_COMPLETA_0201|PRIMEIRA_PESSOA_0201): .* = )'(?:off|internal|public)'/g,"$1'"+modo+"'"):t
const publico=modoConjunto('public')
const escritor=source=>salaHistoria({armazenamento,source,casa,ideia,ligado:{historia_3112:true},texto:JSON.stringify(gato),
  velho:'',okIdeia:'{"kind":"story","minor":false}',okHistoria:'{"minor":false}'})
const post=escritor(modoConjunto('internal'))
const escrita=await post({},{user:usuario})
function semTexto(r){
  assert.deepEqual(Object.keys(r.prova.mapa_0201).sort(),['motivo','ms','objetos'])
  assert.equal(r.prova.mapa_0201.objetos,4)
  assert.equal(r.prova.mapa_0201.motivo,'ok')
  assert.ok(r.prova.mapa_0201.ms>=0)
  assert.ok(!JSON.stringify(r.eventos).includes(ceia.start))
}
assert.equal(escrita.meta?.historia?.motivo,'ok',JSON.stringify(escrita.meta?.historia))
semTexto(escrita)
assert.ok(!JSON.stringify(escrita.res.body).includes('white platter stays empty'))
assert.ok(escrita.saidas.some(m=>m.text.includes(ceia.present)))
const pedidos=r=>r.luna.filter(([p])=>p.response_format.json_schema.name==='historia_3112').map(([p])=>p)
for(const p of pedidos(escrita)){
  assert.ok(p.response_format.json_schema.schema.required.includes('map'))
  assert.ok(p.messages[0].content.includes(mapa.instrucaoMapa0201))
}
for(const [b,op] of [[{como_cliente:true},{}],[{historia_3112:false},{}],[{},{user:{id:'u',email:'writer@example.org'}}]]){
  const {map,...sem}=gato
  const r=await post(b,{...op,nova:()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(sem)}}]})})
  assert.equal(r.res.body.script,escrita.res.body.script)
  assert.equal(r.prova.mapa_0201,undefined)
  assert.ok(pedidos(r).length && pedidos(r).every(p=>!p.response_format.json_schema.schema.properties.map))
}
const visual = {...gato,kind:'visual',lettering:[],given:'1: dining table\n2: whole ham\n3: chairs'}
const v=await post({},{leituraIdeia:'{"kind":"visual","minor":false}',nova:()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(visual)}}]})})
assert.ok(v.prova?.visual_0101,JSON.stringify(v.meta?.historia))
semTexto(v)
assert.ok(pedidos(v).some(p=>p.response_format.json_schema.schema.properties.lettering && p.response_format.json_schema.schema.properties.map))
console.log('PASS escritor, visual, prova por roteiro, moderação, casa e cliente')

const cliente={id,email:'writer@example.org'}
const aberta=await escritor((f,t)=>publico(f,t).replace(/(export const PRIMEIRA_PESSOA_0201: .* = )'public'/,"$1'internal'"))({historia_3112:undefined},{user:cliente})
semTexto(aberta)
assert.ok(pedidos(aberta).every(p=>p.messages[0].content.includes('self-contained picture')&&!p.messages[0].content.includes('personal account is a story')))
const conjunta=await escritor(publico)({historia_3112:undefined},{user:cliente})
semTexto(conjunta)
assert.ok(pedidos(conjunta).length && pedidos(conjunta).every(p=>p.messages[0].content.includes('self-contained picture')&&p.messages[0].content.includes('personal account is a story')))
async function filmar(falhar=false,source,obra=escrita) {
  const fotos = new Map()
  const leitura = { set_read:[
    [0,1,'rectangular dining table','right',4,'ok'],[1,1,'white platter','on',0,'ok'],
    [2,1,'glazed ham','on',1,'ok'],[3,4,'chairs','beside',0,'ok'],
    [4,1,'small gray tabby cat','frame_left',-1,'ok'],[5,1,'family','behind',0,'ok']
  ],set_extra:['one bowl on the left'],set_at:[],set_skip:[] }
  const r=await pedirFilme({arquivos,source,email:source?cliente.email:casa,perfil:{plan:'creator',has_paid:true,video_credits:400,trial_status:null},
    tabelas:{events:[{name:'script_proof_2212',user_id:id,metadata:obra.prova}]},
    script:obra.res.body.script,idea:ideia,segundosDaVoz:14,
    corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',...(source?{}:{historia_3112:true})},
    redeAntes:async url=>{
      if (!url.includes('/requests/') || url.endsWith('/status')) return null
      if(falhar==='sem-url'||falhar && url.includes('qwen-image'))return Response.json({images:[]})
      if(!fotos.has(url)) fotos.set(url,'https://v3.fal.media/files/'+(url.includes('qwen-image')?'qwen':'flux')+fotos.size+'.jpg')
      return Response.json({images:[{url:fotos.get(url),width:720,height:1280}]})
    },
    iaAntes:(t,p)=>{
      if(t.includes('fal.media/files/'))return JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95,...leitura})
      if(p.response_format?.json_schema?.name==='abertura_3112') return '{"main":"The small gray tabby cat","kind":"animal","gender":"unknown"}'
      if(/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if(/props master of a short film/.test(t)) return '{"object":null}'
      if(/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if(/You are the casting director/.test(t)) return '{"characters":[]}'
    }})
  assert.equal(r.status,200,JSON.stringify(r.json).slice(0,300))
  const enviado=re=>r.pedidos.filter(x=>re.test(x.url)&&!x.url.includes('/requests/')).map(x=>typeof x.corpo==='string'?JSON.parse(x.corpo):x.corpo)
  const q=enviado(/qwen-image-3.5\/text-to-image/)
  const [motor]=enviado(/queue\.fal\.run\/google\/gemini/)
  assert.equal(q.length,1,JSON.stringify(r.pedidos.map(x=>x.url.split('/requests')[0])).slice(0,600))
  assert.equal(q[0].enable_safety_checker,true)
  assert.equal(q[0].enable_prompt_expansion,false)
  assert.ok(!q[0].prompt.includes(ceia.states[1]))
  for(const t of [...ceia.props,ceia.start,ceia.present])assert.ok(q[0].prompt.includes(t),q[0].prompt)
  const custos=r.evento('custo_fotos_3112')
  assert.equal(custos.filter(c=>c.qwen===1).length,1)
  assert.ok(custos.every(c=>c.pais_campanha===false && c.request_id))
  assert.equal(new Set(custos.map(c=>c.request_id)).size,custos.length)
  assert.equal(custos.reduce((s,c)=>s+c.fotos_milliusd,0),falhar?37:12)
  assert.equal(custos.filter(c=>c.flux===1).length,Number(!!falhar))
  if(falhar==='sem-url')return
  const evento=r.evento('cinematic_still_critic').find(e=>e.path_kind==='classico' && e.cena===1)
  assert.ok(evento && evento.chamadas>0 && !('motivo' in evento) && !('instrucao' in evento))
  const salvo=r.claim[0].metadata.response
  const restaurar=r.mundo.load('lib/mapaPrivado0201.ts').reporMapa0201
  assert.equal((await restaurar(id,salvo.scene_fal_inputs[0])).prompt,motor.prompt)
  assert.equal(salvo.cena_do_roteirista.mapa_foto.motivo,'lida')
  assert.equal(salvo.cena_do_roteirista.mapa_foto.extras,1)
  const posicao='rectangular dining table to the right of the small gray tabby cat'
  assert.ok(motor.prompt.includes(posicao),motor.prompt)
  assert.ok(motor.prompt.includes('family behind the rectangular dining table'))
  assert.ok(!JSON.stringify(r.tabelas.events).includes(posicao))
  assert.ok((await restaurar(id,{prompt:salvo.kling4_trial.prompt_vidu_0101})).prompt.includes(posicao))
  for(const valor of [...ceia.props,ceia.present,ceia.states[1],ceia.counts]) assert.ok(!JSON.stringify(r.tabelas.events).includes(valor),valor)
  assert.deepEqual(r.tabelas.events.filter(e=>JSON.stringify(e).includes(ceia.start)).map(e=>e.name),[])
  assert.ok(motor?.prompt.includes('THE SET:'),JSON.stringify(motor))
  assert.ok(!motor.prompt.includes('This shot shows the absence'))
  assert.match(motor.prompt,/same dining table.*\n.*STATE from scene 2 until the next change to each object: the white platter stays empty.*\n.*carrying the ham/)
  assert.match(motor.image_url??motor.image_urls?.[0]??'',falhar?/flux/:/qwen/)
  if(falhar) {
    const flux=enviado(/fal-ai\/flux\/dev/).find(p=>p.prompt===q[0].prompt)
    assert.equal(flux.image_size,q[0].image_size)
    assert.equal(custos.find(c=>c.flux===1).fotos_milliusd,25)
  } else console.log('GATO',motor.prompt)
}

// O segundo quadro só substitui o primeiro quando o mesmo crítico o aprova.
async function foto(h,original,nova,esperada,vezes,vetada=false) {
  const q=h('lib/cinematic/criticoStill.ts'),m=h(modulo).conferirMapa0201(ceia)
  const lidas=[],geradas=[]
  const a='https://fal.media/a.jpg',b='https://fal.media/b.jpg'
  const r=await q.criticarStill({indice:0,url:a,mostra:ceia.start,fala:gato.l1,prompt:'Wide shot of a small cat',seed:3,mapa0201:m},{
    filme:q.novoFilmeDoCritico('enforce'),apiKey:'offline',
    gerarStill:async (t,seed,ms)=>{geradas.push([t,seed,ms]);return b},
    fetchImpl:async (_,op)=>{
      const t=op.body,i=lidas.length
      lidas.push(t)
      const content=JSON.stringify({verdict:vetada&&i?'FAIL':'PASS',issues:vetada&&i?['text']:[],score:90,set_visible:i?nova:original})
      return Response.json({choices:[{message:{content}}]})
    },
  })
  assert.ok(lidas.length&&lidas.every(t=>t.includes('set_read')&&ceia.props.every(o=>t.includes(o))))
  assert.equal(geradas.length,vezes,JSON.stringify(r.relato))
  assert.equal(r.url,esperada?b:a)
  assert.equal(r.relato.escolhida_tentativa,esperada)
  if(vezes) {
    assert.ok(geradas[0][2]<=4500)
    assert.ok(geradas[0][0].includes(ceia.props[1]))
  }
}
const tudo=Array(6).fill(true),parcial=[true,false,true,true,true,true],pior=[false,false,true,true,true,true]
await foto(load,tudo,parcial,0,0)
await foto(load,parcial,tudo,1,1)
await foto(load,parcial,pior,0,1)
await foto(load,parcial,parcial,0,1)
await foto(load,parcial,undefined,0,1)
await foto(load,parcial,tudo,0,1,true)
async function duasReprovacoes(h) {
  const q=h('lib/cinematic/criticoStill.ts'), mapa0201=h(modulo).conferirMapa0201(ceia)
  const mostra='A copper tray by the blue bowl', fotos=[]
  let chamadas=0
  const {relato}=await q.criticarStill({indice:0,url:'https://fal.media/a.jpg',mostra,fala:gato.l1,prompt:'Wide shot',seed:3,mapa0201},{
    filme:q.novoFilmeDoCritico('enforce'),apiKey:'offline',
    gerarStill:async t=>'https://fal.media/'+fotos.push(t)+'.jpg',
    fetchImpl:async ()=>{
      const falha=++chamadas<=2
      const content=JSON.stringify({verdict:falha?'FAIL':'PASS',issues:falha?['text']:[],reason:mostra,score:falha?20:90,set_visible:tudo})
      return Response.json({choices:[{message:{content}}]})
    },
  })
  assert.equal(fotos.length,2)
  assert.ok(fotos[1].includes(mostra))
  assert.equal(relato.tentativas[2].instrucao,'mapa')
  const resumo=q.resumoCriticoMapa0201(relato)
  assert.equal(resumo.chamadas,3)
  assert.equal(resumo.ms,relato.ms)
  assert.deepEqual(Array.from(resumo.tentativas,t=>t.veredito),['FAIL','FAIL','PASS'])
  assert.ok(!JSON.stringify(resumo).includes(mostra))
  for(const t of resumo.tentativas)assert.deepEqual(Object.keys(t).sort(),['n','problemas','veredito'])
}
await duasReprovacoes(load)
for(const [de,para] of [["e.mapa0201 ? 'mapa'","completar ? 'mapa'"],['tentativas: r.tentativas.map(({ n, veredito, problemas }) => ({ n, veredito, problemas }))','tentativas: r.tentativas']]){
  const mut=createOfflineLoader({globals,source:(p,t)=>p==='lib/cinematic/criticoStill.ts'?t.replace(de,para):t})
  await assert.rejects(()=>duasReprovacoes(mut),assert.AssertionError)
}
for(const [de,para] of [['faltam(b).length < faltam(a).length','true'],['faltam.length > 0','false'],['6_000','12_000']]){
  const f=de==='faltam.length > 0'||de==='6_000'?'lib/cinematic/criticoStill.ts':modulo
  const mut=createOfflineLoader({globals,source:(p,t)=>p===f?t.replace(de==='6_000'?'agora() + '+de:de,para==='12_000'?'agora() + '+para:para):t})
  await assert.rejects(()=>foto(mut,parcial,pior,0,1),assert.AssertionError)
}
console.log('PASS cobertura pelo crítico, sem novo leitor, uma refação, empate, veto e mutantes')


// Sem relógio real nem rede. O limite cobre também o envio e um poll sem resposta.
const anchors='lib/hollywood/anchors.ts'
async function tetoQwen(source){
  const timers=[],enviados=[]
  const a=createOfflineLoader({source,globals:{...globals,setTimeout(fn,ms){timers.push(ms);queueMicrotask(fn);return fn}},
    env:{FAL_KEY:'offline'},mocks:{'@fal-ai/client':{fal:{config(){}}},
      '@/lib/falQueue':{submitFalQueueOnce:async (modelo,entrada,_,signal)=>{
        enviados.push({modelo,entrada,signal});return new Promise(()=>{})
      }}}})(anchors)
  const r=await a.fotoQwen0201({scenePrompt:'A ferry under a bridge',styleSuffix:'',seed:3},()=>{})
  assert.deepEqual(timers,[22000])
  assert.equal(enviados.length,1)
  assert.equal(enviados[0].signal?.aborted,true)
  assert.equal(enviados[0].entrada.enable_safety_checker,true)
  assert.equal(enviados[0].entrada.enable_prompt_expansion,false)
  assert.equal(enviados[0].modelo,'alibaba/qwen-image-3.5/text-to-image')
  assert.equal(r,null)
}
await tetoQwen()
async function custoFlux(source){
  let aceitos=0,recusar=false
  const a=createOfflineLoader({source,globals:{...globals,console:{error(){},warn(){}}},env:{FAL_KEY:'offline'},
    mocks:{'@fal-ai/client':{fal:{config(){},queue:{status:async()=>({status:'COMPLETED'}),result:async()=>({images:[]})}}},
      '@/lib/falQueue':{FalQueueSubmitError:Error,submitFalQueueOnce:async (m,p,post,signal,pago)=>{if(recusar)throw Error('rejected');await pago?.('aceito');return 'aceito'}}}})(anchors)
  const foto=()=>a.generateCinematicSceneStill({scenePrompt:'A gray cat in a kitchen',styleSuffix:'',seed:9,fluxAceito:()=>aceitos++})
  assert.equal(await foto(),null)
  assert.equal(aceitos,1)
  recusar=true
  assert.equal(await foto(),null)
  assert.equal(aceitos,1)
}
await custoFlux()
await assert.rejects(()=>custoFlux((f,t)=>f===anchors?t.replace('qwen?.aceito ?? fluxAceito','qwen?.aceito'):t),assert.AssertionError)
for(const [de,para] of [['dentroDoPrazo0201(22_000','dentroDoPrazo0201(23_000'],['enable_safety_checker: true,','enable_safety_checker: false,'],["'alibaba/qwen-image-3.5/text-to-image'","'fal-ai/flux/dev'"]]){
  await assert.rejects(()=>tetoQwen((f,t)=>f===anchors?t.replace(de,para):t),assert.AssertionError,de)
}
const assinatura=createOfflineLoader({globals,env:ENV_FALSO,mocks:{'@supabase/supabase-js':{createClient:()=>armazenamento.db}}})('lib/cinematic/falaLongaGratis2212.ts')
const db={from(){return this},select(){return this},eq(){return this},limit(){return {data:[{metadata:escrita.prova}]}}}
const ler=(user,script)=>assinatura.direcaoDoRoteiro0101(db,user,script,true)
assert.deepEqual(structuredClone((await ler(id,escrita.res.body.script)).mapa),ceia)
assert.equal((await ler('outra',escrita.res.body.script)).mapa,undefined)
assert.equal((await ler(id,escrita.res.body.script+'!')).mapa,undefined)
const privado= createOfflineLoader({globals,env:ENV_FALSO,mocks:{'@supabase/supabase-js':{createClient:()=>armazenamento.db}}})('lib/mapaPrivado0201.ts')
const sha=escrita.prova.sha256
const troca={...ceia,states:['the cup is on the table','the cook holds the cup','the cup is in the sink'],
  changes:[{part:2,start:'in a second room',props:['a single sink'],present:''}]}
const baseMapa='Film\n0-4 s: Set down.\n4-9 s: hard cut: Pick up.\n9-15 s: Put away.'
const texto=mapa.montarMapa0201(baseMapa,troca)
const temporario='a'.repeat(64)
await privado.guardarMapa0201(id,temporario,troca)
const destino={scene_fal_inputs:[{prompt:mapa.montarMapa0201(baseMapa,privado.reservarMapa0201(troca,temporario))}]}
for (const trecho of mapa.trechosMapa0201(troca)) assert.ok(!JSON.stringify(destino).includes(trecho))
assert.equal((await privado.reporMapa0201(id,destino.scene_fal_inputs[0])).prompt,texto)
assert.ok(!(await privado.reporMapa0201('outra',destino.scene_fal_inputs[0])).prompt.includes(troca.start))
async function letreiro(h){
  const m={...troca,props:['a brass counter on the shelf.']}, ref='b'.repeat(64)
  const legenda='The counter displays "42".', aplicar=t=>load('lib/pedidoVisual0101.ts').escritaVisual0101(t,[legenda],legenda,['42'])
  const cenas=baseMapa.replace('Set down.',legenda)
  await privado.guardarMapa0201(id,ref,m)
  const reserva=privado.reservarMapa0201(m,ref)
  const registro=aplicar(h.montarMapa0201(cenas,reserva))
  assert.ok(registro.includes('Show only the requested digits "42"'))
  assert.doesNotMatch(registro,/THE SET:|THE CAST ALREADY PRESENT:|brass counter|the cook holds the cup/)
  const enviado=reserva.expandir(registro)
  assert.match(enviado,/THE SET: .*brass counter/)
  assert.equal(enviado,aplicar(h.montarMapa0201(cenas,m)))
  assert.equal((await privado.reporMapa0201(id,{prompt:registro})).prompt,enviado)
  async function vidu(source){
    let motor
    const api=createOfflineLoader({globals,source,mocks:{
      './geminiNaEsteira2511':{submitKling4DaQueda:async(_,input)=>{motor=input.prompt;return 'video'}},
      '@/lib/serverEvents':{},'./motorCaiu2812':{},'./recusaDoMotor2812':{},'@/lib/kling4Trial':{}
    }})('lib/cinematic/envioVidu3112.ts')
    const r=await api.enviarVidu3112({userId:id,generationId:'filme'},{
      prompt:registro,duration:15,image_url:'https://fal.media/foto.jpg'
    },'forcado',0,undefined,reserva.expandir)
    assert.equal(motor,enviado)
    assert.equal(r.input.prompt,registro)
  }
  await vidu()
  await assert.rejects(()=>vidu((f,t)=>f.endsWith('/envioVidu3112.ts')?t.replace('model, envio.pedido.input,','model, input,'):t),assert.AssertionError)
}
await letreiro(mapa)
await assert.rejects(()=>letreiro(createOfflineLoader({globals,source:(f,t)=>f===modulo?t.replace('m.referencias ?? ',''):t})(modulo)),assert.AssertionError)
console.log('PASS letreiro 42, cenário privado, reenvio e Vidu direto com mutantes')
const duplicado=createOfflineLoader({globals,env:ENV_FALSO,mocks:{'@supabase/supabase-js':{createClient:()=>({
  storage:{from:nome=>({...armazenamento.db.storage.from(nome),
    upload:async (p,d,op)=>({error:op.upsert?null:{message:'already exists'}})})}
})}}})('lib/mapaPrivado0201.ts')
assert.equal((await duplicado.guardarMapa0201(id,sha,ceia)).motivo,'ok')
assert.equal((await duplicado.guardarMapa0201(id,sha,troca)).motivo,'indisponivel')
console.log('PASS Qwen, 22 s, mutantes e invalidação por edição')

await filmar()
await filmar(true)
await filmar(false,publico,conjunta)
await filmar('sem-url')
console.log('PASS filme, foto, custo e reserva')


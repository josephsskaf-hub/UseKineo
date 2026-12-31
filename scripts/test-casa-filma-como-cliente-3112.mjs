// Só os módulos reais no carregador offline. Banco, conta e motores são dublês em memória.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme, mp4De } from './test-support/rota-do-filme-2412.mjs'

const load = createOfflineLoader()
const casa = [...load('@/lib/cinematic/classicDryRun.ts').DRY_RUN_EMAILS][0]
const fora = 'cliente@example.org'
const perfil = { plan: 'creator', has_paid: true, trial_status: null, video_credits: 300 }
const falas = [
  'Every night, a shy baker leaves a warm loaf of bread outside his door, and every morning the basket is empty again.',
  'One winter morning he finds an old iron key inside the basket, wrapped in a page torn from a very old recipe book.',
  'He tries the key on every door in the village until the lock behind his own oven turns with a slow and heavy click.',
  'Behind it waits a hidden pantry full of rare spices and fresh bread.',
  'The baker fills a small wooden box with cinnamon and returns it to the basket just before the sun sets behind the hill.',
  'The next day he finds the empty box lying open on his doorstep with a golden coin resting inside the lid.',
  'He carries the coin to the market and buys a sack of flour from a farmer wearing a dark blue coat.',
  'Back in the kitchen the baker rolls out the dough and sprinkles the last of the spices over the golden crust.',
  'When the bread is ready he wraps the loaf in a clean white cloth and hurries back to the empty street.',
  'At the edge of the road he sees a tiny fox carrying the wooden basket toward a clearing in the woods.',
  'Under the trees the little fox carefully places the basket beside three sleeping cubs in a nest of dry leaves.',
  'The baker quietly sets the warm bread beside the basket and walks home smiling through the silent winter village.',
]
const curta = ['Every night, a shy baker leaves a loaf of bread outside his door.', 'One morning, he finds an old iron key inside the empty basket.', 'The key opens a hidden pantry full of rare spices behind his oven.']
const faz = (duration, email, extra = {}, opcoes = {}) => {
  const linhas = duration === 15 ? curta : falas.slice(0, ({30:4,35:4,45:5,60:7,90:12})[duration])
  const script = linhas.map((t,i) => (i === 0 ? 'HOOK' : i === linhas.length-1 ? 'PAYOFF' : 'MICRO REWARD '+i) + ': [Pexels: bakery '+i+'] '+t).join('\n\n')
  return pedirFilme({ email, perfil, script, idea: 'a shy baker finds a key in the basket', segundosDaVoz: duration * 0.92,
    iaAntes: t => /\\"descriptions\\"/.test(t) ? JSON.stringify({ descriptions: linhas.map((_,i) => 'Wide shot '+i+'. A shy baker in a white apron stands in his small bakery at night, warm light, moment '+i+'.') }) : /casting/i.test(t) && /characters/.test(t) ? JSON.stringify({ characters: [] }) : null,
    corpo: { duration, script_mode:'verbatim', voice_mode:'narrator', dialogue_or_ask:undefined, dialogue_idea:undefined, ...extra }, ...opcoes })
}
const editor = 'app/(dashboard)/generate/GenerateClient.tsx'
const fonte = f => fs.readFileSync(f,'utf8').replace(/\r/g,'')
const antes = execFileSync('git',['show','2820862d6:'+editor],{encoding:'utf8',maxBuffer:4_000_000}).replace(/\r/g,'')
const atual = fonte(editor)
const decisao = atual.match(/function pedidoComoCliente3112\(\) \{[\s\S]*?\n  \}/)[0]
assert.match(fonte('app/(dashboard)/studio/create/page.tsx'), /isDryRunAccount\(user.email\) \? \{ casa3112: true \}/)
assert.match(fonte('app/create/[tab]/page.tsx'), /<InternoNaAba3112 dono=\{user.id\}/)
assert.match(fonte('app/(dashboard)/studio/create/PedidoLocal.tsx'), /<GenerateClient \{\.\.\.props\} requestId=/)
assert.equal(atual.match(/fetch\('\/api\/generate-video-cinematic'/g).length,1)
assert.match(atual,/const cinematicBody = JSON.stringify\(cinematicPayload\)[\s\S]*?body: cinematicBody,/)
const aba = () => {
  const m = new Map()
  return createOfflineLoader({globals:{window:{sessionStorage:{
    getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),
  }}}})('@/lib/create/comoCliente3112.ts')
}
const corpos = src => {
  const filme = src.match(/const cinematicPayload = (\{[\s\S]*?\n        \})/)[1]
  const escritor = [...src.matchAll(/fetchResilienteSemDinheiro\('\/api\/generate-script', \{[\s\S]*?body: JSON.stringify\((\{[\s\S]*?\})\),\n/g)].map(m=>m[1])
  const analise = [...src.matchAll(/(?:analyzeBody|corpo) = JSON.stringify\((\{ prompt: (?:source|filmPlanSource.trim\(\)), duration[^\n]+?\})\)/g)].map(m=>m[1])
  const planos = [...src.matchAll(/startScenePlanning\((\{ script:[^\n]*?\}),/g)].map(m=>m[1])
  // O corpo do clique e o da leitura antecipada saem da mesma função (31/12). Os dois levam a marca da nossa conta.
  const chamadas = [...src.matchAll(/corpoAnalise3112\((?:source|texto)[^\n]*/g)].map(m=>m[0])
  if (chamadas.length) {
    assert.equal(chamadas.length,2)
    for (const c of chamadas) assert.match(c,/, pedidoComoCliente3112\(\)\)/)
    assert.match(fs.readFileSync('lib/create/analiseNaRevisao2912.ts','utf8'),/JSON\.stringify\(\{ prompt: prompt\.trim\(\), duration, language, scriptMode, \.\.\.extra,/)
    analise.unshift('{ prompt: source, duration: alvoAnalise, language, scriptMode: opts?.scriptModeOverride ?? scriptMode, ...pedidoComoCliente3112() }')
  }
  assert.deepEqual([escritor.length,analise.length,planos.length],[3,2,4])
  const codigo = decisao+'\nreturn ['+[filme,...escritor,...analise,...planos].join(',\n')+'].map(x=>JSON.stringify(x))'
  const js = ts.transpile(codigo,{target:ts.ScriptTarget.ES2022})
  return contexto => Function(...Object.keys(contexto),js)(...Object.values(contexto))
}
const base = corpos(antes), agora = corpos(atual)
function tela(modulo, casa3112, interno, duration, fluxo, mais={}) {
  const inicial = fluxo==='Create', pai=fluxo==='episódio'?'video-1':null
  return {comoCliente3112:modulo.comoCliente3112,casa3112,initialUserId:'autor',urlParams:new URLSearchParams(interno),
    mode:'cinematic_ai',aiEngine:'seedance',voiceMode:'narrator',kidsCartoonId:null,CONTINUACAO_CEDO_2912:'casa',hasPaid:true,
    myVoiceUrl:null,useClonedVoice:false,filmLook:'photoreal',publicLookEntry:true,searchParams:{},filmeDeOrigemDoLink:()=>pai,
    voiceModeFields:v=>({voice_mode:v}),voiceForFilm:()=>mais.voiceMode??'narrator',filmVoiceEnabled:()=>true,
    ideiaDoRoteiroRef:{current:null},telaFinal2812:false,cinematicGenerationId:'id',requestId:inicial?'ordem':null,freeFilmFrom:null,
    trimmed:'texto á',duration,language:'en',aspectRequested:'9:16',revisao3012:null,scriptMode:fluxo==='refazer'?'verbatim':'ai',
    analysis:{niche:'food'},cineBrollScenes:undefined,cineUsable:false,resumedStyle:()=>null,segundaNarracao2912:()=>fluxo==='segundo',
    estrelaRef:{current:null},hd1080NoFilme:()=>false,ideia:'a',inglesEscolhido2612:{},alvo:{targetSeconds:duration},
    duracoesDaNarracao2812:()=>[duration],writerVoiceFields:()=>({}),writerEngine:'cinematic_ai',quality:'cinematic_ai',
    falaGratis:{texto:'curto',segundos:duration,fala:{palavrasQueCabem:12}},rawSource:'a',duracaoPedida:duration,
    preservarFichas3112:t=>t,origem:undefined,alvoAnalise:duration,opts:{},modoDoTextoNoCurto:null,source:'fala',filmPlanSource:'fala',niche:'food',prompt:'texto',...mais}
}
const duracoes = [15,30,35,45,60,90]
for (const fluxo of ['Create','segundo','episódio','refazer']) for(const d of duracoes) {
  const guia=aba(), c=(...a)=>tela(guia,...a)
  for(const q of ['', 'interno=1']) {
    const cliente=c(false,q,d,fluxo)
    assert.deepEqual(agora(cliente),base(cliente))
  }
  const normal=c(true,'',d,fluxo)
  assert.ok(agora(normal).every(b=>JSON.parse(b).como_cliente===true))
  for(const mais of [{voiceMode:'characters'},{aiEngine:'kling'},{kidsCartoonId:'kids'},{mode:'fast'}]){
    const outro=c(true,'',d,fluxo,mais)
    assert.deepEqual(agora(outro),base(outro))
  }
  const interna=c(true,'interno=1',d,fluxo)
  assert.deepEqual(agora(interna),base(interna))
  assert.deepEqual(agora(normal),base(normal))
  assert.ok(agora(tela(aba(),true,'',d,fluxo)).every(b=>JSON.parse(b).como_cliente))
  assert.ok(agora(c(true,'interno=0',d,fluxo)).every(b=>JSON.parse(b).como_cliente))
}
console.log('PROVA telas, bytes do cliente, voz, aba e motores')
const porta = 'lib/cinematic/desenhoFalado2412.ts'
const fila = 'lib/filaQuedaFal.ts'
const verifica = L => {
  const permite=L(porta).ensaioComoCliente2412, f=L(fila)
  for (const duration of duracoes) {
    const pedido={engine:'seedance',duration,prompt:'a baker',como_cliente:true}
    assert.equal(permite(pedido,true),true)
    assert.equal(permite({...pedido,dry_run:true},true),true)
    assert.equal(permite(pedido,false),false)
    assert.equal(permite({...pedido,voice_mode:'characters'},true),false)
    assert.equal(permite({...pedido,voice_mode:'characters',dry_run:true},true),duration===15)
    for(const x of [{engine:'kling'},{como_cliente:'true'},{dry_run:'stills'},{duration:String(duration)},{duration:25}]){
      assert.equal(permite({...pedido,...x},true),false)
    }
    assert.deepEqual({...f.corpoDaRetomada(f.pedidoEstacionavel(pedido),'novo')},{...pedido,generationId:'novo'})
  }
}
verifica(load)
for(const [alvo,de,para] of [[porta,'30, 35','35'],[porta,'!contaDoEnsaio ||',''],[porta,"b.duration === 15 &&",""],[fila,'out.como_cliente = true','void 0']]){
  assert.ok(fonte(alvo).includes(de))
  assert.throws(()=>verifica(createOfflineLoader({source:(f,t)=>f===alvo?t.replace(de,para):t})),assert.AssertionError)
}
console.log('PROVA retomada e quatro mutantes')

const uid='11111111-1111-4111-8111-111111111111'
const marca={como_cliente:true}
function debito(r,estorno){
  const [d,...outros]=r.tabelas.credit_debits
  assert.equal(outros.length,0)
  assert.equal(d.user_id,uid)
  assert.equal(d.render_id,'cinematic-'+r.mundo.load('@/lib/cinematic/claim.ts').cinematicClaimId(uid,r.body.generationId))
  assert.ok(d.amount>0)
  assert.equal(Boolean(d.refunded_at),estorno)
  assert.deepEqual(r.credito,estorno?[-d.amount,d.amount]:[-d.amount])
  assert.equal(r.saldo,perfil.video_credits-(estorno?0:d.amount))
  assert.ok(r.claim.some(c=>c.user_id===uid && c.name==='cinematic_submission_claim'))
}
const ok=r=>assert.equal(r.status,200,JSON.stringify(r.json).slice(0,250))
// As duas partes também rodam separadas para limitar cada processo a 120 s.
const parte = process.argv[2] ?? 'tudo'
assert.ok(['fluxo','entrega','tudo'].includes(parte))
if(parte !== 'entrega') {
for(const duration of [15,30,35,45,60]){
  const a=await faz(duration,fora), b=await faz(duration,casa,marca)
  ok(a); ok(b)
  debito(b,false)
  assert.equal(b.json.duration,duration)
  assert.equal(b.json.como_cliente,true)
  assert.equal(a.json.como_cliente,undefined)
  assert.equal(b.json.casa_2612,undefined)
  assert.equal(b.conta.email,casa)
  assert.equal((await b.mundo.db.auth.getUser()).data.user.email,casa)
  assert.deepEqual(b.credito,a.credito)
  assert.ok(a.envios.length>0)
  assert.equal(b.envios.length,a.envios.length)
  // O endereço do aviso é assinado por filme e muda a cada pedido; o resto tem de ser igual, letra por letra.
  const semAviso=s=>String(s).replace(/fal_webhook=[^"&\s]*/g,'fal_webhook')
  for(const [i,p] of a.envios.entries()) assert.ok(semAviso(p)===semAviso(b.envios[i]),'pedido ao motor '+duration+'s #'+i)
  const ensaio=await faz(duration,casa,{...marca,dry_run:true})
  ok(ensaio); assert.equal(ensaio.json.dry_run,true)
  if (duration > 15) {
    const blocos = ensaio.json.omni_multibloco_0612?.blocos
    assert.ok(blocos?.length > 0 && blocos.every(b => b.prompt_completo?.trim()), 'relatório público completo ' + duration)
  }
  debito(ensaio,true)
  assert.equal(ensaio.envios.filter(t=>/queue\.fal\.run\/(google\/gemini|fal-ai\/kling)/.test(t)).length,0)
  console.log('PROVA',duration,'s, motor, dono, débito, ensaio e estorno')
}
for(const [email,extra] of [[fora,{}],[casa,marca],[casa,{...marca,dry_run:true}]]){
  const r=await faz(90,email,extra)
  assert.deepEqual([r.status,r.json.reason,r.json.charged,r.credito.length,r.envios.length],[422,'film_engine_unavailable',false,0,0])
}
console.log('PROVA 90 s, mesma recusa sem cobrança')
}
if(parte !== 'fluxo') {
const negado=await faz(30,casa,marca,{perfil:{}})
assert.deepEqual([negado.status,negado.json.reason,negado.credito.length],[409,'rehearsal_needs_paid_plan',0])
const recusado=await faz(30,casa,marca,{recusaDoMotor:true})
assert.equal(recusado.status,502)
debito(recusado,true)
const real=await faz(30,fora,marca)
ok(real)
assert.equal(real.json.como_cliente,undefined)
assert.equal(real.json.omni_multibloco_0612.via,'pagante_35s')
const interno=await faz(30,casa)
ok(interno)
assert.equal(interno.json.casa_2612,true)
assert.equal(interno.json.como_cliente,undefined)
assert.notEqual(interno.json.omni_multibloco_0612?.via,real.json.omni_multibloco_0612.via)
console.log('PROVA plano, estorno de recusa, campo externo ignorado e casa interna')

// A mesma assinatura passa pelo acompanhamento e pela montagem, sem o campo vindo da aba.
const ids=[]
const redeAntes=async (url,init)=>{
  const m=/queue\.fal\.run\/.*requests\/([0-9a-f-]+)(\/status)?$/.exec(url)
  const json=o=>new Response(JSON.stringify(o),{headers:{'content-type':'application/json'}})
  if(m) return json(m[2]?{request_id:m[1],status:'COMPLETED'}:{video:{url:'https://fal.media/clipe'+ids.indexOf(m[1])+'.mp4'}})
  const clipe=/fal\.media\/clipe(\d)/.exec(url)
  if(clipe) return new Response(mp4De(15,Number(clipe[1])),{status:200})
  if(/creatomate/.test(url)) return json([{id:'render-1',status:'planned'}])
  return null
}
const montado=await faz(30,casa,marca,{redeAntes})
ok(montado)
ids.push(...montado.json.fal_request_ids)
const X=montado.mundo, generationId=montado.json.generationId
const status=await X.load('@/app/api/cinematic-clip-status/route.ts').GET(new X.NextRequest('https://www.usekineo.com/api/cinematic-clip-status?generationId='+generationId+'&ids='+encodeURIComponent(JSON.stringify(ids))))
const {clips}=await status.json()
assert.equal(status.status,200)
const cp=await X.load('@/app/api/compose/route.ts').POST(new X.NextRequest('https://www.usekineo.com/api/compose',{
  method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({generationId,clip_urls:clips.map(c=>c.url),voiceover_script:montado.json.voiceover_script,duration:30,quality:'cinematic_ai',aspect:'9:16',language:'en',title:'Bakery',scene_captions:['']}),
}))
assert.equal(cp.status,200,(await cp.text()).slice(0,250))
assert.equal(X.tabelas.events.find(e=>e.name==='compose_submission_claim')?.user_id,uid)
debito(montado,false)
console.log('PROVA montagem com dono e débito únicos')
}

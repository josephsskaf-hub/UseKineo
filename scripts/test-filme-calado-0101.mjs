import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { bancoFalso, pedirFilme, ENV_FALSO, mp4De } from './test-support/rota-do-filme-2412.mjs'

const load = createOfflineLoader({globals:{AbortController,Response,setTimeout,clearTimeout}})
const p = load('lib/cinematic/filmeCalado0101.ts')
const { lerFilmeCalado0101 } = load('lib/cinematic/lerFilmeCalado0101.ts')
const casa = load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const cliente = 'copper@example.org'
const manter = { narration: 'keep', captions: 'keep' }
const voz = { ...manter, narration: 'none' }
const legenda = { ...manter, captions: 'none' }
const ambos = { narration: 'none', captions: 'none' }
const pedidos = [
  ['River at dusk, no captions', legenda], ['Sailing without dialogue', voz],
  ['One kite, no voiceover or subtitles', ambos], ['Salt flats, no narration', voz],
  ['Um moinho, sem nenhum diálogo e sem legenda', ambos], ['Nubes sin narración', voz],
  ['Un train sans sous-titres', legenda], ['Ein Bach ohne Erzähler', voz],
  ['La torre senza sottotitoli', legenda], ['יער ללא כתוביות', legenda],
]
const controles = [
  'A clockmaker without a voice repairs a bell', 'The captain gives no speech at sunset',
  'A city with no words on the signs', 'No text on the shirt', 'No watermark, no text',
  'No text, no watermark', 'Sem texto na caixa de chá', 'A pet shop without a talking bird',
  'The actor says “no subtitles today”', 'A record without spoken words on side B',
]
assert.equal(p.FILME_CALADO_0101, 'internal')
for (const [ideia, sim] of [...pedidos, ...controles.map(s => [s, manter])]) {
  let chamadas = 0
  assert.ok(p.peneira0101(ideia), ideia)
  const r = await lerFilmeCalado0101(ideia, { apiKey:'mock', fetchImpl:async (_,init) => {
    chamadas++
    const req = JSON.parse(init.body)
    assert.equal(JSON.parse(req.messages.at(-1).content).idea, ideia)
    return Response.json({choices:[{finish_reason:'stop', message:{content:JSON.stringify(sim)}}]})
  }})
  assert.equal(chamadas, 1)
  assert.equal(JSON.stringify(r), JSON.stringify(sim), ideia)
  assert.equal(!!p.decidir0101(r,15), sim !== manter)
}
let tentativas = 0
const quebrado = { apiKey:'mock', fetchImpl:async () => { tentativas++; throw Error('offline') } }
assert.equal(await lerFilmeCalado0101(pedidos[0][0],quebrado),null)
await lerFilmeCalado0101('A blue kite',quebrado)
assert.equal(tentativas,1)
assert.equal(p.decidir0101({narration:'none'},15),null)
for(const d of [30,45,60]) assert.equal(p.decidir0101(voz,d).motivo,'duracao')
for(const motivo of ['desfeito','falha_leitura']) assert.equal(p.decidir0101(motivo,15).captions,'keep')
for(const b of [{como_cliente:true},{voice_mode:'characters'},{own_voiceover:true},{kids_cartoon:true}])
  assert.equal(p.pedidoCalado0101(true,{engine:'seedance',filme_calado_0101:ambos,...b}),null)
console.log('OK 10 + 10, uma leitura simulada, falha, duração e conflitos')

const modo = valor => (f,texto) => {
  if (f !== 'lib/cinematic/filmeCalado0101.ts') return texto
  const alvo = "FILME_CALADO_0101: Modo = 'internal'"
  assert.equal(texto.split(alvo).length,2)
  return texto.replace(alvo, "FILME_CALADO_0101: Modo = '"+valor+"'")
}

// A mesma conta reenvia o filme. O banco em memória reproduz a unicidade de events.id.
const tabelas = { events: [] }
let custo = 0
function montarLeitor(chave, id='conta-comum') {
  const db = bancoFalso(tabelas, {}, { id, email:cliente })
  const local = createOfflineLoader({source:modo(chave),env:ENV_FALSO, mocks:{
    'next/server':{NextResponse:Response}, '@/lib/supabase/server':{createClient:()=>db},
    '@supabase/supabase-js':{createClient:()=>db},
  },globals:{AbortController, Response, setTimeout, clearTimeout, fetch:async (_,init)=>{
    custo++
    const req = JSON.parse(init.body)
    assert.equal(req.response_format.json_schema.name,'filme_calado')
    assert.equal(req.max_completion_tokens ?? req.max_tokens,64)
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(ambos)}}]})
  }}})
  assert.equal(local('lib/cinematic/filmeCalado0101.ts').ligado0101(false), chave==='public')
  const {POST}=local('app/api/filme-calado/route.ts')
  return (generationId,ideia='Sails at sunset, no voiceover or captions') =>
    POST(new Request('https://app.example/api/filme-calado',{method:'POST',body:JSON.stringify({generationId,ideia})}))
}
const id='22222222-2222-4222-8222-222222222222'
assert.equal((await montarLeitor('internal')(id)).status,404)
const ler=montarLeitor('public')
assert.equal((await ler('curto')).status,400)
assert.deepEqual(await (await ler(id,'A distant ship')).json(),manter)
assert.equal(custo,0)
// A tela envia o mesmo id na revisão e na nova tentativa. O servidor também
// precisa deduplicar quando uma segunda aba não tem a memória da primeira.
const observadas = []
const memoria = []
let indice = 0
const tela = createOfflineLoader({source:modo('public'),mocks:{
  react:{
    useRef(x){ const k=indice++; return memoria[k] ??= {current:x} },
    useState(x){ const k=indice++; if (!(k in memoria)) memoria[k]=x; return [memoria[k],v=>{memoria[k]=v}] },
  },
  'react/jsx-runtime': {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})},
},globals:{AbortController,setTimeout,clearTimeout,fetch:async(url,init)=>{
  assert.equal(url,'/api/filme-calado')
  const q=JSON.parse(init.body)
  observadas.push(q.generationId)
  return ler(q.generationId,q.ideia)
}}})('components/FilmeCalado0101.tsx')
const render=()=>{ indice=0; return tela.useFilmeCalado0101('en') }
async function revisar(filmeId) {
  const tarefa=render().revisar('Sails at sunset, no voiceover or captions',15,()=>true,filmeId)
  await new Promise(resolve=>setImmediate(resolve))
  const painel=render().tela
  assert.equal(painel.props.children[0].props.children[0].props.children,'No narrator, no captions')
  painel.props.children[1].props.onClick()
  return JSON.parse(JSON.stringify(await tarefa))
}
const leituraPublica=await revisar(id)
assert.deepEqual(await revisar(id),ambos)
assert.deepEqual(observadas,[id])
assert.deepEqual(leituraPublica,ambos)
assert.deepEqual(await (await montarLeitor('public')(id)).json(),ambos)
assert.equal(await (await ler(id,'No captions on a lake')).json(),null)
assert.equal(custo,1)
assert.deepEqual(await revisar('filme-002'),ambos)
assert.deepEqual(observadas,[id,'filme-002'])
for(let i=3;i<=20;i++)assert.deepEqual(await (await ler('filme-00'+i)).json(),ambos)
assert.equal((await ler('filme-0021')).status,429)
assert.deepEqual(await (await ler(id)).json(),ambos)
assert.equal(custo,20)
assert.deepEqual(await (await montarLeitor('public','outra-conta')(id)).json(),ambos)
assert.equal(custo,21)
const vencido=tabelas.events.find(e=>e.user_id==='conta-comum' && e.session_id==='filme-002')
vencido.created_at=new Date(Date.now()-86_401_000).toISOString()
assert.deepEqual(await (await ler('filme-0021')).json(),ambos)
assert.equal(custo,22)
assert.ok(!JSON.stringify(tabelas).includes('Sails at sunset'))
tabelas.__falhaAoGravar=()=>true
assert.equal(await (await montarLeitor('public','sem-reserva')(id)).json(),null)
assert.equal(custo,22)
console.log('OK public, uma leitura por filme, limite de 20 em 24 h, falha sem gasto')

const clipe = 'https://fal.media/harbor.mp4', faixa = 'https://fal.media/harbor.wav'
const wav = load('lib/audioPcm2212.ts').gravarWav2512({amostras:new Float32Array(24000*15),taxa:24000})
const script = [
  ['A potter picks up a clay cup','Every morning the potter turns a plain cup in his hands.'],
  ['The potter paints a boat on the cup','He paints a tiny fishing boat sailing toward a yellow sun.'],
  ['The potter places the cup by the window','Now his little boat catches the light from the harbor outside.'],
].map(([p,v],i) => ['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+p+', a sunlit seaside workshop with white walls and shelves of glazed pottery] '+v).join('\n\n')
const J = o => Response.json(o)
async function filme(email,valor,source,queda=false,duration=15,servico=false) {
  const fontes = []
  const longo = [
    'Every morning the potter chooses a cup and turns it in his hands to see how the light falls on the clay.',
    'With his smallest brush he paints a tiny boat and draws three lines to mark its passage over the sea.',
    'He carries the cup across the room and places it on the sunny windowsill overlooking the busy harbor.',
    'The afternoon sunlight reaches the little boat just as the fishing boats outside begin to return home.'
  ].map((v,i) => ['HOOK','MICRO REWARD 1','MICRO REWARD 2','PAYOFF'][i]+': [Pexels: pottery workshop '+i+'] '+v).join('\n\n')
  const ids=[]
  const r = await pedirFilme({email,source,script:duration===15?script:longo,idea:'A cup for the harbor',segundosDaVoz:duration===15?14:27.6,recusaDoMotor:queda,
    perfil:{plan:'creator',has_paid:true,video_credits:400,trial_status:null},
    corpo:{duration,script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',
      ...(valor && {filme_calado_0101:valor})},
    escuta:c=>c.file.type==='video/mp4'?{text:'',words:[]}:null,
    redeAntes:async (url,init)=>{
      if(duration===30){
        const m=/queue\.fal\.run\/.*requests\/([0-9a-f-]+)(\/status)?$/.exec(url)
        if(m) return J(m[2]?{request_id:m[1],status:'COMPLETED'}:{video:{url:'https://fal.media/cup'+ids.indexOf(m[1])+'.mp4'}})
        const v=/fal\.media\/cup(\d)/.exec(url)
        if(v) return new Response(mp4De(15,Number(v[1])))
      }
      const req=/queue\.fal\.run\/(?:google|fal-ai|kling)\/.*requests\/([0-9a-f-]+)(\/status)?$/.exec(url)
      if(req && !url.includes('image')) return req[2]?J({request_id:req[1],status:'COMPLETED'}):J({video:{url:clipe}})
      if(url===clipe) return new Response(Buffer.alloc(20000))
      if(url.endsWith('/loudnorm')) return J({audio:{url:faixa},summary:{input_integrated:-25,input_true_peak:-10,output_integrated:-15,output_true_peak:-2}})
      if(url===faixa) return new Response(wav)
      if(url.includes('creatomate') && init.method==='POST'){fontes.push(init.corpo.source ?? init.corpo);return J([{id:'render-1',status:'planned'}])}
      if(url.includes('/requests/') && !url.includes('/status'))return J({images:[{url:'https://v3.fal.media/files/cup.jpg',width:720,height:1280}]})
    },
    iaAntes:(t,q)=>{
      if(duration===30 && /\\"descriptions\\"/.test(t))return JSON.stringify({descriptions:[1,2,3,4].map(i=>'A potter paints a fishing boat on a clay cup, frame '+i+', sunlit workshop, wide angle.')})
      if(t.includes('fal.media/files/')) return JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95})
      if(q.response_format?.json_schema?.name==='abertura_3112')return JSON.stringify({main:'The potter',kind:'human',gender:'man'})
      if(/return its CAST/.test(t))return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if(/props master of a short film/.test(t))return '{"object":null}'
      if(/continuity supervisor/.test(t))return '{"scenes":[]}'
      if(/You are the casting director/.test(t))return '{"characters":[]}'
    }})
  assert.equal(r.status,200,JSON.stringify(r.json).slice(0,250))
  const x=r.mundo, g=r.json.generationId, host='https://www.usekineo.com/api/'
  ids.push(...r.json.fal_request_ids)
  const st=await x.load('@/app/api/cinematic-clip-status/route.ts').GET(new x.NextRequest(host+'cinematic-clip-status?generationId='+g+'&ids='+encodeURIComponent(JSON.stringify(r.json.fal_request_ids))))
  const sj=await st.json()
  if(duration===15) assert.equal(sj.clips?.[0]?.url,clipe,JSON.stringify([sj,r.json.fal_models,x.registro.filter(e=>e.tipo==='rede').slice(-3).map(e=>e.url)]).slice(0,600))
  const body=JSON.stringify({generationId:g,clip_urls:sj.clips.map(c=>c.url),voiceover_script:r.json.voiceover_script,duration,quality:'cinematic_ai',aspect:'9:16',language:'en',title:'Cup',scene_captions:[''],captions:true})
  const go=()=>x.load('@/app/api/compose/route.ts').POST(new x.NextRequest(host+'compose',{method:'POST',headers:{'content-type':'application/json',
    ...(servico && {authorization:'Bearer '+ENV_FALSO.CRON_SECRET,'x-kineo-service-user':r.conta.id})},body}))
  const res=await go()
  assert.equal(res.status,200,JSON.stringify(await res.json()).slice(0,250))
  if (r.json.filme_calado_0101?.captions==='none' && duration===15) {
    const estado = r.evento('free15_delivery_gate')[0]?.state
    assert.ok(estado?.noCaptions && estado.captionElements.length===0)
  }
  const salvo = r.evento('free_redo_film_source')[0]
  assert.equal(JSON.stringify(x.load('@/lib/compose.ts').withSnapshotRequest(salvo.source)),JSON.stringify(fontes[0]),'Fonte assinada para refazer')
  const n=fontes.length
  await go()
  assert.equal(fontes.length,n)
  const motor=r.pedidos.find(x=>/queue\.fal\.run\/google\/gemini/.test(x.url))?.corpo
  assert.ok(r.credito.length===1 && r.credito[0]<0)
  assert.equal(r.tabelas.credit_debits.length,1)
  const recibo=JSON.stringify([r.credito,r.saldo,r.json.credit_rule,r.json.requested_duration,r.json.duration,r.json.credits_charged,r.json.balance,r.tabelas.credit_debits.map(d=>[d.render_id,d.amount,d.cost,d.refunded_at])])
  const tts=x.registro.filter(x=>x.tipo==='voz'||/text-to-speech|speech\/generate|gemini.*tts/i.test(x.url??'')).length
  return {motor,recibo,tts,casa:r.json.casa_2612,marca:r.json.filme_calado_0101,fonte:fontes[0],eventos:r.evento('filme_calado_0101')}
}
const semTexto = f => !f.fonte.elements.some(e=>e.type==='text' && [5,7,11].includes(e.track))
const som = (f,t) => f.fonte.elements.find(e=>e.type==='audio' && e.track===t)
assert.equal(p.doClaim0101({quality:'cinematic_ai',duration:15,filme_calado_0101:ambos}),null)
assert.equal(p.doClaim0101({quality:'cinematic_ai',duration:15,casa_2612:true,como_cliente:true,filme_calado_0101:ambos}),null)
assert.equal(p.doClaim0101({quality:'cinematic_ai',duration:30,casa_2612:true,filme_calado_0101:ambos}),null)
assert.equal(p.ligado0101(true,'off'),false)
const { decideFree15Gate } = load('lib/free15Gate.ts')
const media = {durationSeconds:15}
const state = {source:{elements:[]}, captionEvidence:{status:'mismatch'}}
assert.equal(decideFree15Gate(state,media,null,[]).kind,'caption')
assert.notEqual(decideFree15Gate({...state,noCaptions:true},media,null,[]).kind,'caption')
const longo=await filme(casa,ambos,undefined,false,30,true)
assert.equal(longo.marca.motivo,'duracao')
assert.ok(semTexto(longo) && som(longo,4))
console.log('OK 30 s, finalização pelo serviço e narração preservada')
const reserva=await filme(casa,ambos,undefined,true)
assert.ok(semTexto(reserva) && !som(reserva,4) && !som(reserva,16) && som(reserva,8))
assert.equal(reserva.tts,0)
console.log('OK reserva, só música')
const curto=await filme(casa,voz,undefined,false,15,true)
assert.equal(curto.marca.narration,'none')
assert.equal(curto.tts,0)
assert.ok(semTexto(curto) && !som(curto,4))
assert.match(JSON.stringify(curto.motor),/Nobody speaks/)
assert.ok(som(curto,16),JSON.stringify(curto.eventos))
assert.equal(curto.fonte.duration,15)
assert.equal(curto.eventos[0].som,'limpo')
assert.ok(curto.fonte.elements.some(e=>e.track===9))
assert.ok(curto.fonte.elements.filter(e=>e.type==='video').every(e=>e.volume==='0%'))
console.log('OK curto, sem síntese, só som e música')
const padrão=await filme(casa,'falha_leitura')
assert.equal(padrão.marca.motivo,'falha_leitura')
assert.ok(!semTexto(padrão) && som(padrão,4))
assert.equal(padrão.recibo,curto.recibo)
console.log('OK falha preserva o filme narrado e o recibo')
const narrado=await filme(casa,legenda)
assert.ok(semTexto(narrado) && som(narrado,4))
assert.ok(narrado.tts>0)
assert.equal(narrado.recibo,curto.recibo)
assert.ok(parseFloat(som(curto,8).volume)<parseFloat(som(narrado,8).volume))
assert.ok(parseFloat(som(curto,16).volume)>parseFloat(som(narrado,16).volume))
const antes=await filme(cliente,null,modo('off'))
const depois=await filme(cliente,ambos)
assert.equal(depois.marca,undefined)
assert.equal(depois.recibo,antes.recibo)
assert.ok(antes.motor)
assert.equal(JSON.stringify(depois.motor),JSON.stringify(antes.motor))
assert.equal(JSON.stringify(depois.fonte),JSON.stringify(antes.fonte))
assert.ok(!semTexto(depois) && som(depois,4))
assert.equal(reserva.recibo,curto.recibo)
console.log('OK cliente x chave desligada, motor, montagem, crédito e recibo')
const aberto=await filme(cliente,leituraPublica,modo('public'),false,15,true)
assert.notEqual(aberto.casa,true)
assert.equal(aberto.marca.publico,true)
assert.equal(aberto.recibo,antes.recibo)
assert.ok(semTexto(aberto) && !som(aberto,4) && som(aberto,16))
assert.equal(aberto.tts,0)
console.log('OK public, conta comum, montagem pelo serviço e recibo')

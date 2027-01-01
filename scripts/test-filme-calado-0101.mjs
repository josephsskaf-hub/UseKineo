import ts from 'typescript'
import { semPedidos0101 } from './test-support/modos-historia-0101.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { bancoFalso, pedirFilme, ENV_FALSO, mp4De, mp3De } from './test-support/rota-do-filme-2412.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'

const load = createOfflineLoader({globals:{AbortController,Response,setTimeout,clearTimeout}})
const p = load('lib/cinematic/filmeCalado0101.ts')
const { lerFilmeCalado0101 } = load('lib/cinematic/lerFilmeCalado0101.ts')
const casa = load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const cliente = 'copper@example.org'
const manter = { narration: 'keep', captions: 'keep', music: 'keep' }
const voz = { ...manter, narration: 'none' }
const legenda = { ...manter, captions: 'none' }
const ambos = { ...voz, captions: 'none' }
const ambiente = { ...voz, music: 'none' }
const pedidos = [
  ['River at dusk, no captions', legenda], ['Sailing without dialogue', voz],
  ['One kite, no voiceover or subtitles', ambos], ['Salt flats, no narration', voz],
  ['Um moinho, sem nenhum diálogo e sem legenda', ambos], ['Nubes sin narración', voz],
  ['Un train sans sous-titres', legenda], ['Ein Bach ohne Erzähler', voz],
  ['La torre senza sottotitoli', legenda], ['יער ללא כתוביות', legenda],
]
const controles = [
  'A clockmaker without a voice repairs a bell', 'The captain gives no speech at sunset',
  'A city with no words on the signs', 'No text on the shirt', 'No text on a silver coin',
  'A notebook with no text inside', 'Sem texto na caixa de chá', 'A pet shop without a talking bird',
  'The actor says “no subtitles today”', 'A record without spoken words on side B',
]
assert.equal(p.FILME_CALADO_0101, 'internal')
const textos=JSON.parse(readFileSync(new URL('./test-support/texto-calado-0101.json',import.meta.url),'utf8'))
assert.deepEqual(Object.values(textos).map(g=>g.length),[12,12,4,6,6])
const leiturasMusica=new Map()
for(const [grupo,ideias] of Object.entries(textos)) for(const ideia of ideias){
  const esperado={controle:manter,semLegenda:legenda,comNarrador:legenda,semMusica:ambiente,controleMusica:voz}[grupo]
  if(esperado!==manter) assert.ok(p.peneira0101(ideia),ideia)
  let chamadas=0
  const r=await lerFilmeCalado0101(ideia,{apiKey:'mock',fetchImpl:async(_,init)=>{
    chamadas++
    const req=JSON.parse(init.body)
    const system=req.messages[0].content
    const {schema}=req.response_format.json_schema
    assert.deepEqual(schema.required,['narration','captions','music'])
    assert.deepEqual(schema.properties.music,{type:'string',enum:['keep','none']})
    assert.match(system,/music none means/)
    assert.match(system,/"no text, no watermark" mean captions none/)
    const sim=/add captions|keep the subtitles/i.test(ideia)?{...manter,captions:'wanted'}:esperado
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(sim)}}]})
  }})
  assert.equal(chamadas,Number(p.peneira0101(ideia)),ideia)
  assert.deepEqual({...r},esperado,ideia)
  if(grupo==='semMusica'||grupo==='controleMusica'){
    leiturasMusica.set(ideia,r)
    assert.equal(p.decidir0101(r,15).semMusica,grupo==='semMusica'?true:undefined)
    assert.equal(p.decidir0101(r,30).semMusica,undefined)
  }
}
console.log('OK 40 casos simulados, música na mesma leitura')
for (const ideia of [
  'Only natural sounds', 'Apenas o som do mar', 'Solo sonidos del campo', 'Uniquement le son des vagues',
  'Nur Naturgeräusche', 'Solo suoni naturali', 'Alleen natuurgeluiden', 'Tylko odgłosy natury',
  'Только звуки моря', 'Лише звуки природи', 'Sadece doğa sesleri', 'רק קולות הטבע',
  'أصوات الطبيعة فقط', 'صرف سمندر کی آواز', 'केवल समुद्र की आवाज़', 'Hanya suara alam', 'Chỉ âm thanh tự nhiên',
]) {
  let chamadas=0
  const r=await lerFilmeCalado0101(ideia,{apiKey:'mock',fetchImpl:async()=>{
    chamadas++
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(ambiente)}}]})
  }})
  assert.equal(chamadas,1,ideia)
  assert.equal(p.decidir0101(r,15)?.semMusica,true,ideia)
}
console.log('OK só sons da cena nas 17 línguas da tela, uma leitura simulada')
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
const bancada=JSON.parse(readFileSync(new URL('./test-support/filme-calado-0101.json',import.meta.url),'utf8'))
for(const [grupo,n] of Object.entries({conflito:6,inocente:12,pedido:6})) assert.equal(bancada.filter(x=>x.grupo===grupo).length,n)
for(const {grupo,ideia,narration,captions} of bancada){
  let chamadas=0
  // Medido no modelo real: ele lê os dois pedidos, e quem decide o conflito é o código.
  const doModelo=grupo==='conflito'?{narration:'none',captions:'wanted'}:{narration,captions}
  const resposta=await lerFilmeCalado0101(ideia,{apiKey:'mock',fetchImpl:async(_,init)=>{
    chamadas++
    const mensagens=JSON.parse(init.body).messages
    assert.match(mensagens[0].content,/captions wanted means the user explicitly asks/)
    assert.equal(JSON.parse(mensagens.at(-1).content).idea,ideia)
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(doModelo)}}]})
  }})
  assert.equal(chamadas,grupo==='inocente'?Number(p.peneira0101(ideia)):1,ideia)
  assert.equal(!!p.decidir0101(resposta,15),grupo==='pedido',ideia)
  assert.deepEqual(JSON.parse(JSON.stringify(resposta)),{narration,captions,music:'keep'},ideia)
}
console.log('OK bancada simulada, seis conflitos, doze controles e seis pedidos')
let tentativas = 0
const quebrado = { apiKey:'mock', fetchImpl:async () => { tentativas++; throw Error('offline') } }
assert.equal(await lerFilmeCalado0101(pedidos[0][0],quebrado),null)
await lerFilmeCalado0101('A blue kite',quebrado)
assert.equal(tentativas,1)
assert.equal(p.decidir0101({narration:'none'},15),null)
for(const d of [30,45,60]) for(const pedido of [voz,ambos]) {
  // A duração segura o narrador e não mexe no que a pessoa não pediu.
  assert.deepEqual(JSON.parse(JSON.stringify(p.decidir0101(pedido,d))),{narration:'keep',captions:pedido.captions,motivo:'duracao'})
}
{
  const tela=readFileSync('components/FilmeCalado0101.tsx','utf8')
  const avisos=[...tela.matchAll(/^  [a-z]{2}: \['[^\n]*?', '[^\n]*?', '([^\n]*?)', '/gm)].map(m=>m[1])
  assert.equal(avisos.length,17)
  for(const aviso of avisos) {
    const resto=aviso.replace(/^[^.।۔]+[.।۔]\s*/u,'')
    assert.ok(resto.length>8 && aviso.endsWith(resto) && resto!==aviso,aviso)
  }
}
for(const motivo of ['desfeito','falha_leitura']) assert.equal(p.decidir0101(motivo,15).captions,'keep')
for(const b of [{como_cliente:true},{voice_mode:'characters'},{own_voiceover:true},{kids_cartoon:true}])
  assert.equal(p.pedidoCalado0101(true,{engine:'seedance',filme_calado_0101:ambos,...b}),null)
console.log('OK 10 + 10, uma leitura simulada, falha, duração e conflitos')
for(const music of [undefined,null,'invalid','keep']){
  const r=await lerFilmeCalado0101('No narrator, no music',{apiKey:'mock',fetchImpl:async()=>
    Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({...voz,music})}}]})})
  assert.deepEqual({...r},voz)
  assert.equal(p.decidir0101(r,15).semMusica,undefined)
}
assert.equal(p.decidir0101({...manter,music:'none'},15),null)
assert.equal(p.decidir0101({...legenda,music:'none'},15).semMusica,undefined)
assert.equal(p.decidir0101('falha_leitura',15).semMusica,undefined)
const urlCena='https://example.org/surf.mp4'
async function cena({n=1,logprob=-0.5376,no_speech=0.358,antes=-26.4,depois=-18,pico=-1,trechos,falas=[]}={}){
  const chamadas=[]
  const local=createOfflineLoader({env:{FAL_KEY:'mock'},globals:{AbortController,AbortSignal,setTimeout,clearTimeout,
    fetch:async(_,init)=>{
      chamadas.push(JSON.parse(init.body))
      return Response.json({audio:{url:'https://example.org/surf.wav'},summary:{
        input_integrated:antes,input_true_peak:-10,output_integrated:depois,output_true_peak:pico}})
    }}})
  const fechar=local('lib/cinematic/somDeCena0101.ts').iniciarSom0101({
    principal:true,clipe:urlCena,userId:'u',generationId:'g',
    contar:async(_,signal,medir)=>{medir({logprob,no_speech,trechos,falas});return n},
    guardar:async()=>({url:'https://example.org/saved.wav',segundos:15})})
  const fonte={duration:15,elements:[{type:'video',source:urlCena,volume:'0%',time:0,duration:15}]}
  const r=await fechar(fonte)
  assert.equal(chamadas.length,1)
  assert.equal(chamadas[0].integrated_loudness,-18)
  assert.equal(chamadas[0].true_peak,-1)
  assert.equal(r.entrou,fonte.elements.length===2)
  return r
}
assert.equal((await cena()).nivel,-18)
assert.equal((await cena({logprob:-0.54,no_speech:0.1})).nivel,-18)
for(const n of [1,2,3]){
  assert.equal((await cena({n,logprob:-0.45,no_speech:0.29})).motivo,'voz')
  for(const [logprob,no_speech] of [[-0.5,0.29],[-0.45,0.3],[-0.71,0.02]])
    assert.ok((await cena({n,logprob,no_speech})).entrou)
}
const ruido={de:0,ate:2,logprob:-0.8,no_speech:0.01,texto:'foam'}
const chamada={de:2,ate:4,logprob:-0.4,no_speech:0.2,texto:'Come back here'}
const misto={n:4,logprob:ruido.logprob,no_speech:ruido.no_speech,trechos:[ruido,chamada]}
assert.equal((await cena(misto)).motivo,'voz')
assert.equal((await cena({...misto,trechos:[ruido,{...chamada,logprob:null}]})).motivo,'voz')
assert.ok((await cena({...misto,trechos:[ruido,{...chamada,no_speech:0.3}]})).entrou)
assert.equal((await cena({...misto,trechos:[ruido,{...chamada,texto:''}],falas:[{palavra:'Come back here',de:2,ate:4}]})).motivo,'voz')
for(const n of [4,6]) assert.equal((await cena({n})).motivo,'voz')
for(const opt of [{n:3},{n:4,no_speech:0.5},{n:6,logprob:-0.6},{n:0,no_speech:null}]) assert.ok((await cena(opt)).entrou)
for(const opt of [{no_speech:null},{logprob:null}]) assert.equal((await cena(opt)).motivo,'voz')
const limitada=await cena({antes:-35})
assert.ok(limitada.nivel<=-21 && limitada.nivel>-21.02)
assert.equal((await cena({antes:-40})).motivo,'baixo')
const pico=await cena({pico:0})
assert.ok(pico.nivel<=-19 && pico.nivel>-19.02)
for(const arquivo of ['lib/free15Gate.ts','lib/free15GateServer.ts','app/api/compose/status/[renderId]/route.ts','app/api/generate-video-cinematic/route.ts'])
  assert.doesNotMatch(readFileSync(arquivo,'utf8'),/piso_som_0101|somPrincipal|medirFilme0101|lufs0101/)
console.log('OK confiança, pico e ganho máximo antes da montagem, sem veto na entrega')

const modo = valor => (f,texto) => {
  if (f !== 'lib/cinematic/filmeCalado0101.ts') return texto
  const alvo = "FILME_CALADO_0101: Modo = 'internal'"
  assert.equal(texto.split(alvo).length,2)
  return texto.replace(alvo, "FILME_CALADO_0101: Modo = '"+valor+"'")
}

// A mesma conta reenvia o filme. O banco em memória reproduz a unicidade de events.id.
const tabelas = { events: [] }
let custo = 0
function montarLeitor(chave, id='conta-comum', esperar) {
  const db = bancoFalso(tabelas, {}, { id, email:cliente })
  const local = createOfflineLoader({source:modo(chave),env:ENV_FALSO, mocks:{
    'next/server':{NextResponse:Response}, '@/lib/supabase/server':{createClient:()=>db},
    '@supabase/supabase-js':{createClient:()=>db},
  },globals:{AbortController, Response, setTimeout, clearTimeout, fetch:async (_,init)=>{
    custo++
    if (esperar) await esperar()
    const req = JSON.parse(init.body)
    assert.equal(req.response_format.json_schema.name,'filme_calado')
    assert.equal(req.max_completion_tokens ?? req.max_tokens,64)
    const resposta=leiturasMusica.get(JSON.parse(req.messages.at(-1).content).idea) ?? ambos
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(resposta)}}]})
  }}})
  assert.equal(local('lib/cinematic/filmeCalado0101.ts').ligado0101(false), chave==='public')
  const {POST}=local('app/api/filme-calado/route.ts')
  return (generationId,ideia='Sails at sunset, no voiceover or captions',fechar=false) =>
    POST(new Request('https://app.example/api/filme-calado',{method:'POST',body:JSON.stringify({generationId,ideia,fechar})}))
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
let pedir=ler, dispararPrazo
const memoria = []
let indice = 0
const tela = createOfflineLoader({source:modo('public'),mocks:{
  react:{
    useRef(x){ const k=indice++; return memoria[k] ??= {current:x} },
    useState(x){ const k=indice++; if (!(k in memoria)) memoria[k]=x; return [memoria[k],v=>{memoria[k]=v}] },
  },
  'react/jsx-runtime': {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})},
},globals:{AbortController,setTimeout:(fn,ms)=>{assert.equal(ms,4000);dispararPrazo=fn},clearTimeout:()=>{},fetch:async(url,init)=>{
  assert.equal(url,'/api/filme-calado')
  const q=JSON.parse(init.body)
  observadas.push(q.generationId)
  return pedir(q.generationId,q.ideia,q.fechar,init.signal)
}}})('components/FilmeCalado0101.tsx')
const render=()=>{ indice=0; return tela.useFilmeCalado0101('en') }
async function revisar(filmeId,undo=false,ideia='Sails at sunset, no voiceover or captions') {
  assert.equal(render().ocupado(),false)
  const tarefa=render().revisar(ideia,15,()=>true,filmeId)
  // A saída automática do estúdio parado conta segundos: ela espera a leitura e a escolha.
  assert.equal(render().ocupado(),true)
  await new Promise(resolve=>setImmediate(resolve))
  const painel=render().tela
  assert.equal(render().ocupado(),true)
  assert.equal(painel.props.children[0].props.children[0].props.children,'No narrator, no captions')
  if(undo) painel.props.children[0].props.children[1].props.onClick()
  render().tela.props.children[1].props.onClick()
  const resposta=JSON.parse(JSON.stringify(await tarefa))
  assert.equal(render().ocupado(),false)
  return resposta
}
const leituraPublica=await revisar(id)
assert.deepEqual(JSON.parse(JSON.stringify(await render().revisar('The revised script',15,()=>true,id))),ambos)
assert.equal(render().tela,null)
assert.deepEqual(observadas,[id])
assert.deepEqual(leituraPublica,ambos)
assert.deepEqual(await (await montarLeitor('public')(id)).json(),ambos)
assert.equal(await (await ler(id,'No captions on a lake')).json(),null)
assert.equal(custo,1)
assert.equal(await revisar('filme-002',true),'desfeito')
assert.equal(await render().revisar('Sails at sunset, no voiceover or captions',15,()=>true,'filme-002'),'desfeito')
assert.equal(await render().revisar('Different wording, no subtitles',15,()=>true,'filme-002'),'desfeito')
assert.equal(render().tela,null)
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
let soltar
const bloqueio = new Promise(resolve=>{soltar=resolve})
const primeira=montarLeitor('public','abas',()=>bloqueio)(id)
await new Promise(resolve=>setImmediate(resolve))
assert.equal(custo,23)
let terminou=false
const segunda=montarLeitor('public','abas')(id).then(r=>{terminou=true;return r})
await new Promise(resolve=>setTimeout(resolve,50))
assert.equal(terminou,false)
soltar()
assert.deepEqual(await (await primeira).json(),ambos)
assert.deepEqual(await (await segunda).json(),ambos)
assert.equal(custo,23)
const linha=tabelas.events.find(e=>e.user_id==='abas')
linha.metadata={resumo:linha.metadata.resumo,fim:Date.now()-1}
assert.equal(await (await montarLeitor('public','abas')(id)).json(),null)
assert.equal(custo,23)
console.log('OK duas abas esperam uma leitura e respeitam o vencimento')
tabelas.__falhaAoGravar=()=>true
assert.equal(await (await montarLeitor('public','sem-reserva')(id)).json(),null)
assert.equal(custo,23)
console.log('OK public, uma leitura por filme, limite de 20 em 24 h, falha sem gasto')

// O relógio vence enquanto a escrita está em trânsito. A aba que envia fecha
// a reserva sem consultar o modelo outra vez, antes ou depois da escrita.
delete tabelas.__falhaAoGravar
for(const chegou of [true,false]){
  const filmeId=chegou?'chegou-antes':'chegou-depois'
  const inicio=custo
  let liberar
  const pausa=new Promise(resolve=>{liberar=resolve})
  const leitora=montarLeitor('public','limite',()=>pausa)(filmeId)
  await new Promise(resolve=>setImmediate(resolve))
  const evento=tabelas.events.find(e=>e.session_id===filmeId)
  evento.metadata.fim=Date.now()-1
  const outra=montarLeitor('public','limite')
  pedir=outra
  const falha=await render().revisar('Sails at sunset, no voiceover or captions',15,()=>true,filmeId)
  assert.equal(falha,'falha_leitura')
  assert.equal(render().tela,null)
  if(chegou){
    liberar()
    assert.deepEqual(await (await leitora).json(),ambos)
  }
  const envio=render().encerrar(filmeId,15,()=>true)
  await new Promise(resolve=>setImmediate(resolve))
  if(chegou){
    const painel=render().tela
    assert.ok(painel)
    painel.props.children[1].props.onClick()
    assert.deepEqual(JSON.parse(JSON.stringify(await envio)),ambos)
  }else{
    assert.equal(await envio,'falha_leitura')
    assert.equal(render().tela,null)
    liberar()
    assert.equal(await (await leitora).json(),null)
  }
  assert.deepEqual(await (await outra(filmeId)).json(),chegou?ambos:null)
  assert.equal(custo,inicio+1)
}
// O próprio navegador aborta. O servidor já gravou, mas o primeiro HTTP não voltou.
const respostaPerdida=montarLeitor('public','sem-http')
const custoAntes=custo
pedir=async(g,ideia,fechar,sinal)=>{
  const resposta=await respostaPerdida(g,ideia,fechar)
  if(fechar)return resposta
  return new Promise((_,reject)=>sinal.addEventListener('abort',()=>reject(Error('timeout'))))
}
const consulta=render().revisar('Sails at sunset, no voiceover or captions',15,()=>true,'sem-http-1')
await new Promise(resolve=>setImmediate(resolve))
dispararPrazo()
assert.equal(await consulta,'falha_leitura')
const fimHttp=render().encerrar('sem-http-1',15,()=>true)
await new Promise(resolve=>setImmediate(resolve))
render().tela.props.children[0].props.children[1].props.onClick()
render().tela.props.children[1].props.onClick()
assert.equal(await fimHttp,'desfeito')
assert.equal(await render().revisar('Revised script',15,()=>true,'sem-http-1'),'desfeito')
assert.equal(custo,custoAntes+1)
const atrasada=montarLeitor('public','sem-inicio')
const total=custo
assert.equal(await (await atrasada(id,undefined,true)).json(),null)
assert.equal(await (await atrasada(id)).json(),null)
assert.equal(custo,total)
pedir=montarLeitor('public','musica')
const lidaNaTela=await revisar('musica-01',false,textos.semMusica[0])
assert.deepEqual(lidaNaTela,ambiente)
assert.deepEqual(await (await pedir('musica-01',textos.semMusica[0])).json(),ambiente)
assert.equal(custo,total+1)
console.log('OK envio antes e depois da gravação, sem divergência ou segunda leitura')

const clipe = 'https://fal.media/harbor.mp4', faixa = 'https://fal.media/harbor.wav'
const wav = load('lib/audioPcm2212.ts').gravarWav2512({amostras:new Float32Array(24000*15),taxa:24000})
const script = [
  ['A potter picks up a clay cup','Every morning the potter turns a plain cup in his hands.'],
  ['The potter paints a boat on the cup','He paints a tiny fishing boat sailing toward a yellow sun.'],
  ['The potter places the cup by the window','Now his little boat catches the light from the harbor outside.'],
].map(([p,v],i) => ['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+p+', a sunlit seaside workshop with white walls and shelves of glazed pottery] '+v).join('\n\n')
const J = o => Response.json(o)
async function filme(email,valor,source,queda=false,duration=15,servico=false,refazer=false,idea='A cup for the harbor',ouvido={text:'',words:[]}) {
  const fontes = []
  const medidas=[]
  const longo = [
    'Every morning the potter chooses a cup and turns it in his hands to see how the light falls on the clay.',
    'With his smallest brush he paints a tiny boat and draws three lines to mark its passage over the sea.',
    'He carries the cup across the room and places it on the sunny windowsill overlooking the busy harbor.',
    'The afternoon sunlight reaches the little boat just as the fishing boats outside begin to return home.'
  ].map((v,i) => ['HOOK','MICRO REWARD 1','MICRO REWARD 2','PAYOFF'][i]+': [Pexels: pottery workshop '+i+'] '+v).join('\n\n')
  const ids=[]
  const r = await pedirFilme({email,source:semPedidos0101(source),script:duration===15?script:longo,idea,segundosDaVoz:duration===15?14:27.6,recusaDoMotor:queda,
    perfil:{plan:'creator',has_paid:true,video_credits:400,trial_status:null},
    corpo:{duration,script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',
      ...(valor && {filme_calado_0101:valor})},
    escuta:c=>c.file.type==='video/mp4'?ouvido:null,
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
      if(url.endsWith('/loudnorm')) {
        medidas.push(init.corpo)
        return J({audio:{url:faixa},summary:{input_integrated:-26.4,input_true_peak:-10,output_integrated:init.corpo.integrated_loudness,output_true_peak:init.corpo.true_peak}})
      }
      if(url.includes('/music/') || url.endsWith('.mp3')) return new Response(mp3De(36))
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
  if(refazer){
    const pendente=await go()
    const dados=await pendente.json()
    assert.equal(pendente.status,409,JSON.stringify(dados).slice(0,250))
    assert.ok(dados.pending && dados.reason==='missing_film_audio')
    assert.equal(fontes.length,0)
    assert.equal(r.evento('filme_calado_0101').at(-1).motivo,'sem_audio_refazer_montagem')
  }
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
  assert.ok(!Object.hasOwn(r.json,'piso_som_0101'))
  return {motor,recibo,tts,medidas,casa:r.json.casa_2612,marca:r.json.filme_calado_0101,fonte:fontes[0],eventos:r.evento('filme_calado_0101'),
    cena:r.evento('som_de_cena_0101').at(-1),portao:r.evento('free15_delivery_gate')[0]?.state}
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
const pixel={evidence_status:'complete',score:80,cap_limit:85,frames:[],caption_legible:false,caps:['legenda ilegível (teto 85)']}
const sem={...state,noCaptions:true,captionsRepaired:true}
assert.equal(decideFree15Gate(state,media,pixel,[]).kind,'caption')
for(const cap of ['legenda ilegível (teto 85)','legenda na língua/escrita errada (teto 85)','legenda partida/órfã em 2 quadros (teto 88)']){
  assert.equal(decideFree15Gate(sem,media,{...pixel,caps:[cap]},[]).kind,'pass')
  assert.equal(decideFree15Gate(sem,media,{...pixel,caps:[cap,'1 quadro(s) quase preto(s) (teto 60)']},[]).reason,'other_pixel_cap')
}
assert.equal(decideFree15Gate(sem,media,null,[]).reason,'pixel_evidence_unverified')
const semSom={duration:15,elements:[{type:'video',track:1},{type:'audio',track:8,volume:'0%',source:'inativa'}]}
assert.equal(await p.garantirSom0101(semSom,async()=>null),null)
assert.equal(await p.garantirSom0101(semSom,async()=>{throw Error('sem acervo')}),null)
const apenasCena={duration:15,elements:[{type:'audio',track:16,source:'cena',volume:'50%'}]}
assert.equal((await p.garantirSom0101(apenasCena,async()=>assert.fail())).source,apenasCena)
const trilha={type:'audio',track:8,time:0,source:'https://example.org/river.mp3',trim_start:7,volume:'8%',loop:false}
for(const [comCena,tempoCena,resto] of [[true,0,5000],[false,0,12000],[true,9500,2500],[false,11500,500],[false,12000,0]]){
  let disparar,espera=0,sinal,limpo=false,buscas=0,agora=0
  const local=createOfflineLoader({env:{FAL_KEY:'mock'},mocks:{'../userFootage':{},'@/lib/userFootage':{}},globals:{
    Date:class extends Date{static now(){return agora}},
    AbortController,setTimeout:(f,ms)=>{disparar=f;espera=ms;return 1},clearTimeout:()=>{limpo=true},
    // Uma operação que ignora o cancelamento também precisa soltar a montagem.
    fetch:(_,init)=>{sinal=init.signal;return new Promise(()=>{})}
  }})
  const {iniciarMusica0101}=local('lib/cinematic/musicaCalada0101.ts')
  const fonte={duration:15,elements:[trilha,...(comCena?apenasCena.elements:[])]}
  const nivelar=iniciarMusica0101(fonte,'u','musica')
  assert.ok(sinal,'música já começou enquanto a cena está pendente')
  agora=tempoCena
  const pronto=p.garantirSom0101(fonte,async()=>{buscas++;return null},
    (url,inicio)=>nivelar(url,inicio,comCena?-18:undefined))
  assert.equal(espera,resto)
  assert.equal(sinal.aborted,false)
  agora+=espera
  disparar?.()
  const resultado=await pronto
  assert.ok(agora<=12000)
  assert.ok(sinal.aborted && limpo)
  assert.equal(buscas,0)
  assert.equal(resultado.musica,!comCena)
  assert.deepEqual(structuredClone(resultado.source.elements),comCena?apenasCena.elements:[{...trilha,volume:'12%'}])
}
const montagem=readFileSync('app/api/compose/route.ts','utf8')
assert.ok(montagem.indexOf('iniciarMusica0101(source,')>0 && montagem.indexOf('iniciarMusica0101(source,')<montagem.indexOf('await som0101(source)'))
let pedidosMusica=0
const indevida=async()=>{pedidosMusica++;return null}
for(const elements of [[],[trilha],[...apenasCena.elements,trilha]]){
  const sem=await p.garantirSom0101({duration:15,elements},indevida,indevida,true)
  assert.equal(sem.musica,false)
  assert.deepEqual(structuredClone(sem.source.elements),elements.filter(e=>e.track===16))
}
assert.equal(pedidosMusica,0)
const acervo=await p.garantirSom0101(semSom,async()=>trilha.source,async()=>{throw Error('sem medida')})
assert.equal(acervo.source.elements.at(-1).source,trilha.source)
assert.equal(acervo.source.elements.at(-1).volume,'12%')
assert.equal(acervo.source.elements.at(-1).loop,true)
console.log('OK prazos de 5 e 12 s, cena sem música, mesma música a 12% e reserva do acervo')
console.log('OK portões com e sem legenda, quadro escuro e faixa ausente')
// A tela consulta antes da subida automática de duração e reaproveita a resposta no envio.
const abaInterna=createOfflineLoader({globals:{window:{sessionStorage:{getItem:k=>k==='kineo:interno:3112:atelier'?'1':null}}}})('lib/cinematic/filmeCalado0101.ts')
assert.equal(abaInterna.adiarMedida0101('atelier','seedance',15,'No narration'),true)
assert.equal(abaInterna.adiarMedida0101('atelier','seedance',30,'No narration'),false)
assert.equal(abaInterna.adiarMedida0101('visitante','seedance',15,'No narration'),false)
assert.equal(abaInterna.adiarMedida0101('atelier','seedance',15,'A red kite'),false)
const clienteTela=readFileSync('app/(dashboard)/generate/GenerateClient.tsx','utf8').replaceAll('\r','')
const recorte=(a,b)=>{
  const i=clienteTela.indexOf(a),j=clienteTela.indexOf(b,i)
  assert.ok(i>=0 && j>i)
  return clienteTela.slice(i,j)
}
assert.match(clienteTela,/<NadaAndando parado=\{\(\) => [^}]*&& !calado0101\.ocupado\(\)\}/)
const antesDaMedida=recorte('    let tentativa0101: string','    verbatimOrderHoldRef.current = false')
const condicao=recorte('      const baseChecagem = expandBaseRef.current','        // STUDIO-CONTADOR-VOZ')
const antesDoEnvio=recorte('    const atual0101 = () => dispatchRevision','    const filmSubmission = mode')
const exercitar=async (leitura,podeLer0101=true,...resto)=>{
  const final=resto.length?resto[0]:leitura
  let consultas=0, fechamentos=0
  const ctx={podeLer0101,alvoAnalise:15,avatarImageUrl:null,pedidoComoCliente3112:()=>({}),overridePrompt:'A sailboat, no narration',
    aprovada:null,peneira0101:p.peneira0101,editorRevisionRef:{current:1},initialUserId:'u',currentUserIdRef:{current:'u'},
    opts:{},phase:'idle',newGenerationAttemptId:()=>id,calado0101:{
      revisar:async()=>{consultas++; return leitura},
      encerrar:async(filmeId)=>{assert.equal(filmeId,id);fechamentos++;return final}},
    previaCalada0101:{current:null},textoRevisado3012:false,scriptMode:'verbatim',expandBaseRef:{current:'script'},
    generationAttemptRef:{current:null},duration:15,dispatchRevision:1,generationInFlightRef:{current:true},original:'A sailboat, no narration'}
  const corpo=ts.transpileModule('async function verificar(){let medir=false; async function analisar(){'+antesDaMedida+condicao+
    'medir=true } generationAttemptRef.current=tentativa0101 || "original" } await analisar();'+
    'phase="script_preview"; opts={skipPreview:true}; overridePrompt="Revised script without dialogue"; await analisar();'+antesDoEnvio+
    'return [medir,leitura0101] }',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
  const res=await Function(...Object.keys(ctx),corpo+';return verificar()')(...Object.values(ctx))
  assert.equal(fechamentos,leitura==='falha_leitura'?1:0)
  return [...res,consultas]
}
assert.deepEqual(await exercitar(voz),[false,voz,1])
assert.deepEqual(await exercitar(legenda),[true,legenda,1])
assert.deepEqual(await exercitar('desfeito'),[true,'desfeito',1])
assert.deepEqual(await exercitar('falha_leitura',true,voz),[true,voz,1])
assert.deepEqual(await exercitar('falha_leitura',true,'desfeito'),[true,'desfeito',1])
assert.deepEqual(await exercitar('falha_leitura'),[true,'falha_leitura',1])
// Sem resposta nenhuma do servidor, o clique segue com o filme narrado de sempre.
assert.deepEqual(await exercitar('falha_leitura',true,undefined),[true,'falha_leitura',1])
assert.deepEqual(await exercitar(voz,false),[true,null,0])
assert.deepEqual(await exercitar(null),[true,null,1])
console.log('OK tela antes da régua, uma leitura, desfazer e conta comum')
const frases=[
  'A young potter at the market shapes a little clay cup and paints a sailboat on the outside rim.',
  'She wraps the cup in yellow paper and takes the last evening ferry across the bay to visit home.',
  'Her grandfather opens the parcel and points to the real sailboat outside, now glowing under the last orange sunlight.'
]
const roteiroVisual=partes=>partes.map((v,i)=>['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+['A potter painting a boat','The potter boarding a ferry','Her grandfather opening a gift'][i]+', summer by the bay] '+v).join('\n\n')
assert.equal(frases.join(' ').split(/\s+/).length,57)
for(const partes of [frases,['She paints.','She crosses.','He smiles.']]){
  for(const escolha of [legenda,voz]){
    const f=await pedirFilme({email:casa,script:roteiroVisual(partes),idea:'A family gift',
      perfil:{plan:'creator',has_paid:true,video_credits:400,trial_status:null},
      corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',
        look_source:'create_film',filme_calado_0101:escolha}})
    const diagnostico=JSON.stringify(f.json).slice(0,360)
    if(escolha===legenda){
      assert.equal(f.status,422,diagnostico)
      assert.ok(partes===frases?/script_too_long/.test(f.json.reason):f.json.narrationTooShort,diagnostico)
      assert.equal(f.credito.length,0)
    }else{
      assert.equal(f.status,200,diagnostico)
      assert.equal(f.json.duration,15)
      assert.equal(f.json.filme_calado_0101.narration,'none')
      for(const frase of partes)assert.ok(f.json.voiceover_script.includes(frase),f.json.voiceover_script)
      assert.ok(!f.mundo.registro.some(x=>x.tipo==='voz'))
    }
  }
}
console.log('OK 57 e seis palavras, sem cortes e sem TTS, com recusa só no narrado')
const longo=await filme(casa,ambos,undefined,false,30,true)
assert.equal(longo.marca.motivo,'duracao')
assert.ok(semTexto(longo) && som(longo,4))
const longoComLegenda=await filme(casa,voz,undefined,false,30,true)
assert.equal(longoComLegenda.marca.motivo,'duracao')
assert.ok(!semTexto(longoComLegenda) && som(longoComLegenda,4))
console.log('OK 30 s, finalização pelo serviço, narração e legenda preservadas')
// A primeira montagem não encontra nem a trilha principal nem a reserva do acervo.
function semMusica(f,s){
  if(f==='lib/musicScore.ts') return 'export async function selectMusicForScript(){return null}'
  if(f==='lib/pixabayMusic.ts') return 'let buscas=0;\n'+s.replace(/(export async function getBackgroundMusicUrl[^\n]+\{)/,
    '$1 if (!mood || ++buscas === 1) return null;')
  return s
}
const reserva=await filme(casa,ambos,semMusica,true,15,true,true)
assert.match(som(reserva,8).source,/-musica\.wav$/)
assert.equal(som(reserva,8).volume,'100%')
assert.equal(reserva.medidas.at(-1).integrated_loudness,-18)
assert.equal(reserva.eventos.at(-1).musica,true)
assert.ok(semTexto(reserva) && !som(reserva,4) && !som(reserva,16) && som(reserva,8))
assert.equal(reserva.tts,0)
console.log('OK reserva, sem envio mudo, montagem refeita com música do acervo')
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
const narrado=await filme(casa,{...legenda,music:'none'})
assert.ok(semTexto(narrado) && som(narrado,4))
assert.ok(narrado.tts>0)
assert.equal(narrado.recibo,curto.recibo)
assert.equal(som(curto,8).volume,'25.1%')
assert.equal(som(curto,16).volume,'100%')
assert.ok(parseFloat(som(curto,16).volume)>parseFloat(som(narrado,16).volume))
const natural=await filme(casa,lidaNaTela,undefined,false,15,true,false,textos.semMusica[0])
assert.ok(som(natural,16) && !som(natural,8) && natural.marca.semMusica)
assert.equal(natural.eventos[0].musica,false)
assert.equal(natural.medidas.length,1)
const chamadaCurta={text:'Come back here',words:['Come','back','here'].map((word,i)=>({word,start:i,end:i+0.8})),
  segments:[{text:'Come back here',start:0,end:3,avg_logprob:-0.4,no_speech_prob:0.15}]}
const ondas=await filme(casa,leiturasMusica.get(textos.controleMusica[0]),undefined,false,15,true,false,textos.controleMusica[0],chamadaCurta)
assert.equal(ondas.cena.motivo,'voz')
assert.ok(!som(ondas,16) && som(ondas,8))
let duracao=15
if(process.argv.includes('--ffmpeg')){
  const {execFileSync}=await import('node:child_process')
  const {mkdtempSync,unlinkSync,rmdirSync}=await import('node:fs')
  const dir=mkdtempSync('scratchpad/sem-audio-'), arquivo=dir+'/ondas.mp4'
  try{
    execFileSync('ffmpeg',['-nostdin','-loglevel','error','-f','lavfi','-i','testsrc2=size=160x90:rate=10:duration=15','-an','-c:v','libx264','-threads','1',arquivo])
    const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',arquivo]))
    assert.deepEqual(info.streams.map(s=>s.codec_type),['video'])
    duracao=load('lib/mp4Duration.ts').probeMp4DurationSeconds(readFileSync(arquivo))
    assert.equal(duracao,15)
  }finally{unlinkSync(arquivo);rmdirSync(dir)}
}
const receber=recorte("if (data.phase === 'done') {","// Push #060 / #061")
const telaPronta=ts.transpileModule('async function entregar(){'+receber+'}}',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
for(const queda of [false,true]){
  const f=await filme(casa,leiturasMusica.get(textos.semMusica[1]),undefined,queda,15,true,false,textos.semMusica[1],chamadaCurta)
  if(!queda) assert.equal(f.cena.motivo,'voz')
  assert.equal(f.eventos.length,1)
  assert.equal(f.eventos[0].som,'nenhum')
  assert.equal(f.eventos[0].musica,false)
  assert.equal(f.fonte.elements.some(e=>e.type==='audio'),false)
  assert.ok(f.fonte.elements.filter(e=>e.type==='video').every(e=>e.volume==='0%'))
  assert.equal(f.medidas.length,queda?0:1)
  assert.equal(f.recibo,curto.recibo)
  let estado=f.portao
  const gate=await load('lib/free15Gate.ts').advanceFree15Gate({
    read:async()=>estado,now:Date.now,move:async(_,s)=>{estado=s;return true},scenes:()=>[],
    judge:async()=>({score:98,cap_limit:100,caps:[],frames:[],evidence_status:'complete'})
  },{url:'https://example.org/ondas.mp4',durationSeconds:duracao,snapshotUrl:null})
  assert.equal(gate.status,'passed',gate.reason)
  const noop=()=>{}
  let url,phase
  const ctx={data:{phase:'done',final_video_url:gate.media.url},lookAction:null,deductedRef:{current:true},
    setTextoEncurtadoK4:noop,setRenderProgress:noop,setActualEngineLabel:noop,engineLabelFor:noop,
    setCleanDeliveryEngineProven:noop,cleanLibraryFilmQuality:noop,setActualEngineNote:noop,relogio2912:{current:null},
    setRecoveredDelivery:noop,renderId:null,setFinalVideoUrl:v=>url=v,setLinkParaTrocar:noop,returningFilm:true,setPhase:v=>phase=v}
  await Function(...Object.keys(ctx),telaPronta+';return entregar()')(...Object.values(ctx))
  assert.equal(phase,'done')
  assert.equal(url,gate.media.url)
}
console.log('OK fala curta descartada, música só quando permitida, filme sem áudio no portão e na tela')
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
const base=fonteGit('59ed40aaa')
assert.ok(base)
const bytes=f=>JSON.stringify([f.motor,f.fonte,f.medidas,f.recibo,f.tts,f.marca])
for(const [email,valor,atual] of [[cliente,ambos,depois],[casa,legenda,narrado],[casa,'falha_leitura',padrão]]){
  const anterior=await filme(email,valor,base.fonte)
  assert.equal(bytes(atual),bytes(anterior))
}
const desligado=await filme(casa,ambos,modo('off'))
assert.equal(bytes(desligado),bytes(await filme(casa,null,base.fonte)))
const alterado=await filme(casa,legenda,(f,t)=>f==='lib/cinematic/somDeCena0101.ts'?t.replace('ABAIXO_DB = 10','ABAIXO_DB = 5'):t)
assert.notEqual(bytes(alterado),bytes(narrado))
console.log('OK narrado e cliente x 59ed40aaa, contraprova de ganho')
const aberto=await filme(cliente,leituraPublica,modo('public'),false,15,true)
assert.notEqual(aberto.casa,true)
assert.equal(aberto.marca.publico,true)
assert.equal(aberto.recibo,antes.recibo)
assert.ok(semTexto(aberto) && !som(aberto,4) && som(aberto,16))
assert.equal(aberto.tts,0)
console.log('OK public, conta comum, montagem pelo serviço e recibo')

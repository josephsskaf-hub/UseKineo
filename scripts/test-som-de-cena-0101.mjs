import { modoRascunho, provarRascunho } from './test-support/rascunho-todos-0101.mjs'
// node tests/som-de-cena-0101.mjs — rotas reais em memória, sem rede, SDK ou banco externo.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from '../scripts/test-support/offline-ts-loader.mjs'
import { pedirFilme } from '../scripts/test-support/rota-do-filme-2412.mjs'
import { fichaHistorica0101 as comFichaAntiga, modos0101 } from './test-support/modos-historia-0101.mjs'

const base = '3ae6818dd'
const geracao = 'app/api/generate-video-cinematic/route.ts', montagem = 'app/api/compose/route.ts'
const pedido = 'lib/cinematic/pedidoSomDeCena0101.ts', som = 'lib/cinematic/somDeCena0101.ts'
const antigos = new Map([geracao, montagem, 'lib/compose.ts', ...['desenhoFichaRota0312','cenaDoRoteirista3112','reservaVidu3112',
  'geminiNaEsteiraAsync2511','claim','volumeDaFala2612','volumeDaFalaGuardar2612'].map(f => 'lib/cinematic/'+f+'.ts')]
  .map(f => [f,execFileSync('git',['show',base+':'+f],{encoding:'utf8',maxBuffer:5e6}).replaceAll('\r','')]))
const main = (f,t) => antigos.get(f) ?? t
// A conta da casa já lia a folha na base. Só a folha aceita dispensava as fotos de cena.
const faladoNaBase = source => (f,t) => {
  const texto=comFichaAntiga(source)(f,t)
  if (f!==geracao || source===main) return texto
  const manterNaConversa="(typeof falaComFolha3112 !== 'undefined' && falaComFolha3112) ||"
  assert.equal(texto.split(manterNaConversa).length,2)
  return texto.replace(manterNaConversa,'')
}
const modo = m => modos0101('off','off',m)
const local = createOfflineLoader()
const casa = local('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0], cliente = 'cliente@example.org'
const P = local(pedido)
assert.equal(local(som).SOM_DE_CENA_0101, 'public')
const clipe = 'https://fal.media/clipe0.mp4', origem = 'https://fal.media/nivel.wav'
const medicao = { input_integrated: -32, input_true_peak: -10, output_integrated: -15, output_true_peak: -2 }
const wav = local('lib/audioPcm2212.ts').gravarWav2512({amostras:new Float32Array(24000*15),taxa:24000})
const historia = [
  ['The old boxer in a green apron picks up a rose from the basket','The old boxer picks up a red rose from the basket every morning.'],
  ['The same boxer carries a red rose to the door','Then the boxer takes it to the door and waits for the bell.'],
  ['The boxer puts the rose on the step','The bell rings and the boxer finally puts the rose on the step.'],
]
const script = historia.map(([p,v],i) => ['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+p+
  ', a narrow flower shop with a bare brick wall behind the counter, under warm ceiling bulbs] '+v).join('\n\n')
const J = Response.json.bind(Response)
async function filme({email=casa,source,extra={},queda=false,ouvido={text:'',words:[]}}={}) {
  const fontes = []
  const r = await pedirFilme({email,source:comFichaAntiga(source),script,idea:'An old boxer with a secret',segundosDaVoz:14,
    perfil:{plan:'creator',has_paid:true,video_credits:400,trial_status:null},recusaDoMotor:queda,
    corpo:{...(email===casa && {motor_0201:'gemini'}),script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',...extra},
    escuta: c => c.file.type === 'video/mp4' ? ouvido : null,
    redeAntes: async (url,init) => {
      if(url.endsWith('/trim-video'))return J({video:{url:'https://v3.fal.media/corte.mp4'}})
      if(url.includes('/upscale?'))return J({request_id:'abcd1234'})
      const req = /queue\.fal\.run\/google\/.*requests\/([0-9a-f-]+)(\/status)?$/.exec(url)
      if (req) return req[2] ? J({request_id:req[1],status:'COMPLETED'}) : J({video:{url:clipe}})
      if (url===clipe) return new Response(Buffer.alloc(20000))
      if (url.endsWith('/loudnorm')) return J({audio:{url:origem},summary:medicao})
      if (url===origem) return new Response(wav)
      if (url.includes('creatomate') && init.method==='POST') { fontes.push(init.corpo.source ?? init.corpo); return J([{id:'render-1',status:'planned'}]) }
      if (url.includes('/requests/') && !url.includes('/status')) return J({images:[{url:'https://v3.fal.media/files/opening.jpg',width:720,height:1280}]})
    },
    iaAntes:(t,p)=>{
      if(t.includes('fal.media/files/')) return JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95})
      if(p.response_format?.json_schema?.name==='abertura_3112') return JSON.stringify({main:'The old boxer in a green apron',kind:'human',gender:'man'})
      if (/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if (/props master of a short film/.test(t)) return '{"object":null}'
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/You are the casting director/.test(t)) return '{"characters":[]}'
    }})
  assert.equal(r.status,200,JSON.stringify(r.json).slice(0,120))
  const envio = re => {
    const body = r.pedidos.find(x=>re.test(x.url))?.corpo
    return typeof body==='string'?JSON.parse(body):body
  }
  const assinado = r.claim.find(e=>e.metadata?.response)?.metadata.response
  return {r,assinado,fontes,omni:envio(/queue\.fal\.run\/google\/gemini/),vidu:envio(/queue\.fal\.run\/fal-ai\/vidu/)}
}
async function montar({r,fontes}) {
  const x=r.mundo, g=r.json.generationId, host='https://www.usekineo.com/api/'
  const consultar=()=>x.load('@/app/api/cinematic-clip-status/route.ts').GET(new x.NextRequest(host+'cinematic-clip-status?generationId='+g+'&ids='+encodeURIComponent(JSON.stringify(r.json.fal_request_ids))))
  let sj=await (await consultar()).json()
  if(sj.pending)sj=await (await consultar()).json()
  assert.equal(sj.clips?.[0]?.url,clipe,JSON.stringify(sj).slice(0,200))
  const body=JSON.stringify({generationId:g,clip_urls:[clipe],voiceover_script:r.json.voiceover_script,duration:15,quality:'cinematic_ai',aspect:'9:16',language:'en',title:'x',scene_captions:['']})
  const go=()=>x.load('@/'+montagem).POST(new x.NextRequest(host+'compose',{method:'POST',headers:{'content-type':'application/json'},body}))
  const res=await go()
  assert.equal(res.status,200,JSON.stringify(await res.json()).slice(0,200))
  const aceitos=fontes.length
  await go()
  assert.equal(fontes.length,aceitos,'repetição não envia outra montagem')
  return {eventos:r.evento('som_de_cena_0101'),faixas:fontes[0].elements.filter(e=>e.type==='audio' && e.track===16)}
}
if(!process.argv.includes('--rapido') && !process.argv.includes('--exclusoes')) {
execFileSync(process.execPath,[process.argv[1],'--exclusoes'],{stdio:'inherit'})
// A referência histórica envia 720p. Isole o som na comparação interna e mantenha as duas chaves ativas para o cliente.
const semRascunho=modoRascunho('off')
const atual=await filme({source:(f,t)=>modo('internal')(f,semRascunho(f,t))})
assert.equal(atual.omni.resolution,'720p')
assert.ok(atual.omni)
assert.match(atual.omni.prompt,/ONE single continuous shot/)
assert.ok(atual.omni.prompt.includes(P.PEDIDO_SOM_0101))
assert.equal(atual.assinado.kling4_trial.som_de_cena_0101,true)
const final=await montar(atual)
assert.equal(final.eventos.length,1)
assert.equal(final.eventos[0].entrou,true,JSON.stringify(final.eventos))
assert.equal(final.faixas.length,1)
assert.match(final.faixas[0].source,/banco\.example\/storage\/.+-som-de-cena\.wav$/)
console.log('OK nascimento, consulta, montagem e repetição')

for(const email of [casa,cliente]) {
  const anterior=await filme({source:main,email})
  const desligado=await filme({source:modoRascunho('off',modo('off')),email})
  assert.equal(JSON.stringify(desligado.omni),JSON.stringify(anterior.omni),'off x main')
  const ativo=email===casa?atual:await filme({email,source:modoRascunho('internal',modo('internal'))})
  const marca=ativo.assinado.kling4_trial
  if(email===cliente) {
    assert.equal(JSON.stringify(ativo.omni),JSON.stringify(anterior.omni),'cliente x main')
    assert.ok(!marca.som_de_cena_0101)
    const sem=await montar(ativo)
    assert.deepEqual(sem,{eventos:[],faixas:[]})
  } else {
    assert.equal(marca.prompt_vidu_0101,anterior.omni.prompt)
    assert.equal(JSON.stringify(marca.kling4_reserva),JSON.stringify(anterior.assinado.kling4_trial.kling4_reserva))
    const v=local('lib/cinematic/reservaVidu3112.ts')
    const esperado=v.traduzirVidu3112(anterior.omni)
    assert.equal(esperado.pedido.input.audio,false)
    assert.deepEqual(v.traduzirVidu3112(v.entradaVidu0101(ativo.omni,marca)),esperado)
    const caiu=await filme({queda:true,source:modo('internal')})
    assert.equal(caiu.vidu?.prompt,esperado.pedido.input.prompt)
    assert.equal(caiu.vidu.audio,false)
    const antes=await montar(anterior)
    assert.equal(anterior.fontes.length,ativo.fontes.length,'quantidade de renders igual à main')
    assert.equal(antes.eventos.length,0)
    const linha=({fontes})=>fontes.map(f=>[f.duration,f.snapshot_time,f.elements.filter(e=>e.track!==16)
      .map(e=>[e.type,e.track,e.time,e.duration,e.trim_start,e.speed,e.volume,e.audio_fade_in,e.audio_fade_out])])
    assert.deepEqual(linha(ativo),linha(anterior),'ordem, duração, volumes, fades e capa x main')
  }
}
const aberto=await filme({email:cliente})
const fechadoSom=await filme({email:cliente,source:modoRascunho('internal')})
await provarRascunho(aberto.r,aberto.omni,fechadoSom.omni)
assert.ok(aberto.omni.prompt.includes(P.PEDIDO_SOM_0101))
assert.equal(aberto.assinado.kling4_trial.som_de_cena_0101,true)
assert.equal((await montar(aberto)).faixas.length,1)
console.log('OK main, off, cliente fechado e aberto, casa, Kling e Vidu')
const cortes=(f,t)=>f.endsWith('/cenaDoRoteirista3112.ts') ? t.replace("UMA_TOMADA_3112: 'off' | 'public' = 'public'", "UMA_TOMADA_3112: 'off' | 'public' = 'off'") : t
// Duas palavras com certeza, uma em cada trecho: o som da cena fica de fora.
const tres=await filme({source:cortes,ouvido:{text:'outra pessoa',words:[{word:'outra',start:0,end:1},{word:'pessoa',start:1,end:2}],
  segments:[
    {start:0,end:1,text:'trecho privado',no_speech_prob:0.3,avg_logprob:-0.2,compression_ratio:1.3},
    {start:1,end:2,text:'outro segredo',no_speech_prob:0.2,avg_logprob:-0.4,compression_ratio:1.6},
    {start:2,end:3,text:'frase final',no_speech_prob:0.99,avg_logprob:-1.8,compression_ratio:2.1},
  ]}})
assert.match(tres.omni.prompt,/3 shots with hard cuts/)
assert.ok(tres.omni.prompt.includes(P.PEDIDO_SOM_0101))
assert.doesNotMatch(tres.omni.prompt,/off-screen narrat|voice-over added later/i)
const vetado=await montar(tres)
assert.equal(vetado.eventos.length,1)
assert.equal(vetado.eventos[0].motivo,'voz')
assert.equal(vetado.eventos[0].palavras,2)
const { no_speech, logprob, compressao } = vetado.eventos[0]
assert.deepEqual([no_speech, logprob, compressao], [0.2, -0.4, 1.6])
assert.doesNotMatch(JSON.stringify(vetado.eventos),/outra|pessoa|privado|segredo|frase|texto|trechos/)
assert.equal(vetado.faixas.length,0)
console.log('OK três cortes, veto à voz')
}
if(process.argv.includes('--exclusoes')){
const idea='An otter refuses to share a shell in a 3D cartoon'
const fala=await local('lib/cinematic/escritorDeDialogo2511.ts').escreverDialogo2511({ideia:idea,segundos:15,regua:'cliente',umPersonagem:true,
  chamar:async()=>JSON.stringify({speakers:[{role:'otter',name:'',age:45,gender:'man',look:'sleek brown fur and a red scarf'}],
    shots:[['stands at the dock','I found this shell first, my dear friend.'],['holds it tightly','Nobody ever gave me something this very nice.'],
      ['looks at the water','Fine. Maybe we can share it today.'],['smiles at the sunset','It looks better with two of us.']]
      .map(([cue,line])=>({cue:'Otter '+cue,lines:[{speaker:'Otter',line}]}))})})
for(const caso of ['falado','infantil','faladoAtual']) {
  const envios=[]
  const fontes=caso==='faladoAtual' ? [modo('off'),undefined] : [main,modo('off'),undefined]
  for(const source of fontes) {
    if(caso!=='infantil'){
      const r=await pedirFilme({email:casa,script:fala.script,idea,source:caso==='falado'?faladoNaBase(source):source})
      assert.equal(r.fala,'falado')
      envios.push(r.pedidos.filter(x=>x.url.includes('gemini-omni')).map(x=>JSON.stringify(x.corpo)))
    } else {
      const infantil=await filme({source,extra:{kids_cartoon:'pip'}})
      assert.ok(infantil.assinado.kids_cartoon)
      envios.push(infantil.r.pedidos.filter(x=>x.url.includes('gemini-omni')).map(x=>JSON.stringify(x.corpo)))
    }
  }
  assert.ok(envios[0].length)
  for(const envio of envios.slice(1)) assert.deepEqual(envio,envios[0],caso)
}
console.log('OK filme falado e infantil')
process.exit(0)
}
// Mesmos adaptadores de imagem, texto e referência usados pelos três envios do Omni.
const rota=readFileSync(montagem,'utf8')
assert.match(rota,/const fonteDaPrevia0101 = source[\s\S]*elements: \[\.\.\.source.elements\][\s\S]*await som0101\(source\)[\s\S]*firstLook\(fonteDaPrevia0101, previewClip/)
assert.ok(rota.indexOf('const som0101 =')<rota.indexOf('let musicaEmCurso2912 ='))
const antigo=createOfflineLoader({source:main})
const adaptador='lib/cinematic/geminiNaEsteira2511.ts'
const gerar=(L,tipo)=>{
  const input={duration:15,resolution:'720p',aspect_ratio:'9:16',multi_prompt:historia.map(([prompt])=>({duration:5,prompt}))}
  const g=L(adaptador)
  if(tipo==='ref') return g.geminiDoKling4({...input,image_urls:['https://foto.test/a.jpg']},['the boxer'])
  if(tipo==='imagem') input.start_image_url='https://foto.test/b.jpg'
  return g.geminiDoGratis0212('on','kling/v4/'+(tipo==='imagem'?'image':'text')+'-to-video',input)?.entrada
}
for(const tipo of ['imagem','texto','ref']) {
  const entrada=gerar(local,tipo),antes=gerar(antigo,tipo)
  assert.ok(entrada,tipo)
  for(const [conta,chave] of [[true,'off'],[false,'off'],[false,'internal']])
    assert.equal(JSON.stringify(P.pedidoSom0101(entrada,conta,15,true,chave)),JSON.stringify(antes))
  for(const [conta,chave] of [[true,'internal'],[false,'public']]) {
    const novo=P.pedidoSom0101(entrada,conta,15,true,chave)
    assert.equal(novo.prompt.split(P.PEDIDO_SOM_0101).length,2)
    assert.deepEqual(novo.prompt.split('\n').slice(1),antes.prompt.split('\n').slice(1))
    for(const [seg,narrado] of [[15,false],[16,true],[30,true],[45,true],[60,true]])
      assert.equal(P.pedidoSom0101(entrada,conta,seg,narrado,chave),entrada)
  }
}
const modelo=local(adaptador).GEMINI_OMNI_REF_MODEL
const marca={engine_used:'kling4',som_de_cena_0101:true,motor_do_clipe:'gemini_omni_flash',motor_2912:{vencedor:'omni'}}
const ativo={duration:15,quality:'cinematic_ai',casa_2612:true,kling4_trial:marca}
const origemDoFilme={response:ativo,falModels:[modelo],authorizedCompletedUrls:[clipe]}
const fechado=createOfflineLoader({source:modo('internal')})
const admite=(c={},m={},o={},urls=[clipe],L=local)=>L(som).clipeComSom0101({...origemDoFilme,...o,response:{...ativo,...c,kling4_trial:{...marca,...m}}},urls)
assert.equal(admite(),clipe)
for(const c of [{casa_2612:false},{como_cliente:true}]) {
  assert.equal(admite(c),clipe)
  assert.equal(admite(c,{},{},[clipe],fechado),null)
}
for(const c of [{requested_duration:30},{duration:30},{duration:60},{kids_cartoon:{}},{omni_multibloco_0612:{}},{fala_exigida_2412:true},{quality:'cinematic_omni'}])
  assert.equal(admite(c),null)
for(const m of [{som_de_cena_0101:false},{fala_2511:{}},{fallback_started:true},{clip_duration:20},{gemini_queda:{}},{motor_do_clipe:'kling4'},{motor_do_clipe:'vidu_q4'},{motor_2912:{vencedor:'vidu_q4'}},{motor_2912:{vencedor:'kling4'}}])
  assert.equal(admite({},m),null)
for(const model of ['kling/v4/reference-to-video','fal-ai/vidu/q4/reference-to-video'])
  assert.equal(admite({},{},{falModels:[model]}),null)
assert.equal(admite({},{},{},['https://outro.test/x.mp4']),null)
assert.equal(admite({},{},{},[clipe,clipe]),null)
const C='lib/compose.ts', entrada={clipUrls:[clipe],voiceoverUrl:'https://b.test/voz.mp3',musicUrl:'https://b.test/musica.mp3',
  voiceoverScript:'The flowers are waiting for the bell.',sceneCaptions:[''],duration:15,quality:'cinematic_ai',aspect:'9:16',kling4TrialEngine:'kling4',realAudioDuration:14}
const antes=antigo(C).buildCreatomateSource(entrada), hoje=local(C).buildCreatomateSource(entrada)
assert.equal(JSON.stringify(hoje),JSON.stringify(antes))
for(const extra of [{falaDoMotor:true},{falaDoMotor:true,falaNivelada:['https://b.test/fala.mp3']},{realAudioDuration:15.4,fimDaCasa2612:true}])
  assert.equal(JSON.stringify(local(C).buildCreatomateSource({...entrada,...extra})),JSON.stringify(antigo(C).buildCreatomateSource({...entrada,...extra})))
console.log('OK adaptadores, longos, falado e assinatura')

const turno=()=>new Promise(resolve=>setImmediate(resolve))
async function ensaio({n=0,tempo=600,outras=1000,medida=medicao,segundos=15,erro='',arquivo=true,fonte=hoje,source,lido=null}={}) {
  let agora=0,sinal,guardou=0
  const timers=new Map(),chamadas=[]
  const marcar=(fn,ms)=>{timers.set(fn,agora+ms);return fn}
  const ate=async t=>{
    await turno()
    for(;;){
      const prox=[...timers].sort((a,b)=>a[1]-b[1])[0]
      if(!prox||prox[1]>t) break
      agora=prox[1];timers.delete(prox[0]);prox[0]();await turno()
    }
    agora=t
  }
  const L=createOfflineLoader({source,env:{FAL_KEY:'teste'},globals:{AbortController,Date:class extends Date{static now(){return agora}},
    setTimeout:marcar,clearTimeout:t=>timers.delete(t),fetch:async(url,init)=>{
      chamadas.push([url,JSON.parse(init.body)])
      if(erro==='fal') throw Error('fal')
      return J({audio:{url:origem},summary:medida})
    }}})
  const fechar=L(som).iniciarSom0101({clipe,userId:'u',generationId:'g',
    contar:async(u,s,m)=>{sinal=s;await new Promise(resolve=>marcar(resolve,tempo));if(erro==='whisper') throw Error('falha');if(lido) m({no_speech:null,logprob:null,compressao:null,...lido});return n},
    guardar:async a=>{guardou++;if(erro==='upload') throw Error('falha');return arquivo?{url:'https://b.test/'+a.nome+'.wav',segundos}:null}})
  const filme=structuredClone(fonte)
  await ate(outras)
  const p=fechar(filme)
  await ate(30_000)
  const r=await p
  assert.equal(chamadas.length,1)
  assert.deepEqual(chamadas[0],['https://fal.run/fal-ai/ffmpeg-api/loudnorm',{audio_url:clipe,integrated_loudness:-15,true_peak:-2,loudness_range:11,print_summary:true}])
  assert.ok(r.espera_ms<=4000)
  if(r.motivo==='prazo') { assert.ok(sinal.aborted);assert.equal(guardou,0) }
  const faixa=r.entrou?filme.elements.pop():null
  assert.deepEqual(filme,structuredClone(fonte),'ordem e duração, voz, música e capa intactas')
  return {r,faixa,guardou}
}
const limpo=await ensaio()
assert.deepEqual({...limpo.r},{entrou:true,motivo:'limpo',lufs:-32,palavras:0,ms:600,espera_ms:0})
assert.deepEqual({...limpo.faixa},{type:'audio',track:16,time:0,duration:15,source:'https://b.test/g-som-de-cena.wav',volume:'31.6%',loop:false,audio_fade_in:0.2,audio_fade_out:0.6})
const alto={...medicao,input_integrated:-20}
assert.equal((await ensaio({medida:alto})).faixa.volume,'31.6%','dez abaixo da voz')
assert.equal((await ensaio({medida:{...medicao,input_integrated:-50}})).faixa.volume,'5%','cena quieta continua quieta')
const quieta={...medicao,input_integrated:-40}
assert.equal((await ensaio({medida:quieta})).faixa.volume,'15.8%','sobe no máximo nove')
assert.equal((await ensaio({medida:{...medicao,output_integrated:-22,output_true_peak:-9}})).faixa.volume,'70.7%','abaixo do alvo entra com o ganho do nível medido')
for(const [tempo,outras,espera,entrou] of [[600,1000,0,true],[1500,1000,500,true],[3000,1000,2000,true],[6000,1000,4000,false],[18000,1000,4000,false],[14000,13000,0,false],[13000,11500,500,false]]) {
  const {r}=await ensaio({tempo,outras,n:1})
  assert.equal(r.entrou,entrou)
  assert.equal(r.espera_ms,espera)
  assert.equal(r.ms,Math.min(tempo,12000,outras+4000))
  console.log('ms conferência / outras etapas / acréscimo',tempo,outras,r.espera_ms,r.motivo)
}
for(const [caso,motivo] of [[{n:2},'voz'],[{n:34},'voz'],[{n:null},'transcricao'],[{n:-1},'transcricao'],[{erro:'whisper'},'falha'],
  [{erro:'fal'},'falha'],[{erro:'upload'},'falha'],[{arquivo:false},'arquivo'],[{segundos:9},'arquivo'],[{segundos:16},'arquivo'],
  [{medida:null},'sem_medida'],[{medida:{...medicao,input_integrated:-61}},'baixo'],[{medida:{...medicao,input_true_peak:null}},'sem_medida'],
  [{medida:{...medicao,output_true_peak:1}},'nivel_invalido'],[{medida:{...medicao,output_integrated:-10}},'nivel_invalido'],[{medida:{...medicao,output_integrated:-31}},'nivel_invalido']]) {
  const {r,faixa,guardou}=await ensaio(caso)
  assert.equal(r.motivo,motivo,JSON.stringify(caso))
  assert.equal(faixa,null)
  if(motivo==='voz') {assert.equal(r.palavras,caso.n);assert.equal(guardou,0)}
}
const lento=local(C).buildCreatomateSource({...entrada,realAudioDuration:15.4,fimDaCasa2612:true})
const video=lento.elements.find(e=>e.type==='video')
const comVelocidade=await ensaio({fonte:lento})
assert.equal(comVelocidade.faixa.duration,video.duration)
assert.equal(comVelocidade.faixa.speed,video.speed)
const pico=await ensaio({medida:{...medicao,output_true_peak:0}})
assert.ok(20*Math.log10(parseFloat(pico.faixa.volume)/100)<=-12)
console.log('OK volume, pico, falhas, atrasos e composição')

// Contraprovas de falhas que seriam indistinguíveis de silêncio na API de legenda.
let retorno
const carregarLeitor=source=>createOfflineLoader({source,env:{OPENAI_API_KEY:'test'},globals:{Blob,fetch:async()=>new Response(Buffer.alloc(20000))},
  mocks:{openai:{__esModule:true,toFile:async b=>b,default:class {
    audio={speech:{create:async()=>{}},transcriptions:{create:async()=>{if(retorno instanceof Error) throw retorno;return retorno}}}
  }}}})(C)
const leitor=carregarLeitor()
const antesDoOuvido=execFileSync('git',['show','b254c523d:'+C],{encoding:'utf8',maxBuffer:5e6})
const leitorAnterior=carregarLeitor((f,t)=>f===C?antesDoOuvido:t)
const legado=async l=>JSON.stringify([
  await l.transcribeClipWithTimestamps(clipe),
  await l.transcribeClipWithTimestampsAndDuration(clipe),
  await l.contarPalavrasDoClipe0101(clipe,new AbortController().signal),
])
for (const [resposta,esperado] of [
  [new Error('offline'),null],[{},null],[{words:[],text:'uma frase'},null],
  [{words:[{word:'incompleta'}],text:'incompleta'},null],[{words:[],text:''},0],
  [{words:[{word:'duas',start:0,end:1}],text:'duas palavras'},2],
  [{words:[{word:'duas palavras',start:0,end:1}],text:'duas palavras'},2],
  [{words:[{word:'olá',start:0,end:1,sentenceEnd:true}],text:'olá',duration:15,
    segments:[null,{start:0,end:1,text:'olá',no_speech_prob:0,avg_logprob:-0.3,compression_ratio:1}]},1],
]) {
  retorno=resposta
  assert.equal(await leitor.contarPalavrasDoClipe0101(clipe,new AbortController().signal),esperado)
  assert.equal(await legado(leitor), await legado(leitorAnterior), 'retornos do clipe byte a byte com b254c523d')
}
console.log('OK Whisper, três retornos antigos byte a byte')
const mutantes=[
  ['n >= 2','n > 2',{n:2},r=>!r.r.entrou],
  ['n >= 2','n >= 1',{n:1},r=>r.r.entrou],
  ['lufs <= -60','lufs <= -100',{medida:{...medicao,input_integrated:-64}},r=>!r.r.entrou],
  ['Math.abs(arquivo.segundos - 15) > 0.3','false',{segundos:10},r=>!r.r.entrou],
  ['audio_fade_in: 0.2','audio_fade_in: 0',{},r=>r.faixa.audio_fade_in===0.2],
  ['audio_fade_out: 0.6','audio_fade_out: 0',{},r=>r.faixa.audio_fade_out===0.6],
  ['ABAIXO_DB = 10','ABAIXO_DB = 4',{medida:alto},r=>r.faixa.volume==='31.6%'],
  ['SUBIDA_MAX_DB = 9','SUBIDA_MAX_DB = 26',{medida:quieta},r=>r.faixa.volume==='15.8%'],
  ['TETO_DBTP_2412 - som.teto','100',{medida:{...alto,output_true_peak:0}},r=>parseFloat(r.faixa.volume)<26],
  ['url: arquivo.url','url: som.origem',{},r=>r.faixa.source.includes('b.test')],
  ['ESPERA_MS = 4_000','ESPERA_MS = 200',{tempo:1500},r=>r.r.entrou],
  ['PRAZO_MS = 12_000','PRAZO_MS = 22_000',{tempo:13000,outras:14000},r=>!r.r.entrou],
  ['duration: video.duration','duration: 10',{},r=>r.faixa.duration===15],
  ['speed: video.speed',"speed: '100%'",{fonte:lento},r=>r.faixa.speed===video.speed],
]
for(const [alvo,troca,caso,correto] of mutantes) {
  assert.equal(readFileSync(som,'utf8').split(alvo).length,2)
  const resultado=await ensaio({...caso,source:(f,t)=>f===som?t.replace(alvo,troca):t})
  assert.equal(correto(resultado),false,'sobreviveu '+alvo)
}
console.log('OK contraprovas',mutantes.length)

// A regra soma as palavras dos trechos com certeza. Igualdade nos limites reprova.
const { vozDeVerdade0101: voz } = local(som)
const trecho = { de: 0, ate: 2, no_speech: 0.49, logprob: -0.59, compressao: 1.3, texto: 'uma frase' }
const palavras = [{ palavra: 'uma', de: 0, ate: 1 }, { palavra: 'frase', de: 1, ate: 2 }]
assert.equal(voz([trecho], palavras), true)
for (const ruim of [{ no_speech: 0.5 }, { logprob: -0.6 }, { no_speech: null }, { logprob: null },
  { no_speech: -1 }, { logprob: NaN }, { ate: 1 }, { de: 1 }]) assert.equal(voz([{ ...trecho, ...ruim }], palavras), false)
assert.equal(voz([], palavras), false)
assert.equal(voz([trecho], palavras.slice(0, 1)), false)
assert.equal(voz([{ ...trecho, ate: 1 }, { ...trecho, de: 1 }], palavras), true)
assert.equal(voz([{ ...trecho, ate: 1 }, { ...trecho, de: 1, logprob: -0.9 }], palavras), false)
assert.equal(voz([{ ...trecho, logprob: -5 }, trecho], palavras), true)
assert.equal(voz([trecho], [palavras[0], { palavra: '...', de: 1, ate: 2 }]), false)
assert.equal(voz([trecho], [palavras[0], { palavra: 'fora', de: 1.9, ate: 2.1 }]), false)
const inventada = { trechos: [{ de: 9.7, ate: 10.4, no_speech: 0.43, logprob: -0.9 }], falas: [{ palavra: 'frase', de: 9.7, ate: 10 }, { palavra: 'inventada', de: 10, ate: 10.4 }] }
for (const [lido, motivo] of [[inventada, 'limpo'], [null, 'voz'], [{ trechos: [], falas: inventada.falas }, 'voz'],
  [{ ...inventada, trechos: [{ ...inventada.trechos[0], logprob: null }] }, 'voz'], [{ ...inventada, trechos: [{ ...inventada.trechos[0], logprob: -0.4 }] }, 'voz'],
  [{ ...inventada, trechos: [...inventada.trechos, { de: 1, ate: 2, no_speech: 0.1, logprob: -0.3 }], falas: [...inventada.falas, { palavra: 'duas palavras', de: 1, ate: 2 }] }, 'voz']]) {
  const { r, faixa } = await ensaio({ n: 4, lido })
  assert.equal(r.motivo, motivo, JSON.stringify(lido))
  assert.equal(!!faixa, motivo === 'limpo')
  assert.equal(r.palavras, 4)
}
for (const [alvo, outro] of [['&& !falaInventada0101(lida)', ''], ['l.trechos.length > 0', 'true'], ['&& finito(t.logprob))', ')'], ['const MIN_LOGPROB = -0.6', 'const MIN_LOGPROB = -0.95']]) {
  assert.equal(readFileSync(som, 'utf8').split(alvo).length, 2, alvo)
  const casos = [[inventada, true], [{ trechos: [], falas: inventada.falas }, false], [{ ...inventada, trechos: [{ ...inventada.trechos[0], logprob: null }] }, false]]
  let pegou = false
  for (const [lido, entra] of casos) if (!!(await ensaio({ n: 4, lido, source: (f, t) => f === som ? t.replace(alvo, outro) : t })).faixa !== entra) pegou = true
  assert.ok(pegou, 'sobreviveu ' + alvo)
}
console.log('OK voz calibrada, limites estritos, emendas e frase inventada')

// Opcional: medição física local do ganho e dos fades com ruído rosa, sem música ou mídia do cliente.
if(process.argv.includes('--ffmpeg')) {
  const medir=(filtros)=>{
    const out=execFileSync('ffmpeg',['-hide_banner','-nostdin','-loglevel','error','-threads','1','-filter_threads','1',
      '-f','lavfi','-i','anoisesrc=d=15:c=pink:a=0.15:r=48000:seed=71','-af',filtros,'-ar','48000','-ac','1','-f','f32le','pipe:1'],{maxBuffer:4e6})
    return new Float32Array(out.buffer,out.byteOffset,out.length/4)
  }
  const filtro='loudnorm=I=-15:TP=-2:LRA=11'
  const nivelada=medir(filtro)
  const medirLufs=local('lib/audioVolume2412.ts').medirLufs2412
  const dbtp=20*Math.log10(nivelada.reduce((p,x)=>Math.max(p,Math.abs(x)),0))
  const medido=medirLufs(nivelada,48000)
  const {faixa}=await ensaio({medida:{...alto,output_integrated:medido,output_true_peak:dbtp}})
  const pronta=medir(filtro+',volume='+parseFloat(faixa.volume)/100+',afade=t=in:st=0:d='+faixa.audio_fade_in+
    ',afade=t=out:st='+(faixa.duration-faixa.audio_fade_out)+':d='+faixa.audio_fade_out)
  const saida=medirLufs(pronta,48000)
  assert.ok(Math.abs(saida+25)<0.6)
  assert.equal(pronta.length,15*48000)
  assert.ok(Math.abs(pronta[0])<0.0001 && Math.abs(pronta.at(-1))<0.0001)
  console.log('FFmpeg local, LUFS medidos',medido.toFixed(2),saida.toFixed(2))
}

// node scripts/test-musica-da-historia-3112.mjs — somente simuladores, em série.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const casos = fs.readFileSync('scripts/fixtures/musica-da-historia-3112.jsonl','utf8').trim().split(/\r?\n/).map(s => JSON.parse(s))
const climas = 'tender playful funny wonder adventure hopeful romantic celebration calm melancholic grief mysterious tense eerie battle epic modern_tech energetic'.split(' ')
const ponte = 'emotional nature nature nature epic emotional emotional nature nature emotional emotional suspense suspense suspense epic epic tech hustle'.split(' ')
assert.equal(casos.length, 60)
assert.equal(new Set(casos.map(x=>x.story)).size, 60)
assert.equal(new Set(casos.map(x=>x.language)).size, 8)
assert.deepEqual([...new Set(casos.map(x=>x.expected))], climas)
const historia = 'lib/musicaDaHistoria3112.ts', audio = 'lib/audioNoClique.ts', score = 'lib/musicScore.ts'
const pix = 'lib/pixabayMusic.ts', ponto = 'lib/musicaNoPonto2712.ts', server = 'lib/audioNoCliqueServer.ts'
const roteiro = 'O mapa começa na estação. SINAL_PRIVADO'
const resposta = (clima, extra={}) => ({clima, segundo:clima==='tender'?'wonder':'tender', intensidade:'medium', infantil_ou_fofo:false, medo:false, ...extra})
const ligacao = "MUSICA_DA_HISTORIA_3112: 'public' | 'off' = 'public'"
const mundo = (source) => {
  let tempo=10, timer, leitor, registro, executar, post, sinal, atraso=17
  const pedidos=[], envios=[], eventos=[], logs=[]
  const db = { from: () => ({
    insert: async row => {registro=row.metadata;eventos.push(row);return {}},
    update: row => ({eq: async()=>{registro=row.metadata;eventos.push(row);return {}}}),
    select: ()=>({eq: ()=>({maybeSingle: async()=>({data:{metadata: registro}})})}),
  }) }
  const loader = createOfflineLoader({source,env:{OPENAI_API_KEY:'mock',NEXT_PUBLIC_SUPABASE_URL:'mock',SUPABASE_SERVICE_ROLE_KEY:'mock'},
    mocks:{
      '@/lib/narration/niche-mapping':{detectNiche:()=> 'facts'},
      '@supabase/supabase-js':{createClient:()=>db}, '@/lib/compose':{}, '@/lib/narration/elevenlabs':{},
      '@/lib/vozGemini2212':{}, '@/lib/kling4TrialScript':{}, '@/lib/narration/generoDoNarrador0112':{},
      '@/lib/scriptParser':{stripScriptMarkers:x=>x}, '@/lib/textLanguage':{narrationLanguage:()=> 'pt'},
      '@/lib/vozDoFilmeCurto':{vozAssinadaDoClaim:()=>null}, '@/lib/hollywood/hostVoice':{},
      '@/lib/cinematic/speechContract':{collectSceneNarrations:()=>[]}, '@/lib/whisperNaEscrita':{},
      '@/lib/cinematic/falaDosPersonagens2511':{falaPedidaNoClaim2611:()=>true,falaEnviadaNoClaim2611:()=>true,semRotulosDaFala2611:x=>x},
      '@/lib/posResposta':{podeAdiarParaDepoisDaResposta:()=>true,depoisDaResposta:(_,f)=>{executar=f;return true}},
    },globals:{AbortController,console:{log:(...a)=>logs.push(a),warn:(...a)=>logs.push(a)},
      Date:class extends Date {static now(){return tempo}},
      setTimeout:(f,ms)=>{timer={f,ms};return 1},clearTimeout:()=>{},
      fetch:async (url,init)=>{
        post=JSON.parse(init.body);pedidos.push(post);sinal=init.signal
        const dado=leitor
        if(dado==='atraso'){tempo+=timer.ms;timer.f();return new Promise(()=>{})}
        tempo+=atraso
        if(dado==='rede') throw Error(roteiro)
        return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:dado==='lixo'?'???':JSON.stringify(dado)}}]})}
      }
    }})
  const a=loader(audio), m=loader(historia), p=loader(pix), l=loader('lib/lyriaMusic.ts'), dir=loader('lib/musicDirection.ts')
  const job=id=>({requestId:id,statusUrl:'https://status',responseUrl:'https://res'})
  l.submeterLyria=async prompt=>{envios.push(prompt);return job(String(envios.length))}
  l.esperarLyria=async(j,_,motivo)=>{
    if(j.requestId==='1'){motivo?.({http:422,tipo:'content_policy_violation'});return null}
    return 'https://segunda'
  }
  let recalculos=0, compras=0
  const antiga=dir.resolveMusicDirection
  dir.resolveMusicDirection=(...a)=>{recalculos++;return antiga(...a)}
  l.getLyriaMusicUrl=async()=>{compras++;return 'https://antiga'}
  const selecionar=loader(score).selectMusicForScript
  const montar=(esperarLyria=l.esperarLyria)=>a.montagemComAudioDoClique({db,generationId:'g1',orcamentoLyriaMs:45000,agora:()=>tempo,dormir:async ms=>{tempo+=ms},esperarLyria})
  const tocar=(gancho=montar(),extra={})=>selecionar({script:'Murder, war, conflict',seed:'filme',escolhaDoClique:gancho.escolhaDoClique,lyriaPronta:gancho.musica,...extra})
  const agendar=async (opts={})=>{
    leitor=resposta('wonder')
    const n=pedidos.length
    assert.ok(await loader(server).agendarAudioNoClique({generationId:'g1',userId:'p',quality:'cinematic_ai',response:{voiceover_script:roteiro},roteiro:'PRIMEIRA_FALA',...opts}))
    assert.equal(pedidos.length,n)
    await executar()
  }
  const ler=async (x,input={},id='g1')=>{leitor=x;return m.decidirMusica3112({script:roteiro,...input},id)}
  return {a,m,p,loader,ler,agendar,tocar,montar,job,pedidos,envios,eventos,logs,antiga,l,
    get tempo(){return tempo}, set tempo(t){tempo=t}, set atraso(t){atraso=t}, get timer(){return timer}, db, get post(){return post},get sinal(){return sinal},get reg(){return registro},set reg(r){registro=r},
    get recalculos(){return recalculos},get compras(){return compras}}
}

async function provar(source, todos=false) {
  const w=mundo(source)
  assert.equal(w.a.musicaDaHistoriaLigada(),true)
  const longa='a'.repeat(34000)+roteiro
  const [a,b]=await w.ler(resposta('tense'),{script:longa})
  assert.equal(w.post.model,'gpt-6-luna')
  assert.equal(w.post.reasoning_effort,'none')
  assert.equal(w.post.response_format.type,'json_schema')
  assert.equal(w.post.response_format.json_schema.strict,true)
  assert.equal(w.post.messages.at(-1).content,longa)
  assert.equal(a.leitura_ms,17)
  assert.equal(a.origem,'leitura')
  assert.notEqual(a.prompt,b.prompt)
  assert.equal(a.versao,(await w.ler(resposta('tense')))[0].versao)
  assert.notEqual(a.versao,(await w.ler(resposta('tense'),{},'g2'))[0].versao)
  const textos=new Set()
  for(const [i,c] of climas.entries()){
    assert.equal(w.p.catalogo3112[c],ponte[i])
    for(const v of [1,2]){
      const t=w.m.texto3112(c,v,'medium')
      for(const trecho of ['BPM','Instrumental only','no competing lead melody','first second','beneath narration','Medium intensity']) assert.ok(t.includes(trecho),trecho)
      assert.match(t,/major|minor/)
      assert.doesNotMatch(t,/Dark cinematic underscore/)
      assert.notEqual(t,w.m.texto3112(c,v,'low'))
      textos.add(t)
    }
    assert.ok((await w.p.faixaDaHistoria3112(c,'s',async()=>({data:[]}))).includes('/'+ponte[i]+'-'))
  }
  assert.equal(textos.size,36)
  const lista=async c=>({data:[{name:'a.txt'},{name:c+' 01.mp3'}]})
  w.p.atualizarPasta3112('wonder')
  assert.match(await w.p.faixaDaHistoria3112('wonder','s',lista),/music\/wonder\/wonder%2001.mp3$/)
  w.p.atualizarPasta3112('wonder')
  assert.match(await w.p.faixaDaHistoria3112('wonder','s',async()=>{throw Error()}),/nature-/)
  for(const c of ['eerie','battle','tense','mysterious']){
    const erro=resposta(c,{infantil_ou_fofo:true})
    assert.equal((await w.ler(erro))[0].clima,'tender')
    assert.equal((await w.ler(resposta(c),{vertical:'kids_story'}))[0].clima,'tender')
    assert.equal((await w.ler({...erro,segundo:c==='battle'?'tense':'battle'}))[0].clima,'playful')
    assert.equal((await w.ler({...erro,medo:true}))[0].clima,c)
    assert.equal((await w.ler({...erro,medo:true},{vertical:'kids_story'}))[0].clima,'playful')
    assert.equal((await w.ler(resposta('wonder',{segundo:c,medo:true}),{vertical:'kids_story'}))[0].segundo,'tender')
    assert.equal((await w.ler(resposta('tender',{infantil_ou_fofo:true,segundo:c})))[0].segundo,'wonder')
  }
  assert.equal(w.recalculos,0)
  for(const x of ['rede','lixo',resposta('suspense'),resposta('funny',{intensidade:'high'}),resposta('funny',{segundo:'x'}),resposta('funny',{segundo:'funny'}),resposta('funny',{medo:0}),resposta('funny',{infantil_ou_fofo:null}),resposta('funny',{extra:1}),'atraso']){
    let r
    await assert.doesNotReject(async()=>{[r]=await w.ler(x,{script:'war battle'})})
    assert.equal(r.origem,'regra_antiga')
    assert.equal(r.clima,'calm');assert.match(r.prompt,/Neutral cinematic/)
    if(x==='atraso'){assert.equal(r.leitura_ms,2000);assert.ok(w.sinal.aborted)}
  }
  for (const [sinais,c] of [[{vertical:'mystery'},'mysterious'],[{look:'animated3d'},'wonder'],[{nicho:'technology'},'modern_tech'],[{vertical:'kids_story',nicho:'horror'},'playful']]){
    assert.equal((await w.ler('lixo',sinais))[0].clima,c)
  }
  w.atraso=2000
  assert.equal((await w.ler(resposta('funny')))[0].clima,'funny')
  w.atraso=2001
  assert.equal((await w.ler(resposta('funny')))[0].clima,'calm')
  w.atraso=17
  const n=w.pedidos.length
  for(const [rawScript,c] of [['Música: alegre','celebration'],['[sem música]',null],['Music: epic','epic'],['Music: suspense','playful']]){
    const [r]=await w.ler(resposta('battle'),{rawScript,vertical:'kids_story'})
    assert.equal(r.clima,c);assert.equal(r.origem,'instrucao');assert.equal(r.leitura_ms,0)
  }
  assert.equal(w.pedidos.length,n)
  if(todos) for(const {story,expected} of casos){
    for(const x of [resposta(expected),resposta('tense',{infantil_ou_fofo:true}),'lixo','atraso']){
      const [r]=await w.ler(x,{script:story})
      assert.equal(w.post.messages.at(-1).content,story)
      if(typeof x==='string')assert.equal(r.origem,'regra_antiga')
      else assert.equal(r.clima,x.clima===expected&&!x.infantil_ou_fofo?expected:'tender')
    }
  }
  await w.agendar()
  assert.ok(w.post.messages.at(-1).content.includes('PRIMEIRA_FALA'))
  assert.ok(w.post.messages.at(-1).content.includes(roteiro))
  const reg=w.reg,m=reg.musica,e=m.escolha
  assert.equal(e.clima,'wonder');assert.equal(e.segundo,'tender');assert.equal(e.origem,'leitura');assert.equal(e.leitura_ms,17)
  assert.equal(w.envios.length,2);assert.notEqual(...w.envios)
  assert.equal(e.prompt,w.envios[1]);assert.equal(e.prompt,w.m.texto3112('wonder',e.versao,'medium'))
  assert.equal(m.prompt_sha,w.a.shaDoPrompt(e.prompt));assert.equal(m.tentativas,2)
  assert.doesNotMatch(JSON.stringify([w.eventos,w.logs,w.envios]),/SINAL_PRIVADO|PRIMEIRA_FALA/)
  const antes=w.recalculos
  const primeira=w.montar()
  assert.ok(!primeira.comEscolha)
  assert.equal(await w.tocar(primeira),'https://segunda')
  assert.equal(primeira.comEscolha,true)
  w.reg=w.eventos.find(x=>x.metadata.musica.job?.requestId==='1').metadata
  assert.equal(await w.tocar(w.montar(async()=>{w.reg=reg;return null})),'https://segunda')
  w.reg={...reg,musica:{...m,status:'falhou',url:null}}
  assert.match(await w.tocar(),/nature-/)
  assert.match(await w.tocar(undefined,{listarFaixas:lista}),/wonder%2001.mp3/)
  assert.equal(w.recalculos,antes);assert.equal(w.compras,0)
  w.reg=null
  assert.equal(await w.tocar(),'https://antiga')
  assert.equal(w.compras,1)
  const silencio=mundo(source)
  await silencio.agendar({roteiro:'Trilha: sem música',infantil:true})
  assert.equal(silencio.envios.length,0);assert.equal(await silencio.tocar(),null);assert.equal(silencio.recalculos,0)
  const pago=mundo(source)
  await pago.agendar({somenteCatalogo:true,quality:'cinematic_hollywood'})
  assert.equal(pago.envios.length,0);assert.match(await pago.tocar(undefined,{allowGeneration:false}),/nature-/)
  const dialogo=mundo(source)
  await dialogo.agendar({response:{voiceover_script:''}})
  assert.equal(dialogo.post?.messages.at(-1).content,'PRIMEIRA_FALA')
  assert.equal(dialogo.reg.musica.escolha.clima,'wonder')
  assert.equal(dialogo.reg.voz,null)
  assert.equal(w.loader(ponto).trilhaNaFala3112,undefined)
}

await provar(undefined,true)
const troca=(file,de,para)=>(f,s)=>f===file?s.replace(de,()=>para):s
const off=mundo(troca(audio,ligacao,ligacao.replace("= 'public'","= 'off'")))
await off.agendar()
assert.equal(off.pedidos.length,0)
assert.equal(off.reg.musica.escolha,undefined)
assert.equal(off.envios.length,2)
assert.equal(off.envios[0],off.envios[1])
assert.match(off.envios[0],/^Dark cinematic underscore/)
assert.equal(await off.montar().escolhaDoClique(),null)

if(process.argv.includes('--base')){
  const originais = new Map([server,audio,score,pix,'lib/musicDirection.ts',ponto].map(f=>[f,execFileSync('git',['show','999c4411f:'+f],{encoding:'utf8'})]))
  const base=mundo((file,s)=>originais.get(file)??s)
  await base.agendar()
  assert.equal(JSON.stringify([off.eventos,off.envios]),JSON.stringify([base.eventos,base.envios]))
  assert.equal(await off.tocar(),await base.tocar())
  console.log('off: eventos, pedidos e seleção iguais a 999c4411f')
}

const mutantes=[
  [audio,ligacao,ligacao.replace("= 'public'","= 'off'")],
  [historia,'luna.modelo',"'outro'"],[historia,'luna.esforco',"'low'"],[historia,'strict: true','strict: false'],
  [historia,'content: historia','content: historia.slice(0,100)'],[historia,'}, 2000)','}, 2900)'],[historia,'ctrl.abort();',''],
  [historia,'!clima(x.clima)','false'],[historia,'!clima(x.segundo)','false'],[historia,'x.clima === x.segundo','false'],
  [historia,"x.intensidade !== 'medium'","false"],[historia,'Object.keys(x).length !== Object.keys(properties).length','false'],
  [historia,'infantil || (x.infantil_ou_fofo && !x.medo)','infantil'],[historia,'infantil || (x.infantil_ou_fofo && !x.medo)','x.infantil_ou_fofo && !x.medo'],
  [historia,'infantil || (x.infantil_ou_fofo && !x.medo)','(infantil || x.infantil_ou_fofo) && !x.medo'],
  [historia,'proibido(x.segundo) || x.segundo === principal','x.segundo === principal'],
  [historia,'ms <= 2000','ms < 2000'],[historia,"  return 'calm'\n}","  return 'tense'\n}"],
  [historia,"input.look === 'animated3d'","false"],[historia,'input.vertical, input.nicho','input.vertical'],
  [server,'!voiceoverScript && (!historia || !roteiro)','!voiceoverScript'],
  [historia,'&& !x.medo',''],...['eerie','battle','tense','mysterious'].map(c=>[historia,"c === '"+c+"'","false"]),
  [historia,"? 'playful' : x.segundo","? 'battle' : x.segundo"],[historia,'instrucaoDeMusica3112(input)','null'],
  [historia,'versao - 1','0'],[historia,'h & 1','true'],[historia,'first second','minute'],[historia,'Instrumental only','vocals'],
  [historia,'no competing lead melody','solo'],[historia,"intensidade === 'low'","true"],
  [server,'a.roteiro, topic, rawVoiceover','topic, rawVoiceover'],[server,'pedido.somenteCatalogo = a.somenteCatalogo','pedido.somenteCatalogo = false'],
  [audio,'(tentativas - 1) % 2','0'],[audio,'shaDoPrompt(promptMusica), job: null',"shaDoPrompt('outro'), job: null"],
  [audio,'m.escolha.prompt, reg','m.escolha.prompt, undefined'],[audio,'m.escolha.clima, url: url','m.escolha.clima, url: null'],
  [audio,'comEscolha = true\n      const url','comEscolha = false\n      const url'],
  [score,'if (escolha) {','if (false) {'],[score,'if (!escolha.clima) return null',"if (!escolha.clima) return 'x'"],
  [score,'const escolha =','resolveMusicDirection(input); const escolha ='],
  [pix,'listar(c)',"listar('tense')"],
  ...['tender','playful','funny','hopeful','romantic','celebration','calm','wonder'].map(c=>[pix,c+": '"+ponte[climas.indexOf(c)]+"'",c+": 'suspense'"]),
]
for(const [file,de,para] of mutantes){
  assert.equal(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n').split(de).length,2,'alvo único '+de)
  await assert.rejects(()=>provar(troca(file,de,para)),{code:'ERR_ASSERTION'},'sobreviveu '+de)
}
console.log('OK 60 histórias, 8 línguas, 240 leituras simuladas, 36 textos, 18 pontes, clique e montagem, off, '+mutantes.length+' mutantes')

const entrega='lib/trilhaEntregue3112.ts'
async function espera(source, base=false) {
  const w=mundo(source)
  await w.agendar()
  const inicial=w.reg,m=inicial.musica
  const medir=async(patch,fn,idade=0)=>{
    w.reg={...inicial,iniciado_em:new Date(w.tempo-idade).toISOString(),musica:{...m,...patch}}
    const t=w.tempo
    await w.tocar(w.montar(fn))
    return w.tempo-t
  }
  const job={status:'pendente',url:null,job:w.job('j'),tentativas:1}
  const tempos={
    pronta:await medir({}),
    falhou:await medir({status:'falhou',url:null,job:null}),
    entre:await medir(job,async()=>null),
    semMotor:await medir({...job,job:null,falha:{tipo:'rede',http:null}}),
    emCurso:await medir(job,async(_,prazo)=>{w.tempo=prazo;return null}),
  }
  if (base) return tempos
  assert.deepEqual(tempos,{pronta:0,falhou:0,entre:2500,semMotor:2500,emCurso:15000})
  assert.equal(await medir(job,async()=>{w.tempo+=5;return null},250000),0)
  assert.equal(await medir({...job,tentativas:3},async()=>null),0)
  const lendo={lendo:true,escolha:undefined,job:null,status:'pendente',tentativas:0}
  assert.equal(await medir(lendo,async()=>null,250000),0)
  assert.equal(await medir(lendo,async()=>null),2500)
  assert.equal(w.compras,0)
  let id=0
  assert.equal(await medir(job,async()=>{
    if (++id<3) w.reg.musica={...w.reg.musica,job:w.job('j'+id)}
    return null
  }),0)
  assert.equal(id,3)
  const pedido={generationId:'g1',userId:'p',decidirMusica:async()=>{throw Error(roteiro)},cenas:[],voz:null}
  const deps={db:w.db,agora:()=>w.tempo}
  const registro=(await w.a.reservarAquecimento(w.db,pedido,w.tempo)).registro
  await assert.doesNotReject(()=>w.a.executarAquecimento(deps,pedido,registro))
  assert.equal(w.reg.musica.status,'falhou')
  assert.equal(w.reg.musica.lendo,false)
  assert.match(await w.tocar(),/nature-/)
  return tempos
}

async function cache(source){
  const w=mundo(source)
  let chamadas=0
  const listar=async()=>({data:++chamadas===1?[]:[{name:'b.mp3'}]})
  const faixa=()=>w.p.faixaDaHistoria3112('funny','s',listar)
  assert.match(await faixa(),/nature-/)
  assert.equal(w.timer.ms,300)
  w.tempo+=599999
  assert.match(await faixa(),/nature-/)
  assert.equal(chamadas,1)
  w.tempo++
  assert.match(await faixa(),/funny\/b.mp3/)
  assert.match(await faixa(),/funny\/b.mp3/)
  assert.equal(chamadas,2)
  assert.match(await w.p.faixaDaHistoria3112('epic','s',async()=>{w.timer.f();return new Promise(()=>{})}),/epic-/)
}

// Quadros de MP3 de verdade: MPEG 1, camada III, 128 kbps, 44,1 kHz.
function musica(segundos){
  const n=Math.ceil(segundos*44100/1152), b=new Uint8Array(417*n)
  for(let i=0;i<n;i++) b.set([0xff,0xfb,0x90,0],417*i)
  return b
}
async function arquivo(source){
  const url='https://v3.fal.media/files/demo.mp3', c='wonder', nome=c+'/'+createHash('sha256').update(url).digest('hex')+'.mp3'
  let marcado, timer, copia=false, status=200, inicio, head=0, downloads=0, erro=false, declarados=4, modo='normal', trava=false, idade=0, teimosa=false, corpo=musica(20)
  const arquivos=new Set(), opcoes=[]
  const pasta={
    exists:async path=>({data:copia && path===nome}),
    // Como no depósito de verdade: a busca casa só o começo do nome.
    list:async(pasta,{search=''}={})=>({data:[...arquivos,...(trava?[c+'/.reserva']:[])].filter(path=>path.startsWith(pasta+'/'+search)).map(path=>({name:path.split('/').at(-1),created_at:new Date(Date.now()-idade).toISOString()}))}),
    upload:async(path,bytes,opts)=>{
      opcoes.push(opts)
      if(!path.endsWith('.mp3')){
        if(trava||teimosa)return {error:true}
        trava=true
      }else{
        if(erro)throw Error('mock')
        arquivos.add(path)
      }
      return {data:{path}}
    },
    remove:async()=>{trava=false},
  }
  const load=createOfflineLoader({source,globals:{
    AbortController,AbortSignal, setTimeout:(f,ms)=>{timer={f,ms};return 1},clearTimeout(){},
    fetch:async (alvo,init)=>{
      opcoes.push(init)
      if(init.method==='HEAD'){
        head++
        if(modo==='lento'){timer.f();return new Promise(()=>{})}
        return {ok:status===200}
      }
      downloads++
      return new Response(corpo,{headers:{'content-length':String(declarados)}})
    }
  },mocks:{'@/lib/posResposta':{depoisDaResposta:(_,fn)=>{marcado=fn;return true}}}})
  const api=load(entrega), p=load(pix), own=p.SUPABASE_MUSIC_BASE+'/nature-01.mp3'
  const fonte=u=>({duration:15,elements:[{type:'audio',track:1,source:'voz'},{type:'audio',track:8,source:u,trim_start:19,volume:'14%',loop:false}]})
  const recibo=u=>api.reciboDaTrilha3112(fonte(u),{clima:c,gerada:u})
  const md={generation_id:'g1',render_id:'r',status:'done',trilha3112:recibo(url)}
  const db={storage:{from:()=>pasta},from:()=>({select(){return this},eq(){return this},maybeSingle:async()=>({data:{metadata:md}})})}
  const original=()=>api.trilhaDoOriginal3112(db,'u','g1')
  const agendar=(result={ok:true,id:'v'},render='r')=>{
    marcado=null
    const r=api.catalogarNaEntrega3112(db,'u','g1',render,result)
    assert.equal(r,undefined)
    return marcado
  }
  assert.equal(api.medirTrilha3112(own),false)
  assert.equal(api.medirTrilha3112(url),true)
  assert.equal(api.reciboDaTrilha3112({elements:[{type:'video'}]},{clima:c,gerada:url}),null)
  assert.equal(api.reciboDaTrilha3112(fonte(url),{clima:c,gerada:'https://v3.fal.media/outro.mp3'}),null)
  assert.equal(md.trilha3112.inicio,19)
  copia=true
  let t=await original()
  assert.equal(t.url,p.SUPABASE_MUSIC_BASE+'/'+nome)
  assert.equal(head,0)
  const f=fonte(t.url)
  delete f.elements[1].trim_start
  f.elements[1].loop=true
  const el=api.restaurarInicio3112(f,t.url,t.inicio).elements
  assert.equal(el[0],f.elements[0])
  assert.deepEqual([el[1].trim_start,el[1].volume,el[1].loop],[19,'14%',false])
  copia=false
  t=await original()
  assert.equal(t.url,url);assert.equal(t.inicio,19)
  assert.equal(head,1);assert.equal(timer.ms,1500)
  status=403
  t=await original()
  assert.equal(t.url,null);assert.equal(t.clima,c)
  assert.match(await load(score).selectMusicForScript({script:'x',escolhaDoClique:original,allowGeneration:false}),/nature-/)
  modo='lento'
  assert.equal((await original()).url,null)
  modo='normal'
  assert.equal(agendar({ok:false,id:'v'}),null)
  assert.equal(agendar({ok:true}),null)
  assert.equal(agendar({ok:true,id:'v',duplicate:true}),null)
  await agendar(undefined,'outro')()
  md.trilha3112=recibo(own)
  assert.equal((await original()).url,own)
  await agendar()()
  md.trilha3112=null
  assert.equal((await original()).url,null)
  for(const falso of ['https://fal.media.example.org/x','http://fal.media/x','https://fakefal.media/x','https://fal.media@outro.test/x']){
    md.trilha3112={clima:c,inicio:0,url:falso,lyria:true}
    await agendar()()
    assert.equal((await original()).url,null)
  }
  assert.equal(downloads,0)
  md.trilha3112=recibo(url)
  const tarefa=agendar()
  assert.equal(typeof tarefa,'function')
  assert.equal(downloads,0)
  await tarefa()
  assert.equal(downloads,1)
  assert.deepEqual([...arquivos],[nome])
  assert.ok(opcoes.every(o=>'upsert' in o ? o.upsert===false : o.redirect==='error'))
  await agendar()()
  assert.equal(downloads,1)
  arquivos.clear()
  for(let i=0;i<12;i++) arquivos.add(c+'/'+i+'.mp3')
  await agendar()()
  assert.equal(downloads,1)
  arquivos.clear()
  // Trava recente é de outro filme. A de um processo morto vale dois minutos.
  trava=true; idade=60_000
  await agendar()()
  assert.deepEqual([arquivos.size,trava],[0,true])
  idade=180_000; teimosa=true
  await agendar()()
  assert.equal(arquivos.size,0)
  teimosa=false; trava=true
  await agendar()()
  assert.deepEqual([...arquivos],[nome])
  assert.equal(trava,false)
  arquivos.clear()
  // Só entra o que toca: nem aviso de erro com cara de música, nem faixa curta.
  for(const falsa of [new Uint8Array([73,68,51,0]),new TextEncoder().encode('ID3 error: upstream truncated stream'),new Uint8Array(9000).fill(255),musica(9)]){
    corpo=falsa
    await agendar()()
    assert.equal(arquivos.size,0)
  }
  corpo=musica(20)
  const {medirTrilha3112}=api, {SUPABASE_MUSIC_BASE}=load(pix)
  assert.equal(medirTrilha3112(SUPABASE_MUSIC_BASE+'/nature-01.mp3'),false)
  assert.equal(medirTrilha3112(SUPABASE_MUSIC_BASE+'/wonder/abc.mp3'),true)
  declarados=12000001
  await agendar()()
  assert.equal(arquivos.size,0)
  declarados=0;corpo=musica(760)
  await agendar()()
  assert.equal(arquivos.size,0)
  corpo=musica(20);erro=true
  await assert.doesNotReject(agendar())
  assert.equal(trava,false)
  assert.equal(arquivos.size,0)
}

const depois=await espera()
await cache()
await arquivo()
if(process.argv.includes('--base')){
  const antes=new Map([audio,server,historia,pix,score].map(f=>[f,execFileSync('git',['show','44e35dab3:'+f],{encoding:'utf8'})]))
  const desligado=mundo((f,s)=>(antes.get(f)??s).replace(ligacao,ligacao.replace("= 'public'","= 'off'")))
  await desligado.agendar()
  assert.equal(JSON.stringify([off.eventos,off.envios]),JSON.stringify([desligado.eventos,desligado.envios]))
  assert.equal(await off.tocar(),await desligado.tocar())
  const sem=off.loader(entrega)
  assert.equal(sem.medirTrilha3112(off.p.SUPABASE_MUSIC_BASE+'/nature-01.mp3'),true)
  assert.equal(await sem.trilhaDoOriginal3112(null,'u','g1'),null)
  assert.equal(sem.reciboDaTrilha3112({elements:[]},{clima:'calm'}),null)
  console.log('off: 44e35dab3 OK')
  console.log('ms',await espera((f,s)=>antes.get(f)??s,true),depois)
}
const blocos=[
  [espera,audio,[
    ['Math.min(limite, agora() + 2500)','Math.min(limite, agora() + 5000)'],
    ['m.lendo || (m.lendo === false','false || (m.lendo === false'],
    ['agora + 2500','agora + 3000'],['a.agora() + 2500','a.agora() + 3000'],
    ['!reg || !vivo(reg, agora)))','!reg))'],
    ['vistos.size >= 3 || m.tentativas === 3','m.tentativas === 3'],
    ['|| m.tentativas === 3',''],["lendo: false, status: 'falhou'","lendo: true, status: 'pendente'"],
  ]],
  [cache,pix,[['600_000','1000'],['resolve(null), 300','resolve(null), 1000'],['return atual.nomes','return []']]],
  [arquivo,entrega,[
    ['|| !doCatalogo(url)','|| true'],['Number(e.track) === 8 && e.source === url','false'],
    ["u.protocol === 'https:'","true"],["u.hostname.endsWith('.fal.media')","u.hostname.includes('fal.media')"],
    ['copia.data === true','false'],['head.then(r => r.ok)','head.then(r => true)'],['}, 1500)','}, 3000)'],
    ['!resultado.ok','false'],['resultado.duplicate','false'],['!resultado.id','false'],
    ['render && md.render_id !== render','false'],['url === escolha.gerada','true'],
    ['t?.lyria === true && daFal(t.url)','t?.lyria === true'],['p.faixas.length < 12','p.faixas.length <= 12'],
    ["&& !p.faixas.some(f => t.clima + '/' + f.name === nome)",''],['{ limit: 100 }',"{ search: '.mp3' }"],['> 120_000','> 0'],['niveis.segundos >= 15','true'],
    ["|| url.slice(SUPABASE_MUSIC_BASE.length + 1).includes('/')",''],['reserva.error || !reserva.data','false'],
    ['total > limite','false'],["Number(res.headers.get('content-length')) > limite","false"],
    ["update(url)","update('x')"],["upsert: false, contentType: 'audio/mpeg'","upsert: true, contentType: 'audio/mpeg'"],
    ['finally { await pasta.remove([trava]) }','finally { void 0 }'],["method: 'HEAD'","method: 'GET'"],
    ["depoisDaResposta('catalogo-musica', async () =>","return depoisDaResposta('catalogo-musica', async () =>"],
  ]]
]
let extras=0
for(const [prova,file,pares] of blocos) for(const [de,para] of pares){
  assert.equal(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n').split(de).length,2,'alvo '+de)
  await assert.rejects(()=>prova(troca(file,de,para)),{code:'ERR_ASSERTION'},'sobreviveu '+de)
  extras++
}
const rota=fs.readFileSync('app/api/compose/route.ts','utf8')
function conferir(r){
  const inicio=r.indexOf('medirPonto2712(hollywoodMusicUrl')
  const logo=r.indexOf('await findBrandLogoUrl(',inicio)
  const fim=r.indexOf('await pontoHollywood')
  assert.ok(inicio>0 && inicio<logo && logo<fim && fim<r.indexOf('await submitCreatomateOnce(hollywoodSource'))
  assert.ok(!r.includes('await medirPonto2712(hollywoodMusicUrl'))
  assert.match(r,/medirTrilha3112\(musicUrl\)/)
  assert.match(r,/medirTrilha3112\(hollywoodMusicUrl\)/)
  assert.doesNotMatch(r,/trilhaNaFala3112/)
  assert.equal(r.split('= reciboDaTrilha3112(').length,3)
  assert.ok(r.includes('trilha3112 !== undefined ? { trilha3112 }'))
}
conferir(rota)
for(const [de,para] of [['medirPonto2712(hollywoodMusicUrl','await medirPonto2712(hollywoodMusicUrl'],['medirTrilha3112(musicUrl)','true'],['medirTrilha3112(hollywoodMusicUrl)','true'],['source = captionSelection.source','source = trilhaNaFala3112(source, musicUrl)'],['= reciboDaTrilha3112(','= outra(']]){
  assert.throws(()=>conferir(rota.replace(de,para)),{code:'ERR_ASSERTION'})
  extras++
}
const status=fs.readFileSync('app/api/compose/status/[renderId]/route.ts','utf8')
assert.ok(status.indexOf('catalogarNaEntrega3112(cinematicAdmin')>status.indexOf('const result = await persistCompletedVideo('))
const unlock=fs.readFileSync('app/api/compose/unlock/route.ts','utf8')
assert.match(unlock,/await trilhaDoOriginal3112\(admin, user.id, geracaoVerificada3112\)/)
assert.match(unlock,/source = restaurarInicio3112\(source, musicUrl, inicioTrilha3112\)/)
console.log('OK '+extras+' mutantes adicionais')

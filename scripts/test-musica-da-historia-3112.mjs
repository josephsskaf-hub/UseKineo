// node scripts/test-musica-da-historia-3112.mjs — somente simuladores, em série.
import assert from 'node:assert/strict'
import fs from 'node:fs'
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
  let tempo=10, timer, leitor, registro, executar, post, sinal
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
        tempo+=17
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
    get post(){return post},get sinal(){return sinal},get reg(){return registro},set reg(r){registro=r},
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
  assert.match(await w.p.faixaDaHistoria3112('wonder','s',lista),/music\/wonder\/wonder%2001.mp3$/)
  assert.match(await w.p.faixaDaHistoria3112('wonder','s',async()=>{throw Error()}),/nature-/)
  for(const c of ['eerie','battle','tense']){
    const erro=resposta(c,{infantil_ou_fofo:true})
    assert.equal((await w.ler(erro))[0].clima,'tender')
    assert.equal((await w.ler(resposta(c),{vertical:'kids_story'}))[0].clima,'tender')
    assert.equal((await w.ler({...erro,segundo:c==='battle'?'tense':'battle'}))[0].clima,'playful')
    assert.equal((await w.ler({...erro,medo:true}))[0].clima,c)
  }
  assert.equal(w.recalculos,0)
  for(const x of ['rede','lixo',resposta('suspense'),resposta('funny',{intensidade:'high'}),resposta('funny',{segundo:'x'}),resposta('funny',{segundo:'funny'}),resposta('funny',{medo:0}),resposta('funny',{infantil_ou_fofo:null}),resposta('funny',{extra:1}),'atraso']){
    let r
    await assert.doesNotReject(async()=>{[r]=await w.ler(x,{script:'war battle'})})
    assert.equal(r.origem,'regra_antiga')
    assert.equal(r.clima,'battle')
    if(x==='atraso'){assert.equal(r.leitura_ms,2000);assert.ok(w.sinal.aborted)}
  }
  const n=w.pedidos.length
  for(const [rawScript,c] of [['Música: alegre','celebration'],['[sem música]',null],['Music: epic','epic']]){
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
  const z=w.loader(ponto), clipe={type:'video',volume:'100%'}, filme={elements:[clipe],duration:30}
  const mix=z.trilhaNaFala3112(filme,'https://som')
  const el=z.entrarNaMusica2712(mix,'https://som',{entra:21,segundos:100}).elements
  assert.equal(el[0],clipe);assert.equal(el[1]?.volume,'7%');assert.equal(el[1]?.trim_start,21)
  assert.equal(z.trilhaNaFala3112(mix,'https://som').elements.length,2)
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
  [historia,'infantil || x.infantil_ou_fofo','infantil'],[historia,'infantil || x.infantil_ou_fofo','x.infantil_ou_fofo'],
  [historia,'&& !x.medo',''],...['eerie','battle','tense'].map(c=>[historia,"c === '"+c+"'","false"]),
  [historia,"? 'playful' : x.segundo","? 'battle' : x.segundo"],[historia,'instrucaoDeMusica3112(input)','null'],
  [historia,'versao - 1','0'],[historia,'h & 1','true'],[historia,'first second','minute'],[historia,'Instrumental only','vocals'],
  [historia,'no competing lead melody','solo'],[historia,"intensidade === 'low'","true"],
  [server,'a.roteiro, topic, rawVoiceover','topic, rawVoiceover'],[server,'pedido.somenteCatalogo = a.somenteCatalogo','pedido.somenteCatalogo = false'],
  [audio,'(tentativas - 1) % 2','0'],[audio,'shaDoPrompt(promptMusica), job: null',"shaDoPrompt('outro'), job: null"],
  [audio,'m.escolha.prompt, reg','m.escolha.prompt, undefined'],[audio,'m.escolha.clima, url: url','m.escolha.clima, url: null'],
  [audio,'comEscolha = true','comEscolha = false'],
  [score,'if (escolha) {','if (false) {'],[score,'if (!escolha.clima) return null',"if (!escolha.clima) return 'x'"],
  [score,'const escolha =','resolveMusicDirection(input); const escolha ='],
  [pix,'listar(c)',"listar('tense')"],[ponto,"volume: '7%'","volume: '70%'"],[ponto,"track: 8","track: 6"],
  ...['tender','playful','funny','hopeful','romantic','celebration','calm','wonder'].map(c=>[pix,c+": '"+ponte[climas.indexOf(c)]+"'",c+": 'suspense'"]),
]
for(const [file,de,para] of mutantes){
  assert.equal(fs.readFileSync(file,'utf8').split(de).length,2,'alvo único '+de)
  await assert.rejects(()=>provar(troca(file,de,para)),{code:'ERR_ASSERTION'},'sobreviveu '+de)
}
console.log('OK 60 histórias, 8 línguas, 240 leituras simuladas, 36 textos, 18 pontes, clique e montagem, off, '+mutantes.length+' mutantes')

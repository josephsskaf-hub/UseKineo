import {execFileSync} from 'node:child_process'
// node scripts/test-relogio-espera-curta-2912.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const ler = f => fs.readFileSync(f,'utf8').replaceAll('\r\n','\n')
const montagem = ler('app/api/compose/route.ts')
const rota = ler('app/api/generate-video-cinematic/route.ts')
const editor = ler('app/(dashboard)/generate/GenerateClient.tsx')
function trecho(texto,a,b) {
  const i=texto.indexOf(a),j=texto.indexOf(b,i+1)
  assert.ok(i>=0&&j>i,a)
  return texto.slice(i,j)
}
function executar(codigo, contexto) {
  const js=ts.transpileModule('(async()=>{'+codigo+'})()', {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
  return vm.runInNewContext(js,contexto)
}
const aguardar=()=>new Promise(r=>setImmediate(r))
function relogio(){
  let agora=0, fila=new Map(), seq=0
  const agendar=(fn,ms)=>{fila.set(++seq,{fn,t:agora+ms});return seq}
  return {
    globals:{Date:{now:()=>agora},setTimeout:agendar,clearTimeout:id=>fila.delete(id),AbortController},
    esperar:s=>new Promise(r=>agendar(r,s*1000)),
    agora:()=>agora/1000,
    async rodar(tarefa){
      let fim=false,erro
      tarefa.then(()=>{fim=true},e=>{fim=true;erro=e})
      for(let i=0;i<1000;i++){
        await aguardar()
        if(fim) {if(erro)throw erro;return tarefa}
        const x=[...fila].sort((a,b)=>a[1].t-b[1].t)[0]
        assert.ok(x,'espera sem saída')
        fila.delete(x[0]); agora=x[1].t;x[1].fn()
      }
      assert.fail('o relógio não terminou')
    },
  }
}
const entrada={review:false,mode:'cinematic_ai',engine:'seedance',seconds:30,clips:0,scriptMode:'verbatim',niche:'nature',especial:false,script:'An old train crosses the empty valley. A light comes on inside the tunnel.'}
const mod=createOfflineLoader()
const plano=mod('lib/create/planoDescartado2912.ts').planoDescartado2912
const {automaticFilmSkipsPlan}=mod('lib/create/scenePlanning.ts')
assert.ok(plano(entrada))
for(const alteracao of [{review:true},{mode:'creator'},{mode:'fast'},{clips:1},{especial:true},{engine:'hollywood'},{engine:'omni'},{scriptMode:'ai'},{script:'HOOK: [Pexels: a lake] An empty lake.\nPAYOFF: [Pexels: a boat] A boat appears.'}])
  assert.equal(plano({...entrada,...alteracao}),null)
assert.equal(createOfflineLoader({source:(f,t)=>f==='lib/velocidade2912.ts'?t.replace('plano: true','plano: false'):t})('lib/create/planoDescartado2912.ts').planoDescartado2912(entrada),null)
assert.equal(automaticFilmSkipsPlan({...entrada,seconds:15}),true)
assert.match(editor,/if \(!planSkippedRef.current .*planoDescartado2912/)
assert.match(editor,/planSkippedRef.current && !soEstilo2912/)
const corpo=JSON.stringify({prompt:entrada.script,duration:15,language:'en',scriptMode:'ai'})
function revisao(clock,fetch){
  return createOfflineLoader({globals:{...clock.globals,fetch}})('lib/create/analiseNaRevisao2912.ts').analiseNaRevisao2912('A',corpo)
}
for(const status of [200,401,422,500,'falha','travou']){
  const clock=relogio()
  let n=0
  const t=revisao(clock,async(url,opts)=>{
    assert.equal(url,'/api/analyze-idea');assert.equal(opts.body,corpo);n++
    if(status==='falha')throw Error('rede')
    if(status==='travou')return new Promise(()=>{})
    await clock.esperar(11)
    return {status,ok:status===200,json:async()=>({niche:'nature'})}
  })
  assert.equal(t.tomar('B',corpo),null)
  for(const patch of [{prompt:'outro'},{language:'ar'},{duration:30},{scriptMode:'verbatim'},{estrela:true}])
    assert.equal(t.tomar('A',JSON.stringify({...JSON.parse(corpo),...patch})),null)
  const usada=t.tomar('A',corpo)
  assert.equal(t.tomar('A',corpo),null)
  t.cancelar()
  const r=await clock.rodar(usada)
  assert.equal(n,1)
  assert.equal(r?.res.status,[200,401,422].includes(status)?status:undefined)
  if(status==='travou')assert.equal(clock.agora(),50)
}
{
  const c=relogio()
  let abortou=false
  const t=revisao(c,async(_,o)=>new Promise((_,falha)=>o.signal.addEventListener('abort',()=>{abortou=true;falha(Error('cancelou'))})))
  t.cancelar()
  assert.equal(abortou,true)
}
// Primeira medida de voz e as tentativas que já existiam, junto com a tradução, antes do alinhamento e das fotos.
const inicioVoz=trecho(rota,'const medida2912 =','// #370 — Submit strategy')
const usoVoz=trecho(rota,'const adiantada = typeof medida2912','fala = falaCurtaSemEscala')
for(const ligada of [false,true])for(const falha of ['nenhuma','rede','prazo','lenta']){
  const c=relogio(),medidas=[]
  const a={voiceoverScript:'A train.',verbatim:true,voz:null,language:'en',quality:'Q',genero:null,log:'gen=12345678',scriptSpeed:1,caberEm:15}
  const env={a,velocidade2912:{voz:ligada},hollywoodPath:false,vozComFicha2912:false,body:{},bancoProvaStills:false,
    faladoPedido2511:false,falaExigida2412:false,dupla2812:false,desenhoInfantil:{ativo:false},seedanceShortFilm:true,
    kling4TrialCandidate:true,k4GratisMaxSeconds:15,verbatim:true,verbatimDoCliente2011:false,parsedScript:{narration:a.voiceoverScript},
    scenes:[{},{},{}],vozCurta:null,narrationLanguage:{language:'en'},claimQuality:'Q',generoPedido0112:null,generationId:'12345678',
    velocidadeFixadaParaMedir:()=>true,falaDoGratis2212:()=>true,porta0212:{},falaQueCabeLigada2712:()=>true,CABE_S_2712:15,
    traduzir:()=>c.esperar(9),medirFalaK4Crua:async p=>{
      medidas.push(JSON.parse(JSON.stringify(p)))
      await c.esperar(falha==='lenta'?35:3)
      if(medidas.length===1&&falha==='rede'&&ligada)throw Error('rede')
      return {seconds:falha==='prazo'&&medidas.length===1?null:13}
    }}
  const resultado=await c.rodar(executar(inicioVoz+'\nawait traduzir();'+usoVoz+'\nreturn fala.seconds',env))
  assert.equal(resultado,13)
  assert.deepEqual(medidas[0],a)
  assert.equal(medidas.length,falha==='prazo'||(falha==='rede'&&ligada)?2:1)
  if(falha==='prazo')assert.equal(medidas[1].prazoMs,15000)
  if(falha==='lenta')assert.equal(c.agora(),ligada?35:44)
}
const escolher=trecho(montagem,'const escolherMusica2912 =','let velocidadeDoAudio0912 =')
const aposUpload=trecho(montagem,'if (junto2912 && !musicaEmCurso2912)','const [words, uploadResult]')
const consumir=trecho(montagem,'const musicUrl = await (musicaEmCurso2912','// MUSICA-NO-PONTO-2712')
async function musica(clock,ligada,segundos,cache=true,falha=false,erroUpload=false){
  let chamadas=0
  const env={velocidade2912:{musica:ligada},voicePilot:false,ownPilotTts:true,cinematicBirthClaim:{},cachedVoiceover:cache,
    tempo:{inicio(){},fim(){}},voiceoverScript:'voz',rawVoiceover:'bruta',body:{topic:'tema'},vertical:'history',audioDoClique:{musica:()=>{}},
    uploadPromise:Promise.resolve(erroUpload?{uploadError:true}:{url:'voz'}),conferir:()=>clock.esperar(2),
    selectMusicForScript:async opt=>{chamadas++;assert.equal(opt.rawScript,'bruta\ntema');await clock.esperar(segundos);if(falha)throw Error('música');return 'ok'}}
  const valor=await executar(escolher+'\nif(!cachedVoiceover){'+aposUpload+'}\nawait conferir();if("uploadError" in await uploadPromise)return null;'+consumir+'\nreturn musicUrl',env)
  assert.equal(chamadas,erroUpload?0:1)
  assert.equal(valor,falha||erroUpload?null:'ok')
}
for(const cache of [true,false])for(const ativa of [true,false])for(const demora of [0,36,90]){
  const c=relogio()
  await c.rodar(musica(c,ativa,demora,cache,demora===90))
  assert.equal(c.agora(),ativa?Math.max(demora,2):demora+2)
}
{ const c=relogio();await c.rodar(musica(c,true,36,false,false,true)) }
const audio=mod('lib/audioNoClique.ts')
for (const [m,motivo] of [[null,'sem_pedido'],[{prompt_sha:'x'},'outro_prompt'],[{status:'falhou'},'falhou'],[{status:'pronta',url:'http://bad'},'url_invalida'],[{status:'pendente'},'sem_job'],[{status:'pronta',url:'https://audio.example/a'},undefined]]){
  const metadata={generation_id:'g',musica:m&&{prompt_sha:audio.shaDoPrompt('p'),...m}}
  const db={from:()=>db,select:()=>db,eq:()=>db,maybeSingle:async()=>({data:{metadata}})}
  const a=audio.montagemComAudioDoClique({db,generationId:'g',orcamentoLyriaMs:1})
  const r=await a.musica('p')
  assert.equal(a.relato.motivo_musica,motivo)
  assert.equal(r,motivo?undefined:m.url)
}
const comece=trecho(rota,'const lerOrigem2912 =','const textoSujeito1311 =')
const leia=trecho(rota,'const origemPedida =','const elencoBaseDoPedido')
const sujeito=trecho(rota,'const pedidoClassico2912 =','const aberturaVagaClassica0412')
const aplicar=trecho(rota,'const falasSujeitoClassico =','if (sujeitoClassico)')
async function leituras(c,ativa,quebra='',lenta='',inicio=sujeito){
  const chamadas=[]
  const ler=async (nome,s)=>{chamadas.push(nome);await c.esperar(lenta===nome?30:s);if(nome===quebra)throw Error(nome)}
  const loader=createOfflineLoader({globals:{...c.globals,fetch:async()=>{await ler('sujeito',3);return {ok:false,status:400}}}})
  const sm={...loader('lib/cinematic/sujeitoTodosMotores.ts'),...loader('lib/cinematic/sujeitoObrigatorio.ts')}
  const ambiente={...sm,...loader('lib/cinematic/autorManda2912.ts'),escritas2912:[],velocidade2912:{origem:ativa,sujeito:ativa},qualidadeHerdada:null,estrelaAtiva:false,tagFacelessPresente:false,desenhoInfantil:{ativo:false},
    origemLigadaNoFilme:()=>true,pedirOrigemDoElenco:()=>ler('origem',1),prompt:'trem',body:{},elenco:()=>ler('elenco',4),alinhar:()=>ler('alinhamento',5),
    scenes:[{voiceover:'A train crosses the valley.',aiPrompt:'train'}],intake:{text:'trem'},ehIdeiaSolta:()=>false,romanceAdulto:{ativo:false},
    pedidoOriginalDoSujeito:()=>null,leituraPronta1311:()=>({apiKey:'local',tentativasExtras:0})}
  await executar(comece+'\nawait elenco().catch(()=>null);'+leia+'\nawait origemPedida;'+inicio+'\nawait alinhar().catch(()=>null);'+aplicar,ambiente)
  assert.deepEqual(chamadas.sort(),['alinhamento','elenco','origem','sujeito'])
}
for(const servico of ['origem','elenco','sujeito','alinhamento'])for(const erro of [true,false]){
  const c=relogio()
  await c.rodar(leituras(c,true,erro?servico:'',erro?'':servico))
}
{
  const c=relogio()
  const duplicada=sujeito.replace('const marcas2912 =','await alinhar(); const marcas2912 =')
  assert.notEqual(duplicada,sujeito)
  await assert.rejects(c.rodar(leituras(c,true,'','',duplicada)),assert.AssertionError)
}
async function filme(ativa,planoLongo,envio,semMusica){
  const c=relogio(),s=c.esperar,marcos=[]
  const rodar=async()=>{
    await s(3);await s(6)
    const antecipada=ativa&&!planoLongo?revisao(c,async()=>{await s(11);return {ok:true,status:200,json:async()=>({niche:'nature'})}}):null
    await s(2)
    if(antecipada)await antecipada.tomar('A',corpo);else await s(11)
    marcos.push(c.agora())
    if(planoLongo&&!(ativa&&plano(entrada)))await s(16)
    marcos.push(c.agora())
    await leituras(c,ativa)
    marcos.push(c.agora())
    await s(5);await s(9);await s(6);await s(envio-33)
    marcos.push(c.agora())
    await s(65);marcos.push(c.agora())
    await musica(c,ativa,semMusica?36:0)
    marcos.push(c.agora())
    await s(47);marcos.push(c.agora())
    return marcos
  }
  return c.rodar(rodar())
}
for(const longo of [false,true])for(const m of [false,true])for(const envio of [40,47]){
  const a=await filme(false,longo,envio,m), b=await filme(true,longo,envio,m)
  assert.equal(a.at(-1)-b.at(-1),(longo?16:2)+4+(m?2:0))
  console.log({longo,m,envio,a,b})
}
console.log('Relógio, cancelamento, recusas, plano útil, atrasos e música OK')

// Duas leituras travadas. Executa o trecho verdadeiro do clique com a revisão já em curso.
async function travadas(fonte, atraso){
  const c=relogio(), trava=()=>new Promise(()=>{})
  const tarefa=revisao(c,trava)
  await c.rodar(c.esperar(atraso))
  const cena=createOfflineLoader({globals:c.globals})('lib/create/scenePlanning.ts')
  const env={...c.globals,...cena,analyzeStartedAt:c.agora()*1000,antecipada2912:tarefa.tomar('A',corpo),analyzeOnce:trava}
  const codigo=trecho(fonte,'const previa2912 = antecipada2912','if (revision !== editorRevisionRef.current) return')
  await assert.rejects(c.rodar(executar(codigo,env)),/editor_request_timeout/)
  return c.agora()-atraso
}
for(const atraso of [0,5,17,49])assert.equal(await travadas(editor,atraso),50)
assert.equal(await travadas(editor.replace('}, restante2912)','}, 50_000)').replace('if (restante2912 <= 0)','if (false)'),5),95)
console.log('Prazo desde o clique: 50 s. Contraprova: 95 s.')

// Relógio do caminho crítico. Durações fictícias em segundos, mesmas em todas as ordens.
// A posição das barreiras é a da rota de cada revisão. Conta até o envio, sem render.
const caminho='app/api/generate-video-cinematic/route.ts'
const lerGit=rev=>execFileSync('git',['show',rev+':'+caminho],{encoding:'utf8',maxBuffer:4e6})
const versoes=[lerGit('6649a597a'),lerGit('c9fa74774'),rota]
async function tempo(fonte,caso){
  const c=relogio(), ordem=[]
  const ponto=(s,fn,desde=0)=>{const i=fonte.indexOf(s,desde);assert.ok(i>=0,s);ordem.push([i,fn])}
  let voz,final,refeitas=0
  const medir=async()=>{
    await c.esperar(caso==='lenta'?30:13)
    return {seconds:caso==='erro'?null:caso==='ritmo'||caso==='encurtada'?18:14}
  }
  const iniciar=()=>{voz??=medir()}
  const confirmar=async()=>{
    iniciar()
    const resposta=await voz
    if(resposta.seconds===null){
      // Mesma repetição da rota, aqui também termina sem medida.
      const trechoRetry=trecho(fonte,'if (fala.seconds === null) fala = await medirFalaK4Crua','fala = falaCurtaSemEscala')
      let repetiu=0
      await executar(trechoRetry,{fala:resposta,a:{},medirFalaK4Crua:async a=>{
        assert.equal(a.prazoMs,15000);repetiu++;await c.esperar(3);return {seconds:null}
      }})
      assert.equal(repetiu,1)
    }
    if(resposta.seconds>15)await c.esperar(3)
    final=caso==='encurtada'?['curta','B','fim']:['A','B','C']
  }
  const traducao='const historia = await contextoDoFiltro(comVocabularioDoLugar('
  ponto(traducao,()=>c.esperar(2))
  ponto('await alignShotsToSpeech(',()=>c.esperar(3),fonte.indexOf(traducao))
  ponto('const classicScenePrompts = scenes.map',()=>c.esperar(2))
  ponto('const STILL_POOL = 3',()=>c.esperar(4))
  if(fonte.includes('const medida2912 ='))ponto('const medida2912 =',iniciar)
  if(fonte.includes('const vozEmCurso2912 =')){
    ponto('const vozEmCurso2912 =',confirmarEmParalelo)
    function confirmarEmParalelo(){ emCurso=confirmar() }
    let emCurso
    ponto('const kling4Fala = await vozEmCurso2912',()=>emCurso)
    ponto('if (alteradas2912.size)',async()=>{
      const scenes=['A','B','C'].map(voiceover=>({voiceover}))
      const alteradas=await aplicarMudanca(final,scenes)
      refeitas=alteradas.length
      if(refeitas){await c.esperar(3);await c.esperar(2);await c.esperar(4)}
    })
    async function aplicarMudanca(falas,scenes){
      const codigo=trecho(fonte,'const alteradas2912 =','if (approvedPace !== null')
      return executar(codigo+'\nreturn [...alteradas2912]',{vozEmCurso2912:Promise.resolve(null),kling4Encaixe:{r:falas?{falas}:null},scenes,kling4Timing:{voiceovers:[]},shortCaptionFromVoiceover:x=>x,verbatim:false})
    }
  }else ponto('const kling4Fala: FalaK4 | null',confirmar)
  ponto('kling4Trial = await orchestrateKling4Trial(',()=>assert.notEqual(final,undefined))
  await c.rodar((async()=>{for(const [,fn] of ordem.sort((a,b)=>a[0]-b[0]))await fn()})())
  assert.equal(refeitas,fonte===rota&&caso==='encurtada'?2:0)
  return c.agora()
}
for(const [caso,esperado] of Object.entries({inteira:[24,22,13],ritmo:[27,25,16],encurtada:[27,25,25],lenta:[41,39,30],erro:[27,25,16]})){
  const tempos=[]
  for(const v of versoes)tempos.push(await tempo(v,caso))
  console.log(caso,'produção / voz antes / otimista (s)',tempos)
  assert.deepEqual(tempos,esperado)
}

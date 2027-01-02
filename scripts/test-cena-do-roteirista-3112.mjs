import { modoRascunho, provarRascunho } from './test-support/rascunho-todos-0101.mjs'
import crypto from 'node:crypto'
import { syncBuiltinESMExports } from 'node:module'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { filmar as filmarComFicha, G, PESSOA, img } from './test-support/filme-com-ficha-2712.mjs'
import { comReciboGemini0201, modos0101, desligado0101, mainDesligada0101, fichaHistorica0101 } from './test-support/modos-historia-0101.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

// Os filmes de cada comparação compartilham um processo.
const lotes=['casa','cliente','motor','historias','ensaio']
const lote=process.argv.find(a=>a.startsWith('--lote='))?.slice(7)
if(!lote){
  for(const nome of lotes)
    execFileSync(process.execPath,[process.argv[1],'--lote='+nome],{stdio:'inherit'})
  process.exit(0)
}
assert.ok(lotes.includes(lote),lote)
const rota = 'app/api/generate-video-cinematic/route.ts', lib = 'lib/cinematic/cenaDoRoteirista3112.ts'
const lugar = 'a narrow flower shop with a bare brick wall behind the counter, under warm ceiling bulbs'
const boxeador = {
  main:'The old boxer, gray-haired and broad-shouldered in a green apron', kind:'human', gender:'man',
  acoes:['The old boxer, gray-haired and broad-shouldered in a green apron, grips stems beside a bucket',
    'The same old boxer ducks, fists raised, as the bell swings above him',
    'A slim gray-haired man in a red coat enters from the side, offering his cheek to the boxer'],
  falas:['The old boxer arranges every stem in his shop with both fists closed.',
    'He ducks as the shop bell rings and raises his hands to his face.',
    'His old rival steps in and offers his cheek for a soft tap.']
}
const pistas = c => c.acoes.map(t=>t+', '+(c.lugar??lugar))
const script = c => pistas(c).map((t,i)=>['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+t+'] '+c.falas[i]).join('\n\n')
const cliente = 'cliente@example.org'
async function filmar(c, {resposta=c,extra={},source,email=cliente,perfil,oferta=false,tabelas,abertura=false}={}) {
  const chamadas=[], fotos=new Map()
  const r=await pedirFilme({email,perfil,tabelas,script:script(c),idea:'A '+c.main.split(',')[0].replace(/^The /,'')+' with a secret', segundosDaVoz:14,
    corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',...extra},
    source:(f,t)=>{
      let texto=(abertura ? source : modoRascunho('internal',modos0101('off','off','off',source)))?.(f,t) ?? t
      // Complete só o registro histórico antes da assinatura. Compare inclusive o hash.
      if(f==='lib/cinematic/recusaDoMotor2812.ts') return t // o campo novo do recibo é privado também na base
      if(f===rota && texto!==t && !texto.includes('origem_0201')) {
        assert.ok(t.includes('origem_0201'))
        texto=comReciboGemini0201(new Map([[rota,texto]]),{escolha:true})(f,t)
      }
      if(f!==rota || texto.includes('tomada_0101')) return texto
      return texto.replace('response = { ...response, cena_do_roteirista: relatoRoteirista3112 }',
        "response = { ...response, cena_do_roteirista: { ...relatoRoteirista3112, tomada_0101: response.scene_fal_inputs?.[0]?.prompt?.includes('ONE single continuous shot') ? 'uma' : 'desligada' } }")
    },
    redeAntes:oferta ? async url=>{
      if (!url.includes('/requests/') || url.includes('/status')) return null
      if (!fotos.has(url)) fotos.set(url,'https://v3.fal.media/files/opening-'+(fotos.size+1)+'.jpg')
      return Response.json({images:[{url:fotos.get(url),width:720,height:1280}]})
    } : undefined,
    iaAntes:(t,p)=>{
      chamadas.push(p)
      if(oferta && t.includes('fal.media/files/')) return JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95})
      if(p.response_format?.json_schema?.name==='abertura_3112'){
        if (!resposta) throw Error('offline')
        const {main,kind,gender}=resposta
        return JSON.stringify({main,kind,gender})
      }
      if (/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if (/props master of a short film/.test(t)) return '{"object":null}'
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/You are the casting director/.test(t)) return '{"characters":[]}'
    }})
  assert.equal(r.json?.kling4_trial?.origem_0201,undefined)
  const motor=r.pedidos.find(x=>/queue\.fal\.run\/google\/gemini/.test(x.url))
  const enviado=typeof motor?.corpo==='string'?JSON.parse(motor.corpo):motor?.corpo
  return {r,chamadas,enviado,fotos}
}
const codigo=readFileSync(lib,'utf8').replaceAll('\r','')
const carregar = fonte => createOfflineLoader({source:(f,t)=>f===lib?fonte:t})(lib)
const contexto={casa:false,segundos:15,classico:true,narrado:true,estrela:false,foto:false,serie:false,infantil:false,romance:false,broll:false,hollywood:false}
const roteiro=c=>({hasMarkers:true,segments:pistas(c).map((pexelsQuery,i)=>({pexelsQuery,voiceover:c.falas[i]}))})
const segura = {main:boxeador.main,kind:'human',gender:'man'}
const chegou = {...segura,main:'A slim gray-haired man in a red coat'}
const espanhol={...boxeador,acoes:['El jardinero está en el jardín y recoge las hojas del suelo','El mismo hombre está en el jardín y recoge las hojas del suelo','El vecino sale de su casa y le da un ramo de flores'],lugar:'en la tienda de las flores con las luces del techo'}
function regras(h){
  const ler=(c={},s=roteiro(boxeador),modo)=>h.pistasDoRoteirista3112({...contexto,...c},s,modo)
  assert.ok(ler())
  for(const k of ['estrela','foto','serie','infantil','romance','broll','hollywood']) assert.equal(ler({[k]:true}),null,k)
  for(const c of [{classico:false},{narrado:false},{segundos:30}])assert.equal(ler(c),null)
  assert.equal(ler({},undefined,'casa'),null)
  assert.ok(ler({casa:true},undefined,'casa'))
  assert.equal(ler({casa:true},undefined,'off'),null)
  assert.equal(ler({},roteiro(espanhol)),null)
  const s=roteiro(boxeador)
  assert.equal(ler({},{...s,hasMarkers:false}),null)
  assert.equal(ler({},{...s,segments:s.segments.slice(0,2)}),null)
  assert.equal(ler({},{...s,segments:[...s.segments,s.segments[2]]}),null)
  for (const i of [0,1,2]) {
    const editada=roteiro(boxeador)
    editada.segments[i].pexelsQuery+=' outside'
    assert.equal(ler({},editada),null)
  }
  const limite=roteiro({...boxeador,lugar:'in the warm shop light'})
  limite.segments[0].pexelsQuery='The same boxer grips a red rose in the warm shop light'
  assert.equal(ler({},limite).pistas[0],'The boxer grips a red rose in the warm shop light')
  limite.segments[0].pexelsQuery='The boxer grips a red rose in the warm shop light'
  assert.equal(ler({},limite),null)
  assert.equal(ler({},roteiro({...boxeador,lugar:'the warm shop light'})),null)
  // Gente real, figura conhecida, pista comprida demais e três pistas iguais: caminho de sempre.
  for(const [i,acao] of [[0,'Elon Musk, a tall man in a black jacket, grips stems beside a bucket'],[2,'Taylor Swift enters from the side in a red coat and offers a rose'],[1,'Mickey Mouse ducks with both fists raised as the bell swings above him']]){
    const acoes=[...boxeador.acoes]; acoes[i]=acao
    assert.equal(ler({},roteiro({...boxeador,acoes})),null,acao)
  }
  assert.equal(ler({},roteiro({...boxeador,acoes:boxeador.acoes.map(a=>a+' and '+'slowly '.repeat(20)+'again')})),null)
  assert.equal(ler({},roteiro({...boxeador,acoes:Array(3).fill(boxeador.acoes[0])})),null)
  // Narração em outra língua: a pista continua em inglês e a ficha vale.
  const pt={...boxeador,falas:['O velho boxeador arruma cada flor da loja com os dois punhos fechados.',...boxeador.falas.slice(1)]}, emPt=ler({},roteiro(pt))
  assert.equal(h.fichaDaAbertura3112(emPt,JSON.stringify(segura))?.nucleo,'boxer')
  assert.equal(h.fichaDaAbertura3112(emPt,JSON.stringify({...segura,main:'The old'})),null)
  assert.equal(h.fichaDaAbertura3112(emPt,JSON.stringify(chegou)),null)
  const c=ler(), ficha=(p)=>h.fichaDaAbertura3112(c,JSON.stringify({...segura,...p}))
  assert.equal(c.inicio,boxeador.acoes[0])
  assert.equal(c.fala,boxeador.falas[0])
  assert.equal(ficha({}).canonica,boxeador.main)
  assert.equal(ficha({}).nucleo,'boxer')
  assert.equal(ficha({}).protagonista,true)
  assert.equal(ficha({}).origem,'autor')
  assert.equal(ficha({main:boxeador.main.replace('green','white')}),null)
  for(const p of [chegou,{main:'The'},{main:'The old'},{main:'The old box'},{main:'old boxer'},{kind:'hero'},{gender:'hero'},{extra:1}]) assert.equal(ficha(p),null)
  assert.equal(h.fichaDaAbertura3112({...c,fala:'The old man walks out.'},JSON.stringify(segura)),null)
}
const pago={plan:'creator',has_paid:true,video_credits:400,trial_status:null}
const autor = p=>p.response_format?.json_schema?.name==='abertura_3112'
const descritor=p=>/You are a cinematographer/.test(p.messages[0].content)
const historias=[boxeador,
  ...[
    ['gardener','The gardener in a brown coat','human','man','The neighbor enters from the side carrying a basket of roses'],
    ['driver','The taxi driver in a blue shirt','human','woman','A passenger enters from the side with a red umbrella'],
    ['robot','The small robot with silver arms','creature','unknown','The robot steps to the side and raises both arms'],
    ['dog','The black dog with a blue collar','animal','unknown','The dog sits next to a basket of roses']
  ].map(([n,main,kind,gender,fim])=>({main,kind,gender,acoes:[main+' picks up a rose from the basket','The same '+n+' carries a red rose to the door',fim],
    falas:['The '+n+' picks up a red rose from the basket every morning.',
      'Then the '+n+' takes it to the door and waits for the bell.',
      'The bell rings and the '+n+' finally puts the rose on the step.']}))
]
// A foto aprovada vem do gerador de texto. O cliente tenta enviar outra.
const kling='lib/kling4Trial.ts'
const producao = new Map([rota,lib,kling].map(f=>[f,execFileSync('git',['show','6b45f5718:'+f],{encoding:'utf8',maxBuffer:5e6}).replaceAll('\r','')]))
const naBase=(f,t)=>producao.get(f)??t
const fotoOff=codigo.replace("FOTO_MANDA_3112: 'off' | 'public' = 'public'","FOTO_MANDA_3112: 'off' | 'public' = 'off'")
assert.notEqual(fotoOff,codigo)
const frase='in the same place and the same light as the opening image'
const robo={...historias[3],lugar:'a small dance studio with a wooden floor under warm ceiling lights',
  acoes:['The small robot with silver arms taps one foot against the floor',
    'The robot turns to the door and holds its arms out',
    'A curly-haired woman in a red shirt claps once and the robot steps forward'],
  falas:['The robot tries to dance but one foot keeps tapping too soon.',
    'Then it turns to the door and holds out both arms.',
    'Its teacher claps once and the robot finally takes a step.']}
const comFoto={perfil:pago,oferta:true}
const assina=({r})=>r.claim.find(e=>e.metadata?.response)?.metadata.response
// Relógio, IDs e semente idênticos no banco falso e na rota. Nenhum campo removido.
const instante=Date.now()
class Relogio extends Date {
  constructor(...args){ super(...(args.length?args:[instante])) }
  static now(){return instante}
}
async function recibo(c,extra={},source,op={}) {
  const executar=vm.runInNewContext, data=Date, uuid=crypto.randomUUID
  let seq=0
  globalThis.Date=Relogio
  crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(++seq).padStart(12,'0')
  syncBuiltinESMExports()
  const fixos={Date:Relogio,performance:{now:()=>0},Math:Object.assign(Object.create(Math),{random:()=>0.5})}
  vm.runInNewContext=(code,ctx,opts)=>executar(code,{...ctx,...fixos},opts)
  try { return await filmar(c,{...comFoto,extra,...op,source:op.abertura ? source : fichaHistorica0101(source)}) }
  finally {
    vm.runInNewContext=executar
    globalThis.Date=data
    crypto.randomUUID=uuid
    syncBuiltinESMExports()
  }
}
function comparar(a,b){
  const serializar=({r,chamadas})=>{
    assert.equal(r.status,200)
    return JSON.stringify([r.pedidos,chamadas,r.json,r.claim,r.credito,r.saldo,r.tabelas.events])
  }
  const x=serializar(a),y=serializar(b)
  if(x!==y){
    let i=0
    while(x[i]===y[i])i++
    assert.fail('Diferença no byte '+i+'\n'+[x,y].map(t=>t.slice(i-75,i+110)).join('\n'))
  }
}
const autorAtual=carregar(codigo), motorAtual=createOfflineLoader()(kling)
function provaFoto(fonte,fonteK){
  const h=fonte===codigo?autorAtual:carregar(fonte)
  const montar=(fonteK===codigoK?motorAtual:createOfflineLoader({source:(f,t)=>f===kling?fonteK:t})(kling)).buildKling4TrialInput
  const s=h.pistasDoRoteirista3112(contexto,roteiro(robo))
  const timing={voiceovers:robo.falas,wordsPerSecond:3,manualShots:true,fotoManda3112:s.fotoManda}
  const planos=s.pistas.map(p=>'Main subject clearly visible in frame: a robot. '+p+'.')
  const texto=fotos=>montar(planos,fotos,timing).input.multi_prompt.map(p=>p.prompt)
  assert.equal(JSON.stringify(texto([])),JSON.stringify(planos))
  assert.equal(JSON.stringify(texto([null,'outra'])),JSON.stringify(planos))
  const ref=montar(planos,['foto'],{...timing,fixedCharacter:{imageUrl:'ficha',continuity:'Keep this face.'}})
  assert.equal(ref.input.image_urls?.[0],'ficha')
  ref.input.multi_prompt.forEach(({prompt},i)=>assert.ok(prompt.startsWith(planos[i])))
  const com=texto(['foto'])
  for(const [i,a] of robo.acoes.entries()){
    assert.ok(com[i].includes(a+', '+frase+'.'))
    assert.doesNotMatch(com[i],/Main subject clearly visible|warm ceiling lights/)
  }
}
const codigoK=readFileSync(kling,'utf8').replaceAll('\r','')
provaFoto(codigo,codigoK)
for(const [fonte,de,para] of [
  [codigo,'FOTO_MANDA_3112 !==','FOTO_MANDA_3112 ==='],
  [codigo,'seguirAbertura(lugar)','seguirAbertura(lugar.slice(0,-3))'],
  [codigo,frase,'here'],[codigo,'Main subject clearly','Subject clearly'],
  [codigoK,'if (timing?.fotoManda3112)','if (i && timing?.fotoManda3112)'],
  [codigoK,'if (timing?.fotoManda3112)','if (!i && timing?.fotoManda3112)'],
  [codigoK,'if (timing?.fixedCharacter) return buildKling4ReferenceInput','if (timing?.fixedCharacter && !timing.fotoManda3112) return buildKling4ReferenceInput'],
  [codigoK,'const first = approvedStills[0] || null','const first = approvedStills.find(Boolean) || null'],
  [codigoK,'const first = approvedStills[0] || null',"const first = 'foto'"]
]){
  assert.ok(fonte.includes(de),de)
  const mutado=fonte.replace(de,para)
  assert.throws(()=>provaFoto(fonte===codigo?mutado:codigo,fonte===codigoK?mutado:codigoK),{code:'ERR_ASSERTION'},de)
}
console.log('PASS mutantes de abertura')
const desligada=codigo.replace("UMA_TOMADA_3112: 'off' | 'public' = 'public'","UMA_TOMADA_3112: 'off' | 'public' = 'off'")
assert.notEqual(desligada,codigo)
const parte1=new Map([rota,lib].map(f=>[f,execFileSync('git',['show','6391b70b4:'+f],{encoding:'utf8',maxBuffer:5e6}).replaceAll('\r','')]))
function conferirTomada(p,c,figura,foto){
  const [topo,...linhas]=p.split('\n')
  assert.match(topo,/ONE single continuous shot, with no cuts at all/)
  assert.ok(topo.includes('There is only ONE '+figura+' in the film.'))
  assert.match(topo,/Anything that falls or is put down stays exactly where it lands until somebody moves it; nothing appears twice\./)
  assert.match(topo,/The camera never cuts and never jumps/)
  assert.match(topo,/No dialogue, on-screen text or subtitles/)
  assert.match(topo,/Follow the story literally.*off screen until they arrive/)
  assert.doesNotMatch(p,/hard cut|\(shot \d|Final shot|push-in|FIXED SET|Main subject clearly visible/)
  assert.equal(p.split(c.lugar??lugar).length-1,foto?0:1)
  if(foto) assert.match(topo,/provided image is the first frame.*setting and light/)
  else assert.ok(topo.includes(c.lugar??lugar))
  assert.equal(linhas.length,3)
  linhas.forEach((l,i)=>{
    assert.match(l,i?/^\d+-\d+ s: still the same shot, /:/^0-\d+ s: /)
    assert.ok(l.includes(c.acoes[i]),l)
  })
  assert.match(linhas[2],/walk in from the edge of the frame; everyone stays in frame until the end/)
}
function provaTomada(h) {
  const cena=h.pistasDoRoteirista3112(contexto,roteiro(robo))
  const inicio='15-second vertical 9:16 film, 3 shots with hard cuts. '
  for (const foto of [true,false]) {
    const cabeca=inicio+(foto?'The provided image is the first frame of shot 1.':'REFERENCES: The first reference image shows the robot.')
    const planos=pistas(robo).map((p,i)=>['0-6','6-10','10-15'][i]+' s (shot '+(i+1)+', hard cut): Photoreal film. '+(foto?cena.fotoManda(p):p)+'.')
    const antes=[cabeca+' Every hard cut advances the action.'.repeat(24),...planos].join('\n')
    const mudar=p=>h.umaTomada3112(p,cena,'robot')
    const novo=mudar(antes)
    const movendo=h.umaTomada3112(antes,cena,'robot',true)
    assert.match(movendo,/travels with the character, keeps the whole body in view, and comes closer only for the last action/)
    assert.match(novo,/drifts slowly sideways/)
    const fotoAberta=h.abrirPlano0101('Medium shot, subject centered and clearly readable, slow push-in. '+robo.acoes[0])
    assert.match(fotoAberta,/Wide full-body shot.*on their feet.*fully inside the frame.*clear floor.*leave room ahead.*frame edges/)
    assert.ok(!fotoAberta.includes('Medium shot') && fotoAberta.endsWith(robo.acoes[0]))
    conferirTomada(novo,robo,'robot',foto)
    assert.ok(novo.length<antes.length)
    assert.deepEqual(novo.match(/\d+-\d+ s/g),['0-6 s','6-10 s','10-15 s'])
    assert.equal(mudar(antes.replace('6-10','7-10')),antes.replace('6-10','7-10'))
    const chega=mudar([cabeca+' Every hard cut advances the action.'.repeat(24),...planos.slice(0,2),planos[2].replace('Photoreal film. ','Photoreal film. An old rusty robot walks in. ')].join('\n'))
    assert.match(chega,/There is only ONE main character in the film\./)
    assert.equal(mudar(antes.replace('10-15','10-14')),antes.replace('10-15','10-14'))
    // Ponto de número e de tratamento não encerra a frase do sujeito.
    const sujeito='Main subject clearly visible in frame: a 5.5-foot robot from Dr. Bolt. '
    const comPonto=mudar(antes.replaceAll('Photoreal film. ','Photoreal film. '+sujeito))
    assert.equal(comPonto,novo)
    if(foto) assert.equal(cena.fotoManda(sujeito+pistas(robo)[1]),cena.fotoManda(pistas(robo)[1]))
  }
}
const mutacoesTomada=[
  [' + (emPe',' + (!emPe'],['fully inside the frame','partly visible'],
  ['leave room ahead','center the figure'],['clear floor','busy floor'],['for (const eixo of eixos3112) texto','for (const eixo of []) texto'],
  ["UMA_TOMADA_3112 !== 'public'","UMA_TOMADA_3112 === 'public'"],
  ['ONE single continuous shot','three shots'],['still the same shot, ',''],['There is only ONE','There is a'],
  ['nothing appears twice','things return'],['never cuts and never jumps','moves'],['everyone stays','everyone leaves'],
  ['Keep absent characters off screen','Keep the cast'],['No dialogue, on-screen text','No dialogue'],
  ['const lugar = foto ?', 'const lugar = false ?'],[".replaceAll(cena.lugar, '')",''],
  ['nucleo && !outro && palavras','nucleo && palavras'],['+m[1] !== fim','false'],['fim === 15','true'],
  ['|\\.(?=\\S)',''],['(?:Dr|Mr','(?:Xr|Mr']
]
provaTomada(autorAtual)
for(const [de,para] of mutacoesTomada){
  assert.ok(codigo.includes(de),de)
  assert.throws(()=>provaTomada(carregar(codigo.replace(de,para))),{code:'ERR_ASSERTION'},de)
}
console.log('PASS tomada',mutacoesTomada.length,'mutantes')
if(lote==='casa'||lote==='cliente'){
  const casa=createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
  const uid='11111111-1111-4111-8111-111111111111'
  const prova=(pose_0101='moving',c=robo)=>({events:[{name:'script_proof_2212',user_id:uid,
    metadata:{sha256:crypto.createHash('sha256').update(script(c)).digest('hex'),pose_0101}}]})
  const arquivos=[rota,lib,...['desenhoFichaRota0312','falaLongaGratis2212','criticoStill','olhoDoConferente2712'].map(n=>'lib/cinematic/'+n+'.ts')]
  const naRevisao=ref=>{
    const base=new Map(arquivos.map(f=>[f,execFileSync('git',['show',ref+':'+f],{encoding:'utf8',maxBuffer:5e6})]))
    return (f,t)=>base.get(f)??t
  }
  const interno=modos0101('internal'), publico=modos0101('public')
  const gerar=(source,email=casa,extra={},pose)=>recibo(robo,email===casa?{motor_0201:'gemini',...extra}:extra,source,{abertura:true,email,tabelas:prova(pose)})
  const foto=z=>z.r.pedidos.filter(x=>x.url.includes('/flux/')).map(x=>(typeof x.corpo==='string'?JSON.parse(x.corpo):x.corpo).prompt).find(t=>t.includes('Opening shot:'))
  if(lote==='cliente'){
  const anteriorCliente=await gerar(modoRascunho('internal',desligado0101),cliente)
  comparar(await gerar(mainDesligada0101(),cliente),anteriorCliente)
  comparar(await gerar(fichaHistorica0101(modos0101('off','off','off',naRevisao('d660b6542'))),cliente),
    await gerar(modoRascunho('internal',fichaHistorica0101(desligado0101)),cliente))
  comparar(anteriorCliente,await gerar(modoRascunho('internal',interno),cliente))
  const aberto=await gerar(publico,cliente)
  const fechado=await gerar(modoRascunho('internal',publico),cliente)
  await provarRascunho(aberto.r,aberto.enviado,fechado.enviado)
  const prefixo=foto(anteriorCliente).split('Film visual medium:')[0]
  assert.ok(prefixo.includes('clothed'))
  assert.equal(foto(aberto),prefixo+autorAtual.abrirPlano0101(foto(anteriorCliente).slice(prefixo.length)))
  assert.match(aberto.enviado.prompt,/travels with the character/)
  assert.deepEqual(assina(aberto).kling4_trial.scene_plan.map(p=>p.text),robo.falas)
  for (const acao of robo.acoes) assert.ok(aberto.enviado.prompt.includes(acao))
  assert.match(aberto.enviado.prompt,/SOUND: only the natural sounds/)
  assert.ok(assina(aberto).kling4_trial.som_de_cena_0101)
  assert.match(JSON.stringify(aberto.chamadas),/Size alone is never a defect/)
  const relojoaria={main:'The watchmaker in a green apron',kind:'human',gender:'man',
    lugar:'in the little clock shop beside walnut shelves, where morning light falls across a long wooden counter',
    acoes:['The watchmaker in a green apron lifts a silver pendulum with both hands above a small wooden stool',
      'The same watchmaker leans closer and spots a tiny sparrow swinging beneath the silver pendulum',
      'The smiling watchmaker gently hangs a second swing from the beam for the other waiting bird'],
    falas:['The watchmaker hears a chirp each time the pendulum swings.',
      'He bends down and finds a sparrow riding on it.',
      'He makes another swing so its mate can ride along.']}
  for(const resposta of [relojoaria,null]){
    const x=await recibo(relojoaria,{},publico,{abertura:true,email:cliente,tabelas:prova('moving',relojoaria),resposta})
    const reciboAssinado=assina(x)
    assert.equal(reciboAssinado.cena_do_roteirista.leitura_ok,!!resposta)
    assert.equal(reciboAssinado.cena_do_roteirista.tomada_0101,'uma')
    const p=x.enviado.prompt
    assert.match(p,/ONE single continuous shot/)
    assert.doesNotMatch(p,/This shot shows only|any writing on it|hard cut/)
    const planos=reciboAssinado.kling4_trial.kling4_reserva.input.multi_prompt
    relojoaria.acoes.forEach((a,i)=>{
      assert.ok(p.split('\n')[i+1].includes(a),p)
      assert.ok(planos[i].prompt.includes(a) && Array.from(planos[i].prompt).length<=512,planos[i].prompt)
    })
  }
  console.log('PASS relojoaria no envio e na reserva com e sem ficha')
  // A ficha aceita e as fotos de cena têm endereços distintos, do pedido ao recibo.
  const solo={...historias[1],acoes:['The gardener in a brown coat walks past the basket carrying a red rose',
    'The same gardener crosses the shop to the door','The gardener puts the rose on the step'],
    falas:['The gardener walks past the basket with a red rose every morning.',
      'He crosses the shop and waits for the bell at the door.', 'When it rings, he puts the rose on the step.']}
  const {main,kind,gender}=solo
  const x=await filmarComFicha({...solo,ideia:'A gardener delivers a rose every morning',visuais:solo.acoes,
    elenco:{protagonist:PESSOA(null,{role_text:'the gardener',role_en:'gardener',gender_if_stated:'male'}),supporting:[]}},{
    email:cliente,perfil:{},source:publico,script:script(solo),tabelas:prova('moving',solo),
    corpo:{duration:15,look:'photoreal',look_source:'create_film'},segundosDaVoz:14,
    diz:(_,p)=>autor(p)?JSON.stringify({main,kind,gender}):null,
    le:()=>({who:G('male','middle_aged')}),olha:()=>({figures:[G('male','middle_aged')]}),
  })
  const reciboSolo=assina(x)
  const [folha]=x.de('folha'), bases=x.de('base')
  assert.equal(x.ev.elenco.length,1)
  assert.equal(x.ev.folhas_lidas,1)
  assert.equal(x.de('folha').length,1)
  assert.match(x.pedidos.find(p=>p.nome===folha).prompt,/Character reference sheet.*The gardener in a brown coat/)
  assert.match(x.pedidos.find(p=>p.nome==='base-1-1').prompt,/Wide full-body shot.*already moving.*Opening shot:/)
  assert.deepEqual(x.video.map(v=>v.imagens),[[folha]])
  const entrada=reciboSolo.scene_fal_inputs[0]
  assert.deepEqual(entrada.image_urls,[img(folha)])
  assert.equal(entrada.image_url,undefined)
  assert.equal(entrada.prompt,x.video[0].prompt)
  assert.match(entrada.prompt,/REFERENCES: The first reference image shows The gardener\./)
  assert.doesNotMatch(entrada.prompt,/provided image is the first frame/i)
  assert.match(entrada.prompt,/SOUND: only the natural sounds.*travels with the character, keeps the whole body in view/)
  for(const texto of [lugar,...solo.acoes]) assert.ok(entrada.prompt.includes(texto))
  const descartadas=x.r.evento('cinematic_still_critic').filter(e=>e.estado_final==='DESCARTADA' && e.motivo==='so_folha')
  assert.deepEqual(descartadas.map(e=>e.url_final).sort(),bases.map(img).sort())
  assert.deepEqual(x.de('cena'),[])
  const {valorFotos3112}=x.r.mundo.load('lib/cinematic/custoFotos3112.ts')
  const flux=bases.length+1
  const recibos=x.r.evento('custo_fotos_3112')
  assert.equal(recibos.length,flux)
  assert.equal(new Set(recibos.map(r=>r.request_id)).size,flux)
  assert.ok(recibos.every(r=>r.request_id && r.etapa==='inicio' && r.flux===1 && r.nano===0 && r.fotos_milliusd===valorFotos3112(1,0)))
  assert.equal(recibos.reduce((s,r)=>s+r.fotos_milliusd,0),valorFotos3112(flux,0))
  console.log('PASS cliente em movimento, ficha como referência, bases descartadas',bases.length,'milliUSD',valorFotos3112(bases.length,0))
  }else{
  // Mesmo som de cena nos dois lados da comparação da abertura interna.
  const antes=await gerar(fichaHistorica0101(modos0101('off','off','internal',naRevisao('4647776df'))))
  assert.match(antes.enviado.prompt,/SOUND: only the natural sounds/)
  // O rascunho é mais novo que as duas revisões: fica desligado deste lado.
  const semRascunho=fonte=>modoRascunho('off',fonte)
  comparar(antes,await gerar(semRascunho(fichaHistorica0101(modos0101('off','off','internal')))))
  const depois=await gerar(interno)
  assert.ok(antes.enviado.image_url && depois.enviado.image_url)
  assert.match(foto(antes),/Medium shot, subject centered/)
  const seguranca=foto(antes).split('Film visual medium:')[0]
  assert.ok(seguranca.includes('clothed'))
  assert.equal(foto(depois),seguranca+autorAtual.abrirPlano0101(foto(antes).slice(seguranca.length)))
  assert.ok(foto(depois).includes(robo.lugar))
  assert.doesNotMatch(foto(depois),/Medium shot|upper two-thirds|push-in/)
  assert.match(antes.enviado.prompt,/drifts slowly sideways/)
  assert.match(depois.enviado.prompt,/travels with the character/)
  assert.ok(depois.enviado.prompt.includes(depois.r.mundo.load('lib/cinematic/pedidoSomDeCena0101.ts').PEDIDO_SOM_0101))
  assert.equal(depois.enviado.resolution,'360p')
  const salvo=depois.r.claim.find(e=>e.metadata?.response)?.metadata.response.scene_fal_inputs[0]
  assert.equal(salvo.prompt,depois.enviado.prompt)
  assert.equal(salvo.resolution,'720p')
  assert.doesNotMatch(depois.enviado.prompt,/drifts slowly|light visibly changes/)
  assert.match(JSON.stringify(depois.chamadas),/Size alone is never a defect/)
  const pergunta=depois.r.mundo.load('lib/cinematic/figurasDaFoto2612.ts').PERGUNTA_DA_FOTO_2612
  assert.ok(depois.chamadas.some(p=>p.messages[0].content.includes('Size alone is never a defect') &&
    p.messages[0].content.includes(pergunta) && JSON.stringify(p).includes(depois.enviado.image_url)))
  assert.equal(assina(depois).scene_fal_inputs[0].image_url,depois.enviado.image_url)
  assert.doesNotMatch(JSON.stringify(antes.chamadas),/Size alone is never a defect/)
  for(const t of robo.falas) assert.ok(depois.enviado.prompt.includes(t))
  console.log('EXEMPLO EM PE',JSON.stringify([foto(antes),antes.enviado.prompt,foto(depois),depois.enviado.prompt]))
  const parado=await gerar(interno,casa,{pose:'moving'},'seated')
  assert.equal(foto(parado),foto(antes))
  assert.equal(parado.enviado.prompt,antes.enviado.prompt)
  const desenho=await gerar(interno,casa,{look:'animated3d'})
  assert.match(desenho.enviado.prompt,/3d animated film.*travels with the character/i)
  assert.match(foto(desenho),/Wide full-body shot/)
  const {load,db}=depois.r.mundo
  const le=load('lib/cinematic/falaLongaGratis2212.ts').aberturaEmMovimento0101
  const texto=script(robo)
  assert.equal(await le(db,uid,texto),true)
  assert.equal(await le(db,uid,texto+' edited'),false)
  assert.equal(await le(db,'other',texto),false)
  assert.equal(await le({},uid,texto),false)
  for(const pose of ['seated','lying','vehicle','water','close','other',undefined]){
    depois.r.tabelas.events[0].metadata.pose_0101=pose
    assert.equal(await le(db,uid,texto),false)
  }
  const chave=load('lib/emPe0101.ts')
  assert.equal(chave.EM_PE_0101,'internal')
  for(const interna of [true,false]) for(const modo of ['off','internal','public'])
    assert.equal(chave.emPe0101(interna,modo),modo==='public'||(modo==='internal'&&interna))
  const juiz=load('lib/cinematic/criticoStill.ts')
  const ficha=load('lib/cinematic/juizFicha.ts')
  const argumentos=readFileSync(rota,'utf8').match(/julgarSemFolha\(juizFichaEstado, (\{.*?seed: generationSeed \}),/)[1]
  const refazer=Function('c','andando0101','julgado','classicScenePrompts','visuaisP','scenes','fichas','generationSeed','return '+argumentos)
  for (const [indice,movimento] of [[0,true],[0,false],[1,true]]) {
    const relato={veredito:'FAIL',problemas:['identidade'],nota:30,regerou:true,regeracao_ok:true,veredito_regerada:'FAIL'}
    const args=refazer({indice},movimento,{relato},[foto(depois),'outro'],robo.acoes,robo.falas.map(voiceover=>({voiceover})),[],1)
    let entrada
    await ficha.julgarSemFolha(ficha.novoJuizFicha({prazo:Infinity}),args,{
      gerarStill:async ()=>'foto',julgar:async e=>{entrada=e;return {veredito:'PASS',nota:95,problemas:[],custoUsd:0}},
    })
    assert.equal(entrada.planoAberto0101,indice===0 && movimento ? true : undefined)
    assert.equal(JSON.stringify(juiz.montarPedidoAoCritico(entrada,'foto')).includes('Size alone is never a defect'),indice===0 && movimento)
  }
  const junto=juiz.montarPedidoObservado({indice:0,prompt:foto(depois),mostra:robo.acoes[0],fala:robo.falas[0],
    planoAberto0101:true,base3112:{pergunta:'"figures":[],'}},'foto').messages[0].content
  assert.ok(junto.includes('"figures":[],"subject_kind_ok":') && junto.includes(juiz.PLANO_ABERTO_0101))
  for(const pedido of [juiz.montarPedidoAoCritico,juiz.montarPedidoObservado]){
    const e={indice:0,prompt:foto(depois),mostra:robo.acoes[0],fala:robo.falas[0]}
    assert.doesNotMatch(JSON.stringify(pedido(e,'foto')),/Size alone/)
    assert.match(JSON.stringify(pedido({...e,planoAberto0101:true},'foto')),/Size alone is never a defect/)
  }
  const ler=extra=>juiz.lerObservacaoDoCritico(JSON.stringify({seen:'small distant figure',subject_kind_ok:true,...extra}),{}).veredito
  assert.equal(ler({}),'PASS')
  assert.equal(ler({subject_kind_ok:false}),'FAIL')
  assert.equal(ler({anatomy_defect:true}),'FAIL')
  }
  console.log('PASS EM PE',lote==='cliente'?'cliente contra d660b6542':'abertura, Cartoon, prova, crítico e off contra 4647776df')
}
if(lote==='motor'){
const atual=await recibo(robo)
console.log('ROBO',JSON.stringify(atual.enviado))
assert.ok(atual.enviado.image_url)
conferirTomada(atual.enviado.prompt,robo,'robot',true)
const jardineiro=await recibo(historias[1])
console.log('FICHA',JSON.stringify(jardineiro.enviado))
assert.ok(jardineiro.enviado.image_urls?.length)
conferirTomada(jardineiro.enviado.prompt,historias[1],'gardener',false)
const paraVidu=atual.r.mundo.load('lib/cinematic/reservaVidu3112.ts').traduzirVidu3112
assert.ok(paraVidu(jardineiro.enviado).ok)
assert.equal(assina(atual).scene_fal_inputs[0].prompt,atual.enviado.prompt)
const reserva=assina(atual).kling4_trial.kling4_reserva.input
assert.equal(reserva.start_image_url,atual.enviado.image_url)
const vidu=atual.r.mundo.load('lib/cinematic/reservaVidu3112.ts').traduzirVidu3112(atual.enviado).pedido.input
assert.equal(vidu.image_url,atual.enviado.image_url)
assert.equal(vidu.prompt,atual.enviado.prompt)
const fotos=atual.r.pedidos.filter(p=>p.url.includes('/flux/'))
// A ficha do personagem agora é pedida junto; a foto que abre o filme é a primeira que não é ficha.
const abertura=fotos.find(p=>!String(p.corpo?.prompt).startsWith('Character reference sheet'))
assert.ok(abertura && JSON.stringify(abertura.corpo).includes(robo.lugar))
robo.acoes.forEach((a,i)=>{
  const pista=a+', '+frase
  assert.ok(atual.enviado.prompt.split('\n')[i+1].includes(a))
  assert.ok(reserva.multi_prompt[i].prompt.includes(pista))
})
assert.ok(!JSON.stringify(reserva).includes(robo.lugar))
assert.deepEqual(assina(atual).kling4_trial.scene_plan.map(p=>p.text),robo.falas)
console.log('PASS foto, Omni, Vidu e Kling')
const load=atual.r.mundo.load
for (const [film,c] of [[atual,robo],[jardineiro,historias[1]]]) {
  const p=film.enviado.prompt
  const partes=load('lib/conferenteDoPedido2712.ts').cenasDoEnvio2712([film.enviado])
  const juiz=load('lib/juizDoPlanoV3.ts').planosDosBlocosV3([p],[],c.falas)
  assert.equal(partes.length,3)
  assert.equal(juiz.length,3)
  const avaliacao=load('lib/regua95/coherenceV2.ts').sceneLinesV2([{scene:1,spoken:c.falas.join(' '),prompt:p}])
  c.acoes.forEach((a,i)=>{
    assert.ok(juiz[i].prompt.includes(a) && partes[i].includes(a))
    assert.equal(juiz[i].fala,c.falas[i])
    assert.ok(avaliacao.includes('\n'+p.split('\n')[i+1]))
  })
}
console.log('PASS leitores dos três intervalos')
const semTomada=await recibo(robo,{},(f,t)=>f===lib?desligada:t)
assert.equal(assina(semTomada).cena_do_roteirista.tomada_0101,'desligada')
comparar(semTomada,await recibo(robo,{},(f,t)=>parte1.get(f)??t))
const anterior=semTomada.enviado.prompt
assert.ok(atual.enviado.prompt.length<anterior.length)
assert.deepEqual(atual.enviado.prompt.match(/\d+-\d+ s/g),anterior.match(/\d+-\d+ s/g))
assert.deepEqual(assina(semTomada).kling4_trial.kling4_reserva.input,reserva)
const original=await recibo(robo,{},naBase)
assert.equal(anterior,original.enviado.prompt.replaceAll(robo.lugar,frase))
comparar(original,await recibo(robo,{},(f,t)=>f===lib?fotoOff.replace("UMA_TOMADA_3112: 'off' | 'public' = 'public'","UMA_TOMADA_3112: 'off' | 'public' = 'off'"):t))
console.log('PASS off contra 6b45f5718')
for(const [c,extra] of [[espanhol,{}],[robo,{prompt:script(robo).replace('warm ceiling lights','bright sunlight')}]]){
  const novo=await recibo(c,extra)
  assert.ok(!assina(novo)?.cena_do_roteirista)
  comparar(novo,await recibo(c,extra,naBase))
}
console.log('PASS off, espanhol, edição e ficha contra 6b45f5718')
regras(carregar(codigo))
const mutantes=[
  ...['estrela','foto','serie','infantil','romance','broll','hollywood','classico','narrado'].map(k=>['c.'+k,String(contexto[k])]),
  ['c.segundos !== 15','false'],["modo === 'off'","false"],['!c.casa','false'],['!roteiro.hasMarkers','false'],
  ['segments.length !== 3','segments.length < 2'],['palavras(t).length < 12','palavras(t).length < 11'],
  ['!ingles(t)','false'],['n < 5 || palavras(tokens[0].slice(-n).join(\' \')).length < 5','n < 4'],
  ["'The ')","'The same ')"],['!c.inicio.startsWith(main)','false'],['!palavras(c.fala).includes(nucleo)','false'],['mesmaLingua && !palavras','!palavras'],['!mesmaLingua || palavras','palavras'],['Array.from(t).length > 260','false'],[" || figuraNoDialogo2511('', pistas.join('\\n'))",''],['palavras(inicio).length < 3','false'],
  ['protagonista: true, origem','protagonista: false, origem'],["origem: 'autor'","origem: 'modelo'"],
  ['!generos.includes(gender)','false'],['!Object.hasOwn(tipos, kind)','false']
]
for(const [de,para] of mutantes){
  assert.ok(codigo.includes(de),de)
  assert.throws(()=>regras(carregar(codigo.replace(de,para))),{code:'ERR_ASSERTION'},de)
}
console.log('Porta e ficha',mutantes.length,'mutantes mortos')
async function leitura(fonte) {
  let opcoes, pedido, tempo=0, prazo, resolver
  const direto={chat:{completions:{create:(p,o)=>{
    pedido=p; opcoes=o
    return new Promise(ok=>{resolver=ok})
  }}}}
  const h=createOfflineLoader({source:(f,t)=>f===lib?fonte:t,
    globals:{AbortController,Date:{now:()=>tempo},setTimeout:(_,ms)=>{prazo=ms;return 1},clearTimeout(){}},
    mocks:{'../openaiDireto2512':{openaiDireto2512:()=>direto}}})(lib)
  const c=h.pistasDoRoteirista3112(contexto,roteiro(boxeador))
  const visitante={nome:'the slim man',nucleo:'man'}, antigo={nome:'the boxer',nucleo:'boxer'}
  const fechar=h.iniciarAbertura3112(c)
  assert.equal(prazo,3000)
  assert.equal(opcoes.timeout,3000)
  assert.equal(opcoes.maxRetries,0)
  assert.equal(pedido.reasoning_effort,'none')
  assert.equal(pedido.response_format.json_schema.strict,true)
  assert.equal(opcoes.signal.aborted,false)
  assert.deepEqual([...fechar([visitante,antigo]).elenco],[])
  assert.equal(opcoes.signal.aborted,true)
  resolver({choices:[]})
  const tardia=h.iniciarAbertura3112(c)
  tempo=3001
  resolver({choices:[{finish_reason:'stop',message:{content:JSON.stringify(segura)}}]})
  await new Promise(ok=>setImmediate(ok))
  const semFicha=tardia([visitante])
  assert.equal(semFicha.elenco.length,0)
  assert.equal(semFicha.relato.leitura_ok,false)
}
await leitura(codigo)
const falhas=[['timeout: 3000','timeout: 4000'],['maxRetries: 0','maxRetries: 1'],['strict: true','strict: false'],
  ["reasoning_effort: 'none'","reasoning_effort: 'low'"],['Date.now() - inicio < 3000','true'],
  ['    controle.abort()\n','\n'],['elenco: ficha ? [ficha] : []','elenco: [ficha ?? _elenco[0]]']]
for(const [de,para] of falhas){
  assert.ok(codigo.includes(de))
  await assert.rejects(()=>leitura(codigo.replace(de,para)),{code:'ERR_ASSERTION'},de)
}
console.log('Prazo, cancelamento e reserva',falhas.length,'mutantes mortos')
}
if(lote==='historias'){
for (const referencia of [false,true]) {
  const forjada='https://v3.fal.media/files/forged.jpg'
  const {r,chamadas,enviado,fotos}=await filmar(historias[referencia?1:3],{perfil:pago,oferta:true,extra:{abertura_3112:{de:'texto',url:forjada}}})
  assert.equal(r.status,200)
  const assinado=r.claim.find(e=>e.metadata?.response)?.metadata.response
  assert.ok(assinado?.cena_do_roteirista?.leitura_ok)
  assert.equal(chamadas.filter(descritor).length,0)
  const entrada=assinado.scene_fal_inputs[0]
  if (referencia) {
    assert.ok(enviado.image_urls?.length)
    assert.deepEqual(entrada.image_urls,enviado.image_urls)
    assert.equal(assinado.abertura_3112,undefined)
  } else {
    const fotoTexto=enviado.image_url
    assert.ok(fotoTexto && [...fotos.values()].includes(fotoTexto),JSON.stringify(Object.keys(enviado)))
    assert.equal(entrada.image_url,fotoTexto)
    assert.equal(assinado.still_critic.cenas[0].url_final,fotoTexto)
    assert.deepEqual(assinado.abertura_3112,{de:'texto',url:fotoTexto})
  }
  assert.ok(!JSON.stringify(r.json).includes('abertura_3112'))
  console.log('PASS abertura_3112',referencia?'sem prova para referências':'assinada para abertura de texto')
}
for(const c of historias){
  const {r,chamadas,enviado}=await filmar(c,{perfil:c===historias[1]?pago:undefined})
  const ficha=r.json.quality_snapshot?.characters
  console.log(c.main,r.status,r.json.cena_do_roteirista, ficha?.map(f=>f.canonica))
  if(c===boxeador) console.log(JSON.stringify(enviado))
  assert.equal(r.status,200)
  assert.equal(chamadas.filter(autor).length,1)
  const p=chamadas.find(autor)
  assert.deepEqual(JSON.parse(p.messages[1].content),{shot:c.acoes[0],narration:c.falas[0]})
  assert.ok(p.response_format.json_schema.strict && p.model==='gpt-6-luna' && p.reasoning_effort==='none')
  assert.equal(chamadas.filter(descritor).length,0)
  assert.equal(ficha.length,1)
  assert.equal(ficha[0].canonica,c.main)
  assert.ok(ficha[0].protagonista && ficha[0].origem==='autor')
  assert.ok(r.json.cena_do_roteirista.leitura_ok)
  assert.equal(Object.keys(r.json.cena_do_roteirista).sort().join(','),'entrou,leitura_ok,ms,tomada_0101')
  assert.equal(r.json.cena_do_roteirista.tomada_0101,'uma')
  const planos=enviado.prompt.split('\n').slice(1)
  c.acoes.forEach((t,i)=>assert.ok(planos[i]?.includes(t),planos[i]??'sem plano'))
  assert.ok(enviado.prompt.includes(c.main))
  if(c===boxeador) assert.ok(enviado.prompt.includes('There is only ONE boxer') && !enviado.prompt.includes('Identity: A slim'))
}
for(const resposta of [null,chegou]){
  const {r,chamadas,enviado}=await filmar(boxeador,{resposta})
  assert.equal(r.status,200)
  assert.equal(r.json.cena_do_roteirista.leitura_ok,false)
  assert.equal(chamadas.filter(descritor).length,0)
  assert.equal(r.json.quality_snapshot?.characters?.length ?? 0,0)
  assert.doesNotMatch(enviado.prompt,/no people|no human/i)
  boxeador.acoes.forEach(p=>assert.ok(enviado.prompt.includes(p),p))
  assert.doesNotMatch(enviado.prompt,/Identity: [^.]*slim man/i)
}
{
  // Narração em português, pistas em inglês: o formato real do roteirista fora do inglês.
  const pt={...boxeador,falas:['O velho boxeador arruma cada flor da loja com os dois punhos fechados.','Ele se abaixa quando o sino toca e levanta as mãos até o rosto.','O velho rival entra, sorri e oferece o rosto para um toque leve.']}
  const {r,chamadas,enviado}=await filmar(pt,{extra:{language:'pt'}})
  assert.equal(r.status,200)
  assert.ok(r.json.cena_do_roteirista?.leitura_ok)
  assert.equal(r.json.quality_snapshot.characters[0].canonica,boxeador.main)
  assert.equal(chamadas.filter(descritor).length,0)
  pt.acoes.forEach(p=>assert.ok(enviado.prompt.includes(p),p))
}
{
  // Famoso na pista: nunca chega ao motor.
  const famoso={...boxeador,main:'Elon Musk, a tall man in a black jacket',acoes:['Elon Musk, a tall man in a black jacket, grips stems beside a bucket',...boxeador.acoes.slice(1)]}
  const {r,chamadas,enviado}=await filmar(famoso)
  assert.equal(r.json.cena_do_roteirista,undefined)
  assert.equal(chamadas.filter(autor).length,0)
  assert.doesNotMatch(JSON.stringify(enviado??''),/Musk/)
}
console.log('OK motor, ficha, reserva, outra língua, famoso')
}
if(lote==='ensaio'){
const casa=createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const ensaio={email:casa,extra:{dry_run:true,como_cliente:true}}
const dry=await filmar(boxeador,ensaio)
assert.ok(dry.r.json.personagem && dry.r.json.cena_do_roteirista?.leitura_ok)
for(const pista of pistas(boxeador)) assert.ok(JSON.stringify(dry.r.json).includes(pista))
const editada={...boxeador,acoes:[...boxeador.acoes]}
const editar=script(editada).replace('warm ceiling bulbs','cold ceiling lights')
for(const [c,extra] of [[espanhol,{}],[editada,{prompt:editar}],[boxeador,{duration:30}],[boxeador,{voice_mode:'characters'}]]){
  const {chamadas,r}=await filmar(c,{...ensaio,extra:{...ensaio.extra,...extra}})
  assert.equal(chamadas.filter(autor).length,0)
  assert.equal(r.json.cena_do_roteirista,undefined)
  if (!extra.duration && !extra.voice_mode) assert.ok(chamadas.some(descritor))
}
const base=execFileSync('git',['show','273050859:'+rota],{encoding:'utf8',maxBuffer:5e6}).replaceAll('\r','')
const off=codigo.replace("| 'public' = 'public'","| 'public' = 'off'")
assert.notEqual(off,codigo)
const antes=await filmar(boxeador,{source:fichaHistorica0101((f,t)=>f===rota?base:t)})
const depois=await filmar(boxeador,{source:fichaHistorica0101((f,t)=>f===lib?off:t)})
assert.equal(antes.r.status,200)
assert.equal(depois.r.status,200)
assert.ok(depois.chamadas.some(descritor) && !depois.chamadas.some(autor))
assert.equal(JSON.stringify(depois.enviado),JSON.stringify(antes.enviado))
assert.equal(JSON.stringify(depois.r.json.scene_prompts),JSON.stringify(antes.r.json.scene_prompts))
console.log('PASS dry_run, exclusões e off contra 273050859')
}
process.exit(0)

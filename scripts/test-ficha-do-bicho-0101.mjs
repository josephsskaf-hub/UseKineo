import crypto from 'node:crypto'
import {syncBuiltinESMExports} from 'node:module'
import { comReciboGemini0201, semPedidos0101 } from './test-support/modos-historia-0101.mjs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { filmar,B,VIU,PESSOA,CURTA,NADIA,lf } from './test-support/filme-com-ficha-2712.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fileURLToPath } from 'node:url'

// Cada processo libera os contextos da rota antes do próximo grupo.
const parte=process.argv[2]
const grupos=['mara','adultoKids','episodios']
if(!parte||parte==='parecer'){
  const partes=parte?grupos:[...grupos,'heranca','cliente','dupla','unico','sem','adulto']
  for(const p of partes)execFileSync(process.execPath,[fileURLToPath(import.meta.url),p],{stdio:'inherit'})
  process.exit(0)
}

const load=createOfflineLoader(), casa=load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0], fora='teste@example.org'
const cao={ideia:'A dog looking for a rose',elenco:{protagonist:null,supporting:[]},
  falas:['The brown dog picks up a rose from the basket every morning.','Then the dog takes it to the door and waits for the bell.','The bell rings and the dog puts the rose on the step.'],
  visuais:['The brown dog picks up a rose from the basket','The same dog carries a red rose to the door','The dog sits next to the empty basket'].map(t=>t+', a narrow flower shop with a bare brick wall behind the counter, under warm ceiling bulbs')}
const dupla={ideia:'A 3D animated story. Orin is a small brown dragon with a blue scarf. The turtle is a red turtle that comes alive.',
  elenco:{protagonist:PESSOA('Orin',{kind:'creature',species:'dragon',species_en:'dragon'}),
    supporting:[PESSOA(null,{role_text:'the turtle',role_en:'turtle',kind:'animal',species:'turtle',species_en:'turtle'})]},
  falas:['A small dragon named Orin finds a turtle in the grass.','The turtle opens its eyes and asks for wind.','When the sky clears, the turtle lands softly beside Orin.'],
  visuais:['Orin finds the turtle in tall grass','Orin runs up a green hill with the turtle','Orin and the turtle sit together on a hill']}
const rota='app/api/generate-video-cinematic/route.ts', mod='lib/cinematic/fichaBicho0101.ts'
function versao(sha,arquivos=[rota,'lib/cinematic/juizDaFolha2411.ts','lib/cinematic/desenhoFichaRota0312.ts']){
  const fontes=new Map(arquivos.map(f=>[f,execFileSync('git',['show',sha+':'+f],{encoding:'utf8',maxBuffer:5e6}).replaceAll('\r','')]))
  if(sha==='ce54c554e')return comReciboGemini0201(fontes)
  return (f,t)=>fontes.get(f)??t
}
const base=versao('9a6324f11')
const desligado=(f,t)=>f===mod?t.replace("= 'internal'","= 'off'"):t
const {conferirBicho0101,fotoDeBicho0101}=load(mod)
const janela=lf(rota).split('const curtoBicho0101 = ')[1].split('\n    if (curtoBicho0101')[0]
const elegivel=(troca={})=>{
  const args={episodioPago2612:null,castParent:null,serie0101:{},desenhoPermitido0101:()=>true,personagemElenco:{elenco:[]},fotoDeBicho0101,kling4TrialCandidate:true,duration:15,aspectRequested:'9:16',
    falantes2412:false,faladoPedido2511:false,falaExigida2412:false,desenhoInfantil:{ativo:false},
    romanceAdulto:{ativo:false},estrelaAtiva:false,qualidadeHerdada:null,herancaPersonagem0612:null,
    customLead:null,castRequest:null,privatePair:false,body:{},ensaioPersonagemFixo:false,bancoProvaStills:false,
    casaExata0212:false,fotoComFichaLigada2612:()=>true,...troca}
  return new Function(...Object.keys(args),'return '+janela)(...Object.values(args))
}
assert.ok(elegivel())
for(const troca of [{duration:30},{episodioPago2612:{}},{castParent:{}},{serie0101:{series_parent_video_id:'a'}},{serie0101:{series_text_parent:'b'}},
    {desenhoPermitido0101:()=>false},{kling4TrialCandidate:false},{aspectRequested:'16:9'},{falantes2412:true},
    {faladoPedido2511:true},{falaExigida2412:true},{desenhoInfantil:{ativo:true}},{romanceAdulto:{ativo:true}},
    {estrelaAtiva:true},{qualidadeHerdada:{}},{herancaPersonagem0612:{}},{customLead:{}},{castRequest:{}},
    {privatePair:true},{body:{characterId:'a'}},{ensaioPersonagemFixo:true},{bancoProvaStills:true},
    ...['curto','folha'].map(x=>({fotoComFichaLigada2612:k=>k!==x}))])assert.ok(!elegivel(troca))
const juiz=load('lib/cinematic/juizDaFolha2411.ts')
const traco=(trait,category,visible='yes',appearance='yes')=>({trait,category,visible,appearance})
const valida={medium:'photo_or_realistic_render',characters:1,traits:[traco('brown','color'),traco('white patch','feature')],who:B('dog')}
const ficha={nome:'The brown dog',nucleo:'dog',canonica:'The brown dog with a white patch',tipo:'animal',origem:'autor',protagonista:true}
for(const casa of [true,false]){
  assert.equal(fotoDeBicho0101(casa),casa)
  assert.equal(fotoDeBicho0101(casa,'public'),true)
  assert.equal(fotoDeBicho0101(casa,'off'),false)
}
for(const ruim of [{who:B('cat')},{characters:2},{characters:0},{medium:'cartoon_2d'},{medium:'cartoon_3d'},
    {traits:[traco('brown','color','no')]},{traits:[traco('white patch','feature','no')]}]){
  for(const corrigir of [false,true]){
    let n=0
    const c=await conferirBicho0101(ficha,'https://img/a',true,'photorealistic','off',async()=>'https://img/b',async texto=>{
      assert.equal(texto,ficha.canonica)
      const x={...valida,...(++n===2 && corrigir?{}:ruim)}
      return {leitura:{...juiz.lerLeituraDaFolha(JSON.stringify(x)),quem:{ser:x.who.kind}},custoUsd:0}
    })
    assert.equal(n,2)
    assert.equal(c.serve,corrigir)
    assert.equal(c.tirar,!corrigir)
    if(corrigir)assert.equal(c.url,'https://img/b')
  }
}
const inocentes=[
  ['The brown fox carrying a red rose',[traco('brown','color')]],
  ['The brown dog beside a blue gate',[traco('blue gate','color','no','no')]],
  ['The brown dog with a red rose',[traco('red rose','feature','no','no')]],
  ['The brown dog with a white patch',[]],
  ['The black dog under a golden arch',[traco('golden','color','no','unclear')]],
  ['The dog with a scar',[traco('scar','feature','unclear')]],
  ['The white dog in a garden',[traco('white','color','unclear')]],
  ['The dog guarding the silver palace',[traco('guarding','role','no')]],
  ['The dog crossing a green field',[traco('green','color','no','no')]],
  ['The brown fox near a striped tent',[traco('striped','feature','unclear')]],
  ['The brown dog at the door',[traco('blue collar','clothing','no')]],
]
const erradas=[
  ['The brown dog',[traco('brown','color','no'),traco('black','color')]],
  ['The dog with a white patch',[traco('white patch','feature','no')]],
  ['The dog with a blue collar',[traco('blue collar','clothing','no')]],
  ['The spotted dog',[traco('spotted','feature','no')]],
  ['The black fox beside a blue gate',[traco('black','color','no')]],
  ['The fox with a scar carrying a rose',[traco('scar','feature','no')]],
]
for(const [casos,serve] of [[inocentes,true],[erradas,false]])for(const [canonica,traits] of casos){
  const nucleo=canonica.includes('fox')?'fox':'dog'
  let leituras=0,refeitas=0
  const c=await conferirBicho0101({...ficha,canonica,nucleo,nome:'The '+nucleo},'https://img/a',true,'photorealistic','off',
    async()=>{refeitas++;return 'https://img/b'},async texto=>{
      leituras++
      assert.equal(texto,canonica)
      const leitura=juiz.lerLeituraDaFolha(JSON.stringify({...valida,traits,who:B(nucleo)}))
      return {leitura:{...leitura,quem:{ser:nucleo}},custoUsd:0}
    })
  assert.deepEqual([c.serve,c.tirar,leituras,refeitas,c.relato.tracos],
    serve?[true,false,1,0,'ok']:[false,true,2,1,'traco'],canonica)
}
console.log('OK espécie, contagem, meio, segunda leitura e marcas',inocentes.length,erradas.length)
const data=Date, instante=Date.now(), uuid=crypto.randomUUID, executar=vm.runInNewContext
async function rodar(h,{email=fora,look='animated3d',source,aberto=false,ruim=false,corpo={},atrasar=false}={}){
  const leituras=[],ordem=[]
  let seq=0, refacoes=0
  globalThis.Date=class extends data{constructor(...a){super(...(a.length?a:[instante]))}static now(){return instante}}
  crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(++seq).padStart(12,'0')
  syncBuiltinESMExports()
  vm.runInNewContext=(code,ctx,opts)=>executar(code,{...ctx,Date,performance:{now:()=>0},Math:Object.assign(Object.create(Math),{random:()=>0.5})},opts)
  try{
    const x=await filmar(h,{email,source:aberto?source:semPedidos0101(source),corpo:{...(email===casa && {motor_0201:'gemini'}),duration:15,look,look_source:'create_film',dialogue_or_ask:false,dialogue_idea:null,...corpo},
      quebra:p=>{if(p.includes('Film visual medium:')&&!p.startsWith('Any person'))ordem.push('abertura');return false},
      le:n=>{
        ordem.push('folha')
        return {who:corpo.kids_cartoon?B('cat'):h.ator?{kind:'human',sex:h.ator.gender==='man'?'male':'female',age:h.faixa??'middle_aged'}:
          B(h===cao?'dog':n.includes('turtle')?'turtle':'dragon'),medium:look==='photoreal'?'photo':'3d_animation'}
      },
      olha:n=>/^cena-/.test(n) && (corpo.kids_cartoon || source===base && ruim===true && ++refacoes<=2)
        ? {subject_kind_ok:false,figures:[B('cat')],verdict:'FAIL',issues:['sujeito'],score:10} :
        {medium:look==='photoreal'?'photo':'3d_animation',figures:corpo.kids_cartoon?[B('fox')]:h.ator?[{kind:'human',sex:h.ator.gender==='man'?'male':'female',age:h.faixa??'middle_aged'}]:h===cao?[B('dog')]:[B('dragon'),B('turtle')]},
      diz:(t,p)=>{
        if(p.response_format?.json_schema?.name==='abertura_3112')return JSON.stringify(h.ator??{main:'The brown dog',kind:'animal',gender:'unknown'})
        if(t.includes('You describe a character reference image so that'))ordem.push('ancora')
        if(atrasar && /inspect ONE still/.test(t) && t.includes('/base-')){
          ordem.push('critico')
          return new Promise(ok=>setTimeout(()=>{ordem.push('fim');ok(JSON.stringify({...VIU({medium:'3d_animation',figures:[B('dragon'),B('turtle')]}),subject_kind_ok:true}))},300))
        }
        if(t.includes('You describe one character reference image')){
          ordem.push('juiz')
          leituras.push([p.messages[1].content[0].text,p.messages[1].content[1].image_url.url])
          if(ruim==='juiz'&&leituras.length===1)return JSON.stringify({...valida,characters:2,medium:'cartoon_3d'})
          return ruim==='sem'?'?':JSON.stringify({...valida,...(h.ator&&{who:{kind:'human',sex:'male',age:'middle_aged'}}),medium:look==='photoreal'&&!ruim?'photo_or_realistic_render':'cartoon_3d'})
        }
      }})
    const motor=x.r.pedidos.filter(p=>p.url.includes('gemini-omni'))
    assert.ok(motor.length)
    return {...x,leiturasJuiz:leituras,ordem,motor}
  }finally{globalThis.Date=data;crypto.randomUUID=uuid;syncBuiltinESMExports();vm.runInNewContext=executar}
}
const real={look:'photoreal'}
const igual=(a,b)=>{
  const x=JSON.stringify(a),y=JSON.stringify(b)
  let i=0
  while(i<x.length&&x[i]===y[i])i++
  if(i!==x.length||i!==y.length)assert.fail('byte '+i+' '+x.slice(i-30,i+80)+' / '+y.slice(i-30,i+80))
  return Buffer.byteLength(x)
}
const recibo=({r})=>[r.mundo.registro.filter(x=>!['log','aviso','erro'].includes(x.tipo)),r.status,r.json,r.tabelas.events,r.credito,r.saldo]
// Relógio virtual das imagens. A câmera e as novas tentativas têm durações próprias.
const {valorFotos3112}=createOfflineLoader({mocks:{'@/lib/serverEvents':{}}})('lib/cinematic/custoFotos3112.ts')
function relogio(x,{par=false}={}){
  const flux=4, ler=2.5, nano=20, plano=7, bases=26
  const pronta=bases-flux
  const folhas=x.de('folha').length, cenas=x.de('cena').length
  const paralelo=x.ordem.includes('fim')&&x.ordem.indexOf('ancora')>=0&&x.ordem.indexOf('ancora')<x.ordem.indexOf('fim')
  const fimPlano=Math.max(pronta,pronta-plano+flux)
  const conferencias=x.leituras.filter(([tipo])=>tipo==='folha').length
  const repetidas=Math.max(0,conferencias-(par?2:1))+Math.max(0,x.leiturasJuiz.length-(par?2:1))
  const folha=folhas-repetidas>(par?2:1)?bases:fimPlano
  const leitura=folha+ler+(conferencias>(par?2:1)?flux+ler:0)
  const lote=x.de('base').length?(x.ev.folhas_sem_leitura?leitura+flux:bases)+ler:0
  const juiz=x.leiturasJuiz.length&&x.leituras.some(x=>x[0]==='folha')
    ? (paralelo?leitura:lote+ler)+(x.leiturasJuiz.length>(par?2:1)?flux+ler:0) : leitura
  const ancoras=x.ordem.includes('ancora')?(paralelo?folha:juiz)+ler:0
  const inicio=Math.max(ancoras,leitura,juiz,par?bases:lote)
  const fim=inicio+(cenas?nano+ler:0)+(x.ev.critico.some(c=>c.regerou)?nano+ler:0)+
    (x.de('base').length>3 && cenas?flux+ler:0)
  return {folhas,leitura,lote,juiz,inicio,fim,mil:valorFotos3112(folhas+x.de('base').length,cenas)}
}
// A cena do roteirista já chega inteira dos dois lados: a comparação isola a ficha.
// Inclui no recibo histórico o evento de escolha esperado para cada pedido.
// O banco simulado consome um UUID por inserção, mesmo com id explícito.
const historica=versao('ce54c554e')
const main=(f,t)=>{
  const s=historica(f,t)
  if(f!==rota)return s
  const ponto='    let despachoFalaLongaAssinante0712:'
  assert.equal(s.split(ponto).length,2)
  return s.replace(ponto,`    if (duration === 15) {
      const motivo = body.kids_cartoon ? 'infantil' : body.series_parent_video_id || body.series_text_parent ? 'serie' :
        prompt.includes('7-year-old') ? 'menor' : 'padrao'
      void import('@/lib/cinematic/registroMotor0201').then(m => m.semMuse0201({db:cinematicAdmin,userId:user.id,generationId},motivo))
    }
`+ponto)
}
const personagem=(main,faixa)=>({...cao,ator:{main,kind:'human',gender:'woman'},faixa,
  ideia:main+' looking for a rose',falas:cao.falas.map(t=>t.replace('The brown dog',main).replace('the dog','she').replace('The dog','She')),
  visuais:cao.visuais.map(t=>t.replace('The brown dog',main).replace('The same dog','The same woman').replace('The dog','The woman'))})
const mara={...personagem('Mara, a 35-year-old woman'),ideia:'Mara is a 35-year-old woman with brown hair wearing a green coat.',
  elenco:{protagonist:PESSOA('Mara',{age_text:'35-year-old',gender_if_stated:'female',appearance_from_text:'brown hair',appearance_en:'brown hair'}),supporting:[]},
  visuais:['Mara picks a flower','Mara looks at the door','Mara hands over the flower']}
const adulto={...mara,ideia:mara.ideia.replace('35-year-old ',''),falas:mara.falas.map(t=>t.replace('35-year-old ','')),
  elenco:{protagonist:{...mara.elenco.protagonist,age_text:null},supporting:[]}}
const lumi={...cao,ideia:'Lumi the fox looks for a rose.',falas:cao.falas.map(t=>t.replace(/(?:The brown|[Tt]he) dog/,'Lumi')),
  visuais:mara.visuais.map(t=>t.replace('Mara','Lumi'))}
// FLUX, Nano, leituras de imagens, leituras do juiz em série.
const esperadas={
  mara35_happy:[[4,0,5,1],[1,0,1,0]],
  mara35_juizReject1x:[[5,3,9,2],[1,0,1,0]],
  adult3d:[[5,3,9,2],[4,1,5,0]],
  kidsLumi:[[9,6,16,2],[5,0,5,0]],
}
const medidas=x=>[x.de('folha').length+x.de('base').length,x.de('cena').length,x.leituras.length+x.leiturasJuiz.length+x.ordem.filter(i=>i==='ancora').length,x.leiturasJuiz.length]
if(grupos.includes(parte)){
  for(const [grupo,caso,h,op] of [
    ['mara','mara35_happy',mara,{}],['mara','mara35_juizReject1x',mara,{ruim:'juiz'}],
    ['adultoKids','adult3d',adulto,{ruim:'juiz'}],
    ['adultoKids','adultoNaTelaInfantil',adulto,{corpo:{kids_cartoon:'lumi'},ruim:'juiz'}],
    ['adultoKids','kidsLumi',lumi,{corpo:{kids_cartoon:'lumi'},ruim:'juiz'}],
    ['episodios','child3d',personagem('The 7-year-old girl','child'),{}],
    ['episodios','serieVideo',mara,{corpo:{series_parent_video_id:'10000000-0000-4000-8000-000000000001'}}],
    ['episodios','serieTexto',mara,{corpo:{series_text_parent:'10000000-0000-4000-8000-000000000002'}}],
  ]){
    if(grupo!==parte)continue
    const x=await rodar(h,op),y=await rodar(h,{...op,source:main})
    if(grupo==='adultoKids'){
      const aberto=await rodar(h,{...op,aberto:true})
      const leituras=aberto.r.mundo.registro.filter(e=>e.tipo==='ia'&&e.corpo.response_format?.json_schema?.name==='estilo_0101')
      assert.equal(leituras.length,op.corpo?.kids_cartoon?0:1)
      if(op.corpo?.kids_cartoon)igual(recibo(aberto),recibo(x))
      else igual([aberto.r.pedidos,aberto.r.credito,aberto.r.saldo],[x.r.pedidos,x.r.credito,x.r.saldo])
    }
    if(esperadas[caso]){
      const z=await rodar(h,{...op,source:base})
      const par=[z,x].map(v=>[...medidas(v),relogio(v).fim,relogio(v).mil])
      console.log(caso,JSON.stringify(par))
      assert.deepEqual([medidas(z),medidas(x)],esperadas[caso],caso)
    }
    assert.equal(x.leiturasJuiz.length,0)
    if(caso.startsWith('mara35')){
      assert.deepEqual(medidas(y),[4,1,5,0])
      assert.deepEqual(x.video[0].imagens,x.de('folha'))
      assert.equal(x.ev.folhas_lidas,1)
      assert.match(x.video[0].prompt,/Keep the exact character design of the person in the first reference image/)
      assert.doesNotMatch(x.video[0].prompt,/@Image1|<IMAGE_REF_0>/)
      assert.equal(x.de('cena').length,0)
    }else console.log(caso,'igual',igual(recibo(x),recibo(y)))
  }
}
if(parte==='heranca'){
  const corpo={series_text_parent:'10000000-0000-4000-8000-000000000003'}
  const herdada={fichas:[{nome:'Mara',nucleo:'Mara',tipo:'humano',protagonista:true,origem:'autor',genero:'woman',
    canonica:'Mara, a 35-year-old woman with brown hair'}],referencias:[{nome:'Mara',url:'https://fal.media/herdada.png'}],
    temFotoReferencia:true,style:null,characterSheet:null,origemVideoId:corpo.series_text_parent,sourceGenerationId:'anterior'}
  const episodio=source=>rodar(mara,{corpo,source:(f,t)=>f==='lib/cinematic/episodeCast.ts'
    ? 'export async function readEpisodeCast(){ return '+JSON.stringify(herdada)+' }' : source(f,t)})
  const x=await episodio((f,t)=>t),y=await episodio(main)
  console.log('herança',x.refs,igual(recibo(x),recibo(y)),'bytes')
  assert.deepEqual(x.refs,[['Mara','herdada']])
}
if(parte==='cliente'){
  for(const [h,op] of [[cao,real],[CURTA,real],[NADIA,{...real,corpo:{duration:30}}]]){
    const x=await rodar(h,op),y=await rodar(h,{...op,source:main})
    console.log('OK cliente',igual(recibo(x),recibo(y)),'bytes')
  }
}
if(parte==='dupla'){
  const y=await rodar(dupla,{source:base,atrasar:true}),x=await rodar(dupla,{atrasar:true})
  console.log('dupla',y.ordem,x.ordem,x.de('cena'),x.video[0].imagens)
  assert.deepEqual(x.de('cena'),['cena-1-1'])
  assert.deepEqual(x.video[0].imagens,['cena-1-1'])
  assert.ok(x.ordem.includes('fim')&&x.ordem.includes('abertura')&&x.ordem.indexOf('abertura')<x.ordem.indexOf('fim'))
  assert.ok(y.ordem.indexOf('fim')<y.ordem.indexOf('abertura'))
  assert.ok(x.ordem.includes('ancora')&&x.ordem.indexOf('ancora')<x.ordem.indexOf('fim')&&y.ordem.indexOf('juiz')>y.ordem.indexOf('fim'))
  assert.equal(x.leiturasJuiz.length,0)
  assert.equal(x.leituras.filter(([tipo])=>tipo==='folha').length,2)
  assert.equal(y.leiturasJuiz.length,2)
  const abertura=z=>z.pedidos.filter(p=>p.imagens.length).map(p=>[p.prompt,p.imagens.map(nome=>z.pedidos.find(q=>q.nome===nome).prompt)])
  igual(abertura(x),abertura(y))
  const novo=relogio(x,{par:true}), antigo=relogio(y,{par:true})
  console.log('Tempos dupla',JSON.stringify([antigo,novo]))
  assert.ok(novo.fim<=50 && antigo.fim>50)
  assert.deepEqual([antigo.folhas,novo.folhas,antigo.mil-novo.mil],[3,2,15])
  console.log('OK motor da dupla',igual(x.motor,y.motor),'bytes')
}
if(parte==='unico'){
  for(const op of [{...real,email:casa},{}]){
    const x=await rodar(cao,op),y=await rodar(cao,{...op,source:base,ruim:!!op.email})
    console.log('Tempos único',JSON.stringify([relogio(y),relogio(x)]))
    assert.equal(x.ev.folhas_lidas,1)
    assert.equal(x.pedidos.length,1)
    assert.deepEqual(x.video[0].imagens,[x.pedidos[0].nome])
    assert.equal(x.leiturasJuiz.length,1)
    assert.match(x.leiturasJuiz[0][0],/The brown dog/)
    if(op.email){
      assert.equal(y.ev.folhas_lidas,0)
      console.log('Imagens e adicional',y.de('cena'),y.ev.extra_usd,x.ev.extra_usd)
      assert.equal(y.ev.critico.filter(c=>c.regerou).length,2)
      assert.equal(y.de('cena').length,5)
      assert.deepEqual(y.video[0].imagens,y.de('folha').slice(-1))
      assert.match(x.pedidos[0].prompt,/Studio photograph of one real living dog.*Full body visible.*plain.*background.*no illustration/)
    }else{
      assert.equal(y.de('base').length,3)
      assert.equal(relogio(y).fim-relogio(x).fim,6.5)
      assert.equal(relogio(y).mil-relogio(x).mil,60)
      assert.equal(y.de('folha').length,2)
      assert.match(x.pedidos[0].prompt,/Character reference sheet/)
      assert.equal(x.pedidos[0].prompt,y.pedidos.filter(p=>p.nome.startsWith('folha')).at(-1).prompt)
    }
  }
  for(const extra of [{ruim:true},{ruim:'sem'},{source:desligado}]){
    const x=await rodar(cao,{...real,email:casa,...extra})
    assert.equal(x.de('base').length,3)
    assert.ok(!x.video[0].imagens.some(n=>n.startsWith('folha')))
    if(extra.ruim===true)assert.equal(x.leiturasJuiz.length,2)
  }
}

if(parte==='sem'){
  const anterior=versao('8701dcdb5',[rota,mod,'lib/cinematic/juizDaFolha2411.ts','lib/cinematic/desenhoFichaRota0312.ts'])
  const y=await rodar(cao,{ruim:'sem',source:anterior})
  const x=await rodar(cao,{ruim:'sem'})
  const contagem=z=>[z.de('folha').length,z.de('base').length,z.de('cena').length,z.ev.folhas_sem_leitura]
  assert.deepEqual(contagem(y),[1,3,3,1])
  assert.deepEqual(contagem(x),[1,3,0,1])
  assert.deepEqual(x.video[0].imagens,[x.de('base')[0]])
  assert.equal(x.ev.folhas,0)
  assert.equal(x.refs.length,0)
  assert.equal(relogio(y).mil-relogio(x).mil,450)
  console.log('Sem leitura',JSON.stringify([relogio(y),relogio(x)]))
}
if(parte==='adulto'){
  const ator={main:'The 44-year-old baker',kind:'human',gender:'man'}
  const pessoa={...cao,ator,ideia:'A baker looking for a rose',falas:cao.falas.map(t=>t.replace('brown dog','baker').replace('dog','baker')),
    visuais:cao.visuais.map(t=>t.replace('The brown dog',ator.main).replace('dog','baker'))}
  const x=await rodar(pessoa)
  console.log('adulto',x.de('folha'),x.video[0].imagens,x.de('base'),x.de('cena'))
  assert.equal(x.pedidos.length,1)
  assert.deepEqual(x.video[0].imagens,x.de('folha'))
}


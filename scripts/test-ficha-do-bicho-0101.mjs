import crypto from 'node:crypto'
import {syncBuiltinESMExports} from 'node:module'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { filmar,B,VIU,PESSOA,CURTA,NADIA,lf } from './test-support/filme-com-ficha-2712.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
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
const antes=new Map([rota,'lib/cinematic/juizDaFolha2411.ts','lib/cinematic/desenhoFichaRota0312.ts'].map(f=>
  [f,execFileSync('git',['show','9a6324f11:'+f],{encoding:'utf8',maxBuffer:5e6}).replaceAll('\r','')]))
const base=(f,t)=>antes.get(f)??t
const desligado=(f,t)=>f===mod?t.replace("= 'internal'","= 'off'"):t
const {conferirBicho0101,fotoDeBicho0101}=load(mod)
const janela=lf(rota).split('const curtoBicho0101 = ')[1].split('\n    if (curtoBicho0101')[0]
const elegivel=(troca={})=>{
  const args={fotoDeBicho0101,kling4TrialCandidate:true,duration:15,aspectRequested:'9:16',
    falantes2412:false,faladoPedido2511:false,falaExigida2412:false,desenhoInfantil:{ativo:false},
    romanceAdulto:{ativo:false},estrelaAtiva:false,qualidadeHerdada:null,herancaPersonagem0612:null,
    customLead:null,castRequest:null,privatePair:false,body:{},ensaioPersonagemFixo:false,bancoProvaStills:false,
    casaExata0212:false,fotoComFichaLigada2612:()=>true,...troca}
  return new Function(...Object.keys(args),'return '+janela)(...Object.values(args))
}
assert.ok(elegivel())
for(const troca of [{duration:30},{kling4TrialCandidate:false},{aspectRequested:'16:9'},{falantes2412:true},
    {faladoPedido2511:true},{falaExigida2412:true},{desenhoInfantil:{ativo:true}},{romanceAdulto:{ativo:true}},
    {estrelaAtiva:true},{qualidadeHerdada:{}},{herancaPersonagem0612:{}},{customLead:{}},{castRequest:{}},
    {privatePair:true},{body:{characterId:'a'}},{ensaioPersonagemFixo:true},{bancoProvaStills:true},
    ...['curto','folha'].map(x=>({fotoComFichaLigada2612:k=>k!==x}))])assert.ok(!elegivel(troca))
const juiz=load('lib/cinematic/juizDaFolha2411.ts')
const traco=(trait,category,visible='yes')=>({trait,category,visible,appearance:'yes'})
const valida={medium:'photo_or_realistic_render',characters:1,traits:[traco('brown','color'),traco('white patch','feature')],who:B('dog')}
const ficha={nome:'The brown dog',nucleo:'dog',canonica:'The brown dog with a white patch',tipo:'animal',origem:'autor',protagonista:true}
for(const casa of [true,false]){
  assert.equal(fotoDeBicho0101(casa),casa)
  assert.equal(fotoDeBicho0101(casa,'public'),true)
  assert.equal(fotoDeBicho0101(casa,'off'),false)
}
for(const ruim of [{who:B('cat')},{characters:2},{characters:0},{medium:'cartoon_2d'},{medium:'cartoon_3d'},
    {traits:[]},{traits:[traco('brown','color')]},{traits:[traco('white patch','feature')]},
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
console.log('OK espécie, contagem, cor, marca, meio e segunda leitura')
const data=Date, instante=Date.now(), uuid=crypto.randomUUID, executar=vm.runInNewContext
async function rodar(h,{email=fora,look='animated3d',source,ruim=false,corpo={},atrasar=false}={}){
  const leituras=[],ordem=[]
  let seq=0, refacoes=0
  globalThis.Date=class extends data{constructor(...a){super(...(a.length?a:[instante]))}static now(){return instante}}
  crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(++seq).padStart(12,'0')
  syncBuiltinESMExports()
  vm.runInNewContext=(code,ctx,opts)=>executar(code,{...ctx,Date,performance:{now:()=>0},Math:Object.assign(Object.create(Math),{random:()=>0.5})},opts)
  try{
    const x=await filmar(h,{email,source,corpo:{duration:15,look,look_source:'create_film',dialogue_or_ask:false,dialogue_idea:null,...corpo},
      quebra:p=>{if(p.includes('Film visual medium:')&&!p.startsWith('Any person'))ordem.push('abertura');return false},
      le:n=>({who:B(h===cao?'dog':n.includes('turtle')?'turtle':'dragon'),medium:look==='photoreal'?'photo':'3d_animation'}),
      olha:n=>source===base && ruim && /^cena-/.test(n) && ++refacoes<=2
        ? {subject_kind_ok:false,figures:[B('cat')],verdict:'FAIL',issues:['sujeito'],score:10} :
        {medium:look==='photoreal'?'photo':'3d_animation',figures:h===cao?[B('dog')]:[B('dragon'),B('turtle')]},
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
  const paralelo=x.ordem.indexOf('juiz')<x.ordem.indexOf('fim')
  const fimPlano=Math.max(pronta,pronta-plano+flux)
  const folha=folhas>(par?2:1)?bases:fimPlano
  const leitura=folha+ler
  const lote=x.de('base').length?bases+ler:0
  const juiz=x.leiturasJuiz.length&&x.leituras.some(x=>x[0]==='folha')
    ? (paralelo?leitura:lote+ler)+(x.leiturasJuiz.length>(par?2:1)?flux+ler:0) : leitura
  const ancoras=x.ordem.includes('ancora')?(paralelo?folha:juiz)+ler:0
  const inicio=Math.max(ancoras,par?Math.max(bases,juiz,leitura):Math.max(lote,juiz))
  const fim=inicio+(cenas?nano+ler:0)+(x.ev.critico.some(c=>c.regerou)?nano+ler:0)
  return {folhas,leitura,lote,juiz,inicio,fim,mil:valorFotos3112(folhas+x.de('base').length,cenas)}
}
const parte=process.argv[2]
if(!parte||parte==='cliente'){
  for(const [h,op] of [[cao,real],[CURTA,real],[NADIA,{...real,corpo:{duration:30}}]]){
    const x=await rodar(h,op),y=await rodar(h,{...op,source:base})
    console.log('OK cliente',igual(recibo(x),recibo(y)),'bytes')
  }
}
if(!parte||parte==='dupla'){
  const y=await rodar(dupla,{source:base,atrasar:true}),x=await rodar(dupla,{atrasar:true})
  console.log('dupla',y.ordem,x.ordem,x.de('cena'),x.video[0].imagens)
  assert.deepEqual(x.de('cena'),['cena-1-1'])
  assert.deepEqual(x.video[0].imagens,['cena-1-1'])
  assert.ok(x.ordem.includes('fim')&&x.ordem.includes('abertura')&&x.ordem.indexOf('abertura')<x.ordem.indexOf('fim'))
  assert.ok(y.ordem.indexOf('fim')<y.ordem.indexOf('abertura'))
  assert.ok(x.ordem.indexOf('juiz')<x.ordem.indexOf('fim')&&y.ordem.indexOf('juiz')>y.ordem.indexOf('fim'))
  assert.equal(x.leiturasJuiz.length,2)
  assert.equal(y.leiturasJuiz.length,2)
  const abertura=z=>z.pedidos.filter(p=>p.imagens.length).map(p=>[p.prompt,p.imagens.map(nome=>z.pedidos.find(q=>q.nome===nome).prompt)])
  igual(abertura(x),abertura(y))
  const novo=relogio(x,{par:true}), antigo=relogio(y,{par:true})
  console.log('Tempos dupla',JSON.stringify([antigo,novo]))
  assert.ok(novo.fim<=50 && antigo.fim>50)
  assert.deepEqual([antigo.folhas,novo.folhas,antigo.mil-novo.mil],[3,2,15])
  console.log('OK motor da dupla',igual(x.motor,y.motor),'bytes')
}
if(!parte||parte==='unico'){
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

if(!parte||parte==='adulto'){
  const ator={main:'The 44-year-old baker',kind:'human',gender:'man'}
  const pessoa={...cao,ator,ideia:'A baker looking for a rose',falas:cao.falas.map(t=>t.replace('brown dog','baker').replace('dog','baker')),
    visuais:cao.visuais.map(t=>t.replace('The brown dog',ator.main).replace('dog','baker'))}
  const x=await rodar(pessoa)
  console.log('adulto',x.de('folha'),x.video[0].imagens,x.de('base'),x.de('cena'))
  assert.equal(x.pedidos.length,1)
  assert.deepEqual(x.video[0].imagens,x.de('folha'))
}


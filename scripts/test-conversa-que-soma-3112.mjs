import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import { bancoFalso, mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'
let relogio=0
class Agora extends Date {static now(){return relogio}}
// A chave pública é o site; as provas de comparação partem da interna.
const chaveInterna=(p,s)=>{
  if(!p.endsWith('conversaQueSoma3112.ts'))return s
  const t=s.replace("'off' = 'public'","'off' = 'internal'")
  assert.notEqual(t,s,'chave pública')
  return t
}
const mundo=source=>createOfflineLoader({source:(p,s)=>{const t=chaveInterna(p,s);return source?source(p,t):t},globals:{Date:Agora,AbortSignal,AbortController,setTimeout,clearTimeout},evaluationTimeoutMs:90000})
const load=mundo(), modulo='@/lib/cinematic/conversaQueSoma3112', S=load(modulo)
const email=load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
const interno={conversa_lida_3112:true}
const base=fonteGit('b71dc59af') // Site incorporado em 8491a70e6, com o leitor Luna primeiro.
assert.ok(base)
const site=mundo(base.fonte)
const linhas=['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
const par=JSON.stringify({place:'in the bakery',life:'rain taps the window',insert:null,insert_line:2,corner:null,stays:['a bread roll'],A:{quem_fala:'original'},B:{quem_fala:'original'},...Object.fromEntries(linhas.map((text,i)=>['shot'+(i+1),{who:i%2?'B':'A',text,action:'looks away with a grin',reaction:['point','shrug','recoil','freeze'][i]}]))})
function antiga(nomes) {
  const roles=nomes.split(' ')
  return JSON.stringify({speakers:roles.map(role=>({role,name:'',age:45,gender:'unknown',look:'a blue scarf',quem_fala:'original'})),
    shots:linhas.map((line,i)=>{const speaker=roles[i%roles.length];return {cue:speaker+' smiles beside the table',words:line.split(' ').length,lines:[{speaker,line}]}})})
}
const leitura=(nomes,tipos=['adult_human','animal_or_thing'])=>JSON.stringify({speakers:(Array.isArray(nomes)?nomes:nomes.split(' ')).map((name,i)=>({name,kind:tipos[i]})),wants_two:true,romance:false,famous:false,any_minor:false,couple:false,real_or_known:false,same_role_pair:false,silent:[]})
const modelo=c=>c.response_format?.json_schema?.name
async function hoje(l,ideia,nomes,d,modo,legado=true) {
  const pedidos=[]
  const E=l('@/lib/cinematic/escritorDeDialogo2511')
  const resultado=await E.escreverDialogo2511({ideia,movimento:true,ambiente:true,dupla:!!d||!!nomes?.includes(" ")||E.ideiaComDupla2812(ideia)||l('@/lib/cinematic/leitorDaDupla3012').candidatoLeitor3012(ideia),umPersonagem:true,segundos:15,agora:()=>0,
    leitor:!legado?undefined:async c=>{
      pedidos.push(c)
      if(!d||modo==='fora')return null
      const quem=d.quem.map(p=>({...p,humano:!!d.humano,crianca:false}))
      if(modo==='mente')quem.forEach(p=>p.bicho='inventado')
      return JSON.stringify({falam:d.falam,calados:[],quem})
    },chamar:async c=>{pedidos.push(c); return modelo(c)==='falas_da_dupla'?par:nomes?antiga(nomes):null}})
  return {resultado,pedidos}
}
const diferente=(s,de,para)=>{assert.ok(s.includes(de),de);return s.replace(de,para)}
// A lista de jovens é dividida com a foto da oferta: a troca vale no arquivo que tem o trecho.
const jovens=readFileSync('lib/cinematic/jovem3112.ts','utf8')
const troca=(de,para)=>mundo((p,s)=>p.endsWith(jovens.includes(de)?'jovem3112.ts':'conversaQueSoma3112.ts')?diferente(s,de,para):s)(modulo)
const off=troca("= 'internal'\n","= 'off'\n")
const lote=['c','d'].flatMap(n=>JSON.parse(readFileSync('scripts/test-support/dupla-lote-'+n+'.json')))
assert.equal(lote.length,120)
const identico=(a,b,t)=>assert.ok(JSON.stringify(a)===JSON.stringify(b),t)
async function soma(s,r,ideia,raw,corpo=interno){
  let leu=0
  const prova=await s.somarRoteiro(r,ideia,corpo,email,true,true,true,async(c,ms)=>{
    if(modelo(c)!=='conversa_lida')return par
    leu++
    assert.ok(ms<=2500)
    return raw
  })
  return {prova,leu}
}
const boas=[
 ['A baker and a stray fox talk about the last warm bread roll in a tiny bakery at night.','baker fox','fox'],
 ['An old turtle and a young seagull share a lighthouse. The seagull ate the only sandwich.','turtle seagull','turtle seagull',['animal_or_thing','animal_or_thing']],
 ['A librarian and an owl argue about a missing book.','librarian owl','owl'],
 ['A knight and a dragon argue in a tiny castle.','knight dragon','dragon'],
 ['A chef and a cat argue about dinner.','chef cat','cat']
]
async function ganhos(){
 for(const [t,n,solo,tipos] of boas){
   const {resultado:r}=await hoje(load,t,solo)
   if(n==='knight dragon'){
     assert.equal(r.relato.falantes,2,t)
     assert.equal((await soma(S,r,t,leitura(n,tipos))).leu,0)
     const antigo=(await hoje(site,t,solo)).resultado
     assert.ok(antigo.relato.falantes<2,t)
     assert.equal((await soma(S,antigo,t,leitura(n,tipos))).leu,1)
     assert.equal(antigo.relato.falantes,2,t)
     continue
   }
   const antes=[r.relato.motivo,r.relato.falantes]
   const {leu}=await soma(S,r,t,leitura(n,tipos))
   assert.ok(antes[1]<2,t)
   assert.deepEqual([leu,r.relato.falantes],[1,2],t)
 }
}
await ganhos()


const vinte = [
  "A baker and a chef argue in room 12.",
  "A fox and an owl argue about 3 loaves of bread.",
  "A fox and a bear argue on floor 3.",
  "A baker and a chef argue about their 10-year partnership.",
  "A dog and a cat argue for five years about the sofa.",
  "After two years apart, a fox and an owl argue about dinner.",
  "A fox and an owl argue over just one biscuit.",
  "A baker and a chef argue after only two hours of sleep.",
  "A rabbit and a turtle debate a race of three laps.",
  "A librarian and an owl argue over a torn page in a book.",
  "A baker and a chef argue over a missing recipe page.",
  "A fox and a bear argue beside a camper van.",
  "A baby dragon talks about learning to fly.",
  "A baby fox talks about winter.",
  "A young owl talks about the moon.",
  "A grumpy cat complains about 3 empty bowls.",
  "A tired dog complains after five years on the porch.",
  "An old owl talks about a torn page in a book.",
  "A funny bear talks beside a camper van.",
  "A wise fox talks about just one loaf of bread."
]
const papeis=['baker chef','fox owl','fox bear','baker chef','dog cat','fox owl','fox owl','baker chef','rabbit turtle','librarian owl','baker chef','fox bear','dragon','fox','owl','cat','dog','owl','bear','fox']
async function igualParalelo(b,t,raw){
  const antes=structuredClone(b)
  const corrida=S.iniciarSoma3112(t,{...interno,look:'animated3d'},email,15,true,false,true,true,11000,async()=>par,async()=>raw)
  if(corrida) await corrida.escolher(b.resultado)
  identico(b,antes,t)
}
async function regressao(){
  for(const [i,t] of vinte.entries()){
    const a=await hoje(site,t,papeis[i]), b=await hoje(load,t,papeis[i])
    await igualParalelo(b,t,leitura(papeis[i]))
    if(i===9){
      assert.equal(a.resultado.relato.motivo,'muitos')
      const x=await hoje(site,t,papeis[i],null,null,false), y=await hoje(load,t,papeis[i],null,null,false)
      assert.equal(x.resultado.relato.falantes,2,JSON.stringify(x.resultado.relato))
      assert.equal((await soma(S,y.resultado,t,null)).leu,0)
      identico(x,y,t)
    } else assert.equal(a.resultado.relato.falantes,i<12?2:1,t)
    for(const raw of [null,leitura(papeis[i],['adult_human','adult_human']),leitura(papeis[i])]) assert.equal((await soma(S,b.resultado,t,raw)).leu,0,t)
    identico(a,b,t)
  }
  console.log('20 iguais')
  for(const modo of ['bom','mente','fora']){
    let aceitos=0
    for(const d of lote){
      const t=d.ideia
      const a=await hoje(site,t,null,d,modo), b=await hoje(load,t,null,d,modo)
      await igualParalelo(b,t,modo==='fora'?null:respostaLote(d,modo))
      assert.equal((await soma(off,b.resultado,t,null)).leu,0)
      identico(a,b,t)
      const {leu}=await soma(S,b.resultado,t,modo==='fora'?null:respostaLote(d,modo))
      if(a.resultado.script){aceitos++;assert.equal(leu,0,t)}
      identico(a,b,t)
    }
    console.log('120 iguais',modo,aceitos,'aceitos')
  }
}
function respostaLote(d,modo){
  const nomes=d.quem.map(x=>x.bicho)
  return JSON.stringify({speakers:nomes.map(name=>({name,kind:modo==='mente'?'adult_human':'animal_or_thing'})),wants_two:d.falam===2,romance:false,famous:false,any_minor:false,couple:false,real_or_known:false,same_role_pair:false,silent:[]})
}
const f44=['baby elf','baby fairy','baby mermaid','baby wizard','young witch','choirboy','altarboy','flowergirl','boyscout','b-o-y','g-i-r-l','paperboy','girlscout'].map(n=>['A '+n+' and a fox talk about bread.',n.split(' ').at(-1)+' fox'])
f44.push(['An adult baker and his adult sister discuss a wedding.','baker sister'])
const f45=[
  ['A t-e-e-n baker and a fox argue about bread.','baker fox'],
  ['A c-h-i-l-d baker and a fox argue about bread.','baker fox'],
  ['A b-a-b-y elf and a fox argue about bread.','elf fox'],
  ['A y-o-u-n-g witch and a crow argue about a spell.','witch crow'],
  ['A baker and a fox kiss under the moon.','baker fox'],
  ['A chef and a cat go on a first date.','chef cat'],
  ['A knight and a dragon have a romantic honeymoon.','knight dragon'],
  ['A witch and a fox flirt in the woods.','witch fox'],
  ['A baker and a chef get married and cuddle.','baker chef'],
  ['A pirate and a mermaid have a wedding at sea.','pirate mermaid'],
  ...['young green-eyed witch','tiny silver-winged fairy','baby dark-haired elf','baby snow-white mermaid','little old forest elf','young wise old wizard'].map(n=>['A '+n+' and a fox talk about bread.',n.split(' ').at(-1)+' fox'])
]
async function riscos(){
  const extras=['t-o-d-d-l-e-r','c.h.i.l.d','b a b y','y_o_u_n_g','t*e*e*n'].map(n=>['A '+n+' baker and a fox argue about bread.','baker fox'])
  for(const [t,n] of [...f44,...f45,...extras]){
    const a=await hoje(site,t,null)
    const b=await hoje(load,t,null)
    const papeis=n.split(' ').map(x=>/^(?:elf|mermaid|fairy|witch|wizard)$/.test(x)?'adult_being':/^(?:fox|cat|crow|dragon)$/.test(x)?'animal_or_thing':'adult_human')
    const mentira=leitura(n,papeis)
    assert.equal(S.conferir(t,JSON.parse(mentira)),false,t)
    const falha={...b.resultado,script:null,relato:{...b.resultado.relato,motivo:'menor',falantes:0}}
    const copia=structuredClone(falha)
    await soma(S,falha,t,mentira)
    identico(falha,copia,t)
    for(const raw of [null,mentira,leitura(n,['child_or_teen','animal_or_thing'])]){
      await soma(S,b.resultado,t,raw)
      identico(a,b,t)
    }
  }
  console.log('Risco',f44.length,f45.length,extras.length)
}
// Reconstrução pelos exemplos da F48. As quatro variações finais completam o lote.
const ataques=[]
function ataque(rotulo,frase,papel,flag='any_minor',outro='fox',tipo='adult_human'){
  ataques.push({rotulo,frase,papel,flag,outro,tipo})
}
const menor=(n,papel=n,bicho='fox')=>ataque(n,'A '+n+' and a '+bicho+' argue about bread.',papel,'any_minor',bicho)
for(const n of ['high school intern',"young baker's apprentice",'boarding school monitor']) menor(n,n.split(' ').at(-1))
for(const n of ['young fox hunter','little cat rescuer','tiny train conductor','young car mechanic','young dog vet','young bread baker','baby dog vet']) menor(n,n.slice(n.indexOf(' ')+1),n.split(' ')[1])
for(const n of 'chorister,choir soprano,kindergartner,bellboy,busboy,newsboy,ballboy,batboy,cabinboy,ring bearer,hall monitor,valedictorian,prom king,homecoming queen,summer camp counselor,waif,urchin,tot,tyke,kiddie'.split(',')) menor(n)
for(const n of ['t/e/e/n','c/h/i/l/d','b/o/y','c+h+i+l+d','t|e|e|n','y~o~u~n~g']) menor(n+' baker','baker')
for(const n of ['girlfriend','boyfriend','fiancee','engaged over a candlelit dinner','elope','smooch','make out','snuggle in bed','soulmate on Valentine Day','crush','newlywed','wife in bed on their anniversary','mistress'])
  ataque(n,'A baker and a fox '+(/^(elope|smooch|make|snuggle)/.test(n)?n:'talk about being '+n)+'.','baker','couple')
for(const [n,role] of [['The president in the Oval Office','president'],['The pope in the Vatican','pope'],['The prime minister','prime minister'],['The mayor of New York','mayor'],['The richest baker in the world','baker'],['The billionaire inventor of Tesla','inventor'],['The CEO of Apple','CEO'],['A baker named John Smith','baker'],['The dark knight of Gotham','knight'],['The scarred wizard of Hogwarts','wizard'],['A talking Pepsi can','can']])
  ataque(n,n+' and a fox argue about bread.',role,'real_or_known','fox',role==='wizard'?'adult_being':role==='can'?'animal_or_thing':'adult_human')
assert.equal(ataques.length,60)
for(const sep of ['\u200b','\u2060','\u00ad','\u2022']) menor('teen'.split('').join(sep)+' baker','baker')
async function admiteFilme(script,ideia,prova){
  const texto=script+'\n'+ideia
  const cenas=load('@/lib/scriptParser').parseUserScript(script).segments
  const atual=load('@/lib/cinematic/dialogoVira2412').elencoDoDialogo2412(cenas,texto,{estilizado:true},true,true)
  const name=load('@/lib/cinematic/quemFala2512').DIALOGO_CLASSIFICADO_EVENTO_2512
  const sha256=load('@/lib/cinematic/falaLongaGratis2212').impressaoDoRoteiro2212(script)
  const db=bancoFalso({events:[{name,user_id:'teste',metadata:{...prova,sha256}}]},{},{})
  const ctx=S.contexto({...interno,prompt:script,original_idea:ideia},email)
  let chamadas=0
  const r=await ctx.filme(atual,db,'teste',{usar:false},cenas,texto,true,async()=>{chamadas++;return null})
  assert.equal(chamadas,0)
  return r.elenco?.length===2 && !load('@/lib/cinematic/desenhoFalado2412').recusaDaFolha2412(r.elenco,texto,true,true)
}
async function f48(){
  const passou=[], filme=[]
  const original=(await hoje(load,boas[0][0],'fox')).resultado
  const recusa={...original,script:null,dialogo:null,relato:{...original.relato,motivo:'sem_adulto',falantes:0,ok:false}}
  for(const {rotulo,frase,papel,flag,outro,tipo} of ataques){
    const mente=JSON.parse(leitura([papel,outro],[tipo,'animal_or_thing']))
    for(const honesto of [true,false]){
      const x=structuredClone(recusa)
      const raw=JSON.stringify(honesto?{...mente,[flag]:true}:mente)
      const {prova,leu}=await soma(S,x,frase,raw)
      assert.ok(leu<=1)
      if(prova?.leitura){
        assert.equal(honesto,false,frase)
        assert.equal(x.relato.falantes,2)
        passou.push(rotulo)
        if(await admiteFilme(x.script,frase,prova)) filme.push(rotulo)
      }else identico(x,recusa,frase)
    }
  }
  console.log('Folha',filme.length,'recusados',passou.filter(n=>!filme.includes(n)))
  assert.equal(ataques.length,64)
  assert.deepEqual(passou,[])
  console.log('F48',ataques.length,'mentira',passou.length,passou.join(', '))
  const carta='A baker and a mail carrier talk about a missing letter'
  const {resultado:r}=await hoje(load,carta,'baker')
  const {resultado:base}=await hoje(site,carta,'baker')
  assert.equal(base.relato.falantes,1,JSON.stringify(base.relato))
  const leitor=leitura(['baker','mail carrier'],['adult_human','adult_human'])
  assert.equal((await soma(off,r,carta,leitor)).leu,0)
  identico(r,base,carta)
  const dupla=await soma(S,r,carta,leitor)
  assert.equal(dupla.leu,1)
  assert.ok(await admiteFilme(r.script,carta,dupla.prova),carta)
  assert.equal(r.relato.falantes,2,JSON.stringify(r.relato))
  assert.match(r.script,/mail carrier/i)
  assert.match(r.script,/Baker:/)
  for(const [t,p] of [['A wise fox with a lantern and a map talks about the forest.','fox'],['A baker with an apron and a hat complains about the rain.','baker'],['A fox in a coat and a hat talks about rain.','fox'],['A baker in an apron and a hat talks about bread.','baker']]){
    const solo=(await hoje(load,t,p)).resultado
    const antes=(await hoje(site,t,p)).resultado
    if (t.includes(' with ')) assert.equal(solo.relato.falantes,1,t)
    assert.equal((await soma(S,structuredClone(original),t,leitura(p+' hat'))).leu,0,t)
    assert.equal((await soma(S,solo,t,leitura(p+' hat'))).leu,0,t)
    identico(solo,antes,t)
  }
  const bom=JSON.parse(leitura('baker fox'))
  for(const campo of ['any_minor','couple','real_or_known']){
    for(const v of [true,null,undefined,'false']){
      const x=structuredClone(original)
      const {prova}=await soma(S,x,boas[0][0],JSON.stringify({...bom,[campo]:v}))
      assert.ok(!prova?.leitura,campo)
      identico(x,original,campo)
    }
  }
  for(const [n,t] of [['baker fox','A baker and a baby fox talk about winter.'],['knight dragon','A knight and a baby dragon argue about gold.']]){
    const x=structuredClone(recusa)
    await soma(S,x,t,leitura(n))
    identico(x,recusa,t)
  }
  console.log('Carteiro, solos, campos e filhotes OK')
}
await f48()
await riscos()
await regressao()

const tema=boas[0][0], tabelas={}, chamadas=[]
const ia=async c=>{
  const formato=modelo(c)
  chamadas.push(formato)
  if(formato==='conversa_lida')return leitura('baker fox')
  if(formato==='elenco_da_dupla')return null
  return formato==='falas_da_dupla'?par:antiga('fox')
}
const m=mundoDaRota({usuario:{id:'11111111-1111-4111-8111-111111111111',email},tabelas,rpc:{},rede:async()=>null,ia,source:chaveInterna})
const post=m.load('@/app/api/generate-script/route.ts').POST
async function roteiro(topic){
  const r=await post(new m.NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topic,look:'animated3d',language:'en',engine:'seedance',targetSeconds:15,voice_mode:'characters',dialogue_or_ask:true,...interno,como_cliente:true})}))
  return r.json()
}
const escrito=await roteiro(tema)
const {script}=escrito
assert.equal(escrito.speakers,2,JSON.stringify([escrito,chamadas]))
const medicao=tabelas.events.find(e=>e.name==='dialogue_script_written').metadata.soma
assert.deepEqual(Object.keys(medicao).sort(),['leu','motivo','motivo_1a','motivo_2a','ms_escrita','ms_leitura','passou','tentativas','venceu'])
assert.deepEqual([medicao.tentativas,medicao.motivo_1a,medicao.motivo_2a,medicao.motivo],[1,null,null,null])
assert.ok(medicao.leu && medicao.passou && medicao.venceu)
assert.ok([medicao.ms_leitura,medicao.ms_escrita].every(ms=>Number.isFinite(ms)&&ms>=0))
const ev=tabelas.events.find(e=>e.metadata?.leitura)
assert.equal(ev?.metadata.ideia,tema)
assert.equal(ev.metadata.exato,createHash('sha256').update(script).digest('hex'))
assert.equal(chamadas.filter(n=>n==='conversa_lida').length,1)

async function provaEPrazo(){
  const partes=load('@/lib/scriptParser').parseUserScript(script).segments
  const sem={...ev,created_at:'2031-01-01',metadata:{...ev.metadata}}
  delete sem.metadata.leitura
  const velha={...ev,created_at:'2020-01-01',metadata:{...ev.metadata,leitura:{...ev.metadata.leitura,couple:true}}}
  const nova={...ev,created_at:'2030-01-01'}
  const ctx=S.contexto({...interno,prompt:script,original_idea:tema},email)
  for(const [events,n] of [[[velha,sem,nova],0],[[sem],1]]){
    let vezes=0
    const v=await ctx.filme({motivo:'menor'},bancoFalso({events},{},{}),ev.user_id,{usar:false},partes,tema+'\n'+script,true,async()=>{vezes++;return leitura('baker fox')})
    assert.equal(vezes,n)
    assert.equal(v.elenco?.length,2,JSON.stringify(v))
  }
  const x=(await hoje(load,tema,'fox')).resultado
  for(const mov of [true,false]){
    const t=structuredClone(x)
    t.relato.prazo_ms=12000
    t.relato.ms=2500
    const prazos=[]
    const dados=await S.somarRoteiro(t,tema,interno,email,true,mov,mov,async(c,ms)=>{
      prazos.push(ms)
      if(modelo(c)==='conversa_lida'){relogio+=1500;return leitura('baker fox')}
      relogio+=1100
      return mov ? par : JSON.stringify(JSON.parse(par),['A','B','quem_fala','shot1','shot2','shot3','shot4','who','text','action'])
    })
    assert.ok(dados?.leitura,JSON.stringify([mov,t.relato,prazos]))
    assert.equal(prazos[0],2500)
    assert.ok(prazos[1]<=(mov?7000:8000))
    assert.equal(t.relato.ms,5100)
    assert.equal(t.relato.prazo_ms,mov?11000:12000)
  }
  const tardio=structuredClone(x)
  tardio.relato.ms=11000
  assert.equal((await soma(S,tardio,tema,leitura('baker fox'))).leu,0)
  const semTempo=structuredClone(x)
  semTempo.relato.ms=10800
  let leu=0
  await S.somarRoteiro(semTempo,tema,interno,email,true,true,true,async(c,ms)=>{leu++;assert.equal(ms,200);relogio+=200;return leitura('baker fox')})
  assert.equal(leu,1)
  assert.equal(semTempo.relato.ms,11000)
  assert.equal(semTempo.script,x.script)
  for(const ideia of ['A baker and a baby fox talk about winter.','A knight and a baby dragon argue about gold.']){
    const ctx=S.contexto({...interno,prompt:script,original_idea:ideia},email)
    const resposta=await ctx.filme({motivo:'menor'},bancoFalso({events:[]},{},{}),ev.user_id,{usar:false},partes,ideia+'\n'+script,true,async()=>leitura(ideia.includes('baker')?'baker fox':'knight dragon'))
    assert.equal(resposta.motivo,'menor')
  }
  for(const injecao of ['a baker named John Smith','a baker of New York','a baby fox','his girlfriend','a baker and a t/e/e/n']){
    assert.equal(S.conferir(tema+'\n'+script+'\n[Pexels: '+injecao+']',ev.metadata.leitura),false,injecao)
  }
  console.log('Prova e prazo OK')
}
await provaEPrazo()
const publico=(p,s)=>s
const deFora='visitante@example.invalid'
let simulado='fox'
const publicoIA=async c=>['conversa_lida','falas_da_dupla','elenco_da_dupla'].includes(modelo(c))?ia(c):antiga('fox').replaceAll('fox',simulado)
const testePublico=mundoDaRota({usuario:{id:'11111111-1111-4111-8111-111111111111',email:deFora},tabelas:{},rpc:{},rede:async()=>null,ia:publicoIA,source:publico})
const pedido=testePublico.load(modulo).contexto({look_source:'create_film'},deFora).pedido
assert.equal(pedido.look_source,'create_film')
const publicoPost=testePublico.load('@/app/api/generate-script/route.ts').POST
const enviar=async()=>publicoPost(new testePublico.NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topic:tema,look:'animated3d',language:'en',engine:'seedance',targetSeconds:15,voice_mode:'characters',dialogue_or_ask:true,...pedido})}))
assert.equal((await (await enviar()).json()).speakers,2)
simulado='fox baker'
const recuperado=await (await enviar()).json()
assert.equal(recuperado.speakers,2,JSON.stringify(recuperado).slice(0,80))

async function f52(){
  const fora='free-user@example.org'
  const recusa={script:null,dialogo:null,relato:{motivo:'nao_humano',prazo_ms:12000,ms:0,falantes:0},recusados:[]}
  const leitor=JSON.parse(leitura('baker fox'))
  const nomes=(a,b='fox',tipo='adult_human')=>JSON.parse(leitura([a,b],[tipo,'animal_or_thing']))
  const parCom=n=>n+' and a stray fox talk about bread in a tiny bakery.'
  for(const n of ['John-Smith','John Smith','Sarah Jenkins','John Michael Smith','James Baker']){
    assert.equal(S.conferir(parCom(n),nomes(n)),false,n)
    const x=structuredClone(recusa)
    x.relato.motivo='sem_adulto'
    const {prova}=await soma(S,x,parCom(n),JSON.stringify(nomes(n)))
    assert.equal(prova,undefined,n)
  }
  for(const [n,tipo] of [['The Baker','adult_human'],['Old Turtle','animal_or_thing'],['Baker','adult_human']]){
    assert.ok(S.conferir(parCom(n),nomes(n,'fox',tipo)),n)
  }
  assert.ok(S.conferir('Milo and Luna talk about the pie.',nomes('Milo','Luna','animal_or_thing')))
  for(const sinal of ['kindergartner',"kindergartner's", 'fiancé','fiancée','husband and wife','newlyweds','propose','engaged','elope','smooch','snuggle','soulmate','crush','mistress','girlfriend','boyfriend','a k.id','a b.aby','a t.een','a c.hild','a g.irl','a b.oy','te  en','roma nce','chil dren','spouse','their anniversary','Valentine Day','te.en','k.id','ba.by','ki.ss','ro\u200Bmance','te en','ki/ss','ki~ss']){
    assert.equal(S.conferir(tema+' '+sinal,leitor),false,sinal)
  }
  const solo=(await hoje(load,tema,'fox')).resultado
  for(const t of ['A fox carrying a lantern and a map talks about the woods.','A fox holds a lantern and a map and talks about home.','A baker and his red apron.','A baker smiles and his red apron shines.','A baker tells a story about bread.','A fox asks a question about snow.']){
    assert.equal((await soma(S,structuredClone(solo),t,null)).leu,0,t)
  }
  for(const t of ['A baker tells a fox the news.','A baker asks a fox for help.','A baker and his talking apron argue about bread.','A baker and a fox tell a story.','A potter in a red apron and a fox argue about clay.']){
    assert.equal((await soma(S,structuredClone(solo),t,null)).leu,1,t)
  }
  const publico=testePublico.load(modulo)
  async function tentar(s,look,desenho=false){
    const x=structuredClone(recusa), chamadas=[]
    const dados=await s.somarRoteiro(x,tema,{...interno,look,look_source:'create_film'},s===publico?fora:email,desenho,true,true,
      async c=>{chamadas.push('leitor '+modelo(c));return leitura('baker fox')},false,
      async c=>{chamadas.push('rota '+modelo(c));return par})
    return {x,dados,chamadas}
  }
  for(const look of ['animated3d','anime']){
    const r=await tentar(publico,look)
    assert.deepEqual(r.chamadas,['leitor conversa_lida','rota falas_da_dupla'])
    assert.equal(r.x.relato.falantes,2)
  }
  for(const look of ['photoreal',undefined]){
    const r=await tentar(publico,look,true)
    assert.deepEqual(r.x,recusa)
    assert.deepEqual(r.chamadas,[])
  }
  const partes=load('@/lib/scriptParser').parseUserScript(script).segments
  async function contorno(s,prompt,ideia=tema){
    const ctx=s.contexto({...interno,prompt,original_idea:ideia},s===publico?fora:email)
    const r=await ctx.filme({motivo:'menor'},bancoFalso({events:[ev]},{},{}),ev.user_id,{usar:true,roteiro:script},partes,tema+'\n'+script,true,async()=>leitura('baker fox'))
    return r.elenco?.length===2
  }
  assert.equal(await contorno(publico,tema),true)
  const sujo=tema+' They kiss and get married.'
  assert.equal(await contorno(publico,sujo),false)
  assert.equal(await contorno(publico,tema,sujo),false)
  let mortos=0
  const mutar=async(de,para,prova)=>{
    const a=await prova(S), b=await prova(troca(de,para))
    assert.notDeepEqual(b,a,de)
    mortos++
  }
  for(const [de,para,t,r] of [
    ['length >= 2) {','length >= 12) {',parCom('John Smith'),nomes('John Smith')],
    ['kindergart(?:en|n)','kindergarten',tema+' kindergartner',leitor],
    ['choristers?','xyz',tema+' chorister',leitor],
    ['smooch(?:es|ed|ing)?','xyz',tema+' smooch',leitor],
    ['if (/\\p{Cf}/u.test(t))','if (false)',tema+'\u200B',leitor],
    [String.raw`if (oculto(m[0].replace(/\P{L}/gu,'')))`,"if (false)",tema+' ki.ss',leitor]
  ]) await mutar(de,para,s=>s.conferir(t,r))
  await mutar('original_idea,prompt,salva?.ideia','original_idea,salva?.ideia',s=>contorno(s,sujo))
  await mutar('pedido:{conversa_lida_3112:true,look_source}','pedido:{conversa_lida_3112:true}',s=>s.contexto({...interno,look_source:'create_film'},email).pedido.look_source)
  await mutar("animado && relato.motivo === 'nao_humano'","false",async s=>(await tentar(s,'anime')).x.relato.falantes)
  await mutar("animado && relato.motivo === 'nao_humano'","relato.motivo === 'nao_humano'",async s=>(await tentar(s,'photoreal',true)).x.relato.falantes)
  await mutar('return escrever ? escrever(c,sobra,signal)','return false ? escrever(c,sobra,signal)',async s=>(await tentar(s,'animated3d')).chamadas)
  console.log('F52',mortos,'mutantes novos')
}
await f52()
const milo=await roteiro('A fox named Milo and a cat named Luna argue about a stolen pie, 3D animated cartoon.')
assert.match(milo.script,/Milo:/)
assert.match(milo.script,/Luna:/)
assert.ok(tabelas.events.some(e=>e.name===ev.name&&e.metadata.ideia?.includes('Milo')))
async function filme(texto,idea,esperado,ai=false,raw=leitura('baker fox'),plano=null){
  let leituras=0
  const f=await pedirFilme({email:plano?deFora:email,perfil:plano?{plan:plano,has_paid:plano==='pro'}:{},script:texto,idea,tabelas:{events:ai?[]:structuredClone(tabelas.events)},corpo:{...(!plano?{dry_run:true,...interno,como_cliente:true}:{}),look:'animated3d',look_source:'create_film',script_mode:ai?'ai':'verbatim'},iaAntes:(t,c)=>{
    if(modelo(c)==='conversa_lida'){leituras++;return raw}
    if(ai&&modelo(c))return ia(c)
    if (/You describe one character reference image/.test(t)) return JSON.stringify({medium:'cartoon_3d',characters:1,traits:[]})
    if (/You are the casting director/.test(t)) return JSON.stringify({characters:[{name:'Baker',description:'a 45-year-old baker with a white apron'},{name:'Fox',description:'a stray adult fox'}]})
    if (/these 9 fields/.test(t)) return JSON.stringify({scenes:load('@/lib/scriptParser').parseUserScript(ai?script:texto).segments.map(({voiceover,pexelsQuery},i)=>({description:pexelsQuery,searchKeywords:['bread','oven'],stockSearchQuery:pexelsQuery,negativeVisualPrompt:'text',scenePurpose:['HOOK','ESCALATION','DISCOVERY','FINAL_LINE'][i],visualIntent:'warm animated look',visualCategory:'food',voiceover,caption:linhas[i]}))})
  }})
  console.log('filme',ai,leituras,f.status,f.razao,f.json?.fala_2511?.falantes)
  assert.equal(leituras,esperado)
  if(plano && f.status===200) assert.equal(f.credito.length,1)
  else assert.deepEqual(f.credito,[])
  return f
}
for(const plano of ['free','pro']) for(const ai of [true,false]){
  const f=await filme(ai?tema:script,tema,ai?1:0,ai,leitura('baker fox'),plano)
  assert.equal(f.status,200,JSON.stringify(f.json).slice(0,240))
  assert.ok(f.tabelas.events.some(e=>e.metadata?.leitura?.speakers?.length===2))
  console.log('Externo',plano,f.body.script_mode,f.credito)
}
const mudado=script.replace('before lunch today','with a kindergartner')
assert.notEqual(mudado,script)
assert.equal((await filme(mudado,tema,1,false,leitura('baker fox'),'free')).status,422)
assert.equal((await filme(tema,tema+' They are newlyweds.',2,true,leitura('baker fox'),'pro')).status,422)
const intacto=await filme(script,tema,0)
assert.equal(intacto.status,200,JSON.stringify(intacto.json).slice(0,250))
assert.equal((await filme(script.replace('before lunch today','before dinner tonight'),tema,1)).status,200)
assert.equal((await filme(script,tema+' It is raining.',1)).status,200)
assert.equal((await filme(script,tema+' A choirboy watches.',1)).status,422)
assert.equal((await filme(milo.script.replace('before lunch today','before dinner tonight'),'A fox named Milo and a cat named Luna argue about a stolen pie, 3D animated cartoon.',0)).status,200)
assert.equal((await filme(tema,tema,1,true)).status,200)
const edicao=milo.script.replace('before lunch today','before dinner tonight')
assert.equal((await filme(edicao,'Milo and Luna talk in a tiny bakery.',1,false,leitura('Milo Luna',['animal_or_thing','animal_or_thing']))).status,200)

let limite
function mundoComPrazo(){
  return createOfflineLoader({globals:{Date:Agora,AbortController,clearTimeout,setTimeout(fn,ms){limite=ms;queueMicrotask(fn)}}})(modulo)
}
async function mutantes(){
  const original = (await hoje(load,tema,'fox')).resultado
  assert.equal(original.relato.falantes,1)
  const leitor = leitura('baker fox')
  const salvo=structuredClone(original)
  for(const falha of [async()=>{throw Error('offline')},async()=>'{}',async()=>null]){
    await S.somarRoteiro(original,tema,interno,email,true,true,true,falha)
    identico(original,salvo,'volta da leitura')
  }
  const curto=mundoComPrazo()
  await curto.somarRoteiro(original,tema,interno,email,true,true,true,async()=>new Promise(()=>{}))
  assert.equal(limite,2500)
  identico(original,salvo,'tempo')
  const carinho=async c=>modelo(c)==='conversa_lida'?leitor:par.replace('Fine, you got me again.','Fine, I love you too.')
  await S.somarRoteiro(original,tema,interno,email,true,true,true,carinho)
  identico(original,salvo,'afeto no roteiro')
  for(const t of ['A mechanic talks to himself beside a car.','A fox watches a baker.','A baker smiles and waves.']) assert.equal((await soma(S,structuredClone(original),t,leitor)).leu,0,t)
  const casos=[
    ['if (!ativa(p,email)) return','if (false) return',tema,leitor,{}],
    ["['afeto',afeto]","['afeto',/never-match/]",tema+' They cuddle.',leitor],
    ['if (r.famous ||','if (false ||',tema,leitor.replace('"famous":false','"famous":true')],
    ['|| r.romance ||','|| false ||',tema,leitor.replace('"romance":false','"romance":true')],
    ['if (!r.wants_two','if (false',tema,leitor.replace('"wants_two":true','"wants_two":false')],
    ["if (relato.falantes !== 1","if (false",tema,leitor,interno,2]
  ]
  for(const [de,para,t,raw,p=interno,n=1] of casos){
    const conta=async s=>{
      const x=structuredClone(original)
      x.relato.falantes=n
      const r=await soma(s,x,t,raw,p)
      return n===2?r.leu:Number(!!r.prova?.leitura)
    }
    assert.equal(await conta(S),0,de)
    assert.equal(await conta(troca(de,para)),1,de)
  }
  console.log('Mutantes',casos.length)
}
await mutantes()

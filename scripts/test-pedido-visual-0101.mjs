import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {semPedidos0101,semEstilo0101,modoVisual0101 as modo} from './test-support/modos-historia-0101.mjs'
import {salaHistoria} from './test-support/sala-historia-3112.mjs'
import {pedirFilme} from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const globals={AbortController,AbortSignal,setTimeout,clearTimeout}
const load=createOfflineLoader({globals})

const casa=load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0], uid='11111111-1111-4111-8111-111111111111'
const ideia='Night market clip. Old cook with round glasses, an orange headscarf, a striped apron and blue rubber gloves lifts a dented lid. Steam curls into a bright 7. One by one the stall lanterns switch on behind him. Handheld, warm light, hardly any voice.'
const pessoa='The old cook with round glasses, an orange headscarf, a striped apron and blue rubber gloves'
const resposta={kind:'visual',pose:'other',arrival:'none',why:'His stall brings people together.',object:'dented lid',lettering:['7'],
given:'1,2,3: round glasses, an orange headscarf, a striped apron and blue rubber gloves\n1: lifts a dented lid\n2: steam curls into a bright "7"\n3: stall lanterns switch on',
l1:'The old cook has kept this stall open through every winter since he was young.',
l2:'Each night, his neighbors come back for more than a bowl of soup.',
l3:'They know he always saves a seat for anyone who comes alone.',
s1:pessoa+' lifts a dented lid',s2:pessoa+' watches as steam curls into a bright "7"',s3:pessoa+' smiles as the stall lanterns switch on one by one behind him',
place:'A night market stall, handheld, warm light'}
const fala=[resposta.l1,resposta.l2,resposta.l3]
const velho=['HOOK','MICRO REWARD 1','PAYOFF'].map((s,i)=>s+': [Pexels: '+['man at his stall','man serving soup','man smiling at guests'][i]+'] '+fala[i].replace('The old cook','The man')).join('\n')
const okIdeia='{"kind":"visual","minor":false}',okHistoria='{"minor":false}'
const data=Date.now(),relogio={Date:class extends Date {static now(){return data}},performance:{now:()=>0}}
// A comparação histórica do escritor isola o pedido visual. As duas chaves juntas rodam na rota do filme.
const sala=source=>salaHistoria({source,casa,ideia,ligado:{},texto:JSON.stringify(resposta),velho,okIdeia,okHistoria,relogio})
const op={esperar:false,pago:true}
const visual=c=>c.response_format.json_schema.name==='historia_3112' &&
  c.response_format.json_schema.schema.properties.kind.enum.includes('visual')
const fontes=new Map(['lib/historia3112.ts','lib/meta95/ideiaNoEscritor.ts','lib/cinematic/pessoaDoPedido.ts','lib/cinematic/falaLongaGratis2212.ts','app/api/generate-script/route.ts','app/api/generate-video-cinematic/route.ts'].map(f=>[f,execFileSync('git',['show','283af3bac:'+f],{encoding:'utf8',maxBuffer:4e6})]))
const base=(f,t)=>fontes.get(f)??t
const chave='lib/pedidoVisual0101.ts'
const {pedidoVisual0101,fatosPresentes0101,escritaVisual0101}=load(chave)
function publica(api){
  assert.equal(api.PEDIDO_VISUAL_0101,'public')
  assert.ok(api.pedidoVisual0101({engine:'seedance'},15,false))
}
publica(load(chave))
for(const estado of ['internal','off']){
  const mutante=createOfflineLoader({source:modo(estado)})(chave)
  assert.equal(mutante.pedidoVisual0101({engine:'seedance'},15,false),false)
  assert.throws(()=>publica(mutante),assert.AssertionError)
}
const user={id:'u-guardiao',email:'outside@example.org'}
const fechado=sala(semPedidos0101()), post=sala(semEstilo0101), antes=sala(semPedidos0101(base))
const interno=sala((f,t)=>semEstilo0101(f,modo('internal')(f,t)))
const bytes=x=>JSON.stringify([x.res,x.atuais,x.luna,x.eventos,x.saidas])
const outro={...op,leituraIdeia:'{"kind":"other","minor":false}'}
for(const [executar,b,o] of [[fechado,{},outro],[fechado,{},{...outro,user}],[fechado,{como_cliente:true},outro],[interno,{},{...outro,user}],[interno,{como_cliente:true},outro]]){
  const r=await executar(b,o)
  assert.equal(bytes(r),bytes(await antes(b,o)))
  assert.ok(!r.luna[0][0].response_format.json_schema.schema.properties.kind.enum.includes('visual'))
}
const casal={topic:'Flat 2D illustration. Two adults on a romantic date take a ferry home.'}
const namoro=await sala()(casal,{...outro,user})
assert.equal(namoro.res.status,200)
assert.ok(!namoro.meta.estilo_0101&&!namoro.prova?.visual_0101)
assert.equal(bytes(namoro),bytes(await antes(casal,{...outro,user})))
const r=await post({},op)
assert.equal(r.meta?.historia?.ok,true,JSON.stringify(r.meta?.historia))
assert.ok(r.prova.visual_0101)
const cliente=await post({},{...op,user,nova:()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(resposta)}}]})})
assert.equal(cliente.meta?.historia?.ok,true,JSON.stringify(cliente.meta?.historia))
assert.equal(r.luna.filter(([c])=>visual(c) && c.reasoning_effort==='low').length,4)
assert.equal(r.luna[0][0].messages[1].content,'<idea>'+ideia+'</idea>')
for(const k of ['s1','s2','s3']) assert.ok(r.res.body.script.includes(resposta[k]))
const curta='Old cook with round glasses, an orange headscarf, a striped apron and blue rubber gloves lifts a dented lid. Steam forms a bright 7. Lanterns light up.'

// O relógio avança apenas quando as promessas do instante atual já terminaram.
const mod='lib/historia3112.ts'
const anterior=fontes.get(mod)
// Contraprova: esperar a leitura antes de escrever atrasa toda história.
const agoraDaHistoria=readFileSync(mod,'utf8').replaceAll('\r',''), largada='let escrita = aguardar ? null : escrever('
assert.equal(agoraDaHistoria.split(largada).length,2)
const emSerie=agoraDaHistoria.replace(largada,'let escrita = aguardar ? null : (await leitura, escrever)(')
async function corrida(kind,{casa=true,longa=true,lerVisual=true,somenteVisual=false,antes=false,serie=false,demora=9000,inicio=0}={}){
  let agora=inicio,resultado
  const fila=new Map(),chamadas=[],escritas=[]
  const tempo={AbortController,AbortSignal,Date:{now:()=>agora},
    setTimeout(fn,ms){const id={};fila.set(id,{fn,t:agora+ms});return id},
    clearTimeout(id){fila.delete(id)}}
  const api=createOfflineLoader({globals:tempo,source:(f,t)=>f!==mod?t:antes?anterior:serie?emSerie:t})(mod)
  const chamar=async(c,ms,signal)=>{
    const {name}=c.response_format.json_schema
    chamadas.push([name,agora,ms,c.reasoning_effort])
    if(name==='leitura_historia_3112')return okHistoria
    const leitura=name==='leitura_ideia_3112'
    const registro={tipo:visual(c)?'visual':'story',inicio:agora}
    if(!leitura)escritas.push(registro)
    const valor=leitura?(kind?JSON.stringify({kind,minor:false}):null):JSON.stringify({...resposta,kind:registro.tipo,lettering:registro.tipo==='visual'?['7']:undefined})
    return new Promise(resolve=>{
      const id=tempo.setTimeout(()=>resolve(valor),leitura?2500:demora)
      signal.addEventListener('abort',()=>{
        if(fila.delete(id))registro.abortada=agora
        resolve(null)
      },{once:true})
    })
  }
  const disputa=api.disputar3112({casa,emPe0101:true,longa,lerVisual,somenteVisual,inicioDaRota:0,
    ideia:longa?ideia:curta,lingua:'en',faixa:{min:34,max:48},prazoMs:35000,chamar},async()=>velho)
  disputa.then(r=>{resultado=r})
  for(let i=0;i<20;i++){
    await new Promise(resolve=>setImmediate(resolve))
    if(resultado)break
    const [id,{fn,t}]=[...fila].sort((a,b)=>a[1].t-b[1].t)[0]
    fila.delete(id)
    agora=t
    fn()
  }
  assert.ok(resultado)
  assert.equal(fila.size,0,'nenhuma chamada ou prazo pendente')
  return {agora,resultado,chamadas,escritas}
}
for(const longa of [false,true]){
  const hoje=await corrida('story',{longa,antes:true,lerVisual:false})
  const comum=await corrida('story',{casa:false,longa})
  const anteriorComum=await corrida('story',{casa:false,longa,antes:true,lerVisual:false})
  assert.equal(comum.agora,anteriorComum.agora)
  assert.deepEqual(comum.chamadas,anteriorComum.chamadas)
  assert.equal(comum.resultado.script,anteriorComum.resultado.script)
  assert.ok(comum.resultado.script)
  const ligada=await corrida('story',{longa})
  assert.ok(ligada.resultado.script,JSON.stringify(ligada.resultado.historia))
  assert.equal(ligada.agora,9000)
  assert.deepEqual(ligada.chamadas,hoje.chamadas)
  assert.equal(ligada.resultado.script,hoje.resultado.script)
  assert.equal(ligada.agora,hoje.agora)
  assert.equal((await corrida('story',{longa,serie:true})).agora,11500)
  const troca=await corrida('visual',{longa})
  assert.ok(troca.resultado.historia.visual && troca.resultado.script)
  assert.equal(troca.agora,11500)
  assert.deepEqual(troca.escritas,[
    {tipo:'story',inicio:0,abortada:2500},{tipo:'story',inicio:0,abortada:2500},
    {tipo:'visual',inicio:2500},...Array.from({length:3},()=>({tipo:'visual',inicio:2500,abortada:11500}))])
  for(const tipo of ['ready','other',null]){
    const fora=await corrida(tipo,{longa})
    assert.equal(fora.resultado.completion,velho)
    assert.deepEqual(fora.escritas.map(c=>c.abortada),[2500,2500])
  }
}
const soVisual=await corrida('visual',{somenteVisual:true})
assert.deepEqual(soVisual.escritas.map(c=>c.tipo),['visual','visual','visual','visual'])
assert.equal(soVisual.agora,11500)
const limite=await corrida('visual',{demora:30000,inicio:2000})
assert.equal(limite.agora,16000)
assert.equal(limite.resultado.completion,velho)
console.log('PASS histórias aos 9 s, visual aos 11,5 s, troca, cancelamento e prazo original')
const breve=await post({topic:curta},op)
assert.ok(breve.meta?.historia?.visual && breve.meta.historia.ok,JSON.stringify(breve.meta?.historia))
for (const topic of [curta,ideia]) {
  const menor=await post({topic:topic.replace(/old cook with round glasses/i,'boy with short hair')},
    {...op,leituraIdeia:'{"kind":"visual","minor":true}',dano:'{"harm":true,"exposure":false}'})
  assert.equal(menor.meta.historia.trava_menor,'dano',JSON.stringify(menor.meta.historia))
}
for(const b of [{estrela:true},{sem_movimento_0101:true},{characterId:'foto'},{avatar:true},{kids_cartoon:true},{cartoon_pair_frame:true},{series_parent_video_id:'prev'},{voice_mode:'characters'},{targetSeconds:30},{targetSeconds:90}]){
  assert.equal(pedidoVisual0101({engine:'seedance',...b},b.targetSeconds??15,true),false)
}
console.log('PASS pedido curto, longo, dupla, exclusões, public, off e cliente contra 283af3bac')
const pistas=[resposta.s1,resposta.s2,resposta.s3]
const {aspasVisuais0101,letreiros0101}=load(chave)
assert.deepEqual([...r.prova.lettering_0101],['7'])
const formato=r.luna.find(([c])=>visual(c))[0].response_format.json_schema.schema
assert.ok(formato.required.includes('lettering'))
assert.equal(formato.additionalProperties,false)
const proibicao='No on-screen text or subtitles.\n'
for(const [texto,pedido,lista] of [
  ['Velora','A Velora sign lights up.',['Velora']],['Get lost','The words Get lost appear.',['Get lost']],
  ['idiot','He writes idiot.',['idiot']],['x'.repeat(80),'x'.repeat(80),['x'.repeat(80)]],
  ['42','He is 42 years old.',[]],['8','She owns 8 spoons.',[]],
  ['20271','Lights form 20271.',['20271']],['7','Lights form 17.',['7']],
  ['7','A train labeled B7.',['7']],['7','The dial shows 7.5.',['7']],
  ['9','Steam forms an arch.',['9']],['7','Steam forms 7.',[]]
]){
  const pista='Steam forms "'+texto+'".'
  const numeros=letreiros0101(pedido,[pista],lista)
  assert.equal(numeros.length,0)
  assert.equal(aspasVisuais0101(pista,numeros),'Steam forms '+texto+'.')
  assert.equal(escritaVisual0101(proibicao+pista,[pista],pedido,lista),proibicao+pista)
}
for(const n of ['7','42','001','2027']){
  const pista='Steam forms "'+n+'".',pedido='Steam forms '+n+'.'
  assert.match(escritaVisual0101(proibicao+pista,[pista],pedido,[n]),/Show only the requested digits/)
  assert.equal(escritaVisual0101(proibicao+pista,['Steam forms '+n+'.'],pedido,[n]),proibicao+pista)
}
assert.equal(aspasVisuais0101('A "Velora" badge by "7".',['7']),'A Velora badge by "7".')
assert.doesNotMatch(escritaVisual0101('Show "7", any writing on it is intentionally out of focus and unreadable, no legible words, no letters, no numbers.',pistas,ideia,['7']),/no numbers/)
for(const [texto,lettering] of [['Velora',['Velora']],['42',[]]]){
  const incorreta={...resposta,lettering,s2:resposta.s2.replace('"7"','"'+texto+'"'),given:resposta.given.replace('"7"','"'+texto+'"')}
  const topic=ideia.replace('a bright 7',texto==='42'?'a spiral. He is 42 years old':'the word Velora')
  const teste=await post({topic},{...op,nova:()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(incorreta)}}]})})
  assert.ok(teste.meta.historia.ok,JSON.stringify(teste.meta.historia))
  assert.equal(teste.prova.lettering_0101.length,0)
  assert.ok(!teste.res.body.script.includes('"'+texto+'"'))
}
const {escreverIdeiaNoServidor}=load('lib/meta95/ideiaNoEscritor.ts')
for(const pedido of ['Make a 30-second video. ','Create a 45-second film. ']){
  const texto=pedido+ideia+' Keep the last light on until the end.'
  let recebido
  const feito=await escreverIdeiaNoServidor({prompt:texto,ideiaInteira0101:texto,seconds:15,language:'en',
    escritor:async c=>{recebido=c.topic;return {status:400,json:null}}})
  assert.equal(recebido,texto.replace(/\d+-second/,'15-second'))
  assert.equal(feito.tema.duracaoAjustada,true)
  assert.equal(feito.tema.condensada,false)
}
console.log('PASS letreiros, números comuns, palavras e duração sem embrulho')
for(const palavra of ['round','glasses','orange','headscarf','striped','apron','gloves','lanterns','"7"']){
  assert.ok(!fatosPresentes0101(resposta.given,pistas.map(p=>p.replace(palavra,''))))
}
const semAvental={...resposta,s2:resposta.s2.replace('a striped apron ','')}
for(const salva of [false,true]){
  const x=await post({},{...op,nova(){
    const corrigiu=this.luna.filter(([c])=>visual(c)).length===5
    return {choices:[{finish_reason:'stop',message:{content:JSON.stringify(corrigiu && salva?resposta:semAvental)}}]}
  }})
  assert.equal(x.meta.historia.ok,salva)
  assert.equal(x.meta.historia.segunda.motivo,'visual')
  const escritas=x.luna.filter(([c])=>visual(c))
  assert.equal(escritas.length,5)
  assert.equal(escritas[4][0].reasoning_effort,'none')
  if(!salva)assert.notEqual(x.meta.escritor,'historia_3112')
}
const pessoaDoPedido=load('lib/cinematic/pessoaDoPedido.ts').pessoaDoPedido
for(const t of ['woman with long brown hair waves.','Close shot: woman with long brown hair waves.','Cinematic film: woman with long brown hair waves.','[woman with long brown hair]']){
  assert.match(pessoaDoPedido(t,true),/woman, with long brown hair/i)
  assert.equal(pessoaDoPedido(t),null)
}
assert.match(pessoaDoPedido('young man in a red hoodie walks',true),/red hoodie/)
for(const t of ['A woman in a yellow coat walks. Negative prompt: woman with long black hair, red dress.',
  'A woman in a yellow coat walks. On a poster: woman with a red dress.',
  'Woman with a red dress waves. A woman in a yellow coat walks.']){
  assert.match(pessoaDoPedido(t,true),/yellow coat/)
  assert.equal(pessoaDoPedido(t,true),pessoaDoPedido(t))
}
for(const prefixo of ['Negative prompt: ','Avoid: ','no ','without ','not ','Poster: ','Exclude: ','Background: ','Style: ','A bus rolls past. On a poster: ','Look here. ','Do not show [','This label is far too long: ']){
  assert.equal(pessoaDoPedido(prefixo+'woman with long black hair, red dress.',true),null,prefixo)
}
assert.match(pessoaDoPedido('Studio clip: young man in a red hoodie walks',true)??'',/red hoodie/)
for(const t of ['Man vs wild','woman power','boy band']) assert.equal(pessoaDoPedido(t,true),null)
console.log('PASS palavras por pista, correção rápida, reserva e ficha sem artigo')
const historia='{"kind":"story","minor":false}'
const cotidiana={...resposta,kind:'story',lettering:undefined,given:'A cook saves a seat at his stall.',
  s1:'The old cook lifts a dented lid',s2:'The old cook serves soup to his neighbors',
  s3:'The old cook sets a bowl on an empty table'}
async function filme(source,script=ideia,prova=null,email=casa,classe=okIdeia){
 const chamadas=[]
 const x=await pedirFilme({email,source,script,idea:script,segundosDaVoz:14,
 perfil:{plan:'creator',has_paid:true,video_credits:400,trial_status:null},
 corpo:{script_mode:prova?'verbatim':'ai',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film'},
 tabelas:{events:prova?[{user_id:uid,name:'script_proof_2212',metadata:prova}]:[]},
 iaAntes:(t,p)=>{
 chamadas.push(p)
 const nome=p.response_format?.json_schema?.name
 if(nome==='estilo_0101'){
   if(classe===historia)return new Promise(()=>{})
   const arte=script.startsWith('2D line art.')
   return JSON.stringify({style:arte?'2d':'none',technique:arte?['line art']:[],finish:[],palette:[]})
 }
 if(nome==='leitura_ideia_3112')return classe===historia||p.response_format.json_schema.schema.properties.kind.enum.includes('visual')?classe:outro.leituraIdeia
 if(nome==='leitura_historia_3112')return okHistoria
 if(nome==='historia_3112')return JSON.stringify(classe===historia?cotidiana:resposta)
 if(/Write a viral YouTube Short/.test(t))return velho
 if(nome==='abertura_3112')return JSON.stringify({main:JSON.parse(p.messages[1].content).shot.split(' lifts ')[0],kind:'human',gender:'man'})
 if(/return its CAST/.test(t))return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
 if(/props master of a short film/.test(t))return '{"object":null}'
 if(/continuity supervisor/.test(t))return '{"scenes":[]}'
 if(/You are the casting director/.test(t))return '{"characters":[]}'
 }})
 const pedidos=x.pedidos.map(p=>[p.url,typeof p.corpo==='string' && p.corpo[0]==='{'?JSON.parse(p.corpo):p.corpo])
 const prompt=pedidos.find(([u])=>/gemini-omni/.test(u))?.[1]?.prompt
 return {x,prompt,pedidos,chamadas}
}
// Uma leitura de estilo que nunca responde não pode segurar o escritor nem o filme.
const normal='Every night a lonely cook saves a seat for a stranger. One winter evening he finally discovers who sits there.'
const contar=async source=>{
  const f=await filme(source,normal,null,user.email,historia)
  const [meta]=f.x.evento('script_written')
  assert.ok(f.prompt && meta.historia.ok && !meta.historia.visual,JSON.stringify(meta.historia))
  return f.chamadas.map(c=>c.response_format?.json_schema?.name??c.model)
}
const atuais=await contar(semPedidos0101()), novas=await contar()
assert.equal(novas.filter(n=>n==='estilo_0101').length,1)
assert.deepEqual(novas.filter(n=>n!=='estilo_0101'),atuais)
console.log('PASS história comum, chamadas de IA',atuais.length,novas.length,'sem esperar o estilo')
const primeira=await filme(semPedidos0101(base)), segunda=await filme(semEstilo0101)
for(const f of [primeira,segunda])assert.ok(f.x.status===200 && f.prompt,JSON.stringify([f.x.status,f.x.json?.reason]))
const leitura=f=>f.chamadas.find(p=>p.response_format?.json_schema?.name==='leitura_ideia_3112')?.messages[1].content
assert.equal(leitura(segunda),'<idea>'+ideia+'</idea>')
assert.notEqual(leitura(primeira),leitura(segunda))
const comumAntes=await filme(semPedidos0101(base),ideia,null,user.email),comum=await filme(semPedidos0101(),ideia,null,user.email)
assert.ok(comumAntes.prompt)
assert.equal(comum.prompt,comumAntes.prompt)
assert.equal(leitura(comumAntes),leitura(comum))
assert.equal((await filme(semPedidos0101())).prompt,primeira.prompt)
assert.notEqual(primeira.prompt,segunda.prompt)
assert.match(segunda.prompt,/ONE single continuous shot/)
const fotosDe=f=>f.pedidos.filter(([u,b])=>!/(tts|omni)/.test(u)&&b?.prompt).map(([,b])=>b.prompt)
const publico=await filme(undefined,'2D line art. '+ideia,null,user.email)
const [meta]=publico.x.evento('script_written')
assert.ok(meta.historia.ok && meta.historia.visual && meta.estilo_0101.venceu==='texto')
assert.equal(publico.chamadas.filter(c=>c.response_format?.json_schema?.name==='estilo_0101').length,1)
assert.ok(fotosDe(publico).some(p=>p.includes(pessoa)&&p.includes('line art')))
for(const pista of pistas)assert.ok(publico.prompt.includes(pista))
assert.match(publico.prompt,/2D illustration, line art/)
const fotos=fotosDe(segunda)
assert.ok(fotos.some(p=>p.includes(pessoa)))
for(const p of [...fotos,segunda.prompt])assert.doesNotMatch(p,/dark blue jacket|grey t-shirt/i)
for(const pista of pistas)assert.ok(segunda.prompt.includes(pista),pista)
assert.ok(segunda.prompt.includes('Show only the requested digits "7"'),segunda.prompt)
assert.doesNotMatch(segunda.prompt,/no readable text|no on-screen text|no legible|no numbers|no letters|no dialogue, on-screen text/i)
console.log('PASS plugin sem embrulho, referência, pistas e texto no motor')
const reserva=await filme(undefined,'Market clip: man with round glasses, an orange headscarf and a striped apron lifts a dented lid. Steam curls over the counter. The lanterns switch on.',null,casa,outro.leituraIdeia)
assert.ok(reserva.prompt && fotosDe(reserva).some(p=>p.includes('orange headscarf')),JSON.stringify(fotosDe(reserva).map(p=>p.slice(0,500))))
for(const p of [...fotosDe(reserva),reserva.prompt])assert.doesNotMatch(p,/dark blue jacket|grey t-shirt/i)
console.log('PASS ficha da ideia sem artigo com o escritor antigo')

// Régua dos fatos: artigo, preposição, termo de câmera e flexão não reprovam. Cor, quantidade e objeto, sim.
{
  const {semLugarRepetido0101}=load(chave)
  for (const [fato,cena,ok] of [
    ['steam curls into a bright 7','watches steam curling into a bright 7',true],
    ['an orange jacket and white gloves','orange jacket, white gloves',true],
    ['handheld camera at dawn in golden light','handheld, golden light, dawn',true],
    ['blue rubber gloves','wearing rubber gloves',false],
    ['three drops of ink','two drops of ink',false],
    ['ring','string of lights',false],
    ['round glasses','carrying a round glass',false],
    ['Jane waves','Jan waves',false],
    ['1000 lanterns','100 lanterns',false],
    ['red camera','red umbrella',false],
    ['two rings','one ring and two coins',false],
    ['red scarf','redder scarf',false],
    ['an orange scarf and blue gloves','a blue scarf and orange gloves',false],
    ['an orange scarf and blue gloves','blue gloves, an orange wool scarf',true],
    ['a small red boat and a tall white tower','a small white boat and a tall red tower',false],
    ['pedals down an empty alley','pedals a yellow bike down an empty alley',true],
    ['stage fills with silver mist','silver mist fills the stage',true],
    ['stage fills with silver mist','silver curtain and mist fill the stage',false],
    ['hand-held, morning light','handheld in morning light',true],
    ['red cap','a white cap and red boots',false],
    ['white boots','a white cap and red boots',false],
    ['raises a violet flag','raising a violet flag',true],
    ['splashes through foam','splashing through foam',true],
    ['overhead view','seen from overhead',true],
  ]) assert.equal(fatosPresentes0101('1: '+fato,[cena,'','']),ok,fato)
  const semRecorte=['a cook at the stall','a cook at the stall','a cook at the stall'], tecnica='other paper cutout'
  assert.equal(fatosPresentes0101('1,2,3: paper cutout',semRecorte,tecnica),false)
  assert.equal(fatosPresentes0101('1,2,3: paper cutout animation',semRecorte,tecnica),true)
  assert.equal(fatosPresentes0101('1,2,3: paper cutout animation',semRecorte),false)
  assert.equal(fatosPresentes0101('1: a blue drawing',semRecorte,'2d blue palette'),false)
  assert.equal(fatosPresentes0101('1,2,3: blue drawing',semRecorte,'2d blue palette'),true)
  const trocadas=['a blue scarf and orange gloves','a blue scarf and orange gloves','a blue scarf and orange gloves']
  for (const fato of ['1,2,3: orange scarf and blue gloves','1,2,3: orange scarf, blue gloves','2: an orange scarf']) assert.equal(fatosPresentes0101(fato,trocadas),false,fato)
  const lugar='tabletop at dawn, soft early light'
  assert.equal(semLugarRepetido0101('Tiny robot unfolds a paper ladder, clay animation, '+lugar,lugar),'Tiny robot unfolds a paper ladder, clay animation')
  assert.equal(semLugarRepetido0101('White horse gallops, red mane,','black sand beach'),'White horse gallops, red mane')
  assert.equal(semLugarRepetido0101(lugar,lugar),'tabletop at dawn')
}

// As quatro escritas correm juntas: a completa vence a que chegou antes com um fato a menos.
async function quatroEscritas(...lista){
  let n=0
  const api=createOfflineLoader({globals})(mod)
  const chamar=async c=>{
    const {name}=c.response_format.json_schema
    if(name==='leitura_historia_3112') return okHistoria
    if(name==='leitura_ideia_3112') return okIdeia
    if(!visual(c)) return JSON.stringify({...resposta,kind:'story',lettering:undefined})
    const qual=++n
    await new Promise(r=>setTimeout(r,qual*20))
    return JSON.stringify(lista[qual-1]??resposta)
  }
  const r=await api.disputar3112({casa:true,emPe0101:true,longa:true,lerVisual:true,somenteVisual:false,inicioDaRota:Date.now(),
    ideia,lingua:'en',faixa:{min:34,max:48},prazoMs:35000,chamar},async()=>velho)
  return {r,n}
}
{
  const semSete={...resposta,s2:pessoa+' watches the steam rise'}
  const copo={...resposta,s1:resposta.s1.replace('round glasses','a round glass')}
  const comprida={...resposta,l3:resposta.l3+' '+resposta.l2+' '+resposta.l1}
  for (const ruim of [semSete,copo,comprida]) {
    const {r,n}=await quatroEscritas(ruim,ruim,resposta,ruim), h=r.historia??r.meta?.historia
    assert.equal(h.ok,true,JSON.stringify(h)); assert.equal(h.vencedora,3); assert.ok(!h.segunda); assert.equal(n,4)
  }
  const {r,n}=await quatroEscritas(semSete,semSete,semSete,semSete), h=r.historia??r.meta?.historia
  assert.equal(n,5); assert.equal(h.segunda.motivo,'visual'); assert.equal(h.ok,true)
  const nao={...resposta,kind:'other'}, outra=await quatroEscritas(semSete,nao,nao,nao)
  assert.equal(outra.n,5)
  const nenhuma=await quatroEscritas(nao,nao,nao,nao)
  assert.equal(nenhuma.n,4); assert.equal((nenhuma.r.historia??nenhuma.r.meta?.historia).motivo,'other')
}
console.log('PASS régua dos fatos, lugar uma vez só e a melhor das quatro escritas')

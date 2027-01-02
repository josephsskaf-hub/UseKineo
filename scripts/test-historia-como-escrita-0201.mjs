// node scripts/test-historia-como-escrita-0201.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { modoComoEscrita0201 } from './test-support/modos-historia-0101.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'

const modelos = JSON.parse(readFileSync(new URL('./test-support/respostas-pedido-longo-0201.json',import.meta.url)))
// A barra separa os trechos que a leitura reconhece, nunca vai ao escritor.
const grupos = [
  ['pt', 'Uma caixa azul no rio', 'Um carteiro e um papagaio',
    'Abri uma caixa e o vento levou minha carta.|Ela caiu no rio.|Recuperei a carta numa rede.',
    'Um carteiro assobia e um papagaio responde.|Cai uma chave do bico da ave.|O carteiro abre a gaiola e a solta.',
    'Uma costureira corta uma manga.|A tesoura quebra e ela acha um alfinete.|Ela prende a manga e a cliente desfila.',
    'Uma capivara se aproxima da ponte.|Um galho estala e ela mergulha.|Nada e sai ao lado da ponte.'],
  ['es', 'Una vasija con un río', 'Una ciclista y una oveja',
    'Saqué la vasija del horno.|Una grieta dibujaba un río.|Pinté un puente y la puse en mi ventana.',
    'Una ciclista toca el timbre ante una oveja.|Se suelta la cadena.|La oveja la guía a pie al taller.',
    'Un jardinero deja caer una semilla.|Una hormiga se la lleva.|Él la sigue y riega junto al hormiguero.',
    'Una abuela teje y se le cae la lana.|Un gato atrapa el ovillo.|Ella recoge el hilo y el gato duerme sobre la bufanda.'],
  ['fr', 'Une pie et un paquet', 'Un berger dans la brume',
    'Je pose un paquet sur le banc.|Une pie ouvre le paquet en tirant le ruban.|Je partage les graines avec la pie.',
    'Un berger suit le son de la cloche.|Un mouton sort du brouillard.|Il tend la main et tout le troupeau arrive.',
    'Une goutte tombe sur la toile du port.|La peinture coule.|La peintre tourne la toile et en fait une forêt.',
    'Un facteur perd son chapeau en descendant du train.|Il tombe sur une valise.|Une voyageuse le lui rend.'],
  ['de', 'Eine Truhe im alten Garten', 'Eine Geigerin am Brunnen',
    'Ich öffne eine Truhe und finde einen Schlüssel.|Er passt zum Gartentor.|Ich öffne es und sehe meinen alten Wagen.',
    'Eine Geigerin spielt und ein Hund hebt die Pfote.|Er dreht sich weiter, als sie aufhört.|Sie spielt für ihn.',
    'Ein Fischer wirft sein Netz aus.|Sein Hut fliegt ins Wasser.|Er holt den Hut mit dem Netz zurück.',
    'Eine Gärtnerin findet einen Brief unter einem Stein.|Sie schützt ihn vor Regen.|Unter dem Dach liest sie ihn.'],
  ['ru', 'Белка и сапог', 'Смотритель маяка',
    'Я снял сапог и из него выпала шишка.|Белка схватила шишку.|Я протянул руку и получил орех.',
    'Смотритель зажигает фонарь.|Ветер захлопывает дверь.|Он открывает окно и луч освещает лодку.',
    'Гончар ставит чашку и кошка толкает её.|Гончар ловит чашку.|Кошка засыпает у него на коленях.',
    'Почтальон роняет письмо в лужу.|Пёс хватает письмо.|Почтальон зовёт пса и пёс отдаёт письмо хозяйке.'],
  ['en', 'A fox beside a basket', 'A fiddler and a sparrow',
    'A fox nudges a basket lid.|The lid opens and the fox bolts.|She comes back for a pear.',
    'A fiddler finds his case empty.|A sparrow whistles his lost tune.|He whistles back and the flock answers.',
    'A baker rolls his cart downhill.|A wheel breaks loose.|He chases it into his own bakery.',
    'A tug pulls a raft.|The rope snaps and a wave swings the raft around.|The captain ties it to a red buoy.'],
]
const mod = 'lib/historia3112.ts', aux = 'lib/historiaComoEscrita0201.ts'
const globals = {AbortController,AbortSignal,setTimeout,clearTimeout}
const load = createOfflineLoader({globals})
const h = load(mod)
const mocks = Object.fromEntries([...readFileSync(mod,'utf8').matchAll(/from '(\.\/[^']+)'/g)].map(([,id])=>[id,load('lib/'+id.slice(2))]))
const escrita = [1,2,3].map(n=>({voice:[n],shot:[n]}))
const idiomas = ['pt','es','fr','de','ru','en']
const inventada = ['Desde aquele dia o carteiro sempre prometeu voltar para casa cedo.',
  'Desde entonces siempre había guardado aquel secreto para toda su familia de Madrid.',
  'Depuis ce jour il avait toujours gardé cette promesse pour sa famille.',
  'Seit diesem Tag hat er zu Hause jeden Abend ein neues Fest versprochen.',
  'С тех пор он каждый день обещал своей семье вернуться к ним пораньше.',
  'Since that day the baker has kept a secret promise to his family.']
function caso(i, n, tema=false) {
  const [lingua,t,u,...ideias] = grupos[i]
  const events = tema ? [] : ideias[n].split('|')
  const ideia = tema ? [t,u][n] : events.join(' ')
  const [fala,cenas,objetos] = modelos[i+1+n*6]
  const [l1,l2,l3] = fala.split('|'), [place,s1,s2,s3] = cenas.split('|')
  const visual = n === 3 && !tema
  const given = tema ? 'only a theme' : visual ? '1: '+s1+'\n2: '+s2+'\n3: '+s3 : [s1,s2,s3].join('. ')
  const props = objetos.split('|')
  const map = {start:'The lead '+place,props,present:'',counts:'Exactly one '+props[0],states:['','',''],changes:[]}
  const boa = {kind:visual?'visual':'story',given,object:props[0],why:s3,pose:'moving',arrival:'none',
    place,s1,s2,s3,l1,l2,l3,map,...(!tema&&{coverage:escrita}),...(visual&&{lettering:[]})}
  const ruim = {...boa,l2:inventada[i],coverage:[escrita[0],{voice:[],shot:[2]},escrita[2]]}
  return {lingua,ideia,events,visual,boa,ruim}
}
async function contar(api,c,primeira=c.boa,segunda=c.boa,op={}) {
  const chamadas=[],conferidas=[]
  const r=await api.escreverHistoria3112({
    casa:true,historia_3112:true,emPe0101:true,ideia:c.ideia,lingua:c.lingua,
    faixa:{min:34,max:48},prazoMs:20000,lerVisual:true,somenteVisual:c.visual,
    conferir:async s=>{conferidas.push(s);return null},
    chamar:async b=>{
      const nome=b.response_format.json_schema.name
      chamadas.push(b)
      if(nome==='leitura_ideia_3112')return JSON.stringify({kind:c.boa.kind,minor:false,
        ...(b.response_format.json_schema.schema.properties.events&&{events:c.events})})
      if(nome==='leitura_historia_3112')return '{"minor":false}'
      if(nome==='leitura_cobertura_0201') {
        const itens=op.recontagem===undefined?escrita:op.recontagem
        if(!itens)return null
        return JSON.stringify(Object.fromEntries(itens.map((item,j)=>['e'+(j+1),item])))
      }
      assert.equal(nome,'historia_3112')
      const d=b.messages.length>2?segunda:primeira
      return typeof d==='string'?d:JSON.stringify(d)
    },...op})
  const escritas=chamadas.filter(b=>b.response_format.json_schema.name==='historia_3112')
  return {...r,escritas,conferidas,chamadas}
}
function saida(r,c,d=c.boa) {
  assert.equal(r.historia.motivo,'ok',c.ideia+' '+JSON.stringify(r.historia))
  for(const t of [d.l1,d.l2,d.l3,d.s1,d.s2,d.s3])assert.ok(r.script.includes(t),t)
  assert.equal(r.conferidas.at(-1),r.script)
  assert.ok(r.mapa)
}
const semCobertura=createOfflineLoader({globals,mocks,source:modoComoEscrita0201('off')})(mod)
async function mesmoTema(api,c){
  const a=await contar(api,c),b=await contar(semCobertura,c)
  assert.equal(JSON.stringify(a.escritas),JSON.stringify(b.escritas))
  assert.equal(a.script,b.script)
  assert.equal(a.escritas.length,2)
}
for(const [i,lingua] of idiomas.entries()){
  for(const tema of [false,true])for(let n=0;n<(tema?2:4);n++){
    const c=caso(i,n,tema)
    assert.equal(c.lingua,lingua)
    assert.ok(c.ideia.length<=160)
    const r=await contar(h,c)
    saida(r,c)
    assert.equal(r.historia.tentativas,1)
    const b=r.escritas[0]
    assert.ok(r.chamadas[0].response_format.json_schema.schema.required.includes('events'))
    if(tema){
      await mesmoTema(h,c)
      assert.match(b.messages[0].content,/why: the secret of the story/)
      assert.equal(r.historia.enredo,false)
      const mal=await contar(h,c,{...c.boa,s1:c.boa.s1+' [wide]'})
      saida(mal,c)
      assert.equal(mal.historia.segunda.motivo,'formato')
    }else{
      assert.ok(b.response_format.json_schema.schema.required.includes('coverage'))
      assert.match(b.messages[0].content,/Name each actor by role or name/)
      assert.deepEqual({...r.historia.acontecimentos},{pedidos:3,narrados:3,mostrados:3})
      const salvo=await contar(h,c,c.ruim)
      saida(salvo,c)
      assert.equal(salvo.historia.segunda?.motivo,'cobertura',c.ideia+JSON.stringify(salvo.historia))
      assert.equal(salvo.escritas.length,r.escritas.length+1)
      assert.ok(!JSON.stringify(salvo.historia).includes(c.events[0]))
      assert.ok(salvo.escritas.at(-1).messages.at(-1).content.includes(c.events[1]))
    }
  }
}
console.log('PASS 24 enredos, incluindo 6 visuais, e 12 temas em seis línguas, com e sem correção')

const c=caso(5,0)
function provarRegras(api){
  const medir=a=>api.avaliarEventos0201(3,a).completa
  assert.ok(medir(escrita))
  assert.ok(!medir(escrita.slice(0,2)))
  assert.ok(!medir([escrita[1],escrita[0],escrita[2]]))
  assert.ok(!medir([escrita[0],{voice:[1],shot:[2]},escrita[2]]))
  assert.ok(!medir([escrita[0],{voice:[2],shot:[]},escrita[2]]))
  assert.ok(!medir([escrita[0],{voice:[2],shot:[1]},escrita[2]]))
  assert.ok(!medir([escrita[0],{voice:[2],shot:[3]},escrita[1]]))
  assert.ok(api.avaliarEventos0201(2,[{voice:[1,2],shot:[1,2]},escrita[2]]).completa)
  assert.ok(api.avaliarEventos0201(1,[{voice:[1,2,3],shot:[1,2,3]}]).completa)
  const visual=api.contarComoEscrita0201(load('lib/pedidoVisual0101.ts').escreverVisual0101(34,48),true)
  assert.doesNotMatch(visual,/invent a small|how often or since when|Two narrations in this voice/)
  assert.match(visual,/Add no backstory/)
}
provarRegras(load(aux))
function mutar(f,a,b) {
  return (p,t)=>{
    if(p!==f)return t
    assert.ok(t.includes(a),a)
    return t.replace(a,b)
  }
}
for(const [a,b] of [['voz.linhas === 3','true'],['cena.linhas === 3','true'],['n >= anterior','true'],
  ['.replace(/^why: .*$/m','.replace(/^abc$/m'],['Add no backstory','Allow backstory']]){
  const mut=createOfflineLoader({globals,source:mutar(aux,a,b)})(aux)
  assert.throws(()=>provarRegras(mut),assert.AssertionError,a)
}
const tortas = [
  ['curta',escrita.slice(1)], ['longa',[...escrita,escrita[2]]],
  ['repetida',[escrita[0],escrita[0],escrita[2]]],
  ['ordem',[escrita[1],escrita[0],escrita[2]]],
  ['zero',[escrita[0],{voice:[0],shot:[2]},escrita[2]]],
  ['tipo',undefined],
]
async function conferirFormulario(api, x, regra, coverage) {
  const primeira={...x.boa,coverage,why:'-',object:''}
  const resultado=await contar(api,x,primeira,'{')
  saida(resultado,x)
  assert.equal(resultado.historia.tentativas,1)
  assert.equal(resultado.historia.cobertura,regra)
  assert.equal(resultado.historia.formulario,'object.vazio')
  assert.deepEqual({...resultado.historia.acontecimentos},{pedidos:3,narrados:3,mostrados:3})
  const leitura=resultado.chamadas.filter(b=>b.response_format.json_schema.name==='leitura_cobertura_0201')
  assert.equal(leitura.length,1)
  const {parts,events}=JSON.parse(leitura[0].messages[1].content)
  assert.deepEqual(Object.values(events),x.events)
  assert.equal(parts.length,3)
  for (const {voice,shot,part} of parts) {
    assert.equal(voice,x.boa['l'+part])
    assert.ok(shot.includes(x.boa['s'+part]))
  }
  assert.ok(!JSON.stringify(resultado.historia).includes(x.events[0]))
}
for(let i=0;i<6;i++)for(const n of [0,3]) {
  const x=caso(i,n)
  for(const [regra,coverage] of tortas)await conferirFormulario(h,x,regra,coverage)
}
const anteriorCampos=createOfflineLoader({globals,mocks,source:fonteGit('cbbf0aebf').fonte})(mod)
for(const [k,v,regra] of [['why','-','why.traco'],['why','','why.vazio'],['object','-','object.traco']]){
  const d={...c.boa,[k]:v}
  const anterior=await contar(anteriorCampos,c,d,d)
  assert.equal(anterior.historia.detalhe,'campos')
  const atual=await contar(h,c,d,d)
  saida(atual,c)
  assert.equal(atual.historia.formulario,regra)
  assert.equal(atual.chamadas.length,4)
}
for(const [k,v,regra] of [['l2','','l2.vazio'],['s3','-','s3.traco'],['pose','inválida','pose.enum'],['s1',null,'s1.tipo'],['dado privado','x','json.extra']]){
  const d={...c.boa,[k]:v}
  const r=await contar(h,c,d,d)
  assert.equal(r.script,null)
  assert.equal(r.historia.formulario,regra)
  assert.ok(!JSON.stringify(r.historia).includes('dado privado'))
}
const torta={...c.boa,coverage:escrita.slice(1)}
saida(await contar(h,c,torta,'{',{recontagem:null}),c)
const omissa={...c.ruim,coverage:escrita.slice(1)}
const refeita=await contar(h,c,omissa,c.boa,{recontagem:c.ruim.coverage})
saida(refeita,c)
assert.equal(refeita.historia.segunda.motivo,'cobertura')
assert.equal((await contar(h,c,torta,torta,{conferir:async()=> 'moderacao'})).script,null)
for(const [de,para] of [
  ['interno && (cobrirEventos(p)', 'false && (cobrirEventos(p)'],
  ['defeito && referencia.length','false && referencia.length'],
  ['relato.cobertura = defeito','relato.cobertura = "outra"'],
  ['relida ?? d.coverage','d.coverage'],
]) {
  const api=createOfflineLoader({globals,mocks,source:mutar(mod,de,para)})(mod)
  await assert.rejects(()=>conferirFormulario(api,c,...tortas[0]),assert.AssertionError,de)
}
console.log('PASS 12 ideias x 6 formulários, releitura, falha, omissão real, registro, moderação e mutantes')
async function desempate(api){
  const fraca={...c.ruim,coverage:[escrita[0],{voice:[],shot:[]},{voice:[],shot:[]}]}
  const melhor={...c.boa,coverage:[escrita[0],{voice:[2],shot:[]},escrita[2]]}
  for(const [a,b] of [[fraca,melhor],[melhor,fraca],[melhor,'{']]){
    const r=await contar(api,c,a,b)
    assert.equal(r.historia.tentativas,2)
    saida(r,c,melhor)
    assert.deepEqual({...r.historia.acontecimentos},{pedidos:3,narrados:3,mostrados:2})
  }
}
await desempate(h)
for(const [a,b] of [['!avaliacao.completa','false'],['.nota <= primeira.nota','.nota > primeira.nota']]){
  const api=createOfflineLoader({globals,mocks,source:mutar(mod,a,b)})(mod)
  await assert.rejects(()=>desempate(api),assert.AssertionError,a)
}
for(const [resposta,motivo,detalhe] of [
  ['{','json','sintaxe'],['{}','json','campos'],
  [{...c.boa,s1:c.boa.s1+' [wide]'},'formato','estrutura'],
  [{...c.boa,s2:'The red fox runs '.repeat(20)},'formato','pista'],
  [{...c.boa,l2:'The fox runs.'},'tamanho','piso'],
]){
  const falha=await contar(h,c,resposta,resposta)
  assert.equal(falha.historia.motivo,motivo)
  assert.equal(falha.historia.detalhe,detalhe)
}
const veto=await contar(h,c,c.ruim,c.boa,{conferir:async()=> 'moderacao'})
assert.equal(veto.script,null)
assert.equal(veto.historia.motivo,'moderacao')
console.log('PASS cobertura por linha, ordem, tema, melhor das duas, moderação e mutantes')

const pedidos=JSON.parse(readFileSync(new URL('./test-support/pedidos-longos-0201.json',import.meta.url))).filter(p=>p.acontecimentos)
async function prazo(source,demora=9200,indice=27,torta=false){
  const {texto:ideia,lingua,acontecimentos}=pedidos[indice]
  assert.ok(ideia.length>2000)
  const [fala,cenas,objetos]=modelos[indice]
  const [l1,l2,l3]=fala.split('|'),[place,s1,s2,s3]=cenas.split('|')
  const escritaLonga={kind:'story',given:acontecimentos.join(' '),why:s3,object:objetos.split('|')[0],
    arrival:'none',pose:'moving',place,s1,s2,s3,l1,l2,l3,coverage:[1,1,2,2,3].map(voice=>({voice,shot:voice}))}
  if(torta)escritaLonga.coverage.pop()
  let agora=1800,resultado
  const fila=new Map()
  const tempo={AbortController,AbortSignal,Date:{now:()=>agora},
    setTimeout(fn,ms){const id={};fila.set(id,{fn,t:agora+ms});return id},
    clearTimeout(id){fila.delete(id)}}
  const api=createOfflineLoader({globals:tempo,source,mocks})(mod)
  const chamar=async(b,ms,sinal)=>{
    if(b.response_format.json_schema.name==='leitura_historia_3112')return '{"minor":false}'
    if(b.response_format.json_schema.name==='leitura_cobertura_0201')
      return JSON.stringify(Object.fromEntries([1,1,2,2,3].map((n,i)=>['e'+(i+1),escrita[n-1]])))
    return new Promise(resolve=>{
      const id=tempo.setTimeout(()=>resolve(JSON.stringify(escritaLonga)),demora)
      sinal.addEventListener('abort',()=>{fila.delete(id);resolve(null)},{once:true})
    })
  }
  const historia={tipo:'historia',minor:false,acontecimentos,virada:3}
  const disputa=api.disputar3112({casa:true,historia_3112:true,longa:true,emPe0101:true,ideia,
    lingua,faixa:{min:34,max:48},prazoMs:30000,inicioDaRota:0,pedidoLongo:{historia,ms:1800},limiteEspera:()=>2500,chamar},async()=>'anterior')
  disputa.then(r=>{resultado=r})
  for(let i=0;i<20;i++){
    await new Promise(resolve=>setImmediate(resolve))
    if(resultado)break
    const [id,{fn,t}]=[...fila].sort((a,b)=>a[1].t-b[1].t)[0]
    fila.delete(id)
    agora=t
    fn()
  }
  assert.equal(fila.size,0)
  if(torta&&resultado.script){
    assert.equal(resultado.historia.cobertura,'curta')
    assert.equal(resultado.historia.acontecimentos.mostrados,5)
  }
  return [resultado.historia.motivo,agora,!!resultado.script]
}
for(const i of [27,28,29])assert.deepEqual(await prazo(undefined,9200,i),['ok',11000,true],pedidos[i].nome)
assert.deepEqual(await prazo(undefined,9200,27,true),['ok',11000,true])
assert.deepEqual(await prazo(modoComoEscrita0201('off')),['atual_primeiro',4300,false])
assert.deepEqual(await prazo(mutar(mod,'pedido.pedidoLongo && comoEscrita(pedido)','false')),['atual_primeiro',4300,false])
const tarde=await prazo(undefined,17000)
assert.ok(!tarde[2]&&tarde[1]<=16000)
console.log('PASS espera pela história confirmada e teto original com relógio simulado')

const {fonte}=fonteGit('47c81e492')
const casa=load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const data=Date.now(),relogio={Date:class extends Date {static now(){return data}},performance:{now:()=>0}}
const sala=source=>salaHistoria({source,casa,ligado:{historia_3112:true},ideia:c.ideia,
  texto:'',velho:[c.boa.l1,c.boa.l2,c.boa.l3].join(' '),okIdeia:'{"kind":"story","minor":false}',okHistoria:'{"minor":false}',relogio})
const publicado=sala(fonteGit('cbbf0aebf').fonte)
const antes=sala(fonte),atual=sala(),off=sala(modoComoEscrita0201('off'))
const recibo=r=>JSON.stringify([r.res,r.luna.map(([p])=>p),r.atuais.map(([p])=>p),r.saidas.map(s=>s.text),r.meta?.historia])
for(const [b,op,post] of [[{},{user:{id:'u',email:'externo@example.org'}},atual],[{como_cliente:true},{},atual],[{historia_3112:false},{},atual],[{},{},off]]){
  for(const a of [c,caso(5,3),caso(5,0,true)]){
    const {coverage,map,...dados}=a.boa
    dados.l1=dados.l1.replace(/\.$/,'')+(a.visual?' near the edge of the bay.':' at the edge of the field.')
    const texto=JSON.stringify(post===off?{...dados,map}:dados)
    const topic=a.visual?'A small blue tugboat tows a raft. The line breaks and the raft turns. The skipper moors it at a buoy.':a.events.length?'A frightened fox runs away from a basket, then returns to eat fruit.':a.ideia
    const args=[{topic,...b},{...op,leituraIdeia:JSON.stringify({kind:dados.kind,minor:false}),
      nova:()=>({choices:[{finish_reason:'stop',message:{content:texto}}]})}]
    const base=await antes(...args),agora=await post(...args)
    assert.equal(agora.meta?.historia?.motivo,'ok',JSON.stringify(agora.meta?.historia))
    assert.equal(recibo(agora),recibo(base))
    if(post!==off)assert.equal(recibo(agora),recibo(await publicado(...args)))
  }
}
console.log('PASS pedidos, saídas e recibos iguais a 47c81e492 para cliente, como_cliente, sem ensaio e off')

const final={...c.boa,l1:'A hungry fox in the field nudges the lid of a tightly closed wicker basket.'}
const desvio={...c.ruim,l1:final.l1}
let escritas=0
const r=await atual({},{
  leituraIdeia:JSON.stringify({kind:'story',minor:false,events:c.events}),
  nova:()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(++escritas<=2?desvio:final)}}]})
})
assert.equal(r.meta?.historia?.motivo,'ok',JSON.stringify(r.meta?.historia))
assert.equal(r.meta.historia.segunda.motivo,'cobertura')
assert.equal(escritas,3)
assert.ok(r.res.body.script.includes(final.l2))
assert.ok(!r.res.body.script.includes(desvio.l2))
assert.ok(r.saidas.some(m=>m.text.includes(final.l3)))
console.log('PASS correção com moderação e entrega pela rota')

// O relógio começa na entrada da rota. Cada promessa de fornecedor respeita o aborto.
async function reserva(source,{atual=21000,correcao=2000,revisao=100,erro=false,recusa=false,
    recusaNova=false,visual=false,marca=false,marcaSaida=false,inverter=false,leitura,escritaMs=3000,conferencia=100}={}){
  let agora=900,resultado,falha
  const fila=new Map(),moderadas=[]
  const tempo={AbortController,AbortSignal,Date:{now:()=>agora},
    setTimeout(fn,ms){const id={};fila.set(id,{fn,t:agora+ms});return id},
    clearTimeout(id){fila.delete(id)}}
  const depois=(ms,v,signal)=>new Promise(resolve=>{
    const id=tempo.setTimeout(()=>resolve(v),ms)
    signal.addEventListener('abort',()=>{fila.delete(id);resolve(null)},{once:true})
  })
  const x=visual?caso(5,3):c
  const melhor={...x.boa,coverage:[escrita[0],{voice:[2],shot:[]},escrita[2]]}
  const [a,b]=inverter?[melhor,x.ruim]:[x.ruim,melhor]
  const api=createOfflineLoader({globals:tempo,source,mocks})(mod)
  const escritas0201={recusou:false,pendentes:[]}
  const chamar=async(corpo,ms,sinal)=>{
    switch(corpo.response_format.json_schema.name){
      case 'leitura_ideia_3112':return JSON.stringify({kind:x.boa.kind,minor:false,events:x.events})
      case 'leitura_historia_3112':return '{"minor":false}'
      case 'leitura_dano_0101':return '{"harm":false,"exposure":false}'
      case 'leitura_cobertura_0201':return depois(leitura,JSON.stringify({e1:escrita[0],e2:escrita[1],e3:escrita[2]}),sinal)
      case 'historia_3112':{
        if(corpo.messages.length===2)return depois(escritaMs,JSON.stringify(leitura===undefined?a:
          {...x.boa,why:'-',coverage:leitura?escrita.slice(1):escrita}),sinal)
        if(recusaNova){escritas0201.recusou=true;return null}
        return depois(correcao,JSON.stringify(b),sinal)
      }
    }
    throw Error('chamada inesperada')
  }
  const pedido={casa:true,historia_3112:true,emPe0101:true,ideia:x.ideia,lingua:x.lingua,
    faixa:{min:34,max:48},inicioDaRota:0,prazoMs:32000,lerVisual:true,somenteVisual:visual,
    violenciaCrua0201:marca,escritas0201,chamar,
    conferir:async(s,resta,menor,sinal)=>{
      await depois(moderadas.length?revisao:conferencia,null,sinal)
      if(!sinal.aborted)moderadas.push(s)
      return marcaSaida?'violencia':null
    }}
  const antiga=async sinal=>{
    await depois(atual-agora,null,sinal)
    if(erro)throw Error('reserva indisponível')
    return recusa?{choices:[{finish_reason:'content_filter',message:{content:null}}]}:'reserva'
  }
  api.disputar3112(pedido,antiga).then(r=>{resultado=r},e=>{falha=e})
  for(let i=0;i<40;i++){
    await new Promise(resolve=>setImmediate(resolve))
    if(resultado||falha)break
    const [id,{fn,t}]=[...fila].sort((a,b)=>a[1].t-b[1].t)[0]
    fila.delete(id)
    agora=t
    fn()
  }
  if(falha)throw falha
  assert.ok(resultado)
  assert.equal(fila.size,0)
  const {script,historia}=resultado
  if(script)assert.ok(moderadas.includes(script))
  return [agora,script?(script.includes(melhor.l2)?'melhor':'primeira'):'reserva',historia.acontecimentos?.mostrados]
}
for (const [leitura,ms] of [[0,10900],[600,10900],[1200,11100],[2600,11900]]) {
  const r=await reserva(undefined,{atual:2000,escritaMs:9000,conferencia:1000,leitura})
  assert.deepEqual(r,[ms,'melhor',leitura>2000?undefined:3])
  console.log('Cobertura, ms de leitura e de entrega',leitura,ms)
}
const revisao=fonteGit('614167fc3').fonte
await assert.rejects(()=>reserva(revisao,{atual:2000,erro:true}),/reserva indisponível/)
assert.equal((await reserva(revisao))[0],21000)
for(const visual of [true,false]) {
  for(const atual of [2000,9000]) {
    const [ms,qual]=await reserva(undefined,{atual,erro:true,visual})
    assert.ok(ms<=16000)
    assert.equal(qual,'melhor')
  }
  assert.deepEqual(await reserva(undefined,{visual}),[16000,'melhor',2])
  assert.deepEqual(await reserva(undefined,{visual,inverter:true}),[16000,'melhor',2])
  assert.deepEqual(await reserva(undefined,{visual,correcao:22000}),[16000,'primeira',3])
  assert.deepEqual(await reserva(undefined,{visual,revisao:22000}),[16000,'primeira',3])
}
assert.deepEqual(await reserva(undefined,{marca:true}),[16000,'melhor',2])
assert.deepEqual(await reserva(undefined,{marcaSaida:true}),[16000,'melhor',2])
assert.equal((await reserva(undefined,{marcaSaida:true,atual:15000,recusa:true}))[1],'reserva')
for(const atual of [2000,9000,15999]){
  assert.equal((await reserva(undefined,{atual,recusa:true}))[1],'reserva')
}
assert.equal((await reserva(undefined,{atual:4000,recusaNova:true}))[1],'reserva')
await assert.rejects(()=>mesmoTema(createOfflineLoader({globals,mocks,
  source:mutar(mod,'temaSemEventos: true','temaSemEventos: false')})(mod),caso(5,0,true)),assert.AssertionError)
await assert.rejects(()=>reserva(mutar(mod,"if (comoEscrita(pedido) && 'erro' in resposta) return true",''),
  {atual:2000,erro:true}),/reserva indisponível/)
assert.notEqual((await reserva(mutar(mod,'if (aprovada && !relato.trava_menor) return entregar()','')))[1],'melhor')
assert.notEqual((await reserva(mutar(mod,'let ate = limitada ?','let ate = false ?')))[0],16000)
console.log('PASS 614167fc3 reproduz perda e 21 s. Reserva, moderação, teto, recusas e tema com mutantes')

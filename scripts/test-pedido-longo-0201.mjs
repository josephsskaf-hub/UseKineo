// node scripts/test-pedido-longo-0201.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'
import { modoPedidoLongo0201 } from './test-support/modos-historia-0101.mjs'

const casos = JSON.parse(readFileSync(new URL('./test-support/pedidos-longos-0201.json',import.meta.url)))
const positivos = casos.filter(c=>c.acontecimentos), negativos = casos.filter(c=>c.tipo)
const globals = {AbortController,AbortSignal,setTimeout,clearTimeout}
const load = createOfflineLoader({globals})
const casa = load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const mod = 'lib/pedidoLongo0201.ts'
const h = load('lib/historia3112.ts'), longo = load(mod)
const corpo = {engine:'cinematic_ai', historia_3112:true}
const conferir = (a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b))
const classe = c => ({tipo:c.tipo??'historia',minor:false,acontecimentos:c.acontecimentos??[],virada:c.tipo?0:3,
  premissa:'',personagens:[],lugar:'',inicio:'',falas:[],estilo:'',regras:[],fim:c.acontecimentos?.at(-1)??''})
const coverage = [{voice:1,shot:1},{voice:0,shot:1},{voice:2,shot:2},{voice:0,shot:2},{voice:3,shot:3}]
const numeros = {pedidos:5,narrados:3,mostrados:5}
const p = positivos[0]
const resposta = {kind:'story',given:p.acontecimentos.join('. '),why:'A gust catches the kite.',object:'red kite',
  pose:'moving',arrival:'none',place:'on the flat rooftop beside a wooden shed under pale clouds',
  l1:'I took my red kite from the box on the roof.',
  l2:'The kite caught on a weather vane high above my head.',
  l3:'I finally freed my kite and flew it from the old brick chimney.',
  s1:'A tall woman in blue lifts the red kite from the box as wind pulls the string free',
  s2:'The red kite hooks the weather vane and the woman climbs onto the higher roof',
  s3:'The woman frees the red kite and flies the kite beside the chimney',
  map:{start:'one woman in blue beside a closed box',props:['one box beside the shed','one red kite inside the box','one weather vane above the shed','one chimney on the roof'],
    present:'',counts:'one woman and one kite',states:['the box stays empty','the kite is on the vane','the kite flies above the roof'],changes:[]},coverage}
const velho = [resposta.l1,resposta.l2,resposta.l3].join(' ')
const abrir = source=>salaHistoria({source,casa,ideia:p.texto,ligado:corpo,texto:JSON.stringify(resposta),velho,
  okIdeia:'{"kind":"other","minor":false}',okHistoria:'{"minor":false}'})
const post=abrir(), base=abrir(modoPedidoLongo0201('off'))
const nome = ([c])=>c.response_format.json_schema.name
const op = c=>({lerPedido:()=>JSON.stringify(classe(c))})
const modelos = JSON.parse(readFileSync(new URL('./test-support/respostas-pedido-longo-0201.json',import.meta.url)))
function simular(c) {
  if(c===p)return resposta
  const [fala,cenas,objetos]=modelos[positivos.indexOf(c)]
  const [place,s1,s2,s3]=cenas.split('|'),[l1,l2,l3]=fala.split('|'),props=objetos.split('|')
  const map={start:'The lead '+place,props,present:'',counts:'Exactly one '+props[0].replace(/^(?:a |one )/,''),states:['','',''],changes:[]}
  return {kind:'story',given:[s1,s2,s3].join('. '),why:s2,object:props[0],pose:'moving',arrival:'none',
    place,s1,s2,s3,l1,l2,l3,map,coverage:coverage.map(({shot})=>({voice:shot,shot}))}
}
const prepara = (c,lingua=c.lingua)=>({topic:c.texto,language:lingua})
assert.equal(positivos.length,30)
assert.equal(negativos.length,12)
assert.equal(new Set(positivos.map(c=>c.lingua)).size,6)
const quedas=[]
for(const c of positivos) {
  assert.ok(c.texto.length>=300&&c.texto.length<=4000)
  let moderada
  const primeira=simular(c)
  // Um caso conserva a primeira redação que a guarda de idioma rejeitou e oferece outra na mesma disputa.
  const roteiro=c.nome==='A encomenda'?{...primeira,
    l1:'O padeiro acabou de fechar a caixa do bolo da vizinha.',
    l2:'Quando a fita se rompeu, o bolo já estava escorregando da bandeja.',
    l3:'Ele segurou a bandeja com as duas mãos e entregou o bolo inteiro à vizinha.'}:primeira
  let n=0
  const nova=()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(n++?roteiro:primeira)}}]})
  const r=await post(prepara(c),{...op(c),nova,usoPedido:{completion_tokens:123},moderarTema:args=>{moderada=args.text}})
  assert.equal(moderada,c.texto,c.nome)
  assert.equal(r.luna.filter(l=>nome(l)==='leitura_pedido_0201').length,1,c.nome+JSON.stringify(r.luna.map(nome)))
  assert.equal(r.luna.filter(l=>nome(l)==='leitura_ideia_3112').length,0,c.nome)
  const [leitura,opts]=r.luna.find(l=>nome(l)==='leitura_pedido_0201')
  assert.equal(opts.timeout,2500)
  assert.equal(leitura.reasoning_effort,'none')
  assert.equal(leitura.response_format.json_schema.strict,true)
  assert.match(leitura.messages[0].content,/HUMAN child/)
  const escritas=r.luna.filter(l=>nome(l)==='historia_3112')
  assert.ok(escritas.length>=2,c.nome)
  const [escrita]=escritas[0]
  const [system,user]=escrita.messages.map(m=>m.content)
  assert.match(system,/beginning, turn .* requested ending/)
  assert.match(system,/first-person experiences/)
  assert.match(system,/Empty fields mean no request/)
  assert.ok(escrita.response_format.json_schema.schema.required.includes('map'))
  assert.ok(escrita.response_format.json_schema.schema.required.includes('coverage'))
  conferir(JSON.parse(user.match(/<idea>(.*)<\/idea>/s)[1]),classe(c))
  if(r.meta?.escritor!=='historia_3112')quedas.push([c.nome,r.meta?.historia?.motivo,r.meta?.historia?.palavras,r.meta?.historia?.letras])
  else {
    if(![primeira,roteiro].some(d=>r.res.body.script.includes(d.l3)))quedas.push([c.nome,roteiro.l3,r.res.body.script.slice(-115)])
    if(!r.saidas.some(x=>x.text.includes(roteiro.map.start)))quedas.push([c.nome,'mapa'])
    assert.equal(r.meta.historia.acontecimentos.pedidos,5)
    assert.equal(r.meta.historia.tokens_ideia,123)
  }
  if(c===p) {
    assert.equal(r.meta?.escritor,'historia_3112',JSON.stringify(r.meta?.historia))
    conferir(r.meta.historia.acontecimentos,numeros)
    assert.ok(r.res.body.script.includes(resposta.l3))
    assert.ok(r.saidas.some(x=>x.text.includes(resposta.s2)))
    assert.ok(!JSON.stringify(r.eventos).includes(c.acontecimentos[0]))
    assert.ok(!('original_idea' in r.meta || 'script_head' in r.meta))
  }
}
assert.deepEqual(quedas,[])
console.log('PASS 30 entradas em seis línguas, moderação integral, primeira pessoa, mapa e contagens')
const recibo = r=>[r.res.status,r.res.body.script,r.atuais.map(([c])=>c),r.luna.filter(l=>nome(l)!=='leitura_pedido_0201').map(([c])=>c),r.saidas.map(s=>s.text)]
for(const c of negativos){
  const atual=await post(prepara(c),op(c)), antes=await base(prepara(c),op(c))
  conferir(recibo(atual),recibo(antes))
  assert.ok(!atual.meta?.historia?.acontecimentos)
}
for(const b of [{como_cliente:true},{historia_3112:false},{}]){
  const opts={...op(p),...(!Object.keys(b).length&&{user:{id:'externo',email:'test@example.org'}})}
  const r=await post(b,opts)
  assert.ok(!r.luna.some(l=>nome(l)==='leitura_pedido_0201'))
  conferir(recibo(r),recibo(await base(b,opts)))
}
for(const lerPedido of [()=>'{',()=>{throw Error('offline')},()=>JSON.stringify({...classe(p),tipo:'outro'})]){
  conferir(recibo(await post({},{lerPedido})),recibo(await base({})))
}
const barrada=await post({},{...op(p),barra:true})
assert.notEqual(barrada.meta?.escritor,'historia_3112')
assert.ok(barrada.saidas.length)
console.log('PASS 12 exclusões, erro, dúvida, conta comum, como_cliente e veto na saída')
const relogio={agora:0,pendentes:new Set()}
const falso={...globals,Date:class extends Date{static now(){return relogio.agora}},
  setTimeout:(f,ms)=>{const t={f,ms};relogio.pendentes.add(t);return t},clearTimeout:t=>relogio.pendentes.delete(t)}
const verificar = async m=>{
  const ler=async (d,ideia=p.texto)=>m.iniciarPedidoLongo0201(ideia,'',async()=>1,async()=>({texto:JSON.stringify(d)}))
  const d=classe(p), {pedido}=await ler(d)
  assert.ok(pedido)
  conferir(m.cobertura0201(pedido,coverage),numeros)
  for(const [i,parte] of [[1,{shot:0,voice:0}],[2,{shot:2,voice:0}],[0,{voice:0,shot:1}],[4,{voice:0,shot:3}],[1,{voice:0,shot:3}],[0,{voice:3,shot:1}]]){
    assert.equal(m.cobertura0201(pedido,coverage.with(i,parte)),null)
  }
  for(const tipo of ['outro','anuncio_ou_dicas','conversa_com_falas','texto_para_ler_igual'])
    assert.equal((await ler({...d,tipo})).pedido,undefined)
  assert.equal((await ler({...d,minor:null})).pedido,undefined)
  const semFatos={...d,acontecimentos:[],virada:0,fim:''}
  assert.equal((await ler(semFatos)).pedido,undefined)
  assert.ok((await ler({...semFatos,premissa:p.nome})).pedido)
  const original='A porta “VERDE”\n   ficou fechada. Uma menina disse ‘voltei’.'
  const trecho='a PORTA "verde" ficou fechada.'
  const dados={...d,virada:0,acontecimentos:[trecho],personagens:['Uma menina'],falas:["'voltei'"],regras:['inventada']}
  for(const campo of ['premissa','lugar','inicio','fim','estilo']){
    const extrair=async valor=>{
      const {pedido}=await ler({...dados,[campo]:valor},original)
      assert.ok(pedido,'trechos equivalentes devem passar')
      return pedido.historia
    }
    const valida=await extrair(trecho)
    assert.equal(valida[campo],trecho)
    conferir(valida.falas,["'voltei'"])
    conferir(valida.regras,[])
    for(const falso of ['A porta abriu','a porta verde ficou fechada.',trecho+'!','Uma menína'])
      assert.equal((await extrair(falso))[campo],'',campo)
  }
  assert.equal((await ler({...semFatos,premissa:'a new ending'})).pedido,undefined)
  assert.equal((await ler({...d,acontecimentos:d.acontecimentos.with(1,'injected')})).pedido,undefined)
  const b=positivos.at(-1).texto.split('\n\n')
  assert.equal(m.blocosUnicos0201('First\nSecond\n\nFirst\nSecond'),'First\nSecond')
  assert.equal(m.blocosUnicos0201(b.join('\n\n')),b.slice(0,2).join('\n\n'))
  const repetido='The same wooden gate stands nearby. '.repeat(4)
  assert.equal(m.blocosUnicos0201('First\n'+repetido+'\nNext\n'+repetido),'First\n'+repetido+'\nNext')
  let iniciou=false,sinal
  const teste=m.iniciarPedidoLongo0201(p.texto,'',async()=>{iniciou=true;return 42},async(_c,_t,s)=>{sinal=s;return new Promise(()=>{})})
  assert.ok(iniciou)
  await Promise.resolve()
  const [timer]=relogio.pendentes
  assert.equal(timer.ms,2500)
  relogio.agora+=timer.ms
  timer.f()
  const r=await teste
  assert.equal(await r.atual(),42)
  assert.equal(r.pedido,undefined)
  assert.equal(r.limite(),0)
  assert.ok(sinal.aborted)
  assert.equal(relogio.pendentes.size,0)
}
const fonte=readFileSync(mod,'utf8')
const abrirModulo=t=>createOfflineLoader({globals:falso,source:(f,s)=>f===mod?t:s})(mod)
await verificar(abrirModulo(fonte))
for(const [de,para] of [["d?.tipo !== 'historia'","false"],['typeof d.minor','typeof true'],['fonte.includes(comparar(t))','true'],['!consta(valor)','false'],['.toLowerCase()',''],['.replace(/[“”„]/g',' .replace(/X/g'],['.replace(/\\s+/gu',' .replace(/X/g'],['!shot || !i','!i'],['i + 1 === p.historia.virada','false'],['shot < cena','false'],['voice < linha','false'],['if (vistos.has(chave))','if (false)'],['janela = 2500','janela = 4500']]){
  assert.ok(fonte.includes(de))
  await assert.rejects(verificar(abrirModulo(fonte.replace(de,para))),assert.AssertionError,de)
  relogio.pendentes.clear()
}
for(const n of [160,161,4000,4001])assert.equal(h.admitePedidoLongo0201(corpo,'a'.repeat(n),15,true),n===161||n===4000)
assert.equal(h.admitePedidoLongo0201(corpo,p.texto,30,true),false)
assert.equal(h.admitePedidoLongo0201({...corpo,script_mode:'verbatim'},p.texto,15,true),false)
console.log('PASS limites, cobertura, ordem, prazo, repetição e mutantes')

const arquivo='lib/historia3112.ts'
const fonteHistoria=readFileSync(arquivo,'utf8')
const mocks=Object.fromEntries([...fonteHistoria.matchAll(/from '(\.\/[^']+)'/g)].map(([,id])=>[id,load('lib/'+id.slice(2))]))
const carregar=(modo,de,para)=>createOfflineLoader({globals,mocks,source:modoPedidoLongo0201(modo,
  (f,t)=>f===arquivo&&de?t.replace(de,para):t)})(arquivo)
function portas(api,casa){
  const admite=t=>api.admitePedidoLongo0201(corpo,t,15,casa)
  assert.ok(admite(p.texto))
  for(const ordem of ['Leia exatamente como escrevi.','[Verse 1]','**[Chorus]**','Word for word:',
    'Eli: Which box did you leave?\nMia: The one in the hallway.','[00:01] Speaker 1: Where?\n[00:02] Speaker 2: Here.']){
    for(const n of [161,189,190,2000,2001,4000]){
      const texto=(ordem+'\n'+'I left my box near the garden gate.\n'.repeat(130)).slice(0,n)
      assert.equal(admite(texto),false,ordem+' '+n)
    }
  }
}
async function cancelar(api,casa,marca,ganha){
  const sinais=[]
  let aoConferir
  const json={...resposta}
  if(!casa)delete json.map
  const r=await api.disputar3112({pedidoLongo:{historia:classe(p),ms:10},longa:true,ideia:p.texto,
    casa,historia_3112:casa,lingua:'en',emPe0101:true,prazoMs:16000,faixa:{min:34,max:48},
    violenciaCrua0201:marca,escritas0201:{pendentes:[],recusou:false},
    chamar:async(c,ms,sinal)=>{
      const id=c.response_format.json_schema.name
      if(id==='leitura_dano_0101')return '{"harm":false,"exposure":false}'
      if(id==='leitura_historia_3112'){
        aoConferir=sinais.map(s=>s.aborted)
        return '{"minor":false}'
      }
      assert.equal(id,'historia_3112')
      if(sinais.push(sinal)===ganha)return JSON.stringify(json)
      return new Promise(resolve=>{
        const timer=setTimeout(()=>resolve(null),100)
        sinal.addEventListener('abort',()=>{clearTimeout(timer);resolve(null)},{once:true})
      })
    },conferir:async()=>null},async()=>velho)
  assert.ok(r.script,JSON.stringify(r.historia))
  assert.deepEqual(aoConferir,[ganha!==1,ganha!==2],'cancelamento antes da leitura final')
}
for(const [modo,casa] of [['internal',true],['public',false]]){
  const api=carregar(modo)
  portas(api,casa)
  for(const marca of [false,true])for(const numero of [1,2])await cancelar(api,casa,marca,numero)
}
for(const de of ['separarOrdem0201(texto) !== null','letraDeMusica0101.test(texto)','falasRotuladas2512(linhas)']){
  assert.ok(fonteHistoria.includes(de))
  assert.throws(()=>portas(carregar('public',de,'false'),false),assert.AssertionError,de)
}
for(const [de,marca] of [['p.pedidoLongo ? sinal : ',false],['p.pedidoLongo ? controle : ',true]]){
  assert.ok(fonteHistoria.includes(de))
  await assert.rejects(cancelar(carregar('public',de,''),false,marca,1),/cancelamento antes da leitura final/)
}
console.log('PASS ordens, música, falas, cancelamento interno e público antes da conferência, com e sem marca e mutantes')

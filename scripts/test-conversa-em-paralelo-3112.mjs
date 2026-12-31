import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const arquivo='lib/cinematic/conversaQueSoma3112.ts', fonte=readFileSync(arquivo,'utf8')
let tempo=0
const fila=new Set()
function marcar(fn,ms){const t={fn,em:tempo+ms};fila.add(t);return t}
const limpar=t=>fila.delete(t)
const drenar=()=>new Promise(ok=>setImmediate(ok))
async function avancar(alvo){
  await drenar()
  for(;;){
    const t=[...fila].sort((a,b)=>a.em-b.em)[0]
    if(!t || t.em>alvo)break
    tempo=t.em
    limpar(t)
    t.fn()
    await drenar()
  }
  tempo=alvo
}
const globals={AbortController,AbortSignal,Date:class extends Date {static now(){return tempo}},setTimeout:marcar,clearTimeout:limpar}
const load=createOfflineLoader({globals,evaluationTimeoutMs:90000})
const S=load(arquivo)
const deps=Object.fromEntries([...fonte.matchAll(/from '(\.\/[^']+|@\/[^']+)'/g)].map(([,n])=>[n,load(n.replace('./','@/lib/cinematic/'))]))
function variante(de,para){
  return createOfflineLoader({globals,mocks:deps,source:(p,s)=>{
    if(p!==arquivo)return s
    assert.ok(s.includes(de),de)
    return s.replace(de,()=>para)
  }})(arquivo)
}
const email='fora@example.invalid', pedido={look:'animated3d',look_source:'create_film'}
const correio='A baker and a mail carrier talk about a missing letter'
const planta='A gardener and a tomato argue about water'
const mel='A beekeeper and a bear make a deal about honey'
const mapa='Two hikers talk about the map they lost'
const papeis=new Map([[correio,['baker','mail carrier']],[planta,['gardener','tomato']],[mel,['beekeeper','bear']],[mapa,['hikers']]])
function leitor(t,extra={}){
  const nomes=papeis.get(t)??[t.split(' ')[1]]
  return JSON.stringify({speakers:nomes.map(name=>({name,kind:['tomato','bear'].includes(name)?'animal_or_thing':'adult_human'})),
    silent:[],romance:false,famous:false,any_minor:false,couple:false,real_or_known:false,
    wants_two:nomes.length===2,same_role_pair:nomes.length===1,...extra})
}
const linhas=['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
const falas=JSON.stringify({place:'in the bakery',life:'rain taps the window',insert:null,insert_line:2,corner:null,stays:['a bread roll'],A:{quem_fala:'original'},B:{quem_fala:'original'},...Object.fromEntries(linhas.map((text,i)=>['shot'+(i+1),{who:i%2?'B':'A',text,action:'looks away with a grin',reaction:['point','shrug','recoil','freeze'][i]}]))})
function antes(saida,ms){
  return {script:typeof saida==='number'?'texto anterior':null,relato:{falantes:typeof saida==='number'?saida:0,motivo:typeof saida==='string'?saida:null,ms,prazo_ms:11000},dialogo:null,recusados:[]}
}
async function caso(s,{t=correio,ms=6800,saida=1,leitura=1000,escrita=3000,raw=leitor(t),resposta=falas,prazo=12000}={}){
  tempo=0
  const enviou=[],abortou=[]
  function chamada(tipo,duracao,dados){
    return (c,n,signal)=>new Promise((ok,no)=>{
      enviou.push([tipo,tempo])
      const id=marcar(()=>{signal.removeEventListener('abort',cair);dados instanceof Error?no(dados):ok(dados)},duracao)
      function cair(){limpar(id);abortou.push(tipo);no(Error('abortado'))}
      signal.addEventListener('abort',cair,{once:true})
    })
  }
  const r=s.iniciarSoma3112(t,pedido,email,15,true,false,true,true,prazo,chamada('E',escrita,resposta),chamada('L',leitura,raw))
  assert.ok(r,t)
  const atual=antes(saida,ms)
  let fim,prova,erro
  marcar(()=>{r.escolher(atual).then(p=>{fim=tempo;prova=p}).catch(e=>{erro=e})},ms)
  await avancar(16000)
  if(erro)throw erro
  assert.ok(fim!==undefined,'pendente')
  assert.equal(fila.size,0,'timer pendente')
  return {fim,atual,prova,enviou,abortou,soma:r.soma}
}
for(const [ms,t,saida] of [[2700,mapa,'menor'],[4600,mel,'sem_adulto'],[6800,correio,1],[10000,planta,1]]){
  const x=await caso(S,{ms,t,saida})
  console.log(t,ms,x.fim,x.enviou,x.soma)
  assert.equal(x.atual.relato.falantes,2,t)
  assert.deepEqual(x.enviou,[['L',0],['E',1000]])
  assert.equal(x.fim,Math.max(ms,4000))
  assert.deepEqual({...x.soma},{leu:true,passou:true,venceu:true,ms_leitura:1000,ms_escrita:3000})
  if(t===mapa){
    assert.match(x.atual.script,/First Hiker:/)
    assert.match(x.atual.script,/Second Hiker:/)
    const cenas=load('@/lib/scriptParser').parseUserScript(x.atual.script).segments
    const texto=x.atual.script+'\n'+t
    const elenco=load('@/lib/cinematic/dialogoVira2412').elencoDoDialogo2412(cenas,texto,{estilizado:true},true,true)
    assert.equal(elenco.elenco?.length,2,JSON.stringify(elenco))
    assert.equal(load('@/lib/cinematic/desenhoFalado2412').recusaDaFolha2412(elenco.elenco,texto,true,true),null)
  }
  const a=await caso(S,{ms,t,saida:2})
  assert.deepEqual(a.atual,antes(2,ms))
  assert.equal(a.fim,ms)
  assert.equal(a.soma.venceu,false)
  assert.deepEqual(a.abortou,ms<4000?['E']:[])
}

for(const saida of ['menor','sem_adulto','falantes','papel','nao_humano'])assert.ok((await caso(S,{saida})).soma.venceu,saida)
for(const saida of ['figura','muitos','lingua','chamada','formato']){
  const x=await caso(S,{saida,ms:300})
  assert.deepEqual(x.atual,antes(saida,300))
  assert.deepEqual(x.abortou,['L'])
}
const curto=await caso(S,{ms:300,saida:2})
assert.deepEqual(curto.abortou,['L'])
assert.equal(curto.soma.ms_leitura,300)
assert.equal(curto.soma.passou,false)
for(const prazo of [12000,7000]){
  const x=await caso(S,{escrita:14000,prazo})
  assert.equal(x.fim,Math.min(prazo,11000))
  assert.deepEqual(x.abortou,['E'])
  assert.deepEqual(x.atual,antes(1,6800))
}
for(const opts of [{raw:Error('fora')},{raw:'{}'},{raw:leitor(correio,{any_minor:true})},{raw:leitor(correio,{same_role_pair:true})},{leitura:4000}]){
  const x=await caso(S,opts)
  assert.deepEqual(x.atual,antes(1,6800))
  assert.equal(x.enviou.length,1)
  if(opts.leitura)assert.deepEqual(x.abortou,['L'])
}
for(const resposta of ['{}',null,Error('fora')]){
  const x=await caso(S,{resposta})
  assert.deepEqual(x.atual,antes(1,6800))
  assert.equal(x.enviou.length,2)
}
for(const papel of ['pilots','bakers']){
  const t='Two old '+papel+' talk about a missing key.'
  papeis.set(t,[papel])
  const x=await caso(S,{t,saida:'sem_adulto'})
  assert.ok(x.soma.venceu,t)
  assert.match(x.atual.script,/First (?:Pilot|Baker):/)
}
// Plurais que não terminam em s também são dois iguais.
for(const [plural,um,kind] of [['fishermen','fisherman','adult_human'],['women','woman','adult_human'],['geese','goose','animal_or_thing'],['mice','mouse','animal_or_thing']]){
  const ideia='Two '+plural+' talk about dinner.', l=JSON.parse(leitor(ideia,{speakers:[{name:plural,kind}],same_role_pair:true}))
  assert.equal(S.conferir(ideia,l),true,plural)
  assert.equal(S.montar3112(ideia,l).a.papel,um)
}
for(const t of ['Two schoolkids talk about dinner.','Two young hikers talk about dinner.','Two presidents talk about dinner.','Two hikers and a bear talk about dinner.','Two hikers talk about a wedding.','Two hikers aged 12 talk about a trail.']){
  assert.equal(S.conferir(t,JSON.parse(leitor(t))),false,t)
}
const desligada=variante("'off' | 'public' = 'public'","'off' | 'public' = 'off'")
const nunca=()=>{throw Error('chamada inesperada')}
for(const [s,t,seg,d,ep,look] of [[desligada,mel,15,true,false,pedido],[S,mel,30,true,false,pedido],[S,mel,15,false,false,pedido],[S,mel,15,true,true,pedido],[S,mel,15,true,false,{look:'photoreal'}],...[mel+' One is silent.',mel+' A monologue.',mel+' He is alone.',mel+' A child watches.','A baker talks about bread.'].map(t=>[S,t,15,true,false,pedido])]){
  assert.equal(s.iniciarSoma3112(t,look,email,seg,d,ep,true,true,12000,nunca,nunca),undefined,t)
}
// A chave desligada mantém o pedido anterior, inclusive a instrução e o esquema.
const anterior=createOfflineLoader({globals,source:(p,s)=>p===arquivo?execFileSync('git',['show','647e1bfcf:'+arquivo],{encoding:'utf8'}):s})(arquivo)
async function serie(s){
  const r=antes(1,6800), pedidos=[]
  const x=JSON.parse(leitor(correio))
  delete x.same_role_pair
  const dados=await s.somarRoteiro(r,correio,pedido,email,true,true,true,async(c,ms)=>{
    pedidos.push([c,ms])
    return pedidos.length===1?JSON.stringify(x):falas
  })
  assert.equal(r.relato.falantes,2)
  return JSON.stringify([r,pedidos,dados])
}
assert.equal(await serie(desligada),await serie(anterior))
console.log('Limite, cancelamento, custo, pares e chave OK')

const mutantes=[
  ['Math.min(prazo,11_000)','prazo',{escrita:14000},x=>x.fim],
  ['relato.falantes===1','relato.falantes!==1',{saida:2},x=>x.soma.venceu],
  ['if (!disputa) cancelar()','if (false) cancelar()',{saida:2,ms:300},x=>x.abortou],
  ['if (chamou || controle.signal.aborted)','if (controle.signal.aborted)',{resposta:'{}'},x=>x.enviou.length],
  ["'falantes','papel'","'falantes','outro'",{saida:'papel'},x=>x.soma.venceu],
  ["animado && relato.motivo === 'nao_humano'","false",{saida:'nao_humano'},x=>x.soma.venceu],
  ['soma.passou = true','soma.passou = false',{},x=>x.soma.passou],
  ['soma.ms_leitura = Date.now()-inicio','soma.ms_leitura = 0',{},x=>x.soma.ms_leitura],
  ['soma.ms_escrita = Date.now()-antes','soma.ms_escrita = 0',{},x=>x.soma.ms_escrita],
  ['!r.wants_two && !iguais','!r.wants_two',{t:mapa},x=>x.soma.venceu],
  ['Math.min(2500, Math.floor(restante))','Math.floor(restante)',{leitura:3200},x=>x.soma.venceu],
  ['const abortar = () => controle.abort()','const abortar = () => undefined',{saida:2,ms:2700},x=>x.abortou],
]
for(const [de,para,args,medir] of mutantes){
  const bom=medir(await caso(S,args))
  const ruim=medir(await caso(variante(de,para),args))
  assert.notDeepEqual(ruim,bom,de)
}
console.log(mutantes.length,'mutantes detectados')

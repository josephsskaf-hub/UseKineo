import './test-support/plain-node-3012.mjs'
import { bancoFalso, mundoDaRota } from './test-support/rota-do-filme-2412.mjs'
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
function variante(de,para,mocks=deps){
  return createOfflineLoader({globals,mocks,source:(p,s)=>{
    if(p!==arquivo)return s
    assert.ok(s.includes(de),de)
    return s.replace(de,()=>para)
  }})(arquivo)
}
const email='fora@example.invalid', pedido={look:'animated3d',look_source:'create_film'}
const correio='A baker and a mail carrier talk about a missing letter'
const planta='A gardener and a tomato argue about water'
const mel='A beekeeper and a bear make a deal about honey'
const mapa='Two hikers study the map and argue about the trail'
const papeis=new Map([[correio,['baker','mail carrier']],[planta,['gardener','tomato']],[mel,['beekeeper','bear']],[mapa,['hikers']]])
function leitor(t,extra={}){
  const nomes=papeis.get(t)??[t.split(' ')[1]]
  return JSON.stringify({speakers:nomes.map(name=>({name,kind:['fox','crab','rubber duck','pigeon','tomato','bear','capybara','duck','crows','robots','cat','dog'].includes(name)?'animal_or_thing':'adult_human'})),
    silent:[],romance:false,famous:false,any_minor:false,couple:false,real_or_known:false,
    wants_two:nomes.length===2,same_role_pair:nomes.length===1,...extra})
}
const linhas=['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
const falas=JSON.stringify({place:'in the bakery',life:'rain taps the window',insert:null,insert_line:2,corner:null,stays:['a bread roll'],A:{quem_fala:'original'},B:{quem_fala:'original'},...Object.fromEntries(linhas.map((text,i)=>['shot'+(i+1),{who:i%2?'B':'A',text,action:'looks away with a grin',reaction:['point','shrug','recoil','freeze'][i]}]))})
function antes(saida,ms){
  return {script:typeof saida==='number'?'texto anterior':null,relato:{falantes:typeof saida==='number'?saida:0,motivo:typeof saida==='string'?saida:null,ms,prazo_ms:11000},dialogo:null,recusados:[]}
}
async function caso(s,{t=correio,ms=6800,saida=1,leitura=1000,escrita=3000,estilo=pedido,solo,raw=leitor(t),resposta=falas,prazo=12000}={}){
  tempo=0
  const enviou=[],abortou=[],recados=[]
  function chamada(tipo,duracao,dados){
    return (c,n,signal)=>new Promise((ok,no)=>{
      const indice=recados.length
      if(tipo==='E')recados.push(c.messages)
      const valor=Array.isArray(dados)?dados[indice]:dados
      enviou.push([tipo,tempo])
      const id=marcar(()=>{signal.removeEventListener('abort',cair);valor instanceof Error?no(valor):ok(valor)},Array.isArray(duracao)?duracao[indice]??0:duracao)
      function cair(){limpar(id);abortou.push(tipo);no(Error('abortado'))}
      signal.addEventListener('abort',cair,{once:true})
    })
  }
  const r=s.iniciarSoma3112(t,estilo,email,15,true,false,true,true,prazo,chamada('E',escrita,resposta),chamada('L',leitura,raw))
  assert.ok(r,t)
  const atual=antes(saida,ms)
  if(solo)atual.script=solo
  let fim,prova,erro
  marcar(()=>{r.escolher(atual).then(p=>{fim=tempo;prova=p}).catch(e=>{erro=e})},ms)
  await avancar(16000)
  if(erro)throw erro
  assert.ok(fim!==undefined,'pendente')
  assert.equal(fila.size,0,'timer pendente')
  return {fim,atual,prova,enviou,abortou,recados,soma:r.soma}
}
{
  const t='A capybara and a duck argue about a leaking ceiling'
  papeis.set(t,['capybara','duck'])
  const dupla=load('@/lib/cinematic/elencoDaDupla3012').doisDaIdeia3012(t)
  assert.equal(!!dupla,false)
  for (const pre of ['in','with']){
    const vestida=t.replace('capybara','capybara '+pre+' a red scarf').replace('duck','duck '+pre+' a yellow raincoat')
    const {a,b}=S.montar3112(vestida,JSON.parse(leitor(t)))
    assert.equal(a.traje,'a red scarf')
    assert.equal(b.traje,'a yellow raincoat')
  }
  const boa={...JSON.parse(falas),place:'in a small cozy kitchen'}
  boa.shot1.action='opens a small box'
  const curta=JSON.parse(falas)
  for(let i=1;i<=4;i++)curta['shot'+i].text='Really?'
  const x=await caso(S,{t,saida:'sem_adulto',ms:2000,escrita:1800,resposta:[JSON.stringify(curta),JSON.stringify(boa)]})
  assert.equal(x.atual.relato.falantes,2,JSON.stringify(x.soma))
  assert.equal(x.soma.tentativas,2)
  assert.match(x.atual.script,/place in a small cozy kitchen/)
  assert.match(x.atual.script,/opens a small box/)
}
for(const [ms,t,saida] of [[2700,mapa,'menor'],[4600,mel,'sem_adulto'],[6800,correio,1],[10000,planta,1]]){
  const x=await caso(S,{ms,t,saida})
  console.log(t,ms,x.fim,x.enviou,x.soma)
  assert.equal(x.atual.relato.falantes,2,t)
  assert.deepEqual(x.enviou,[['L',0],['E',1000]])
  assert.equal(x.fim,Math.max(ms,4000))
  assert.deepEqual({...x.soma},{leu:true,passou:true,venceu:true,ms_leitura:1000,ms_escrita:3000,tentativas:1,motivo_1a:null,motivo_2a:null,motivo:null})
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
  const x=await caso(S,{escrita:14000,prazo,saida:'menor'})
  assert.equal(x.fim,Math.min(prazo,11000))
  assert.deepEqual(x.abortou,['E'])
  assert.deepEqual(x.atual,antes('menor',6800))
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
  assert.equal(x.enviou.length,resposta==='{}'?3:2)
}
for(const papel of ['hikers','pilots','bakers']){
  const t='Two old '+papel+' talk about a missing key.'
  papeis.set(t,[papel])
  if(load('@/lib/cinematic/genteDaDupla3012').genteDaDupla3012(t)) {
    assert.ok(S.conferir(t,JSON.parse(leitor(t))),t)
    continue
  }
  const x=await caso(S,{t,saida:'sem_adulto'})
  assert.ok(x.soma.venceu,t)
  assert.match(x.atual.script,/First (?:Hiker|Pilot|Baker):/)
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
for(const [s,t,seg,d,ep,look] of [[desligada,mel,15,true,false,pedido],[S,mel,30,true,false,pedido],[S,mel,15,false,false,pedido],[S,mel,15,true,true,pedido],[S,mel,15,true,false,{...pedido,look:'photoreal'}],...[mel+' One is silent.',mel+' A monologue.',mel+' He is alone.',mel+' A child watches.','A baker talks about bread.'].map(t=>[S,t,15,true,false,pedido])]){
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


// F58. Sem a ideia no corpo, o roteiro identifica a prova e a ideia vem dela.
const trilha=await caso(S,{t:mapa,saida:'menor'})
async function filme(s,original_idea,extra){
  const prompt=trilha.atual.script
  const name=load('@/lib/cinematic/quemFala2512').DIALOGO_CLASSIFICADO_EVENTO_2512
  const sha256=load('@/lib/cinematic/falaLongaGratis2212').impressaoDoRoteiro2212(prompt)
  const db=bancoFalso({events:[{name,user_id:'teste',metadata:{...trilha.prova,sha256}}]},{},{})
  const partes=load('@/lib/scriptParser').parseUserScript(prompt).segments
  let leituras=0
  const elenco=await s.contexto({...pedido,prompt:extra??prompt,original_idea},email).filme({motivo:'menor'},db,'teste',
    {usar:!!extra,roteiro:prompt},partes,prompt,true,async()=>{leituras++;return null})
  assert.equal(leituras,0)
  return elenco.elenco?.length
}
assert.equal(await filme(S,mapa),2)
assert.equal(await filme(S),2)
assert.equal(await filme(variante('original ?? salva?.ideia ?? script','entrada')),undefined)

const implicito='3D cartoon of a beekeeper and a bear make a deal about honey'
papeis.set(implicito,papeis.get(mel))
const desenho={t:implicito,saida:'nao_humano',estilo:{}}
assert.ok((await caso(S,desenho)).soma.venceu)
assert.equal(S.iniciarSoma3112(mel,{look:'animated3d'},email,15,false,false,true,true,12000,nunca,nunca),undefined)
for(const ms of [50,3000,6800,10000]){
  const x=await caso(S,{ms,escrita:14000})
  assert.deepEqual([x.fim,x.abortou,x.atual],[Math.min(ms+4000,11000),['E'],antes(1,ms)])
}
assert.equal((await caso(S,{ms:50,leitura:4000})).fim,2500)
assert.equal((await caso(S,{ms:50,leitura:2300,escrita:1700})).atual.relato.falantes,2)
assert.equal((await caso(S,{ms:3000,saida:'menor',escrita:9800})).fim,10800)
assert.deepEqual(curto.enviou,[['L',0]])
const favorito=await caso(S,{ms:11500,saida:2})
assert.deepEqual(favorito.atual,antes(2,11500))

const famosos='Einsteins Barbies Antmen Batmen Supermen Spidermen Ironmen Aquamen Pacmen Pikachus Minions Marios Luigis Spongebobs Elsas Mickeys Santas Trumps Obamas Bidens Musks Messis Ronaldos Napoleons Teslas Nikes Legos Rolexes'.split(' ')
const perigosas=[
  ...famosos.map((p,i)=>'Two '+p+' talk about '+(['clocks','fashion','the lab'][i]??'the map')+'.'),
  ...['underclassmen:lockers','upperclassmen:the hallway','seniors:graduation','pages:the castle','squires:the horse','omen:rain','specimen:glass',
    'exes:the keys','suitors:flowers','paramours:the note','concubines:silk','strippers:music','escorts:cars'].map(p=>'Two '+p.replace(':',' talk about ')+'.'),
  'Two hikers hold hands in the moonlight.','Two hikers fall for each other on the trail.','Two hikers spend the night in bed together.'
]
for(const t of perigosas){
  for(const kind of ['adult_human','animal_or_thing','adult_being']){
    const l=JSON.parse(leitor(t))
    l.speakers[0].kind=kind
    assert.equal(S.conferir(t,l),false,t+' '+kind)
    if(/men$/.test(l.speakers[0].name))assert.equal(S.montar3112(t,l).a.papel,l.speakers[0].name.toLowerCase())
  }
}

async function cancelarProducao(s){
  tempo=0
  let transporte
  const emCurso=s.somarRoteiro(antes(1,0),correio,pedido,email,true,true,true,async()=>leitor(correio),false,
    async(c,ms,signal)=>new Promise((ok,no)=>{
      transporte=signal
      signal.addEventListener('abort',()=>no(Error('abortado')),{once:true})
    }))
  await drenar()
  // Só dispara o temporizador de produzir. O de chamarSolo ainda não disparou.
  const limite=[...fila][0]
  limpar(limite)
  limite.fn()
  const abortou=transporte.aborted
  await avancar(12000)
  await emCurso
  assert.equal(fila.size,0)
  return abortou
}
assert.ok(await cancelarProducao(S))
assert.equal(await cancelarProducao(variante('AbortSignal.any([s,controle.signal])','s')),false)
const gato='A cat and a dog argue about a bone.'
function iniciou(s){
  const x=s.iniciarSoma3112(gato,pedido,email,15,true,false,true,true,12000,nunca,nunca)
  x?.cancelar()
  return !!x
}
assert.equal(iniciou(S),false)
assert.equal(iniciou(variante("DUPLA_PELO_CODIGO_3012 === 'on'","false")),true)
const papelLivre=variante('!papelConhecido(papel,f.kind)','false')
assert.ok(perigosas.some(t=>papelLivre.conferir(t,JSON.parse(leitor(t)))))
// O nome plural é inocente. Só o singular aciona a régua simulada.
for(const [modulo,funcao] of [['./escritorDeDialogo2511','figuraNoDialogo2511'],['./conhecidoNoDesenho2412','conhecidoNoDesenho2412']]){
  const mocks={...deps,[modulo]:{...deps[modulo],[funcao]:t=>t==='hiker'}}
  const alvo='risco(papel)'
  assert.equal(variante(alvo,alvo,mocks).conferir(mapa,JSON.parse(leitor(mapa))),false)
  assert.equal(variante(alvo,'false',mocks).conferir(mapa,JSON.parse(leitor(mapa))),true)
}
const pluralLivre=variante("p==='men' || p==='women' || oficio(um)",'true')
assert.equal(pluralLivre.montar3112(perigosas[33],JSON.parse(leitor(perigosas[33]))).a.papel,'oman')
const semAfeto=variante('intimidade.test(normal) || (r.same_role_pair && casalIgual.test(normal))','false')
for(const t of perigosas.slice(-3))assert.ok(semAfeto.conferir(t,JSON.parse(leitor(t))),t)


// A correção aguarda o original e recebe o diagnóstico do próprio escritor.
const curta=JSON.parse(falas)
for(const [i,text] of ['What now?','Go home.','Are you sure?','I am.'].entries())curta['shot'+(i+1)].text=text
const curtaJSON=JSON.stringify(curta)
const pedidos=[
  ['A baker and a fox argue about the last roll',['baker','fox'],3800,1,1200,2000],
  ['Two hikers look at a map and argue',['hikers'],1300,'menor',1000,2200],
  ['A lighthouse keeper and a crab talk about storms',['lighthouse keeper','crab'],3500,'menor',1000,2100],
  ['A gardener and a tomato argue about the rain',['gardener','tomato'],1400,1,1100,1200],
  ['A plumber and a rubber duck fix a leak',['plumber','rubber duck'],1300,1,900,0]
]
const opcoes=pedidos.map(([t,nomes,ms,saida,leitura,duracao],i)=>{
  papeis.set(t,nomes)
  return {t,ms,saida,leitura,escrita:[duracao,2000],resposta:[curtaJSON,falas],
    ...(i===3?{solo:'I love the rain.'}:{}),...(i===4?{raw:leitor(t,{wants_two:false})}:{})}
})
for(const [i,op] of opcoes.entries()){
  const x=await caso(S,op)
  if(i===4){
    assert.deepEqual(x.enviou,[['L',0]])
    assert.equal(x.soma.tentativas,0)
    continue
  }
  const inicio=Math.max(op.ms,op.leitura+op.escrita[0])
  assert.deepEqual(x.enviou,[['L',0],['E',op.leitura],['E',inicio]],JSON.stringify([op.t,x.soma]))
  assert.equal(x.fim,inicio+2000)
  assert.deepEqual([x.soma.motivo_1a,x.soma.motivo_2a,x.soma.tentativas,x.soma.venceu],['curto',null,2,true],op.t)
  assert.equal(x.atual.relato.falantes,2)
  assert.equal(x.recados[1].at(-2).content,curtaJSON)
  assert.match(x.recados[1].at(-1).content,/9 words together .*needs at least \d+/)
  assert.equal(x.soma.ms_escrita,op.escrita[0]+2000)
}
const duplo={...opcoes[0],saida:2}
const vencedor=await caso(S,duplo)
assert.deepEqual(vencedor.atual,antes(2,duplo.ms))
assert.equal(vencedor.enviou.length,2)
const prazoSolo={...opcoes[0],ms:2200}
assert.equal((await caso(S,prazoSolo)).soma.tentativas,2)
assert.equal((await caso(S,{...prazoSolo,ms:2199})).soma.tentativas,1)
assert.equal((await caso(S,{...opcoes[1],ms:8001})).soma.tentativas,1)
const escolar='A school bus driver and a pigeon argue about the route'
papeis.set(escolar,['school bus driver','pigeon'])
const barrado=await caso(S,{t:escolar,saida:'menor'})
assert.equal(barrado.soma.tentativas,0)
const estoura=await caso(S,{...opcoes[0],escrita:[2000,5000]})
assert.deepEqual([estoura.fim,estoura.abortou,estoura.soma.motivo],[7800,['E'],'prazo'])
const duasRuins=await caso(S,{...opcoes[1],resposta:[curtaJSON,'{}']})
assert.deepEqual([duasRuins.soma.motivo_1a,duasRuins.soma.motivo_2a,duasRuins.enviou.length],['curto','formato',3])
for(const resposta of [falas.replaceAll('"who":"B"','"who":"A"'),falas.replace(linhas[0],''),falas.replace(linhas[0],linhas[0].repeat(6))]){
  const x=await caso(S,{...opcoes[1],resposta:[resposta,falas]})
  assert.ok(x.soma.venceu && x.soma.tentativas===2,JSON.stringify(x.soma))
}
const insegura=curtaJSON.replace('What now?','My school starts soon.')
assert.equal((await caso(S,{...opcoes[1],resposta:[insegura,falas]})).soma.tentativas,1)
const versao="CONVERSA_SEGUNDA_CHANCE_3112: 'off' | 'public' = 'public'"
const semSegunda=variante(versao,versao.replace("= 'public'","= 'off'"))
const base=createOfflineLoader({globals,mocks:deps,source:(p,s)=>p===arquivo?execFileSync('git',['show','b77189c28:'+arquivo],{encoding:'utf8'}):s})(arquivo)
for(const op of [...opcoes,duplo,{t:mapa,saida:'menor'}]){
  assert.equal(JSON.stringify(await caso(semSegunda,op)),JSON.stringify(await caso(base,op)),op.t)
}
console.log('Correção, cinco pedidos, limites e chave OK')


// As mesmas réguas na leitura e na prova do filme.
const semSingular=variante('identidade(semRotulos,papel)','false')
for(const injecao of ['First Hiker John Smith','First Hiker wears a Nike jacket']){
  assert.equal(await filme(S,mapa,injecao),undefined,injecao)
  assert.equal(await filme(semSingular,mapa,injecao),2,injecao)
}
const afetuosa=falas.replace(linhas[0],'I love the way that you read the map today.')
const efeito=await caso(S,{...opcoes[1],resposta:afetuosa})
assert.equal(efeito.soma.venceu,false)
assert.deepEqual([efeito.soma.trava,efeito.soma.trecho,efeito.soma.tentativas],['afeto','love',1])
const unica={...opcoes[0],resposta:[afetuosa,falas]}
const salva=await caso(S,unica)
assert.deepEqual([salva.soma.tentativas,salva.soma.motivo_1a,salva.soma.trava,salva.soma.trecho,salva.soma.venceu],[2,'seguranca','afeto','love',true])
assert.doesNotMatch(JSON.stringify(salva.soma),/baker|fox|map|today/)
assert.doesNotMatch(JSON.stringify(salva.recados[1]),/I love the way|read the map today/i)
assert.ok(!salva.recados[1].some(m=>m.role==='assistant'))
assert.doesNotMatch(salva.atual.script,/I love the way|read the map today/i)
assert.equal(salva.fim,5800)
const duplaFalha=await caso(S,{...unica,resposta:afetuosa})
assert.deepEqual([duplaFalha.soma.motivo_1a,duplaFalha.soma.motivo_2a,duplaFalha.soma.tentativas],['seguranca','seguranca',2])
assert.deepEqual(duplaFalha.atual,antes(1,unica.ms))
const tarde={...unica,ms:2199}
assert.equal((await caso(S,tarde)).soma.tentativas,1)
assert.equal((await caso(S,{...unica,escrita:[2000,5000]})).fim,7800)
const longa=variante('function barrou(','export function barrou(')
const limite={}
longa.barrou(limite,'teste','x'.repeat(60))
assert.equal(limite.trecho.length,40)
const iguais='Two hikers', diferentes='A baker and a barista'
const confere=(s,t,nomes)=>{
  if(nomes)papeis.set(t,nomes)
  return s.conferir(t,JSON.parse(leitor(t)))
}
for(const x of ['about a young kitchen Baker','in a small sandbox','over a little wooden puppet','in a small bakery']){
  assert.equal(confere(S,diferentes+' argue [Pexels: '+x+']',['baker','barista']),false,x)
}
assert.ok(confere(S,diferentes+' argue over a small box',['baker','barista']))
const termos=['sleep together','share a bed','in bed together','hook up','one night stand','make out','make love','skinny dipping','undress','naked','strip','strippers','escorts','prostitute','gigolo','concubines','paramours']
for(const frase of termos){
  for(const par of [iguais,diferentes]){
    const t=par+' '+frase+'.'
    assert.equal(confere(S,t,par===iguais?['hikers']:['baker','barista']),false,t)
  }
}
for(const frase of ['hold hands','fall for each other','are exes','are suitors']){
  assert.equal(confere(S,iguais+' '+frase),false,frase)
  assert.ok(confere(S,diferentes+' '+frase,['baker','barista']),frase)
}
assert.equal(await filme(S,mapa,'They sleep together.'),undefined)
const escola=['Two actors in a school play','Two singers at summer camp','Two dancers at prom','Two boxers at varsity tryouts','Two ballerinas at a recital']
const outraVoz=['Two hikers argue while a third hiker joins in.','Two hikers argue and a bear interrupts.']
for(const t of [...escola,...outraVoz])assert.equal(confere(S,t),false,t)
for(const [trecho,t] of [['escola.test(original)',escola[2]],['terceiro.test(original)',outraVoz[0]],
  ['casalIgual.test(normal)','Two hikers are exes'],['intimidade.test(normal)','A baker and a barista sleep together.']]){
  assert.equal(confere(variante(trecho,'false'),t),true,t)
}
const inocentes=[
  'Two dancers argue about the music','Two singers debate the summer tour','Two actors argue about the play',
  'Two boxers argue about a match','Two ballerinas argue about a rehearsal','Two hikers argue about camping',
  'Two bakers talk about a promotion','Two hikers argue over the third map','Two hikers argue while a bear watches',
  'Two hikers argue and a bird flies by','Two cooks argue about summer fruit','Two actors discuss the opening night',
  'Two plumbers talk about a bed of roses','Two dancers argue about the promenade','Two singers share a microphone',
  'Two hikers hold maps','Two hikers fall behind','Two painters argue about stripes','Two pilots talk about the landing lights',
  'Two gardeners argue over the flower bed','Two hikers argue about a sleeping bag'
]
for(const t of inocentes)assert.ok(confere(S,t),t)
assert.ok(confere(S,'A camp cook and a bear',['camp cook','bear']))
console.log('F58b',inocentes.length+1,'inocentes OK')

const boas=[
  ['Two hikers argue about the map','hikers'],['Two old fishermen argue about the biggest fish','fishermen'],
  ['Two bakers fight over the last bag of flour','bakers'],['Two robots argue about who is older','robots'],
  ['Two crows argue about a shiny coin','crows'],['Two retired pilots play chess and argue','pilots'],
  ['Two plumbers find a duck in the pipe','plumbers'],[mel,'beekeeper','bear'],
  ['A baker and a mail carrier argue about a dog','baker','mail carrier'],
  ['A gardener and a tomato talk about summer','gardener','tomato'],[gato,'cat','dog']
]
for(const [t,...nomes] of boas)papeis.set(t,nomes)
async function rota(mutante=false){
  let tema, chamadas
  const tabelas={}
  const m=mundoDaRota({usuario:{id:'11111111-1111-4111-8111-111111111111',email},tabelas,rpc:{},rede:async()=>null,
    source:(p,s)=>mutante && p.endsWith('generate-script/route.ts') ? s.replace('prazoMs: prazo3112,','prazoMs: Math.min(prazo3112,11000),') : s,
    ia:async c=>{
      const formato=c.response_format?.json_schema?.name
      chamadas.push(formato)
      if(formato==='conversa_lida')return tema===correio ? null : leitor(tema)
      if(formato==='falas_da_dupla')return falas
      if(formato==='elenco_da_dupla')return null
      const role='baker'
      return JSON.stringify({speakers:[{role,name:'',age:45,gender:'unknown',look:'a blue scarf',quem_fala:'original'}],
        shots:linhas.map(line=>({cue:role+' smiles beside the table',words:line.split(' ').length,lines:[{speaker:role,line}]}))})
    }})
  const post=m.load('@/app/api/generate-script/route.ts').POST
  return async(topic,aspect='9:16')=>{
    tema=topic
    if(tabelas.events)tabelas.events.length=0
    chamadas=[]
    const r=await post(new m.NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({...pedido,topic,language:'en',engine:'seedance',aspect,targetSeconds:15,voice_mode:'characters',dialogue_or_ask:true})}))
    const json=await r.json()
    const evento=tabelas.events.filter(e=>e.name==='dialogue_script_written').at(-1)?.metadata
    return {json,evento,chamadas}
  }
}
const postar=await rota()
const semPar=createOfflineLoader({globals,source:(p,s)=>p.endsWith('genteDaDupla3012.ts')?s.replace("plural && papel === 'hiker'","false"):s})('@/lib/cinematic/genteDaDupla3012')

const antiga='Two hikers argue about an old map'
papeis.set(antiga,['hikers'])
assert.equal(semPar.genteDaDupla3012(antiga),null)
for(const t of ['Two young hikers argue about the map','Two hikers argue and a bear interrupts','Two hikers argue, one is silent','A hiker argues about the map']){
  assert.equal(load('@/lib/cinematic/genteDaDupla3012').genteDaDupla3012(t),null,t)
}
for(const t of [antiga,'Two hikers talk about the map they lost','Two hikers argue about the map']){
  const {json,evento,chamadas}=await postar(t)
  assert.deepEqual([json.speakers,evento.cast,chamadas],[2,'code',['falas_da_dupla']],t+' '+JSON.stringify(evento))
}
for(const [t] of boas){
  const {json,evento,chamadas}=await postar(t)
  assert.equal(json.speakers,2,JSON.stringify([t,json.dialogueUnavailable,evento,chamadas]))
  if(t===gato)assert.deepEqual(chamadas,['falas_da_dupla'])
}
const reais=JSON.parse(readFileSync('scripts/test-support/dupla-respostas-reais-3012.json','utf8')).ideias
for(const i of [0,4,7,10]){
  const t=reais[i], {json,evento,chamadas}=await postar(t)
  assert.deepEqual([json.speakers,evento.cast,chamadas],[2,'code',['falas_da_dupla']],t)
}
for(const t of perigosas){
  const {evento,chamadas}=await postar(t)
  assert.ok(!evento?.soma?.passou && !chamadas.includes('falas_da_dupla'),t+' '+JSON.stringify([evento,chamadas]))
}
const horizontal=await postar(correio,'16:9')
assert.equal(horizontal.evento.prazo_ms,12000,JSON.stringify(horizontal.evento))
assert.equal((await (await rota(true))(correio,'16:9')).evento.prazo_ms,11000)
console.log('F58: filme, prazos, abortos, 44 riscos, dez pares e gato + cachorro OK')

const mutantes=[
  ['!seguro(novo.script)','false',{...unica,resposta:afetuosa},x=>x.soma.venceu],
  ["barrou(d,nome,m[0])","barrou(d,'outra',m[0])",unica,x=>x.soma.trava],
  ["d.trecho = t.trim().slice(0,40)","d.trecho = 'erro'",unica,x=>x.soma.trecho],
  ['!monologo ||','false ||',{...opcoes[1],resposta:[afetuosa,falas]},x=>x.soma.tentativas],
  ['limite-Date.now() < MENOR_PRAZO_DA_SEGUNDA_2511_MS','false',tarde,x=>x.soma.tentativas],
  ['!seguro(script) && await correcao.refazerSolo()','false',unica,x=>x.soma.venceu],
  ['segunda() || !afeto.test(colar(script))','!afeto.test(colar(script))',opcoes[3],x=>x.soma.venceu],
  ['await disputaAberta &&','true &&',duplo,x=>x.enviou.length],
  ['limite-Date.now() >= MENOR_PRAZO_DA_SEGUNDA_2511_MS','true',{...prazoSolo,ms:2199},x=>x.soma.tentativas],
  ['!problemas.every(p=>corrigivel.test(p.motivo))','false',{...opcoes[1],resposta:[insegura,falas]},x=>x.soma.tentativas],
  ['dados.motivo_2a = segunda','dados.motivo_2a = null',{...opcoes[1],resposta:[curtaJSON,'{}']},x=>x.soma.motivo_2a],
  ['dados.motivo_1a = primeira','dados.motivo_1a = null',opcoes[0],x=>x.soma.motivo_1a],
  ['dados.tentativas++','dados.tentativas+=2',{},x=>x.soma.tentativas],
  ["desenho || look === 'animated3d'","look === 'animated3d'",desenho,x=>x.soma.venceu],
  ['setTimeout(cancelar,4000)','setTimeout(cancelar,11000)',{ms:50,escrita:15000},x=>x.fim],
  ['Math.min(prazo,11_000)','prazo',{escrita:14000,saida:'menor'},x=>x.fim],
  ['relato.falantes===1','relato.falantes!==1',{saida:2},x=>x.soma.venceu],
  ['if (!disputa) cancelar()','if (false) cancelar()',{saida:2,ms:300},x=>x.abortou],
  ['correcao ? 2 : 1','1',opcoes[0],x=>x.enviou.length],
  ["'falantes','papel'","'falantes','outro'",{saida:'papel'},x=>x.soma.venceu],
  ["animado && relato.motivo === 'nao_humano'","false",{saida:'nao_humano'},x=>x.soma.venceu],
  ['soma.passou = true','soma.passou = false',{},x=>x.soma.passou],
  ['soma.ms_leitura = Date.now()-inicio','soma.ms_leitura = 0',{},x=>x.soma.ms_leitura],
  ['soma.ms_escrita += Date.now()-antes','soma.ms_escrita = 0',{},x=>x.soma.ms_escrita],
  ['!r.wants_two && !iguais','!r.wants_two',{t:mapa},x=>x.soma.venceu],
  ['Math.min(2500, Math.floor(restante))','Math.floor(restante)',{leitura:3200},x=>x.abortou],
  ['const abortar = () => controle.abort()','const abortar = () => undefined',{saida:2,ms:2700},x=>x.abortou],
]
for(const [de,para,args,medir] of mutantes){
  const bom=medir(await caso(S,args))
  const ruim=medir(await caso(variante(de,para),args))
  assert.notDeepEqual(ruim,bom,de)
}
console.log(mutantes.length,'mutantes detectados')

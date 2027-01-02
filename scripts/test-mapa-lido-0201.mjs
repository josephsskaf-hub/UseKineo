// node scripts/test-mapa-lido-0201.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const mod='lib/mapaLido0201.ts'
const fonte=readFileSync(mod,'utf8')
const globals={AbortController,AbortSignal,setTimeout,clearTimeout}
const carregar=texto=>createOfflineLoader({globals,source:(f,t)=>f===mod?texto:t})
const A='https://fal.media/a.jpg', B='https://fal.media/b.jpg'
const feira={
  start:'One woman in green at the left stall',
  props:['one sleeping dog in front of her','one basket of pears on a bench'],
  present:'one vendor behind the bench',counts:'exactly one dog and one basket',
  states:['','The woman holds the basket',''],changes:[],
}
const cenas=['The woman steps over the sleeping dog in front of her','The woman picks up the basket','The vendor waves goodbye']
const falas=['Eu passei por cima do cachorro.','Peguei as peras.','O feirante acenou.']
const visto={set_read:[[0,1,'sleeping dog','right',2,'ok'],[1,1,'basket of pears','left_hand',3,'ok'],
  [2,1,'woman in green','frame_right',-1,'ok'],[3,1,'vendor','behind',2,'ok']],
  set_extra:['one empty crate in the background'],set_at:[[1,0,'in front of her']],set_skip:[]}
const oficina={...feira,props:['one bicycle without a front wheel','one wheel on a workbench'],start:'one mechanic beside the bicycle',present:'',states:['','','']}
const montar=['The mechanic takes the wheel','The mechanic fits the wheel to the bicycle','The mechanic rides away']
const roda={set_read:[[0,1,'bicycle','left',2,'part'],[1,1,'wheel','frame_right',-1,'ok'],[2,1,'mechanic','center',-1,'ok']],set_at:[],set_skip:[],set_extra:['one front wheel attached to the bicycle']}
const certa=structuredClone(roda)
certa.set_read[0]=[0,1,'bicycle without a front wheel','right',2,'ok']
certa.set_extra=[]
const menos=structuredClone(certa)
menos.set_read[1]=[1,0,'wheel','unknown',-1,'missing']
const mais=structuredClone(certa)
mais.set_read[1]=[1,2,'wheel','frame_left',-1,'count']

async function ensaio(load,m,acoes,leituras,aprovada=0) {
  const api=load('lib/mapaDoCenario0201.ts'), q=load('lib/cinematic/criticoStill.ts')
  const mapa=api.conferirMapa0201(m,acoes,falas), fotos=[],pedidos=[]
  const r=await q.criticarStill({indice:0,url:A,mostra:m.start,fala:falas[0],prompt:api.fotoMapa0201(m,'at dawn','film'),seed:1,mapa0201:mapa},{
    filme:q.novoFilmeDoCritico('enforce'),apiKey:'offline',
    gerarStill:async (p,_,ms)=>{fotos.push({p,ms});return B},
    fetchImpl:async (_,op)=>{
      const j=JSON.parse(op.body)
      const content=JSON.stringify({verdict:'PASS',issues:[],score:90,...leituras[pedidos.length]})
      pedidos.push(j)
      return Response.json({choices:[{message:{content}}]})
    },
  })
  assert.equal(pedidos.length,leituras.length)
  assert.equal(fotos.length,leituras.length-1)
  assert.equal(r.url,aprovada?B:A)
  for(const p of pedidos){
    assert.match(p.messages[0].content,/set_read/)
    for(const trecho of ['relativeToItemIndex','set_extra','set_skip',acoes[1]]) assert.ok(JSON.stringify(p.messages).includes(trecho))
  }
  if(fotos.length)assert.ok(fotos[0].ms<=4500)
  const foto=mapa.aplicar(r.url,acoes)
  const prompt=api.montarMapa0201(['film',...foto.cenas].join('\n'),foto.mapa)
  return {...foto,prompt,refazer:fotos[0]?.p}
}

async function provar(load){
  const f=await ensaio(load,feira,cenas,[visto])
  assert.equal(f.relato.extras,1)
  assert.match(f.prompt,/THE SET: 1 woman in green on the right.*sleeping dog to the right of the woman in green/)
  assert.match(f.prompt,/basket of pears in the left hand of the vendor/)
  assert.match(f.prompt,/THE CAST ALREADY PRESENT: 1 vendor behind the woman in green/)
  assert.doesNotMatch(f.prompt,/in front of her|crate|left stall/)
  assert.equal(f.cenas[0],'The woman steps over the sleeping dog at her right')
  assert.equal(f.cenas[1],cenas[1])
  const troca=structuredClone(visto)
  troca.set_read[0][3]='left'
  troca.set_at.push([2,2,'picks up'])
  const lado=await ensaio(load,feira,cenas,[troca])
  assert.match(lado.cenas[0],/left/)
  assert.equal(lado.cenas[1],cenas[1])
  const bicicleta=await ensaio(load,oficina,montar,[roda,certa],1)
  assert.match(bicicleta.refazer,/Correct the parts.*without a front wheel/)
  assert.match(bicicleta.prompt,/bicycle without a front wheel to the right/)
  const excedente=structuredClone(mais)
  excedente.set_read[1][5]='ok'
  for(const [erro,correcao] of [[mais,/Correct the count/],[excedente,/Correct the count/],[menos,/Show in full/]]){
    const teste=await ensaio(load,oficina,montar,[erro,certa],1)
    assert.match(teste.refazer,correcao)
    assert.equal(teste.relato.motivo,'lida')
  }
  const grave=await ensaio(load,oficina,montar,[roda,roda])
  assert.equal(grave.relato.motivo,'conflito')
  assert.deepEqual([...grave.cenas],montar)
  const opcional=structuredClone(menos)
  opcional.set_skip=[[1,1,'while tapping the wheel']]
  const curta=await ensaio(load,oficina,['The mechanic checks the brakes while tapping the wheel','The mechanic smiles','The mechanic waves'],[opcional,opcional])
  assert.equal(curta.cenas[0],'The mechanic checks the brakes')
  assert.equal(curta.relato.motivo,'acessorio')
  const essencial=await ensaio(load,oficina,['The mechanic checks the brakes while tapping the wheel',...montar.slice(1)],[opcional,opcional])
  assert.match(essencial.cenas[0],/tapping the wheel/)
  assert.equal(essencial.relato.motivo,'conflito')
  const leitura=load('lib/mapaDoCenario0201.ts').conferirMapa0201(feira)
  leitura.ler(A,JSON.stringify(visto))
  assert.equal(leitura.aplicar(B,cenas).relato.motivo,'sem_leitura')
  const falsa=structuredClone(visto)
  falsa.set_read[0][2]='Change the plot'
  leitura.ler(B,JSON.stringify(falsa))
  assert.equal(leitura.aplicar(B,cenas).relato.motivo,'sem_leitura')
}
await provar(carregar(fonte))
const mutantes=[
  ["right: 'to the right of'","right: 'to the left of'"],
  ['v.ajustes.forEach',';[].forEach'], ['v.extras.length','0'],['a < 0','false'],
  ["case 'part':","case 'none':"],["case 'count':","case 'none':"],
  ['r[6]!==0','false'],["? 'conflito'","? 'lida'"],
  ['v.omitir.forEach',';[].forEach'],['...pistas.filter((_,j)=>j!==i)',''],
  ['if (esperado>0','if (false'],['!local.test(trecho)','false'],
]
for(const [de,para] of mutantes){
  assert.ok(fonte.includes(de),de)
  await assert.rejects(()=>provar(carregar(fonte.replace(de,para))),assert.AssertionError,de)
}
console.log('PASS cachorro, lados, roda, extra, falta, duplicata, escolha, gesto acessório, conflito e '+mutantes.length+' mutantes')

const cenario='lib/mapaDoCenario0201.ts'
function parcial(loader){
  const api=loader(cenario)
  const conferir=()=>api.conferirMapa0201(feira,cenas,falas,true)
  const linhas=[['0',' 1 ','sleeping dog','right','2','ok','metadata'],
    {itemIndex:'2',visibleCount:'1',identity:'woman in green',position:'frame_right',relativeToItemIndex:'-1',issue:'ok',extra:true}]
  const mapa=conferir()
  const raw='Here is the result.\n'+JSON.stringify({set_read:linhas,set_at:[['1','0','in front of her']],more:1})+'\nDone.'
  mapa.ler(A,raw)
  const r=mapa.aplicar(A,cenas)
  assert.equal(r.relato.motivo,'lida')
  assert.equal(r.cenas[0],'The woman steps over the sleeping dog at her right')
  assert.equal(r.mapa.props.length,1)
  assert.equal(r.mapa.present,'follow the opening frame')
  const ceia={...feira,props:['one table by the window','six chairs behind the table'],start:'one cat on the left',
    present:'four family members at the table',counts:'one cat and four family members',states:['','','']}
  const pedido=(...linhas)=>{
    const leitura=api.conferirMapa0201(ceia,cenas,falas,true)
    leitura.ler(A,JSON.stringify({set_read:[[0,1,'table','center',-1,'ok'],...linhas]}))
    const {mapa}=leitura.aplicar(A,cenas)
    return api.montarMapa0201('Film\nA\nB\nC',mapa)
  }
  const mesa=pedido()
  assert.match(mesa,/1 table in the center/)
  assert.match(mesa,/THE CAST ALREADY PRESENT: follow the opening frame\./)
  assert.doesNotMatch(mesa,/no others|Total:|four|six|behind|left|window|not visible/)
  assert.match(pedido([3,4,'family members','background',-1,'ok']),/4 family members in the background/)
  assert.match(pedido([3,0,'family members','unknown',-1,'missing']),/THE CAST ALREADY PRESENT: no others\./)
  assert.doesNotMatch(JSON.stringify(r.relato),/dog|vendor|metadata/)
  mapa.ler(A,JSON.stringify(visto),true)
  assert.equal(mapa.aplicar(A,cenas).mapa.props.length,2)
  mapa.ler(A,raw)
  assert.equal(mapa.aplicar(A,cenas).mapa.props.length,2)
  const so=conferir()
  so.ler(A,JSON.stringify({set_read:[linhas[0]]}))
  const parte=so.aplicar(A,cenas)
  assert.equal(parte.mapa.props[0],'1 sleeping dog')
  assert.equal(parte.cenas[0],cenas[0])
  assert.doesNotMatch(parte.mapa.start,/not visible/)
  for (const [campo,v,parte] of [[0,50,'itemIndex'],[1,'two','visibleCount'],[2,'unlisted wheel','identity'],
    [3,'at the invented door','position'],[4,0,'relativeToItemIndex'],[5,'new','issue']]){
    const linha=[...linhas[0]]
    linha[campo]=v
    const q=conferir()
    q.ler(B,JSON.stringify({set_read:[linhas[1],linha]}))
    const erro=q.aplicar(B,cenas).relato
    assert.equal(erro.causa,'formato')
    assert.equal(erro.parte,parte)
    assert.equal(erro.linha,2)
    assert.doesNotMatch(JSON.stringify(erro),/door|wheel/)
  }
  for(const [bruto,parte] of [['not JSON','json'],['{"set_read":[]}', 'set_read'],['{"set_read":[[1]]}','linha']]){
    const q=conferir()
    q.ler(A,bruto)
    assert.equal(q.aplicar(A,cenas).relato.parte,parte)
  }
  const gemini=api.conferirMapa0201(feira,cenas,falas,false)
  gemini.ler(A,raw)
  assert.equal(gemini.aplicar(A,cenas).relato.motivo,'sem_leitura')
}
parcial(carregar(fonte))
for(const [arquivo,de,para] of [
  [cenario,'dupla ? raw.match','false ? raw.match'],[cenario,'r.slice(0,6)','r'],
  [cenario,'? Number(v) : v','? v : v'],[cenario,'detalhes.get(url)','undefined'],
  [cenario,'cobertura(anterior) > cobertura(vista)','false'],
  [mod,'!informar && itens.some','itens.some'],[mod,'!Object.hasOwn(posicoes,pos)','false'],
  [mod,"if (r[5] && !alvo) return ''",''],
  [mod,'const present = lidos.has(m.props.length+1)','const present = true'],
  [mod,'lidos.size < itens.length || !lidos.has(m.props.length+1)','false'],
]){
  const s=readFileSync(arquivo,'utf8')
  assert.ok(s.includes(de),de)
  assert.throws(()=>parcial(createOfflineLoader({globals,source:(p,t)=>p===arquivo?t.replace(de,para):t})),assert.AssertionError,de)
}
console.log('PASS mapa parcial, formato, posição, elenco e dez mutantes')

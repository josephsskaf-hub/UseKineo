// node scripts/test-cena-completa-0201.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { modoCenaCompleta0201, modoPrimeiraPessoa0201 } from './test-support/modos-historia-0101.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'

const casos = JSON.parse(readFileSync(new URL('./test-support/cenas-0201.json', import.meta.url)))
const mod = 'lib/historia3112.ts'
const ensaio = modoPrimeiraPessoa0201('internal',modoCenaCompleta0201('internal'))
const fonte = ensaio(mod,readFileSync(mod,'utf8').replaceAll('\r',''))
const base = execFileSync('git',['show','58e837489:'+mod],{encoding:'utf8'}).replaceAll('\r','')
const globals = { AbortController, AbortSignal, setTimeout, clearTimeout }
const deps = createOfflineLoader({globals})
const mocks = Object.fromEntries([...fonte.matchAll(/from '(\.\/[^']+)'/g)].map(([,id])=>[id,deps('lib/'+id.slice(2))]))
const abrir = codigo => createOfflineLoader({globals,mocks,source:(f,t)=>f===mod?codigo:t})(mod)
const atual = abrir(fonte), antes = abrir(base), off = abrir(modoPrimeiraPessoa0201('off',modoCenaCompleta0201('off'))(mod,fonte))
const modoAtual = deps(mod).CENA_COMPLETA_0201
for(const casa of [false,true])for(const ensaio of [false,true])
  assert.equal(!!deps(mod).objetosEmCena0201(casa,ensaio),modoAtual==='public'||(modoAtual==='internal'&&casa&&ensaio))
assert.equal(new Set(casos.map(c=>c.id)).size,36)

// Leitura manual por parte. Só o presente visível, sem hábitos, promessas ou som fora de quadro.
// Um evento deslocado também falta na sua parte. Final incompleto inclui o resultado não mostrado.
const faltas = {
  pronome: 'P1.3',
  objeto: 'P1.2 P1.3 P8.2 P11.3 P19.1 V16.1 V19.3 V22.1 V22.2 V26.1 V28.2',
  acao: 'P3.1 P4.1 P1.2 P1.3 P6.1 P8.2 P11.2 P14.1 P14.3 P15.1 P15.3 P18.1 P19.1 V15.1 V17.1 V17.2 V18.1 V20.1 V22.1 V22.2 V22.3 V23.1 V23.3 V26.1 V27.1 V28.1 V28.2',
  final: 'P1.3 V22.3',
}
const partes = new Map()
const antigos = []
for (const c of casos) {
  const linhas = c.roteiro.split('\n')
  const pistas = linhas.map(l=>l.match(/^(?:HOOK|MICRO REWARD 1|PAYOFF): \[Pexels: (.+?)\] (.+)$/))
  if (pistas.length!==3 || pistas.some(p=>!p)) { antigos.push(c.id); continue }
  const [,primeira] = pistas[0]
  const lugar = [...primeira.matchAll(/, /g)].map(m=>primeira.slice(m.index+2)).find(t=>pistas.every(p=>p[1].endsWith(', '+t)))
  assert.ok(lugar,c.id)
  c.dados = {kind:'story',given:c.pedido,why:'A change of plan.',object:'prop',place:lugar,pose:'moving',arrival:'none'}
  pistas.forEach(([,cena,fala],i)=>{
    partes.set(c.id+'.'+(i+1),cena)
    c.dados['s'+(i+1)] = cena.slice(0,-lugar.length-2)
    c.dados['l'+(i+1)] = fala
  })
}
assert.deepEqual(antigos.sort(),['P12','P17','P2','P5','V13'])
assert.equal(partes.size,93)
const todas = new Set()
for (const [tipo,lista] of Object.entries(faltas)) {
  const ids = lista.split(' ')
  for (const id of ids) { assert.ok(partes.has(id),id); todas.add(id) }
  console.log(tipo,ids.length,'cenas,',new Set(ids.map(id=>id.split('.')[0])).size,'roteiros')
}
console.log('União',todas.size,new Set([...todas].map(id=>id.split('.')[0])).size)

async function simular(h,c,op={},dados=c.dados,kind='story') {
  const chamadas=[]
  const r=await h.escreverHistoria3112({
    ideia:c.pedido,lingua:c.lingua,longa:Array.from(c.pedido).length>160,emPe0101:true,
    casa:true,historia_3112:true,faixa:{min:34,max:48},prazoMs:24000,...op,
    chamar:async corpo=>{
      chamadas.push(corpo)
      switch(corpo.response_format.json_schema.name) {
        case 'leitura_ideia_3112': return JSON.stringify({kind,minor:false})
        case 'leitura_historia_3112': return '{"minor":false}'
        case 'leitura_dano_0101': return '{"harm":false,"exposure":false}'
        case 'historia_3112': return JSON.stringify(dados??{kind:'other'})
        default: throw Error('chamada inesperada')
      }
    },
  })
  return {script:r.script,motivo:r.historia.motivo,chamadas:chamadas.map(c=>structuredClone(c))}
}
const escritas = r=>r.chamadas.filter(c=>c.response_format.json_schema.name==='historia_3112')
function conferir(s,teto) {
  assert.match(s,/self-contained picture.*l1 to s1, l2 to s2, l3 to s3/)
  assert.match(s,/EVERY visible action.*cause, the movement and the result/)
  assert.match(s,/Name each actor and object directly, never use a pronoun/)
  assert.match(s,/On first appearance.*On later appearances use only the same short name or role/)
  assert.match(s,/s3 show the actual ending completed/)
  assert.match(s,/Shorten appearance and background first, never drop an action or its object/)
  assert.match(s,/silently translate the visible events.*against that shot alone/)
  assert.ok(s.includes('must fit '+teto+' characters and have at least 12 words combined'))
  assert.match(s,/place: .*6 to 9 words.*That light comes.*a few steps ahead/)
  assert.doesNotMatch(s,/8 to 14 words each|10 to 18 words each|Repeat exactly (?:those|the same descriptive) words|same looks every time/)
}
for(const c of casos) {
  const original=await simular(antes,c)
  assert.deepEqual(await simular(off,c),original,c.id)
  for(const op of [{casa:false},{historia_3112:false}])
    assert.deepEqual(await simular(atual,c,op),await simular(antes,c,op),c.id)
  const teste=await simular(atual,c)
  if (deps('lib/roteiroPorLetras3112.ts').contarLetras3112(c.pedido)<190) {
    const frase = fonte.match(/^const classificarRelato0201 = '(.+)'$/m)[1]
    assert.match(frase,/short account.*counts as a story/)
    const leitor = original.chamadas.find(t=>t.response_format.json_schema.name==='leitura_ideia_3112')
    leitor.messages[0].content=leitor.messages[0].content.replace(/^kind: .*$/m,frase)
  }
  assert.equal(escritas(teste).length,2,c.id)
  for(const w of escritas(teste)) {
    const s=w.messages[0].content
    conferir(s,w.response_format.json_schema.schema.properties.arrival?240:200)
    assert.ok(w.messages[1].content.includes(c.pedido))
    w.messages[0].content=escritas(original)[0].messages[0].content
  }
  assert.deepEqual(teste,original,c.id)
  if (c.dados) assert.equal(teste.script,c.roteiro,c.id+' '+teste.motivo)
  else assert.equal(teste.motivo,'other')
}
console.log('PASS 36 casos, modo desligado, conta comum e pedidos sem ensaio contra 58e837489')

const rita=casos.find(c=>c.id==='P1'), queda=casos.find(c=>c.id==='V15')
const corrigida={...rita.dados,place:'A sunny yard with a clothesline',
  s2:'Pingo, a small gray cat, jumps to catch a bird’s shadow on the sheet',
  s3:'Rita cuts a bird from scrap fabric and hangs the fabric bird for Pingo'}
const pronta=await simular(atual,rita,{},corrigida)
const segmentos=[...pronta.script.matchAll(/\[Pexels: (.+?)\] (.+)/g)].map(([,pexelsQuery,voiceover])=>({pexelsQuery,voiceover}))
const {pistasDoRoteirista3112,umaTomada3112}=createOfflineLoader({globals,mocks:{'../openaiDireto2512':{}}})('lib/cinematic/cenaDoRoteirista3112.ts')
const cena=pistasDoRoteirista3112({segundos:15,classico:true,narrado:true,casa:true},{hasMarkers:true,segments:segmentos})
assert.ok(cena.pistas[1].includes(corrigida.s2) && cena.pistas[2].includes(corrigida.s3))
const motor=umaTomada3112(['15-second vertical 9:16 film, 3 shots with hard cuts.',
  ...cena.pistas.map((p,i)=>i*5+'-'+(i+1)*5+' s (shot '+(i+1)+', hard cut): '+p+'.')].join('\n'),cena)
assert.match(motor,/ONE single continuous shot/)
assert.ok(motor.includes(corrigida.s2) && motor.includes(corrigida.s3))
for(const [i,parte] of segmentos.entries())assert.equal(parte.voiceover,rita.dados['l'+(i+1)])
const casa=deps('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const post=salaHistoria({source:ensaio,casa,ideia:rita.pedido,ligado:{language:'pt'},texto:JSON.stringify(corrigida),
  velho:queda.roteiro,okIdeia:'{"kind":"story","minor":false}',okHistoria:'{"minor":false}'})
for(const [body,op,ativa] of [[{historia_3112:true},{},true],[{},{},false],
  [{historia_3112:true,como_cliente:true},{},false],[{historia_3112:true},{user:{id:'externo',email:'user@example.org'}},false]]){
  const r=await post(body,op)
  assert.equal(r.res.body.script,pronta.script)
  const pedidos=r.luna.filter(([c])=>c.response_format.json_schema.name==='historia_3112')
  assert.equal(pedidos.length,2)
  for(const [c] of pedidos)assert.equal(c.messages[0].content.includes('self-contained picture'),ativa)
}
for(const emPe0101 of [false,true]){
  const d={...queda.dados}
  if(!emPe0101){delete d.pose;delete d.arrival}
  const t=await simular(atual,queda,{emPe0101,faixa:{min:40,max:48}},d)
  const s=escritas(t)[0].messages[0].content
  conferir(s,emPe0101?240:200)
  assert.match(s,/41 to 44 words together/)
  assert.equal(t.script,queda.roteiro)
  assert.equal((await simular(atual,queda,{emPe0101},{...d,s1:'a'.repeat(emPe0101?241:201)})).motivo,'formato')
}
const visual={...corrigida,kind:'visual',lettering:[],given:'1: sheet\n2: Pingo\n3: fabric bird'}
const filme=async h=>simular(h,rita,{lerVisual:true,somenteVisual:true},visual,'visual')
const comObjetos=await filme(atual)
assert.ok(comObjetos.script)
for(const w of escritas(comObjetos)){
  const frase='\n'+atual.objetosEmCena0201(true,true)
  assert.ok(w.messages[0].content.endsWith(frase))
  w.messages[0].content=w.messages[0].content.slice(0,-frase.length)
}
assert.deepEqual(comObjetos,await filme(antes))
for(const [de,para] of [
  ['self-contained picture','picture'],['EVERY visible action','the main action'],
  ['never use a pronoun','use a pronoun'],['the same short name or role','the full description'],
  ['the actual ending completed','the setup'],['Shorten appearance and background first','Shorten action first'],
  ['silently translate the visible events','read'],['6 to 9 words.','10 to 14 words.'],
  ['comCenaCompleta0201(pedido, comCara)','pedido'],
]){
  assert.equal(fonte.split(de).length,2,de)
  const r=await simular(abrir(fonte.replace(de,para)),rita)
  assert.throws(()=>conferir(escritas(r)[0].messages[0].content,240),assert.AssertionError,de)
}
console.log('PASS instruções, entrega de pistas simuladas, tetos, visual e mutantes')

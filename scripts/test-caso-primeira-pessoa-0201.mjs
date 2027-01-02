// node scripts/test-caso-primeira-pessoa-0201.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { modoCenaCompleta0201 } from './test-support/modos-historia-0101.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'

const casos = JSON.parse(readFileSync(new URL('./test-support/relatos-0201.json', import.meta.url)))
const mod = 'lib/historia3112.ts'
const fonte = readFileSync(mod,'utf8').replaceAll('\r','')
const globals = { AbortController, AbortSignal, setTimeout, clearTimeout }
const deps = createOfflineLoader({globals})
const mocks = Object.fromEntries([...fonte.matchAll(/from '(\.\/[^']+)'/g)].map(([,id])=>[id,deps('lib/'+id.slice(2))]))
const abrir = codigo => createOfflineLoader({globals,mocks,source:(f,t)=>f===mod?codigo:t})(mod)
const h = abrir(fonte)
const off = abrir(modoCenaCompleta0201('off')(mod, fonte))
const { contarLetras3112: letras } = deps('lib/roteiroPorLetras3112.ts')
const body = {engine:'cinematic_ai', historia_3112:true}
const entra = (api, t, b={}, casa=true) => api.entraHistoria3112({...body,...b},t,15,casa,false)
const sofa = casos[9]
const dados = ({falas:[l1,l2,l3],id}) => ({
  kind:'story', given:'The teller recounts a mishap.', why:'A surprise.', object:'prop',
  pose:'moving', arrival:'none', l1,l2,l3,
  place:'A small room with soft morning light',
  s1:'A dark-haired woman in a blue shirt sleeps on the sofa',
  s2:'The woman in blue opens her eyes and looks around the quiet room',
  s3:'The woman in blue sees the dog eating the turkey beside the sofa',
  ...(id==='R10'?{}:{
    place:'A quiet spot with warm evening light',
    s1:'A dark-haired woman in a blue shirt steps into view',
    s2:'The woman in blue looks down and slowly lifts her arm',
    s3:'The woman in blue turns toward the camera and lowers her arm',
  }),
})
const pronta = '{"kind":"ready","minor":false}'
const final = '{"minor":false}'
const resposta = content=>({choices:[{finish_reason:'stop',message:{content}}]})
const post = salaHistoria({casa:deps('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0],
  ligado:{...body,language:'pt'}, velho:JSON.parse(readFileSync('scripts/test-support/cenas-0201.json')).find(c=>c.id==='V15').roteiro,
  okIdeia:pronta, okHistoria:final})
function conferirPedido(s) {
  assert.match(s,/only to first-person experiences, never add a teller to other stories/)
  assert.match(s,/Aim for 190 to 250 characters including spaces/)
  assert.match(s,/personal account is a story, not finished narration/)
  assert.match(s,/verb endings or possessives alone/)
  assert.match(s,/original tense and first person singular or plural/)
  assert.match(s,/Correct accents, spelling and punctuation/)
  assert.match(s,/every fact, number, time, family relationship, who did what and the exact ending/)
  assert.match(s,/no moral or closing comment/)
  assert.match(s,/only with visible details of those same events/)
  assert.match(s,/one consistent person on screen.*same role, appearance and clothing/)
}
function conferirFala(script,c) {
  assert.equal(typeof script,'string',c.id+' sem roteiro')
  const partes=[...script.matchAll(/\[Pexels: ([^\]]+)\] (.+)/g)]
  assert.deepEqual(partes.map(m=>m[2]),c.falas,c.id)
  assert.ok(partes.every(m=>/woman in (a )?blue/.test(m[1])))
  const fala = c.falas.join(' ')
  assert.deepEqual(fala.match(/\d+/g),c.ideia.match(/\d+/g),c.id)
  assert.ok(letras(fala)>=190 && letras(fala)<=250,c.id)
}
assert.equal(new Set(casos.map(c=>c.id)).size,20)
for(const c of casos) {
  assert.ok(letras(c.ideia)<190 && entra(h,c.ideia),c.id)
  const r=await post({topic:c.ideia},{nova:()=>resposta(JSON.stringify(dados(c))),
    lerMenor:()=>resposta('{"romance_com_menor":false,"sexual_com_menor":false,"duvida":false}')})
  assert.ok(r.meta?.historia?.ok,c.id+' '+JSON.stringify(r.meta?.historia))
  const chamadas=nome=>r.luna.map(([p])=>p).filter(p=>p.response_format.json_schema.name===nome)
  assert.match(chamadas('leitura_ideia_3112')[0].messages[0].content,/short account.*counts as a story/)
  assert.equal(chamadas('leitura_historia_3112').length,1)
  if(c.id==='R16') assert.equal(chamadas('leitura_menor_3112').length,1)
  const escritos=chamadas('historia_3112')
  assert.equal(escritos.length,2)
  for(const p of escritos){
    conferirPedido(p.messages[0].content)
    assert.ok(p.messages[1].content.includes('<idea>'+c.ideia+'</idea>'))
  }
  conferirFala(r.res.body.script,c)
}
console.log('PASS 20 relatos na rota, falas simuladas intactas, números, piso, teto e identidade')

const literais = [
  ['Do not paraphrase: ', 'I took my boots off and found a spoon inside the left one.', 'en'],
  ['use minhas palavras: ', 'Eu abri a mala e vi que tinha levado a roupa do meu avô.', 'pt'],
  ['Não reescreva. ', 'Eu pulei a poça e perdi meu chinelo na lama!', 'pt'],
  ['Keep every word: ', 'I missed the ferry and spent the night on the pier.', 'en'],
]
function conferirLiteral(api) {
  for (const [ordem,fala] of literais) {
    const pedido=ordem+fala
    assert.equal(entra(api,pedido),false,pedido)
    assert.equal(api.admiteVisual0101(pedido,body,true),false)
    assert.equal(api.falaLiteral0201(pedido,body,true),fala)
    assert.equal(api.falaLiteral0201(fala+' '+ordem.replace(/[:. ]+$/,''),body,true),fala)
  }
}
conferirLiteral(h)
for(const [ordem,fala,language] of literais){
  const r=await post({topic:ordem+fala,language})
  assert.ok(r.moderou)
  assert.equal(r.res.body.script,fala)
  assert.equal(r.res.body.pastedScript,true)
  assert.equal(r.atuais.length,0)
  assert.equal(r.luna.filter(([p])=>p.response_format.json_schema.name==='historia_3112').length,0)
}
for(const [de,para] of [['colado || manterPalavras0101.test','colado || false && manterPalavras0101.test'],
  ['const ordem = manterPalavras0101.exec(ideia)','const ordem = null']]){
  assert.ok(fonte.includes(de))
  assert.throws(()=>conferirLiteral(abrir(fonte.replace(de,para))),assert.AssertionError)
}
console.log('PASS texto literal intacto na rota, duas portas e mutantes')

async function simular(api,ideia=sofa.ideia,op={},tipo=pronta,d=dados(sofa)) {
  const pedidos=[]
  const r=await api.escreverHistoria3112({
    ideia,lingua:'pt',longa:Array.from(ideia).length>160,casa:true,historia_3112:true,
    emPe0101:true,faixa:{min:34,max:48},prazoMs:18000,...op,
    chamar:async c=>{
      pedidos.push(c)
      switch(c.response_format.json_schema.name) {
        case 'leitura_ideia_3112': return tipo
        case 'leitura_historia_3112': return final
        case 'historia_3112': return JSON.stringify(d)
        default: throw Error('leitura inesperada')
      }
    },
  })
  return {...r,leitor:pedidos[0].messages[0].content,escritor:pedidos.find(p=>p.response_format.json_schema.name==='historia_3112')?.messages[0].content}
}
async function limites(api) {
  for (const n of [160,161,189,190,191,250]) {
    const ideia=sofa.ideia+' '+ 'a'.repeat(n-letras(sofa.ideia)-1)
    assert.equal(letras(ideia),n)
    const r=await simular(api,ideia)
    if(n<190){
      assert.match(r.leitor,/kind: "other" for requests to read, film or keep exact words, scripts, dialogue transcripts, standalone quotes, song lyrics, poems, lists, steps, sequels/)
      assert.match(r.leitor,/minor: true/)
      conferirPedido(r.escritor)
      conferirFala(r.script,sofa)
    }else{
      assert.equal(r.historia.motivo,'leitura_ready')
      assert.doesNotMatch(r.escritor,/personal account is a story/)
    }
  }
}
async function isolamento(api) {
  for(const [chave,op] of [[off,{}],[api,{casa:false}],[api,{historia_3112:false}]]){
    const r=await simular(chave,sofa.ideia,op)
    assert.equal(r.historia.motivo,'leitura_ready')
    assert.doesNotMatch(r.escritor,/personal account is a story/)
  }
  assert.equal((await simular(api,sofa.ideia,{},'{"kind":"other","minor":false}')).historia.motivo,'leitura_other')
  assert.equal((await simular(api,sofa.ideia,{somenteVisual:true,lerVisual:true})).historia.motivo,'leitura_ready')
  assert.ok(entra(api,casos[0].ideia))
  assert.ok(!entra(api,casos[0].ideia,{como_cliente:true}))
  assert.ok(!entra(api,casos[0].ideia,{},false))
  for(const b of [{script_mode:'verbatim'},{voice_mode:'characters'},{series_parent:true}]) assert.ok(!entra(api,sofa.ideia,b))
  for(const t of ['Use my exact words: I missed my train.', 'Ana: Where is my hat?\nEva: Under the bed.', '1. Salt\n2. Pepper']) assert.ok(!entra(api,t))
}
async function teto(api){
  for(const n of [250,251]){
    const d=dados(sofa)
    d.l3=d.l3.replace('peru','p'.repeat(n-letras(sofa.falas.join(' '))+4))
    const r=await simular(api,sofa.ideia,{},pronta,d)
    assert.equal(r.historia.letras,n)
    assert.equal(r.historia.ok,n===250)
    if(n>250)assert.equal(r.historia.motivo,'tamanho')
  }
}
await limites(h)
await isolamento(h)
await teto(h)
for(const [de,para,prova] of [
  ['< pisoLetras','<= pisoLetras',limites],
  ["curta && d.kind === 'ready'",'false',limites],
  ["curta && d.kind === 'ready'",'curta',isolamento],
  ['!p.somenteVisual && relatoCurto0201','relatoCurto0201',isolamento],
  ['!curta && narrationWordCount','narrationWordCount',isolamento],
  ['&& body.como_cliente !== true)',')',isolamento],
  ['const tetoLetras = 250','const tetoLetras = 251',teto],
  ['"other" for requests to read','"ready" for requests to read',limites],
  ...['first person singular or plural','number, time, family relationship','no moral','only with visible details','one consistent person on screen','Correct accents'].map(s=>[s,'',limites]),
]){
  const alterado=fonte.replaceAll(de,para)
  assert.notEqual(alterado,fonte,de)
  const mutante=abrir(alterado)
  await assert.rejects(prova(mutante),{name:'AssertionError'},de)
}
console.log('PASS 160/161, 189/190, 250/251, modos, exclusões e mutantes')

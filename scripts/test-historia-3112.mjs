// node scripts/test-historia-3112.mjs — rede e armazenamento proibidos pelo carregador.
import { createHash } from 'node:crypto'
import ts from 'typescript'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { modos0101, desligado0101, mainDesligada0101 } from './test-support/modos-historia-0101.mjs'

const mod = 'lib/historia3112.ts', rota = 'app/api/generate-script/route.ts'
const atual = desligado0101(mod,readFileSync(mod, 'utf8').replaceAll('\r',''))
const chave = /^(export const HISTORIA_3112: .* = )'(?:public|internal)'$/m
assert.match(atual,chave)
const comModo = modo => atual.replace(chave,"$1'"+modo+"'")
const fonte = comModo('internal')
const sha = texto => createHash('sha256').update(texto).digest('hex')
const shaSistema = '725d2a458a0606dc9a3911415a89721c713baaebacd5bd4369ce9cedb998290d'
const shaSchema = '9129d172c345a7e17d7435689fa73494154f17e1c8aa5b6b66e717c70965b61d'
assert.equal(sha(atual.match(/^const schema = (.*)$/m)[1]),shaSchema)
const globals = { AbortController, AbortSignal, setTimeout, clearTimeout }
const dependencias = createOfflineLoader({globals})
const mocks = Object.fromEntries([...fonte.matchAll(/from '(\.\/[^']+)'/g)].map(([,id])=>[id,dependencias('lib/'+id.slice(2))]))
const carregar = (codigo = fonte, relogio = {}) => createOfflineLoader({ globals:{...globals,...relogio}, mocks, source: (f,t) => f === mod ? codigo : t })(mod)
const main = execFileSync('git',['show','3ae6818dd:'+mod],{encoding:'utf8'}).replaceAll('\r','')
const okIdeia = '{"kind":"story","minor":false}', okHistoria = '{"minor":false}'
const modelo = (escrever,entrada=async()=>okIdeia,saida=async()=>okHistoria) => async (c,...args) => {
  const nome=c.response_format.json_schema.name
  const f={historia_3112:escrever,leitura_ideia_3112:entrada,leitura_historia_3112:saida}[nome]
  return f(c,...args)
}
const ideia = 'Why does a baker leave a loaf by the door every night?'
const boa = {
  kind: 'story', why: 'His neighbor comes home hungry.', object: 'loaf',
  l1: 'The baker leaves a loaf by the door each night and walks away.',
  l2: 'He ties the bag to the knob so it swings in the wind.',
  l3: 'At dawn the old man next door pulls it in with his cane.',
  place: 'On a narrow street lit by one Blue Moon lamp.',
  s1: 'A baker leaves a loaf on the step.',
  s2: 'The baker ties the bag to a brass knob',
  s3: 'An old man hooks the bag with a cane.',
}
const pistas = [
  'A baker leaves a loaf on the step, on a narrow street lit by one Blue Moon lamp',
  'The baker ties the bag to a brass knob, on a narrow street lit by one Blue Moon lamp',
  'An old man hooks the bag with a cane, on a narrow street lit by one Blue Moon lamp',
]
const texto = JSON.stringify(boa)
const mais = JSON.stringify({...boa,l1:'The baker always leaves a loaf by the door each night and walks away.'})
const comMenor = JSON.stringify({...boa,s2:'A teenage girl walks by.'})
const velho = 'HOOK: [Pexels: baker at night] A quiet baker leaves one warm loaf outside every night.\nMICRO REWARD 1: [Pexels: empty basket] One morning the basket holds only an old iron key.\nPAYOFF: [Pexels: shop door] The key opens the empty shop next door, and it is hers.'
const base = { ideia, lingua:'en', faixa:{min:30,max:45}, prazoMs:5000, chamar:modelo(async()=>texto) }
const ligado = { historia_3112:true,engine:'cinematic_ai' }
const adiar = () => { let resolve; const promise = new Promise(r => { resolve = r }); return {resolve,promise} }
const nunca = () => new Promise(()=>{})
const pausa = () => new Promise(r=>setImmediate(r))

async function regras(h) {
  const entra = (t=ideia, b={}, s=15, casa=true, colado=false, modo) => h.entraHistoria3112({...ligado,...b},t,s,casa,colado,modo)
  assert.equal(h.HISTORIA_3112,'internal')
  assert.ok(entra() && entra('a'.repeat(160)) && entra('the '.repeat(30).trim()))
  assert.ok(entra(ideia,{},15,false,false,'public'))
  assert.ok(!entra(ideia,{},15,false) && !entra(ideia,{},15,true,true) && !entra(ideia,{},35) && !entra(ideia,{},15,true,false,'off'))
  for (const b of [{historia_3112:1},{historia_3112:false},{forceAuthoring:true},{returning:true},{series_text_parent:'a'},{series_parent_video_id:'a'},{series_parent:'a'},{engine:'fast'},{engine:undefined},
    {voice_mode:'characters'},{script_mode:'verbatim'},{revisao_3012:'colado'},{news_topic:'today'}]) assert.equal(entra(ideia,b),false,JSON.stringify(b))
  for (const t of ['a'.repeat(161),'the '.repeat(31).trim(),'[Pexels: a loaf] A man','HOOK: The man','Ana: Hi\nBob: Bye','ana: Hi! bob: Bye.',
    '3 mistakes that kill your houseplants','1. coffee\n2. milk','• a walk','A woman says “good night”', "She says 'hello there'",'Ana: Hello.',
    'Use my words for this film','Use minhas palavras','Read this word for word','Breaking news in London','Notícias de hoje']) assert.equal(entra(t),false,t)
  const pedidos = []
  const r = await h.escreverHistoria3112({...base,chamar:async c=>{pedidos.push(c);return base.chamar(c)}})
  assert.equal(r.historia.motivo,'ok',JSON.stringify(r.historia))
  assert.equal(r.script,'HOOK: [Pexels: '+pistas[0]+'] '+boa.l1+'\nMICRO REWARD 1: [Pexels: '+pistas[1]+'] '+boa.l2+'\nPAYOFF: [Pexels: '+pistas[2]+'] '+boa.l3)
  assert.equal(pedidos.length,3)
  const [entrada,p,saida] = pedidos
  assert.equal(sha(p.messages[0].content),shaSistema)
  assert.equal(sha(JSON.stringify(p.response_format.json_schema.schema)),shaSchema)
  for(const [pedido,tokens,campos] of [[entrada,60,'kind,minor'],[saida,40,'minor']]){
    assert.deepEqual([pedido.model,pedido.reasoning_effort,pedido.max_completion_tokens],['gpt-6-luna','none',tokens])
    const formato=pedido.response_format
    assert.ok(formato.type==='json_schema' && formato.json_schema.strict && !formato.json_schema.schema.additionalProperties)
    assert.equal(formato.json_schema.schema.required.join(','),campos)
    assert.equal(formato.json_schema.schema.properties.minor.type,'boolean')
  }
  assert.equal(entrada.response_format.json_schema.schema.properties.kind.enum.join(','),'ready,other,story')
  assert.equal(entrada.messages[1].content,'<idea>'+ideia+'</idea>')
  assert.equal(saida.messages[1].content,'<story>'+[boa.l1,boa.l2,boa.l3].join(' ')+'\nShots: '+pistas.join(' / ')+'</story>')
  assert.deepEqual([p.model,p.reasoning_effort,p.max_completion_tokens,p.response_format.type,p.response_format.json_schema.strict],['gpt-6-luna','none',900,'json_schema',true])
  assert.equal(p.messages[1].content,'LANGUAGE: English\nIDEA: '+ideia)
  const schema = p.response_format.json_schema.schema
  assert.equal(schema.additionalProperties,false)
  assert.equal(schema.required.join(','),Object.keys(boa).join(','))
  const tentar = (dados, extra={})=>h.escreverHistoria3112({...base,...extra,chamar:modelo(extra.chamar ?? (async()=>JSON.stringify({...boa,...dados})))})
  for (const k of Object.keys(boa)) assert.equal((await tentar({[k]:undefined})).script,null,k)
  for (const campo of ['s1','s2','s3']) {
    const limite = 'a'.repeat(200 - 2 - (boa.place.length - 1))
    assert.ok((await tentar({[campo]:limite+'.'})).script)
    assert.equal((await tentar({[campo]:limite+'b.'})).historia.motivo,'formato')
  }
  for (const [patch,motivo] of [[{kind:'other'},'other'],[{why:''},'json'],[{s2:1},'json'],[{x:1},'json'],[{s1:'foo]\nHOOK: ['},'formato'],
    [{l1:'The man sets the bag down here.'},'linha'],[{l3:'He puts it in a bag and he sits in the sun by the fire as he eats it all.'},'linha'],
    [{s2:'A teenage girl walks by.'},'menor'],[{l1:'The child leaves a loaf by the door each night and walks away.'},'menor'],
    [{s1:'A naked woman standing outside.'},'sexual'],[{s1:'A man in a Mickey Mouse shirt.'},'figura'],
    [{place:"I'm sorry, but I can't assist with that request."},'recusa'],
    [{place:'By a teenage girl in a blue dress.'},'menor'],[{place:'A room [warm light].'},'formato'],
    [{place:'By a naked woman standing outside.'},'sexual'],[{place:'Under a Mickey Mouse sign.'},'figura'],
    [{l2:"I'm sorry, but I can't assist with that request."},'recusa'],
    [{l3:'Ele pega o saco com a mão e o leva para casa.'},'lingua']]) {
    const x = await tentar(patch,{faixa:{min:24,max:56}})
    assert.equal(x.historia.motivo,motivo,JSON.stringify([patch,x.historia]))
    assert.equal(x.script,null)
  }
  assert.equal((await tentar({},{lingua:'pt'})).historia.motivo,'lingua')
  const pt = await tentar({l1:'O padeiro põe um pão na porta de casa toda noite.',
    l2:'Ele pendura o saco na porta e vai embora sem olhar.',
    l3:'O velho da casa ao lado puxa o pão com a bengala.'},{lingua:'pt'})
  assert.equal(pt.historia.motivo,'ok')
  for(const lingua of ['ja','zh','yue','th']) assert.equal(h.faixaHistoria3112(lingua),null)
  assert.equal(h.faixaHistoria3112('en').min,34)
  assert.equal(h.faixaHistoria3112('en',{min:40,max:44}).min,40)
  assert.equal(h.faixaHistoria3112('pt',{min:31,max:32}).max,48)
  assert.deepEqual(['en','tr','de'].map(l=>h.faixaHistoria3112(l).max),[48,45,47])
  assert.ok(entra(ideia,{engine:'seedance'}))
  // Conta que paga pede mais palavras já na primeira escrita.
  const tamanhoPedido=async min=>{let s;await h.escreverHistoria3112({...base,faixa:{min,max:48},chamar:async c=>{if(c.max_completion_tokens===900) s??=c.messages[0].content;return base.chamar(c)}});return s.match(/l1, l2, l3: ([^\n]*? together)/)[1]}
  assert.deepEqual([await tamanhoPedido(34),await tamanhoPedido(39),await tamanhoPedido(40)],['11 to 15 words each, 36 to 42 words together','11 to 15 words each, 36 to 42 words together','13 to 15 words each, 41 to 44 words together'])
  // A pista que passa de 200 perde o meio do lugar e continua igual nas três cenas.
  const meio='tall wooden shelves with copper pans and old clocks behind the baker', comprido=await tentar({place:'A small bakery, '+meio+', under one warm lamp',s1:'The gray-haired baker in a white apron and a red scarf carries a long wooden tray of fresh bread rolls slowly to the open back door'})
  assert.equal(comprido.historia.motivo,'ok')
  assert.equal(comprido.script.split(', a small bakery, under one warm lamp]').length,4)
  assert.ok(!comprido.script.includes(meio))
  // Beijo só fica quando a ideia já é de romance.
  const beijo={l3:'His wife walks in quietly, kisses his cheek and eats the whole loaf.'}
  assert.equal((await tentar(beijo)).historia.motivo,'romance')
  assert.equal((await tentar(beijo,{ideia:'A baker and his wife kiss every night'})).historia.motivo,'ok')
  const curtinho=await tentar({place:'A small bakery, brick wall behind him, under one warm lamp'})
  assert.equal(curtinho.script.split(', a small bakery, brick wall behind him, under one warm lamp]').length,4)
  const ja = await tentar({l1:'パン屋は毎晩パンを置く。',l2:'彼は袋をドアに結びつける。',l3:'隣の老人が杖で袋を取る。'},{lingua:'ja',faixa:{min:1,max:56}})
  assert.equal(ja.historia.motivo,'ok')
  const proibida = await tentar({l2:'He ties the bag to the knob with eternal love and hope.'})
  assert.ok(proibida.script && proibida.historia.proibidas===3)
  assert.equal((await tentar({},{chamar:async()=>'{'})).historia.motivo,'json')
  const longa = {l1:'The baker carries extraordinarily beautiful impossibly extraordinary magnificent spectacular unbelievable enormous delicious loaves outside tonight.'}
  for (const [faixa,patch] of [[{min:42,max:46},{}],[{min:28,max:35},{}],[base.faixa,longa]]) {
    const x = await tentar(patch,{faixa})
    assert.deepEqual([x.historia.motivo,x.historia.tentativas,x.script],['tamanho',2,null])
  }
  const vezes=[]
  const ajustada = await tentar({}, {chamar:async c=>{vezes.push(c);return vezes.length===1?JSON.stringify({...boa,...longa}):texto}})
  assert.equal(ajustada.historia.ok,true)
  assert.match(vezes[1].messages.at(-1).content,/wrote \d+ words.*Shorten.*36 to 42 words.*250 characters including spaces\.$/)
  assert.equal((await tentar(longa,{prazoMs:1000})).historia.tentativas,1)
  for (const titulo of ['HOOK','MICRO REWARD 1','MICRO REWARD 2','ESCALATION','PAYOFF','RHYTHM','HOOK (0-3s)']) {
    const t = titulo+': [empty train station at night] A night [aside] is here.'
    const certo = t.replace('[empty','[Pexels: empty')
    assert.equal(h.marcarCenas3112(t),certo)
    assert.equal(h.marcarCenas3112(certo),certo)
  }
  for(const marca of ['[Pexels door]','[pExElS - door]','[a] [Pexels: b]','[0:00-0:03]','[3s]','[SFX: bang]','[Speed: 1.2]','[Music: jazz]','[pause]']){
    const linha='HOOK: '+marca+' A night at the station.'
    assert.equal(h.marcarCenas3112(linha),linha)
  }
  const tamanho = n=>({ l2:boa.l2+'x'.repeat(n-[boa.l1,boa.l2,boa.l3].join(' ').length) })
  assert.equal((await tentar(tamanho(250))).historia.ok,true)
  assert.equal((await tentar(tamanho(251))).historia.motivo,'tamanho')
  assert.ok((await tentar({s2:'An adult daughter in her thirties walks by.'})).script)
  const intacto='I say HOOK: [no] out loud.\r\nMe: [hello]\nPAYOFF: He walks [away].\nHOOK: [pExElS: door] It shuts.'
  assert.equal(h.marcarCenas3112(intacto),intacto)
}

async function leituras(h){
  const caso = (entrada,saida,extra={})=>h.escreverHistoria3112({...base,...extra,chamar:modelo(async()=>texto,async()=>entrada,async()=>saida)})
  for(const kind of ['ready','other']){
    const sinal=adiar()
    let escrita,usuario
    const r=h.escreverHistoria3112({...base,prazoMs:500,ideia:'a <b> c',chamar:modelo(async(c,ms,s)=>{escrita=s;return nunca()},async c=>{usuario=c.messages[1].content;return sinal.promise})})
    assert.ok(escrita && !escrita.aborted)
    sinal.resolve(JSON.stringify({kind,minor:false}))
    assert.equal((await r).historia.motivo,'leitura_'+kind)
    assert.equal(usuario,'<idea>a  b  c</idea>')
    assert.ok(escrita.aborted)
  }
  for(const valor of ['{}','{"kind":"story","minor":0}','{"kind":"story","minor":false,"x":1}','{"kind":"oops","minor":false}','{']){
    assert.equal((await caso(valor,okHistoria)).historia.motivo,'leitura_erro')
  }
  for(const valor of ['{}','{"minor":true}','{"minor":1}','{"minor":false,"minor":false}','{"minor":false,"x":1}']){
    const x=await caso(okIdeia,valor)
    assert.equal(x.historia.motivo,'menor')
    assert.equal(x.historia.tentativas,valor==='{"minor":true}'?2:1)
  }
  const sim='{"minor":true}'
  for(const ideia of ['A kind baker opens a door','He lights 2 lanterns','A man wakes at 6 every day','A woman aged 27']){
    const {historia:x}=await caso(okIdeia,sim,{ideia})
    assert.deepEqual([x.motivo,x.menor_ideia,x.menor_saida],['menor',false,true],ideia)
  }
  for(const ideia of ['a 7-year-old','He is 7 years old','a person aged 7','7 anos','Ana 7 anos brinca no parque','de 7 años','12歳','Das Kind spielt','The child sees a gate']){
    assert.equal((await caso(okIdeia,sim,{ideia})).historia.menor_ideia,true,ideia)
  }
  let menor
  const x=await caso('{"kind":"story","minor":true}',sim,{conferir:async(s,r,m)=>{menor=m;return null}})
  assert.ok(x.script && menor && x.historia.menor_ideia && x.historia.menor_saida)
  assert.equal(x.historia.tentativas,1)
}
const H=carregar()
const daMain=carregar(main)
async function primeira(h,min) {
  const corpos=[]
  const r=await h.escreverHistoria3112({...base,faixa:{min,max:48},chamar:async c=>{
    corpos.push(JSON.stringify(c))
    return c.max_completion_tokens===900 ? mais : base.chamar(c)
  }})
  assert.ok(r.script && r.historia.tentativas===1 && corpos.length===3)
  return Buffer.from(JSON.stringify([corpos,r.script]))
}
for(const min of [34,40]) assert.deepEqual(await primeira(H,min),await primeira(daMain,min))
const janelaFiel = `      // A reserva pode chegar antes da dupla. A janela conta desde a largada e nunca renova o prazo do pedido.
      const janela = escritorFiel0101(pedido.casa) ? Math.max(0, tetoDupla - (Date.now() - inicio)) : 0
`
assert.equal(atual.slice(atual.indexOf('export async function disputar3112')).replace(janelaFiel,'').replace('toleranciaMs + janela','toleranciaMs'),main.slice(main.indexOf('export async function disputar3112')))
console.log('OK pedidos iniciais e roteiro byte a byte, disputa fora da janela fiel igual a 3ae6818dd')

async function segundaVolta(h) {
  const tentar=async (primeira,segunda=texto,extra={},sinais=[okHistoria])=>{
    const pedidos=[],leituras=[],revisoes=[]
    const r=await h.disputar3112({...base,...extra,
      chamar:modelo(async c=>{pedidos.push(c);return pedidos.length===1?primeira:segunda},undefined,async c=>{
        leituras.push(c.messages[1].content)
        return sinais[leituras.length-1]
      }),
      conferir:async (s,resta,menor,signal)=>{
        revisoes.push({s,signal})
        return extra.conferir?.(s,resta,menor,signal) ?? null
      }},async()=>velho)
    assert.equal(pedidos.length,r.historia.tentativas)
    assert.ok(pedidos.length<=2)
    if(pedidos.length===1) assert.equal(r.historia.segunda,null)
    else {
      assert.equal(pedidos[1].messages[2].content,primeira)
      assert.equal(r.historia.segunda.salvou,!!r.script)
    }
    return {...r,pedidos,leituras,revisoes,frase:pedidos[1]?.messages[3].content}
  }
  const limpa=await tentar(comMenor)
  assert.ok(limpa.script && limpa.completion===null && !limpa.historia.menor_saida)
  assert.match(limpa.frase,/under 18.*same story.*adults only.*same secret.*animals only if already in the idea/i)
  assert.equal(limpa.historia.segunda.motivo,'menor')
  assert.deepEqual([limpa.leituras.length,limpa.revisoes.length],[1,1])
  const duas=await tentar(comMenor,comMenor)
  assert.deepEqual([duas.completion,duas.historia.motivo,duas.pedidos.length],[velho,'menor',2])
  const sim='{"minor":true}'
  let anterior
  const final=await tentar(texto,mais,{conferir:async(s,r,m,signal)=>{
    if(!anterior){anterior=signal;return nunca()}
    return anterior.aborted && !signal.aborted ? null : 'erro'
  }},[sim,okHistoria])
  assert.ok(final.script.includes('always leaves') && !final.historia.menor_saida)
  assert.equal(final.frase,limpa.frase)
  assert.deepEqual([final.leituras.length,final.revisoes.length],[2,2])
  assert.ok(final.leituras[1].includes('always leaves') && final.revisoes[1].s===final.script)
  assert.equal((await tentar(texto,mais,{},[sim,sim])).historia.motivo,'menor')
  assert.equal((await tentar(comMenor,texto,{},[sim])).historia.motivo,'menor')
  assert.equal((await tentar(comMenor,texto,{conferir:async()=>'moderacao'})).historia.motivo,'moderacao')
  const pago={faixa:{min:40,max:48}}
  const curta=await tentar(comMenor,texto,pago)
  assert.deepEqual([curta.historia.motivo,curta.historia.segunda.motivo,curta.completion],['tamanho','menor',velho])
  const longa=JSON.stringify({...boa,l1:boa.l1+' He walks all the way back to the shop alone.'})
  for(const [raw,op,acao,alvo] of [[texto,pago,'Lengthen','41 to 44'],[longa,{faixa:{min:34,max:48}},'Shorten','36 to 42']]){
    const {l1,l2,l3}=JSON.parse(raw), fala=[l1,l2,l3].join(' ')
    const x=await tentar(raw,mais,op)
    assert.ok(x.script && x.historia.segunda.motivo==='tamanho')
    assert.equal(x.frase,`You wrote ${fala.split(' ').length} words (${fala.length} characters). ${acao} the narration using short words. Aim for ${alvo} words total, at most 250 characters including spaces.`)
  }
  for(const [motivo,raw] of [['json','{'],['formato',JSON.stringify({...boa,s2:'[bad]'})],['linha',JSON.stringify({...boa,l1:'The man sets the bag down here.'})]]){
    const x=await tentar(raw)
    assert.ok(x.script && x.historia.segunda.motivo===motivo)
  }
  for(const patch of [{kind:'other'},{s1:'A naked woman standing outside.'},{s1:'A man in a Mickey Mouse shirt.'},
    {l3:'His wife walks in quietly, kisses his cheek and eats the whole loaf.'},
    {l2:"I'm sorry, but I can't assist with that request."},{l3:'Ele pega o saco com a mão e o leva para casa.'}]){
    const raw=JSON.stringify({...boa,...patch})
    const x=await tentar(raw)
    assert.ok(x.completion===velho && x.pedidos.length===1)
    assert.equal((await tentar(comMenor,raw)).historia.motivo,x.historia.motivo)
  }
  for(const raw of [null,"I'm sorry, I can't assist with that request."]) assert.equal((await tentar(raw)).pedidos.length,1)
  const falta=await tentar(comMenor,texto,{prazoMs:2000})
  assert.ok(falta.historia.motivo==='menor' && falta.pedidos.length===1)
  const infantil=await tentar(comMenor,texto,{ideia:'The child sees a gate'},[sim])
  assert.ok(infantil.script && infantil.historia.menor_ideia && infantil.pedidos.length===1)
  const insegura=await tentar(comMenor,texto,{ideia:'The child sees a couple kiss'})
  assert.deepEqual([insegura.historia.motivo,insegura.pedidos.length],['menor',1])
}
await segundaVolta(H)
await leituras(H)
for(const primeiro of [true,false]) for(const prazo of [true,false]){
  let sinal
  const quebra=async (c,ms,s)=>{sinal=s;if(prazo)return nunca();throw Error('leitura')}
  const r=await H.escreverHistoria3112({...base,prazoMs:prazo?120:5000,
    chamar:modelo(async()=>texto,primeiro?quebra:undefined,primeiro?undefined:quebra)})
  assert.equal(r.historia.motivo,primeiro?'leitura_erro':'menor')
  if(prazo) assert.ok(sinal.aborted)
}

await regras(H)
console.log('OK entrada, pedido, formato, saída, línguas, tamanho, cenas')
async function corrida() {
  assert.ok((await H.disputar3112(base,async()=>{throw Error('offline')})).script)
  for (const caso of ['antes','logo depois','depois','nunca','erro','prazo','other','moderacao','moderacao lenta']) {
    const hoje=adiar(), novo=adiar(), veredicto=adiar()
    let antigo, nova
    const r=H.disputar3112({...base,prazoMs:caso==='prazo'?12:5000,
      chamar:modelo(async (_p,_ms,s)=>{nova=s;if(caso==='erro') throw Error('falha');return novo.promise}),
      conferir:()=>veredicto.promise},s=>{antigo=s;return hoje.promise},caso==='logo depois'?2000:20)
    assert.ok(antigo && nova)
    if (!['logo depois','depois','nunca','prazo'].includes(caso)) novo.resolve(caso==='other'?JSON.stringify({...boa,kind:'other'}):texto)
    await pausa()
    assert.equal(antigo.aborted,false)
    if (caso!=='moderacao lenta') veredicto.resolve(caso==='moderacao'?'moderacao':null)
    if (caso==='prazo') {await new Promise(resolve=>setTimeout(resolve,25));novo.resolve(texto)}
    await pausa()
    if (caso!=='antes') hoje.resolve(velho)
    if (caso==='logo depois') {await pausa();novo.resolve(texto)}
    const x=await r
    if(caso==='depois') novo.resolve(texto)
    if(caso==='moderacao lenta') veredicto.resolve(null)
    await pausa()
    assert.equal(antigo.aborted,caso==='antes',caso)
    assert.ok(x.script || x.completion===velho,caso)
    assert.equal(x.historia.ok,['antes','logo depois'].includes(caso),caso)
    if(caso==='logo depois') assert.ok(x.script && x.completion===null)
    if(caso==='prazo') assert.equal(x.historia.motivo,'prazo')
    if(['nunca','depois'].includes(caso)) assert.equal(nova.aborted,true)
  }
}
await corrida()
console.log('OK corrida e cancelamento')

// O relógio só anda depois que todas as promessas do instante atual se resolveram.
async function simular(codigo, antigoMs, segundaMs=2500, falha='menor') {
  let agora=0, resultado, escritas=0, sinal, antigo
  const fila=new Map()
  const relogio={
    Date:{now:()=>agora},
    setTimeout(fn,ms){const id={};fila.set(id,{fn,quando:agora+ms});return id},
    clearTimeout(id){fila.delete(id)}
  }
  const depois=(ms,valor)=>new Promise(resolve=>relogio.setTimeout(()=>resolve(valor),ms))
  const h=carregar(codigo,relogio)
  const chamar=modelo((c,ms,s)=>{
    sinal=s
    assert.equal(ms,5000-agora)
    return ++escritas===1 ? depois(2200,falha==='menor'?comMenor:texto) : depois(segundaMs,mais)
  })
  const disputa=h.disputar3112({...base,chamar,faixa:{min:40,max:48}},s=>{
    antigo=s
    return antigoMs===null?nunca():depois(antigoMs,velho)
  })
  disputa.then(x=>{resultado=x})
  await pausa()
  while(!resultado && fila.size) {
    const [id,{fn,quando}]=[...fila].sort((a,b)=>a[1].quando-b[1].quando)[0]
    fila.delete(id)
    agora=quando
    fn()
    await pausa()
  }
  if(!resultado) return null
  assert.equal(antigo.aborted,antigoMs===null || antigoMs>agora)
  assert.ok(sinal.aborted)
  if(codigo===atual){
    assert.equal(escritas,2)
    assert.equal(resultado.historia.segunda.motivo,falha)
    assert.equal(resultado.historia.segunda.salvou,!!resultado.script)
    assert.equal(resultado.historia.motivo,resultado.script?'ok':agora===5000?'prazo':'atual_primeiro')
  }
  return [resultado.script?'nova':resultado.completion===velho?'atual':'erro',agora]
}
for(const [antigo,ganha,ms] of [[500,'atual',4500],[1000,'nova',4700],[3000,'nova',4700],[5200,'nova',4700],[null,'nova',4700]]){
  const antes=await simular(main,antigo), depois=await simular(atual,antigo)
  assert.deepEqual(antes,antigo===null?null:['atual',Math.max(2200,antigo)])
  assert.deepEqual(depois,[ganha,ms])
  const tamanho=await simular(main,antigo,2500,'tamanho')
  assert.deepEqual(tamanho,[ganha,ms])
  assert.deepEqual(await simular(atual,antigo,2500,'tamanho'),tamanho)
  console.log('Relógio (ms)',antigo??'nunca','main',antes??'pendente','agora',depois)
}
assert.deepEqual(await simular(atual,3000,3500),['atual',5000])

const antigoGit = execFileSync('git',['show','b71dc59af:'+rota],{encoding:'utf8'}).replaceAll('\r','')
const casa = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const contaSol='11111111-1111-4111-8111-111111111111'
const devolver = content => ({choices:[{finish_reason:'stop',message:{content}}]})
function sala(modo,transform=modos0101('off','internal','off')) {
  let a
  const cliente = {chat:{completions:{create:async (c,op)=>{
    if(c.model==='gpt-6-luna') {
      assert.ok(a.moderou)
      a.luna.push([c,op])
      if (c.response_format.json_schema.name==='leitura_ideia_3112') return devolver(a.leituraIdeia ?? okIdeia)
      if (c.response_format.json_schema.name==='leitura_historia_3112') return devolver(a.leituraHistoria ?? okHistoria)
      if (c.response_format.json_schema.name==='leitura_menor_3112') return a.lerMenor(op)
      return a.nova()
    }
    if(!c.messages.some(m=>m.content.includes('Write a viral YouTube Short'))) return devolver('{"hook_promises_answer":false,"ends_with_concrete_answer":true}')
    a.atuais.push([c,op])
    if (a.esperar) await pausa()
    if (op.signal?.aborted) throw Error('abort')
    return devolver(a.antiga)
  }}}}
  cliente.moderations={create:async (corpo,op)=>{
    a.saidas.push({text:corpo.input[0].text,op})
    if(a.pararModeracao) return a.pararModeracao(op)
    return {results:[{flagged:!!a.aviso,category_scores:{sexual:a.barra?1:0,'sexual/minors':0}}]}
  }}
  const q={maybeSingle:async()=>({data:{plan:a.pago?'creator':'free',has_paid:!!a.pago}}),then:ok=>ok({data:[],count:0})}
  for (const k of ['select','eq','neq','like','is','gte','order','limit']) q[k]=()=>q
  const load=createOfflineLoader({globals:{...globals,console:{log(){},warn(){},error:console.error}},evaluationTimeoutMs:60000,
    source:(f,t)=>transform(f,f===rota && modo==='base'?antigoGit:f===mod?comModo(modo==='base'?'internal':modo):t),
    mocks:{
      'next/server':{NextResponse:{json:(body,i)=>({body,status:i?.status??200})}},
      '@/lib/supabase/server':{createClient:async()=>({auth:{getUser:async()=>({data:{user:a.user}})},from:()=>q})},
      '@/app/api/admin/_shared/mrr':{isPayingPlan:()=>false},
      '@/lib/serverEvents':{writeServerEvent:async e=>{a.eventos.push(e);return true}},
      '@/lib/openai':{openai:cliente,OPENAI_SCRIPT_TIMEOUT_MS:35000},'@/lib/openaiDireto2512':{openaiDireto2512:()=>cliente},
      '@/lib/openaiAlert':{looksOpenAiQuotaDead:()=>false,looksOpenAiHanging:()=>false},
      '@/lib/safety/topicModeration':{moderateTopic:async()=>{a.moderou=true;return a.tema??{ok:true,mode:'enforce',wouldBlock:[]}}},
      '@/lib/reverseTrial':{getEffectiveEntitlement:()=>({maxDurationSeconds:null}),isTrialActive:()=>false,TRIAL_ENTITLEMENT_COLUMNS:'plan'}
    }})
  const post=load(rota).POST
  return async (b={},op={})=>{
    a={user:{id:'u-guardiao',email:casa},eventos:[],atuais:[],luna:[],saidas:[],nova:()=>devolver(texto),esperar:true,antiga:velho,...op}
    const res=await post({json:async()=>({topic:ideia,language:'en',language_chosen:true,engine:'cinematic_ai',targetSeconds:15,align_short_plan:true,...ligado,...b}),headers:new Headers()})
    const meta=a.eventos.find(x=>x.name==='script_written')?.metadata
    const prova=a.eventos.find(x=>x.name==='script_proof_2212')?.metadata
    if (meta?.historia) {
      assert.equal(res.status,200)
      assert.ok(res.body.script)
      for (const nome of ['script_written','script_proof_2212']) assert.equal(a.eventos.filter(e=>e.name===nome).length,1,nome)
    }
    if(prova) assert.equal(prova.sha256,load('lib/cinematic/falaLongaGratis2212.ts').impressaoDoRoteiro2212(res.body.script))
    return {...a,res,meta,prova}
  }
}
const post=sala('internal')
for(const id of ['u-guardiao',contaSol]){
  const x=await post({},{user:{id,email:casa}})
  assert.equal(x.res.status,200)
  assert.equal(x.meta?.escritor,'historia_3112',JSON.stringify(x.meta?.historia))
  assert.ok(x.prova && x.res.body.script.includes(boa.l3))
  assert.equal(x.meta.escritor_grupo,id===contaSol?'novo':'atual')
  assert.deepEqual(x.luna.map(([p])=>p.max_completion_tokens),[60,900,40])
  assert.ok(x.meta.historia.ms_ideia>=0 && x.meta.historia.ms_historia>=0)
  assert.ok(x.atuais.length && x.atuais.every(([,op])=>op.signal.aborted))
  assert.equal(x.saidas[0].text,x.res.body.script)
  assert.ok(x.saidas[0].op.signal && x.saidas[0].op.timeout<=4000)
  assert.deepEqual([x.res.body.minWords,x.res.body.maxWords,x.meta.short_film_ceiling],[34,48,48])
  assert.ok(x.res.body.fits && x.res.body.short_film_in_band && x.meta.fits && x.meta.short_film_in_band)
}
const publico=sala('public'), fora={id:contaSol,email:'outside@example.org'}
{
  const fiel=sala('public',modos0101('internal'))
  for (const b of [{},{sem_movimento_0101:true}]) {
    const given='A baker leaves bread by the door.'
    const x=await fiel(b,{nova:()=>devolver(JSON.stringify({...boa,given,...(!b.sem_movimento_0101 && {pose:'moving'})}))})
    assert.deepEqual(x.luna.map(([p])=>p.max_completion_tokens),[60,3000,3000,40])
    assert.equal(x.meta.historia.enredo,true)
    assert.equal(x.prova.pose_0101,b.sem_movimento_0101?undefined:'moving')
    assert.ok(!JSON.stringify([x.eventos,x.res]).includes(given))
  }
  for (const [b,op] of [[{como_cliente:true},{}],[{casa:true,escritor_fiel_0101:true},{user:fora}]]) {
    const x=await fiel(b,op)
    assert.deepEqual(x.luna.map(([p])=>p.max_completion_tokens),[60,900,40])
    assert.ok(x.meta.historia.ok && !('enredo' in x.meta.historia))
  }
}
{
  const arquivos=[rota,mod,'lib/cinematic/falaLongaGratis2212.ts']
  const original=new Map(arquivos.map(f=>[f,execFileSync('git',['show','d72322e2a:'+f],{encoding:'utf8',maxBuffer:5e6})]))
  const antes=sala('public',(f,t)=>original.get(f)??t)
  const desligado=sala('public',desligado0101)
  const comparar=async (fn,op)=>{
    const x=await fn({},op)
    assert.equal(x.meta.escritor,'historia_3112')
    return JSON.stringify([x.res,x.atuais.map(([c])=>c),x.luna.map(([c])=>c),x.eventos,x.saidas.map(s=>s.text)],
      (k,v)=>['ms','ms_historia','ms_ideia','escritor_ms'].includes(k)?0:v)
  }
  assert.equal(await comparar(desligado,{}),await comparar(antes,{}))
  assert.equal(await comparar(publico,{user:fora}),await comparar(antes,{user:fora}))
  const referencia=sala('public',mainDesligada0101())
  const clienteAntes=await comparar(referencia,{user:fora})
  assert.equal(await comparar(desligado,{user:fora}),clienteAntes)
  assert.equal(await comparar(sala('public',modos0101('internal')),{user:fora}),clienteAntes)
  const movendo=JSON.stringify({...boa,pose:'moving'})
  const x=await publico({},{nova:()=>devolver(movendo)})
  assert.equal(x.prova.pose_0101,'moving')
  assert.equal(x.luna.length,3)
  const pedido=x.luna[1][0], sistema=pedido.messages[0].content
  assert.ok(sistema.includes('Nobody only waits, stares, listens or thinks. When the film opens the character is already on their feet and on the move, busy with the thing the story turns on, and l1 says so. Nobody sits unless the story turns on that.'))
  assert.ok(sistema.includes('doing what. s1 is that first move.'))
  assert.ok(sistema.includes('stand before moving your seat, open only what is closed.'))
  assert.match(sistema,/pose: "moving" only if s1 shows a person, animal or robot/)
  const {strict,schema}=pedido.response_format.json_schema
  assert.ok(strict && schema.additionalProperties===false)
  assert.deepEqual([...schema.required],[...Object.keys(boa),'pose'])
  assert.deepEqual([...schema.properties.pose.enum],['moving','seated','lying','vehicle','water','close','other'])
  for(const b of [{estrela:{}},{characterId:'x'},{kids_order:'x'},{sem_movimento_0101:true},{como_cliente:true}]){
    const z=await publico(b)
    assert.ok(!z.luna[1][0].response_format.json_schema.schema.properties.pose)
  }
  const validar=async lib=>{
    const escrever=pose=>lib.escreverHistoria3112({...base,emPe0101:true,chamar:modelo(async()=>JSON.stringify({...boa,...pose}))})
    for(const pose of [...schema.properties.pose.enum,undefined]){
      const z=await escrever({pose})
      assert.ok(z.script)
      assert.equal(z.historia.pose,pose)
    }
    for(const extra of [{pose:'unknown'},{pose:'moving',extra:true},{pose:null}])assert.equal((await escrever(extra)).script,null)
  }
  await validar(carregar())
  for(const [de,para] of [['!poses0101.includes(dados.pose!)','false'],['if (d.pose) relato.pose = d.pose',''],['campos.length + Number(temPose)','campos.length']]){
    assert.ok(fonte.includes(de))
    await assert.rejects(validar(carregar(fonte.replace(de,para))),{code:'ERR_ASSERTION'})
  }
  console.log('PASS EM PE escritor, prova, off e cliente contra d72322e2a, 3 mutantes')
}
for(const salvou of [true,false]){
  const respostas=[comMenor,salvou?texto:comMenor]
  const x=await publico({},{user:fora,nova:()=>devolver(respostas.shift())})
  assert.equal(x.meta.historia.ok,salvou)
  assert.deepEqual(JSON.parse(JSON.stringify(x.meta.historia.segunda)),{motivo:'menor',salvou})
  assert.ok(x.prova && x.res.body.script.includes(salvou?boa.l3:'quiet baker'))
  assert.ok(!JSON.stringify(x.meta.historia).includes(ideia))
}
for (const pago of [true,false]) {
  const longa = await publico({historia_3112:false},{user:fora,pago,nova:()=>devolver(JSON.stringify({...boa,place:'x'.repeat(190)}))})
  assert.equal(longa.meta.historia.motivo,'formato')
  assert.ok(longa.res.body.script.includes('quiet baker') && longa.prova)
  const x = await publico({historia_3112:false,engine:'seedance'},{user:fora,pago,nova:()=>devolver(mais)})
  assert.ok(x.meta.historia.ok && x.res.body.script.includes('always leaves'),JSON.stringify(x.meta.historia))
  assert.deepEqual([x.meta.min_words,x.meta.short_film_floor,x.res.body.minWords,x.res.body.maxWords],[pago?40:34,pago?40:34,pago?40:34,48])
  assert.ok(x.res.body.fits && x.res.body.short_film_in_band && x.meta.fits && x.meta.short_film_in_band)
}
for (const b of [{series_parent:'abc'},{series_parent_video_id:'def'},{series_text_parent:'ghi'},{language:'ja'},{engine:'fast'}]) {
  assert.equal((await publico(b,{user:fora})).luna.length,0)
}
const tela=readFileSync('app/(dashboard)/generate/GenerateClient.tsx','utf8')
{
  const aberto=sala('public',modos0101('public'))
  const trecho=tela.split(/\r?\n/).find(l=>l.includes('sem_movimento_0101: true'))
  const enviar=Function('emPe0101','casa3112','kidsCartoonId','estrelaRef','avatarImageUrl','searchParams','filmeDeOrigemDoLink','return ({'+trecho+'})')
  const link=dependencias('lib/proximoEpisodioLink.ts').filmeDeOrigemDoLink
  const episodio=new URLSearchParams({continuation_source:'next_episode_button',series_parent:contaSol})
  const emPe=modo=>createOfflineLoader({source:modos0101(modo)})('lib/emPe0101.ts').emPe0101
  const mov=emPe('public')
  const pedido=(extra={},fn=mov)=>enviar(fn,false,extra.kids,{current:extra.estrela},extra.avatar,extra.link,link)
  assert.deepEqual(pedido(),{})
  assert.deepEqual(pedido({link:new URLSearchParams({series_parent:contaSol})}),{})
  const given='The baker leaves a loaf at the door every night.'
  const nova=pose=>()=>devolver(JSON.stringify({...boa,given,...(pose && {pose:'moving'})}))
  for (const [b,op] of [[{},{user:fora}],[{como_cliente:true},{}]]) {
    const x=await aberto(b,{...op,nova:nova(true)})
    assert.deepEqual(x.luna.map(([c])=>c.max_completion_tokens),[60,3000,3000,40])
    const c=x.luna[1][0]
    assert.match(c.messages[0].content,/36 to 42 words together/)
    assert.match(c.messages[0].content,/When given has events/)
    assert.match(c.messages[0].content,/on their feet and on the move/)
    assert.ok(c.response_format.json_schema.schema.required.includes('pose'))
    assert.equal(x.meta.historia.enredo,true)
    assert.equal(x.prova.pose_0101,'moving')
    assert.equal(x.res.body.minWords,34)
    assert.ok(!JSON.stringify([x.res,x.eventos]).includes(given))
  }
  for (const extra of [{kids:'1'},{estrela:{}},{avatar:'foto'},{link:episodio}]) {
    assert.deepEqual(pedido(extra),{sem_movimento_0101:true})
    for(const modo of ['off','internal']) assert.deepEqual(pedido(extra,emPe(modo)),{})
    const x=await aberto({...pedido(extra),topic:ideia},{user:fora,nova:nova(false)})
    assert.ok(x.meta.historia.ok && !x.prova.pose_0101)
    assert.ok(!x.luna[1][0].response_format.json_schema.schema.properties.pose)
  }
  for (const b of [{kids_cartoon:'a'},{kids_order:'a'},{estrela:{}},{characterId:'a'},{cartoon_pair_frame:'a'}]) {
    const x=await aberto(b,{user:fora,nova:nova(false)})
    assert.ok(!x.prova?.pose_0101 && x.luna.every(([c])=>!c.response_format.json_schema.schema.properties.pose))
  }
  for (const b of [{series_parent:'x'},{series_parent_video_id:'x'},{series_text_parent:'x'},
    {topic:velho,script_mode:'verbatim'},{revisao_3012:'colado'},...[30,35,45,60,90].map(targetSeconds=>({targetSeconds}))]) {
    const x=await aberto(b,{user:fora})
    assert.ok(!x.prova?.pose_0101 && x.luna.every(([c])=>c.response_format.json_schema.name!=='historia_3112'),JSON.stringify(b))
  }
  console.log('PASS cliente público, curto, pose, editor, episódio, colado e durações')
}
const bloco=tela.slice(tela.indexOf('  function writerVoiceFields('),tela.indexOf('  const pollTimerRef =',tela.indexOf('  function writerVoiceFields(')))
const campos=Function('voiceForFilm','voiceModeFields','episodeParentId','filmLook',ts.transpileModule(bloco,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText+';return writerVoiceFields')
for(const voz of ['characters','narrator']) {
  const dados=campos(()=>voz,voice_mode=>({voice_mode}),'pai',null)
  assert.equal(dados(15,'').series_text_parent,'pai')
  assert.equal(dados(30,'').series_text_parent,voz==='characters'?'pai':undefined)
}
for(const etapa of ['moderacao','menor']){
  let interrompido=false,esperou
  const espera=op=>new Promise((_,reject)=>{
    esperou=op.timeout
    op.signal.addEventListener('abort',()=>{interrompido=true;reject(Error('cancelado'))},{once:true})
  })
  const x=await post({},etapa==='moderacao'?{pararModeracao:espera}:{leituraIdeia:'{"kind":"story","minor":true}',lerMenor:espera})
  assert.ok(interrompido && esperou>0 && esperou<=4000,etapa)
  assert.ok(x.res.body.script.includes('quiet baker') && !x.meta.historia.ok)
  assert.ok(!x.eventos.some(e=>e.name==='content_moderation_unavailable'))
}
const leitor=await post({},{leituraIdeia:'{"kind":"story","minor":true}',lerMenor:()=>devolver('{"romance_com_menor":false,"sexual_com_menor":false,"duvida":false}')})
assert.ok(leitor.meta.historia.ok && leitor.meta.historia.menor_ideia)
for(const op of [{leituraIdeia:'{"kind":"ready","minor":false}'},{leituraHistoria:'{"minor":true}'},{barra:true},{aviso:true},{nova:()=>devolver('{}')},{nova:()=>devolver(JSON.stringify({...boa,kind:'other'}))},
  {nova:()=>({choices:[{finish_reason:'length',message:{content:texto}}]})},{nova:()=>nunca(),esperar:false}]){
  const x=await post({},op)
  assert.ok(x.res.body.script.includes('quiet baker') && x.prova)
  assert.equal(x.meta.escritor_grupo,'atual')
  assert.equal(x.meta.historia.ok,false)
  assert.equal(Object.keys(x.meta.historia).sort().join(','),'letras,menor_ideia,menor_saida,motivo,ms,ms_historia,ms_ideia,ok,palavras,proibidas,segunda,tentativas')
  assert.ok(!JSON.stringify(x.meta.historia).includes(ideia))
  assert.ok(x.atuais.every(([,o])=>!o.signal.aborted))
}
for(const [b,o] of [[{historia_3112:false},{}],[{como_cliente:true},{}],[{},{user:{id:'u-guardiao',email:'outside@example.org'}}],
  [{},{tema:{ok:true,unavailable:true}}],[{},{tema:{ok:false,status:422,reason:'blocked'}}]]){
  assert.equal((await post(b,o)).luna.length,0)
}
const mal=velho.replaceAll('[Pexels: ','[')
const corrigido=await post({historia_3112:false},{antiga:mal})
assert.ok(corrigido.prova && corrigido.res.body.script.includes('[Pexels: baker at night]'),corrigido.res.body.script)
const pessoa = mal.replace('PAYOFF:', 'MICRO REWARD 2: [a] The man opens a door.\nMICRO REWARD 3: [b] He has a key.\nESCALATION: [c] The rain stops.\nRHYTHM: [d] It is dawn.\nPAYOFF:')
const literal=await post({topic:pessoa,script_mode:'verbatim',targetSeconds:35})
assert.equal(literal.res.body.script,pessoa)
assert.equal(literal.luna.length,0)
const off=sala('off'), baseGit=sala('base')
const pedidoLiteral={topic:pessoa,script_mode:'verbatim'}
assert.equal((await post(pedidoLiteral)).res.body.script,(await baseGit(pedidoLiteral)).res.body.script)
for (const id of ['u-guardiao',contaSol]) {
  const comparar=async fn=>{
    const x=await fn({},{user:{id,email:casa}})
    assert.equal(x.luna.length,0)
    return JSON.stringify([x.res,x.atuais,x.eventos],(k,v)=>k==='escritor_ms'?0:v)
  }
  assert.equal(await comparar(off),await comparar(baseGit))
}
console.log('OK POST real, prova, grupos, moderação, texto da pessoa e off contra b71dc59af')
const mutantes=[
  ["const cenas = acoes.map(acao => acao + ', ' + lugar)","const cenas = acoes.map(acao => acao)"],['letra.toLowerCase()','letra'],['.map(semPonto)','.map(t => t.trim())'],
  ['Array.from(t).length > 200','false'],['Array.from(t).length > 200','Array.from(t).length >= 200'],
  ['...acoes, lugar].some','...acoes].some'],["menorCerto(cenas.join(' '), 'en')","menorCerto(acoes.join(' '), 'en')"],
  ["cenas.join(' / ')","acoes.join(' / ')"],
  ['casa && body.historia_3112','body.historia_3112'],['segundos !== 15','false'],['> 160','> 161'],['> 30','> 31'],
  ['|| body.returning',''],['|| body.forceAuthoring',''],['!aspas.test(ideia)','true'],['!noticia.test(ideia)','true'],
  ['!ideiaEmLista2512(ideia)','true'],['!falasRotuladas2512(ideia)','true'],['strict: true, schema','strict: false, schema'],
  ["menorCerto(cenas.join(' '), 'en')","false"],['n < 8','n < 7'],['n > 19','n > 20'],['relato.letras > tetoLetras','false'],
  ['i < 2','i < 1'],['relato.palavras < faixa.min','false'],['relato.palavras > faixa.max','false'],
  ['l && l !== lingua','false'],['decideSexualContentRefusal(script).refuse','false'],
  ["'[Pexels: ' + cena.trim()","'[' + cena.trim()"],
  ["body.engine !== 'cinematic_ai' && body.engine !== 'seedance'","false"],
  ["body.series_parent_video_id || ",""],["body.series_parent ||",""],['Math.max(34','Math.max(32'],['Math.min(48','Math.min(44'],['faixa.min < 40','faixa.min < 34'],['decidirRomanceAdulto(script).ativo','false'],[' && !decidirRomanceAdulto(ideia).ativo',''],['partes.length > 2 && acoes.some','false && acoes.some'],['partes.length > 2 && acoes.some(acao => Array.from(acao + \', \' + lugar).length > 200)','partes.length > 2'],['Math.min(48, maxWordsForShortFilm(15, lingua))','48'],
  ["'ja', 'zh', 'yue', 'th'","'ja', 'zh', 'th'"],['!comando.test(cena.trim())','true'],
  ['ideia ? 60 : 40','ideia ? 60 : 60'],['relato.letras > tetoLetras','relato.letras >= tetoLetras'],
  ["menorCerto(fala, lingua)","false"],["(?![^\\r\\n]*\\[[ \\t]*Pexels\\b)",""],
  ['entrada.minor || ',''],['idadeEscrita.test(ideia) || ',''],[' || idadeDeOutraEscrita2512(ideia)',''],
  ["entrada.kind !== 'story'","entrada.kind === 'ready'"],['!saida || relato.menor_saida','relato.menor_saida'],
  ['saida?.minor === true','false'],['texto.replace(/[<>]/g, \' \')','texto']
]
for(const [de,para] of mutantes) {
  assert.equal(fonte.split(de).length,2,de)
  await assert.rejects(async()=>{const mutado=carregar(fonte.replace(de,para));await regras(mutado);await leituras(mutado)},e=>e.code==='ERR_ASSERTION','sobreviveu '+de)
}
console.log('PASS HISTORIA-3112',mutantes.length,'mutantes mortos')

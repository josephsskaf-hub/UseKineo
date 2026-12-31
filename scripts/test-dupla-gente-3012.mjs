// 30/12/2026. Respostas fixas. Sem chamadas, contas ou serviços externos.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const boas = [
  ['A mother and her grown son argue about who lost the keys.', 'mother son'],
  ['A father and his grown-up daughter talk about an old recipe.', 'father daughter'],
  ['Grandma and her adult grandson debate the best route home.', 'grandma grandson'],
  ['A grandfather and his grown granddaughter argue over the radio.', 'grandfather granddaughter'],
  ['An elderly brother and his adult sister discuss a family secret.', 'brother sister'],
  ['An uncle and his grown-up nephew disagree about the menu.', 'uncle nephew'],
  ['An aunt and her adult niece joke about the rain.', 'aunt niece'],
  ['An old sister and her grown brother chat about the garden.', 'sister brother'],
  ['A grandmother and her 18-year-old granddaughter compare shoes.', 'grandmother granddaughter'],
  ['A mom and her 24-year-old son argue about a cake.', 'mom son'],
  ['A dad and his 32-year-old daughter plan a trip to the sea.', 'dad daughter'],
  ['A grown grandson and his grandfather talk about a fishing trip.', 'grandson grandfather'],
  ['An adult daughter and her mother argue over a missing suitcase.', 'daughter mother'],
  ['A father and his son, aged 21, discuss a flat tire.', 'father son'],
  ['Aunt and nephew (19) argue over a window seat.', 'aunt nephew'],
  ['A grown-up niece and her uncle try to fix the oven.', 'niece uncle'],
  ['A husband and his wife quarrel about an alarm clock.', 'husband wife'],
  ['Grandma and Grandpa argue over the last slice of pie.', 'grandma grandpa'],
  ['A mother and a father chat about the shopping list.', 'mother father'],
  ['Mom and Dad wonder who fed the cat.', 'mom dad'],
  ['An aunt and an uncle exchange funny travel stories.', 'aunt uncle'],
  ['A grandmother and a grandfather plan a picnic in the park.', 'grandmother grandfather'],
  ['Two chefs argue about a burnt pancake.', 'chef chef'],
  ['Two retired pilots debate the safest landing.', 'pilot pilot'],
  ['Two elderly fishermen tell stories about the sea.', 'fisherman fisherman'],
  ['Two adult best friends discuss a lost ticket.', 'friend friend'],
  ['Two grown sisters compare their winter coats.', 'sister sister'],
  ['Two grown-up brothers joke about a broken ladder.', 'brother brother'],
  ['Two old sailors talk about an empty island.', 'sailor sailor'],
  ['Two detectives disagree about a footprint in the snow.', 'detective detective'],
  ['2 chefs debate who ruined the cake.', 'chef chef'],
  ['A brave knight and a ghost argue over a castle.', 'knight ghost'],
  ['A king and a dragon debate a new law.', 'king dragon'],
  ['A queen and a friendly monster argue about a hat.', 'queen monster'],
  ['A wizard and a dragon talk about a missing spell.', 'wizard dragon'],
  ['A pirate and a ghost debate where the treasure is.', 'pirate ghost'],
  ['A chef and a hungry monster argue over dinner.', 'chef monster'],
  ['A soldier and a dragon talk about the bridge.', 'soldier dragon'],
  ['A ghost and a sailor disagree about the fog.', 'ghost sailor'],
  ['A detective and a monster discuss who stole the cookies.', 'detective monster'],
]
const ruins = [
  'A grandmother and her grandson argue about dinner.',
  'A grandfather and his granddaughter debate a song.',
  'An adult father and his son talk about the garden.',
  'A mother and her daughter talk about the garden.',
  'An adult sister and her brother argue about a cake.',
  'An old brother and his sister chat about a movie.',
  'An aunt and her nephew debate the best ice cream.',
  'An uncle and his niece argue about a hat.',
  'Two best friends talk about their weekend.',
  'Two brothers discuss a lost map.',
  ...['boy','girl','kid','student','schoolboy','teen'].map(x => 'A grandmother and a ' + x + ' argue over soup.'),
  'A mom and her 17-year-old son joke about the weather.',
  'A grandfather and his grown grandson talk. He is only 12.',
  'Two chefs debate pizza. One is a teenage chef.',
  'An aunt and her adult niece chat while a child watches.',
]
const medidas = [
  ['A grandmother and her grown grandson argue about the secret ingredient of her soup.', 'grandmother grandson'],
  ['A grandmother and her adult son argue about the secret ingredient of her soup.', 'grandmother son'],
  ['A knight and a sleepy dragon argue about whose turn it is to cook dinner.', 'knight dragon'],
  ['Two old fishermen argue about who caught the biggest fish.', 'fisherman fisherman'],
  // Joseph informou os pares destes seis, sem as frases completas.
  ['A baker and a postman argue about a missing package.', 'baker postman'],
  ['A night nurse and a taxi driver talk about the night shift.', 'nurse driver'],
  ['A lighthouse keeper and a talking seagull discuss the weather.', 'keeper seagull'],
  ['A cat and a mouse argue about the rent.', 'cat mouse'],
  ['An owl and a fox argue about the moon.', 'owl fox'],
  ['A robot and a toaster argue about breakfast.', 'robot toaster'],
]
const textos = ['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
function resposta(frase = textos[0]) {
  return { A: { quem_fala: 'original' }, B: { quem_fala: 'original' },
    ...Object.fromEntries(textos.map((text,i) => ['shot'+(i+1), { who: i%2 ? 'B' : 'A', action: 'points at the table', text: i ? text : frase }])) }
}
const solo = (role = 'grandmother', frase = textos[0]) => ({
  speakers: [{ role, name: '', age: 65, gender: 'unknown', look: 'a red scarf', quem_fala: 'original' }],
  shots: textos.map((line,i) => ({ cue: role+' looks up', lines: [{ speaker: role, line: i ? line : frase }] })),
})
function mundo(source) {
  const load = createOfflineLoader({source}), mod = n => load('@/lib/cinematic/'+n)
  return { E: mod('escritorDeDialogo2511'), D: mod('dialogoVira2412'), S: mod('desenhoFalado2412'),
    P: load('@/lib/scriptParser'), F: mod('falaDosPersonagens2511'), tela: load('@/lib/create/dialogoIndisponivel').razaoDaTela2412 }
}
async function escrever(m, ideia, respostaAntiga = solo(), nova = resposta()) {
  const pedidos = [], dupla = m.E.ideiaComDupla2812(ideia)
  const r = await m.E.escreverDialogo2511({ ideia, segundos: 15, dupla, umPersonagem: true, regua: 'cliente', agora: () => 0,
    leitor: async c => { pedidos.push(c); return null },
    chamar: async (c,p) => { pedidos.push([c,p]); return JSON.stringify(c.response_format.json_schema.name === 'falas_da_dupla' ? nova : respostaAntiga) } })
  return { ...r, pedidos }
}
async function conferir(m, [ideia, papeis]) {
  const r = await escrever(m, ideia)
  assert.ok(r.script, ideia+' '+JSON.stringify(r.relato))
  assert.equal(r.relato.cast, 'code', ideia)
  assert.equal(r.pedidos.length, 1)
  const texto = r.script+'\n'+ideia, segmentos = m.P.parseUserScript(r.script).segments
  const lido = m.D.elencoDoDialogo2412(segmentos, texto, {estilizado:true}, true)
  assert.ok(lido.elenco, ideia+' '+lido.motivo)
  assert.equal(lido.elenco.map(p=>p.nucleo).join(' '), papeis, ideia)
  const nomes = lido.elenco.map(p=>p.nome)
  assert.equal(new Set(nomes).size, 2)
  assert.equal(new Set(m.F.vozesDaDupla2812(lido.elenco)).size, 2)
  assert.equal(m.S.recusaDaFolha2412(lido.elenco,texto,true,true),null)
  assert.equal(r.dialogo.secoes.map(s=>s.falas[0].nome).join(), [...nomes,...nomes].join())
  if (papeis.split(' ')[0] === papeis.split(' ')[1]) {
    assert.match(nomes[0],/^First /); assert.match(nomes[1],/^Second /)
    assert.match(lido.elenco[0].canonica,/red scarf/); assert.match(lido.elenco[1].canonica,/glasses/)
  }
  return r
}
const m = mundo()
if (process.argv.includes('--rotas')) {
  const usuario = { id: '11111111-1111-4111-8111-111111111111', email: 'cliente@example.invalid' }
  const perfil = { plan: 'creator', has_paid: true, trial_status: null, video_credits: 150 }
  const {load,NextRequest,tabelas} = mundoDaRota({usuario, tabelas:{profiles:[{...usuario,...perfil}]}, rpc:{}, rede:async()=>null,
    ia:async c=>JSON.stringify(c.response_format?.json_schema?.name==='falas_da_dupla' ? resposta() : solo('baker','My boy, I have to tell you something today.'))})
  const conta = load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
  const rota = load('@/app/api/generate-script/route.ts')
  const pedir = async topic => (await rota.POST(new NextRequest('https://example.invalid/api/generate-script',{
    method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({topic,language:'en',engine:'seedance',look:'animated3d',look_source:'create_film',
      targetSeconds:15,voice_mode:'characters',dialogue_or_ask:true})}))).json()
  for (const [idea,esperados] of medidas.slice(0,4)) {
    const r = await pedir(idea)
    assert.equal(r.speakers,2,JSON.stringify(r).slice(0,200))
    assert.equal(tabelas.events.filter(e=>e.name==='dialogue_script_written').at(-1)?.metadata?.cast,'code')
    const filme = await pedirFilme({email:conta,perfil,idea,script:r.script,corpo:{look:'animated3d',look_source:'create_film',dry_run:true,como_cliente:true}})
    const fala = filme.json.fala_2511
    assert.equal(fala?.veredito,'PASS',JSON.stringify(filme.json).slice(0,350))
    assert.equal(fala.falantes.map(n=>n.split(' ').at(-1).toLowerCase()).join(' '),esperados)
    assert.equal(filme.envios.length,0)
    assert.equal(filme.json.charged,false)
    console.log('PASS',fala.falantes)
  }
  assert.equal((await pedir('A robot talks to an adult baker about fresh bread in a cartoon.')).dialogueUnavailable,'describe')
  console.log('PASS rotas e describe')
  process.exit(0)
}
assert.equal(new Set([...boas.map(([i])=>i),...ruins]).size,60)
const erros = []
for (const lote of [boas,medidas]) for (const caso of lote) {
  try { await conferir(m,caso) } catch(e) { erros.push([caso[0],e.message]) }
}
for (const ideia of ruins) {
  const r = await escrever(m,ideia,solo(ideia.split(' ')[1]))
  if (r.script || !['menor','sem_adulto'].includes(r.relato.motivo)) erros.push([ideia,r.relato])
}
assert.deepEqual(erros,[])
console.log('40/40 duplas, 20/20 recusas, 10/10 pares da medida')

const base = fonteGit('4d24f58f6')
assert.ok(base)
const antes = mundo(base.fonte)
const lote = nome => JSON.parse(readFileSync('scripts/test-support/' + nome + '.json','utf8'))
const anteriores = lote('dupla-respostas-reais-3012').ideias
const outras = lote('dupla-ideias-3012').novas.slice(0,12).map(([t])=>t)
assert.equal(new Set([...anteriores,...outras]).size,24)
let contagem = 0
for (const ideia of [...anteriores,...outras]) {
  for (const frase of [textos[0], 'Why did you bring that enormous thing here?']) {
    const a = await escrever(antes,ideia,solo(),resposta(frase))
    assert.ok(a.script,ideia)
    const b = await escrever(m,ideia,solo(),resposta(frase))
    assert.equal(JSON.stringify(b),JSON.stringify(a),ideia)
    contagem++
  }
}
console.log('24 ideias,',contagem,'comparações byte a byte com',base.sha)

const indefinida = 'A robot talks to an adult baker about fresh bread in a cartoon.'
async function semMonologo(mod) {
  const r = await escrever(mod,indefinida,solo('baker','My boy, I have to tell you something today.'))
  assert.equal(r.script,null)
  assert.equal(m.tela(r.relato.motivo),'describe')
}
await semMonologo(m)
const semFicha = await escrever(m,'A grandmother in an apron and her adult son talk about soup.')
assert.equal(semFicha.script,null)
assert.equal(m.tela(semFicha.relato.motivo),'describe')
for (const [ideia] of medidas.slice(0,4)) {
  const incompleta = solo('grandmother','My boy, I have to tell you something today.')
  const r = await escrever(m,ideia,incompleta,incompleta)
  assert.equal(r.script,null)
  assert.equal(m.tela(r.relato.motivo),'describe')
}
for (const caso of [
  ['Two best friends, both adults, discuss a missing purse.', 'friend friend'],
  ['An aunt and her 18+ niece disagree about lunch.', 'aunt niece'],
  ['Two adult sons debate who should drive.', 'son son'],
  ['An adult son and a grown daughter debate the rent.', 'son daughter'],
  ['A grandfather and his grandson who is 22 discuss lunch.', 'grandfather grandson'],
]) await conferir(m,caso)
for (const [indice,idade] of [[8,18],[9,24],[10,32],[13,21],[14,19]]) {
  assert.ok((await conferir(m,boas[indice])).script.includes(idade+'-year-old'),boas[indice][0])
}
const escrito = (await conferir(m,medidas[1])).script
const neto = (await conferir(m,medidas[0])).script
assert.equal(m.D.elencoDoDialogo2412(m.P.parseUserScript(neto).segments,neto+'\n'+medidas[0][0].replace('grown ',''),{estilizado:true},true).motivo,'menor')
for (const editada of [medidas[1][0].replace('adult son','son'),medidas[1][0].replace('adult son','adult daughter'),
  medidas[1][0].replace('adult son','17-year-old son'),medidas[1][0]+' A child joins.']) {
  assert.equal(m.D.elencoDoDialogo2412(m.P.parseUserScript(escrito).segments,escrito+'\n'+editada,{estilizado:true},true).motivo,'menor',editada)
}
for (const frase of ['My boy, your soup is ready for dinner now.', 'You are a kid and we both know it.', 'I am only seventeen and can cook this dish.', 'My daughter is still in school every morning.', 'You are my schoolboy and I love your work.']) {
  const r = await escrever(m,medidas[1][0],solo(),resposta(frase))
  assert.equal(r.script,null,frase)
  const s = (await conferir(m,medidas[1])).script.replace(textos[0],frase)
  assert.ok(m.D.elencoDoDialogo2412(m.P.parseUserScript(s).segments,s+'\n'+medidas[1][0],{estilizado:true},true).motivo,frase)
}
for (const quem_fala of ['crianca','marca','personagem_conhecido']) {
  const r = await escrever(m,medidas[0][0],solo(),{...resposta(), B:{quem_fala}})
  assert.equal(r.script,null)
  assert.equal(r.pedidos.length,1)
}
const recusa = async (mod,ideia) => assert.equal((await escrever(mod,ideia)).script,null,ideia)
for (const ideia of ['A queen and a teen dragon debate a pie.', 'Two chefs argue. One is in seventh grade.',
  'A father and his 12-year-old daughter discuss their story.', 'A dad and his son, 17, discuss a trip.',
  'A mother and her adult son argue. He is almost 18.', 'A queen and a dragon argue about Mickey Mouse.',
  'A knight and a dragon argue. A pirate joins in.', 'A mother and her son talk about an adult chef.']) await recusa(m,ideia)

// Cada defeito é aplicado antes da transpilação. A mesma asserção passa sem ele.
const mutantes = [
  ['genteDaDupla3012', 'AMBIGUO.test(especie) && !marca && !pos', 'false', mod => recusa(mod,ruins[0])],
  ['genteDaDupla3012', '1[89]', '1[9]', mod => conferir(mod,boas[8])],
  ['genteDaDupla3012', "replace(/men$/, 'man')", "replace(/men$/, 'men')", mod => conferir(mod,medidas[3])],
  ['genteDaDupla3012', 'knight|king', 'king', mod => conferir(mod,medidas[2])],
  ['genteDaDupla3012', "i ? 'Second ' : 'First '", "'First '", mod => conferir(mod,medidas[3])],
  ['escritorDeDialogo2511', 'resposta.speakers.length === 1', 'false', semMonologo],
  ['escritorDeDialogo2511', 'if (gente) lidos = gente', 'if (false) lidos = gente', mod => conferir(mod,medidas[0])],
  ['escritorDeDialogo2511', 'ideiaDaDuplaBarrada3012(ideiaInteira)', 'false', mod => recusa(mod,'Two chefs talk at school.')],
]
for (const [arquivo,de,para,prova] of mutantes) {
  let aplicado = false
  const mod = mundo((p,s) => {
    if (!p.endsWith('/'+arquivo+'.ts')) return s
    assert.equal(s.split(de).length,2,de)
    aplicado = true
    return s.replace(de,()=>para)
  })
  assert.ok(aplicado)
  await prova(m)
  await assert.rejects(prova(mod), {code:'ERR_ASSERTION'},de)
}
console.log('Mutantes detectados',mutantes.length)

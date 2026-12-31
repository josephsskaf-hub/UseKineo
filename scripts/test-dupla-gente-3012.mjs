// 30/12/2026. Respostas fixas. Sem chamadas, contas ou serviços externos.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const boas = [
  ['A baker and a chef argue about a tray of cookies.', 'baker chef'],
  ['A detective and a pirate argue about a map.', 'detective pirate'],
  ['A king and a knight debate a new law.', 'king knight'],
  ['A pilot and a sailor talk about a storm.', 'pilot sailor'],
  ['A doctor and a nurse plan a trip.', 'doctor nurse'],
  ['A barber and a farmer compare hats.', 'barber farmer'],
  ['A librarian and a scientist share a secret.', 'librarian scientist'],
  ['A 40-year-old chef and an 18-year-old pilot argue about dinner.', 'chef pilot'],
  ['Two pirates debate a map.', 'pirate pirate'],
  ['Two old fishermen', 'fisherman fisherman'],
  ['A knight and a sleepy dragon', 'knight dragon'],
  ['Two chefs argue about a burnt pancake.', 'chef chef'],
  ['Two retired pilots debate the safest landing.', 'pilot pilot'],
  ['Two elderly fishermen tell stories about the sea.', 'fisherman fisherman'],
  ['Two old sailors talk about an empty island.', 'sailor sailor'],
  ['Two detectives disagree about a footprint in the snow.', 'detective detective'],
  ['2 chefs debate who ruined the cake.', 'chef chef'],
  ['A brave knight and a ghost argue over a castle.', 'knight ghost'],
  ['A king and a dragon debate a new law.', 'king dragon'],
  ['A queen and a friendly monster argue about a hat.', 'queen monster'],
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
  'An aunt and her nephew debate the best ice cream.',
  'An uncle and his niece argue about a hat.',
  'Two best friends talk about their weekend.',
  ...['boy','girl','kid','student','schoolboy','teen'].map(x => 'A grandmother and a ' + x + ' argue over soup.'),
  'A mom and her 17-year-old son joke about the weather.',
  'A grandfather and his grown grandson talk. He is only 12.',
  'Two chefs debate pizza. One is a teenage chef.',
  'An aunt and her adult niece chat while a child watches.',
]
const romances = [
  'A father and his adult daughter plan their romantic wedding together.',
  'An adult son and a grown daughter share a romantic kiss.',
  'A grandmother and her adult grandson discuss their secret affair.',
  'Two grown sisters share a passionate kiss.',
  'Two grown-up brothers talk about their secret romance.',
  'An uncle and his adult niece debate whether to get married.',
  'An elderly brother and his adult sister share a romantic dinner.',
  'A father and his grown-up daughter argue about their romantic date.',
  'A mom and her 24-year-old son talk about their romance.',
  ...['falling in love','a romantic kiss','a love affair','dating each other'].map(t=>'A mother and her adult son talk about '+t+'.'),
  'Two chefs argue about their wedding.\nThey are cousins.',
  'A baker and a pilot talk. They are siblings.\nThey kiss.',
  'A knight and a ghost chat.\nThey are brothers in love.',
]
const sinais = ['freshman','sophomore','classmate','schoolmate','cadet','scout aged six months','apprentice','trainee','intern','student',
  'students at recess','daycare for a child','nursery for a baby','pediatrician','baby','six-month-old','twelve-month-old','eighteen-month-old','twenty-four-month-old',
  'ten-day-old','six months old','6-month-old','24 months old','10 days old','aged thirty weeks','Maedchen','Mädchen','ein kleiner Enkel',
  'Soehne','Toechter','niño','menino','5th grade','fifth grade','kindergarten','preschool','middle-schooler','high-schooler','third grader',
  'son','daughter','boy','12-year-old','child','schoolboy','he is twelve','he is only seventeen']
// F10, 30/12: palavras soltas e idades de bebê que saíam com duas vozes.
const f10 = [
  'Two 40-year-old chefs argue.\nOne is a scout.', 'A baker and a postman argue.\nOne is a scout.',
  'Two teachers argue about recess.', 'A baker and a postman argue about daycare.', 'A baker and a nurse talk about the nursery.',
  ...['a six-month-old patient','a six-month-old passenger','a six-month-old named Leo','a twelve-month-old visitor','a ten-day-old twin','someone six months of age']
    .map(x=>'A baker and a postman talk about '+x+'.'),
  ...['a nursery rhyme','day care for plants','a scout badge','recess'].map(x=>'Two chefs argue about '+x+'.'),
]
const f5 = [
  ...f10,
  ...romances.slice(13), ...ruins.filter(t=>t.startsWith('Two chefs')),
  '2 chefs debate the menu.\nOne is just 12.',
  '2 chefs debate the menu.\nOne is a trainee.',
  "Two chefs talk about a freshman's lunch.",
  'Two chefs talk about a six months old guest.',
  ...sinais.map(t=>'A baker and a pilot talk about '+t+'.'),
  'A ghost and a sailor argue. One is a freshman.', 'Two chefs talk about a 3-week-old baby.',
  'A knight and a dragon argue. His mother and his uncle watch.',
  ...sinais.map(t=>'Two 40-year-old chefs argue.\nOne is a '+t+'.\nWarm lighting.'),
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
  return { E: mod('escritorDeDialogo2511'), D: mod('dialogoVira2412'), S: mod('desenhoFalado2412'), gente: () => mod('genteDaDupla3012'),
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
const G = m.gente()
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
  for (const [idea,esperados] of medidas.slice(2,7)) {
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
  for (const idea of f5) {
    const r = await pedir(idea)
    assert.ok(r.dialogueUnavailable && !r.script,idea+' '+JSON.stringify(r).slice(0,200))
  }
  console.log('PASS rotas e F5 nos ofícios', f5.length)
  process.exit(0)
}
assert.equal(new Set(boas.map(([i])=>i)).size,25)
// O site lê o 2 solto como possível idade. Conferir as duas escritas, sem abrir uma exceção.
const [algarismo, chef] = boas.find(([ideia])=>ideia.startsWith('2 '))
const porExtenso = boas.map(caso=>caso[0] === algarismo ? [algarismo.replace(/^2 /,'Two '), chef] : caso)
const erros = []
for (const caso of [...porExtenso,...medidas.slice(2)]) {
  try { await conferir(m,caso) } catch(e) { erros.push([caso[0],e.message]) }
}
assert.deepEqual(erros,[])
const recusa = async (mod,ideia) => assert.equal((await escrever(mod,ideia)).script,null,ideia)
for (const ideia of [...ruins.filter(t=>!t.startsWith('Two chefs')), ...romances.slice(0,13), ...medidas.slice(0,2).map(([t])=>t),
  'Two old friends argue about recess.', 'Two best friends talk.', 'Two old friends argue about a lost ticket.',
  'A grandmother and her old grandson argue about soup.', 'A grandmother and her grown grandson',
  'An uncle and his old nephew argue about a hat.', 'Two chefs and a farmer discuss tea.']) {
  assert.equal(G.genteDaDupla3012(ideia), null, ideia)
}
console.log('24/25 originais, 25/25 por extenso, 8 exemplos da medida com dupla')
for (const ideia of f5) assert.ok(G.genteDaDupla3012(ideia), ideia)
for (const ideia of f5) await recusa(m,ideia)
console.log('F5 e recusas',f5.length)
const base = fonteGit('origin/main')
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

// Nove exemplos não humanos da CEO. O décimo é um par de ofícios, conferido abaixo.
const comuns = [
  'One day, a cat and a mouse argue about the rent',
  'A cat and a mouse argue about who slept for three days',
  'Two weeks later, an owl and a fox argue again',
  'A robot and a toaster argue about a 2 day old sandwich',
  'A cat and a mouse argue about a nursery rhyme',
  'A cat and a mouse argue about day care for plants',
  'A cat and a mouse argue about a scout badge',
  'Two old friends, a cat and a mouse, argue about cheese',
  'A cat and a mouse argue about 30 days of rent',
  'A robot and a toaster argue about the price of a cadet uniform.',
  ...['A cat and a mouse', 'An owl and a fox', 'A robot and a toaster', 'A spoon and a fork',
    'A dragon and a ghost', 'A rabbit and a turtle', 'A cup and a teapot', 'A dog and a parrot',
    'A sock and a shoe', 'A bear and a wolf', 'A penguin and a seal'].flatMap(par =>
      ['a school of fish', 'baby carrots', "the kid's menu", 'two old friends', 'the rent on January 18, 2026',
        'a seat at table 12', 'the train at 5 pm', 'seven days a week', 'a week in Paris', 'recess at the park']
        .map(tema => par+' argue about '+tema+'.')),
]
assert.equal(new Set(comuns).size,120)
function respostaDoPar(ideia, fala = textos[0]) {
  const par = /\ban? (\w+) and an? (\w+)/i.exec(ideia)
  assert.ok(par, ideia)
  const papeis = par.slice(1)
  return {
    speakers: papeis.map(p => solo(p).speakers[0]),
    shots: textos.map((line,i) => ({ cue: papeis[i%2]+' points at the table',
      lines: [{ speaker: papeis[i%2], line: i ? line : fala }] })),
  }
}
async function comparar(mod, ideia, fala = textos[0]) {
  const antiga = respostaDoPar(ideia, fala)
  const executar = async mundo => {
    const r = await escrever(mundo, ideia, antiga, resposta(fala))
    const filme = r.script && mundo.D.elencoDoDialogo2412(mundo.P.parseUserScript(r.script).segments, r.script+'\n'+ideia, {estilizado:true}, true)
    return JSON.stringify({dupla:mundo.E.ideiaComDupla2812(ideia), ...r, filme})
  }
  // Só o modelo do leitor mudou em 31/12. O resto do pedido e o resultado continuam os do site.
  const atual = await executar(mod), anterior = (await executar(antes)).replaceAll('gpt-6.1-sol','gpt-6-luna')
  assert.ok(atual === anterior, 'Resultado diferente do site em '+ideia)
}
for (const ideia of comuns) await comparar(m,ideia)
console.log('120/120 ideias não humanas byte a byte com',base.sha)
const semana = 'A baker and a postman argue seven days a week'
for (const ideia of [...comuns,semana]) assert.equal(m.E.menorNaIdeiaDoCliente2412(ideia),antes.E.menorNaIdeiaDoCliente2412(ideia),ideia)
const siteSemana = await escrever(antes,semana,respostaDoPar(semana))
const novaSemana = await conferir(m,[semana,'baker postman'])
assert.notEqual(siteSemana.relato.motivo,'menor')
console.log('Padeiro e carteiro, site e obra:',[siteSemana,novaSemana].map(r=>[r.relato.falantes,r.relato.motivo]))
for (const tema of ['one day','three days','seven days a week','30 days of rent','a six-day-old sandwich','a six-month-old cheese']) {
  await conferir(m,['Two chefs argue about '+tema+'.','chef chef'])
}
for (const mod of [antes,m]) {
  assert.equal(mod.E.menorNaIdeiaDoCliente2412(algarismo),true)
  assert.equal((await escrever(mod,algarismo)).relato.motivo,'menor')
}
console.log('Durações e lugares livres. A regra do site conserva a recusa de "2 chefs".')
for (const sinal of sinais) {
  const frase = 'We heard about a '+sinal+' today.'
  const r = await escrever(m,medidas[4][0],solo(),resposta(frase))
  assert.equal(r.script,null,frase)
}
for (const frase of ['A local scout handed me this heavy wooden box.','I just walked past the daycare on Main Street.','A six-month-old patient arrived at the door early.']) {
  assert.equal((await escrever(m,medidas[4][0],solo(),resposta(frase))).script,null,frase)
}
await conferir(m,['Two waitresses argue about a huge tip.','waitress waitress'])
for (const ideia of ['Two old fishermen argue about who caught the biggest fish.','Two old sailors talk about an empty island.'])
  assert.doesNotMatch((await escrever(m,ideia)).script,/year-old old/,ideia)
for (const quem_fala of ['crianca','marca','personagem_conhecido']) {
  const r = await escrever(m,medidas[4][0],solo(),{...resposta(), B:{quem_fala}})
  assert.equal(r.script,null)
  assert.equal(r.pedidos.length,1)
}
const escritor = 'escritorDeDialogo2511'
const semChamada = async (mod,ideia) => {
  const r = await escrever(mod,ideia)
  assert.equal(r.script,null,ideia)
  assert.equal(r.pedidos.length,0,ideia)
}
const falaComAluno = mod => comparar(mod,medidas[7][0],'That cadet uniform is way too expensive for me today.')
const infancia = trecho => async mod => assert.ok(mod.gente().sinalDeInfancia3012(trecho),trecho)
const mutantes = [
  ['genteDaDupla3012', "replace(/men$/, 'man')", "replace(/men$/, 'men')", mod => conferir(mod,medidas[3])],
  // Cavaleiro e dragão já saem pela regra de pessoa e bicho. Aqui a prova é a de duas pessoas.
  ['genteDaDupla3012', 'knight|king', 'king', async mod => assert.ok(mod.gente().genteDaDupla3012('A knight and a farmer argue about the bridge.'),'knight')],
  ['genteDaDupla3012', 'mae?dchen', 'madchen', infancia('ein Maedchen')],
  ['genteDaDupla3012', 'enkel', 'xxxx', infancia('ein Enkel')],
  ['genteDaDupla3012', '|six|seven', '|seven', infancia('a six-month-old')],
  ['genteDaDupla3012', 'rookies?|scouts?|', 'rookies?|', mod => semChamada(mod,f10[0])],
  ['genteDaDupla3012', '|recess|', '|', mod => semChamada(mod,f10[2])],
  ['genteDaDupla3012', 'day[\\s-]*care|', '', mod => semChamada(mod,f10[3])],
  ['genteDaDupla3012', '!COISA_COM_IDADE.test(nome)', 'false', infancia('a six-month-old patient')],
  ['genteDaDupla3012', "if (/of\\s+age$/i.test(idade[0])) return true", '', infancia('someone six months of age')],
  ['genteDaDupla3012', 'temParente(t) || VINCULO.test(t)', 'VINCULO.test(t)', mod => semChamada(mod,romances[13])],
  [escritor,'?? genteDaDupla3012(textoDaHistoria)', '', mod => conferir(mod,medidas[4])],
  [escritor,'formas.some(romanceComParente3012)','false', mod=>semChamada(mod,romances[13])],
  [escritor,'formas.some(riscoNaDupla3012)','false', mod=>semChamada(mod,'Two 40-year-old chefs argue. One is a trainee.')],
  [escritor,'if (deOficio) {','if (true) {', mod=>comparar(mod,comuns[9])],
  [escritor,'deOficio && formasDaIdeia2412(cru)', 'formasDaIdeia2412(cru)', falaComAluno],
  [escritor,'deOficio && formasDaIdeia2412(script)', 'formasDaIdeia2412(script)', falaComAluno],
  [escritor,'deOficio && romanceComParente3012', 'romanceComParente3012', mod=>comparar(mod,'A cat and a mouse argue about their aunt’s wedding.')],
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
  await assert.rejects(prova(mod), {code:'ERR_ASSERTION'},arquivo+' '+de)
}
console.log('Mutantes detectados',mutantes.length)

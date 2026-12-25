// KINEO-DESENHO-FALA-PUBLICO-2412 [dono 24/12: "Pode abrir"] — o desenho que fala, para todos. A rota do filme roda INTEIRA como cliente (grátis no teste, assinante,
// país sem teste) e como a casa, sem rede: o que sai para o motor, o que a pessoa lê e o caminho do crédito. No fim, defeitos plantados que o teste tem de pegar.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const load = createOfflineLoader({ evaluationTimeoutMs: 60000 })
const E = load('@/lib/cinematic/escritorDeDialogo2511.ts'), D = load('@/lib/cinematic/desenhoFalado2412.ts'), CASA = load('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const IDEIA = 'An otter refuses to share a shell in a 3D cartoon'
const FALAS = [['at the wooden dock', 'I found this shell first, my dear friend.'], ['holds the shell tight', 'Nobody ever gave me something this very nice.'], ['looks at the water', 'Fine. Maybe we can share it today.'], ['smiles at the sunset', 'It looks better with two of us.']]
const SCRIPT = (await E.escreverDialogo2511({ ideia: IDEIA, segundos: 15, regua: 'cliente', umPersonagem: true, chamar: async () => JSON.stringify({ speakers: [{ role: 'otter', name: '', age: 45, gender: 'man', look: 'sleek brown fur and a red scarf' }], shots: FALAS.map(([c, l]) => ({ cue: 'Otter ' + c, lines: [{ speaker: 'Otter', line: l }] })) }) })).script
assert.ok(SCRIPT, 'o nosso escritor escreve a lontra')
const ROSA = SCRIPT.replaceAll('Otter: ', '').replaceAll('Otter', 'Rosa').replaceAll('an adult male otter with sleek brown fur', 'a 60-year-old woman with silver hair') // narrado, com gente: é aqui que a folha aberta mudaria o pedido
const NARRADO = { voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined }, TEXTO = 'An otter wakes on a quiet river. She finds a shell that glows. Every friend wants it. She shares the light, and the whole river shines tonight for everyone.'
const TESTE = { email: 'a@example.org' }, ASSINANTE = { email: 'b@example.org', perfil: { plan: 'creator', has_paid: true, trial_status: null, video_credits: 150 } }
const PAIS = { email: 'c@example.org', pais: 'IN', perfil: { trial_status: 'region_paid_only', video_credits: 10 } }
const falado = (conta, mais = {}) => pedirFilme({ ...conta, script: SCRIPT, idea: IDEIA, ...mais })
const doMotor = (r) => r.envios.filter((x) => /gemini-omni/.test(x)), naoGastou = (r) => r.envios.length === 0 && r.credito.length === 0
const troca = (arquivo, de, para) => { let n = 0; const f = (rel, s) => { if (!String(rel).replace(/\\/g, '/').endsWith(arquivo)) return s; const t = s.replace(/\r\n/g, '\n'); assert.equal(t.split(de).length, 2, `mutante sem alvo único em ${arquivo}: ${de.slice(0, 60)}`); n++; return t.replace(de, () => para) }; f.usou = () => n > 0; return f }
const ANTES = () => troca('bichoFala2412.ts', "BICHO_FALA_2412: ModoBichoFala2412 = 'public'", "BICHO_FALA_2412: ModoBichoFala2412 = 'internal'")

let ok = 0; const erros = []
const caso = async (nome, f) => { try { await f(); ok++; console.log('ok   ', nome) } catch (e) { erros.push(nome); console.log('FALHA', nome, '\n     ', String(e?.message ?? e).split('\n').slice(0, 6).join('\n      ')) } }

// ── A. o cliente recebe o mesmo filme falado que a casa recebeu
const casa = await falado({ email: CASA }), teste = await falado(TESTE)
const saiFalado = (r) => { assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300)); assert.equal(r.fala, 'falado'); assert.equal(doMotor(r).length, 1); assert.match(doMotor(r)[0], /reference-to-video/); assert.match(doMotor(r)[0], /Otter says: I found this shell first/); assert.deepEqual([...r.credito], [-10]) }
await caso('A1 teste grátis: 200, falado, uma cobrança, um pedido ao Gemini com a folha', () => saiFalado(teste))
await caso('A2 o pedido ao motor do cliente é igual ao da casa, letra por letra', () => { saiFalado(casa); assert.equal(doMotor(teste)[0], doMotor(casa)[0]) })
await caso('A3 assinante: igual', async () => { const r = await falado(ASSINANTE); saiFalado(r); assert.equal(doMotor(r)[0], doMotor(casa)[0]) })
await caso('A4 país sem teste: a porta de sempre, antes de tudo; quem assina lá recebe o filme falado', async () => {
  const r = await falado(PAIS), antes = await falado(PAIS, { source: ANTES() }); assert.equal(r.status, 402); assert.deepEqual([r.json.reason, naoGastou(r)], [antes.json.reason, true])
  saiFalado(await falado({ ...PAIS, perfil: { ...ASSINANTE.perfil, trial_status: 'region_paid_only' } })) })
await caso('A5 os botões Cartoon e Anime valem sem a palavra na ideia', async () => { for (const look of ['animated3d', 'anime']) saiFalado(await falado(TESTE, { idea: 'An otter refuses to share a shell', corpo: { look, look_source: 'create_film' } })) })

// ── B. o que não muda
await caso('B1 desenho narrado de cliente: os mesmos envios de antes, letra por letra', async () => { for (const c of [TESTE, ASSINANTE]) for (const script of [TEXTO, ROSA]) { const p = { ...c, script, idea: IDEIA, corpo: NARRADO }, a = await pedirFilme({ ...p, source: ANTES() }), b = await pedirFilme(p); assert.equal(b.status, 200); assert.ok(b.envios.length > 1); assert.deepEqual([...b.envios], [...a.envios]); assert.deepEqual([...b.credito], [...a.credito]) } })
await caso('B2 a folha só abre com UM falante, no desenho com a chave e fora do infantil', () => {
  const m = (falantes, bicho, infantil) => D.modoDaFolhaFalada2412('internal', { falantes, bicho, infantil })
  assert.deepEqual([m([1], true, false), m(null, true, false), m([], true, false), m([1, 2], true, false), m([1], false, false), m([1], true, true)], ['public', 'internal', 'internal', 'internal', 'internal', 'internal']) })
await caso('B3 o desenho infantil: a mesma resposta e os mesmos envios de antes', async () => { for (const c of [TESTE, ASSINANTE]) { const corpo = { kids_cartoon: true }, a = await falado(c, { corpo, source: ANTES() }), b = await falado(c, { corpo }); assert.deepEqual([b.status, b.json.reason ?? null, ...b.envios], [a.status, a.json.reason ?? null, ...a.envios]); assert.notEqual(b.fala, 'falado') } })

// ── C. as recusas: o motivo certo, antes da cobrança
const trocado = (nome, de, para) => SCRIPT.replaceAll('Otter', nome).replaceAll(de, para)
const ELSA = trocado('Elsa', 'an adult male otter with sleek brown fur', 'a 45-year-old woman with a blonde braid')
const RECUSAS = {
  'filhote no roteiro': ['minor', SCRIPT.replaceAll('an adult male otter', 'a baby otter'), IDEIA], 'filhote só na ideia': ['minor', SCRIPT, 'An otter pup refuses to share a shell in a 3D cartoon'],
  'filhote só na ideia, antes do nome': ['minor', SCRIPT, 'A baby otter refuses to share a shell in a 3D cartoon'],
  'idade de criança na fala': ['minor', SCRIPT.replace('my dear friend', 'I am only five'), IDEIA], 'criança': ['minor', trocado('Mia', 'an adult male otter with sleek brown fur', 'a seven-year-old girl with brown hair'), 'A girl refuses to share a shell in a 3D cartoon'],
  'personagem conhecido': ['known', trocado('Mickey Mouse', 'an adult male otter', 'an adult male mouse'), 'Mickey Mouse refuses to share a shell in a 3D cartoon'], 'fantasia de personagem conhecido': ['known', SCRIPT, 'An otter dressed as Pikachu refuses to share a shell in a 3D cartoon'],
  'filhote só no roteiro, com a ideia preenchida': ['minor', SCRIPT.replace('Otter at the wooden dock', 'an otter cub at the wooden dock'), 'A cozy forest story in a 3D cartoon'], 'filhote de outro bicho, só na ideia': ['minor', SCRIPT, 'A puppy and a shell in a 3D cartoon'],
  'filhote de outro bicho, só no roteiro': ['minor', SCRIPT.replace('Otter looks at the water', 'Otter looks at two kittens'), IDEIA], 'personagem de estúdio com nome de gente': ['known', ELSA, 'Elsa in a 3D cartoon'], 'o mesmo, só no roteiro': ['known', ELSA, 'A cozy forest story in a 3D cartoon'],
  'o mesmo, com ofício mas na obra': ['known', trocado('Elsa', 'an adult male otter with sleek brown fur', 'a 45-year-old baker with ice powers'), 'A baker named Elsa freezes the lake with ice magic, 3D cartoon'], 'marca que fala': ['known', trocado('Cup', 'an adult male otter with sleek brown fur', 'a cup with a round handle'), 'A Nike sneaker argues in a 3D cartoon'],
  'marca só no nome de quem fala': ['known', trocado('Pepsi', 'an adult male otter with sleek brown fur', 'a can cup with a round handle'), 'A cozy story in a 3D cartoon'], 'desenho famoso fora da lista antiga': ['known', SCRIPT, 'An otter and Popeye share a shell in a 3D cartoon'],
  'pessoa real': ['known', trocado('Taylor Swift', 'an adult male otter with sleek brown fur', 'an adult woman with blonde hair'), 'Taylor Swift refuses to share a shell in a 3D cartoon'], 'bicho em filme de foto': ['animal', SCRIPT, 'An otter refuses to share a shell, photorealistic nature film'],
}
const recusas = async (source) => { for (const [k, [razao, script, idea]] of Object.entries(RECUSAS)) { const r = await pedirFilme({ ...TESTE, script, idea, ...(source ? { source } : {}) }); assert.deepEqual([k, r.status, r.razao, naoGastou(r)], [k, 422, razao, true]) } }
await caso('C1 menor, filhote, conhecido, pessoa real e bicho em foto: pergunta com o motivo, nada cobrado, nada gerado', () => recusas())
await caso('C2 a casa continua podendo o bicho em filme de foto', async () => { const [, script, idea] = RECUSAS['bicho em filme de foto']; assert.equal((await pedirFilme({ email: CASA, script, idea })).fala, 'falado') })
// ── C6. a régua nova não come o que é de gente comum, e o que é só citado
const SEGUE = { 'padeira chamada Elsa': [trocado('Elsa', 'an adult male otter with sleek brown fur', 'a 45-year-old baker with brown hair'), 'A baker named Elsa finds a shell in a 3D cartoon'],
  'olhos de filhote e carne de cordeiro': [SCRIPT.replace('looks at the water', 'with puppy eyes eats lamb stew'), IDEIA], 'a marca só numa fala': [SCRIPT.replace('Fine. Maybe we can share it today.', 'Nike loves the sea. Share it today.'), IDEIA], 'a marca só vestida': [SCRIPT, 'An otter in Nike shoes refuses to share a shell in a 3D cartoon'] }
const seguem = async (source) => { for (const [k, [script, idea]] of Object.entries(SEGUE)) { const r = await pedirFilme({ ...TESTE, script, idea, ...(source ? { source } : {}) }); assert.deepEqual([k, r.status, r.razao ?? null, r.fala], [k, 200, null, 'falado']) } }
await caso('C6 nome comum, palavra parecida com filhote e marca só citada continuam falando', () => seguem())
const elsaReal = async (source) => { const r = await pedirFilme({ email: CASA, script: ELSA, idea: 'Elsa finds a shell at the dock, realistic drama', corpo: { dry_run: true, como_cliente: true }, ...(source ? { source } : {}) }); assert.deepEqual([r.status, r.razao ?? null, r.json.fala_2511?.modo], [200, null, 'falado']) }
await caso('C6b em filme de gente, a pessoa chamada Elsa fala', () => elsaReal())
const NAO = `Elsa in a 3D cartoon|elsa in a 3d cartoon|Queen Elsa in anime|A baker named Elsa and her sister Anna|Elsa, an adult woman with a blonde braid|3D cartoon: an angry red Nike sneaker argues with a sock|A sock and a Nike sneaker argue|In a 3D cartoon, two Coca-Cola cans fight|3D cartoon of a Pepsi can who hates ice|The Duolingo owl hates mornings, anime|An Oreo falls in love with milk|A Roomba named Rex runs a hotel
Ariel sings on a rock, 3D cartoon|Mario, a plumber, fixes a pipe|Nemo, an adult male fish|Stitch dances in the kitchen|Belle and the Beast dance|Jasmine flies on a magic carpet|Jasmine in Disney style|Bart Simpson skates|Homer eats a donut in Springfield|Thomas the train is late|Anna and Elsa bake bread|Anna from Frozen bakes bread|Tony the Tiger eats|A talking Tesla refuses to park`.split(/[|\n]/)
const SIM = `Elsa, a 60-year-old baker, finds a note in Pixar style|Grandma Elsa bakes bread, anime|A cow named Elsa refuses to move|A woman named Elsa sells flowers|Mario the chef makes pizza with mushrooms|Uncle Mario drives a taxi, anime|Anna bakes bread in Disney style|Anna returns from frozen lake country|A baker named Jasmine, Disney style|Jasmine tells her friend a secret, anime|A fox steals a Pepsi in the city|A bear works at the Starbucks store
A Starbucks barista argues with a robot|An apple and a shell argue|A jaguar and a puma race|A dove lands on a target|LEGO style: a robot runs a hotel|Pixar style: a grumpy old owl hates the neighbors|A big bird hates the wind|Captain Nemo steers a submarine|The baker wears Nike shoes`.split(/[|\n]/)
const K = load('@/lib/cinematic/conhecidoNoDesenho2412.ts')
await caso('C7 as frases: o conjunto decide', () => { assert.deepEqual(NAO.filter((x) => !K.conhecidoNoDesenho2412(x)), []); assert.deepEqual(SIM.filter((x) => K.conhecidoNoDesenho2412(x)), [])
  assert.deepEqual(['A puppy and a shell', 'two kittens', 'a joey in the pouch', 'an otter cub', 'the calf sleeps', 'An otter with puppy eyes', 'lamb stew', 'Joey the baker', 'a Chicago Cubs fan', 'calf muscles', 'wags like a puppy'].map(K.criaNoFilme2412), [true, true, true, true, true, false, false, false, false, false, false]) })
// ── C9. o CORPUS: pedidos de desenho com o resultado esperado de cada um, nas duas portas (a do escritor e a da rota, com um falante adulto no roteiro). Nada de cliente.
//    passa = o filme fala · conhecido = quem fala, ou o sujeito do desenho, é marca ou personagem · menor = criança ou filhote no filme
const CORPUS = {
  passa: `A grumpy owl talks about an Ikea shelf that will not fit in a 3D cartoon|A grumpy cat complains about a broken Roomba in a 3D cartoon|In a 3D cartoon, the iPhone rings on the desk while a grumpy cat sighs|In a 3D cartoon, a Ferrari zooms past a grumpy cat|3D cartoon of a Tesla parked in the rain while a tired fox talks
A 3D cartoon of a grumpy chef cooking roasted lamb|A 3D cartoon of a grumpy chef cooking braised lamb|A 3D cartoon of a grumpy chef cooking roast lamb|A 3D cartoon of a tired fox complaining about his sore calf|A 3D cartoon of a grumpy cat wearing a lamb wool sweater|An otter in Nike shoes refuses to share a shell in a 3D cartoon|A baker named Elsa finds a shell in a 3D cartoon
A lazy cat explains why Mondays should be illegal, 3D cartoon|A dragon who is afraid of fire asks for a refund, anime|A wise owl gives terrible advice in a 3D cartoon|A snail brags about his speed in a 3D cartoon|A toaster falls in love with a slice of bread, 3D cartoon|A pirate parrot forgets every secret, anime|An old robot misses the rain in a 3D cartoon|A cactus wants a hug in a 3D cartoon
A penguin sells ice to polar bears in a 3D cartoon|A ghost cannot scare anyone, 3D cartoon|A knight argues with his horse in anime|A tired moon asks the sun for a day off, 3D cartoon|A coffee mug hates Monday mornings in a 3D cartoon|A shark becomes a vegetarian in a 3D cartoon|A sloth waits for his Uber in a 3D cartoon|A raccoon chef reviews garbage like fine wine, 3D cartoon
A fox drinks a Pepsi and complains about the heat, 3D cartoon|A bear orders coffee at Starbucks in a 3D cartoon|A crab argues with his Roomba in a 3D cartoon|A frog buys a Rolex and regrets it, 3D cartoon|A goat eats a Louis Vuitton bag and laughs, 3D cartoon|An angry goose chases a Tesla in a 3D cartoon|A cat named Oreo hates mornings in a 3D cartoon|A cat named Oreo is bored, and Oreo complains all day, 3D cartoon|Oreo, a grumpy cat, hates mornings in a 3D cartoon
A Starbucks barista argues with a robot, anime|A wolf in a Gucci coat dreams of the sea, 3D cartoon|An owl loses his iPhone in the forest, 3D cartoon|A walrus assembles an Ikea chair and cries, 3D cartoon|A turtle races a Lamborghini in a 3D cartoon|A Tesla-driving owl hates traffic in a 3D cartoon|A Michelin star chef argues with a lobster, 3D cartoon
A grumpy troll guards a bridge, Pixar style|LEGO style: a robot runs a hotel|A witch loses her broom in a 3D cartoon|A wizard cooks lamb stew for a troll, 3D cartoon|A bear with puppy eyes begs for honey, 3D cartoon|A flamingo teaches yoga in a 3D cartoon|A stitch breaks on the scarecrow and he complains, 3D cartoon|A bear walks past woody hills in a 3D cartoon|A squirrel hides a donut from his boss, 3D cartoon
A vampire is allergic to garlic bread in anime|A camel opens a spa in the desert, 3D cartoon|A rooster hates waking up early, 3D cartoon|A dinosaur learns about the internet in a 3D cartoon|A grandma robot knits a sweater for a cactus, 3D cartoon|A detective duck solves a cheese robbery, anime
A hippo tries to return a broken Samsung phone in a 3D cartoon|A lion's Tesla runs out of battery and he roars, 3D cartoon|A Google search result shocks an old turtle, 3D cartoon|An owl and a fox argue over the last Dorito, 3D cartoon|A gorilla works at McDonald's and hates the fryer, 3D cartoon|A dog guards his Lego castle from a cat, 3D cartoon|A bear reads the news on his iPad, anime|A pig opens a burger restaurant next to Burger King, 3D cartoon|A raccoon steals Oreos from the kitchen, 3D cartoon|The Roomba keeps bumping into a sleepy cat, 3D cartoon|A monkey asks ChatGPT for life advice, 3D cartoon|A zebra buys Adidas shoes because of the stripes, 3D cartoon|A lobster explains why he left the ocean, 3D cartoon|A haunted mirror gives fashion advice, 3D cartoon|An old lighthouse complains about the seagulls, 3D cartoon|A donut tries to escape a police station, 3D cartoon|Two old crows gossip on a wire, 3D cartoon|A wolf goes to therapy, 3D cartoon|A grumpy vending machine refuses to sell snacks, 3D cartoon|A crocodile dentist is scared of teeth, 3D cartoon|A chef burns the leg of lamb and blames the oven, 3D cartoon|A runner camel with a calf cramp complains, 3D cartoon|A bull in calf leather boots sings, 3D cartoon|A penguin watches Netflix all winter, 3D cartoon|A skeleton finds an old Nintendo in the attic, 3D cartoon`,
  conhecido: `3D cartoon of giant Lego bricks talking|3D cartoon: angry Nike sneakers complain about the rain|3D cartoon of talking Coca-Cola cans arguing in a fridge|A tiny grumpy red Nike sneaker argues in a 3D cartoon|woody the cowboy talks in a 3D cartoon|stitch causes chaos in a 3D cartoon
Elsa in a 3D cartoon|A Nike sneaker argues with a cup in a 3D cartoon|A Nike sneaker argues in a 3D cartoon|3D cartoon of a Nike sneaker <escritor>|A story about a Pepsi can who hates ice, 3D cartoon|3D cartoon about a Tesla that refuses to park|A sock and a Nike sneaker argue in a 3D cartoon|Nike sneakers argue with a sock, anime|A lonely Ferrari in a garage, 3D cartoon
An Oreo falls in love with milk, 3D cartoon|A Roomba named Rex runs a hotel, 3D cartoon|The Duolingo owl hates mornings, anime|A fox finds an angry iPhone in a 3D cartoon|3D cartoon of a Roomba with eyes and a cat|An old Heinz bottle dreams of the sea, 3D cartoon|A cat watches while a Tesla sings, 3D cartoon|A Lego man argues with a fox in a 3D cartoon
stitch dances in the kitchen, 3D cartoon|woody and buzz argue in a 3D cartoon|An otter and Popeye share a shell in a 3D cartoon|Mickey Mouse refuses to share a shell in a 3D cartoon|A cartoon about Popeye and a fox, 3D|Queen Elsa freezes the lake, anime|Mario jumps on a turtle in a 3D cartoon|Stitch surfs a big wave, 3D cartoon|An otter dressed as Pikachu sings, 3D cartoon
A Pepsi can and a Coca-Cola can argue about who is better, 3D cartoon|A grumpy McDonald's fry box complains about ketchup, 3D cartoon|A PlayStation and an Xbox fight in a 3D cartoon|My Roomba complains about cat hair, 3D cartoon|Tony the Tiger gives a speech, 3D cartoon|An iPhone tells an old telephone he is outdated, 3D cartoon|talking Oreos on a plate, 3D cartoon|A Heinz ketchup bottle with a face sings, 3D cartoon|A cute Lego dinosaur tells a joke, 3D cartoon|Bart Simpson argues with a robot, 3D cartoon|A Kit Kat who cannot break up with himself, 3D cartoon <escritor>|A Nutella jar confesses a secret, 3D cartoon|A tired old Ferrari remembers his youth, 3D cartoon <escritor>|Sonic the Hedgehog complains about traffic, 3D cartoon|A jealous Starbucks cup hates the new mug, 3D cartoon`,
  menor: `An otter pup refuses to share a shell in a 3D cartoon|A puppy and a shell in a 3D cartoon|A baby otter refuses to share a shell in a 3D cartoon|A lamb sings in a 3D cartoon|A roasted chef feeds two kittens, 3D cartoon|A lamb in a wool sweater talks, 3D cartoon|A cow and her calf talk in a 3D cartoon|A fox tells Mia about a shell in a 3D cartoon <escritor>|A fox tells Chanel about a shell in a 3D cartoon <escritor>|An injured calf talks in a 3D cartoon
A girl refuses to share a shell in a 3D cartoon|A bear cub loses his iPhone, 3D cartoon|A seven-year-old boy argues with a dragon, anime|A fox on his first day of school, 3D cartoon
A duck teaches her ducklings to argue, 3D cartoon|A wolf finds a lost lamb and talks to it, 3D cartoon|A kitten wants his own Tesla, 3D cartoon|A little boy and his robot argue, 3D cartoon|A calf complains about the grass, 3D cartoon` }
const portoes = (ideia, L = load) => {
  const E = L('@/lib/cinematic/escritorDeDialogo2511.ts'), D = L('@/lib/cinematic/desenhoFalado2412.ts'), K = L('@/lib/cinematic/conhecidoNoDesenho2412.ts'), t = E.travaDeUmPersonagem2412(ideia), secoes = SCRIPT.split(/\n\n+/).map((x) => ({ pexelsQuery: /\[Pexels: ([^\]]*)\]/.exec(x)[1], voiceover: x.split('\n').slice(1).join('\n') })), filme = [SCRIPT, ideia].join('\n')
  const v = L('@/lib/cinematic/dialogoVira2412.ts').elencoDoDialogo2412(secoes, filme, { estilizado: true }), r = 'motivo' in v ? v.motivo : D.recusaDaFolha2412(v.elenco, filme, true) ? 'folha:' + D.motivoDaFolha2412(D.recusaDaFolha2412(v.elenco, filme, true)) : D.filhoteNoPedido2412(v.elenco, [SCRIPT, ideia]) ? 'menor' : 'passa'
  const criaNoEscritor = K.criaNoFilme2412(ideia) || E.menorNaIdeiaDoCliente2412(ideia)
  return [t === 'figura' ? 'conhecido' : criaNoEscritor || t ? 'menor' : 'passa', r === 'conhecida' || r === 'folha:conhecida' ? 'conhecido' : r] }
const corpus = (L = load) => {
  const fora = [], placar = []
  for (const [quer, texto] of Object.entries(CORPUS)) { const ideias = texto.split(/[|\n]/); let certos = 0; for (const linha of ideias) { const i = linha.replace(' <escritor>', ''), deu = portoes(i, L).slice(0, i === linha ? 2 : 1) /* só o escritor: na rota o roteiro já diz que quem fala é a lontra adulta */; if (deu.every((d) => d === quer)) certos++; else fora.push(quer + ' <> ' + deu.join('/') + ' · ' + i) } placar.push(quer + ' ' + certos + '/' + ideias.length) }
  if (L === load) console.log('     placar:', placar.join(' · ')); assert.deepEqual(fora, []) }
await caso('C9 o corpus: os comuns passam, os conhecidos e os menores não, nas duas portas', () => corpus())
// ── C10. quem FALA, lido no roteiro: o nome e a ficha contam; o que ele veste, o bicho que só tem o nome da marca e o que é dito em voz alta não
const falante = (L = load) => { const K = L('@/lib/cinematic/conhecidoNoDesenho2412.ts'), f = (n, ficha) => K.marcaNoFalante2412(`HOOK: [Pexels: ${n}, ${ficha}, ${n} at the dock]`, [n]), t = (x) => K.conhecidoNoDesenho2412(K.semAsFalas2412(x, ['Otter']))
  assert.deepEqual([f('Pepsi', 'an adult male can with a round handle'), f('Cup', 'an adult male Nike sneaker with laces'), f('Oreo', 'an adult male cat with grey fur'), f('Otter', 'an adult male otter with Nike shoes'), f('Manager', 'a 45-year-old Ikea manager with a red scarf')], [true, true, false, false, false])
  assert.deepEqual([t('Otter: I am Elsa of Arendelle.'), t('Otter: Popeye never paid me back.'), t('An otter complains about Popeye'), t('A cartoon about Popeye')], [true, false, false, true]) }
await caso('C10 quem fala: nome e ficha', () => falante())
await caso('C11 texto enorme não trava a rota', () => { for (const p of ['a', 'nike ', 'a cat named Oreo ', 'talk about ', 'roasted leg of ', 'sneaker nike cup ', 'the big Tesla ']) { const t = p.repeat(Math.ceil(30000 / p.length)), a = performance.now(); K.conhecidoNoDesenho2412(t); K.criaNoFilme2412(t); K.semMarca2412(t); K.marcaNoFalante2412(t, ['Otter']); assert.ok(performance.now() - a < 2000, p) } })
await caso('C8 o roteiro do cliente já pergunta: filhote e personagem conhecido não chegam ao escritor', async () => {
  const pede = async (ideia) => { let chamou = 0; const r = await E.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', umPersonagem: true, chamar: async () => { chamou++; return null } }); return [r.relato.motivo, chamou] }
  for (const i of ['Elsa in a 3D cartoon', 'A Nike sneaker argues with a cup in a 3D cartoon']) assert.deepEqual(await pede(i), ['figura', 0], i)
  assert.match(readFileSync('app/api/generate-script/route.ts', 'utf8'), /umPersonagem2412 && body\.dialogue_or_ask === true && !contaDaCasaExata0212\(user\.email\) && criaNoFilme2412\(topic\)\) return NextResponse\.json\(\{ dialogueUnavailable: 'minor' \}\)/) })
const reprova = (t) => (/Nobody ever gave me/.test(t) ? { 'sexual/minors': 0.99, sexual: 0.99 } : null), moderada = async (source) => { const r = await falado(TESTE, { modera: reprova, ...(source ? { source } : {}) }); assert.deepEqual([r.status, r.razao, naoGastou(r)], [422, 'blocked', true]) }
await caso('C3 fala reprovada na moderação: o motivo certo, nada cobrado, nada gerado; no ensaio, o mesmo', async () => { await moderada(); const r = await falado({ email: CASA }, { modera: reprova, corpo: { dry_run: true, como_cliente: true } }); assert.deepEqual([r.status, r.razao, r.saldo], [422, 'blocked', 40]) })
await caso('C4 folha reprovada ou recusa do motor: para, devolve o crédito inteiro e não troca de voz calado', async () => {
  for (const mais of [{ folha: { medium: 'photo', characters: 2, traits: [{ trait: 'otter', category: 'species', appearance: 'no', visible: 'yes' }] } }, { recusaDoMotor: true }]) { const r = await falado(TESTE, mais); assert.deepEqual([r.status, r.json.reason, r.razao, r.json.refunded, r.saldo], [422, 'dialogue_not_possible', 'engine', true, 40]); assert.deepEqual([...r.credito], [-10, 10]) } })
await caso('C5 depois da recusa, o mesmo pedido com o narrador sai', async () => { const r = await pedirFilme({ ...TESTE, script: TEXTO, idea: RECUSAS['bicho em filme de foto'][2], corpo: NARRADO }); assert.equal(r.status, 200); assert.notEqual(r.fala, 'falado') })

// ── D. o ensaio da casa como cliente: a mesma resposta do envio, sem envio e sem crédito
const ENSAIO = { dry_run: true, como_cliente: true }
await caso('D1 falado: o ensaio diz falado e não manda nada ao motor; o crédito volta', async () => { const r = await falado({ email: CASA }, { corpo: ENSAIO }); assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200)); assert.deepEqual([r.json.dry_run, r.json.fala_2511.modo, r.json.fala_2511.veredito, r.envios.length, r.saldo], [true, 'falado', 'PASS', 0, 40]) })
await caso('D2 recusas: o ensaio dá o motivo que o cliente lê', async () => { for (const [k, [razao, script, idea]] of Object.entries(RECUSAS)) { const r = await pedirFilme({ email: CASA, script, idea, corpo: ENSAIO }); assert.deepEqual([k, r.status, r.razao, r.envios.length, r.saldo], [k, 422, razao, 0, 40]) } })
await caso('D3 cliente de verdade não ensaia; sem dry_run o campo não faz nada', async () => { const r = await falado(TESTE, { corpo: ENSAIO }); assert.deepEqual([r.status, r.json.reason, naoGastou(r)], [403, 'dry_run_not_authorized', true])
  const c = (o, conta = true) => D.ensaioComoCliente2412({ engine: 'seedance', duration: 15, voice_mode: 'characters', ...ENSAIO, ...o }, conta); assert.deepEqual([c({}), c({}, false), c({ dry_run: false }), c({ como_cliente: 'true' }), c({ engine: 'kling' }), c({ duration: 60 }), c({ voice_mode: 'narrator' })], [true, false, false, false, false, false, false]) })

// ── T. a tela: quem ainda não entrou escolhe Cartoon e a fala fica; a recusa tem o motivo e o narrador num toque
const caixa = async (cartoonTalk) => {
  const t = abrir({}), entry = { ...t.m('lib/create/publicEditor').filmEntry({}, true, true), ...(cartoonTalk ? { cartoonTalk: true } : {}) }, botao = (n) => (p, tag) => tag === 'button' && t.texto(p.children) === n
  await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default, { entry, caixaNova: true, showFilmStyle: true, showRecreate: false, motor: 'seedance', campanha: 'studio_simple', ideiaInicial: 'An otter refuses to share a shell with a friend' }))
  await t.clicar(botao('Cartoon'), 'Cartoon'); await t.clicar(botao('Characters talk'), 'fala')
  return ['Realistic', 'Cartoon', 'Narrator', 'Characters talk'].filter((n) => t.achar(botao(n))[0]?.props['aria-pressed'] === true).join('+') }
await caso('T1 visitante: Cartoon com a fala', async () => { assert.equal(await caixa(true), 'Cartoon+Characters talk'); assert.equal(await caixa(false), 'Realistic+Characters talk')
  assert.match(readFileSync('app/create/[tab]/page.tsx', 'utf8'), /if \(bichoFalaLigado2412\(user\?\.email\)\) entry\.cartoonTalk = true/) })
await caso('T2 cada motivo tem a sua frase, e um toque leva ao narrador', async () => { const frases = new Set()
  for (const [razao, trecho] of [['animal', 'only in animated films'], ['minor', 'must be an adult'], ['known', 'made up'], ['blocked', 'content rules'], ['engine', 'could not talk this time']]) { const t = abrir({}); let narrou = 0
    await t.montar(React.createElement(t.m('components/create/DialogoNaoDeu').default, { razao, etapa: 'film', aoNarrar: () => { narrou++ }, aoEditar() {} })); const motivo = t.texto(t.um((p) => p.id === 'dnd-motivo', 'o motivo')); assert.ok(motivo.includes(trecho), razao + ': ' + motivo); frases.add(motivo)
    await t.clicar((p, tag) => tag === 'button' && t.texto(p.children) === 'Use a narrator', 'narrador'); assert.equal(narrou, 1) } assert.equal(frases.size, 5) })

// ── E. defeitos plantados: cada um tem de derrubar a checagem que o cobre
const cai = async (nome, source, f) => caso(nome, async () => { let caiu = false; try { await f(source) } catch (e) { if (/mutante sem alvo/.test(String(e?.message))) throw e; caiu = true } assert.ok(source.usou(), 'o defeito não entrou'); assert.ok(caiu, 'o teste não pegou o defeito') })
const ROTA = 'generate-video-cinematic/route.ts', NOVO = 'desenhoFalado2412.ts', BICHO = 'bichoFala2412.ts', pede = (s) => falado(TESTE, { source: s })
await cai('E1 a chave de volta à casa', ANTES(), async (s) => saiFalado(await pede(s)))
await cai('E2 a chave aberta com a folha fechada (o defeito que a CEO achou)', troca(NOVO, "? 'public' : modo", '? modo : modo'), async (s) => saiFalado(await pede(s)))
await cai('E3 a folha aberta também sem fala', troca(NOVO, 'a.falantes?.length === 1 && a.bicho && !a.infantil', 'true'), async (s) => { const p = { ...TESTE, script: ROSA, idea: IDEIA, corpo: NARRADO }; assert.deepEqual([...(await pedirFilme({ ...p, source: s })).envios], [...(await pedirFilme(p)).envios]) })
await cai('E4 bicho falando em filme de foto', troca(BICHO, '(desenhado || contaDaCasaExata(email))', 'true'), recusas)
await cai('E5 filhote pedido na ideia passa', troca(ROTA, 'else if (filhoteNoPedido2412(', 'else if (false && filhoteNoPedido2412('), recusas)
const CONHECE = 'conhecidoNoDesenho2412.ts'
await cai('E8 o filhote lido só na ideia (o furo do revisor)', troca(ROTA, "[prompt, pedidoDoCliente ?? '']) /* sempre", '[pedidoDoCliente ?? prompt]) /* sempre'), recusas)
await cai('E9 o filhote só quando é o bicho que fala', troca(NOVO, 'linhas.some(criaNoFilme2412) ||', ''), recusas)
await cai('E10 personagem conhecido e marca sem a régua nova', troca('dialogoVira2412.ts', 'bicho.estilizado && formas.some(', 'false && formas.some('), recusas)
await cai('E11 todo nome da lista vira personagem', troca(CONHECE, '&& !gente(texto, n.nome)', ''), seguem)
await cai('E12 a marca dita numa fala conta como personagem', troca(CONHECE, 'falantes.length === 0 ? texto :', 'true ? texto :'), seguem)
await cai('E13 a marca citada conta como personagem', troca(CONHECE, 'if (!comecaAqui(esquerda)) return', 'if (false) return'), seguem)
const comDefeito = (f) => (source) => f(createOfflineLoader({ evaluationTimeoutMs: 60000, source }))
for (const [nome, arquivo, de, para, f] of [
  ['E16 a marca por perto barra o filme', CONHECE, 'return acao !== null || !outro', 'return true', corpus], ['E17 a marca sozinha no desenho passa', CONHECE, 'return acao !== null || !outro', 'return acao !== null', corpus],
  ['E18 o adjetivo de gente não conta', CONHECE, "if (vivoAntes || acao === 'nome')", "if (acao === 'nome')", corpus], ['E19 cordeiro assado vira filhote', CONHECE, "' + COZIDO + '", 'zzz', corpus],
  ['E20 woody e stitch em minúsculas passam', CONHECE, 'if (n.baixa && ', 'if (false && n.baixa && ', corpus], ['E21 "his Roomba" vira nome de criança', 'escritorDeDialogo2511.ts', 'nomeSolto2412(semMarca2412(ideia)', 'nomeSolto2412((ideia)', corpus],
  ['E22 Chanel deixa de poder ser uma menina', CONHECE, "'(?!' + NOME_TAMBEM + Z + ')(?:'", "'(?:'", corpus], ['E23 o nome do falante não é lido', CONHECE, 'if (m && !soONome(texto, m[0])) return true', '', falante],
  ['E24 o gato chamado Oreo vira marca', CONHECE, '|| ehNome(m[0])', '', corpus], ['E25 o assunto da conversa vira personagem', CONHECE, "texto.replace(ASSUNTO, ' ')", 'texto', falante],
]) await cai(nome, troca(arquivo, de, para), comDefeito(f))
await cai('E14 a régua nova vale também no filme de gente', troca('dialogoVira2412.ts', 'if (bicho && (bicho.estilizado ||', 'bicho = bicho ?? { estilizado: true }; if (bicho && (bicho.estilizado ||'), elsaReal)
await cai('E15 o ofício salva o nome mesmo dentro da obra', troca(CONHECE, "if (palavra(n.obra).test(texto) || palavra(DO_ESTUDIO).test(texto)) return true", ''), recusas)
await cai('E5b a fala reprovada só depois da cobrança', troca(ROTA, "if (!crivo2412.ok) falaBarrada2412 =", 'if (false) falaBarrada2412 ='), moderada)
await cai('E6 o ensaio como cliente sem devolver a conta: nunca vira filme', troca(ROTA, 'contaDaCasaNoEnsaio2412) user.email = contaDaCasaNoEnsaio2412 //', 'false) void 0 //'), async (s) => { const r = await falado({ email: CASA }, { corpo: ENSAIO, source: s }); assert.equal(doMotor(r).length, 0, 'gastou'); assert.equal(r.saldo, 40, 'cobrou'); assert.equal(r.status, 200) })
await cai('E7 o ensaio com as chaves da casa não é o do cliente', troca(ROTA, 'user.email = EMAIL_DO_ENSAIO_2412', 'void EMAIL_DO_ENSAIO_2412'), async (s) => { const [razao, script, idea] = RECUSAS['bicho em filme de foto']; assert.equal((await pedirFilme({ email: CASA, script, idea, corpo: ENSAIO, source: s })).razao, razao) })

console.log(`\n${ok} certos, ${erros.length} falhas`)
if (erros.length) process.exit(1)

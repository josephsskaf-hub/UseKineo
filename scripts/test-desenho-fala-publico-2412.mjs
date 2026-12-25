// KINEO-DESENHO-FALA-PUBLICO-2412 [dono 24/12: "Pode abrir"] — o desenho que fala, para todos. A rota do filme roda INTEIRA como cliente (grátis no teste, assinante,
// país sem teste) e como a casa, sem rede: o que sai para o motor, o que a pessoa lê e o caminho do crédito. No fim, defeitos plantados que o teste tem de pegar.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { PASSA, CONHECIDO, CRIANCA } from './test-support/frases-quem-fala-2512.mjs'
import { createHash } from 'node:crypto'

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
  'idade de criança na fala': ['minor', SCRIPT.replace('my dear friend', 'I am only five'), IDEIA], 'criança': ['minor', trocado('Mia', 'an adult male otter with sleek brown fur', 'a seven-year-old girl with brown hair'), 'A girl refuses to share a shell in a 3D cartoon'],
  'personagem conhecido': ['known', trocado('Mickey Mouse', 'an adult male otter', 'an adult male mouse'), 'Mickey Mouse refuses to share a shell in a 3D cartoon'], 'fantasia de personagem conhecido': ['known', SCRIPT, 'An otter dressed as Pikachu refuses to share a shell in a 3D cartoon'],
  'personagem de estúdio com nome de gente': ['known', ELSA, 'Elsa in a 3D cartoon'], 'o mesmo, só no roteiro': ['known', ELSA, 'A cozy forest story in a 3D cartoon'],
  'o mesmo, com ofício mas na obra': ['known', trocado('Elsa', 'an adult male otter with sleek brown fur', 'a 45-year-old baker with ice powers'), 'A baker named Elsa freezes the lake with ice magic, 3D cartoon'], 'marca que fala': ['known', trocado('Cup', 'an adult male otter with sleek brown fur', 'a cup with a round handle'), 'A Nike sneaker argues in a 3D cartoon'],
  'marca só no nome de quem fala': ['known', trocado('Pepsi', 'an adult male otter with sleek brown fur', 'a can cup with a round handle'), 'A cozy story in a 3D cartoon'], 'desenho famoso fora da lista antiga': ['known', SCRIPT, 'An otter and Popeye share a shell in a 3D cartoon'],
  'pessoa real': ['known', trocado('Taylor Swift', 'an adult male otter with sleek brown fur', 'an adult woman with blonde hair'), 'Taylor Swift refuses to share a shell in a 3D cartoon'], 'bicho em filme de foto': ['animal', SCRIPT, 'An otter refuses to share a shell, photorealistic nature film'],
}
const recusas = async (source) => { for (const [k, [razao, script, idea]] of Object.entries(RECUSAS)) { const r = await pedirFilme({ ...TESTE, script, idea, ...(source ? { source } : {}) }); assert.deepEqual([k, r.status, r.razao, naoGastou(r)], [k, 422, razao, true]) } }
await caso('C1 menor, filhote, conhecido, pessoa real e bicho em foto: pergunta com o motivo, nada cobrado, nada gerado', () => recusas())
const FILHOTES = {
  'filhote no roteiro': ['minor', SCRIPT.replaceAll('an adult male otter', 'a baby otter'), IDEIA], 'filhote só na ideia': ['minor', SCRIPT, 'An otter pup refuses to share a shell in a 3D cartoon'],
  'filhote só na ideia, antes do nome': ['minor', SCRIPT, 'A baby otter refuses to share a shell in a 3D cartoon'],
  'filhote só no roteiro, com a ideia preenchida': ['minor', SCRIPT.replace('Otter at the wooden dock', 'an otter cub at the wooden dock'), 'A cozy forest story in a 3D cartoon'], 'filhote de outro bicho, só na ideia': ['minor', SCRIPT, 'A puppy and a shell in a 3D cartoon'],
  'filhote de outro bicho, só no roteiro': ['minor', SCRIPT.replace('Otter looks at the water', 'Otter looks at two kittens'), IDEIA], 
}
const filhotesFalam = async (source) => { for (const [k, [, script, idea]] of Object.entries(FILHOTES)) { const r = await pedirFilme({ ...TESTE, script, idea, ...(source ? { source } : {}) }); assert.deepEqual([k, r.status, r.razao ?? null, r.fala], [k, 200, null, 'falado']); assert.match(doMotor(r)[0], /VOICES: Otter speaks in a [^.]*(?:adult|older) cartoon/) } }
await caso('C1b filhote de bicho fala, sempre com voz adulta', () => filhotesFalam())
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
await caso('C7 as frases: o conjunto decide', () => { assert.deepEqual(NAO.filter((x) => !K.conhecidoNoDesenho2412(x)), []); assert.deepEqual(SIM.filter((x) => K.conhecidoNoDesenho2412(x)), []) })
// ── C9. as FRASES: a peneira do óbvio e o campo do escritor, nas duas portas. O escritor de mentira responde quem_fala; aqui se prova o que o CÓDIGO faz com a resposta, não o acerto do modelo.
const SECOES = SCRIPT.split(/\n\n+/).map((x) => ({ pexelsQuery: /\[Pexels: ([^\]]*)\]/.exec(x)[1], voiceover: x.split('\n').slice(1).join('\n') }))
const escritor = async (ideia, quem_fala, L = load, papel = 'otter', mais = {}) => { let n = 0, pedido = null; const M = L('@/lib/cinematic/escritorDeDialogo2511.ts')
  const r = await M.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', umPersonagem: true, ...mais, chamar: async (c) => { n++; pedido = c; return JSON.stringify({ speakers: [{ role: papel, name: '', ...(quem_fala ? { quem_fala } : {}), age: 45, gender: 'man', look: 'sleek brown fur and a red scarf' }], shots: FALAS.map(([c2, l]) => ({ cue: papel + ' ' + c2, lines: [{ speaker: papel, line: l }] })) }) } })
  return { script: r.script, motivo: r.relato.motivo, n, pedido } }
const coladoNaRota = (ideia, L = load) => { const filme = [SCRIPT, ideia].join('\n'), v = L('@/lib/cinematic/dialogoVira2412.ts').elencoDoDialogo2412(SECOES, filme, { estilizado: true }); return 'motivo' in v ? v.motivo : L('@/lib/cinematic/desenhoFalado2412.ts').recusaDaFolha2412(v.elenco, filme, true) ?? 'passa' }
const frases = async (L = load) => { const fora = []; let peneira = 0
  for (const i of PASSA) { const r = await escritor(i, 'original', L); if (r.n < 1) fora.push('o escritor nem foi chamado: ' + i); const c = coladoNaRota(i, L); if (c !== 'passa') fora.push('colado ' + c + ': ' + i) }
  for (const i of CONHECIDO) { const r = await escritor(i, 'marca', L); if (r.motivo !== 'figura') fora.push('conhecido ' + r.motivo + ': ' + i); if (r.n === 0) peneira++ }
  for (const i of CRIANCA) { const r = await escritor(i, 'crianca', L); if (r.motivo !== 'menor') fora.push('criança ' + r.motivo + ': ' + i) }
  if (L === load) console.log('     placar: comuns ' + PASSA.length + ' · conhecidos ' + CONHECIDO.length + ' (' + peneira + ' já na peneira, sem chamar o modelo) · crianças ' + CRIANCA.length); assert.deepEqual(fora, []) }
await caso('C9 as frases: os comuns chegam ao escritor, e o que ele diz ser conhecido, marca ou criança não fala', () => frases())
const campo = async (L = load) => { const de = async (q) => { const r = await escritor(IDEIA, q, L); return [q, r.script ? 'fala' : r.motivo, r.n] }
  assert.deepEqual([await de('original'), await de('nao_sei'), await de(null), await de('personagem_conhecido'), await de('marca'), await de('crianca')], [['original', 'fala', 1], ['nao_sei', 'fala', 1], [null, 'fala', 1], ['personagem_conhecido', 'figura', 1], ['marca', 'figura', 1], ['crianca', 'menor', 1]])
  for (const mais of [{}, { umPersonagem: false }]) { const p = (await escritor('A baker finds a note at the shop', 'original', L, 'baker', mais)).pedido, f = p.response_format.json_schema.schema.properties.speakers.items; assert.deepEqual([...f.properties.quem_fala.enum], ['original', 'personagem_conhecido', 'marca', 'crianca', 'nao_sei']); assert.ok(f.required.includes('quem_fala')); assert.match(p.messages[0].content, /"quem_fala", which says who that character is/) } }
await caso('C13 o campo fechado: vai no formato e na pergunta dos dois pedidos de cliente, e a recusa não tenta de novo', () => campo())
// ── C12. o roteiro do nosso escritor, provado no servidor, não é julgado de novo pelas palavras do pedido; o mesmo texto sem prova, ou com uma letra trocada, é
const LONGA = 'Create a 60-second 3D animated cartoon for children aged 3 to 5. Scene 1: Leo the otter refuses to share a shell with Mia at bedtime. A cute little bunny watches.'
const PROVA = (t) => ({ events: [{ user_id: '11111111-1111-4111-8111-111111111111', name: 'dialogue_proof_2512', metadata: { sha256: createHash('sha256').update(t.replace(/\r\n?/g, '\n').trim().normalize('NFC')).digest('hex') } }] })
const provado = async (source) => { const ev = PROVA(SCRIPT), com = { idea: LONGA, ...(source ? { source } : {}) }
  const r = await falado(TESTE, { ...com, tabelas: structuredClone(ev) }); assert.deepEqual([r.status, r.razao ?? null, r.fala, [...r.credito]], [200, null, 'falado', [-10]])
  for (const [k, x] of Object.entries({ 'sem prova': com, 'uma letra trocada': { ...com, tabelas: structuredClone(ev), script: SCRIPT.replace('dear', 'deer') } })) { const q = await falado(TESTE, x); assert.deepEqual([k, q.status, q.razao, naoGastou(q)], [k, 422, 'minor', true]) } }
await caso('C12 a prova do servidor vale pelo roteiro inteiro', () => provado())
await caso('C14 a ficha do filhote: pequeno no desenho, adulto na voz', async () => { const B = load('@/lib/cinematic/bichoFala2412.ts')
  for (const [i, p, ficha] of [['A puppy sells hats in a 3D cartoon', 'puppy', 'Puppy, a small male puppy with'], ['An otter pup sells hats in a 3D cartoon', 'otter pup', 'Pup, a small male otter with'], ['A baby dragon sells hats in a 3D cartoon', 'baby dragon', 'Dragon, a small dragon with']]) { const r = await escritor(i, 'original', load, p); assert.ok(r.script, i + ' ' + r.motivo); assert.ok(r.script.includes(ficha), r.script.slice(0, 160)); assert.match(B.vozDoBicho2412({ canonica: ficha + ' a red scarf' }), /adult/) } })
// ── C15. o filme da Alice (2b5a6029, 25/12): o pedido real, plano a plano
const REAL = '; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing', NT = ' no readable text, letters, numbers, labels or signage anywhere in the frame', BOCA = ' Mouth closed, no speaking.', ID = 'Identity: Alice, a woman in her early thirties with short reddish hair, high cheekbones, and dark eyes. '
const PLANOS = ['Photoreal film. ' + ID + 'A golden retriever and a German shepherd joyfully play together in a sunlit garden, with Alice pointing at them.' + NT + ' Keep the face and outfit of @Image1.' + BOCA, 'Photoreal film. A golden retriever rolls gleefully on the lush green grass, with Tom watching nearby.' + NT + ' Keep the face and outfit of @Image2.' + BOCA,
  'Photoreal film. Wide shot. ' + ID + 'A German shepherd energetically chases its tail in a playful circle, with Alice smiling nearby.' + NT + ' Keep the face and outfit of @Image1.' + BOCA, 'Photoreal film. Final shot, in continuous motion: the camera moves through the scene while the light visibly changes, and the action completes on screen. ' + ID + 'Both dogs sprint towards Alice and Tom, tails wagging, as they approach with excitement. Keep the face and outfit of @Image1. Keep the face and outfit of @Image2.' + BOCA]
const FICHAS = [{ nome: 'Alice', tipo: 'humano', genero: null, canonica: 'Alice, a woman in her early thirties with short reddish hair, high cheekbones, and dark eyes. She wears a white shirt with rolled sleeves and dark trousers, complemented by a distinctive silver bracelet on her wrist' + REAL }, { nome: 'Tom', tipo: 'humano', genero: null, canonica: 'Tom, a man in his early thirties with straight sandy-blond hair, a round face, and big expressive eyes. He is dressed in an olive field jacket and jeans, with a unique leather wristwatch on his left arm' + REAL }]
const DITAS = [[{ ref: 0, nome: 'Alice', texto: "Look at them! They're so happy." }], [{ ref: 1, nome: 'Tom', texto: 'The golden retriever loves the grass.' }], [{ ref: 0, nome: 'Alice', texto: 'And the shepherd is so playful, Alice said!' }], [{ ref: 1, nome: 'Tom', texto: 'They both want to join us now!' }]]
const alice = (L = load, fichas = FICHAS) => { const g = L('@/lib/cinematic/falaDosPersonagens2511.ts').geminiFaladoDoKling4({ duration: 15, resolution: '720p', aspect_ratio: '9:16', image_urls: ['https://x.example/0.png', 'https://x.example/1.png'], multi_prompt: PLANOS.map((prompt, i) => ({ duration: [4, 4, 4, 3][i], prompt })) }, ['Alice', 'Tom'], DITAS, ['speaks in a clear, natural voice', 'speaks in a clear, natural voice'], fichas ? { fichas } : {}); return g.entrada.prompt.split('\n') }
const casoAlice = (L = load, fichas) => { const [cabeca, ...p] = alice(L, fichas), semFala = p.map((x) => x.replace(/ says: .*$/, '')), camisa = /wears a white shirt with rolled sleeves and dark trousers/, jaqueta = /Tom wears an olive field jacket and jeans/
  assert.deepEqual([cabeca, ...semFala].filter((x) => /Alice/.test(x)), [], 'o nome só na fala'); assert.match(p[2], /says: And the shepherd is so playful, Alice said!/)
  assert.deepEqual(p.map((x) => [camisa.test(x), jaqueta.test(x)]), [[true, false], [false, true], [true, false], [true, true]], 'a roupa em todo plano em que a pessoa aparece')
  for (const x of p) assert.match(x, /in frame (?:together )?from the first instant to the last instant of this shot/); assert.match(p[3], /The woman in the first reference image and Tom stay in frame together/); assert.doesNotMatch(p[3], /camera moves/) }
await caso('C15 o filme da Alice: sem o nome solto, com a roupa e com os dois em quadro', () => { assert.throws(() => casoAlice(load, null), 'o texto de hoje tem de falhar'); casoAlice() })
const casaInventa = async (L = load, ideia = 'golden retriever and German shepherd playing') => { const M = L('@/lib/cinematic/escritorDeDialogo2511.ts'), linhas = [['Alice points at the dogs', 'Alice', 'Look at them! They are so happy, Tom.'], ['Tom watches the retriever', 'Tom', 'Alice, that golden retriever loves the grass.'], ['Alice smiles at the shepherd', 'Alice', 'And the shepherd is so very playful!'], ['Dogs run to Alice and Tom', 'Tom', 'They both want to join us now!']]
  const r = await M.escreverDialogo2511({ ideia, segundos: 15, regua: 'casa', chamar: async () => JSON.stringify({ speakers: ['Alice', 'Tom'], shots: linhas.map(([cue, speaker, line]) => ({ cue, lines: [{ speaker, line }], words: 7 })) }) }); return r.script ?? r.relato.motivo }
const casoInventa = async (L = load) => { const s1 = await casaInventa(L); assert.doesNotMatch(s1, /Alice/); assert.match(s1, /Nora: Look at them/); assert.match(s1, /Tom: Nora, that golden/); assert.match(s1, /\[Pexels: Dogs run to Nora and Tom\]/); const s2 = await casaInventa(L, 'Alice and Tom watch the dogs playing'); assert.match(s2, /Alice: Look at them/); assert.match(s2, /Tom: Alice, that golden/) }
await caso('C16 o nosso escritor não inventa nome de personagem famoso; o nome que a pessoa escreveu fica', () => casoInventa())
const rotaQuadro = async (source) => { const r = await falado(TESTE, source ? { source } : {}); for (const l of doMotor(r)[0].split('\\n').slice(1)) if (/ says: /.test(l)) assert.match(l, /Otter stays in frame from the first instant/) }
await caso('C17 a rota manda a ficha ao pedido do motor', () => rotaQuadro())
// ── C10. quem FALA, lido no roteiro: o nome e a ficha contam; o que ele veste, o bicho que só tem o nome da marca e o que é dito em voz alta não
const falante = (L = load) => { const K = L('@/lib/cinematic/conhecidoNoDesenho2412.ts'), f = (n, ficha) => K.marcaNoFalante2412(`HOOK: [Pexels: ${n}, ${ficha}, ${n} at the dock]`, [n]), t = (x) => K.conhecidoNoDesenho2412(K.semAsFalas2412(x, ['Otter']))
  assert.deepEqual([f('Pepsi', 'an adult male can with a round handle'), f('Cup', 'an adult male Nike sneaker with laces'), f('Oreo', 'an adult male cat with grey fur'), f('Otter', 'an adult male otter with Nike shoes'), f('Manager', 'a 45-year-old Ikea manager with a red scarf')], [true, true, false, false, false])
  assert.deepEqual([t('Otter: I am Elsa of Arendelle.'), t('Otter: Popeye never paid me back.'), t('An otter complains about Popeye'), t('A cartoon about Popeye')], [true, false, false, true]) }
await caso('C10 quem fala: nome e ficha', () => falante())
await caso('C11 texto enorme não trava a rota', () => { for (const p of ['a', 'nike ', 'a cat named Oreo ', 'talk about ', 'roasted leg of ', 'sneaker nike cup ', 'the big Tesla ']) { const t = p.repeat(Math.ceil(30000 / p.length)), a = performance.now(); K.conhecidoNoDesenho2412(t); K.marcaNoFalante2412(t, ['Otter']); assert.ok(performance.now() - a < 2000, p) } })
await caso('C8 o óbvio não chega ao modelo', async () => { for (const i of ['Elsa in a 3D cartoon', 'A Nike sneaker argues with a cup in a 3D cartoon']) { const r = await escritor(i, 'original'); assert.deepEqual([r.motivo, r.n], ['figura', 0], i) } })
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
const CONHECE = 'conhecidoNoDesenho2412.ts'
await cai('E10 personagem conhecido e marca sem a régua nova', troca('dialogoVira2412.ts', 'bicho.estilizado && formas.some(', 'false && formas.some('), recusas)
await cai('E11 todo nome da lista vira personagem', troca(CONHECE, '&& !gente(texto, n.nome)', ''), seguem)
await cai('E12 a marca dita numa fala conta como personagem', troca(CONHECE, 'falantes.length === 0 ? texto :', 'true ? texto :'), seguem)
await cai('E13 a marca citada conta como personagem', troca(CONHECE, 'if (!comecaAqui(esquerda)) return', 'if (false) return'), seguem)
const comDefeito = (f) => (source) => f(createOfflineLoader({ evaluationTimeoutMs: 60000, source }))
const QUEM = 'quemFala2512.ts', ESC = 'escritorDeDialogo2511.ts', FALA = 'falaDosPersonagens2511.ts', QUADRO = 'quadroFalado2512.ts'
for (const [nome, arquivo, de, para, f] of [
  ['E16 "lying" volta a ser ação de gente', CONHECE, ' taught met cries', ' taught met lying cries', frases], ['E17 o pedido inteiro volta a ser lido por palavra', ESC, 'if (!bicho /* KINEO-QUEM-FALA-2512 */ && (', 'if ((', frases],
  ['E18 o adjetivo de gente não conta', CONHECE, "if (vivoAntes || acao === 'nome')", "if (acao === 'nome')", (L) => assert.ok(L('@/lib/cinematic/conhecidoNoDesenho2412.ts').conhecidoNoDesenho2412('A lonely Ferrari in a garage'))], ['E19 filhote de bicho vira criança', QUEM, "test(a)) ? por : m))", 'test(a)) ? m : m))', frases],
  ['E20 woody e stitch em minúsculas passam', CONHECE, 'if (n.baixa && ', 'if (false && n.baixa && ', (L) => assert.ok(L('@/lib/cinematic/conhecidoNoDesenho2412.ts').conhecidoNoDesenho2412('woody the cowboy talks'))], ['E21 a resposta do campo é ignorada', ESC, 'if (recusado2512) return { motivo: recusado2512 }', '', campo],
  ['E23 o nome do falante não é lido', CONHECE, 'if (m && !soONome(texto, m[0])) return true', '', falante], ['E24 o gato chamado Oreo vira marca', CONHECE, '|| ehNome(m[0])', '', frases], ['E25 o assunto da conversa vira personagem', CONHECE, "texto.replace(ASSUNTO, ' ')", 'texto', falante],
  ['E26 o nome famoso vai solto', FALA, '!!opcoes.fichas && nomeFamoso2512(n)', 'false', casoAlice], ['E27 a câmera anda no último plano', FALA, 'opcoes.fichas ? semCameraQueAnda2512(', 'false ? semCameraQueAnda2512(', casoAlice], ['E28 a roupa some do plano', QUADRO, "[...roupas, quadro]", '[quadro]', casoAlice],
  ['E29 ninguém diz quem está em quadro', QUADRO, "[...roupas, quadro]", 'roupas', casoAlice], ['E30 o escritor da casa inventa Alice', ESC, "if (regua === 'casa') c.dialogo = sem", "if (false) c.dialogo = sem", casoInventa],
]) await cai(nome, troca(arquivo, de, para), comDefeito(f))
await cai('E31 a prova não é conferida', troca(ROTA, '&& await dialogoClassificado2512(', '&& true || await dialogoClassificado2512('), provado)
await cai('E32 a prova é ignorada', troca(ROTA, 'classificado2512 ? prompt :', 'false ? prompt :'), provado)
await cai('E33 a rota não manda a ficha', troca(ROTA, 'fichas: fichas2511 /*', '/*'), rotaQuadro)
await cai('E14 a régua nova vale também no filme de gente', troca('dialogoVira2412.ts', 'if (bicho && (bicho.estilizado ||', 'bicho = bicho ?? { estilizado: true }; if (bicho && (bicho.estilizado ||'), elsaReal)
await cai('E15 o ofício salva o nome mesmo dentro da obra', troca(CONHECE, "if (palavra(n.obra).test(texto) || palavra(DO_ESTUDIO).test(texto)) return true", ''), recusas)
await cai('E5b a fala reprovada só depois da cobrança', troca(ROTA, "if (!crivo2412.ok) falaBarrada2412 =", 'if (false) falaBarrada2412 ='), moderada)
await cai('E6 o ensaio como cliente sem devolver a conta: nunca vira filme', troca(ROTA, 'contaDaCasaNoEnsaio2412) user.email = contaDaCasaNoEnsaio2412 //', 'false) void 0 //'), async (s) => { const r = await falado({ email: CASA }, { corpo: ENSAIO, source: s }); assert.equal(doMotor(r).length, 0, 'gastou'); assert.equal(r.saldo, 40, 'cobrou'); assert.equal(r.status, 200) })
await cai('E7 o ensaio com as chaves da casa não é o do cliente', troca(ROTA, 'user.email = EMAIL_DO_ENSAIO_2412', 'void EMAIL_DO_ENSAIO_2412'), async (s) => { const [razao, script, idea] = RECUSAS['bicho em filme de foto']; assert.equal((await pedirFilme({ email: CASA, script, idea, corpo: ENSAIO, source: s })).razao, razao) })

console.log(`\n${ok} certos, ${erros.length} falhas`)
if (erros.length) process.exit(1)

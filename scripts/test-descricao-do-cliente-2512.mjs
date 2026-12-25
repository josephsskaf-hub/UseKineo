// KINEO-DESCRICAO-DO-CLIENTE-2512 — o que o cliente escreveu da pessoa chega ao motor: papel antes da idade, frase corrida, bicho sem nome. Offline; nomes e histórias inventados.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/descricaoDoCliente2512.ts'
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 60000, source: (r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 80))
  return t.replace(troca[1], () => troca[2])
} })
const ficha = (nome, canonica, mais = {}) => ({ nome, nucleo: nome, tipo: 'humano', origem: 'modelo', protagonista: true, genero: null, canonica, ...mais })
const ENCHE = 'A quiet valley waits for the first snow of the year while the wind moves the old mill. '.repeat(8) // passa da letra 600
// [pedido, nome, ficha que NÓS inventamos, o que tem de estar no texto do motor, o que não pode estar]
const MUDA = {
  // os sete formatos
  'papel antes da idade': ['PERSONAGENS:\n1. TARO — Protagonista de 15 anos, garoto pobre, cabelos pretos bagunçados, olhos azuis e roupas simples de linho. É humilde.\n2. MIRA — Garota de 14 anos.', 'Taro', 'Taro, a boy; appearance anchors: 10-12, short brown, orange sweatshirt', /15 anos, garoto pobre, cabelos pretos/, /orange|10-12/],
  'vilão principal': ['1. TARO — Protagonista de 15 anos, garoto, cabelos pretos.\n2. MORKATH — Vilão principal, entidade sombria gigantesca, armadura negra antiga, olhos vermelhos.', 'Morkath', 'Morkath, a man in his thirties, wearing a grey coat', /entidade sombria gigantesca, armadura negra antiga, olhos vermelhos/, /grey coat|thirties/],
  'frase corrida': ['A lonely 10-year-old boy named Nilo discovers a compass. Later an old woman cries in the rain.', 'Nilo', 'Nilo, An old woman; appearance anchors: 70-80, white', /lonely 10-year-old boy/, /old woman; appearance|70-80/],
  'frase corrida depois da letra 600': [`${ENCHE}\nA shy girl named Suri with curly red hair, a green coat and yellow boots runs home.`, 'Suri', 'Suri, a woman in her thirties with grey hair', /shy girl with curly red hair, a green coat and yellow boots/, /thirties|grey hair/],
  'menino em português': ['Um menino de 9 anos chamado Beto acha um mapa na praia.', 'Beto', 'Beto, a man in his thirties with a beard', /menino de 9 anos/, /thirties|beard/],
  'menina em espanhol, idade por extenso': ['Una niña llamada Inés, de ocho años, abre la puerta.', 'Inés', 'Inés, a woman in her thirties', /niña de ocho años/, /thirties/],
  // inéditos que têm de mudar
  'é um': ['Kofi is a 16-year-old boy with braided hair and a blue hoodie. He runs to the pier.', 'Kofi', 'Kofi, a man in his forties', /16-year-old boy with braided hair and a blue hoodie/, /forties/],
  'idade colada': ['Ten-year-old Pavel hides a letter under the floor.', 'Pavel', 'Pavel, a man in his thirties', /10-year-old/, /thirties/],
  'idade entre vírgulas': ['Yuki, 12, finds a silver bell in the snow.', 'Yuki', 'Yuki, a woman in her late sixties', /12-year-old/, /sixties/],
  'velha virou moça': ['An elderly woman named Odile with short white hair and a purple shawl coat waits at the pier.', 'Odile', 'Odile, a girl about nine years old', /elderly woman with short white hair/, /nine years old/],
  'aposto depois da letra 600': [`${ENCHE}\nMarek, a tall bearded fisherman with a yellow raincoat, opens the gate.`, 'Marek', 'Marek, a boy about nine years old in a red cap', /tall bearded fisherman with a yellow raincoat/, /nine|red cap/],
}
// inéditos que NÃO podem mudar, byte a byte
const IGUAL = {
  'ninguém descrito': ['Lena finds a key and opens the gate.', 'Lena', 'Lena, a woman in her thirties'],
  'duas descrições': ['A tall bearded man named Omar waits. Omar is a short man with red hair.', 'Omar', 'Omar, a man'],
  'duas idades': ['Ten-year-old Ravi runs. Ravi, 14, stops.', 'Ravi', 'Ravi, a boy'],
  'contagem não é idade': ['Come on, Tilda, 3, 2, 1, jump!', 'Tilda', 'Tilda, a woman in her thirties'],
  'a descrição é de outra pessoa': ['Ivo meets a 9-year-old boy named Petr with red hair.', 'Ivo', 'Ivo, a man in his forties'],
  'já está na ficha': ['A 10-year-old boy named Nilo runs.', 'Nilo', 'Nilo, exactly as the author wrote: "10-year-old boy"'],
  'papel sem nome': ['A 10-year-old boy named Nilo runs.', 'the boy', 'the boy, a boy with a cap'],
  'não acrescenta nada': ['A small boy named Nilo runs.', 'Nilo', 'Nilo, a boy about nine years old with a red cap'],
}
const CASAL = 'Create a 15-second 3D cartoon. A lovely grey female owl with round glasses, a red scarf and big green eyes wakes up beside her sleeping husband, a brown spotted owl with yellow eyes and a long blue cape. It is Monday morning. She looks at him, smiles and kisses his forehead. He snores.'
const ROTEIRO = 'HOOK: [Pexels: sunrise over forest] Morning light touches the forest.\n\nMICRO REWARD 1: [Pexels: woman smiling in bed] She smiles, kisses his forehead gently.\n\nMICRO REWARD 2: [Pexels: man cuddling pillow] He snores softly.\n\nPAYOFF: [Pexels: couple by window] They greet the day.'
const SEM_ESPECIE = { // [pedido, roteiro]: nada muda
  'gente e bicho': ['A black cat waits for a woman.', 'A: [Pexels: woman in bed] She smiles.'], 'gente com nome e bicho': ['Emma feeds a black cat by the window. She smiles.', 'A: [Pexels: woman by window] She smiles.'],
  'o cliente pôs gente na marcação': ['A tiny orange fox with a blue scarf looks for her home.', 'A: [Pexels: The same blonde woman stops] She waited.'],
  'marcação com roupa de gente': ['A tiny orange fox looks for her home.', 'A: [Pexels: woman in a red coat] She waited.'],
  'nome desconhecido e bicho': ['Zorin feeds a black cat by the window.', 'A: [Pexels: man by window] He smiles.'],
  'dois bichos sem saber quem é quem': ['A black cat sleeps. A white cat jumps.', ROTEIRO], 'três bichos': ['A black cat, a red fox and a grey owl share a bed.', ROTEIRO],
  'a voz fala de gente': [CASAL, ROTEIRO.replace('He snores softly.', 'The man snores softly.')], 'roteiro do próprio cliente': [ROTEIRO, ROTEIRO], 'sem bicho': ['Two robots of light.', ROTEIRO],
}
function prova(troca) {
  const L = carrega(troca), M = L(MOD), estilo = L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('photoreal story'), menor = L('lib/cinematic/referenciaUnica2411.ts').textoDizMenor2511
  // no FIM da linha: ficha, trava de estilo e época, moldura, elenco, corte de 512
  const acao = 'walks slowly along the empty platform while the last train of the night leaves, holding a small brass key.'
  const motor = (f, pedido) => {
    const g = L('lib/cinematic/elencoTrava.ts').travarEstiloDaFicha(f, estilo, pedido), visual = `${f.nome} ${acao}`
    const p = L('lib/cinematic/visualPromptPolicy.ts').buildClassicVisualPrompt(visual, { mode: 'character_story', style: estilo, aspect: '9:16', character: g.canonica })
    const q = L('lib/cinematic/personagemAjuste.ts').ajustarPromptsDoElenco({ prompts: [p], visuals: [visual], falas: [`${f.nome} walks.`], elenco: [g] }).prompts[0]
    return L('lib/cinematic/cenaKling4.ts').promptDaCenaKling4(q, estilo, 0)
  }
  for (const [caso, [pedido, nome, nossa, quero, naoQuero]] of Object.entries(MUDA)) {
    const antes = ficha(nome, nossa), copia = JSON.stringify(antes), r = M.elencoComDescricaoDoCliente2512(pedido.slice(0, 600), [antes], pedido)
    assert.equal(r.trocas.length, 1, caso); assert.equal(JSON.stringify(antes), copia); assert.equal(r.elenco[0].origem, 'autor')
    const texto = motor(r.elenco[0], pedido); assert.match(texto, quero, caso + ': ' + texto); assert.doesNotMatch(texto, naoQuero, caso + ': ' + texto)
    assert.ok(texto.length <= 512 && texto.includes(acao.slice(0, 60)), caso); if (menor(r.elenco[0].canonica)) assert.ok(menor(texto), 'a idade de menor se perdeu: ' + caso)
    assert.equal(M.elencoComDescricaoDoCliente2512(pedido, r.elenco, pedido).trocas.length, 0, 'repetir mudou: ' + caso)
  }
  for (const [caso, [pedido, nome, nossa]] of Object.entries(IGUAL)) { const f = ficha(nome, nossa), r = M.elencoComDescricaoDoCliente2512(pedido, [f], pedido); assert.deepEqual(JSON.parse(JSON.stringify(r)), { elenco: [f], trocas: [] }, caso) }
  // o corte da tela: sem o pedido inteiro a descrição não aparece, e com ele só a APARÊNCIA muda
  assert.equal(M.elencoComDescricaoDoCliente2512(MUDA['aposto depois da letra 600'][0].slice(0, 600), [ficha('Marek', 'Marek, a boy')], null).trocas.length, 0)
  // a espécie: a marcação volta a ser bicho, a fala não muda uma letra, e a trava de romance sai pela regra dela mesma
  const e = M.roteiroComEspecie2512(ROTEIRO, CASAL), fala = (t) => t.replace(/\[[^\]]*\]/g, '[]')
  assert.equal(fala(e.roteiro), fala(ROTEIRO)); assert.doesNotMatch(e.roteiro, /woman|\bman\b|couple/); assert.match(e.roteiro, /grey female owl smiling in bed/); assert.match(e.roteiro, /brown spotted owl cuddling/)
  const romance = L('lib/cinematic/romanceGuard.ts').decidirRomanceAdulto; assert.equal(romance(ROTEIRO).ativo, true); assert.equal(romance(e.roteiro).ativo, false)
  const plano = M.comEspecie2512("A close-up of a woman smiling as she leans down to kiss a man's forehead.", e.bichos, true)
  assert.equal(plano, "A close-up of a grey female owl smiling as she leans down to kiss a brown spotted owl's forehead. The brown spotted owl: brown spotted owl with yellow eyes and a long blue cape.")
  assert.equal(M.comEspecie2512('A man cuddles a pillow.', e.bichos, true), 'A brown spotted owl with yellow eyes and a long blue cape cuddles a pillow.'.replace(/^A/, 'a'))
  for (const c of ['papel antes da idade', 'frase corrida', 'menino em português', 'menina em espanhol, idade por extenso', 'é um', 'idade colada', 'idade entre vírgulas']) assert.ok(menor(M.elencoComDescricaoDoCliente2512(MUDA[c][0], [ficha(MUDA[c][1], MUDA[c][2])], MUDA[c][0]).elenco[0].canonica), 'menor não reconhecido: ' + c)
  assert.equal(M.comEspecie2512('A slow pan over a forest.', e.bichos, true), 'A slow pan over a forest.')
  const bicho = M.elencoComBichos2512([ficha('the grey female owl', 'the grey female owl, a owl with natural colours', { nucleo: 'owl', tipo: 'animal' })], e.bichos).elenco[0], final = motor(bicho, CASAL)
  assert.match(final, /lovely grey female owl with round glasses, a red scarf and big green eyes/); assert.doesNotMatch(final, /\b(?:woman|man)\b/)
  const so = M.roteiroComEspecie2512('A: [Pexels: person walking in snow] Snow falls.', 'A tiny orange fox with a blue scarf looks for her home.'); assert.match(so.roteiro, /orange fox walking in snow/)
  for (const [caso, [pedido, roteiro]] of Object.entries(SEM_ESPECIE)) assert.deepEqual({ ...M.roteiroComEspecie2512(roteiro, pedido) }, { roteiro, bichos: null }, caso)
  // texto hostil não trava
  for (const x of ['a '.repeat(2000), 'Nilo '.repeat(800), 'Nilo, '.repeat(600), `a ${'big '.repeat(1000)}cat`, '['.repeat(4000), `Nilo — ${'de '.repeat(1200)}`, `a boy named Nilo with ${'red '.repeat(900)}`, `A cat with ${'red, '.repeat(900)}`]) { const t0 = performance.now(); M.elencoComDescricaoDoCliente2512(x, [ficha('Nilo', 'Nilo, a man')], x); M.bichosDoPedido2512(x); assert.ok(performance.now() - t0 < 200, `lento: ${Math.round(performance.now() - t0)} ms em ${x.slice(0, 20)}`) }
}
prova()
const contra = [
  [MOD, "ModoDescricaoDoCliente2512 = 'public'", "ModoDescricaoDoCliente2512 = 'off'"],
  [MOD, '...papelAntesDaIdade(pedido, f.nome), ', ''],
  [MOD, '...fraseCorrida(pedido, f, outros)', ''],
  [MOD, 'if (idades.length > 1) return null', ''],
  [MOD, 'if (unicas.length > 1 || ', 'if ('],
  [MOD, "(typeof inteiro === 'string' && inteiro) || ", ''],
  [MOD, 'if (!contradiz(f.canonica, d) && !TRACO_2512.test(d)) return { ...f }', ''],
  [MOD, 'GENTE_NO_PEDIDO.test(t) || temNome(t)', 'GENTE_NO_PEDIDO.test(t)'],
  [MOD, 'GENTE_NO_PEDIDO.test(t) || temNome(t)', 'temNome(t)'],
  [MOD, 'if (GENTE_NO_PEDIDO.test(fala)) return igual', ''],
  [MOD, '.test(m) || TRACO_2512.test(m)', '.test(m)'],
  [MOD, '|| /(?<!\\p{L})(?:blond\\p{L}*|brunette|redhead|same)(?!\\p{L})/iu.test(m)', ''],
  [MOD, 'a.femea === null || a.femea === b.femea || ', ''],
  [MOD, '...idadesColadas(pedido, f.nome), ', ''],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80) + ' → ' + c[2].slice(0, 60)) }
const rota = fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8').replace(/\r\n/g, '\n')
const pos = (t) => { assert.equal(rota.split(t).length, 2, 'rota: ' + t.slice(0, 90)); return rota.indexOf(t) }
assert.ok(pos('roteiroComEspecie2512(prompt, pedidoTodo2512 ?? body.original_idea)') < pos('const romanceAdulto = decidirRomanceAdulto(prompt)'), 'a espécie volta antes da trava de romance')
assert.ok(pos('const dele2512 = elencoComDescricaoDoCliente2512(') > pos('const fichaLiteral = !qualidadeHerdada'), 'a descrição vence a frase literal do nosso roteiro'); assert.ok(pos('const dele2512 = elencoComDescricaoDoCliente2512(') < pos('const travaEstiloDoPedido ='))
pos('const dele15 = elencoComDescricaoDoCliente2512('); pos('comEspecie2512(s.aiPrompt, especie2512.bichos, true)')
console.log(`ok: descrição do cliente (${Object.keys(MUDA).length} mudam + casal de bichos, ${Object.keys(IGUAL).length + Object.keys(SEM_ESPECIE).length} iguais, ${contra.length}/${contra.length} contraprovas reprovadas)`)

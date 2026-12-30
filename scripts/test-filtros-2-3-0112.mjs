// KINEO-FILTROS-2-3-0112 — guardião dos Filtros 2 e 3 (ordem do dono na Mesa do Gemini, 01/12 22:47). Sem rede, sem banco, sem fal, sem render.
// Executa os módulos REAIS (loader offline) e confere onde a rota, o compose e as telas os ligam. Cada mutante muda UMA fonte e precisa deixar ao
// menos uma verificação vermelha: é a prova de que o guardião morde.
//   (a) o pedido FALADO ao Gemini: referência em linguagem natural (nenhum <IMAGE_REF_n>) e a fala sem aspas;
//   (b) filme de bicho sem gente no pedido: nenhum humano inventado no elenco do 15 s e "Natural animal anatomy, no human limbs, no human characters."
//       nos planos; cena conceitual (mockup, concept render) sem elenco = sem gente; pedido com gente = nada muda;
//   (c) o gênero do narrador pedido ("male narrator", "narradora") escolhe a voz, assinado no claim e lido pelo compose, pelo TTS e pelo aquecimento;
//   (d) lista pedida ("3 rules") sai inteira (o escritor refaz uma vez; senão o caminho de antes) e close de relógio/placa/documento sem marca nem letra;
//   (F3) uma oferta por vez no /pricing: relógios, cartão de resgate, aviso de saída e modal; a Black Friday some em BF2026_ENDS_AT.
// Rodar: node scripts/test-filtros-2-3-0112.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const raiz = process.cwd()
const lf = (rel) => fs.readFileSync(path.join(raiz, rel), 'utf8').replace(/\r\n/g, '\n')
const F = {
  fala: 'lib/cinematic/falaDosPersonagens2511.ts',
  elenco: 'lib/cinematic/elencoCanonico0112.ts',
  rota: 'app/api/generate-video-cinematic/route.ts',
  genero: 'lib/narration/generoDoNarrador0112.ts',
  nicho: 'lib/narration/niche-mapping.ts',
  composeLib: 'lib/compose.ts',
  compose: 'app/api/compose/route.ts',
  clique: 'lib/audioNoCliqueServer.ts',
  lista: 'lib/meta95/listaPedida0112.ts',
  ideia: 'lib/meta95/ideiaNoEscritor.ts',
  close: 'lib/cinematic/closeSemMarca0112.ts',
  f2: 'lib/growth/funil2Pricing0112.ts',
  pricing: 'app/pricing/PricingClient.tsx',
  hook: 'components/pricing/AnnualOfferCountdown.tsx',
  saida: 'components/ExitIntentOffer.tsx',
  resgate: 'components/Offer290RescueCard.tsx',
  modal: 'components/WelcomeOfferModal.tsx',
  bf: 'components/BlackFridayBanner.tsx',
  popup: 'lib/growth/popupDaVisita0112.ts',
  prewarm: 'app/api/prewarm-voiceover/route.ts',
  ugc: 'components/ugc/UgcPages.tsx',
}
const igual = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m)
const FIX = JSON.parse(fs.readFileSync(path.join(raiz, 'scripts/test-support/gemini-499143ac.json'), 'utf8'))

function mundo(mutar = {}) {
  const norm = (rel) => String(rel).replace(/\\/g, '/').replace(/^.*?(?=(?:lib|app|components)\/)/, '')
  const load = createOfflineLoader({ env: { OPENAI_API_KEY: 'k' }, source: (rel, src) => { const r = norm(rel); return mutar[r] ? mutar[r](src.replace(/\r\n/g, '\n')) : src } })
  const fonte = (rel) => (mutar[rel] ? mutar[rel](lf(rel)) : lf(rel))
  return { load: (rel) => load('@/' + rel), fonte }
}

const ROTEIRO = (itens) => [
  'HOOK (0-2s): [Pexels: ghost ship fog ocean] Three rules kept every sailor alive on a ghost ship.',
  '',
  `MICRO REWARD 1: [Pexels: old sailing ship deck] ${itens[0]} In 1872, the Mary Celeste was found drifting near the Azores, sails half set, cargo intact.`,
  '',
  `MICRO REWARD 2: [Pexels: old captain logbook] ${itens[1]} The last log entry was written nine days earlier, and the lifeboat was gone.`,
  '',
  `MICRO REWARD 3: [Pexels: wooden barrels cargo hold] ${itens[2]} Nine of the 1,701 barrels of alcohol on board were empty — red oak, not white.`,
  '',
  'ESCALATION: [Pexels: stormy sea night] Ten people vanished from a seaworthy ship, with six months of food still in the galley.',
  '',
  'RHYTHM: [Pexels: waves crashing hull] No storm. No blood. No bodies.',
  '',
  'PAYOFF: [Pexels: ship sailing away horizon] The leading theory... alcohol fumes from the leaking red oak barrels sparked a panicked evacuation, and the lifeboat drifted away forever — the ship sailed on without them.',
  'Follow for the next mystery.',
].join('\n')
const COMPLETO = ROTEIRO(['Rule one: never leave the ship.', 'Rule two: always log the weather.', 'Rule three: count the barrels.'])
const INCOMPLETO = ROTEIRO(['Never leave the ship.', 'Always log the weather.', 'Count the barrels.'])
const respOk = (script) => ({ status: 200, json: { script, alreadyStructured: false, words: 0, minWords: 0, family: 'classic' } })
function escritor(respostas) {
  const chamadas = []
  const f = async (corpo) => { chamadas.push(corpo); return respOk(respostas[Math.min(chamadas.length - 1, respostas.length - 1)]) }
  f.chamadas = chamadas
  return f
}

async function verificar({ load, fonte }) {
  // ── (a) o pedido falado ao Gemini ─────────────────────────────────────────────────────────────────────────────
  const fala = load(F.fala)
  const lidas = fala.lerFalas2511(['Elias: The storm is coming tonight.', 'Mara: "I hear a boat calling."', 'Elias: Then we give them light.', 'Elias: They made it home.'], [['Elias Ward', 'Elias'], ['Mara Quinn', 'Mara']], 4)
  const VOZES = ["speaks in a clear, natural older man's voice", "speaks in a clear, natural young woman's voice"]
  for (const opcoes of [{}, { semAspas: false }, { semAspas: true }]) {
    const g = fala.geminiFaladoDoKling4(FIX.kling4_input, ['Elias Ward', 'Mara Quinn'], lidas.falas, VOZES, opcoes)
    assert('entrada' in g, '(a) o pedido falado nasce')
    const p = g.entrada.prompt
    assert(!/IMAGE_REF/.test(p), `(a) nenhum <IMAGE_REF_n> no pedido falado (${JSON.stringify(opcoes)})`)
    assert(!/says: "/.test(p) && !/["“”]/.test(p.split('\n').slice(1).map((l) => l.replace(/^.*?says: /, '')).join(' ').replace(/exactly as the author wrote: "[^"]*"/g, '')), `(a) a fala vai sem aspas (${JSON.stringify(opcoes)})`)
    assert(p.includes(' Elias Ward says: The storm is coming tonight.') && p.includes(' Mara Quinn says: I hear a boat calling.'), '(a) "X says: texto"')
    assert(p.includes('REFERENCES: The first reference image shows Elias Ward and the second reference image shows Mara Quinn; each keeps the same look and the same voice'), '(a) o cabeçalho diz qual imagem é quem, em linguagem natural')
    assert(p.includes('the person in the first reference image') && p.includes('the person in the second reference image'), '(a) @Image1/@Image2 viram "the person in the first/second reference image"')
    assert(!p.includes('Mouth closed, no speaking'), '(a) a cauda da boca sai do pedido falado')
  }
  assert.equal(fala.FALA_SEM_ASPAS_3011, 'all', '(a) a chave das aspas vale para todo cliente')

  // ── (b) bicho e cena conceitual sem gente (volta 2: as sondas do revisor independente, 02/12) ────────────────────
  const el = load(F.elenco)
  const cao = { nome: 'Max', nucleo: 'Max', tipo: 'animal', canonica: 'Max, a small brown dog', origem: 'autor', protagonista: true, genero: null }
  // a gente lida do PEDIDO pela leitura determinística (não pelos visuais): é pedido, nunca "inventada"
  const lucy = { nome: 'Lucy', nucleo: 'Lucy', tipo: 'humano', canonica: 'Lucy, a girl of about nine', origem: 'deterministica', protagonista: false, genero: 'woman' }
  const doVisual = { nome: 'the farmer', nucleo: 'farmer', tipo: 'humano', canonica: 'the farmer, a man in his fifties', origem: 'deterministica', protagonista: false, genero: 'man' }
  // volta 3: a TRAVA é o leitor semântico do elenco — só vale quando ele RODOU e não leu gente (LEU = a leitura com só bicho)
  const LEU = { elenco: { protagonist: { kind: 'animal' }, supporting: [{ kind: 'animal' }, { kind: 'object' }] }, status: 'ok' }
  const SO_BICHO = ['A story about Max the dog who wags his tail and finds his way home. He is brave.', 'A fox and a rabbit become friends in the snowy forest.',
    'Max the dog chases the ball in the park', 'a dog named Rex learns to swim', 'Luna, a tiny kitten, explores the garden', 'Three penguins slide on the ice in Antarctica',
    'A dog story told by a male narrator.', 'A familiar dog barks', 'a dog watching a tutorial']
  for (const t of SO_BICHO) assert.equal(el.pedidoSoDeBichos(t, [], { leitura: LEU }), true, `(b) só bicho: "${t}"`)
  // volta 3: o `\p{L}` sem escape no template literal ("inteligente" casava "gente", "abandonado" casava "dono", "familiar", "tutorial"): com o bicho no elenco
  for (const t of ['um cachorro abandonado', 'um gato inteligente', 'A familiar dog barks', 'a dog watching a tutorial'])
    assert.equal(el.pedidoSoDeBichos(t, [{ ...cao, nome: 'o cachorro', nucleo: 'cachorro' }], { leitura: LEU }), true, `(b) volta 3, bicho no elenco: "${t}"`)
  for (const leitura of [undefined, null, { elenco: null, status: 'timeout' }, { elenco: null, status: 'falhou' }])
    assert.equal(el.pedidoSoDeBichos('a dog named Rex learns to swim', [], { leitura }), false, `(b) sem leitor do elenco (ou prazo estourado): o filtro não age (${JSON.stringify(leitura)})`)
  for (const kind of ['human', 'creature', undefined])
    assert.equal(el.pedidoSoDeBichos('A cat flies at night over the village', [], { leitura: { elenco: { protagonist: { kind: 'animal' }, supporting: [{ kind }] } } }), false, `(b) o leitor leu um ${kind}: não age`)
  assert.equal(el.pedidoSoDeBichos('A cat flies at night', [], { leitura: { elenco: { protagonist: { kind: 'human' }, supporting: [] } } }), false, '(b) protagonista humano no leitor: não age')
  // volta 3: a gente que o elencoDoRoteiro não vê; mesmo que o leitor tivesse falhado em ler, a lista maior barra
  for (const t of ['A cat and a witch fly at night over the village', 'a samurai and his horse', 'a jockey and the horse', 'a hiker meets a bear', 'a swimmer and a dolphin',
    'a gladiator faces a lion', 'a ninja cat and a ninja', 'an elderly couple feeds the ducks', 'santa and his reindeer', 'campers see a bear', 'a cyclist and a dog'])
    assert.equal(el.pedidoSoDeBichos(t, [], { leitura: LEU }), false, `(b) tem gente (lista maior): "${t}"`)
  assert.equal(el.pedidoSoDeBichos('Max chases the ball', [cao], { leitura: LEU }), true, '(b) o nome do bicho do elenco não é gente')
  const GENTE = ['a dog and his friends at the beach', 'a puppy and the mailman', 'a dog and the vet', 'a dog rescued by firefighters', 'a dog waiting for his human',
    'a dog and his master', 'my dog and me', 'a dog and her best friend Sarah', 'Max the dog and Lucy play in the park', 'a girl and her dog', 'the fox and the hunter',
    'a cat meets a stranger', 'a dog and a kid', 'a cat and a baby', 'a horse and its rider', 'a cat and the old fisherman', 'my dog and me at the beach', 'a dog and a teenager',
    'a lion and the explorers', 'a cowboy and his horse', 'a knight rides a dragon', 'a dog meets a police officer', 'shark attack on surfers', 'the dog and the mailman',
    'a dog and Grandpa Joe', 'um cachorro e seu dono', 'a dog and his owner', 'a dog with a child', 'a fox and a farmer', 'cat and the chef', 'a cat and a pirate',
    'a dog with a princess', 'a pig and a king', 'a cat and the doctor', 'a dog and a student', 'a dog and his boy', 'Uma menina e seu cachorro brincam no parque.']
  for (const t of GENTE) assert.equal(el.pedidoSoDeBichos(t, [], { leitura: LEU }), false, `(b) tem gente: "${t}"`)
  for (const t of ['Tiger Woods comeback story', 'bear market crash explained', 'The Wolf of Wall Street true story', 'bull run of 2021 explained', 'friends at the beach', 'Kevin the banana'])
    assert.equal(el.pedidoSoDeBichos(t, [], { leitura: LEU }), false, `(b) não é bicho: "${t}"`)
  assert.equal(el.pedidoSoDeBichos('A story about Max the dog.', [cao], { estrela: true, leitura: LEU }), false, '(b) com Estrela (foto do cliente) não')
  for (const origem of ['autor', 'deterministica', 'modelo']) assert.equal(el.pedidoSoDeBichos('a dog in the park', [cao, { ...lucy, origem }], { leitura: LEU }), false, `(b) humano no elenco do pedido (${origem}) barra`)
  assert.equal(el.pedidoSoDeBichos('A city skyline at night.', [], { leitura: LEU }), false, '(b) sem bicho = não')
  const sem = el.semGenteInventada0112([{ ...doVisual, protagonista: true }, { ...cao, protagonista: false }], [cao])
  assert.equal(sem.length, 1, '(b) a gente que os VISUAIS puseram sai do elenco do 15 s')
  assert.equal(sem[0].nome, 'Max'); assert.equal(sem[0].protagonista, true, '(b) o bicho vira o protagonista')
  const comLucy = [cao, lucy]
  igual(el.semGenteInventada0112(comLucy, [cao, lucy]), comLucy, '(b) a Lucy lida do pedido (determinística) fica: nunca é "inventada"')
  const plano = 'The main person, if one is shown in this shot, is Spanish, with the natural features of Spanish people. Max runs across the field. Mouth closed, no speaking.'
  const pb = el.planoSoDeBichos(plano)
  assert(pb.startsWith('Natural animal anatomy, no human limbs, no human characters. '), '(b) a frase do bicho na frente do plano')
  assert(!pb.includes('The main person'), '(b) a frase de origem de pessoa (a gente padrão) sai')
  assert(!pb.includes(el.FRASE_SEM_GENTE_0112) && !pb.includes('no faces'), '(b) sem a marca "no faces": bicho tem cara')
  assert.equal(el.planoSoDeBichos(pb), pb, '(b) idempotente')
  // o teto do Kling 4 grátis (512): sai PRIMEIRO a frase nova; a ação e a cauda da boca ficam inteiras
  const acao = 'Max the dog runs across the wet field and leaps over a fallen log while rain falls. '.repeat(5).trim() + ' The rain keeps falling on the quiet green hills. Mouth closed, no speaking.'
  assert(Array.from(acao).length <= 512 && Array.from(`${el.FRASE_SO_BICHOS_0112} ${acao}`).length > 512, '(b) o caso de teto é real')
  assert.equal(el.planoSoDeBichos(acao, 512), acao, '(b) no teto, o plano fica inteiro (sem cortar a ação nem a cauda)')
  const curto = 'Max runs. Mouth closed, no speaking.'
  assert.equal(el.planoSoDeBichos(curto, 512), `${el.FRASE_SO_BICHOS_0112} ${curto}`, '(b) com espaço, a frase entra e a cauda segue no fim')
  const comOrigemNoTeto = 'The main person, if one is shown in this shot, is Spanish, with the natural features of Spanish people. ' + acao.slice(0, 400) + ' Mouth closed, no speaking.'
  const r512 = el.planoSoDeBichos(comOrigemNoTeto, 512)
  assert(Array.from(r512).length <= 512 && r512.endsWith(' Mouth closed, no speaking.') && !r512.includes('The main person'), '(b) no teto: nunca corta no meio, a cauda fica e a origem de pessoa sai')
  assert.equal(el.planoComElencoCanonico('Max runs.', { soBichos: true }), 'Natural animal anatomy, no human limbs, no human characters. Max runs.', '(b) a passada final aceita soBichos')
  assert(!el.planoSoDeBichos('Max runs.  The main person, if one is shown in this shot, is Spanish.  The fox waits.').includes('  '), '(b) volta 3: sem espaço duplo onde a origem saiu')
  // volta 3: o corte dos 512 do Kling 4 trabalha no plano SEM a frase; a ação inteira fica e a frase só volta se couber
  const ACAO_K4 = 'A red fox and a grey rabbit stand on a snowy hill at dusk, ears up, snow falling softly around them. The fox steps closer, sniffing the cold air, and the rabbit does not run away. ' +
    'Pine trees sway behind them while the last orange light fades over the valley and the wind picks up. Both animals freezing as a gust of wind rattles the old weathervane overhead.'
  const corte = (p) => { const fs2 = p.split(/(?<=\.)\s+/); let out = ''; for (const f of fs2) { if (Array.from(`${out} ${f}`.trim()).length > 400) break; out = `${out} ${f}`.trim() } return out }
  assert(corte(`${el.FRASE_SO_BICHOS_0112} ${ACAO_K4}`).length < Array.from(ACAO_K4).length && !corte(`${el.FRASE_SO_BICHOS_0112} ${ACAO_K4}`).includes('weathervane'), '(b) o caso do revisor é real: com a frase ANTES do corte, a ação some')
  const k4bicho = el.planoKling4SoDeBichos0112(el.planoSoDeBichos(ACAO_K4), corte, 512)
  assert(k4bicho.includes('Both animals freezing as a gust of wind rattles the old weathervane overhead.'), '(b) volta 3: a ação do plano sobrevive ao corte do Kling 4')
  assert(Array.from(k4bicho).length <= 512 && !k4bicho.includes('  '), '(b) e o plano cabe no teto, sem espaço duplo')
  assert.equal(el.semFraseSoDeBichos0112(el.planoSoDeBichos(ACAO_K4)), ACAO_K4, '(b) tirar a frase devolve o plano de antes')
  assert.equal(el.semFraseSoDeBichos0112(ACAO_K4), ACAO_K4, '(b) sem a frase: o mesmo texto')
  assert.equal(el.pedidoSemGente('A concept animation of how a black hole bends light.', []), true, '(b) animação conceitual sem elenco = sem gente')
  assert.equal(el.pedidoSemGente('A product mockup of a coffee cup on a desk.', []), true, '(b) mockup = maquete')
  assert.equal(el.pedidoSemGente('A concept render of a family living in a smart house.', []), false, '(b) conceitual COM gente escrita = não')
  assert.equal(el.pedidoSemGente('An isometric city at sunset.', []), false, '(b) isometric sozinho segue fora')
  const rota = fonte(F.rota)
  assert(rota.includes("const soBichos0112 = typeof pedidoSoDeBichos === 'function'") && rota.includes('elencoFilme15.elenco = semGenteInventada0112(elencoFilme15.elenco, personagemElenco.elenco)'), '(b) a rota tira só a gente dos visuais (o elenco do pedido fica)')
  assert(rota.indexOf('const soBichos0112') < rota.indexOf('const elencoDoAjuste = elencoFilme15'), '(b) antes do elenco do ajuste')
  assert(rota.includes('if (soBichos0112 && !semGente0112) { for (let i = 0; i < classicScenePrompts.length; i++) { try { classicScenePrompts[i] = planoSoDeBichos(classicScenePrompts[i]) }'), '(b) os planos clássicos levam a frase')
  assert(rota.includes('const tetoAnimal0112 = editorCartoon15Ativo ? TETO_COM_A_FRASE_3011 : KLING4_PROMPT_MAX'), '(b) só o Cartoon protegido reserva espaço para a referência')
  assert(rota.includes('if (soBichos0112 && !semGente0112) for (let i = 0; i < kling4Prompts.length; i++) { try { kling4Prompts[i] = planoSoDeBichos(kling4Prompts[i], tetoAnimal0112) }'), '(b) os planos do Kling 4 também, no teto')
  assert(rota.includes('{ estrela: estrelaAtiva || !!estrelaFicha, leitura: pedidoSemantico'), '(b) volta 3: a rota passa o leitor do elenco')
  assert(rota.indexOf('const pedidoSemantico = ') > 0 && rota.indexOf('const pedidoSemantico = ') < rota.indexOf('const soBichos0112'), '(b) o leitor já rodou quando a rota decide')
  const refazK4 = 'kling4Prompts[i] = promptDaCenaKling4(semFraseSoDeBichos0112(classicScenePrompts[i]), styleAnchor, i, !!kling4TrialCandidate, { contaDaCasa: contaDaCasaExata2511(user.email) })'
  const iK4Gratis = rota.indexOf('if (kling4TrialCandidate) for (let i = 0; i < kling4Prompts.length; i++) kling4Prompts[i] = promptDaCenaKling4(classicScenePrompts[i], styleAnchor, i, true, { contaDaCasa: contaDaCasaExata2511(user.email) })')
  assert(iK4Gratis > 0 && rota.indexOf(refazK4) > iK4Gratis && rota.indexOf(refazK4) < rota.indexOf('kling4Prompts[i] = planoSoDeBichos(kling4Prompts[i], tetoAnimal0112)'), '(b) volta 3: o Kling 4 refaz o corte SEM a frase, depois dos cortes de sempre e antes da frase no teto')
  assert(rota.includes('kling4[i] = planoSoDeBichos(promptDaCenaKling4(semFraseSoDeBichos0112(ps[i]), styleAnchor, i, true, { contaDaCasa: contaDaCasaExata2511(user.email) }), tetoAnimal0112)'), '(b) o ensaio segue a rota')
  assert(rota.includes('void writeServerEvent({ name: EVENTO_SO_BICHOS_0112, userId: user.id,') && /name: EVENTO_SO_BICHOS_0112[^\n]*metadata: \{ generation_id: generationId, engine: body\.engine, planos: classicScenePrompts\.length, com_frase: [^\n]*gente_removida: /.test(rota), '(b) volta 3: o evento grava (só contagens)')

  // ── (c) o gênero do narrador (volta 2: só pedido explícito) ─────────────────────────────────────────────────────
  const gen = load(F.genero)
  for (const [t, g] of [['A mystery film with a male narrator', 'male'], ['narrated by a woman', 'female'], ['quero voz masculina', 'male'], ['narrador homem, tom grave', 'male'],
    ['Female narrator, warm tone', 'female'], ['com narradora', 'female'], ['voz femenina por favor', 'female'], ['female voiceover please', 'female'], ['the narradora of the tale', null],
    ["A woman's voice whispers from the fog", null], ['a male host interviews a dog', null], ['A male voice calls out in the dark', null], ['uma voz feminina sussurra na névoa', null],
    ['O narrador conta a história', null], ['A mystery about a ship', null], ['male narrator and female narrator', null], [null, null],
    // volta 3: personagem da história não conta; só instrução de produção
    ['A locutora da rádio desaparece misteriosamente', null], ['A história de uma narradora que perdeu a voz', null], ['The female narrator of the novel is unreliable', null],
    ['Ouviu-se voz feminina no corredor', null], ['A robot with a male voice greets the hero', null], ['narradora', 'female'],
    ['The lighthouse keeper vanished in 1900. Narrated by a woman.', 'female'], ['A ghost story with a female narrator voice', 'female'], ['The fall of Rome. Use a male voice.', 'male'],
    ['Voz: masculina. A queda de Roma.', 'male'], ['A queda de Roma, com narração feminina', 'female'], ['The fall of Rome.\nNarrator: female', 'female'], ['Why the Titanic sank (male narrator)', 'male'],
    ['A história do farol. Narradora.', 'female'], ['La caída de Roma, con voz femenina', 'female']]) {
    assert.equal(gen.generoDoNarradorPedido(t), g, `(c) gênero de "${t}"`)
  }
  const nicho = load(F.nicho)
  const misterio = 'The haunted lighthouse mystery: nobody knows what happened that night. A dark secret.'
  const base = nicho.selectPersonaForScript(misterio, 'mystery', 'cinematic', 'en')
  assert.equal(gen.GENERO_DA_VOZ_0112[base.voice], 'male', '(c) a base do mistério é voz de homem (onyx)')
  const fem = nicho.selectPersonaForScript(misterio, 'mystery', 'cinematic', 'en', 'female')
  assert.equal(gen.GENERO_DA_VOZ_0112[fem.voice], 'female', '(c) "narradora" no mistério = voz de mulher')
  assert.equal(fem.id, base.id, '(c) só a voz muda (a persona e o ritmo ficam)')
  assert.equal(fem.defaultSpeed, base.defaultSpeed)
  assert.equal(nicho.selectPersonaForScript(misterio, 'mystery', 'cinematic', 'en', 'male'), base, '(c) já do gênero pedido = a mesma persona')
  igual(nicho.selectPersonaForScript(misterio, 'mystery', 'cinematic', 'en', null), base, '(c) sem pedido = o de sempre')
  const kids = nicho.selectPersonaForScript('A bunny story', 'kids_story', 'cinematic', 'pt', 'male')
  assert.equal(gen.GENERO_DA_VOZ_0112[kids.voice], 'male', '(c) o desenho infantil (nova) com "voz masculina" = voz de homem')
  assert.equal(gen.vozComGenero('alloy', 'male'), 'onyx', '(c) a neutra não serve como do gênero')
  // volta 3: com a ElevenLabs ligada, "male" caía na Rachel (a persona com voz OpenAI de homem e ElevenLabs de mulher)
  const fableRachel = { id: 'x', voice: 'fable', elevenVoiceId: '21m00Tcm4TlvDq8ikWAM' }
  assert.equal(gen.GENERO_DA_VOZ_ELEVEN_0112[gen.personaComGenero(fableRachel, 'male').elevenVoiceId], 'male', '(c) volta 3: "male" com ElevenLabs = voz ElevenLabs de homem')
  assert.equal(gen.personaComGenero(fableRachel, 'male').voice, 'fable', '(c) a voz OpenAI já do gênero fica')
  assert.equal(gen.GENERO_DA_VOZ_ELEVEN_0112[gen.personaComGenero({ voice: 'onyx', elevenVoiceId: 'pNInz6obpgDQGcFmaJgB' }, 'female').elevenVoiceId], 'female', '(c) "female" troca a ElevenLabs também')
  assert.equal(gen.personaComGenero(fableRachel, null), fableRachel, '(c) sem pedido: o mesmo objeto')
  assert.equal(gen.vozElevenComGenero(undefined, 'male'), gen.VOZ_ELEVEN_DO_GENERO_0112.male, '(c) sem persona: a ElevenLabs do gênero')
  assert.equal(gen.vozElevenComGenero(undefined, null), undefined, '(c) sem persona e sem pedido: o de sempre (a variável de ambiente)')
  assert.equal(gen.generoDoNarradorNoClaim({ narration_gender: 'female' }), 'female')
  assert.equal(gen.generoDoNarradorNoClaim({ narration_gender: 'robot' }), null, '(c) campo estranho = o de sempre')
  assert(rota.includes("const generoPedido0112 = (() => { try { return generoDoNarradorPedido(`${pedidoDoCliente ?? ''}") && rota.includes("'cinematic', narrationLanguage.language, generoPedido0112)"), '(c) a rota lê o gênero do pedido e mede a régua na voz dele')
  assert(rota.includes('if (generoPedido0112) response.narration_gender = generoPedido0112'), '(c) o gênero vai assinado no claim do filme clássico')
  assert(rota.includes('...(generoPedido0112 ? { narration_gender: generoPedido0112 } : {}),'), '(c) e no do Kling 4 pago')
  const compose = fonte(F.compose)
  assert(compose.includes('const generoDoNarrador = generoDoNarradorNoClaim(cinematicBirthClaim?.response)'), '(c) o compose lê o gênero assinado')
  assert(compose.includes('audioBuffer = await generateTTS(scaledScript, explicitSpeed ?? 1.0, vertical, narrationTier, language, generoDoNarrador)') && compose.includes('retryBuffer = await generateTTS(scaledScript, correctiveSpeed, vertical, narrationTier, language, generoDoNarrador)'), '(c) as duas sínteses (TTS e corretivo) falam a voz do gênero')
  assert(compose.includes('            model,\n            generoDoNarrador, // KINEO-FILTROS-2-3-0112 (c)'), '(c) a chave do cache usa a mesma voz')
  assert(compose.includes('selectPersonaForScript(voiceoverScript, vertical, narrationTier, language, generoDoNarrador)'), '(c) a régua do compose mede a mesma voz')
  const lib = fonte(F.composeLib)
  assert(lib.includes("= vozComGenero('onyx', genero)") && lib.includes("return { voice: vozComGenero('onyx', genero), speed, model }"), '(c) sem vertical: a voz do gênero também')
  assert.equal(lib.split('selectPersonaForScript(cleaned, vertical, userTier, language, genero)').length - 1, 5, '(c) ritmo, TTS (Gemini e a de antes), ElevenLabs e a identidade do cache escolhem com o gênero')
  assert(lib.includes('selectPersonaForScript(cleaned, vertical, userTier, language, genero).defaultSpeed'), '(c) o ritmo usa a mesma voz')
  assert(lib.includes('        persona?.elevenVoiceId ||\n        vozElevenComGenero(undefined, genero) ||'), '(c) volta 3: ElevenLabs sem persona fala a voz do gênero antes da variável de ambiente')
  assert(!lib.includes('minimaxVoiceFor(') && !lib.includes('synthesizeTtsFallback(') &&
    lib.includes('resolvedVoice = persona.voice') && /openai\.audio\.speech\.create\(\s*\{\s*model: 'tts-1-hd',\s*voice: resolvedVoice,/.test(lib),
    '(c) a voz alternativa segue a persona selecionada sem reativar o MiniMax')
  const clique = fonte(F.clique)
  assert(clique.includes('genero: generoDoNarradorNoClaim(r)') && clique.includes('resolveTtsVoiceIdentity(a.script, a.speed, a.vertical, tier, a.language, model, a.genero)') && clique.includes('generateTTS(a.script, a.speed, a.vertical, tier, a.language, a.genero, { prazoMs: a.prazoMs })'), '(c) o aquecimento do clique fala a mesma voz')
  const pre = fonte(F.prewarm)
  assert(pre.includes('genero = generoDoNarradorNoClaim(carga.claim?.response)') && pre.includes('resolveTtsVoiceIdentity(script, speed, vertical, narrationTier, language, model, genero)') && pre.includes('generateTTS(script, speed, vertical, narrationTier, language, genero, {'), '(c) o prewarm da aba aquece a MESMA voz do filme (o gênero do claim)')
  assert(pre.includes("if (!carga || !carga.ok) return NextResponse.json({ warmed: false, reason: 'claim_unread' })") && pre.indexOf("reason: 'claim_unread'") < pre.indexOf('const identity = resolveTtsVoiceIdentity('), '(c) claim ilegível: não paga uma TTS que o filme talvez não use')

  // ── (d) a lista pedida (volta 2: só padrão explícito; a 2ª tentativa falhou = fica o 1º roteiro) ────────────────
  const li = load(F.lista)
  for (const [t, n] of [['3 rules sailors never break', 3], ['the 5 biggest mistakes people make', 5], ['top 7 places in Japan', 7], ['três regras de ouro', 3], ['cinco dicas para dormir', 5],
    ['tres consejos para ahorrar', 3], ['three secrets of Rome', 3], ['5 reasons to wake up early', 5], ['a list of 5 habits', 5], ['3 rules of money', 3], ['top 5 places to visit', 5],
    ['the mystery of the Mary Celeste', null], ['1 rule', null], ['a story in 15 seconds', null], ['A Tale of Two Cities summary', null], ['10 years ago things changed', null],
    ['the 3 little pigs', null], ['two friends find a dog', null], ['two signs of the zodiac', null],
    // volta 3: número no meio de uma narração não conta; abrindo o pedido, a frase ou o título, sim
    ['She visited 3 countries in a week', null], ['He wrote 3 books before dying', null], ['He had 3 secrets he never told', null], ['A family of 5 animals in the zoo', null],
    ['Money video: 5 habits of rich people', 5], ['The fall of Rome.\n3 reasons it collapsed', 3], ['"7 secrets of the pyramids"', 7], ['Top 5 cities to visit', 5], ['Make a list of 4 tips for sleep', 4]]) {
    igual(li.listaPedida0112(t), n === null ? null : { itens: n }, `(d) lista de "${t}"`)
  }
  assert.equal(li.listaCompleta0112(COMPLETO, 3), true, '(d) "Rule three" = completa')
  assert.equal(li.listaCompleta0112(INCOMPLETO, 3), false, '(d) sem o 3º item = incompleta ("MICRO REWARD 3:" e "[Pexels]" não contam)')
  assert.equal(li.listaCompleta0112('First, eat. Second, sleep. And finally, rest.', 3), true, '(d) "finally" junto do 2º = o último')
  assert.equal(li.listaCompleta0112('Primeiro, coma. Segundo, durma. Terceiro, descanse.', 3), true, '(d) ordinal em português')
  assert.equal(li.listaCompleta0112('Tip 1. Eat. Tip 2. Sleep.', 3), false, '(d) parou no 2')
  const ideia = load(F.ideia)
  const IDEIA = 'the 3 rules that kept sailors alive on the Mary Celeste'
  const registro = () => { const eventos = []; const f = async (name, metadata) => { eventos.push({ name, metadata }) }; f.eventos = eventos; return f }
  const usado = (reg) => reg.eventos.find((e) => e.name === ideia.IDEIA_ESCRITA_EVENTO && e.metadata.outcome === 'used')?.metadata
  const e1 = escritor([COMPLETO]), r1 = registro()
  const o1 = await ideia.escreverIdeiaNoServidor({ prompt: IDEIA, scriptMode: 'ai', engine: 'seedance', seconds: 35, language: 'en', escritor: e1, registrar: r1 })
  assert(o1.usar === true && e1.chamadas.length === 1 && usado(r1).list_retried === false, '(d) completa de primeira: usa, uma chamada')
  const e2 = escritor([INCOMPLETO, COMPLETO]), r2 = registro()
  const o2 = await ideia.escreverIdeiaNoServidor({ prompt: IDEIA, scriptMode: 'ai', engine: 'seedance', seconds: 35, language: 'en', escritor: e2, registrar: r2 })
  assert(o2.usar === true && e2.chamadas.length === 2 && o2.roteiro.includes('Rule three'), '(d) incompleta: o escritor refaz uma vez e entra a completa')
  assert(e2.chamadas[1].topic.includes('Deliver ALL 3 items'), '(d) a 2ª chamada pede a lista inteira')
  assert(usado(r2).list_retried === true && usado(r2).list_incomplete === false, '(d) o rastro diz que refez e completou')
  assert.equal(usado(r2).idea_line, o2.prompt !== o2.roteiro, '(d) idea_line compara com o roteiro que ENTROU (o novo)')
  const e3 = escritor([INCOMPLETO, INCOMPLETO]), r3 = registro()
  const o3 = await ideia.escreverIdeiaNoServidor({ prompt: IDEIA, scriptMode: 'ai', engine: 'seedance', seconds: 35, language: 'en', escritor: e3, registrar: r3 })
  assert(o3.usar === true && e3.chamadas.length === 2 && !o3.roteiro.includes('Rule three') && o3.roteiro.includes('Count the barrels.'), '(d) a 2ª também incompleta: fica o 1º roteiro (passava na régua), nunca o caminho de antes')
  assert(usado(r3).list_incomplete === true, '(d) e o rastro marca list_incomplete')
  const e5 = { chamadas: [] }
  const f5 = async (corpo) => { e5.chamadas.push(corpo); return e5.chamadas.length === 1 ? respOk(INCOMPLETO) : { status: 500, json: {} } }
  const o5 = await ideia.escreverIdeiaNoServidor({ prompt: IDEIA, scriptMode: 'ai', engine: 'seedance', seconds: 35, language: 'en', escritor: f5 })
  assert(o5.usar === true && o5.roteiro.includes('Count the barrels.'), '(d) a 2ª falhou (HTTP 500): fica o 1º roteiro')
  assert(fonte(F.ideia).includes('idea_line: novoPrompt !== usado.limpo.script') && fonte(F.ideia).includes('writer_min_words: typeof corpoUsado.minWords'), '(d) a telemetria fala do roteiro que entrou')
  const e4 = escritor([INCOMPLETO])
  const o4 = await ideia.escreverIdeiaNoServidor({ prompt: 'the mystery of the Mary Celeste ghost ship', scriptMode: 'ai', engine: 'seedance', seconds: 35, language: 'en', escritor: e4 })
  assert(o4.usar === true && e4.chamadas.length === 1, '(d) ideia sem lista: nada muda')

  const cl = load(F.close)
  const K4 = 'Extreme close-up of an old wristwatch on a wooden table, soft light. Mouth closed, no speaking.'
  assert.equal(cl.planoComCloseSemMarca0112(K4), 'Extreme close-up of an old wristwatch on a wooden table, soft light. Unbranded, no text, no letters. Mouth closed, no speaking.', '(d) close de relógio: a frase antes da cauda da boca')
  assert(cl.planoComCloseSemMarca0112('Close-up of a street sign at dusk').endsWith('. Unbranded, no text, no letters.'), '(d) close de placa')
  assert(cl.planoComCloseSemMarca0112('Macro shot of a contract on the desk, pen beside it').includes('Unbranded, no text, no letters.'), '(d) close de documento')
  for (const fora of ['Wide shot of a street with a sign', 'Close-up of her smiling face', 'Close-up of a sign that reads "OPEN"', 'Close-up of a watch with the brand logo', 'Close-up of a face, no signs, no documents']) {
    assert.equal(cl.planoComCloseSemMarca0112(fora), fora, `(d) fica como está: ${fora}`)
  }
  assert.equal(cl.planoComCloseSemMarca0112(cl.planoComCloseSemMarca0112(K4)), cl.planoComCloseSemMarca0112(K4), '(d) idempotente')
  assert.equal(cl.planoComCloseSemMarca0112('Close-up of a watch. ' + 'x'.repeat(495), 512), 'Close-up of a watch. ' + 'x'.repeat(495), '(d) sem espaço no teto: o plano de antes')
  assert(rota.includes('classicScenePrompts[i] = planoComCloseSemMarca0112(classicScenePrompts[i])') && rota.includes('kling4Prompts[i] = semContradicao2912(planoEscrito2912(marca, p, marca ? 450 : KLING4_PROMPT_MAX, romanceAdulto, true)'), '(d) a rota liga o close nos dois trilhos')

  // ── (F3) uma oferta por vez no /pricing ───────────────────────────────────────────────────────────────────────
  const f2 = load(F.f2)
  const calmo = { affiliateChecked: true, affiliateOffer: false, welcome20OnCard: false, monthlyOfferLive: false, annualOfferLive: false, welcomeInBfLive: false, bfOpen: false,
    welcomeOffersChecked: true, ofertaPrincipalVista: false, rescueCardShown: false, popupShown: null }
  const u = (x) => f2.pricingOfertaUnica0112({ ...calmo, ...x })
  igual(u({}), { countdown: true, rescueCard: true, exitIntent: true, welcomeModal: true }, '(F3) visita calma: tudo pode, um de cada vez')
  assert.equal(u({ affiliateOffer: true, monthlyOfferLive: true }).countdown, false, '(F3) o relógio cede à faixa do parceiro')
  assert.equal(u({ welcome20OnCard: true }).countdown, false, '(F3) e à faixa do WELCOME20')
  assert.equal(u({ monthlyOfferLive: true }).countdown, true, '(F3) o relógio sozinho fica')
  for (const campo of ['affiliateOffer', 'welcome20OnCard', 'monthlyOfferLive', 'annualOfferLive', 'welcomeInBfLive', 'bfOpen', 'ofertaPrincipalVista']) {
    const r = u({ [campo]: true })
    assert(!r.rescueCard && !r.exitIntent && !r.welcomeModal, `(F3) ${campo}: nenhum extra (resgate, saída, modal)`)
  }
  for (const campo of ['affiliateChecked', 'welcomeOffersChecked']) {
    const r = u({ [campo]: false })
    assert(!r.rescueCard && !r.exitIntent && !r.welcomeModal, `(F3) sem a leitura ${campo}: falha fechada`)
  }
  for (const rescueCardShown of [true, null]) {
    const r = u({ rescueCardShown })
    assert(r.rescueCard && !r.exitIntent && !r.welcomeModal, `(F3) cartão de resgate ${rescueCardShown}: nenhum pop-up junto`)
  }
  igual([u({ popupShown: 'exit_intent' }).welcomeModal, u({ popupShown: 'exit_intent' }).exitIntent], [false, true], '(F3) o aviso de saída abriu: o modal não')
  igual([u({ popupShown: 'welcome_modal' }).exitIntent, u({ popupShown: 'welcome_modal' }).welcomeModal], [false, true], '(F3) o modal abriu: o aviso de saída não')
  const pr = fonte(F.pricing)
  assert(pr.includes('const ofertaUnica0112 = pricingOfertaUnica0112({ ...ofertasDaVisita0112, welcomeOffersChecked: welcomeOffers.checked === true, ofertaPrincipalVista: ofertaPrincipalVista0112, rescueCardShown: rescueCardShown0112, popupShown: popupShown0112 })'), '(F3) o /pricing passa as leituras')
  assert(pr.includes('useEffect(() => { if (principalNaTela0112) setOfertaPrincipalVista0112(true) }, [principalNaTela0112])'), '(F3) a oferta principal vista fica na visita')
  assert(pr.includes('{PRICING_EXIT_INTENT_1012 && <ExitIntentOffer allowed={ofertaUnica0112.exitIntent} />}'), '(F3) o aviso de saída obedece à regra da visita e não monta com a chave de Pricing desligada')
  assert(pr.includes('useEffect(() => { setPopupShown0112(popupDaVisita0112()); return ouvirPopupDaVisita0112(() => setPopupShown0112(popupDaVisita0112())) }, [])'), '(F3) o /pricing escuta o pop-up da visita')
  const pop = load(F.popup)
  assert.equal(pop.popupDaVisita0112(), null)
  assert.equal(pop.reservarPopupDaVisita0112('exit_intent'), true, '(F3) a 1ª reserva abre')
  assert.equal(pop.reservarPopupDaVisita0112('exit_intent'), true, '(F3) o mesmo pop-up de novo: pode')
  assert.equal(pop.reservarPopupDaVisita0112('welcome_modal'), false, '(F3) o outro pop-up na mesma visita: não abre')
  assert.equal(pop.popupDaVisita0112(), 'exit_intent')
  assert(pr.includes('{ofertaUnica0112.rescueCard ? <Offer290RescueCard surface="pricing" onEligibility={setRescueCardShown0112} /> : null}') && pr.split('<Offer290RescueCard').length === 2, '(F3) o cartão de resgate obedece')
  assert(pr.includes('}) && ofertaUnica0112.welcomeModal ? <WelcomeOfferModal delayMs={20000} surface="pricing" /> : null}'), '(F3) o modal obedece')
  const relogios = pr.slice(pr.indexOf('{ofertaUnica0112.countdown ? (<>'), pr.indexOf('</>) : null}'))
  assert(relogios.length > 0 && relogios.split('<AnnualOfferCountdown').length - 1 === 3 && pr.split('<AnnualOfferCountdown').length - 1 === 3, '(F3) os 3 relógios ficam dentro da regra')
  const hook = fonte(F.hook)
  assert(hook.includes('.finally(() => { if (alive) setChecked(true) })') && hook.includes('annualWelcomeInBf: welcomeInBf, checked }'), '(F3) a leitura das 3 h diz quando respondeu')
  const saida = fonte(F.saida)
  assert(saida.includes('if (!allowedRef.current) return // KINEO-FILTROS-2-3-0112') && saida.indexOf('if (!allowedRef.current) return') < saida.indexOf('shownRef.current = true'), '(F3) o aviso de saída não abre (nem gasta a vez) sem licença')
  assert(saida.includes("    if (!PROMO_CARDS_LIVE) return // KINEO-SEM-CARD-DE-PROMO-0411\n    if (!reservarPopupDaVisita0112('exit_intent')) return"), '(F3) o aviso de saída reserva a vaga do pop-up antes de abrir')
  const resgate = fonte(F.resgate)
  assert(resgate.includes('if (alive) onEligibilityRef.current?.(!!e?.eligible)') && resgate.includes("if (alive) onEligibilityRef.current?.(false)"), '(F3) o cartão diz se está na tela (erro = não)')
  assert(fonte(F.modal).includes("      if (!reservarPopupDaVisita0112('welcome_modal')) return // KINEO-FILTROS-2-3-0112 — o aviso de saída já abriu nesta visita\n      markWelcomeOfferSeen(Date.now())\n      setOpen(true)"), '(F3) o modal reserva a vaga do pop-up antes de abrir')
  // a Black Friday some por data
  const bf = fonte(F.bf)
  assert(bf.includes('return !Number.isFinite(nowMs) || nowMs >= Date.parse(BF2026_ENDS_AT)'), '(F3) o fim é BF2026_ENDS_AT')
  assert(bf.includes('|| bf2026EncerradaNoNavegador()) { setOpen(false); return }') && bf.includes('if (!alive || bf2026EncerradaNoNavegador()) { if (alive) setOpen(false); return }'), '(F3) passado o fim, a faixa e o selo não pintam')
  assert(bf.includes('fim = setTimeout(() => { if (alive) setOpen(false) }, Math.max(0, Math.min(Date.parse(BF2026_ENDS_AT) - Date.now()'), '(F3) a aba aberta apaga na virada')
  const ugc = fonte(F.ugc)
  assert(ugc.includes('export const bfLinksVisiveis0112 = (nowMs: number = Date.now()): boolean => Number.isFinite(nowMs) && nowMs < Date.parse(BF2026_ENDS_AT)'), '(F3) os links do UGC leem BF2026_ENDS_AT')
  assert(ugc.includes('{bfLinksVisiveis0112() ? <Link href={pt ? BF_PT_PATH : BF_EN_PATH}>Black Friday</Link> : null}'), '(F3) o item "Black Friday" do menu some depois do fim')
  assert.equal(ugc.split('semBfDepoisDoFim0112(').length - 1, 2, '(F3) os dois blocos de relacionados filtram a BF')
  assert(/links\.filter\(\(l\) => l\.href !== BF_EN_PATH && l\.href !== BF_PT_PATH\)/.test(ugc), '(F3) o filtro tira EN e PT')
  const bfLib = load('lib/billing/blackFriday2026.ts')
  assert.equal(bfLib.BF2026_ENDS_AT, '2026-12-02T05:00:00.000Z', '(F3) a constante é a de 02/12 05:00Z')
}

await verificar(mundo())
console.log('ok · real: (a) fala natural sem aspas, (b) bicho sem gente, (c) voz do gênero, (d) lista inteira e close sem marca, (F3) uma oferta por vez e fim da BF')

const troca = (a, b) => (src) => {
  assert.equal(src.split(a).length, 2, `mutante sem alvo único: ${a.slice(0, 70)}`)
  return src.replace(a, b)
}
const MUTANTES = [
  ['d o Kling perde o close depois da deixa', { [F.rota]: troca('kling4Prompts[i] = semContradicao2912(planoEscrito2912(marca, p, marca ? 450 : KLING4_PROMPT_MAX, romanceAdulto, true)', 'kling4Prompts[i] = semContradicao2912(p') }],
  ['a1 a referência volta a <IMAGE_REF_n>', { [F.fala]: troca('`the ${subRef(Number(n) - 1)} in the ${ORDINAL_DA_REFERENCIA_0112[Number(n) - 1]} reference image`', '`<IMAGE_REF_${Number(n) - 1}>`') }],
  ['a2 a fala volta entre aspas', { [F.fala]: troca("`${quem[l.ref]} says: ${l.texto.replace(/[\"“”«»]/gu, '').trim()}`", '`${quem[l.ref]} says: "${l.texto}"`') }],
  ['a3 o cabeçalho volta ao <IMAGE_REF_0>', { [F.fala]: troca('    ? `The first reference image shows ${quem[0]} and the second reference image shows ${quem[1]};', '    ? `<IMAGE_REF_0> is ${quem[0]} and <IMAGE_REF_1> is ${quem[1]};') }, ],
  ['b1 pedido com gente vira só de bicho', { [F.elenco]: troca('  return !GENTE_SUBSTANTIVO_RE.test(semAmizade)', '  return true') }],
  ['b2 a gente padrão fica no plano do bicho', { [F.elenco]: troca("const semOrigem = antes.replace(ORIGEM_DA_PESSOA_RE, '').replace(", 'const semOrigem = antes.replace(') }],
  ['b3 a gente dos visuais fica no elenco', { [F.elenco]: troca("const fica = elenco.filter((f) => !(f.tipo === 'humano' && !doPedido.has(limpa(f.nome).toLowerCase())))", 'const fica = [...elenco]') }],
  ['b4 cena conceitual volta a ter gente', { [F.elenco]: troca(' && !CONCEITO_SEM_GENTE_RE.test(texto)', '') }],
  ['b5 a rota não põe a frase nos planos do Kling 4', { [F.rota]: troca('kling4Prompts[i] = planoSoDeBichos(kling4Prompts[i], tetoAnimal0112)', 'kling4Prompts[i] = kling4Prompts[i]') }],
  ['b27 a referência do editor perde a reserva', { [F.rota]: troca('const tetoAnimal0112 = editorCartoon15Ativo ? TETO_COM_A_FRASE_3011 : KLING4_PROMPT_MAX', 'const tetoAnimal0112 = KLING4_PROMPT_MAX') }],
  ['b6 a Estrela vira bicho', { [F.elenco]: troca("  if (opts.estrela) return false\n  if (!leitorSoDeBichos0112(opts.leitura)) return false", "  if (!leitorSoDeBichos0112(opts.leitura)) return false") }],
  ['b16 sem o leitor do elenco o filtro age', { [F.elenco]: troca("  if (!leitorSoDeBichos0112(opts.leitura)) return false\n", '') }],
  ['b17 o leitor leu gente e o filtro age', { [F.elenco]: troca("  return lidos.every((p) => p.kind === 'animal' || p.kind === 'object')", '  return true') }],
  ['b18 o leitor que falhou vale como "sem gente"', { [F.elenco]: troca("  if (!e || typeof e !== 'object') return false", "  if (!e || typeof e !== 'object') return true") }],
  ['b19 a criatura passa por bicho', { [F.elenco]: troca("p.kind === 'animal' || p.kind === 'object')", "p.kind === 'animal' || p.kind === 'object' || p.kind === 'creature' || p.kind === undefined)") }],
  ['b20 a bruxa e o samurai fora da lista', { [F.elenco]: troca('`samurais?|ninjas?|jockeys?|hikers?|swimmers?|', '`') }],
  ['b21 o escape volta a faltar no template', { [F.elenco]: troca('donas?|tutora?s?)(?![\\\\p{L}])`', 'donas?|tutora?s?)(?![\\p{L}])`') }],
  ['b22 a rota não passa o leitor', { [F.rota]: troca(', leitura: pedidoSemantico /*', ' /*') }],
  ['b23 o Kling 4 corta com a frase dentro', { [F.elenco]: troca('  return antes.includes(FRASE_SO_BICHOS_0112) ?', '  return false ?') }],
  ['b24 a rota não refaz o corte do Kling 4 sem a frase', { [F.rota]: troca('kling4Prompts[i] = promptDaCenaKling4(semFraseSoDeBichos0112(classicScenePrompts[i]), styleAnchor, i, !!kling4TrialCandidate, { contaDaCasa: contaDaCasaExata2511(user.email) })', 'void 0') }],
  ['b25 espaço duplo onde a origem saiu', { [F.elenco]: troca(".replace(/[ \\t]{2,}/g, ' ').trim() // volta 3", '.trim() // volta 3') }],
  ['b26 o evento do bicho não grava', { [F.rota]: troca('void writeServerEvent({ name: EVENTO_SO_BICHOS_0112,', 'void ({ name: EVENTO_SO_BICHOS_0112,') }],
  ['b7 humano determinístico do pedido não barra', { [F.elenco]: troca("  if (elenco.some((f) => f.tipo === 'humano')) return false", "  if (elenco.some((f) => f.tipo === 'humano' && f.origem === 'autor')) return false") }],
  ['b8 a Lucy do pedido some do elenco', { [F.elenco]: troca("!(f.tipo === 'humano' && !doPedido.has(limpa(f.nome).toLowerCase()))", "!(f.tipo === 'humano' && f.origem !== 'autor')") }],
  ['b9 "friends" com um bicho só vira amizade de bicho', { [F.elenco]: troca('bichos >= 2 ? semExpressao.replace(AMIGO_DE_BICHO_RE', 'bichos >= 1 ? semExpressao.replace(AMIGO_DE_BICHO_RE') }],
  ['b10 nome próprio de gente não barra', { [F.elenco]: troca('  if (nomeDeGenteNoTexto(semExpressao,', '  if (false && nomeDeGenteNoTexto(semExpressao,') }],
  ['b11 "me/my" não barra', { [F.elenco]: troca('  if (EU_NO_PEDIDO_RE.test(semExpressao) || GENTE_DO_BICHO_RE.test(semExpressao)) return false', '  if (GENTE_DO_BICHO_RE.test(semExpressao)) return false') }],
  ['b12 carteiro, veterinário e bombeiro não barram', { [F.elenco]: troca('  if (EU_NO_PEDIDO_RE.test(semExpressao) || GENTE_DO_BICHO_RE.test(semExpressao)) return false', '  if (EU_NO_PEDIDO_RE.test(semExpressao)) return false') }],
  ['b13 "bear market" vira bicho', { [F.elenco]: troca(".replace(BICHO_DE_EXPRESSAO_RE, ' ')) // o bicho conta", ") // o bicho conta") }],
  ['b14 o teto corta a ação', { [F.elenco]: troca('return cabe(out) ? out : cabe(semOrigem) ? semOrigem : antes', "return cabe(out) ? out : Array.from(out).slice(0, max).join('')") }],
  ['b15 a rota tira a gente do pedido', { [F.rota]: troca('semGenteInventada0112(elencoFilme15.elenco, personagemElenco.elenco)', 'semGenteInventada0112(elencoFilme15.elenco, [])') }],
  ['c1 a persona ignora o gênero', { [F.nicho]: troca('  return personaComGenero(personaDoNicho(script, vertical, userTier, language), genero)', '  return personaDoNicho(script, vertical, userTier, language)') }],
  ['c2 "com narradora" não decide', { [F.genero]: troca("    ...(g === 'female' ? [", '    ...(false ? [') }],
  ['c3 o compose não passa o gênero ao TTS', { [F.compose]: troca('audioBuffer = await generateTTS(scaledScript, explicitSpeed ?? 1.0, vertical, narrationTier, language, generoDoNarrador)', 'audioBuffer = await generateTTS(scaledScript, explicitSpeed ?? 1.0, vertical, narrationTier, language)') }],
  ['c4 a rota não assina o gênero', { [F.rota]: troca('    if (generoPedido0112) response.narration_gender = generoPedido0112', '    if (false) response.narration_gender = generoPedido0112') }],
  ['c5 a neutra passa por do gênero', { [F.genero]: troca("  alloy: 'neutra',", "  alloy: 'male',") }],
  ['c6 a chave do cache sem o gênero', { [F.composeLib]: troca("  return { voice: vozComGenero('onyx', genero), speed, model }", "  return { voice: 'onyx', speed, model }") }],
  ['c7 a narradora da história volta a ser pedido', { [F.genero]: troca('  const pede = (g: GeneroDoNarrador) => PADROES[g].some(', "  const pede = (g: GeneroDoNarrador) => new RegExp(`(?:${PARTES[g].so})|(?:^|\\\\s)(?:${PARTES[g].en}) narrator`, 'iu').test(t) || PADROES[g].some(") }],
  ['c8 "with a male voice" (personagem) volta a ser pedido', { [F.genero]: troca('(?:use|using|want|need|prefer|choose|pick)\\\\s+', '(?:use|using|want|need|prefer|choose|pick|with)\\\\s+') }],
  ['c10 o marcador na ponta do pedido não vale', { [F.genero]: troca(' || pontas.some((f) => marcadorDaPonta(f, g))', '') }],
  ['c11 a ElevenLabs da persona ignora o gênero', { [F.genero]: troca('  const eleven = vozElevenComGenero(persona.elevenVoiceId, genero)', '  const eleven = persona.elevenVoiceId') }],
  ['c12 ElevenLabs sem persona cai na variável de ambiente', { [F.composeLib]: troca('        vozElevenComGenero(undefined, genero) ||', '') }],  ['c9 o prewarm aquece a voz sem o gênero', { [F.prewarm]: troca('generateTTS(script, speed, vertical, narrationTier, language, genero, {', 'generateTTS(script, speed, vertical, narrationTier, language, null, {') }],
  ['d1 toda lista é completa', { [F.lista]: troca('  if (!(itens >= 2)) return true', '  return true') }],
  ['d2 o escritor não refaz', { [F.ideia]: troca('    try { segunda = await args.escritor(', '    try { segunda = null; void (') }],
  ['d3 o rótulo "MICRO REWARD 3:" conta como item', { [F.lista]: troca(".replace(ROTULO_DE_SECAO_RE, ' ')", '') }],
  ['d7 número por extenso pequeno vira lista', { [F.lista]: troca(' && n < 3) continue // por extenso', ' && false) continue // por extenso') }],
  ['d10 número no meio da narração vira lista', { [F.lista]: troca('    if (!ABRE_ANTES_RE.test(t.slice(0, m.index ?? 0))) continue', '') }],
  ['d8 a 2ª falha vira o caminho de antes', { [F.ideia]: troca('!listaCompleta0112(limpo2.script, lista0112.itens)) listaIncompleta0112 = true', "!listaCompleta0112(limpo2.script, lista0112.itens)) return fallback('lista_incompleta', {})") }],
  ['d9 idea_line volta ao 1º roteiro', { [F.ideia]: troca('idea_line: novoPrompt !== usado.limpo.script', 'idea_line: novoPrompt !== limpo.script') }],
  ['d4 close de relógio sem a frase', { [F.close]: troca('(?:wrist)?watch(?:es)?|wristwatch(?:es)?|', '') }],
  ['d5 a frase depois da cauda da boca', { [F.close]: troca("${FRASE_CLOSE_SEM_MARCA_0112}${comCauda ? CAUDA_DO_KLING4 : ''}", "${comCauda ? CAUDA_DO_KLING4 : ''} ${FRASE_CLOSE_SEM_MARCA_0112}") }],
  ['d6 letra pedida de propósito some', { [F.close]: troca(' || PEDE_LETRA_RE.test(lido)', '') }],
  ['F1 o relógio não cede à faixa do parceiro', { [F.f2]: troca('    countdown: !(i.affiliateOffer || i.welcome20OnCard),', '    countdown: true,') }],
  ['F2 o resgate aparece com oferta principal', { [F.f2]: troca(' && !pricingOfertaPrincipalNaTela(i)', '') }],
  ['F3 o pop-up abre junto do cartão de resgate', { [F.f2]: troca('  const popup = extras && i.rescueCardShown === false', '  const popup = extras') }],
  ['F4 a principal vista na visita é esquecida', { [F.f2]: troca(' && !i.ofertaPrincipalVista', '') }],
  ['F5 o resgate monta sem a regra', { [F.pricing]: troca('{ofertaUnica0112.rescueCard ? <Offer290RescueCard surface="pricing" onEligibility={setRescueCardShown0112} /> : null}', '<Offer290RescueCard surface="pricing" onEligibility={setRescueCardShown0112} />') }],
  ['F6 o aviso de saída ignora a licença', { [F.saida]: troca('    if (!allowedRef.current) return // KINEO-FILTROS-2-3-0112', '') }],
  ['F12 o aviso de saída monta mesmo com a chave de Pricing desligada', { [F.pricing]: troca('{PRICING_EXIT_INTENT_1012 && <ExitIntentOffer', '{true && <ExitIntentOffer') }],
  ['F7 a faixa da BF segue depois do fim', { [F.bf]: troca(' || bf2026EncerradaNoNavegador()) { setOpen(false); return }', ') { setOpen(false); return }') }],
  ['F8 o menu do UGC segue com a BF', { [F.ugc]: troca('{bfLinksVisiveis0112() ? <Link href={pt ? BF_PT_PATH : BF_EN_PATH}>Black Friday</Link> : null}', '<Link href={pt ? BF_PT_PATH : BF_EN_PATH}>Black Friday</Link>') }],
  ['F10 dois pop-ups na mesma visita', { [F.popup]: troca('  if (aberto !== null && aberto !== nome) return false\n', '') }],
  ['F11 o modal abre sem reservar', { [F.modal]: troca("      if (!reservarPopupDaVisita0112('welcome_modal')) return", '      if (false) return') }],
  ['F9 a leitura das 3 h não fecha', { [F.hook]: troca('      .finally(() => { if (alive) setChecked(true) })', '') }],
]
let mortos = 0
for (const [nome, mutar] of MUTANTES) {
  let morreu = false
  try { await verificar(mundo(mutar)) } catch (e) { morreu = e?.code === 'ERR_ASSERTION' && !String(e?.message ?? '').startsWith('mutante sem alvo'); if (!morreu) console.log('   (erro que não é verificação:', String(e?.message ?? e).slice(0, 160), ')'); if (String(e?.message ?? '').startsWith('mutante sem alvo')) throw e }
  assert(morreu, `mutante vivo (o guardião não morde): ${nome}`)
  mortos++
  console.log(`  ✗ morto: ${nome}`)
}
console.log(`ok · ${mortos}/${MUTANTES.length} mutantes mortos`)

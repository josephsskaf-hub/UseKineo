#!/usr/bin/env node
// NOME-NAO-E-PRESENCA-2812 e MONTADO-TEM-PILOTO-2812 — a fala que só cita o nome não põe a personagem no plano dos outros, e moto que anda leva piloto.
// Histórias nossas, sem rede e sem custo. Rodar: node scripts/test-nome-nao-e-presenca-2812.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const { createOfflineLoader } = await import('./test-support/offline-ts-loader.mjs')
const FICHA = 'lib/cinematic/fichaSoOndeCita3011.ts', AJUSTE = 'lib/cinematic/personagemAjuste.ts', BLOCOS = 'lib/cinematic/omniMultiBloco0612.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const carrega = (f = {}) => createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n'), env: {} })
const CORPO = 'a man in his early thirties, with straight dark hair, a brown leather jacket and a silver chain'
const crane = { nome: 'Victor Crane', nucleo: 'suspect', origem: 'modelo', tipo: 'humano', protagonista: true, canonica: 'Victor Crane, ' + CORPO }
const plano = (acao, nome = 'Victor Crane') => '3D animated film. Period setting: 1992 (1990s). Everyone shown has the natural features of American people. ' + acao + ' The same main character appears in this scene, consistent design: ' + nome + ', ' + CORPO + '. no readable text, letters, numbers, labels or signage anywhere in the frame.'
const INTERVISTA = { fala: 'Crane admitted giving a stranger a ride but denied going to the desert.', marcador: 'police interview room', acao: 'Inside a stark interview room, Crane nervously tells his story.' }
// [o que é, fala, marcador, ação do plano, a ficha fica?]
const CASOS = [
  ['posse do nome no laboratório', "Scientists examined the samples. The evidence in Crane's truck now connected his pickup to one single tree.", 'scientists examining plant samples', 'Scientists in lab coats examine two seed samples under bright lights.', false],
  ['posse com apóstrofo curvo', 'Researchers compared the paint with Crane’s old pickup truck for three weeks.', 'laboratory', 'Researchers lean over a microscope in a dim laboratory.', false],
  ['assunto: a man named', 'Alma Reyes was found at dawn. Nearby, detectives discovered a pager linked to a man named Victor Crane.', 'desert police investigation', "Detectives gather around a scene in the desert, examining the ground where Alma Reyes's body was found, a pager glinting nearby.", false],
  ['assunto: evidence against', 'Slowly, detectives built the evidence against Crane.', 'office at night', 'Detectives pin maps to a wall in a smoky office.', false],
  ['assunto: linked to', 'The officers traced the number back to Victor Crane.', 'phone records', 'Police officers read long phone records at a desk.', false],
  ['a fala diz que sumiu', 'Victor Crane had been missing for three days. Near a creek, detectives found a pager.', 'desert police investigation', 'Detectives crouch near a dry creek, examining a pager in the sand.', false],
  ['a fala diz que já tinha desaparecido', 'By winter Crane had vanished. Soldiers searched every barn in the valley.', 'soldiers searching barns', 'Soldiers walk in line across a frozen field with lamps.', false],
  ['foi achado morto', 'Crane was found dead at dawn. Detectives closed the road.', 'desert police investigation', 'Detectives stretch yellow tape across a desert road.', false],
  ['nunca voltou', 'Crane never came home. By noon, volunteers were searching the hills.', 'search party', 'Police officers and volunteers walk across a dry hill.', false],
  ['o sumiço acontece na cena', 'That night Crane vanished into the fog as two guards watched.', 'foggy harbor', 'Two guards watch the fog roll over the pier.', true],
  ['visto pela última vez, e a câmera mostra', 'Crane was last seen boarding a train.', 'train station', 'A passenger in a red scarf boards a train as two police officers watch.', true],
  ['sumido há dias, e a imagem lembra dele', 'Crane had been missing for three days.', 'train station', 'A passenger in a red scarf boards a train as two police officers watch.', true],
  ['sumido, e um vulto na cena', 'Crane was gone.', 'pier at night', 'A dark figure walks past two guards on the pier.', true],
  ['morto pelo homem da cena', 'Crane was killed by the guard.', 'alley', 'A guard blocks a dark alley.', true],
  ['sumiu, mas está na cena', 'Crane had been missing for three days. Then he opened the door.', 'police station', 'Police officers look up from their desks.', true],
  ['foi visto vivo', 'Crane was tired and hungry.', 'police station', 'Police officers look up from their desks.', true],
  ['ele age', 'Crane walked into the laboratory and asked for coffee.', 'laboratory', 'Scientists in lab coats look up from a microscope.', true],
  ['ele sofre a ação', 'At dawn, officers arrested Crane outside his house.', 'house at dawn', 'Police officers surround a small house at dawn.', true],
  ['apresentado na prisão', 'At dawn, police arrested a man named Victor Crane.', 'house at dawn', 'Police officers surround a small house at dawn.', true],
  ['o pronome é dele', "Scientists examined Crane's truck while he waited outside.", 'laboratory', 'Scientists in lab coats examine two seed samples.', true],
  ['a ação mostra ele', "The evidence in Crane's truck was enough.", 'courtroom', 'Crane lowers his head while officers stand behind him.', true],
  ['o rosto é dele', "Scientists read the result aloud. Crane's face turned pale.", 'laboratory', 'Scientists in lab coats read a paper aloud.', true],
  ['a foto é dele na hora', "An officer takes Crane's booking photo.", 'police station', 'Police officers stand by a wall with a height chart.', true],
  ['a bochecha é dele', "A nurse wiped blood from Crane's cheek.", 'hospital', 'A nurse bends over a hospital bed.', true],
  ['uma menção é dele agindo', "The detectives opened Crane's truck. Crane said nothing.", 'garage', 'Detectives search a pickup truck in a garage.', true],
  ['ninguém mais na ação', "The evidence in Crane's truck was small.", 'truck bed', 'Two seedpods lie in the bed of a pickup truck.', true],
  ['espanhol não muda', 'Los científicos compararon la prueba con la camioneta de Crane.', 'laboratorio', 'Scientists in lab coats examine two seed samples.', true],
]
const VISUAIS = [
  ['A dirt bike speeds along a rugged trail, kicking up dust under the bright sun.', /One rider in riding gear and a closed helmet rides it/], ['A motorcycle roars down an empty highway at dusk', /One rider/], ['a red bicycle slowly crosses the old bridge', /One rider is on it/],
  ['A small kayak glides across a still lake at dawn.', /One person paddles it/], ['a snowmobile races over the ridge', /closed helmet/],
  ['A motorcycle parked outside a diner in the rain.', null], ['An abandoned bicycle leaning on a wall', null], ['A riderless motorcycle speeds along the road, a ghost story.', null], ['A pickup truck speeds along a desert road.', null], ['Wild horses gallop across the plain.', null],
  ['A dusty road and a broken bike under a bush.', null], ['A kayak strapped to a moving truck on the highway.', null], ['A bike and a dog race down the hill.', null], ['An empty motorcycle rolls and moves by itself.', null], ['Waves rush at the shore at sunset.', null],
]
function suite(f = {}) {
  const load = carrega(f), { fichaSoOndeCita } = load(FICHA), { quemMonta2812, ajustarPromptsDoElenco, CLAUSULA_SEM_GENTE } = load(AJUSTE)
  const passa = (casos) => fichaSoOndeCita({ planos: casos.map((c) => plano(c.acao)), textos: casos.map((c) => ({ fala: c.fala, marcador: c.marcador })), elenco: [crane], roteiro: casos.map((c) => c.fala).join(' '), umRosto: true })
  for (const [oque, fala, marcador, acao, fica] of CASOS) {
    const r = passa([INTERVISTA, { fala, marcador, acao }])
    assert.equal(r.planos[1].includes(CORPO), fica, oque + ': ' + JSON.stringify(r.relato.sem_ficha)); assert.ok(r.planos[1].includes(acao), oque + ': a ação fica inteira')
    assert.ok(r.planos[0].includes(CORPO), oque + ': a entrevista continua com ele')
    if (!fica) assert.equal(r.relato.sem_ficha.map((x) => x.plano + ' ' + x.motivo).join(), '2 outro_age', oque)
  }
  { // duas pessoas no elenco, nenhuma na cena dos detetives: as duas fichas saem, e a da entrevista fica
    const alma = { nome: 'Alma Reyes', nucleo: 'victim', origem: 'modelo', tipo: 'humano', protagonista: false, canonica: 'Alma Reyes, a woman with a red scarf' }, mulher = 'a woman with a red scarf'
    const planos = [plano(INTERVISTA.acao), 'Film visual medium: 3D. Named character in this shot: Victor Crane, ' + CORPO + ' — clearly visible in frame. ' + plano('Detectives crouch near a dry creek, examining a pager in the sand.', 'Alma Reyes').replace(CORPO, mulher), plano('A woman with a red scarf waves from a gate.', 'Alma Reyes').replace(CORPO, mulher)]
    const r = fichaSoOndeCita({ planos, textos: [INTERVISTA, { fala: 'Alma Reyes had been missing for three days. Detectives found a pager linked to a man named Victor Crane.', marcador: 'detectives in the desert' }, { fala: 'Alma waved goodbye that morning.', marcador: 'woman at a gate' }], elenco: [crane, alma], roteiro: 'x', umRosto: true })
    assert.ok(!r.planos[1].includes(CORPO) && !r.planos[1].includes(mulher) && !/Named character/.test(r.planos[1]), r.planos[1]); assert.ok(r.planos[0].includes(CORPO) && r.planos[2].includes(mulher))
  }
  // só neste plano ele é citado: a ficha não some do filme
  const [, fala, marcador, acao] = CASOS[0]; assert.ok(passa([{ fala, marcador, acao }]).planos[0].includes(CORPO), 'único plano: nada muda')
  for (const [v, quer] of VISUAIS) { const q = quemMonta2812(v); if (quer) assert.match(q ?? '', quer, v); else assert.equal(q, null, v) }
  { // o filme longo, em blocos: a foto dele só vai ao bloco em que ele aparece
    const { montarBlocosOmni0612, vincularReferenciasNoPlano0612, fotosDoBloco2812 } = load(BLOCOS), foto = { url: 'https://exemplo.test/crane.jpg', descricao: 'Victor Crane', tipo: 'humano' }
    const SEM = ' No people, no human figures and no faces anywhere in this shot.', ficha = ' Identity: Victor Crane, ' + CORPO + '.'
    const cenas = [['A dirt bike speeds along a rugged trail, kicking up dust under the bright sun. One rider in riding gear and a closed helmet rides it the whole time.', 'It began with a dirt bike ride across the quiet desert of Arizona, early one morning in May, when the road was still empty.'],
      ['Inside a stark interview room, Crane nervously tells his story.' + ficha, 'Crane admitted giving a stranger a ride that night, but he denied ever going out to the desert where the police had found her.'],
      ['Scientists in lab coats examine two seed samples under bright lights.', "Scientists examined the samples for weeks. The evidence in Crane's truck now connected his pickup to one single desert tree near the road."],
      ['A majestic green tree stands tall in the desert, its leaves moving in the wind.' + SEM, 'Two small seedpods. One quiet tree. That was enough to answer the question nobody else could answer, thirty years ago.']]
      .map(([prompt, voiceover]) => ({ prompt, voiceover, seconds: 15 }))
    const monta = (refs) => montarBlocosOmni0612({ cenas, narracaoCompleta: cenas.map((c) => c.voiceover).join(' '), segundosAlvo: 60, aspecto: '9:16', referencias: refs, modo: 'public', casaExata: false })
    const p = monta([foto]); assert.ok(p && p.blocos.length >= 3, 'o filme de 60 s foi montado')
    for (const b of p.blocos) { const pedido = String(b.input.prompt), mostra = b.planosCurtos.some((x) => cenas[x.cenaIndice].prompt.includes(CORPO)); assert.equal(Array.isArray(b.input.image_urls), mostra, 'bloco ' + (b.indice + 1) + ': foto e plano concordam'); if (!mostra) assert.ok(!/REFERENCES:|Victor Crane|IMAGE_REF|clearly visible/.test(pedido), 'bloco ' + (b.indice + 1) + ' sem ele: ' + pedido.slice(0, 200)) }
    assert.ok(p.blocos.some((b) => b.input.image_urls) && p.blocos.some((b) => !b.input.image_urls), 'há bloco com e bloco sem a foto')
    // qualquer sinal de que a pessoa está na cena mantém a foto: acento, pronome, ficha, papel com ficha
    const jose = { ...foto, descricao: 'José' }, so = (texto, cena = texto) => fotosDoBloco2812([jose], [{ texto, cena }], false).length
    for (const [t, c] of [['José opens the door.'], ['Jose opens the door.'], ['The detective examines the painting. Identity: José, ' + CORPO + '.'], ['Detectives wait while he opens the door.'], ['Two guards follow her down the hall.'], ['Soldiers cross the bridge.', 'José leads the soldiers across the bridge.'], ['A man waits by the door.'], ['An old clock on the wall.'], ['He looks down at the river.', 'An empty bridge at dawn.' + SEM], ['Soldiers wait while Jose opens the gate.'], ['The detective examines the painting.'], ['Detective examines the painting.'], ['Old doctor reads a letter.'], ['One night the detective examines the painting.'], ['After a while the detective sits down.'], ['A letter for the doctor lies on the table.'], ['Two guards wait. Captain opens the door.'], ["José's face turns pale as soldiers pass."], ["The old doctor lifts José's trembling hands."], ["A nurse wipes blood from José's cheek."], ["A nurse unzips José's jacket."], ["Scientists compare the fibers with José's truck."], ["Depict this exact action and setting: A nurse wiped blood from José's cheek.", 'A nurse bends over a bed.'], ['Soldiers cross the bridge. Identity: ' + CORPO + '.']]) assert.equal(so(t, c), 1, 'fica: ' + t)
    for (const t of ['Soldiers cross the bridge.', 'A young nurse reads a chart.', 'Two old sailors mend a net.', 'An empty bridge at dawn.' + SEM, 'A motorcycle crosses the bridge. One rider in riding gear and a closed helmet rides it the whole time.']) assert.equal(so(t), 0, 'sai: ' + t)
    assert.equal(so("Depict this exact action and setting: The evidence in José's old truck was enough.", 'Scientists examine two seed samples.'), 0, 'a frase que só cita o caminhão')
    { const c2 = [cenas[1], cenas[3]], q = montarBlocosOmni0612({ cenas: c2.map((c) => ({ ...c, prompt: c.prompt.replace(ficha, ficha) })), narracaoCompleta: c2.map((c) => c.voiceover).join(' '), segundosAlvo: 30, aspecto: '9:16', referencias: [foto], modo: 'public', casaExata: false }); assert.ok(q.blocos.at(-1).input.image_urls === undefined && !/Crane/.test(String(q.blocos.at(-1).input.prompt)), 'o bloco sem a foto não traz o nome no resumo da parte anterior') }
    { const c3 = [{ ...cenas[2], prompt: "Crane's truck stands in a garage at night." + SEM }, cenas[3], cenas[1]], q = montarBlocosOmni0612({ cenas: c3, narracaoCompleta: c3.map((c) => c.voiceover).join(' '), segundosAlvo: 45, aspecto: '9:16', referencias: [foto], modo: 'public', casaExata: false }); for (const b of q.blocos) if (!b.input.image_urls) assert.ok(!/AFTER:[^\n]*Crane/.test(String(b.input.prompt)), 'nem a posse vaza no resumo') }
    assert.ok(monta([{ ...foto, identityOnly: true }]).blocos.every((b) => b.input.image_urls), 'a foto da própria pessoa vai a todos os blocos')
    assert.ok(!/Crane/.test(vincularReferenciasNoPlano0612(cenas[2].prompt, cenas[2].voiceover, [foto], true)), 'a posse na fala não põe ele na frente'); assert.match(vincularReferenciasNoPlano0612('A man waits by the door.', 'Crane waited by the door.', [foto], true), /Crane/)
  }
  const filme = ajustarPromptsDoElenco({ prompts: ['Shot. ' + VISUAIS[0][0], 'Shot. Two seedpods on the sand.'], visuals: [VISUAIS[0][0], 'Two seedpods on the sand.'], falas: ['It began with a ride in the desert.', 'Two seedpods.'], elenco: [crane] })
  assert.ok(/closed helmet/.test(filme.prompts[0]) && !filme.prompts[0].includes(CLAUSULA_SEM_GENTE.trim()), 'a moto leva piloto, sem "No people"'); assert.ok(filme.prompts[1].includes(CLAUSULA_SEM_GENTE.trim()), 'a cena de objeto continua sem gente'); assert.equal(filme.semGente.join(), '2')
}
suite()
const muda = (arq, de, para) => { const t = lf(arq); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return [de, { [arq]: t.replace(de, () => para) }] }
const MUTANTES = [
  muda(FICHA, 'NOME_NAO_E_PRESENCA_2812: boolean = true', 'NOME_NAO_E_PRESENCA_2812: boolean = false'), muda(FICHA, 'POSSE_2812_RE.test(depois) || ', ''), muda(FICHA, ' || ASSUNTO_2812_RE.test(antes)', ''), muda(FICHA, 'mencoes.every(', 'mencoes.some('), muda(FICHA, '(AUSENTE_2812_RE.test(depois) && !UM_SEM_NOME_2812_RE.test(acao)) || ', ''), muda(FICHA, ' && !UM_SEM_NOME_2812_RE.test(acao)', ''), muda(FICHA, 'nomeSoDeAssunto2812(textos[k], p, acaoDoPlano0312(plano))', 'nomeSoDeAssunto2812(textos[k], p)'),
  muda(FICHA, 'nomeSoDeAssunto2812(textos[k], p, acaoDoPlano0312(plano)) && ', ''), muda(FICHA, 'outroAgeSemOPersonagem0312(semCorpoDeOutro2812(plano, p), p))', 'true)'), muda(FICHA, 'semCorpoDeOutro2812(plano, p), p))', 'plano, p))'), muda(FICHA, "if (soCitado.some(Boolean) && c.some((x, k) => x && !soCitado[k])) soCitado.forEach((t, k) => { if (t) { c[k] = false; porOutro0312[k]", "if (soCitado.some(Boolean)) soCitado.forEach((t, k) => { if (t) { c[k] = false; porOutro0312[k]"),
  muda(BLOCOS, 'return foraDaqui ? [] : refs', 'return refs'), muda(BLOCOS, 'if (antes2812 >= 0) cabecalhoPartes.splice(antes2812, 1)', ''), muda(BLOCOS, '!podeSerEle(texto) && ', ''), muda(BLOCOS, '(?:an?|another)\\s+(?:(?!', 'NUNCA\\s+(?:(?!'), muda(BLOCOS, '(?!(?:the|this|that|his|her|their|our|my)\\s)', ''), muda(FICHA, 'trucks?|pickups?|', ''), muda(BLOCOS, 'FRASE_NARRADA_2812_RE.test(texto) && ', ''), muda(BLOCOS, ' || pronomeDePresenca2812(texto)', ''), muda(BLOCOS, "t.normalize('NFD').replace(/\\p{M}/gu, '')", 't'), muda(BLOCOS, '|Identity:|main character', ''), muda(BLOCOS, ' && !temAlguemDoElenco2812(cena, refs)', ''), muda(BLOCOS, 'refs.some((r) => r.identityOnly || !nomePrincipalDaRef0612(r))', 'false'), muda(BLOCOS, " && !nomeSoDeAssunto2812(texto, { nome: nomePrincipalDaRef0612(ref)?.completo ?? '' })", ''), muda(BLOCOS, ' || SEM_ELENCO_2812_RE.test(cena)', ''), muda(BLOCOS, ' || deOutros(cena)', ''),
  muda(AJUSTE, ' || PARADO_2812_RE.test(visual)', ''), muda(AJUSTE, 'if (monta) return out.includes(monta.trim())', 'if (false) return out.includes(monta!.trim())'), muda(AJUSTE, 'if (m[2]) return', 'if (false) return'),
]
const vivos = []
for (const [de, f] of MUTANTES) { let caiu = false; try { suite(f) } catch { caiu = true } if (!caiu) vivos.push(de.slice(0, 90)) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log('ok: ' + CASOS.length + ' planos, ' + VISUAIS.length + ' cenas com montaria, ' + MUTANTES.length + ' contraprovas reprovadas')

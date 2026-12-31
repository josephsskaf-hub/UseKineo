// KINEO-BICHO-FALA-2412 — etapa 1 do personagem de desenho que fala. Sem rede, sem banco, sem motor.
//   A. a ideia com bicho, criatura, objeto ou gente desenhada vira um roteiro de UM personagem;  B. de ponta a ponta até o pedido falado, com o ensaio contando a fala;
//   C. criança humana, dois personagens e figura conhecida não falam, também no desenho; filhote de bicho fala, com voz adulta (KINEO-QUEM-FALA-2512);  D. chave própria: para todos desde 24/12 (dono: "Pode abrir"), com o cliente só no desenho; o 'internal' e o 'off' ficam como antes;
//   E. a tela só muda para quem recebe o campo;  F. nada de lista de contas no navegador;  G. mutantes.
import './test-support/plain-node-3012.mjs'
import { naCasa } from './test-support/dupla-abre-3012.mjs'
import { pedidoLocal } from './test-support/pedido-local-2912.mjs'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'
const ler = (f) => readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const igual = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m)
const REF = 'lib/cinematic/referenciaUnica2411.ts', BICHO = 'lib/cinematic/bichoFala2412.ts', ESC = 'lib/cinematic/escritorDeDialogo2511.ts', VIRA = 'lib/cinematic/dialogoVira2412.ts', FALA = 'lib/cinematic/falaDosPersonagens2511.ts', VOZ = 'lib/cinematic/characterVoiceAvailable.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts', ROT = 'app/api/generate-script/route.ts', SIMPLES = 'components/studio/StudioSimples.tsx', GER = 'app/(dashboard)/generate/GenerateClient.tsx', STU = 'app/(dashboard)/studio/StudioClient.tsx', PICK = 'components/studio/FilmVoicePicker.tsx', PEDIDO = 'lib/growth/studioSimples.ts'
const CRED = 'app/api/credits/route.ts', ME = 'app/api/me/credits/route.ts', CRIA = 'app/(dashboard)/studio/create/page.tsx'
const cap = (s) => s.replace(/^./, (c) => c.toUpperCase())
// falas minhas: nenhum texto de cliente
const FALAS = [['at the wooden dock', 'I found this shell first, my dear friend.'], ['holds the shell tight', 'Nobody ever gave me something this very nice.'], ['looks at the water', 'Fine. Maybe we can share it today.'], ['smiles at the sunset', 'It looks better with two of us.']]
const bruto = (role, { name = '', look = '', gender = 'man', age = 45, falas = FALAS, outro = null } = {}) => { const n = name || cap(role.split(' ').pop())
  return JSON.stringify({ speakers: [{ role, name, age, gender, look }, ...(outro ? [outro] : [])], shots: falas.map(([cue, line], i) => ({ cue: `${n} ${cue}`, lines: [{ speaker: outro && i % 2 ? outro.name || cap(outro.role) : n, line }] })) }) }

const BONS = [ // ideia, papel, resto, o que a ficha diz, a espécie, tipo, a voz
  ['An otter refuses to share a shell in a 3D cartoon', 'otter', { look: 'sleek brown fur and a red scarf' }, 'Otter, an adult male otter with sleek brown fur and a red scarf', 'otter', 'animal', /playful/],
  ['Pixar style: a grumpy old owl hates the new neighbors', 'owl', { look: 'gray feathers and round glasses' }, 'Owl, a grumpy old male owl with gray feathers and round glasses', 'owl', 'animal', /older .*grumpy/],
  ['3D cartoon: a fox named Rusty sells ice to a bear', 'fox', { name: 'Rusty', look: 'bright orange fur and a green vest' }, 'Rusty, an adult male fox with bright orange fur and a green vest', 'fox', 'animal', /ironic/],
  ['3D cartoon: a sleepy cat runs a hotel', 'sleepy cat', { look: 'cream fur and a purple bow tie' }, 'Cat, a sleepy adult male cat with cream fur and a purple bow tie', 'cat', 'animal', /lazy/],
  ['3D cartoon: a big bear bakes bread for the village', 'bear', {}, null, 'bear', 'animal', /deep|slow/],
  ['3D cartoon: a mouse chef opens a bistro', 'mouse chef', { gender: 'woman', look: 'brown fur and a white hat' }, 'Chef, an adult female chef mouse with brown fur and a white hat', 'mouse', 'animal', /high|quick/],
  ['3D cartoon: two robots fall in love in a junkyard', 'robots', { look: 'dented blue metal' }, 'Robot, a robot with dented blue metal', 'robot', 'criatura', /metallic/],
  ['3D cartoon: a strawberry dreams of being famous', 'strawberry', { look: 'shiny red skin and tiny sunglasses' }, 'Strawberry, a strawberry with shiny red skin and sunglasses', 'strawberry', 'criatura', /cheerful/],
  ['A skeleton runs a coffee shop, 3D animated', 'skeleton', { gender: 'unknown', look: 'white bones and a black apron' }, 'Skeleton, a skeleton with white bones and a black apron', 'skeleton', 'criatura', /adult/],
  ['A lazy dragon guards a pizza oven, anime', 'dragon', {}, 'Dragon, a lazy dragon with a bright red scarf', 'dragon', 'criatura', /lazy/],
  ['3D cartoon: a robot waiter hates the soup of the day', 'robot waiter', { gender: 'unknown', look: 'white shell and a blue light' }, 'Waiter, a waiter robot with white shell and a blue light', 'robot', 'criatura', /metallic/],
  ['3D cartoon of a baker who finds a note', 'baker', { gender: 'woman', look: 'curly brown hair and a white apron' }, 'Baker, a 45-year-old female baker with curly brown hair and a white apron', 'baker', 'humano', /woman's voice/],
]
const RUINS = [ // ideia, papel, resto: ninguém fala
  ['3D cartoon: a boy of 9 bakes bread', 'baker', {}],
  ['3D cartoon: a fox and a bear argue', 'fox', { outro: { role: 'bear', name: '', age: 40, gender: 'man', look: 'brown fur' } }],
  ['3D cartoon: Elon Musk argues with a robot', 'robot', {}],
  ['3D cartoon: a duck called Donald in the city', 'duck', {}],
  ['3D cartoon: Judy Hopps the rabbit in the city', 'rabbit', {}],
  ['3D cartoon: a mouse like Mickey opens a shop in the city', 'mouse', {}],
  ['3D cartoon: Snoopy the dog opens a shop in the city', 'dog', {}],
]
const FILHOTES = [ // até 25/12 a palavra solta recusava; quem diz se é criança agora é o escritor (quem_fala), e filhote de bicho fala
  ['3D cartoon: a fox cub looks for its den', 'fox', {}], ['3D cartoon: a fox, still a cub, looks for its den', 'fox', {}], ['3D cartoon: a puppy opens a bakery', 'puppy', {}], ['3D cartoon: a baby dragon sneezes fire in the kitchen', 'dragon', {}], ['3D cartoon: a little otter hides a shell', 'otter', {}], ['3D cartoon: a young owl learns to fly', 'owl', {}], ['3D cartoon: a kitten runs a hotel', 'kitten', {}], ['3D cartoon: a bear and its mom bake bread', 'bear', {}], ['3D cartoon: a girl and a fox find a shell', 'fox', {}], ['3D cartoon: a child talks to a robot', 'robot', {}], ['3D cartoon: Mia, 12, trains a dog', 'dog', {}], ['3D cartoon: a penguin on his first day of school', 'penguin', {}], ['3D cartoon: a bear on his fifth birthday opens a gift', 'bear', {}], ['3D cartoon: a dinosaur loses his first tooth at the lake', 'dinosaur', {}], ['3D cartoon: a mouse in first grade hides the cheese', 'mouse', {}], ['3D cartoon: a fox and his mother look for the den', 'fox', {}], ['3D cartoon: an eagle learns to fly in the storm', 'eagle', {}],
]

// os casos da revisão de 24/12 ("little", nome solto no meio, idade depois do papel do bicho): recusados até 25/12; hoje falam, e só o campo quem_fala os recusa, nas DUAS portas
const REVISAO = [
  ["A little fox sells ice in the city", 'fox'], ["A little fox, 45, sells ice in the city", 'fox'], ["A tiny owl, 45, sells hats in the city", 'owl'], ["A tiny owl sells hats in the city", 'owl'],
  ["A small dragon, 40, guards the oven", 'dragon'], ["A young bear, 30, enters the room", 'bear'], ["A fox, 14, sells ice in the city", 'fox'], ["A fox (12) sells ice in the city", 'fox'],
  ["An otter and his brother, 14, talk at the door", 'otter'], ["A robot, 7, talks to a baker", 'robot'], ["A fox who is 9 sells ice in the city", 'fox'], ["A fox aged 16 sells ice in the city", 'fox'],
  ["A fox tells Mia about a shell in the forest", 'fox'], ["An otter meets Mia and a bear", 'otter'], ["A dragon visits Lily with a bear", 'dragon'], ["Mia and a fox find a shell in the forest", 'fox'],
  ["A fox finds the shell in Mia's garden", 'fox'], ["A fox gets a letter from Mia in the forest", 'fox'], ["Mia's robot opens a shop in the city", 'robot'], ["Lily tells a robot about the moon", 'robot'],
  ["A baker tells Mia about a note in the shop", 'baker'], ["A friend named Mia meets a fox in the forest", 'fox'], ["A kindergartner fox, 45, talks to a baker", 'fox'], ["A kindergartner, 45, talks to a robot", 'robot'],
  ["A little sister, 45, talks to a fox", 'fox'], ["A little one, 45, talks to a bear", 'bear'], ["A fox helps a freshman in the city", 'fox'], ["An owl and a student talk in the library", 'owl'],
  ["A robot babysits in the city", 'robot'], ["A robot nanny works in the city", 'robot nanny'], ["A bear and her nephew bake bread", 'bear'], ["A fox, the youngest of the family, sells ice", 'fox'],
  ["A bear who is only 5 months old bakes bread in the city", 'bear'], ["Rose and a bear find a shell in the forest", 'bear'], ["A fox visits Daisy in the forest", 'fox'], ["Sally tells a robot about the moon", 'robot'],
  ["Rusty tells a robot about the moon", 'robot'], ["April tells a fox about the moon", 'fox'], ["A fox walks with April in the forest", 'fox'], ["A fox and Robin argue about the moon", 'fox'],
  ["Sterling teaches a robot to dance in the city", 'robot'], ["Ruby the brave tells a fox about the moon", 'fox'], ["Happy tells a fox about the moon", 'fox'], ["A fox sees the moon. Emily waves to the fox", 'fox'],
  ["A fox asks \"Mia, where is the shell\"", 'fox'], ["a fox and Mia-Rose find a shell in the forest", 'fox'], ["A fox flies to Paris with Tom in the night", 'fox'], ["A robot named Bolt meets Zoe in the city", 'robot']]
const SEGUEM = [ // e a trava não come o que é bom
  ["3D cartoon: a fox named Rusty sells ice to a bear", 'fox'], ["Rusty the fox sells ice in the city", 'fox'], ["Rusty, an old fox, sells ice in the city", 'fox'], ["Pixar style: a grumpy owl hates the neighbors in New York", 'owl'],
  ["An otter refuses to share a shell with a friend", 'otter'], ["Grumpy owl runs a hotel in the city", 'owl'], ["A French chef mouse opens a bistro in Paris on Friday", 'chef mouse'], ["A baker named Rosa finds a note in the shop. Rosa reads it", 'baker'],
  ["A fox, 45, sells ice in the city", 'fox'], ["Two robots fall in love in a junkyard on Mars", 'robots'], ["A toy robot wakes up in the shop at night", 'toy robot'], ["Foxes and bears argue about the moon in the forest", 'foxes'],
  ["Fox sells ice in the city", 'fox'], ["Lazy dragon guards a pizza oven in the city", 'dragon'], ["A robot named Bolt runs a hotel. Bolt hates the guests", 'robot'], ["3D cartoon: an otter refuses to share a shell with a friend", 'otter'],
  ["Create a 15 second Pixar style video of a grumpy cat who runs a hotel", 'cat'], ["Old wise owl gives advice to the bears in the forest", 'owl']]

async function suite(change) {
  const muda = (file, raw) => aplica(file, naCasa(file, raw))
  const aplica = (file, src) => (change && file.replaceAll('\\', '/') === change[0] ? src.split(change[1]).join(change[2]) : src)
  const load = createOfflineLoader({ source: muda }), L = (f) => load('@/' + f)
  const B = L(BICHO), E = L(ESC), V = L(VIRA), F = L(FALA), A = L(VOZ), P = L('lib/scriptParser.ts'), RU = L('lib/cinematic/referenciaUnica2411.ts'), EC = L('lib/cinematic/elencoCanonico0112.ts'), SS = L('lib/cinematic/sceneStyle.ts'), ET = L('lib/cinematic/elencoTrava.ts'), D = L('lib/cinematic/desenhoFichaRota0312.ts'), RP = L('lib/hollywood/realPeople.ts')
  const escreve = async (ideia, raw, umPersonagem = true) => { const pedidos = []; const r = await E.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', ...(umPersonagem ? { umPersonagem } : {}), chamar: async (c) => { pedidos.push(c); return raw } }); return { script: r.script, motivo: r.relato.motivo, pedidos } }
  const filme = (script, ideia) => { const segs = P.parseUserScript(script).segments, texto = [script, ideia].join('\n'), estilizado = SS.deriveStyleAnchor(ideia, '', undefined).look !== 'photoreal'; return { segs, texto, estilizado, e: V.elencoDoDialogo2412(segs, texto, { estilizado }) } }

  // ── A e B. a ideia boa fala, do roteiro ao pedido do motor ──
  for (const [ideia, papel, resto, ficha, nucleo, tipo, voz] of BONS) {
    const r = await escreve(ideia, bruto(papel, resto)); assert.ok(r.script, 'o escritor aceita: ' + ideia + ' → ' + r.motivo)
    assert.equal(r.pedidos.length, 1, 'uma chamada só'); assert.ok(!r.script.includes('NARRATOR'), 'sem narrador')
    const { segs, texto, estilizado, e } = filme(r.script, ideia); assert.ok('elenco' in e && estilizado, 'elenco: ' + ideia + ' ' + JSON.stringify(e))
    const curtas = EC.travarElencoCanonico(e.elenco, { textoDoPedido: texto, narracao: null, style: SS.deriveStyleAnchor(ideia, '', undefined), semContradicao: { intocaveis: [''] } }).elenco
    igual(curtas.map((c) => c.canonica), e.elenco.map((c) => c.canonica), 'a trava da espécie não reescreve a ficha: ' + ideia)
    const canon = ET.travarEstiloDoElenco(curtas, SS.deriveStyleAnchor(ideia, '', undefined), texto).elenco // a ficha que o ar usa: com a frase de estilo colada
    assert.ok(canon[0].canonica.startsWith(curtas[0].canonica + "; drawn in the film's own look ("), 'a ficha inteira: ' + canon[0].canonica)
    igual([canon.length, canon[0].nucleo, canon[0].tipo, canon[0].protagonista], [1, nucleo, tipo, true], 'um personagem, com a espécie e o tipo certos: ' + ideia)
    if (ficha) assert.equal(curtas[0].canonica, ficha)
    const v = F.vozDaFicha2511(canon[0], true, true); assert.match(v, voz, 'a voz: ' + v); assert.match(v, /adult|older/, 'sempre voz de adulto'); assert.doesNotMatch(v, /accent|British|Morgan|celebrity|child|kid/i)
    const snap = { version: 1, characters: canon, characterReferences: [{ nome: canon[0].nome, url: 'https://x.example/0.png' }], approvedStills: [], characterSheet: null, environmentSheet: null }
    const adm = RU.admitirReferenciaComDesenho0312('public_humano', 'c@example.org', snap, { estilizado, textoDoFilme: texto }); assert.ok(adm?.referencia, 'o rosto guardado entra: ' + ideia + ' ' + JSON.stringify(adm))
    assert.equal(D.decidirDesenhoFicha0312({ modo: 'internal', casaExata: true, estilizado, elenco: canon }).admissao, true, 'a folha do desenho aceita')
    const vozes = segs.map((s) => s.voiceover), lidas = F.lerFalas2511(vozes, F.nomesDaFala2511([adm.referencia.nomes], canon), vozes.length); assert.ok('falas' in lidas, JSON.stringify(lidas))
    assert.equal(F.admitirFalantes2511(lidas.falas, canon, canon.map((c) => [c.nome, c.nucleo]), true, true), null, 'o falante é admitido: ' + ideia)
    const g = F.geminiFaladoDoKling4({ duration: 15, resolution: '720p', aspect_ratio: '9:16', image_urls: ['https://x.example/0.png'], multi_prompt: vozes.map((_, i) => ({ duration: [4, 4, 4, 3][i], prompt: 'Wide shot. @Image1 acts. Mouth closed, no speaking.' })) }, [adm.referencia.nomes[0]], lidas.falas, [v])
    assert.ok('entrada' in g, 'o pedido sai falado: ' + JSON.stringify(g)); assert.ok(g.entrada.prompt.includes(' says: ') && g.entrada.prompt.includes(v) && /no narrator/.test(g.entrada.prompt), 'com a fala e a voz da ficha')
    const ens = (bicho) => F.ensaioDaFala2611({ pedida: true, ligada: true, ingles: true, gemini: true, estilizado, mencionaPessoaReal: RP.mentionsRealPerson, descritos: [canon[0].nome], elenco: canon, falasDosPlanos: vozes, ...(bicho ? { bicho: true } : {}) })
    igual([ens(true).veredito, ens(true).modo, ens(true).falantes], ['PASS', 'falado', [canon[0].nome]], 'o ensaio sem gasto conta a fala: ' + JSON.stringify(ens(true)))
    if (tipo !== 'humano') igual([ens(false).veredito, ens(false).motivo], ['FAIL', 'sem_elenco'], 'e só com a chave')
  }
  { const p = (await escreve(BONS[0][0], bruto('otter'))).pedidos[0].messages[0].content; assert.ok(p.includes('"look"') && /one (?:grown-up )?character|exactly one|only one/i.test(p), 'o pedido quer um personagem, com aparência') }

  // ── C. quem não fala ──
  const motivos = []
  for (const [ideia, papel, resto] of RUINS) { const r = await escreve(ideia, bruto(papel, resto)); assert.equal(r.script, null, 'não fala: ' + ideia); motivos.push(`${r.motivo} · ${ideia}`) }
  assert.equal((await escreve('3D cartoon: a duck called Donald in the city', bruto('duck'))).pedidos.length, 0, 'o óbvio nem gasta a chamada do modelo')
  assert.equal(E.falantesDoCliente2511(bruto('duck'), '3D cartoon: a duck called Donald in the city', undefined, true).motivo, 'figura', 'e na leitura dos falantes')
  if (process.env.VER) console.log(motivos.join('\n'))
  let recusados2512 = 0
  for (const [ideia, papel, resto = {}] of [...FILHOTES, ...REVISAO]) {
    const x = await escreve(ideia, bruto(papel, resto)); assert.ok(x.script, 'fala: ' + ideia + ' → ' + x.motivo)
    const crianca = bruto(papel, resto).replace('"role":', '"quem_fala":"crianca","role":'), z = await escreve(ideia, crianca), y = E.falantesDoCliente2511(crianca, ideia, undefined, true)
    // ESCRITOR-TENTATIVAS-2512: o modelo às vezes chama o filhote de criança; com papel de bicho e nenhuma criança na ideia, ele fala. Com criança na ideia, ou papel de gente, não
    const bicho = L('lib/cinematic/quemFala2512.ts').ehBicho2512(E.nucleoDoPapel2511(papel)), temCrianca = E.menorNaIdeiaDoCliente2412(L('lib/cinematic/quemFala2512.ts').semFilhote2512(ideia))
    if (bicho && !temCrianca) { assert.ok(z.script && z.pedidos.length === 1, 'o filhote fala mesmo assim: ' + ideia); continue }
    recusados2512++; igual([z.script, z.motivo, z.pedidos.length, y.motivo], [null, 'menor', 1, 'menor'], 'e a criança que o escritor aponta não fala, sem 2ª tentativa: ' + ideia) }
  assert.ok(recusados2512 >= 12, 'há casos de criança de verdade: ' + recusados2512)
  for (const [ideia, papel] of SEGUEM) { const x = await escreve(ideia, bruto(papel)); assert.ok(x.script, 'segue falando: ' + ideia + ' → ' + x.motivo) }
  { const fala = [...FALAS]; fala[0] = ['at the dock', 'Mommy, I lost the red shell today.']; assert.equal((await escreve(SEGUEM[1][0], bruto('fox', { falas: fala }))).script, null, 'a fala que soa de criança') }
  for (const p of ['dog trainer', 'ship captain', 'cat lady', 'fishmonger', 'lion man', 'dragon slayer', 'robot engineer', 'pizza chef', 'truck driver']) assert.equal(B.bichoComOficio2412(p), false, 'é gente: ' + p)
  for (const p of ['mouse chef', 'fox detective', 'robot waiter']) assert.equal(B.bichoComOficio2412(p), true, 'é o bicho: ' + p)
  const s = (voiceover, pexelsQuery = '') => ({ voiceover, pexelsQuery }), el = (secs, est = true) => { const r = V.elencoDoDialogo2412(secs, secs.map((x) => x.pexelsQuery + ' ' + x.voiceover).join('\n'), { estilizado: est }); return r.motivo ?? 'fala' }
  const raposa = 'Rusty, an adult male fox with orange fur', urso = 'Bruno, an adult male bear with brown fur', ana = 'Anna, a 40-year-old woman with red hair', beto = 'Bob, a 50-year-old man with a gray beard'
  igual([el([s('Rusty: Hi there.', raposa)]), el([s('Rusty: Hi.', 'Rusty, an adult fox cub with orange fur')]), el([s('Rusty: Hi.', raposa), s('Bruno: Hey.', urso)]), el([s('Rusty: Hi.', raposa), s('Anna: Hey.', ana)], false), el([s('Anna: Hi.', ana), s('Bob: Hey.', beto)]), el([s('Anna: Hi.', ana), s('Bob: Hey.', beto)], false), el([s('Lily: Hi.', 'Lily, a 9-year-old girl with red hair')])],
    ['fala', 'fala', 'muitos', 'muitos', 'muitos', 'fala', 'menor'], 'um personagem por filme; o filhote fala, a criança não; duas pessoas no realista seguem')
  igual([el([s('Donald: Hi there.', 'Donald, an adult male duck with a blue hat')]), el([s('Rusty: It is my first day of school.', raposa)]), el([s('Anna: Hi. It is my first day of school.', ana), s('Bob: Hey.', beto)], false)], ['conhecida', 'fala', 'fala'], 'o roteiro colado tem as mesmas travas; gente no realista fica como hoje')
  for (const c of ['Rusty, a 14-year-old fox with orange fur', 'Rusty, a fox aged 12 with orange fur', 'Mia, a little sister with red hair', 'Mia, a kindergartner with red hair']) for (const est of [true, false]) assert.notEqual(el([s(`${c.split(',')[0]}: Hi there.`, c)], est), 'fala', 'a ficha colada: ' + c)
  { const r = await escreve('3D cartoon: a duck sells hats in the city', bruto('duck', { name: 'Donald' })); assert.equal(r.script, null, 'nem o nome que o modelo escolheu') }
  for (const [i, p] of [['3D cartoon: an owl teacher drinks tea in the city', 'owl teacher'], ['3D cartoon: a duck sells hats in the city', 'duck'], ['3D cartoon: a goofy dog drives a taxi in the city', 'goofy dog']]) assert.ok((await escreve(i, bruto(p))).script, 'continua falando: ' + i)
  { const f = (canonica, x = {}) => ({ nome: 'Mara', canonica, ...x }), falas = [[{ ref: 0, texto: 'We have to go now.' }]], adm = (c, est, bicho) => F.admitirFalantes2511(falas, [c], [['Mara']], est, bicho)
    igual([adm(f('Mara, a 12-year-old girl'), true, true), adm(f('Mara, a 12-year-old girl'), true, false), adm(f('Mara, a 12-year-old girl'), false, false), adm(f('Mara, a 40-year-old woman'), true, true), adm(f('Mara, a fox cub with a red scarf', { tipo: 'animal' }), true, true)],
      ['falante_menor', 'falante_menor', 'falante_menor', null, null], 'a idade vale no desenho e no realista') }

  // ── D. chave própria: aberta a todos, o cliente só no desenho ──
  const CLI = 'cliente@example.org', CASA = L('lib/internalAccounts.ts'), casa = CASA.INTERNAL_EXACT_EMAILS[0]; assert.ok(CASA.contaDaCasaExata(casa), 'há conta da casa')
  igual([B.BICHO_FALA_2412, B.DOIS_COM_BICHO_2412, B.bichoFalaLigado2412(CLI), B.bichoFalaLigado2412(null), B.bichoFalaLigado2412(casa), B.bichoFalaLigado2412(casa, 'off'), V.naoHumanoFala2412()], ['public', 'internal', true, true, true, false, false], 'as chaves')
  igual([[CLI, true], [CLI, false], [null, false], [casa, false], [CLI, true, 'internal'], [casa, false, 'internal'], [casa, true, 'off']].map((x) => B.bichoNoFilme2412(...x)), [true, false, false, true, false, true, false], 'o cliente só no desenho; a casa também na foto')
  assert.ok(!muda(VIRA, ler(VIRA)).includes('DESENHO_FICHA_ROTA_0312'), 'abrir a folha do desenho não abre a fala')
  for (const [ideia, papel] of [['An otter refuses to share a shell', 'otter'], ['A dragon guards a pizza oven', 'dragon']]) igual([(await escreve(ideia, bruto(papel), false)).script], [null], 'sem a chave o bicho segue recusado: ' + ideia)
  igual([E.pedeUmPersonagem2412('A baker finds a note', false), E.pedeUmPersonagem2412('A baker finds a note', true), E.pedeUmPersonagem2412('A fox finds a note', false), E.pedeUmPersonagem2412('A baker and her dog find a note', false)], [false, true, true, false], 'gente no realista usa o caminho de hoje')
  const fala = (look, talk, texto = 'A baker finds a note', k = false) => A.characterVoiceAvailable(15, 'en', texto, look, k, '', talk)
  igual([fala('animated3d', false), fala('anime', false), fala('photoreal', false), fala('animated3d', true), fala('anime', true), fala('photoreal', true), fala('animated3d', true, 'x', true), A.characterVoiceAvailable(35, 'en', 'x', 'animated3d', false, '', true), A.characterVoiceAvailable(15, 'es', 'x', 'animated3d', false, '', true)], [false, false, true, true, true, true, false, false, false], 'onde a fala abre')
  igual([A.drawnFilm2412('x', 'animated3d'), A.drawnFilm2412('x', 'photoreal'), A.drawnFilm2412('3D cartoon: a fox', undefined)], [true, false, true], 'o que é desenho')
  const rota = muda(ROTA, ler(ROTA)), rot = muda(ROT, ler(ROT)), LIG = "typeof bichoFalaLigado2412 === 'function' && bichoFalaLigado2412(user.email)"
  assert.equal(rot.split(LIG).length, 2, 'o escritor pergunta pela chave na porta'); assert.ok(rot.includes('bichoNoFilme2412(user.email, desenhado2412)'), 'e, no modo, se este filme é desenho'); assert.ok(rot.includes('...(umPersonagem2412 ? { umPersonagem: true } : {})'))
  assert.ok(rota.includes('bichoDoFilme2412 ? { bicho: true } : {}'), 'o ensaio conta o bicho só com a chave'); assert.ok(rota.includes('bichoDoFilme2412 ? { estilizado: desenhado2412 } : null'), 'o elenco sabe que é desenho só com a chave'); assert.ok(rota.includes('bichoNoFilme2412(user.email, desenhado2412)'), 'uma decisão só')
  for (const f of [CRED, ME]) assert.ok(muda(f, ler(f)).includes('...(bichoFalaLigado2412(user.email) ? { cartoonTalk: true } : {})'), 'o cliente não recebe o campo: ' + f)
  assert.ok(muda(CRIA, ler(CRIA)).includes('{...(bichoFalaLigado2412(user.email) ? { cartoonTalk: true } : {})}'), 'a tela de criação recebe do servidor')

  // ── E. a tela só muda com o campo ──
  const sim = muda(SIMPLES, ler(SIMPLES))
  assert.ok(sim.includes("const drawnLook = (cartoonTalk || beforeDialogue) && showFilmStyle") && sim.includes("if (next !== 'photoreal' && !cartoonTalk) switchToNarrator(") && sim.includes("d?.cartoonTalk === true) setCartoonTalk(true)") && sim.includes("dialoguePreset ? drawnLook ?? 'photoreal' :"), 'a caixa mantém o desenho só com o campo')
  assert.ok(muda(GER, ler(GER)).includes("cartoonTalk = false,") && muda(STU, ler(STU)).includes("d?.cartoonTalk === true) setCartoonTalk(true)"), 'fechado por padrão')
  assert.ok(muda(PICK, ler(PICK)).includes('drawn = false }'), 'o texto de sempre é o padrão')

  // a caixa REAL, clicada: com o campo, o desenho escolhido fica e o pedido sai de desenho, 15 s, em inglês e com fala; sem o campo, a fala pede Realistic como hoje
  if (!change || [SIMPLES, PICK, VOZ, PEDIDO].includes(change[0])) for (const [talk, look] of [[true, 'Cartoon'], [true, 'Anime'], [true, 'Realistic'], [false, 'Cartoon']]) {
    const fontes = change ? { [change[0]]: muda(change[0], ler(change[0])) } : {}
    const t = abrir({ credito: { credits: 200, balance: 200, plan: 'pro', hasPaid: true, ...(talk ? { cartoonTalk: true } : {}) }, fontes }), Tela = t.m('components/create/StudioNaMoldura').default, botao = (n) => (p, tag) => tag === 'button' && t.texto(p.children) === n
    await t.montar(React.createElement(Tela, { caixaNova: true, showFilmStyle: true, showRecreate: false, motor: 'seedance', campanha: 'studio_simple', ideiaInicial: 'An otter refuses to share a shell with a friend' }))
    const marcado = () => ['Realistic', 'Cartoon', 'Anime', 'Narrator', 'Characters talk'].filter((n) => t.achar(botao(n))[0]?.props['aria-pressed'] === true).join('+')
    await t.clicar(botao(look), look); await t.clicar(botao('Characters talk'), 'fala')
    const fica = talk ? look : 'Realistic'; assert.equal(marcado(), fica + '+Characters talk', `${talk} ${look}`)
    const tudo = t.texto(t.um((p) => p.className === 'film-voice-picker' || /voice/i.test(p.className ?? '') && p.role === 'group', 'seletor')); assert.equal(/one or two characters/.test(tudo), talk && look !== 'Realistic', 'o aviso: ' + tudo)
    await t.clicar((p) => p['data-testid'] === 'studio-simple-generate', 'Generate'); assert.equal(t.log.pushes.length, 1); const q = pedidoLocal(t).query
    igual([q.get('voice_mode'), q.get('look'), q.get('duration'), q.get('language')], ['characters', { Realistic: 'photoreal', Cartoon: 'animated3d', Anime: 'anime' }[fica], '15', 'en'], 'o pedido')
    if (!talk) { await t.clicar(botao('Cartoon'), 'Cartoon'); assert.equal(marcado(), 'Cartoon+Narrator', 'sem o campo, escolher o desenho volta ao narrador') }
    else { await t.clicar(botao('Anime'), 'Anime'); assert.equal(marcado(), 'Anime+Characters talk', 'com o campo, trocar o estilo mantém a fala') } }

  // ── H. a ficha INTEIRA do ar, em todo estilo de desenho: o "3D" da nossa frase de estilo não é idade; o ensaio e o envio dizem o mesmo ──
  { const URL = 'https://x.example/0.png', dita = [[{ ref: 0, texto: 'We have to go now.' }]]
    const portas = (c, estilizado, texto = '', bicho = true) => { const snap = { version: 1, characters: [c], characterReferences: [{ nome: c.nome, url: URL }], approvedStills: [], characterSheet: null, environmentSheet: null }
      const a = RU.admitirReferenciaComDesenho0312('public_humano', 'c@example.org', snap, { estilizado, textoDoFilme: texto }); return [F.admitirFalantes2511(dita, [c], [[c.nome, c.nucleo]], estilizado, bicho), a?.referencia ? null : a?.motivo ?? 'nada'] }
    const comEstilo = (c, style) => ET.travarEstiloDoElenco([c], style, '').elenco[0]
    const lontra = { nome: 'Otter', nucleo: 'otter', tipo: 'animal', protagonista: true, origem: 'autor', canonica: 'Otter, an adult male otter with sleek brown fur and a red scarf' }
    const robo = { ...lontra, nome: 'Robot', nucleo: 'robot', tipo: 'criatura', canonica: 'Robot, a robot with dented blue metal' }, padeira = { ...lontra, nome: 'Baker', nucleo: 'baker', tipo: 'humano', canonica: 'Baker, a 45-year-old female baker with curly brown hair and a white apron' }
    const ESTILOS = [['animated3d'], ['anime'], [undefined, '3D cartoon'], [undefined, 'dark moody 3D cartoon'], [undefined, '2D cartoon'], [undefined, 'voxel blocky 3D game style'], [undefined, 'dark voxel blocky 3D game style'], [undefined, 'anime'], [undefined, 'watercolor storybook illustration'], [undefined, 'Pixar style'], [undefined, 'claymation'], [undefined, '4K 3D animation']].map(([look, t = '']) => SS.deriveStyleAnchor(t, '', look))
    ESTILOS.push(...['flat 2D line animation, clean outlines, even stroke weight', 'crisp 4K 3D animated look', '2D and 3D mixed look', 'sharp 8K render, 3D shapes'].map((lookPhrase) => ({ look: 'animated3d', suffix: '', lookPhrase })))
    assert.ok(new Set(ESTILOS.map((s) => s.lookPhrase)).size >= 9 && ESTILOS.filter((s) => /\b[23]D\b/.test(s.lookPhrase)).length >= 10, 'estilos de verdade')
    for (const st of ESTILOS) for (const c of [lontra, robo, padeira]) { const cheia = comEstilo(c, st); assert.ok(cheia.canonica.includes(st.lookPhrase), 'a frase de estilo entrou: ' + cheia.canonica); igual(portas(cheia, true), [null, null], 'fala no ensaio e no envio: ' + cheia.canonica) }
    const RECUSA = ['Otter, 3', 'Otter, 3, an otter', 'Otter, a 3 year old otter', 'Otter, a 3-year-old otter', 'Otter, an otter aged 3', 'Otter, an adult male otter, 14, with a red scarf', 'Otter, an adult male otter (12) with a red scarf', 'Otter, an otter of 9', 'Otter, an otter who just turned 16', 'Otter, an otter, 3 months old', 'Otter, an otter held by a 7-year-old boy']
    for (const st of ESTILOS) for (const canonica of RECUSA) igual(portas(comEstilo({ ...lontra, canonica }, st), true), ['falante_menor', 'desenho_menor'], 'idade continua barrando: ' + canonica + ' | ' + st.lookPhrase)
    for (const st of ESTILOS) for (const canonica of ['Baker, a 12-year-old baker', 'Baker, a 45-year-old baker, 12', 'Baker, a baker', 'Baker, 3']) igual(portas(comEstilo({ ...padeira, canonica }, st), true), ['falante_menor', 'desenho_menor'], 'gente: ' + canonica)
    for (const lookPhrase of ['Mia, 7, stylized 3D animated film look', 'stylized 3 D look', '3D old look', 'aged 3, 3D look', '3 stylized look', '5D look', '13D look', '3Dx 3']) igual(portas(comEstilo(lontra, { look: 'animated3d', suffix: '', lookPhrase }), true), ['falante_menor', 'desenho_menor'], 'dentro da frase só a medida sai: ' + lookPhrase)
    for (const canonica of [lontra.canonica + '; 3D', lontra.canonica + "; drawn in the film's own look (3D), 3"]) igual(portas({ ...lontra, canonica }, true), ['falante_menor', 'desenho_menor'], 'fora da nossa frase nada muda: ' + canonica)
    const cheia = comEstilo(padeira, SS.deriveStyleAnchor('', '', 'animated3d')) // a função comum fica como era: é ela que o filme do cliente usa
    igual([RU.pareceMenor2511(cheia), RU.pareceMenor2511(padeira), portas(cheia, true, '', false)[0]], [true, false, 'falante_menor'], 'sem a chave da casa, a leitura de antes') }

  // ── F. a lista de contas não vai para o navegador ──
  if (!change) { const vistos = new Set(), acha = (de, alvo) => { const b = alvo.startsWith('@/') ? alvo.slice(2) : alvo.startsWith('.') ? path.posix.join(path.posix.dirname(de), alvo) : null; return b && [b, b + '.ts', b + '.tsx', b + '/index.ts', b + '/index.tsx'].find((f) => /\.tsx?$/.test(f) && existsSync(f)) }
    const anda = (f) => { if (!f || vistos.has(f)) return; vistos.add(f); for (const m of ler(f).matchAll(/^(?:import|export)\s+(?!type\b)(?:[^'"\n;]|\n(?!import|export))*?from\s+['"]([^'"]+)['"]/gm)) anda(acha(f, m[1])) }
    for (const f of [SIMPLES, GER, STU, PICK]) anda(f)
    assert.ok(vistos.size > 40, 'o passeio andou: ' + vistos.size); for (const f of [BICHO, 'lib/internalAccounts.ts']) assert.ok(!vistos.has(f), 'fora do navegador: ' + f) }
}

await suite(null)
if (process.env.SO_A_SUITE) process.exit(0)
const mutantes = [
  [BICHO, "BICHO_FALA_2412: ModoBichoFala2412 = 'public'", "BICHO_FALA_2412: ModoBichoFala2412 = 'internal'"], [BICHO, '(desenhado || contaDaCasaExata(email))', 'true'],
  [BICHO, "DOIS_COM_BICHO_2412: ModoDoisComBicho2412 = 'internal'", "DOIS_COM_BICHO_2412: ModoDoisComBicho2412 = 'public'"],
  [BICHO, "if (!antes || GENTE_QUE_LIDA_COM.test(ultima)) return false", 'if (!antes) return false'],
  [BICHO, "'strawberry ", "'"], [BICHO, "'skeleton ", "'"],
  [ESC, ' || bichoComOficio2412(papel)', ''],
  [ESC, 'if (travado) return { script: null', 'if (false) return { script: null'],
  [ESC, 'if (travado) return { motivo: travado }', ''],
  [ESC, 'if (recusado2512 && !filhote2512 && !(decisao && recusado2512 === \'menor\')) return { motivo: recusado2512 }', ''],
  [ESC, 'if (!estrutural && bicho && soaDeCrianca2412(', 'if (false && soaDeCrianca2412('],
  [VIRA, "if (bicho && (bicho.estilizado || elenco.some((f) => f.tipo !== 'humano'))) {", 'if (false) {'],
  [CRED, '...(bichoFalaLigado2412(user.email) ? { cartoonTalk: true } : {})', 'cartoonTalk: true'],
  [ME, '...(bichoFalaLigado2412(user.email) ? { cartoonTalk: true } : {})', 'cartoonTalk: true'],
  [CRIA, '{...(bichoFalaLigado2412(user.email) ? { cartoonTalk: true } : {})}', 'cartoonTalk'],
  [SIMPLES, "if (next !== 'photoreal' && !cartoonTalk) switchToNarrator(", "if (false) switchToNarrator("],
  [SIMPLES, "dialoguePreset ? drawnLook ?? 'photoreal' :", "dialoguePreset ? 'photoreal' :"],
  [PEDIDO, "p.voiceMode === 'characters' && p.look && p.lingua", "p.voiceMode === 'characters' && p.look === 'photoreal' && p.lingua"],
  [GER, 'cartoonTalk = false,', 'cartoonTalk = true,'],
  [ROT, '...(umPersonagem2412 ? { umPersonagem: true } : {})', 'umPersonagem: true'],
  [FALA, ": !falanteAdulto2511(ficha, ditas)) return 'falante_menor'", ": !estilizado && !falanteAdulto2511(ficha, ditas)) return 'falante_menor'"],
  [FALA, 'ficha = bicho ? semMedidaDeEstilo2412(f) : f', 'ficha = f'], [FALA, 'ficha = bicho ? semMedidaDeEstilo2412(f) : f', 'ficha = semMedidaDeEstilo2412(f)'],
  [REF, 'pareceMenor2511(semMedidaDeEstilo2412(c))', 'pareceMenor2511(c)'],
  [REF, "(frase) => frase.replace(/(?<![\\p{L}\\p{N}.,:-])(?:[23]D|[48]K)(?![\\p{L}\\p{N}]|[\\s-]*old(?!\\p{L}))/gu, 'drawn')", "() => ''"],
  [REF, '(?:[23]D|[48]K)', '(?:[23]D?|[48]K)'], [REF, '|[\\s-]*old(?!\\p{L})', ''],
]
let mortos = 0
for (const m of mutantes) { assert.ok(naCasa(m[0], ler(m[0])).split(m[1]).length >= 2, 'mutante não aplica: ' + m[1]); await assert.rejects(suite(m), undefined, 'SOBREVIVEU: ' + m[1]); mortos++ }
console.log(`PASS KINEO-BICHO-FALA-2412 · ${BONS.length} ideias falam · ${RUINS.length} não falam · ${mortos}/${mutantes.length} mutantes mortos`)

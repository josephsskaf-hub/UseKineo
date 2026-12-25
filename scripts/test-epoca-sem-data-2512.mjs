// KINEO-EPOCA-SEM-DATA-2512 — a história antiga sem ano ganha época com nome e roupa; objeto antigo e história que só cita a Bíblia saem iguais. Offline, frases inventadas.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/epocaSemData2512.ts', DATA = 'lib/cinematic/epocaPorCena2512.ts', PL = 'lib/kling4QuatroPlanos.ts', TRAVA = 'lib/cinematic/elencoTrava.ts', K4 = 'lib/cinematic/cenaKling4.ts'
const carrega = (troca) => createOfflineLoader({ source: (r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 80))
  return t.replace(troca[1], () => troca[2])
} })
const P = (...linhas) => linhas.map(([pexelsQuery, voiceover]) => ({ pexelsQuery, voiceover }))
const M = 'medieval times', V = 'ancient biblical times', J = 'the first century'
const COM = {
  'ofício colado ao adjetivo': [P(['medieval baker at oven', 'A baker finds a coin inside the bread.'], ['village street', 'He runs after the stranger.']), [M, M]],
  'ofício antes do adjetivo, em português': [P(['forja medieval', 'Um ferreiro medieval ouve batidas na noite.'], ['fogo', 'Ele abre a porta.']), [M, M]],
  'ofício antes do adjetivo, em espanhol': [P(['medieval blacksmith forge', 'Un herrero medieval escucha golpes en la noche.'], ['forge fire', 'Abre la puerta.']), [M, M]],
  'praça medieval': [P(['medieval town square', 'Everyone here hears what you think.'], ['young woman in tavern', 'Only Lena is silent.']), [M, M]],
  'castelo medieval que hoje é visto': [P(['medieval castle siege', 'The king refused to leave.'], ['castle ruins today', 'Today, grass grows there.']), [M, null]],
  'Davi e Golias em espanhol': [P(['giant warrior statue', 'Todos temían a Goliat.'], ['shepherd with sling', 'Pero David, un pastor, tomó una piedra.']), [V, V]],
  'Lázaro em português': [P(['rock tomb', 'Quatro dias depois, Jesus chegou ao túmulo de Lázaro.'], ['crowd', 'Ele saiu andando.']), [J, J]],
  'Moisés': [P(['desert', 'Moses raised his staff.'], ['sea waves', 'The Red Sea opened.']), [V, V]],
  'século escrito': [P(['11th century harbor', 'A fleet waited for the wind.'], ['ships', 'It never came.']), ['the 11th century', 'the 11th century']],
  'Roma antiga': [P(['crowded forum', 'In ancient Rome, one baker fed a legion.'], ['oven', 'He never slept.']), ['ancient Rome', 'ancient Rome']],
  'Japão feudal': [P(['snowy path', 'In feudal Japan, a messenger ran for nine days.'], ['gate', 'Nobody opened.']), ['feudal Japan', 'feudal Japan']],
}
const SEM = {
  'nomes bíblicos na pista de skate': P(['skateboard park', 'David faced a giant named Goliath on the ramp.'], ['skateboard trick', 'He landed it.']),
  'nomes bíblicos na quadra': P(['basketball court', 'Samson grew his hair and Delilah cut it before the final.'], ['crowd cheering', 'He missed every shot.']),
  'receita de padeiro medieval': P(['bakery counter', 'This medieval baker recipe still works today.'], ['bread loaf', 'You only need flour.']),
  'taverna medieval de hoje': P(['restaurant kitchen', 'The chef opened a medieval tavern in Dallas.'], ['burger plate', 'The line went around the block.']),
  'ferreiro medieval no museu': P(['museum guide', 'A medieval blacksmith made this lock.'], ['old lock', 'Nobody has opened it since.']),
  'história inventada que só cita a Bíblia': P(['kitchen at night', 'Grandma reads the Bible about David and Goliath.'], ['old book', 'She smiles.']),
  'oração de hoje': P(['city bus', 'He prays to Jesus on the bus, like the disciples did.'], ['street', 'Then his phone rings.']),
  'nome sozinho no campo': P(['man walking in a field', 'David lost his hat in the rain.'], ['old dog', 'Moses barked twice and found it.']),
  'nome sozinho': P(['skate park', 'David learned to skate in a week.'], ['ramp', 'His friend Moses filmed it.']),
  'Jesus sozinho': P(['sunrise', 'Jesus loves you.'], ['field', 'Never forget it.']),
  'estátua de Davi': P(['marble', 'The statue shows David before he met Goliath.'], ['gallery', 'He looks calm.']),
  'mapa antigo': P(['old library', 'An ancient map was hidden in a wall.'], ['medieval scrolls', 'Nobody could read it.']),
  'reflexo antigo': P(['skin close up', 'Goosebumps are an ancient response.'], ['ancient human survival', 'They made us look bigger.']),
  'castelo achado por radar': P(['dublin street', 'A hidden medieval castle lay below.'], ['archaeologist with tools', 'Archaeologists found it with radar.']),
  'tumba egípcia e o mel': P(['ancient egyptian tombs', 'Honey never spoils.'], ['jar on shelf', 'It has almost no water.']),
  'medieval citado uma vez no meio': P(['designer at work', 'This lamp has a strange shape.'], ['medieval castle', 'It copies a tower.'], ['shop', 'People love it.']),
}
// o ataque da CEO (25/12) e as levas novas: curiosidade que só cita o passado, lugar antigo visto hoje, jogo, sonho, fantasia, objeto
const SO_CITA = {
  "dobradiça": [["inventor at bench","He wanted a stronger hinge."],["medieval castle gate","The answer was in an old gate."],["workshop","He copied it."]],
  "achado": [["medieval castle walls","Archaeologists opened a sealed door."],["stairs","They were the first in centuries."]],
  "música": [["village street","The Middle Ages gave music its first rules."],["old gate","Many of them survived."]],
  "lei antiga": [["village street","In the Middle Ages, a man could be jailed for a song."],["old gate","The law changed later."]],
  "jogo na floresta": [["forest path","In this game, a knight explores a medieval village."],["river","Level two is harder."]],
  "escritório": [["woman at office desk","In ancient Rome, a slave carried this message."],["woman typing","She sends it in a second."]],
  "coruja": [["owl on branch","Since ancient times, owls have been a symbol of wisdom."],["owl flying at night","Their wings make no sound."],["owl eyes close-up","They see in the dark."]],
  "mel": [["honey jar","Honey from ancient times is still safe to eat."],["bee on flower","Bees remove almost all the water."],["honey spoon","Nothing can grow in it."]],
  "gato no Egito": [["cat sleeping on sofa","Ancient Egypt worshipped cats."],["cat playing","Your cat has not forgotten."],["cat on keyboard","It still expects to be served."]],
  "sal": [["salt shaker","In ancient Rome, salt was worth its weight in gold."],["salt on fries","Now it costs almost nothing."]],
  "xadrez": [["chess board","The Middle Ages gave chess its queen."],["chess players in park","She is the strongest piece on the board."]],
  "capacete viking": [["viking helmet","Viking warriors never wore horned helmets."],["opera stage","An opera costume started the myth."]],
  "castelo hotel": [["castle at sunset","This medieval castle has 200 rooms."],["woman in lobby","You can sleep in the tower tonight."]],
  "oração": [["man praying in car","Moses parted the Red Sea."],["man driving","Your problem is smaller than that."]],
  "cidade medieval hoje": [["medieval town street","This medieval town has no cars."],["bakery","The baker opens at five."]],
  "garfo": [["fork on table","Medieval kings ate with their hands."],["fancy restaurant","The fork arrived much later."]],
  "perfume": [["perfume bottle","In ancient Egypt, a queen bathed in milk."],["bathroom shelf","Now it comes in a bottle."]],
  "cafe": [["coffee cup","In the Middle Ages, a man could be jailed for drinking this."],["barista","Today it is everywhere."]],
  "polvo": [["octopus swimming","In ancient Greece, sailors feared it."],["octopus eyes","It has three hearts."]],
  "muralha": [["medieval walls drone shot","These walls are twelve meters thick."],["street market","Locals sell fruit here every Sunday."]],
  "fantasia": [["kids at party","A boy dressed as a medieval knight wins the prize."],["candy bowl","Everyone claps."]],
  "livro": [["open notebook","My new novel is set in ancient Rome."],["laptop","I write at night."]],
  "jogo": [["gamer with headset","In this game, a knight explores a medieval village."],["monitor glow","Level two is harder."]],
  "cidade20": [["old european street","This 14th century town still has its gate."],["cafe","Try the soup."]],
  "seculoComida": [["pasta plate","In the 13th century, a merchant brought noodles home."],["fork twirl","Or so they say."]],
  "davi": [["man at gym","David beat Goliath."],["man lifting","So can you."]],
  "noe": [["rainy window","Noah built the ark before the flood."],["desk","Your plan needs time too."]],
  "frase": [["sunset","In ancient times, a king asked for one true sentence."],["mountain","This too shall pass."]],
  "sonho": [["girl sleeping","She dreams of a medieval village."],["morning window","Her alarm rings."]],
  "pao": [["bread loaf","In ancient Rome, a baker signed every loaf."],["bread oven","The stamp survived."]],
  "torre": [["medieval tower at sunset","It is one of the oldest in the valley."],["stairs","It has 300 steps."]],
  "samurai": [["sword close-up","In feudal Japan, a warrior named his sword."],["steel texture","The blade had two metals."]],
  "doutor": [["doctor in lab","In the Middle Ages, a doctor used leeches."],["patient","Medicine changed."]],
  "guia": [["tour guide street","A guide walks through the medieval town."],["tourists","They take photos."]],
}
const HISTORIA = {
  "vila medieval": [["medieval village","A blacksmith hears a knock at midnight."],["forge at night","He opens the door."],["sword","The sword is glowing."]],
  "Lázaro": [["tomb","Lazarus had been dead for four days."],["crowd","Jesus told them to move the stone."],["man walking","He walked out."]],
  "viking": [["viking ship storm","The storm took half the crew."],["viking village","She waited on the shore."]],
  "cavaleiro": [["medieval knight in rain","He lost the battle and the road home."],["campfire","A stranger offered him bread."]],
  "roma": [["roman street crowd","In ancient Rome, one baker fed a legion."],["oven fire","He never slept."]],
  "vitoriana": [["victorian london street fog","A girl sold matches on the corner."],["window light","Nobody stopped."]],
  "moises": [["desert crowd","Moses raised his staff."],["sea waves","The Red Sea opened."]],
  "golias": [["giant warrior","Everyone feared Goliath."],["shepherd with sling","David picked up five stones."]],
  "seculo": [["11th century harbor","A fleet waited for the wind."],["ships","It never came."]],
  "semMarca": [["","In a medieval village, a blacksmith hears a knock at midnight."],["","He opens the door."]],
  "pt": [["vila medieval","Um menino encontra uma pedra dourada."],["caverna","Ele entra sozinho."]],
  "cerco": [["medieval castle siege","For forty days, the king ate bread."],["wall at night","On the last one, he opened the gate."]],
  "egito": [["desert temple crowd","In ancient Egypt, a boy carried water to the queen."],["river","He never spilled a drop."]],
  "russo": [["medieval royal wedding","Анна вышла замуж за короля."],["old castle","Она умела писать."]],
  "vik": [["viking warrior face","He swore an oath to the sea."],["storm","The sea answered."]],
}
const G = (partes) => partes.map((_, i) => [i])
const FICHA = { tipo: 'humano', nome: 'Lena', canonica: 'Lena, exactly as the author wrote; appearance anchors: long dark brown braids, light skin, wearing olive green jacket and pants; a real person filmed in photorealistic live action' }
const texto = (partes) => partes.map((p, i) => `PART ${i + 1}: [Pexels: ${p.pexelsQuery}] ${p.voiceover}`).join('\n')
function prova(troca) {
  const L = carrega(troca), S = L(MOD), D = L(DATA)
  const le = (partes) => { const falas = partes.map((p) => p.voiceover); return S.epocasSemData2512({ partes, falas, grupos: G(partes), datas: D.epocasDoFilme2512({ partes, falas, grupos: G(partes) }) }) }
  for (const [nome, [partes, quero]] of Object.entries(COM)) assert.deepEqual([...(le(partes) ?? [])].map((e) => e?.nome ?? null), quero, nome)
  for (const [nome, partes] of Object.entries(SEM)) {
    assert.equal(le(partes), null, nome)
    assert.equal(S.fichaSemData2512(FICHA, texto(partes)), FICHA, 'ficha: ' + nome)
  }
  for (const [nome, l] of Object.entries(SO_CITA)) { const p = P(...l); assert.equal(le(p), null, nome); assert.equal(S.fichaSemData2512(FICHA, texto(p)), FICHA, 'ficha: ' + nome) }
  for (const [nome, l] of Object.entries(HISTORIA)) assert.ok(le(P(...l))?.every(Boolean), nome)
  // cena de bicho, comida ou objeto numa história de época: leva a época, nunca gente vestida
  const ep = le(P(...HISTORIA['vila medieval']))[0]
  for (const v of ['A sword glows on an anvil.', 'A loaf of bread on a table.', 'An owl sits on a branch.']) { const x = S.vestirEpocaSemData2512(v, ep, '', v); assert.match(x, /Period setting: medieval times\.$/); assert.doesNotMatch(x, /People in the shot/) }
  assert.match(S.vestirEpocaSemData2512('A blacksmith opens the door.', ep, '', 'A blacksmith opens the door.'), /People in the shot wear period-accurate medieval/)
  // o plano: sai a frase vaga, entra a época com nome e roupa, sem lugar inventado e sem negação
  const vaga = ', period piece set strictly in the historical era being narrated: every person, building, street, vehicle and object belongs to that exact time — period clothing, period architecture and period transport only, as it really looked then'
  const plano = 'Film visual medium: photorealistic. Named character in this shot: Lena, a woman in her thirties, wearing an olive jacket and plain trousers — clearly visible in frame. A crowd fills the square' + vaga + ', 9:16 vertical framing'
  const e = le(COM['praça medieval'][0])[0], v = S.vestirEpocaSemData2512(plano, e, 'A square.')
  assert.match(v, / Period setting: medieval times\. People in the shot wear period-accurate medieval clothing true to their own place and role, such as wool tunics, linen shirts and cloaks, with period props\.$/)
  assert.doesNotMatch(v, /being narrated|olive jacket|trousers/); assert.match(v, /Lena, a woman in her thirties, wearing period-accurate medieval clothing — clearly visible/)
  for (const [partes] of Object.values(COM)) for (const x of le(partes) ?? []) if (x) assert.doesNotMatch(S.vestirEpocaSemData2512('A crowd.', x), /\b(?:no|not|never|without|Judea|Europe|Israel)\b/i)
  assert.match(S.vestirEpocaSemData2512(plano, e, 'Lena wears a jacket.'), /olive jacket and plain trousers/) // a roupa do autor manda
  const vazia = S.vestirEpocaSemData2512('A stone tower. No people, no human figures and no faces anywhere in this shot.', e); assert.match(vazia, /Period setting: medieval times\.$/); assert.doesNotMatch(vazia, /People in the shot/)
  assert.equal(S.vestirEpocaSemData2512(plano, null), plano); assert.equal(S.vestirEpocaSemData2512(v, e, 'A square.'), v)
  // cenário de outra cultura: nada de túnica europeia
  assert.equal(le(P(['medieval market in Baghdad', 'A scholar counted the stars.'], ['tower', 'He was right.']))[0].roupa, '')
  // a época chega ao texto curto do motor
  const curto = L(K4).promptDaCenaKling4(v, { look: 'photoreal', lookPhrase: 'photorealistic, ultra-detailed', suffix: '' }, 0); assert.match(curto, /Period setting: medieval times\./)
  // cena longa: no limite de 512 a linha de roupa cede, a época e a ação ficam
  const acao = 'A young messenger runs down the hill holding a sealed box above his head, slips in the mud, gets up again and reaches the heavy gate exactly as two guards begin to close it for the night.'
  const est = L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('photoreal story'), longo = L(K4).promptDaCenaKling4(S.vestirEpocaSemData2512(L('lib/cinematic/visualPromptPolicy.ts').buildClassicVisualPrompt(acao, { mode: 'character_story', style: est, aspect: '9:16' }) + ' ', e), est, 1)
  assert.ok(longo.length <= 512 && longo.includes(acao.slice(0, -1)) && longo.includes('Period setting: medieval times.'), longo)
  // a ficha: sai a roupa de hoje que nós inventamos; a do autor e a túnica ficam
  const T = L(TRAVA), estilo = { look: 'photoreal', lookPhrase: 'photorealistic' }
  const f = T.travarEstiloDaFicha(FICHA, estilo, texto(COM['praça medieval'][0])).canonica; assert.doesNotMatch(f, /jacket|pants/); assert.match(f, /light skin, wearing period-accurate medieval clothing; a real person/)
  assert.match(T.travarEstiloDaFicha(FICHA, estilo, texto(COM['praça medieval'][0]) + ' Lena wears a green jacket.').canonica, /olive green jacket and pants/)
  const manto = { ...FICHA, canonica: 'David, wearing simple beige robe; a real person' }; assert.equal(S.fichaSemData2512(manto, texto(COM['Davi e Golias em espanhol'][0])), manto)
  const bicho = { ...FICHA, tipo: 'animal' }; assert.equal(S.fichaSemData2512(bicho, texto(COM['praça medieval'][0])), bicho)
  // com ano no roteiro, quem manda é a época de sempre
  const ano = P(['medieval town', 'In 1304, the gate fell.'], ['wall', 'Nobody slept.']); assert.equal(le(ano), null); assert.equal(S.fichaSemData2512(FICHA, texto(ano)), FICHA)
}
prova()
const contra = [
  [MOD, "ModoEpocaSemData2512 = 'public'", "ModoEpocaSemData2512 = 'off'"],
  [MOD, "= CENA_DE_HOJE.test(unidades.map((u) => u.marca).join('. ')) || SO_CITA", '= SO_CITA'], // CEO: David e Goliath na pista de skate
  [MOD, 'medieval ${OFICIO_ANTIGO}|', ''],
  [MOD, '${OFICIO_ANTIGO_PT_ES} medieval|', ''],
  [MOD, 'return OFICIO_AGE.test(falas) || ', 'return '],
  [MOD, ' || SO_CITA.test(tudo) || ', ' || '],
  [MOD, 'LUGAR_HOJE.test(falas) || ', ''],
  [MOD, 'FAZ_DE_CONTA.test(`${marcas}. ${falas}`) || ', ''],
  [MOD, ' || CENA_DE_HOJE.test(marcas)', ''],
  [MOD, ' && !COSTUME.test(f)', ''],
  [MOD, 'diz(f) && UMA_PESSOA.test(f)', 'diz(f)'],
  [MOD, '(!u.marca.trim() || visualMostraPessoa(u.marca) || LUGAR_DE_HISTORIA.test(u.marca))\n    && ', ''],
  [MOD, ' && (visual == null || visualMostraPessoa(visual) || TEM_GENTE.test(visual))', ''],
  [MOD, '!passaNaEpoca(unidades, (t) => /(?:st', 'false && !passaNaEpoca(unidades, (t) => /(?:st'],
  [MOD, 're(a).test(tudo) && re(b).test(tudo)', 're(a).test(tudo)'],
  [MOD, "OBRA_DE_ARTE.test(unidades.map((u) => u.fala).join(' ')) || ", ''],
  [MOD, '  if (FILME_DE_HOJE.test(tudo)) return null\n', ''],
  [MOD, 'if (!lidas[0] && lidas.filter(Boolean).length < 2) return null', ''],
  [MOD, 'hoje[i] ? null : e ?? doFilme', 'e ?? doFilme'],
  [MOD, ".replace(TRAVA_VAGA, '')", ''],
  [MOD, 'const outraCultura = OUTRA_CULTURA.test(tudo)', 'const outraCultura = false'],
  [MOD, "f.tipo !== 'humano' || ROUPA_DO_AUTOR.test(String(textoDoPedido ?? ''))", "f.tipo !== 'humano'"],
  [MOD, 'const gente = !p.includes(SEM_GENTE)', 'const gente = true'],
  [TRAVA, 'const f2512 = fichaSemData2512(f, textoDoPedido)', 'const f2512 = f'],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
const rota = fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8').replace(/\r\n/g, '\n')
const tem = (t) => assert.equal(rota.split(t).length, 2, 'rota: ' + t.slice(0, 90))
tem("semData2512 && (semData2512[i] || !epocas2512) ? '' : epocas2512?.variasDatas ?"); tem('datas: epocas2512 })')
tem('semData2512 && !epocaVisual) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = vestirEpocaSemData2512(classicScenePrompts[i], semData2512[i], prompt, scenes[i].aiPrompt || scenes[i].stockSearchQuery ||')
assert.ok(rota.indexOf('= vestirEpocaSemData2512(') > rota.indexOf('const elencoEpoca = prepararQualidadeDoFilme('), 'a época entra depois do elenco')
console.log(`ok: época sem data (${Object.keys(COM).length} com época e ${Object.keys(HISTORIA).length} histórias do ataque, ${Object.keys(SEM).length + Object.keys(SO_CITA).length} iguais, ${contra.length}/${contra.length} contraprovas reprovadas)`)

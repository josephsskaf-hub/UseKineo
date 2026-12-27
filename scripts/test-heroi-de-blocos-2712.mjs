// HEROI-DE-BLOCOS-2712 — guardião offline da peça: quem é o herói do pedido de blocos, a ficha e as cenas dele, o avatar que não é apresentador e a limpeza de estilo. Módulos reais, histórias inventadas.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { CHAVE, comTrocas, DESLIGADA } from './test-support/filme-de-blocos-2712.mjs'

const PECA = 'lib/cinematic/heroiDeBlocos2712.ts', EST = 'lib/cinematic/estiloBlocos2412.ts', CENA = 'lib/cinematic/sceneStyle.ts', ACAO = 'lib/cinematic/acaoInteira2412.ts'
const mundo = (trocas = []) => { const L = createOfflineLoader({ source: comTrocas(trocas) }); return { H: L(PECA), Y: L(CENA), A: L(ACAO), V: L('lib/cinematic/visualMode.ts'), O: L('lib/cinematic/outrosNomes2612.ts'), P: L('lib/cinematic/planoFiel2612.ts') } }
const p = (role, x = {}) => ({ name: null, role, role_text: role, kind: 'human', species: null, species_text: null, ...x }), lido = (protagonist, ...supporting) => ({ protagonist, supporting })
const no = (g, historia, leitor, elenco = []) => g.H.noJogoDeBlocos2712({ historia, ideia: historia, leitor, elenco })
const TODOS = 'bacon hair,avatar,character,player'

// [história, o que o leitor da casa respondeu (null = não respondeu), "palavra|nome|outras palavras que são ele|há outra pessoa?"], ou null = não há um herói boneco
const QUEM = [
  ['A Roblox noob finds a key. The noob opens the door.', null, 'noob|the noob||outro'],
  ['A Roblox noob finds a key. The noob opens the door.', lido(p('noob')), `noob|the noob|${TODOS}|só`],
  ['A Roblox player with a bacon hair avatar walks into the harbor. A dragon lands. The noob pulls out a flute.', lido(p('player'), p('dragon', { kind: 'creature' })), 'player|the player|avatar|outro'], // "The noob" sem prova de que é ele: fica como está
  ['Dieser Roblox-Spieler ist ein schlimmer Noob. Der Noob öffnet die Tür.', lido(p('player', { role_text: 'Roblox-Spieler' })), 'player|the player|bacon hair,noob,avatar,character|só'],
  ['My Roblox avatar falls into the lava. The avatar climbs out.', lido(p('avatar')), 'avatar|the avatar|bacon hair,noob,character,player|só'],
  ['Un personaje de Roblox pierde su sombrero. El personaje corre.', lido(p('character', { role_text: 'personaje' })), 'character|the character|bacon hair,noob,avatar,player|só'],
  ['Нуб из Роблокс нашёл корону. Нуб бежит.', lido(p('noob', { role_text: 'нуб' })), `noob|the noob|${TODOS}|só`],
  ['شخصية من روبلوكس تسقط من الجزيرة.', lido(p('character', { role_text: 'شخصية' })), 'character|the character|bacon hair,noob,avatar,player|só'],
  ['A noob named Zip finds a map in a Roblox world. Zip digs.', lido(p('noob', { name: 'Zip' })), `noob|Zip|noob,${TODOS}|só`],
  ['Zip is a Roblox noob who lost his hat. The noob cries.', lido(p(null, { name: 'Zip' })), `noob|Zip|noob,${TODOS}|só`],
  // um grupo não tem um rosto só; quem o leitor leu como herói é outro ser
  ['Two Roblox noobs race through an obby.', lido(p('noob')), null], ['The noobs of this Roblox server build a tower.', null, null],
  ['A Roblox boy meets a noob in the lobby. The noob laughs.', lido(p('boy'), p('noob')), null], ['A Roblox boy meets a noob in the lobby. The noob laughs.', null, null], ['A Roblox king opens a gate. A noob bows.', lido(p('king'), p('noob')), null], ['A Roblox noob sleeps at the gate. A tiny dragon flies to the moon and back.', lido(p('dragon', { kind: 'creature' }), p('noob')), null],
  // outra pessoa na história: a palavra não vira ele, e "he" pode ser dela
  ['A noob and a pro race through an obby. The pro trips. The noob wins.', lido(p('noob'), p('pro')), 'noob|the noob||outro'],
  ['A noob joins a Roblox server. Another player steals his sword. The player laughs.', lido(p('noob')), 'noob|the noob||outro'],
  ['A Roblox noob builds a robot character. The character wakes up.', lido(p('noob')), 'noob|the noob||outro'],
  ['Zip and Zap, two Roblox noobs, race. The noob falls.', lido(p('noob', { name: 'Zip' }), p('noob', { name: 'Zap' })), 'noob|Zip||outro'],
  ['A Roblox noob walks in. An old wizard waves.', lido(p('noob'), p('wizard')), 'noob|the noob||outro'],
  // sem prova, a outra palavra de boneco pode ser outra pessoa: o nome não se junta e o "he" não se resolve. O leitor não a listou, e mesmo assim
  ['A Roblox noob enters the castle. The player blocks the gate.', lido(p('noob')), 'noob|the noob||outro'], ['A Roblox noob drops his coin. The avatar steals it and flees.', lido(p('noob')), 'noob|the noob||outro'],
  // com prova junta: a história diz, a cara vem colada nele, ou o leitor copiou a frase. "The king is a noob" fala do rei
  ['This Roblox player was the biggest noob of all. The noob digs.', lido(p('player')), 'player|the player|bacon hair,noob,avatar,character|só'], ['A Roblox noob digs. The player sings.', { ...lido(p('noob')), outros_nomes: [{ ingles: 'player' }] }, `noob|the noob|${TODOS}|só`], ['A Roblox avatar enters the castle. The king is a noob.', lido(p('avatar'), p('king')), 'avatar|the avatar||outro'],
  ['This Roblox player was the biggest noob of all. The player digs.', lido(p('noob')), `noob|the noob|${TODOS}|só`], ['A Roblox avatar waves. The king beside the avatar is a noob. The noob claps.', lido(p('avatar')), 'avatar|the avatar||outro'], ['This Roblox player was the biggest noob. A noob laughs.', lido(p('player'), p('noob')), 'player|the player||outro'],
  // na mesma oração, ou em bando, são outros
  ['A Roblox noob chases the player through the maze. The player hides.', lido(p('noob')), 'noob|the noob||outro'], ['A Roblox noob walks in. The other players laugh. He cries.', lido(p('noob')), 'noob|the noob|bacon hair,avatar,character|só'],
  ['A Roblox noob is not a player anymore. The player at the gate waves.', lido(p('noob')), 'noob|the noob||outro'],
  // "as the player laughs", "with a player": é outro, mesmo com "as" e "with"; "a second later the noob" ainda é ele
  ['A Roblox noob falls as the player laughs. The player waves.', lido(p('noob')), 'noob|the noob||outro'], ['A Roblox noob walks with a player to the gate. The player waves.', lido(p('noob')), 'noob|the noob||outro'],
  ['A Roblox noob sleeps at the gate and a second later the noob is in the air.', lido(p('noob')), `noob|the noob|${TODOS}|só`], ['A Roblox noob wakes up. The player at the gate screams.', lido(p('noob'), p('player')), 'noob|the noob||outro'],
  // "Roblox Noob" com maiúscula não é nome próprio; e quem só tem o nome dado também é o boneco
  ['A Roblox Noob paints a fence. The Noob sneezes.', lido(p('Roblox Noob', { name: 'Roblox Noob' })), `noob|the noob|${TODOS}|só`], ['Mia opens a door in a Roblox world. She runs.', lido(p('girl', { name: 'Mia' })), 'null|Mia|bacon hair,noob,avatar,character,player|só'],
  // palavra de quem encomenda; o que a história diz que ele é; a criatura que tem nome de gente
  ['Main character: a noob. Keep the character consistent. A Roblox noob digs.', lido(p('noob')), `noob|the noob|${TODOS}|só`], ['A Roblox noob sells lemonade to the tired miners. He is the lost king of the lake.', lido(p('noob')), `noob|the noob|${TODOS}|só`],
  ['A Roblox noob meets a tiny robot chef. He waves.', lido(p('noob'), p('robot chef', { kind: 'creature' })), 'noob|the noob|bacon hair,avatar,player|só'] /* "the character" também pode ser o robô */, ['Der Spieler rennt durch Roblox. Die Spieler lachen.', lido(p('player', { role_text: 'Spieler' })), 'player|the player|bacon hair,noob,avatar,character|só'],
]
const FICHAS = [
  ['A Roblox noob with a red cap and a yellow shirt finds a door.', 'the noob, as the request describes: a Roblox noob, with a red cap and a yellow shirt; the same block figure in every shot'],
  ['A clumsy Roblox noob, wearing a green vest, finds a door.', 'the noob, as the request describes: a clumsy Roblox noob, wearing a green vest; the same block figure in every shot'],
  ['Un noob de Roblox pierde su sombrero.', 'the noob, exactly as the author wrote: "noob de Roblox"; the same block figure in every shot'],
  ['A noob falls into a Minecraft cave.', 'the noob, the same block figure in every shot'],
]
const SG = ' No people, no human figures and no faces anywhere in this shot.', DRAGAO = p('dragon', { kind: 'creature' })
const jogos = (g) => ({ S: no(g, 'A Roblox noob finds a key. The noob opens the door.', lido(p('noob'))).jogo, D: no(g, 'A Roblox noob finds a cave. A dragon wakes up. The noob runs.', lido(p('noob'), DRAGAO)).jogo, E: no(g, 'A Roblox noob finds a cave. A dragon wakes up. The noob runs.', lido(p('noob'))).jogo, B: no(g, 'A noob named Zip meets Bob the troll in Roblox. Zip digs.', lido(p('noob', { name: 'Zip' }), p('troll', { name: 'Bob', kind: 'creature' }))).jogo, C: no(g, 'A Roblox noob enters the castle. The player blocks the gate.', lido(p('noob'))).jogo, H: no(g, 'A Roblox noob finds a key. He opens the door. His hat falls.', lido(p('noob'))).jogo, N: no(g, 'A Roblox noob finds a key. The noob opens the door.', null).jogo, L: no(g, 'A Roblox player finds a key. The player opens the door.', lido(p('player'))).jogo, Z: no(g, 'A noob named Zip finds a map in a Roblox world. Zip digs.', lido(p('noob', { name: 'Zip' }))).jogo, F: no(g, 'A Roblox noob builds a tower. A dragon lands on the roof. He breathes fire on the tower. The noob hides. Rain falls. He shakes under a table. The dragon yawns. Snow falls. He sneezes twice. A tiny robot chef peeks in. He offers the robot his hat. The robot chef sings and he claps.', lido(p('noob'), DRAGAO, p('tiny robot chef', { kind: 'creature' }))).jogo, R: no(g, 'A Roblox noob finds a key. A tiny robot waves.', lido(p('noob'), p('tiny robot chef', { kind: 'creature' }))).jogo, P: no(g, 'Um personagem do Roblox acorda num elevador. O personagem bate na parede.', lido(p('character', { role_text: 'personagem' }))).jogo, G: no(g, 'Two Roblox noobs race.', lido(p('noob'))).jogo, O: no(g, 'A noob and a wizard race in Roblox.', lido(p('noob'), p('wizard'))).jogo })
/** [de quem é o filme, a cena, como ela vai ao motor (a mesma, quando falta)] — S: um noob; Z: Zip; D: o noob e um dragão; E: o leitor esqueceu o dragão; B: Zip e o troll Bob; C: o noob e um player sem prova; H: a história só diz "he"; N: o leitor não respondeu; L: um player; F: a narração do filme longo; R: o noob e um robô; P: em português; G: um grupo; O: o noob e um mago */
const CENAS = [
  ['S', 'He runs from the dragon.', 'The noob runs from the dragon.'], ['S', 'Main subject of this shot: dragon ceiling. He runs from the dragon.', 'Main subject of this shot: dragon ceiling. The noob runs from the dragon.'],
  ['S', 'Depict this exact action and setting: He tastes the soup. Surroundings: dark hall.', 'Depict this exact action and setting: The noob tastes the soup. Surroundings: dark hall.'], ['S', 'As the floor turns to lava, he jumps.'], ['S', 'He waves from the chair.', 'The noob waves from the chair.'], ['S', 'The noob is gone. Only an empty chair waits for him.' + SG], ['S', 'The noob is gone. He left the lamp on.' + SG], ['L', 'The player is gone. He left the lamp on.' + SG], ['Z', 'Zip is gone. He left the lamp on.' + SG],
  // com outro ser na história, a frase que não é dela pode ser do outro; quem a própria frase cita não é ele
  ['D', 'He roars and shoots flames across the rocky cavern.'], ['E', 'He roars and shoots flames across the rocky cavern.'], ['B', 'He raises a giant wooden club and growls.'], ['D', 'He runs from the dragon.', 'The noob runs from the dragon.'],
  // duas pessoas não viram uma
  ['C', 'The player blocks the gate and laughs.'], ['S', 'A player attacks the noob.'], ['S', 'The player looks at the avatar.'], ['Z', 'Zip looks at the noob.'], ['S', 'The player and the avatar fall, then she laughs.'], ['Z', 'Zip the noob digs.', 'Zip digs.'], ['H', 'She waves at the gate.'], ['H', 'He waves at the gate.', 'The noob waves at the gate.'],
  // a cena vazia continua vazia: a palavra está na frase, e ele não
  ...['An empty village. No players are visible.', 'An empty character selection screen.', 'No characters in sight.', 'Zero players on the bridge.', 'A poster of a character hangs on the wall.', "A sign reading 'Player 1 Start'.", 'A statue of a noob in the rain.', 'The avatar selection screen glows.', 'The noob is nowhere to be seen.'].map((x) => ['S', x + SG]), ['S', 'A player enters the village.' + SG, 'A noob enters the village.'],
  ['S', 'A dragon roars. He runs away.'], ['S', 'The noob waves at an avatar statue.'], ['S', 'The character design stays the same.'], ['S', 'The character on the poster smiles.'], ['S', 'A wooden player stands on the shelf.'], ['S', 'The wooden player falls off the shelf.'], ['N', 'He runs.'], ['S', 'The player behind the wall waves.'], ['S', 'The avatar of the king nods.'], ['S', 'The player on the bridge looks down.', 'The noob on the bridge looks down.'], ['S', 'A sign reads: He was here. The noob looks up.'],
  ['S', 'The clumsy player lifts a crown.', 'The clumsy noob lifts a crown.'], ['S', 'The player character runs.', 'The noob runs.'], ['S', 'A Roblox character stands in a hall.', 'A Roblox noob stands in a hall.'], ['S', 'An avatar jumps over the lava.', 'A noob jumps over the lava.'], ['S', "The player's hat lies on the floor.", "The noob's hat lies on the floor."],
  ['S', 'The noob wakes up.' + SG, 'The noob wakes up.'], ['S', 'An empty kitchen with warm plates.' + SG],
  ['Z', 'A Roblox noob stands in a hall.'], ['Z', 'The clumsy noob lifts a crown.', 'Zip lifts a crown.'], ['Z', 'He runs.', 'Zip runs.'], ['Z', 'Zip digs.' + SG, 'Zip digs.'],
  // no filme longo a cena é a frase da narração: com um dragão e um robô na história, o "he" fica como está
  ['F', 'Depict this exact action and setting: He breathes fire on the tower.'], ['F', 'Depict this exact action and setting: He sneezes twice.'], ['F', 'Depict this exact action and setting: He shakes under a table.'], ['R', 'Depict this exact action and setting: He offers the robot his hat.', 'Depict this exact action and setting: The noob offers the robot his hat.'],
  ['F', 'Depict this exact action and setting: The robot chef sings and he claps.'], ['F', 'He waves a wooden spoon.'], // quem descreve pode estar falando do cozinheiro
  ['R', 'A tiny robot waves. He smiles.'], ['P', 'O personagem bate na parede.', 'O personagem bate na parede. Identity: the character.'],
  ['G', 'Two noobs run through the obby.' + SG, 'Two noobs run through the obby.'], ['G', 'He runs.'], ['O', 'He raises a staff.'], ['O', 'The player raises a staff.'],
]
const TOPO = 'Keep the character and the player as they are. He runs.', linha = (x) => `${TOPO}\n0-5 s (shot 1, hard cut): 3D animated film. ${x}`

function prova(g) {
  for (const [h, l, quer] of QUEM) { const { jogo } = no(g, h, l), v = jogo.heroi && `${jogo.heroi.papel}|${jogo.heroi.nome}|${jogo.heroi.apelidos.join(',')}|${jogo.outro ? 'outro' : 'só'}`; assert.equal(v, quer, h) }
  for (const [h, quer] of FICHAS) { const r = no(g, h, lido(p('noob'))); assert.equal(r.ficha.canonica, quer); assert.equal(r.onde, 'texto'); assert.equal(r.ficha.tipo, 'criatura'); assert.doesNotMatch(r.ficha.canonica.replace(/"[^"]*"|describes: [^;]*/g, ''), /roblox|minecraft|hair|skin|years/i) }
  // a ficha que o elenco já tem fica: nenhuma segunda; com nome dado, a palavra do boneco passa a ser dele
  const zip = { nome: 'Zip', nucleo: 'Zip', tipo: 'humano', canonica: 'Zip, noob', origem: 'autor', protagonista: true, genero: null }
  const comZip = no(g, 'A noob named Zip finds a Roblox map.', lido(p('noob', { name: 'Zip' })), [zip]); assert.equal(comZip.ficha, null); assert.equal(comZip.elenco.length, 1); assert.equal(comZip.elenco[0].nucleo, 'noob'); assert.equal(comZip.elenco[0].canonica, 'Zip, noob')
  assert.equal(no(g, 'Zip and Zap, two Roblox noobs, race.', lido(p('noob', { name: 'Zip' }), p('noob', { name: 'Zap' })), [zip]).elenco[0].nucleo, 'Zip', 'dois noobs: a palavra não é só dele')
  const J = jogos(g)
  for (const [k, a, quer = a] of CENAS) assert.equal(g.H.comHeroiDeBlocos2712(linha(a), J[k]), linha(quer), k + ': ' + a)
  assert.equal(g.H.comHeroiDeBlocos2712('Film visual medium: block look. He runs home.', J.S), 'Film visual medium: block look. The noob runs home.', 'a foto de uma cena')
  // no passo final a ficha entra inteira, até no plano em que ele era só "he"; e "waits for him" não a põe numa cena vazia, no motor e na foto
  const f = no(g, FICHAS[0][0], lido(p('noob'))), lida = { ...f.ficha, soQuemEsta: g.H.leituraDaCena2712(f.jogo) }, vazia = 'The noob is gone. Only an empty chair waits for him.' + SG, final = g.P.blocoFiel2612(g.H.comHeroiDeBlocos2712(linha('He jumps over the lava.'), f.jogo), [lida], 'public'); assert.doesNotMatch(g.P.blocoFiel2612(g.H.comHeroiDeBlocos2712(linha(vazia), f.jogo), [lida], 'public'), /Identity:/); assert.doesNotMatch(g.P.fotoFiel2612(g.H.comHeroiDeBlocos2712(vazia, f.jogo), [lida], 'public'), /consistent design/); assert.match(final, /The noob jumps over the lava\. Identity: the noob, as the request describes: a Roblox noob, with a red cap and a yellow shirt; the same block figure in every shot\./)
  const pt = no(g, 'Um personagem do Roblox acorda num elevador. O personagem bate na parede.', lido(p('character', { role_text: 'personagem' }))); assert.match(g.P.blocoFiel2612(g.H.comHeroiDeBlocos2712(linha('Depict this exact action and setting: O personagem bate na parede.'), pt.jogo), [pt.ficha], 'public'), /Identity: the character, exactly as the author wrote: "personagem do Roblox"; the same block figure in every shot\./, 'a cena na língua da pessoa')
  // é pedido de blocos? vale o texto, não o estilo tocado
  for (const [r, i, sim] of [['A fox digs.', 'A Roblox story about a noob', true], ['A Roblox noob digs.', null, true], ['He plays Roblox at night.', 'A father and his son', false], ['A noob cook burns water.', 'A noob cook in a real kitchen', false]]) assert.equal(g.H.pedidoEmBlocos2712(r, i, i), sim, r)
  // para medir: quem só a regra da frase reconhece
  assert.equal(g.H.soPelaRegra2712('A Roblox noob digs.'), false); assert.equal(g.H.soPelaRegra2712('Un corto en Roblox sobre un noob.'), true)
  // o avatar: em blocos a decisão é a do texto sem a palavra; quem fala para a câmera continua apresentador, e fora de blocos nada muda
  const modo = (t) => g.V.decidirFormato(t, false).modo, semEle = (t) => modo(g.H.semAvatarDeBlocos2712(t))
  for (const t of ['A Roblox avatar opens a door. The avatar falls.', 'A blocky avatar runs through an obby.']) { assert.equal(modo(t), 'presenter', 'o defeito: ' + t); assert.notEqual(semEle(t), 'presenter', t) }
  assert.equal(semEle('A Roblox avatar is talking to the camera.'), 'presenter'); assert.equal(modo('Use an avatar to explain my shop.'), 'presenter')
  // a limpeza de estilo: o boneco e o mundo do jogo são o assunto da cena; "-style" e técnica continuam saindo
  for (const l of ['anime', 'photoreal']) {
    for (const t of ['A Roblox character crosses a rope bridge.', 'A blocky hero turns and runs.', 'The Roblox noob sleeps in a Minecraft village.', 'Un personaje de Roblox corre.']) assert.equal(g.Y.visualTextForFilmLook(t, l), t, l)
    assert.equal(g.Y.visualTextForFilmLook('A Roblox-style character crosses a bridge.', l), 'A character crosses a bridge.'); assert.equal(g.Y.visualTextForFilmLook('A low-poly fox crosses a bridge.', l), 'A fox crosses a bridge.'); assert.equal(g.Y.visualTextForFilmLook('A Pixar-style fox crosses a bridge.', l), 'A fox crosses a bridge.')
  }
  // a ação volta ao plano que só tinha o marcador de busca, também quando a cena abre com o nosso estilo de blocos
  const cena = 'blocky 3D game animation look, toy-like figures with square heads and block limbs, block-built world and props, not photorealistic. The noob steps through the door as the floor turns to lava. 9:16 vertical framing, no readable text'
  const so = '4-7 s (shot 2, hard cut): 3D animated film. Main subject of this shot: lava floor, shown in motion. no readable text, letters'
  assert.match(g.A.acaoInteiraNoGemini2412('15-second film, 2 shots.\n0-4 s (shot 1, hard cut): 3D animated film. A door glows in a hall. no readable text\n' + so, ['A door glows in a hall. no readable text', cena], { partes: [{ cena: 0, pista: 'door' }, { cena: 1, pista: 'lava floor' }], marcadores: ['door', 'lava floor'] }).prompt, /The noob steps through the door as the floor turns to lava/)
  assert.equal(g.O.OUTROS_NOMES_2612, 'off', 'a união de nomes para todo mundo continua desligada')
}
const g = mundo(); prova(g)

// desligada: não é pedido de blocos para ninguém, e a limpeza e a ação são as de antes
const off = mundo(DESLIGADA)
assert.equal(off.H.pedidoEmBlocos2712('A Roblox noob digs.', null), false)
const sem = mundo([[CENA, "[re === DRAWN_LOOK_RE ? DRAWN_PARA_LIMPAR_2712 : re, look]", '[re, look]'], [ACAO, 'const DA_MOLDURA = comEstiloDeBlocos2712(', 'const DA_MOLDURA = (']])
for (const t of [...CENAS.map(([, a]) => a), ...QUEM.map(([h]) => h), 'A Roblox character crosses a rope bridge.', 'A blocky hero turns and runs.', 'A low-poly fox in a blocky town.']) for (const l of ['photoreal', 'anime', 'animated3d', 'noir']) assert.equal(off.Y.visualTextForFilmLook(t, l), sem.Y.visualTextForFilmLook(t, l), l + ': ' + t)
// ligada, quem não tem boneco nem mundo de jogo no texto sai igual
for (const t of ['An anime girl waits at a station.', 'A cartoon fox crosses a bridge, Pixar style.', 'A watercolor fox sleeps.', 'Un zorro en estilo 3D duerme.', 'A lighthouse keeper counts ships.', 'A black and white photo falls.']) for (const l of ['photoreal', 'anime', 'animated3d', 'noir', 'illustration']) assert.equal(g.Y.visualTextForFilmLook(t, l), sem.Y.visualTextForFilmLook(t, l), l + ': ' + t)

const MUTANTES = [
  [EST, CHAVE, CHAVE.replace("'public'", "'off'")],
  [PECA, "if (!nome && !umSo) return null", 'if (false) return null'], // o grupo viraria um
  [PECA, "if (!papel && !lido && !nome) papel = vistas[0]", 'if (!papel && !nome) papel = vistas[0]'], // o leitor disse "boy" e o noob tomaria o lugar
  [PECA, '!genteAntes(historia, vistas[0].em)', 'true'],
  [PECA, "if (!dela.length) return sozinho === true && (", 'if (!dela.length) return (true || '], [PECA, "(classe !== 'character' || !outroSer)", 'true'], [PECA, "if (!m || NEGADO.test(m[0])) return false", 'if (!m) return false'],
  [PECA, "  return (leitor?.outros_nomes ?? []).some(", '  return true || (leitor?.outros_nomes ?? []).some('], [PECA, "(leitor?.outros_nomes ?? []).some((n) => classeDe(n.ingles) === classe) || ", ''], [PECA, " || vistas.some((v) => v.classe === heroi.papel && dizDele(historia, v, { papel: classe, nome: null }, false))", ''], [PECA, "!sujeito.split(/[^\\p{L}]+/u).some((w) => ehPalavraDeGente2612(w) && !classeDe(w))", 'true'], [PECA, "(v.classe === 'avatar' || v.classe === 'bacon hair' ? COM_A_CARA.exec(antes) : null)", 'null'],
  [PECA, "!apelidos.includes(v.classe) && !dizDele(historia, v, ele, false) && !E_ISTO.test(", 'false && !E_ISTO.test('], // o player sem prova deixaria de contar como outra pessoa
  [PECA, "'(?:(?!(?:the|an?|and|or|but|then|when|while|as|later|", "'(?:(?!(?:an?|and|or|but|then|when|while|as|"], [PECA, "  if ((leitor?.supporting ?? []).some((s) => classeDe(s.role) === classe)) return false //", '  //'], [PECA, "' ').trim() ? s : null }", "' ').trim() || s ? s : null }"], [PECA, 'if (!papel && !nome) return null', 'if (!papel) return null'],
  [PECA, 'nucleo: h.noOriginal ?? h.papel ?? h.nome', 'nucleo: h.papel ?? h.nome'], [PECA, "...limpa(s.role).split(/[^\\p{L}]+/u)]", "limpa(s.role).split(' ').pop() ?? '']"],
  [PECA, "if (RE.find((r) => r.classe === classe)?.varios.test(historia)) return false // \"the players", 'if (false) return false // "the players'],
  [PECA, "if (!leitor || (leitor.supporting ?? []).some((s) => s.kind === 'human')) return true", 'if (!leitor) return true'], [PECA, '!naoEGente.has(w.toLowerCase())', 'true'],
  [PECA, '  if (jogo.outro) return t\n', ''], [PECA, 'cita(dantes, [nomeSo]) || ', ''], [PECA, 'JOGO_2712.seres(dantes).length || ', ''], [PECA, '/(?:^\\s*|[.!?:]\\s+)(He|She)(?=\\s+\\p{Ll})/u', '/(He|She|he|she)(?=\\s+\\p{Ll})/u'], [PECA, "  if (!dois) for (const a of h.apelidos) {", '  for (const a of h.apelidos) {'], [PECA, '(fora2.has(em +', '(false && fora2.has(em +'], [PECA, "(fora.has(em + m.toLowerCase().search(new RegExp(palavra(a) + '$', 'iu'))) ? m : novo)", 'novo'], [PECA, 'if (ela ? dele && !dela : dela && !dele) return false', 'if (false) return false'], [PECA, ' || !eDoHeroi(antes.slice(em).split(/[.!?\\n]/u)[0], jogo)) return t', ') return t'], [PECA, 'return jogo.outros.every((ws) => ws.some(', 'return true || jogo.outros.every((ws) => ws.some('], [PECA, "...[...new Set(JOGO_2712.seres(historia)", "...[...new Set(JOGO_2712.seres('')"], 
  [PECA, '|of|from|who|whose|named|called|next|across|behind|', '|'], 
  [PECA, '|(?<!action and )Setting|', '|Setting|'], [PECA, "? t.replace(SEM_GENTE, '') : t }", '? t : t }'],
  [PECA, '(!heroi.temNome || heroi.apelidos.includes(heroi.papel)) && eEle(x)', 'eEle(x)'], [PECA, 'a.elenco.map((x) => (heroi.papel &&', 'a.elenco.map((x) => (false &&'],
  [PECA, 'return m ? m[1] + umaCena(m[2]) : l', 'return m ? m[1] + umaCena(m[2]) : umaCena(l)'], // o cabeçalho não é cena
  [PECA, "h.descricao ? `${DO_PEDIDO_2612} ${h.descricao}` : ", ''], [PECA, "tipo: 'criatura', canonica", "tipo: 'humano', canonica"],
  [CENA, "[re === DRAWN_LOOK_RE ? DRAWN_PARA_LIMPAR_2712 : re, look]", '[re, look]'], [CENA, ', ...SO_TECNICA_2712]', ']'], [ACAO, 'const DA_MOLDURA = comEstiloDeBlocos2712(', 'const DA_MOLDURA = ('],
]
const vivos = []
for (const m of MUTANTES) { let caiu = false; const w = mundo([m]); try { prova(w) } catch { caiu = true } if (!caiu) vivos.push(m[1].slice(0, 90)) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: herói de blocos — ${QUEM.length} histórias, ${CENAS.length} cenas, ${FICHAS.length} fichas; ${MUTANTES.length} contraprovas reprovadas`)

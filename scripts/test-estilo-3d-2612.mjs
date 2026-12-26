// ESTILO-3D-2612 — guardião offline: boneco 3D pedido sem a palavra "animação" nasce desenho, e o jogador de dentro do jogo de blocos nasce blocos. Módulos reais, zero rede. Histórias inventadas.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const EST = 'lib/cinematic/estiloBlocos2412.ts', CENA = 'lib/cinematic/sceneStyle.ts', TELA = 'lib/cinematic/filmLook2511.ts'
const lf = (t) => t.replace(/\r\n/g, '\n'), ler = (f) => lf(readFileSync(new URL('../' + f, import.meta.url), 'utf8'))
const TRES_D = ['Cute 3D robot characters build a snowman.', '3D animals open a bakery in the forest.', 'Friendly 3D baby dinosaur creatures learn to swim.', 'Make it in 3D style: a fox meets an owl.', 'Personajes 3D divertidos cocinan una sopa.', 'Una historia en estilo 3D sobre un zorro.',
  'Personagens em 3D fazem um bolo.', 'Des personnages 3D traversent la mer.', 'Süße 3D-Figuren bauen ein Haus.', 'Simpatici personaggi 3D in un mercato.', 'Śmieszne postacie 3D w lesie.', 'Милые 3D персонажи пекут хлеб.', 'Vrolijke 3D-personages varen weg.',
  'Personajes divertidos en 3D cocinan una sopa.', 'Des personnages en trois dimensions traversent la mer.', 'Personagens fofos em três dimensões fazem um bolo.', 'Personaggi buffi in tre dimensioni al mercato.', 'Three-dimensional cat characters sail a boat.', 'Dreidimensionale Figuren bauen ein Haus.', 'Personnages tridimensionnels dans une forêt.', 'דמויות חמודות 3D אופות לחם.',
  'Кумедні 3D персонажі печуть хліб.', 'Sevimli 3B karakterler ekmek yapıyor.', 'Üç boyutlu karakterler ormanda.', 'Karakter 3D lucu memasak sup.', 'Nhân vật 3D dễ thương nấu súp.', 'شخصيات ثلاثية الأبعاد تخبز الخبز.', '3D کردار جنگل میں چلتے ہیں.', 'प्यारे 3D पात्र रोटी बनाते हैं.']
const BLOCOS = ['This Roblox player was the worst noob on the server.', 'Dieser Roblox-Spieler war der schlechteste Noob aller Zeiten.', 'Un jugador de Roblox, el peor noob, encuentra una llave.', 'Ten gracz Roblox to największy noob na serwerze.', 'A Minecraft player falls into the lobby. The camera follows him down.', 'Los jugadores de Roblox son noobs y cruzan el obby.']
const IGUAIS = ['My son, a Roblox player, begged for a new skin.', 'A Roblox player sits at his desk all night.', 'Mein Sohn ist Roblox-Spieler, ein echter Noob.', 'A Roblox player wins a prize in Tokyo.', 'A Roblox player wants a new skin for summer.', 'A harbor at dawn. No 3D characters, please.', '3D effects people love in old theaters.', 'A documentary about 3D characters and their fans.', 'The doctor holds 3D-printed figures.', 'A factory of 3D printed animals.', 'He wears 3D glasses and laughs with people.', 'A 3D model of the animals in the museum.', '3D printing changed how people build houses.',
  'A 3D map for kids.', 'Real people, not 3D characters.', 'No 3D characters, no cartoon. Real footage of a harbor.', 'A lion walks at dawn.', 'Three brothers fix an old boat.',
  // o jogo ou o 3D como assunto, nas línguas do menu
  'Ein Roblox-Spieler kauft einen Skin in seinem Zimmer.', 'Un jugador de Minecraft compra una skin en su dormitorio.', 'Mój syn, gracz Roblox, to noob.', 'Mon fils, joueur Roblox, est un noob.', 'A Roblox player buys a skin and his mother calls him a noob.', 'Мой сын, игрок Roblox, настоящий noob.',
  'Live-action documentary. An artist creates 3D characters on a computer.', 'Un artista diseña personajes 3D en su ordenador.', 'Eine Künstlerin zeigt 3D-Figuren aus dem Drucker.', 'Une graphiste dessine des personnages 3D sur son écran.', 'Un artista crea personaggi 3D al computer.', 'Een kunstenaar maakt 3D-personages op de computer.', 'Artystka tworzy postacie 3D na komputerze.', 'Художница рисует 3D персонажей на компьютере.', 'Photorealistic film about 3D characters coming to life.',
  'A 3D artist draws characters in his studio.', 'A 3D game developer tests characters on his screen.', 'A young sculptor makes 3D figures by hand.', 'Class 3B kids plant a tree.', 'Use personagens realistas sem 3D.', 'Personajes reales sin 3D.', 'Show realistic human characters without 3D effects.', 'Show human characters without 3D.', 'Des personnages humains sans 3D.', 'Menschliche Charaktere ohne 3D.', 'Realistic 3D characters talk in a kitchen.', 'Un joueur de Roblox dans sa chambre achète un skin.', 'Um jogador de Roblox compra uma skin no quarto usando cartão de crédito.', 'Sanatçı bilgisayarda 3B karakterler çiziyor.', 'कलाकार कंप्यूटर पर 3D पात्र बनाता है.']
const suite = (troca = {}) => {
  const L = createOfflineLoader({ source: (r, t) => troca[r] ?? lf(t) }), N = L(CENA), M = L(EST), T = L(TELA)
  for (const t of TRES_D) { const a = N.deriveStyleAnchor(t); assert.equal(a.look, 'animated3d', t); assert.notEqual(a.lookPhrase, M.LOOK_BLOCOS_2412, t); assert.equal(N.looksLikeDrawnRequest(t), true, t) }
  for (const t of BLOCOS) { const a = N.deriveStyleAnchor(t); assert.equal(a.look, 'animated3d', t); assert.equal(a.lookPhrase, M.LOOK_BLOCOS_2412, t) }
  for (const t of IGUAIS) { assert.equal(N.deriveStyleAnchor(t).look, 'photoreal', t); assert.equal(N.looksLikeDrawnRequest(t), false, t); assert.equal(M.pedeBlocos2412(t), false, t) }
  assert.equal(N.deriveStyleAnchor(TRES_D[0], undefined, 'photoreal').look, 'photoreal', 'quem escolheu realista na tela manda')
  assert.equal(N.deriveStyleAnchor(BLOCOS[0], undefined, 'photoreal').look, 'photoreal')
  // quem escolheu realista não perde o assunto da cena: a limpeza do texto não conhece este pedido
  for (const t of [...TRES_D.filter((x) => !/3D style|estilo 3D/.test(x)), ...BLOCOS, 'An artist creates 3D characters on a computer.', 'Cute 3D robot characters wave at the harbor']) for (const l of ['photoreal', 'animated3d', 'anime']) assert.equal(N.visualTextForFilmLook(t, l), t, l + ': ' + t)
  const daTela = Object.values(T).find((f) => typeof f === 'function' && f(TRES_D[0]) === 'animated3d'); assert.ok(daTela, 'a tela já abre no estilo 3D'); assert.equal(daTela(BLOCOS[1]), 'animated3d'); assert.notEqual(daTela(IGUAIS[0]), 'animated3d')
}
suite()
// com a chave desligada tudo volta ao que era
{ const L = createOfflineLoader({ source: (r, t) => (r === EST ? lf(t).replace("ESTILO_3D_2612: ModoEstilo3d2612 = 'public'", "ESTILO_3D_2612: ModoEstilo3d2612 = 'off'") : lf(t)) }), N = L(CENA); for (const t of [...TRES_D.filter((x) => !/3D style/.test(x)), ...BLOCOS]) assert.equal(N.deriveStyleAnchor(t).look, 'photoreal', 'desligada: ' + t) }
const muda = (f, de, para) => { const t = ler(f); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 70)); return { [f]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(CENA, ' || pedeBoneco3d2612(t) //', ' //'), muda(CENA, "  else if (pedeBoneco3d2612(`${t}\\n${explicit}`)) look = 'animated3d'", '  '), muda(CENA, '...PEDE_3D_2612 /*', '/*'), muda(CENA, 'export const DRAWN_LOOK_PATTERNS: ReadonlyArray<RegExp> = [\n', 'export const DRAWN_LOOK_PATTERNS: ReadonlyArray<RegExp> = [\n  ...PEDE_3D_2612,\n'),
  muda(EST, '\\s+){0,3}(?:characters?|figures?', '\\s+){0,0}(?:characters?|figures?'), muda(EST, '(?!(?:effect|technolog|', '(?!(?:'),
  muda(EST, ' || jogadorDentroDoJogo2612(texto))', ')'), muda(EST, '(jogadorDentroDoJogo2612(t) || (', '((' ), muda(EST, 'DENTRO_DO_JOGO.test(t) && ', ''), muda(EST, ' && !VIDA_REAL.test(t)', ''), muda(EST, '(!ASSUNTO_2612.test(t) && PEDE_3D', '(PEDE_3D'), muda(EST, 'noobs?|bacon[- ]hair|', 'skins?|noobs?|bacon[- ]hair|'),
  muda(EST, 'eltern|sohn|', 'eltern|'), muda(EST, '3-?d\\s+(?:style|look|cgi)', '3-?d\\s+(?:cgi)'), muda(EST, '\\s+){0,2}(?:${EM_3D}', '\\s+){0,0}(?:${EM_3D}'), muda(EST, 'trois\\s+dimensions|', ''), muda(EST, 'três\\s+dimensões|', ''), muda(EST, '3-?d|three-dimensional|', '3-?d|'), muda(EST, '|דמויות', ''),
  muda(EST, '|sculpt\\p{L}*|designers?', '|designers?'), muda(EST, '|3-?b\\s+karakter\\p{L}*', ''), muda(EST, '|tokoh|nhân\\s+vật', '|tokoh'), muda(EST, '(?:${SEM_NEGAR}[', '(?:['), muda(EST, 'sem|sin|sans|', 'sem|sans|'), muda(EST, '|(?:photo|hyper)?-?r[eé]alis\\p{L}*|', '|'), muda(EST, '|jugador(?:a|es|as)?', ''), muda(EST, '|gracz(?:e|y|a)?', ''), muda(EST, 'players?|spieler', 'spieler'), muda(EST, '(?:my|his|her|our|their|your|the|a)\\s+son|', 'son|'), muda(EST, 'camera\\s+da\\s+letto|', 'camera|'), muda(EST, 'live[- ]action|documentar(?:y|ies)|', ''),
]
const vivos = []
for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { suite(m) } catch { caiu = true } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: estilo 3D (${TRES_D.length + BLOCOS.length} pedidos de boneco, ${IGUAIS.length} que não são, ${MUTANTES.length} contraprovas reprovadas)`)

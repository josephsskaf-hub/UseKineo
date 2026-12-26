// ESTILO-3D-2612 — guardião offline: boneco 3D pedido sem a palavra "animação" nasce desenho, e o jogador de dentro do jogo de blocos nasce blocos. Módulos reais, zero rede. Histórias inventadas.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const EST = 'lib/cinematic/estiloBlocos2412.ts', CENA = 'lib/cinematic/sceneStyle.ts', TELA = 'lib/cinematic/filmLook2511.ts'
const lf = (t) => t.replace(/\r\n/g, '\n'), ler = (f) => lf(readFileSync(new URL('../' + f, import.meta.url), 'utf8'))
const TRES_D = ['Cute 3D robot characters build a snowman.', '3D animals open a bakery in the forest.', 'Friendly 3D baby dinosaur creatures learn to swim.', 'Make it in 3D style: a fox meets an owl.', 'Personajes 3D divertidos cocinan una sopa.', 'Una historia en estilo 3D sobre un zorro.',
  'Personagens em 3D fazem um bolo.', 'Des personnages 3D traversent la mer.', 'Süße 3D-Figuren bauen ein Haus.', 'Simpatici personaggi 3D in un mercato.', 'Śmieszne postacie 3D w lesie.', 'Милые 3D персонажи пекут хлеб.', 'Vrolijke 3D-personages varen weg.']
const BLOCOS = ['This Roblox player was the worst noob on the server.', 'Dieser Roblox-Spieler war der schlechteste Noob aller Zeiten.', 'Un jugador de Roblox sin skin encuentra una llave.', 'Ten gracz Roblox to największy noob na serwerze.', 'A Minecraft player loses his skin and finds a secret door.']
const IGUAIS = ['My son, a Roblox player, begged for a new skin.', 'A Roblox player sits at his desk all night.', 'Mein Sohn ist Roblox-Spieler und will einen Skin.', 'The doctor holds 3D-printed figures.', 'A factory of 3D printed animals.', 'He wears 3D glasses and laughs with people.', 'A 3D model of the animals in the museum.', '3D printing changed how people build houses.',
  'A 3D map for kids.', 'Real people, not 3D characters.', 'No 3D characters, no cartoon. Real footage of a harbor.', 'A lion walks at dawn.', 'Three brothers fix an old boat.']
const suite = (troca = {}) => {
  const L = createOfflineLoader({ source: (r, t) => troca[r] ?? lf(t) }), N = L(CENA), M = L(EST), T = L(TELA)
  for (const t of TRES_D) { const a = N.deriveStyleAnchor(t); assert.equal(a.look, 'animated3d', t); assert.notEqual(a.lookPhrase, M.LOOK_BLOCOS_2412, t); assert.equal(N.looksLikeDrawnRequest(t), true, t) }
  for (const t of BLOCOS) { const a = N.deriveStyleAnchor(t); assert.equal(a.look, 'animated3d', t); assert.equal(a.lookPhrase, M.LOOK_BLOCOS_2412, t) }
  for (const t of IGUAIS) { assert.equal(N.deriveStyleAnchor(t).look, 'photoreal', t); assert.equal(N.looksLikeDrawnRequest(t), false, t); assert.equal(M.pedeBlocos2412(t), false, t) }
  assert.equal(N.deriveStyleAnchor(TRES_D[0], undefined, 'photoreal').look, 'photoreal', 'quem escolheu realista na tela manda')
  assert.equal(N.deriveStyleAnchor(BLOCOS[0], undefined, 'photoreal').look, 'photoreal')
  const daTela = Object.values(T).find((f) => typeof f === 'function' && f(TRES_D[0]) === 'animated3d'); assert.ok(daTela, 'a tela já abre no estilo 3D'); assert.equal(daTela(BLOCOS[1]), 'animated3d'); assert.notEqual(daTela(IGUAIS[0]), 'animated3d')
}
suite()
// com a chave desligada tudo volta ao que era
{ const L = createOfflineLoader({ source: (r, t) => (r === EST ? lf(t).replace("ESTILO_3D_2612: ModoEstilo3d2612 = 'public'", "ESTILO_3D_2612: ModoEstilo3d2612 = 'off'") : lf(t)) }), N = L(CENA); for (const t of [...TRES_D.filter((x) => !/3D style/.test(x)), ...BLOCOS]) assert.equal(N.deriveStyleAnchor(t).look, 'photoreal', 'desligada: ' + t) }
const muda = (f, de, para) => { const t = ler(f); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 70)); return { [f]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(CENA, '  ...PADROES_3D_2612,', '  '), muda(EST, '(?:${NAO_E_3D}[', '(?:['), muda(EST, '\\s+){0,3}(?:characters?', '\\s+){0,0}(?:characters?'), muda(EST, "[...PEDE_3D_2612, JOGADOR_DENTRO_DO_JOGO_2612]", '[...PEDE_3D_2612]'), muda(EST, "[...PEDE_3D_2612, JOGADOR_DENTRO_DO_JOGO_2612]", '[JOGADOR_DENTRO_DO_JOGO_2612]'),
  muda(EST, " || (ESTILO_3D_2612 === 'public' && JOGADOR_DENTRO_DO_JOGO_2612.test(String(texto ?? '')))", ''), muda(EST, '(?:noobs?|bacon[- ]hair|', '(?:|'), muda(EST, '(?:mom|mum|mother|dad|father|parents|son|', '(?:mom|mum|mother|dad|father|parents|'), muda(EST, 'eltern|sohn|', 'eltern|'), muda(EST, '3-?d\\s+(?:style|look|cgi)', '3-?d\\s+(?:cgi)'),
  muda(EST, '|personaggi[o]?', ''), muda(EST, '|postaci[ea]?|', '|'), muda(EST, '[- ](?:figuren?|', '[- ](?:'), muda(EST, '|jugador(?:a|es|as)?', ''), muda(EST, '|gracz(?:e|y|a)?', ''), muda(EST, 'players?|spieler', 'spieler'),
]
const vivos = []
for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { suite(m) } catch { caiu = true } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: estilo 3D (${TRES_D.length + BLOCOS.length} pedidos de boneco, ${IGUAIS.length} que não são, ${MUTANTES.length} contraprovas reprovadas)`)

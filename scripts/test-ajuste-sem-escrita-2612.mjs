// KINEO-AJUSTE-SEM-ESCRITA-2612 — guardião sem rede: o supervisor que ajusta a cena à fala não acrescenta placa, mapa, logotipo nem mensagem escrita. As cenas são inventadas.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/speechImageAlign.ts', lf = (t) => t.replace(/\r\n/g, '\n')
const abre = (troca) => createOfflineLoader({ env: { OPENAI_API_KEY: 'mentira' }, globals: { AbortController, setTimeout: () => 0 }, source: (rel, t) => (troca && rel === MOD ? troca(lf(t)) : t) })('@/' + MOD)
const responde = (cenas) => JSON.stringify({ scenes: cenas.map((shot, i) => ({ i: i + 1, action: 'rewrite', shot, why: 'matches the line' })) })
/** [fala, cena de antes, reescrita, vale?] */
const CASOS = [
  ['No visitor has ever stayed the night on this island.', 'Dense forest covers the island under a clear blue sky.', 'A view of the island with a sign indicating no entry, surrounded by dense forest.', false],
  ['Which country eats the most cheese?', 'Aerial view of a park with families having a picnic.', 'Aerial view of a world map with highlighted countries, then a clean park.', false],
  ['The company lost half of its value in a day.', 'An empty trading floor at dusk.', 'A close-up of the company logo on a glass tower at night.', false],
  ['Then her phone lit up in the dark.', 'A phone glows on a wooden table in an empty room.', "A close-up of the phone with a text notification: 'Do not turn around.'", false],
  ['Nobody opened the shop again.', 'A closed wooden shop on a rainy street.', 'A closed wooden shop with a placard on the door, rain on the street.', false],
  ['He was the first to cross the desert alone.', 'A man walks over a dune at noon.', 'A man walks over a dune; a banner says "FIRST".', false],
  // continuam valendo: nada escrito, ou o que a cena ou a fala já traziam
  ['The keeper lights the lamp every night.', 'A gray sea under heavy clouds.', 'An old keeper lights the lamp at the top of the lighthouse, sea behind him.', true],
  ['The sign over the door had not been painted in years.', 'An old door in a stone wall.', 'An old wooden sign hangs over a door in a stone wall, its paint worn off.', true],
  ['They studied the old map until dawn.', 'Two explorers sit by a fire.', 'Two explorers lean over an old map by the fire, their faces lit.', true],
  ['Nobody was left on board.', 'A calm sea at dawn.', 'An empty deck at dawn with no sign of life, a rope swinging.', true],
  ['She taught her brother to speak with his hands.', 'Two children in a garden.', 'A girl teaches her little brother sign language in a sunny garden.', true],
  ['He read about it over breakfast.', 'A man with a newspaper at a kitchen table.', 'A man lowers his newspaper at a kitchen table, his eyes wide.', true],
  // a palavra parecida e o verbo não são coisa escrita
  ['Nothing breathes here anymore.', 'A deserted street in winter.', 'Close-up of the deserted street showing no signs of life under frost.', true],
  ['The last train never stopped.', 'A night train.', 'Wide shot of a night train passing a glowing red traffic signal.', true],
  ['Everyone came back for the same cup.', 'A quiet café at sunrise.', 'A quiet café terrace serving their signature espresso at sunrise.', true],
  ['He waited there every October.', 'A park bench.', 'An autumn park bench under tall maple trees.', true],
  ['They left before sunrise.', 'A boat in a bay.', 'Wide shot of a small wooden charter boat anchored in the bay.', true],
  ['She drew his face from memory.', 'A girl at a desk.', 'A girl at a desk sketching with a graphite pencil.', true],
  ['The war ended with one gesture.', 'A diplomat at a table.', 'A diplomat signs the parchment while two generals watch.', true],
  ['He told his brother to stay.', 'Two boys by a gate.', 'A frightened boy by a gate saying "wait" to his brother.', true],
  ['She screamed until morning.', 'A woman on a roof.', 'A woman on a roof screaming "HELP" into the storm.', true],
  ['The baker opens at four.', 'A dark bakery.', 'A baker lights the oven in a dark bakery, no on-screen text, no logos.', true],
  ['Ela assinou os dois contratos.', 'She sits at a desk.', 'She signs both contracts at the desk.', true],
  ['He gave away everything he owned.', 'A man at a table.', 'A man signs two papers and pushes them across the table.', true],
  ['She signals him to stop.', 'A woman on a platform.', 'A woman on a platform signals a man to stop.', true],
  // escrita sem a palavra "sign"
  ['Nobody uses this alley.', 'An empty brick alley.', 'An empty brick alley covered in sprayed graffiti warning keep out.', false],
  ['He was gone before breakfast.', 'A wooden kitchen table.', 'A wooden kitchen table with a handwritten note left beside the keys.', false],
  ['The machines woke up.', 'A dark server room.', 'A dark server room with glowing red bold text floating over the rack.', false],
  ['The path ended there.', 'A wooden door in the woods.', 'A wooden door in the woods with painted words no entry on the wood.', false],
  ['The path ended there.', 'An old gate in the woods.', 'An old gate with a wooden board and "NO ENTRY" painted in red.', false],
  ['The bar never closed.', 'A street at night.', 'A street at night under a glowing neon "OPEN" light.', false],
  ['Then the phone lit up.', 'A phone on a table.', 'A phone screen displaying "Come home" on a dark table.', false],
  ['It was her favorite story.', 'A child in bed.', 'A child in bed holding a book titled "The End of the Sea".', false],
  ['The lift was broken again.', 'A lift door.', 'A lift door with a yellow warning notice taped across it.', false],
  ['The driver waited for the signal.', 'A car at a crossing.', 'A car waits beside a STOP sign at the crossing.', false],
  // o "no" acaba na coisa negada; o que vem depois do "and a…" está na cena
  ['The path ended there.', 'A path in the woods.', 'No people and a weathered wooden warning sign by the path.', false],
  ['The city slept.', 'An empty alley.', 'Empty alley with no cars and a bright neon sign.', false],
  ['The city slept.', 'An empty alley.', 'Empty alley with no signs and no posters and no people.', true],
  ['She waited alone.', 'A bench.', 'A quiet bench without any signs and labels around it.', true],
  // a fala em outra língua pede a coisa que a cena escreve em inglês
  ['Ele abriu o jornal da manhã e leu a notícia.', 'Um homem à mesa.', 'A man unfolding a morning newspaper at the table.', true],
  ['Ele abriu o mapa antigo.', 'A man in a cave.', 'A man in a cave unrolling an old map.', true],
  ['Leyó el periódico en silencio.', 'A man on a bench.', 'A man on a bench reading a newspaper.', true],
  ['Das alte Holzschild knarrte im Wind.', 'An old inn.', 'An old inn with a wooden sign creaking in the wind.', true],
  ['Une affiche la montrait en train de sourire.', 'A brick wall.', 'A brick wall with a torn poster of a smiling woman.', true],
  ['Eski haritayı masaya serdi.', 'A man at a table.', 'A man spreads an old map over a table.', true],
  ['Старая вывеска скрипела на ветру.', 'A closed shop.', 'A closed shop with an old sign swinging in the wind.', true],
  ['فتح الرجل خريطة قديمة.', 'A man in a desert.', 'A man in a desert opening an old map.', true],
  ['उसने पुराना नक्शा खोला।', 'A girl in a cave.', 'A girl in a cave opens an old map.', true],
  ['彼は古い地図を広げた。', 'A man at a desk.', 'A man at a desk spreads out an old map.', true],
  ['O barco sumiu na neblina.', 'A boat in fog.', 'A boat in fog beside a sign and a map of the coast.', false],
  ['Der Hund wartete jede Nacht.', 'A dog by a door.', 'A dog by a door under a poster with bold text.', false],
]
function checa(m) {
  const f = []
  CASOS.forEach(([voiceover, shot, nova, vale], i) => {
    const r = m.parseAlignReplyFull(responde([nova]), [{ voiceover, shot }])
    if ((r.rewritten.length === 1) !== vale) f.push(`caso ${i + 1}: ${vale ? 'recusou' : 'aceitou'} "${nova.slice(0, 60)}"`)
    if (!vale && r.semEscrita !== 1) f.push(`caso ${i + 1}: não contou a recusa`)
    if (vale && 'semEscrita' in r) f.push(`caso ${i + 1}: contou recusa sem haver`)
  })
  // a recusa é de uma cena só: as outras seguem, e o estado lido continua valendo
  const cenas = [{ voiceover: CASOS[0][0], shot: CASOS[0][1] }, { voiceover: CASOS[6][0], shot: CASOS[6][1] }]
  const dois = m.parseAlignReplyFull(JSON.stringify({ scenes: [{ i: 1, action: 'rewrite', shot: CASOS[0][2], state: 'island: empty' }, { i: 2, action: 'rewrite', shot: CASOS[6][2] }] }), cenas)
  if (dois.rewritten.length !== 1 || dois.rewritten[0].index !== 1 || dois.states.length !== 1 || dois.semEscrita !== 1) f.push('a recusa de uma cena mexeu na outra')
  return f
}
async function peloPedido(m) {

  const fetchImpl = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: responde([CASOS[0][2]]) } }] }) })
  const r = await m.alignShotsToSpeech({ topic: 'island', scenes: [{ voiceover: CASOS[0][0], shot: CASOS[0][1] }] }, { fetchImpl })
  return r && r.rewritten.length === 0 && r.relato.text_refused === 1 && r.relato.kept === 1 ? [] : ['o relato do filme não mostra a recusa']
}
const m = abre(), base = [...checa(m), ...(await peloPedido(m))]
if (base.length) { console.error('FALHOU\n' + base.join('\n')); process.exit(1) }
const MUTANTES = [
  ['sem a trava', "if (escritaAcrescentada2612(scenes[i].shot, shot, scenes[i].voiceover).length > 0) { semEscrita++; continue }", ''],
  ['ignora o que a cena já tinha', '!tinha.has(g) && ', ''],
  ['ignora o que a fala pede em inglês', '!NA_CENA[g].test(dita) && ', ''],
  ['ignora o que a fala pede em outra língua', '!NA_FALA[g].test(dita) && ', ''],
  ['ignora a escrita sem espaço', ' && !SEM_ESPACO[g].test(dita)', ''],
  ['o no atravessa o and', '(?:(?!\\s(?:and|but|while|as)\\s+(?:an?|the|one|two|three|his|her|its|their|some)\\s)[^,.;:()])*', '[^,.;:()]*'],
  ['o que a cena nega conta', "const semNegado = (t: string) => t.replace(", 'const semNegado = (t: string) => t || t.replace('],
  ['língua de sinais conta como placa', '(?:of|language)', '(?:of)'],
  ['o verbo conta', '${VERBO}|signage', '|signage'],
  ['fim de palavra aberto', '(?:${corpo})${ATE_PALAVRA}`', '(?:${corpo})`'],
  ['fala entre aspas vira letreiro', ' && !DIZ.test(antes)', ''],
  ['letreiro entre aspas passa', "if (temLetreiro(texto)) g.add('placa'); ", ''],
  ['não conta a recusa', '{ semEscrita++; continue }', 'continue'],
]
let vivos = 0
for (const [nome, de, para] of MUTANTES) {
  const mm = abre((t) => { if (t.split(de).length !== 2) throw new Error('mutante não aplicou: ' + nome); return t.replace(de, () => para) })
  if (![...checa(mm), ...(await peloPedido(mm))].length) { vivos++; console.error('MUTANTE VIVO: ' + nome) }
}
if (vivos) process.exit(1)
console.log(`ok: ajuste sem escrita (${CASOS.length} cenas, ${MUTANTES.length} contraprovas reprovadas)`)

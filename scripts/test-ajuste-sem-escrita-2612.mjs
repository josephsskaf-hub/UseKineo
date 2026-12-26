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
  ['ignora o que a cena já tinha', '`${antes} ${fala}`', 'fala'],
  ['ignora o que a fala pede', '`${antes} ${fala}`', 'antes'],
  ['"no sign of" conta como placa', '(?!\\s+of(?![\\p{L}]))', ''],
  ['língua de sinais conta como placa', '(?!\\s+language)', ''],
  ['não conta a recusa', '{ semEscrita++; continue }', 'continue'],
]
let vivos = 0
for (const [nome, de, para] of MUTANTES) {
  const mm = abre((t) => { if (t.split(de).length !== 2) throw new Error('mutante não aplicou: ' + nome); return t.replace(de, () => para) })
  if (![...checa(mm), ...(await peloPedido(mm))].length) { vivos++; console.error('MUTANTE VIVO: ' + nome) }
}
if (vivos) process.exit(1)
console.log(`ok: ajuste sem escrita (${CASOS.length} cenas, ${MUTANTES.length} contraprovas reprovadas)`)

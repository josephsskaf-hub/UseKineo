// Textos sintéticos. Os comprimentos reproduzem as três medições informadas, sem reaproveitar os pedidos.
import assert from 'node:assert/strict'
export const barco = 'At dawn Mia saw a red boat on the bay. A wet dog sat on top of the old sail. She ran to the end of the pier for help. The boy by the shop had a coil of rope. He tied one end to a ring in the wall. The dog got up as the tide swept it out. A wave hit the bow and tore the sail off. The boat spun and came to rest on the rocks. Mia took the rope and ran down to the beach. Her dad was there with his two big black dogs. They ran to the sea and barked at the waves. The dog on the boat got up to bark back. A gull flew by with a fish in its beak. It let the fish fall on the deck right there. The dog took one bite and let it roll off. A man in a blue coat came out to help. He had a long pole with a hook on it. The hook got hold of the line on the bow. The man held on as a wave raised the boat. It came off the rocks and slid on the sand. The dog ran up the hill to the old shop. A small boy in a red hat ran to him. They sat by the door in the warm noon sun.'
export const cais96 = 'At dawn the passenger ferry pulled away from the crowded wooden pier. The captain waved to the two brothers who stood examining the water. An unoccupied boat drifted past the ancient limestone wall below the bridge. A scarlet scarf was tied to a pole beside the passenger seat. One boy recognized the scarf and called his grandmother on the telephone. She ran down the footpath and woke the caretaker at the gate. Together they took a long lifeline and climbed down to the river. The grey man fastened the rope around the pole and pulled hard.'
export const nove108 = 'Before sunrise the rider vanished along the western highway near the desert. A roadside mechanic remembered the bright silver helmet beneath the station lights. The detective followed tracks through the sand toward an abandoned pumping station. Inside the station police found a glove beside a damaged water tank. During questioning the mechanic described one rider waiting nearby in the darkness. Scientists examined tiny sand grains lodged inside the seams of the glove. Their work linked those grains to a small path beyond the reservoir. The detective crossed the reservoir and followed that passage through the hills. At sunset the rider finally emerged from the tunnel carrying his helmet.'
export const longa165 = nove108 + ' That night the detective drove the mechanic back to the station. The rider explained that the bike engine had stopped beyond the reservoir. Everyone gathered outside the station as the last light disappeared. The scientists returned the glove and packed their instruments. A truck collected the bike and followed them back along the long highway to town.'
export const amostra = n => {
  const especial = { 96: cais96, 108: nove108, 165: longa165 }[n]
  if (especial) return especial
  if (n === 38) return barco.split(' ').slice(0, 30).join(' ') + ' A boy came out with a long rope.'
  const fim = { 43: 'Help came soon.', 44: 'No one could swim.', 57: 'A wave swept it out to sea.', 61: 'Help!', 81: 'Splash!', 99: 'Mia ran to the beach with the long rope.', 122: 'They waited.', 141: 'Splash!', 188: 'The man held on as a wave rose.', 189: 'The man held on as a huge wave rose.' }[n % 10 ? n : -1]
  const trecho = barco.split(' ').slice(0, n - n % 10).join(' ') + (fim ? ' ' + fim : '')
  return [44, 50, 57].includes(n) ? trecho.replace('Mia', 'Marianne').replace('dog', 'spaniel').replace('boy', 'sailor')
    .replace('shop', 'boathouse').replace('pier', 'boardwalk').replace('rope', 'lifeline')
    .replace('red boat', 'weathered sailboat').replace('wet', 'frightened').replace('bay', 'waterfront') : trecho
}

// Mesmo caminho do Standard. O parser amostra cenas antes de reunir as partes vizinhas do autor.
export function ensaiar(load, plano, s, language = 'en') {
  const { parseUserScript } = load('@/lib/scriptParser')
  const { resolveVerbatimSegments } = load('@/lib/cinematic/verbatimBeats')
  const { seedanceShortMarkedScenes } = load('@/lib/durationByEngine')
  const { classicDryRunReport } = load('@/lib/cinematic/classicDryRun')
  const { reguaDoServidorNaTela } = load('@/lib/contadorVoz')
  const M = load('@/lib/cinematic/reguaMultiBloco0912')
  const lido = parseUserScript(plano)
  const n = s === 15 ? 3 : Math.min(9, Math.max(Math.ceil(s / 9), Math.ceil(lido.narration.split(/\s+/).length / 25)))
  let cenas = resolveVerbatimSegments(lido, n)
  if (cenas.length < lido.segments.length) cenas = seedanceShortMarkedScenes(lido, cenas.length, { alinharFatias: s > 15 })
  assert.equal(cenas.map(c => c.voiceover).join(' '), lido.narration)
  const regua = reguaDoServidorNaTela({ script: plano, engine: 'seedance', language, seconds: s })
  const taxa = M.reguaDoMultiBloco0912({ ehMultiBloco: s > 15, family: 'classic', personaSpeed: regua.persona?.defaultSpeed, speed: lido.speed, language })
  const args = { segundos: s, palavrasPorSegundo: taxa, language }
  const imagem = M.imagemUtilDoMultiBloco0912(args)
  const relatorio = classicDryRunReport({
    scenes: cenas.map(c => ({ voiceover: c.voiceover, prompt: c.pexelsQuery })), targetSeconds: s,
    secondsPerClip: 10, verbatim: true, wordsPerSecond: taxa ?? regua.rate.wordsPerSecond,
    multiBloco: taxa ? { imagemUtilSegundos: imagem, tetoSegundos: imagem - M.MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912,
      alvoPalavras: M.palavrasAlvoDoMultiBloco0912(args), maxPalavras: M.maxPalavrasDoMultiBloco0912(args),
      pisoPalavrasDoEscritor: M.pisoDoEscritorEmBlocos0912(args) } : null,
  })
  assert.equal(relatorio.total_words, lido.narration.split(/\s+/).length)
  for (const p of relatorio.problems) assert.match(p, /piso|teto|escalador|footage/)
  return { lido, cenas, relatorio }
}

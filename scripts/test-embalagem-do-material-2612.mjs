// KINEO-EMBALAGEM-DO-MATERIAL-2612 — guardião offline: a garrafa de vidro continua de vidro; sem material escrito, a frase de sempre.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/embalagemDoMaterial2612.ts', SUP = 'lib/cinematic/superficieSemTexto.ts'
const mundo = (troca = null) => {
  const L = createOfflineLoader({ source: (rel, t) => {
    const s = t.replace(/\r\n/g, '\n')
    if (!troca || rel !== troca[0]) return s
    assert.equal(s.split(troca[1]).length, 2, 'alvo único: ' + troca[1])
    return s.replace(troca[1], () => troca[2])
  } })
  return { S: L(SUP), K: L('lib/cinematic/cenaKling4.ts'), st: L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('x') }
}
const LISA = 'every bottle, box and package is one plain solid colour', MATERIAL = 'every bottle, box and package keeps its described material and colour, unprinted'
const DE_MATERIAL = ['An empty glass wine bottle rolls on the deck.', 'Two bottles made of thick green glass.', 'She lifts a blue glass bottle.', 'A dripping green glass bottle in her hand.', 'A floorboard full of old glass bottles.', 'An old leather package on a table.', 'Two old clay jars by the well.', 'A bottle made of dark glass on the sand.']
const DE_SEMPRE = ['A glass window reflects bottles.', 'A jar of silver coins.', 'A bottle of golden oil.', 'A package of leather gloves.', 'Bottles behind a glass door.', 'A silver truck carries packages.', 'A bottle of dark glass.', 'Bottles on a pharmacy shelf.', 'A blue package on a chair.', 'She opens a package near the glass door.', 'Through the glass door she carries one more package.', 'Pill bottles in a row.', 'A glass and a package on the counter.', 'A glass on the package.', 'A wooden table with a package.', 'A package in the leather bag.']
function prova(g) {
  for (const t of DE_MATERIAL) { const f = g.S.frasesDeSuperficie(t); assert.ok(f.includes(MATERIAL) && !f.includes(LISA), t) }
  for (const t of DE_SEMPRE) { const f = g.S.frasesDeSuperficie(t); assert.ok(f.includes(LISA) && !f.includes(MATERIAL), t) }
  assert.deepEqual([...g.S.frasesDeSuperficie('A lamp on a hill.')], [])
  // a frase entra uma vez, e o plano que perde a garrafa sabe tirá-la
  const plano = 'She lifts a blue glass bottle, no readable text, letters. Every bottle, box and package keeps its described material and colour, unprinted.'
  assert.equal(g.S.semSuperficieAlheia0412(plano), plano)
  assert.ok(!g.S.semSuperficieAlheia0412(plano.replace('a blue glass bottle', 'a lamp')).includes('keeps its described'))
  for (const op of [undefined, { gemini: true }]) {
    const p = g.K.promptDaCenaKling4('Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. She lifts a blue glass bottle, no readable text, letters, numbers, labels or signage anywhere in the frame.', g.st, 1, false, op)
    assert.equal(p.split('keeps its described material and colour, unprinted').length, 2, p); assert.ok(!/plain solid colour/.test(p), p)
  }
}
prova(mundo())
const off = mundo([MOD, "EMBALAGEM_DO_MATERIAL_LIGADA_2612: ModoEmbalagemDoMaterial2612 = 'public'", "EMBALAGEM_DO_MATERIAL_LIGADA_2612: ModoEmbalagemDoMaterial2612 = 'off'"])
for (const t of DE_MATERIAL) assert.ok(off.S.frasesDeSuperficie(t).includes(LISA), 'desligado: ' + t)
const MUTANTES = [
  [SUP, '(recipienteComMaterial2612(p) || p.toLowerCase()', '(p.toLowerCase()'], [SUP, '    EMBALAGEM_DO_MATERIAL_2612, // KINEO-EMBALAGEM-DO-MATERIAL-2612\n', ''],
  [MOD, '\\\\\s+${USO}${RECIPIENTE}', '\\\\\s+(?:[a-z-]+\\\\\s+){0,2}${RECIPIENTE}'], [MOD, '\\\\\s+made\\\\\s+(?:of|from)\\\\\s+', '\\\\\s+(?:made\\\\\s+)?of\\\\\s+'], [MOD, '\\\\\s+${USO}${RECIPIENTE}', '\\\\\s+${RECIPIENTE}'],
]
let caiu = 0
for (const m of MUTANTES) { let passou = true; try { prova(mundo(m)) } catch (e) { if (/alvo único/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova passou: ' + m[1].slice(0, 70)); caiu++ }
console.log(`ok: embalagem do material (${DE_MATERIAL.length} de material, ${DE_SEMPRE.length} de sempre, ${caiu}/${MUTANTES.length} contraprovas reprovadas)`)

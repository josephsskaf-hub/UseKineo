// A prova de hoje lê bytes vivos. A compatibilidade de 26/10 só entra no segundo bloco.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { runInNewContext } from 'node:vm'
import { semFilme15Elenco2610, FILME15_ELENCO_2610 } from './test-support/desfaz-filme15-elenco-2610.mjs'
import { semFilme15Rosto2610, FILME15_ROSTO_2610 } from './test-support/desfaz-filme15-rosto-2610.mjs'
import { semFilme15Fiel2610, FILME15_FIEL_2610 } from './test-support/desfaz-filme15-fiel-2610.mjs'
import { semVideoFiel2610, VIDEO_FIEL_MANIFEST } from './test-support/desfaz-video-fiel-2610.mjs'
import { semIdiomasFormatos2410, IDIOMAS_FORMATOS_2410_MANIFEST } from './test-support/desfaz-idiomas-formatos-2410.mjs'
const file = 'app/api/generate-video-cinematic/route.ts'
const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const hash = text => createHash('sha256').update(text).digest('hex')
function only(s, anchor) {
  const lines = s.split('\n').filter(line => line.includes(anchor))
  assert.equal(lines.length, 1, anchor)
  return lines[0]
}
const force = 'classicScenePrompts[i] = ORDEM_DO_PROTAGONISTA(p15.canonica) + classicScenePrompts[i]'
const neutral = 'classicScenePrompts[i] = ORDEM_NEUTRA_2512 + classicScenePrompts[i]'
function live(s) {
  const line = only(s, 'if (personagemCenas && protagonista15 && elencoFilme15) {')
  const run = on => {
    const classicScenePrompts = ['um', 'dois', 'três']
    runInNewContext(line, {
      classicScenePrompts, personagemCenas: on, generationId: 'offline',
      elencoFilme15: { elenco: [{ nome: 'Lia', canonica: 'Lia', protagonista: true }] },
      protagonista15: { forcadas: [0], neutras: [1] },
      ORDEM_DO_PROTAGONISTA: nome => nome + ': ', ORDEM_NEUTRA_2512: 'grupo: ', console: { log() {} },
    }, { timeout: 1000 })
    return classicScenePrompts
  }
  assert.deepEqual(run(true), ['Lia: um', 'grupo: dois', 'três'])
  assert.deepEqual(run(false), ['um', 'dois', 'três'])
}
live(source)
for (const fragment of [force, neutral]) {
  only(source, fragment)
  const mutant = source.replace(fragment, 'void 0')
  assert.throws(() => live(mutant), { name: 'AssertionError' })
}
const all = [
  [semFilme15Elenco2610, FILME15_ELENCO_2610.scope[file].beforeSha256],
  [semFilme15Rosto2610, FILME15_ROSTO_2610.scope[file].beforeSha256],
  [semFilme15Fiel2610, FILME15_FIEL_2610.scope[file].beforeSha256],
  [semVideoFiel2610, VIDEO_FIEL_MANIFEST.scope[file].beforeSha256],
  [semIdiomasFormatos2410, IDIOMAS_FORMATOS_2410_MANIFEST.sources[file].beforeHash],
]
for (const [undo, expected] of all) {
  const result = undo(source, file)
  assert.equal(hash(result), expected, undo.name)
  assert.ok(undo(result, file) === result, undo.name + ' idempotente')
}
const undo = semFilme15Elenco2610
const result = undo(source, file)
assert.ok(undo(source.replaceAll('\n', '\r\n'), file) === result.replaceAll('\n', '\r\n'))
assert.ok(undo(source, 'nada.ts') === source)
assert.ok(!result.includes('KINEO-FILME15-ELENCO-2610'))
assert.ok(result.includes('KINEO-FILME15-ROSTO-2610'))
const marked = source.split('\n').filter(l => l.includes('KINEO-FILME15-ELENCO-2610'))
assert.equal(marked.length, 8)
for (const line of [...marked, only(source, 'const elencoDaFolha1311 = elencoSemFichaCortada('), only(source, 'const filme15RostoFixo = rostoFixoNoFilme15(')]) {
  for (const replacement of ['', line + '\n' + line, line + ' // mutante']) {
    const changed = source.replace(line, () => replacement)
    assert.throws(() => undo(changed, file), /FILME15-ELENCO-2610/)
  }
}
assert.throws(() => undo(source + '// alteração externa\n', file), /FILME15-ELENCO-2610/)
console.log('Elenco 27/12: ação atual, 5 recibos históricos, CRLF e mutantes.')

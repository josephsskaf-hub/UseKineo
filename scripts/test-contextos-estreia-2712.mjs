// O recibo alternativo só reconhece janelas inteiras. Sem rede ou produto.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { semEstreia3110 } from './test-support/desfaz-estreia-3110.mjs'
import { semRostoCards2810 } from './test-support/desfaz-rosto-cards-2810.mjs'
import { semCaptionCanonico2610 } from './test-support/desfaz-caption-canonico-2610.mjs'
import { semUpsellFilme152610 } from './test-support/desfaz-upsell-filme15-2610.mjs'
import { semConsertos2710 } from './test-support/desfaz-consertos-2710.mjs'
import { comVideoFiel2610, semVideoFiel2610 } from './test-support/desfaz-video-fiel-2610.mjs'

const editor = 'app/(dashboard)/generate/GenerateClient.tsx'
const admin = 'app/admin/coerencia/page.tsx'
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const ui = read(editor)
const before = semEstreia3110(ui, editor)
const assertSame = (x, y, what) => assert.ok(x === y, what)
assertSame(semEstreia3110(before, editor), before, 'estreia idempotente')
assertSame(semEstreia3110(ui.replaceAll('\n', '\r\n'), editor), before.replaceAll('\n', '\r\n'), 'estreia CRLF')
assertSame(semEstreia3110(ui, 'unrelated.ts'), ui, 'fora do escopo')
for (const s of [before, semRostoCards2810(ui, editor)]) {
  assert.ok(!s.includes('KINEO-ESTREIA-3110'))
  assert.ok(s.includes('<RenderHeader\n                progress={Math.round(displayProgress)}\n                message={statusMessage}'))
  for (const anchor of ['const pendingFilm =', 'const filmagemLenta =', 'import FirstFilmWaitOffer,', '<OutrosFilmesEmVoo filmes={outrosEmVoo}', '<FirstFilmWaitOffer currency={postVideoCurrency}', 'import { FOTOS_DA_ESPERA_2712,']) {
    assert.ok(ui.includes(anchor) && s.includes(anchor), anchor)
  }
}
function challenge(source, file, undo, anchors, reason) {
  for (const anchor of anchors) {
    const rows = source.split('\n').filter(l => l.includes(anchor))
    assert.equal(rows.length, 1, anchor)
    const [line] = rows
    for (const changed of ['', line + '\n' + line, line + ' // mutante']) {
      assert.throws(() => undo(source.replace(line, () => changed), file), reason, anchor)
    }
  }
}
challenge(ui, editor, semEstreia3110, [
  'import { PremiereStage, type PremiereItem }', 'const [premiereClips, setPremiereClips]',
  "setPremiereClips([]) }, [phase])", 'setPremiereClips(data.clips.map(', 'const premiereItems: PremiereItem[]',
  'const premiereNow =', '{embrulharEspera(<PremiereStage', 'fotos={fotosNaSala} /* FOTO-NA-ESPERA-2712 */',
], /semEstreia3110/)
for (const file of [editor, admin]) {
  const input = read(file)
  const prior = semCaptionCanonico2610(semUpsellFilme152610(semConsertos2710(input, file), file), file)
  const output = semVideoFiel2610(input, file)
  assert.notEqual(output.length, prior.length, file)
  assertSame(comVideoFiel2610(output, file), prior, 'inversa de vídeo fiel ' + file)
  assertSame(semVideoFiel2610(output, file), output, 'idempotência de vídeo fiel ' + file)
  assertSame(semVideoFiel2610(input.replaceAll('\n', '\r\n'), file), output.replaceAll('\n', '\r\n'), 'CRLF ' + file)
  for (const anchor of file === editor ? ['regra: regraDaCompra', "const capacityLocale = useInterfaceLanguage('avisos')", 'const naLingua = useNaLingua()'] :
    ['const imagemEm2612 = await ultimaImagemDosFilmes2612', 'data-kineo="imagem-ultima-leitura"', 'const requested = requestedFilmModeLabel(q)']) {
    assert.ok(prior.includes(anchor) && output.includes(anchor), anchor)
  }
  challenge(prior, file, semVideoFiel2610, file === editor ? [
    "const capacityLocale = useInterfaceLanguage('avisos')", 'const ladderCapacity = getPostVideoCapacity(',
  ] : ['const imagemEm2612 = await ultimaImagemDosFilmes2612', 'data-kineo="imagem-ultima-leitura"', 'import QualityAssessment from'], /VIDEO-FIEL-2610/)
}
console.log('Estreia e vídeo fiel: janelas, vizinhos, CRLF, inversa e alterações recusadas.')

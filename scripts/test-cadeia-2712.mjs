// Guardiões históricos. Projeção independente pelos deltas de cada entrega,
// preservando todos os bytes externos. Não se executa produto, não se gera recibo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { semK4Sempre0511 } from './test-support/desfaz-k4-sempre-0511.mjs'
import { semDecisoesPreco3110 } from './test-support/desfaz-decisoes-preco-3110.mjs'
import { semRecusaBotao3110 } from './test-support/desfaz-recusa-botao-3110.mjs'
import { semFilaQuedaFal2810 } from './test-support/desfaz-fila-queda-fal-2810.mjs'
import { semRostoCards2810 } from './test-support/desfaz-rosto-cards-2810.mjs'
import { semElencoEpoca2710, semJuizFicha2710, semConsertos2710 } from './test-support/desfaz-consertos-2710.mjs'

const route = 'app/api/generate-video-cinematic/route.ts'
const editor = 'app/(dashboard)/generate/GenerateClient.tsx'
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const raw = read(route)
function index(lines, fragment) {
  const hits = lines.flatMap((l, i) => l.includes(fragment) ? [i] : [])
  assert.equal(hits.length, 1, fragment)
  return hits[0]
}
function unchangedOutside(actual, expected, label) {
  if (actual !== expected) {
    const lines = actual.split('\n'), want = expected.split('\n')
    const at = lines.findIndex((l, i) => l !== want[i])
    assert.fail(label + ' divergiu na linha ' + (at < 0 ? lines.length + 1 : at + 1))
  }
}

const recusa = 'KINEO-RECUSA-BOTAO-3110'
const fila = 'KINEO-FILA-QUEDA-FAL-2810'
const epoca = 'KINEO-ELENCO-EPOCA-2710'
const juiz = 'KINEO-JUIZ-FICHA-2710'
const banco = 'KINEO-BANCO-PROVA-2710'
const prior = semDecisoesPreco3110(semK4Sempre0511(raw, route), route)
const noButton = prior.split('\n').filter(l => !l.includes(recusa)).join('\n')
unchangedOutside(semRecusaBotao3110(prior, route), noButton, 'recusa')
const beforeQueue = noButton.split('\n')
const service = index(beforeQueue, fila + ' — modo serviço:')
const park = index(beforeQueue, fila + ' — ESTACIONAR em vez de perder')
assert.equal(beforeQueue[service + 23], '    } // ' + fila)
assert.equal(beforeQueue[park + 17], '    } // ' + fila)
beforeQueue.splice(park, 18)
beforeQueue.splice(service, 24, '    const supabase = createClient()', '    const { data: { user } } = await supabase.auth.getUser()')
const noQueue = beforeQueue.filter(l => !l.includes(fila)).join('\n')
unchangedOutside(semFilaQuedaFal2810(noButton, route), noQueue, 'fila')
unchangedOutside(semRostoCards2810(raw, route), noQueue, 'encadeamento')
const eraLines = noQueue.split('\n')
eraLines[index(eraLines, 'import { aplicarElencoEEpoca, epocaDaHistoria,')] = "import { epocaDaHistoria } from '@/lib/cinematic/elencoEpoca'"
eraLines[index(eraLines, 'monumento?: { lugar: string; curado: boolean;')] += ' — lugar real ancorado (cenas com o nome / reparadas pela verificação)'
const noEra = eraLines.filter(l => !l.includes(epoca)).join('\n')
unchangedOutside(semElencoEpoca2710(raw, route), noEra, 'elenco')
const judgeLines = noEra.split('\n')
const assignment = index(judgeLines, 'Object.assign(julgado.relato, metadadoSemFolha(semFolha),')
assert.ok(judgeLines[assignment + 1].includes(juiz))
judgeLines.splice(assignment, 1)
const noJudge = judgeLines.filter(l => !l.includes(juiz)).join('\n')
unchangedOutside(semJuizFicha2710(raw, route), noJudge, 'juiz')
const bankLines = noJudge.split('\n')
const body = index(bankLines, "dry_run?: boolean | 'stills'; /* " + banco)
bankLines[body] = bankLines[body].replace(/dry_run\?: boolean \| 'stills'; \/\* KINEO-BANCO-PROVA-2710 [^*]*\*\//, 'dry_run?: boolean;')
bankLines[index(bankLines, 'const generationSeed = bancoProvaStills')] = '    const generationSeed = deterministicSeed(billingReference)'
const endBank = index(bankLines, "dry_run: 'stills', family: 'classic', refunded: bancoRefunded")
assert.equal(bankLines[endBank + 2], '')
bankLines.splice(endBank + 2, 1)
const expected = bankLines.filter(l => !l.includes(banco)).join('\n')
unchangedOutside(semConsertos2710(raw, route), expected, 'todas')
unchangedOutside(semConsertos2710(expected, route), expected, 'idempotência')
unchangedOutside(semConsertos2710(raw.replaceAll('\n', '\r\n'), route.replaceAll('/', '\\')), expected.replaceAll('\n', '\r\n'), 'CRLF')
unchangedOutside(semConsertos2710('// independente\n' + raw, route), '// independente\n' + expected, 'edição externa')
unchangedOutside(semConsertos2710(raw, 'fora.ts'), raw, 'fora do escopo')

const originalEditor = read(editor)
const current = semK4Sempre0511(originalEditor, editor)
const uiLines = current.split('\n')
const click = index(uiLines, 'function aplicarConsertoDaRecusa(')
assert.equal(uiLines[click + 41], '')
uiLines.splice(click - 4, 46)
uiLines[index(uiLines, 'import { RECUSA_BOTAO_VERSION, fixDaRecusa,')] = "import { MURO_PRIMEIRO_FILME_VERSION, consertoAutomaticoDoPrimeiroFilme } from '@/lib/recusaBotao' // KINEO-MURO-PRIMEIRO-FILME-0311 — no 1º filme ela se aperta sozinha"
const editorExpected = uiLines.filter(l => !l.includes(recusa)).join('\n')
unchangedOutside(semRecusaBotao3110(originalEditor, editor), editorExpected, 'editor')
unchangedOutside(semRecusaBotao3110(editorExpected, editor), editorExpected, 'editor idempotente')

// Exigir o erro da camada alterada, não uma exceção de um vizinho.
function mutants(source, file, fn, marker, anchors) {
  for (const fragment of anchors) {
    const lines = source.split('\n')
    const i = index(lines, fragment)
    const original = lines[i]
    for (const change of [[], [original, original], [original + ' // alteração']]) {
      const copy = [...lines]
      copy.splice(i, 1, ...change)
      assert.throws(() => fn(copy.join('\n'), file), new RegExp(marker), fragment)
    }
  }
}
mutants(raw, route, semConsertos2710, recusa, ['import { anexarFixDaRecusa }', 'import { falaLongaTrancada2212 }'])
mutants(raw, route, semConsertos2710, fila, ['const serviceUserHeader =', 'const pedidoEstacionado = pedidoEstacionavel(', 'const estacionarSePossivel = async'])
mutants(noQueue, route, semConsertos2710, epoca, ['import { aplicarElencoEEpoca, epocaDaHistoria,', 'elencoEpoca?: RelatoElencoEpoca', 'let elencoEpocaRelato: RelatoElencoEpoca'])
mutants(noEra, route, semConsertos2710, juiz, ['const fichaLiteral = !qualidadeHerdada', 'const fichaLiteral15 = !qualidadeHerdada', 'const semFolha = await julgarSemFolha(', 'Object.assign(julgado.relato, metadadoSemFolha(semFolha),', '...relatoJuizFicha(juizFichaEstado,'])
mutants(noJudge, route, semConsertos2710, banco, ["dry_run?: boolean | 'stills'; /* " + banco, 'bancoProvaFolha = { folhas:', 'if (bancoProvaStills) { // ' + banco])
mutants(originalEditor, editor, semRecusaBotao3110, recusa, ['import RecusaBotao from', 'const [recusaResposta, setRecusaResposta]', 'if (!res.ok) setRecusaResposta(data', 'setRecusaResposta(!res.ok ? data : null)', 'function aplicarConsertoDaRecusa(', 'const recusaBotaoNaTela = recusaBotoes', '— a saída da recusa, em 1 clique'])
console.log('PASS cadeia 27/12 com preservação integral, idempotência e mutantes da rota e do editor')

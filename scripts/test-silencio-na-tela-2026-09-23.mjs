// KINEO-SILENCIO-NA-TELA-2026-09-23 + KINEO-EDITAR-VOLTA-AO-STUDIO-2026-09-23
// Caso real: render H3 do fundador (23/09, 4e2767cd) recusado com
// plan_silence_inside_scenes, words_to_add=19. A tela dizia só "This video
// needs a review"; e "Edit my idea" prendia quem veio do /studio na cortina
// "Directing your film…". Guardião roda o parser de verdade (type stripping).
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { isDeepStrictEqual } from 'node:util'
import { qualityEditor } from './test-support/gerador-2912.mjs'
import { parseQualityFailureExit, ADD_WORDS_REASONS } from '../lib/qualityFailureExit.ts'

let ok = 0, falhas = 0
const checa = (nome, cond) => { if (cond) ok++; else { falhas++; console.log('  ✗ ' + nome) } }
const norm = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

const falha = (reason) => ({ generationId: '4e2767cd-2cbf-43a9-a98f-6cdc174885fb', reason, refunded: true, refundConfirmed: true, claimReleased: true, noDebit: false, canEdit: true, retryable: false })
const corpo = { qualityCheckFailed: true, reason: 'plan_silence_inside_scenes', wordsToAdd: 19 }

const s = parseQualityFailureExit(corpo, falha('plan_silence_inside_scenes'))
checa('silêncio com wordsToAdd=19 → guidance add_words e 19 palavras', s?.guidance === 'add_words' && s?.wordsToAdd === 19)
checa('a razão do silêncio está no conjunto', ADD_WORDS_REASONS.has('plan_silence_inside_scenes'))
checa('sem wordsToAdd → sem guidance (tela genérica, nunca número inventado)', parseQualityFailureExit({ qualityCheckFailed: true }, falha('plan_silence_inside_scenes'))?.guidance === null)
checa('wordsToAdd inválido (texto, 0, fração, negativo) → null', ['19', 0, 2.5, -3].every((v) => parseQualityFailureExit({ wordsToAdd: v }, falha('plan_silence_inside_scenes'))?.wordsToAdd === null))
checa('outra razão com wordsToAdd no corpo não vira add_words', parseQualityFailureExit(corpo, falha('plan_duration_below_request'))?.guidance === null)
checa('S25 continua engine_or_format e sem palavras', (() => { const e = parseQualityFailureExit(corpo, falha('s25_dialogue_without_host')); return e?.guidance === 'engine_or_format' && e?.wordsToAdd === null })())
checa('sem falha validada → sem saída', parseQualityFailureExit(corpo, null) === null)

const painel = norm('components/VideoQualityFailurePanel.tsx')
checa('painel troca título pelo de palavras quando add_words', painel.includes("wordsToAdd !== null ? copy.wordsTitle : copy.title"))
checa('painel diz o número do servidor', painel.includes('copy.wordsDetail(wordsToAdd)') && /Add about \$\{n\} more word/.test(painel))
checa('painel lê add_words da saída, não recalcula', painel.includes("exit?.guidance === 'add_words' ? exit.wordsToAdd : null"))
checa('as dez línguas do painel têm a mesma frase', (painel.match(/wordsDetail: \(n: number\)/g) ?? []).length === 10 && (painel.match(/wordsTitle: /g) ?? []).length === 10)

const cliente = norm('app/(dashboard)/generate/GenerateClient.tsx')
const i = cliente.indexOf('const editAfterQualityFailure = useCallback(')
const fim = cliente.indexOf('\n  const [clipUrls,', i)
const bloco = cliente.slice(i, fim)
checa('editar depende de conta, duração, modo e prompt atuais', i > 0 && fim > i && /\[initialUserId, duration, mode, prompt\]\)/.test(bloco))
checa('silêncio não entra na edição curta de narração longa', bloco.includes("const tooLong = failed.reason === 'narration_over_short_clip'") &&
  bloco.includes('const reviewSameScript = tooLong &&') && bloco.includes('if (reviewSameScript && structuredScriptRef.current)'))

const ref = current => ({ current })
const pedido = { text: 'Un barco de papel', language: 'es', engine: 'seedance', duration: 35, aspect: '16:9', verbatim: true, dialogue: null, hd1080: true }
function editar(guardar) {
  const editor = qualityEditor(), falhou = falha(corpo.reason)
  const estado = {}
  const escopo = {
    ...editor.scope, useCallback: fn => fn, duration: 15, mode: 'cinematic_ai', prompt: 'Old form text',
    qualityFailureRef: ref(falhou), generationAttemptRef: ref(falhou.generationId),
    generationInFlightRef: ref(true), composeStartedRef: ref(true),
  }
  for (const campo of ['QualityFailure','QualityFailureExit','Error','GenerationId','RenderId','ClipUrls','CaixaDoRoteiro','Phase','Prompt']) {
    escopo['set' + campo] = valor => { estado[campo] = valor }
  }
  if (guardar) {
    editor.scope.window.location.search = '?studio=1&autoanalyze=1'
    editor.save('owner', falhou.generationId, pedido)
  }
  vm.runInNewContext(ts.transpileModule(bloco + '\neditAfterQualityFailure()', { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, escopo, { timeout: 5000 })
  return { editor, estado }
}
const { editor } = editar(true), destino = editor.destinations[0] ?? ''
const id = new URL(destino, 'https://app.invalid').searchParams.get('checkout_return')
checa('o pedido recusado abre no editor novo', editor.destinations.length === 1 && /^\/create\/film\?checkout_return=[a-f0-9-]{36}$/.test(destino))
checa('a volta leva texto, motor, duração, modo, língua, formato e HD', isDeepStrictEqual({ ...editor.peek('owner', id) }, pedido))
checa('a volta NÃO leva autoanalyze nem studio=1 (não redispara)', !/prompt=|autoanalyze|studio=1/.test(destino))
const local = editar(false)
checa('sem o pedido na memória volta à edição local sem perder o texto', local.editor.destinations.length === 0 && local.estado.Phase === 'idle' && local.estado.CaixaDoRoteiro === true && !('Prompt' in local.estado))

console.log(`${ok} ok · ${falhas} falhas`)
if (falhas) process.exit(1)

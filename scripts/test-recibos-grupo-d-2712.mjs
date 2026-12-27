// Contraprovas independentes para a rodada 6. Só lê os arquivos versionados.
// Os selos são os de outubro. Os guardiões de origem continuam na bateria.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'
import { semVozNativa2610 } from './test-support/desfaz-voz-nativa-2610.mjs'
import { semIdiomasFormatos2410 } from './test-support/desfaz-idiomas-formatos-2410.mjs'
import { semConsertos2710 } from './test-support/desfaz-consertos-2710.mjs'
import { bytesDoSelo2610, REBASE } from './test-support/leva-rebase-2610.mjs'

const read = file => readFileSync(fileURLToPath(new URL('../' + file, import.meta.url)), 'utf8').replace(/\r\n/g, '\n')
const hash = source => createHash('sha256').update(source).digest('hex')
const crlf = source => source.replaceAll('\n', '\r\n')
const language = 'lib/textLanguage.ts'
const ai = 'lib/openai.ts'
const compose = 'lib/compose.ts'
const status = 'app/api/compose/status/[renderId]/route.ts'

function mutate(source, anchor, replacement) {
  assert.equal(source.split(anchor).length, 2, 'âncora única: ' + anchor)
  const changed = source.replace(anchor, () => replacement)
  assert.notEqual(changed, source)
  return changed
}
function checkUndo(file, undo, target, anchors) {
  const source = read(file)
  const restored = undo(source, file)
  assert.equal(hash(restored), target, file + ' · selo histórico')
  assert.equal(hash(undo(crlf(source), file.replaceAll('/', '\\'))), hash(crlf(restored)), file + ' · CRLF')
  assert.equal(hash(undo(restored, file)), target, file + ' · idempotência')
  for (const anchor of anchors) {
    for (const value of ['', anchor + anchor, anchor + 'X']) {
      const mutant = mutate(source, anchor, value)
      assert.throws(() => undo(mutant, file), /desfaz/i, 'mutação da camada ou da vizinhança · ' + file)
    }
  }
  assert.throws(() => undo(source + '// edição desconhecida\n', file), /desfaz/i)
}
checkUndo(language, semVozNativa2610, 'f30851532d242cb05e7ac710de917c5358947b235cdb39c61b865c6bc3d2103d', [
  '0x0660', 'export function numeroPresoAPalavraRtl(', "export const DEFAULT_CAPTION_FONT = 'Montserrat'",
])
checkUndo(ai, semIdiomasFormatos2410, 'f341e39775443d7940905b64ee5426f2e7abd396f65084e0462b951671117756', [
  'import { audioComRede2512 }', "if (prop === 'audio') return audioComRede2512(getClient())",
  "if (prop === 'chat') return chatWithLlmFallback(getClient(), OPENAI_TIMEOUT_MS)",
])

// O recibo não prova o comportamento novo. Executar os módulos atuais isolados
// e provar que o desvio de voz de 25/12 não tomou o caminho de chat ou vice-versa.
function load(raw, imports) {
  const js = ts.transpileModule(raw, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  const sandbox = { exports: {}, process: { env: { OPENAI_API_KEY: 'offline' } }, require(name) {
    assert.ok(Object.hasOwn(imports, name), 'import não previsto ' + name)
    return imports[name]
  } }
  vm.runInNewContext(js, sandbox)
  return sandbox.exports
}
const languages = load(read(language), { './linguaDoTexto2612': {} })
assert.equal(languages.algarismosDaLegendaRtl('١٬٢٣٤٫٥٠ e ۲۰۲۶'), '1,234.50 e 2026')
assert.equal(languages.algarismosDaLegendaRtl('१ ২'), '१ ২')
assert.equal(languages.numeroPresoAPalavraRtl('عام', '١٩٢٢'), true)
assert.equal(languages.numeroPresoAPalavraRtl('عام،', '١٩٢٢'), false)
for (const code of ['pt', 'es']) assert.equal(languages.NARRATION_LANGUAGES.find(item => item.code === code)?.minimaxPrimary, true)
const sdk = { models: {} }, audio = {}, chat = {}, calls = []
const { openai } = load(read(ai), {
  openai: class FakeOpenAI { constructor() { return sdk } },
  '@/lib/textLanguage': languages,
  '@/lib/vozSemOpenAI2512': { audioComRede2512(client) { assert.equal(client, sdk); calls.push('audio'); return audio } },
  '@/lib/llmFallback': { chatWithLlmFallback(client) { assert.equal(client, sdk); calls.push('chat'); return chat } },
})
assert.equal(openai.models, sdk.models)
assert.equal(openai.audio, audio)
assert.equal(openai.chat, chat)
assert.deepEqual(calls, ['audio', 'chat'])

// Enfrenta a cadeia real: mudanças alheias têm de permanecer byte a byte.
// A referência independente usa as posições de 228bc5329, sem consultar as
// janelas ou os hashes do helper. Uma edição fora das janelas deve permanecer.
function checkWindows(file, removed, expectedLines, anchors) {
  const text = read(file)
  const lines = text.split('\n')
  const omit = new Set(removed)
  const expected = lines.map((line, i) => expectedLines[i + 1] ?? line)
    .filter((_, i) => !omit.has(i + 1)).join('\n')
  const restored = semConsertos2710(text, file)
  assert.equal(hash(restored), hash(expected), file + ' · diferenças exatas')
  assert.equal(hash(semConsertos2710(crlf(text), file)), hash(crlf(expected)))
  assert.equal(hash(semConsertos2710(restored, file)), hash(restored))
  const outside = '\n// edição fora das janelas\n'
  assert.equal(hash(semConsertos2710(text + outside, file)), hash(expected + outside))
  for (const anchor of anchors) {
    const row = lines.find(line => line.includes(anchor))
    assert.ok(row)
    for (const value of ['', row + '\n' + row, row + 'X']) {
      const mutant = mutate(text, row, value)
      assert.throws(() => semConsertos2710(mutant, file), /desfaz/i, 'mutação das janelas · ' + file + ' · ' + anchor)
    }
  }
}
// A cadeia também desfaz o teto de 05/11 em compose (linhas 2582 e 2583).
checkWindows(compose, [161, 162, 167, 2014, 2152, 2153, 2154, 2155, 2156, 2163, 2582], {
  12: "import { captionFontFor, DEFAULT_CAPTION_FONT, type NarrationLanguage } from '@/lib/textLanguage' // KINEO-IDIOMAS-15-2026-09-17",
  2230: "    if (Array.isArray(karaokeWords) && karaokeWords.length > 1 && duration > 0.3) {",
  2583: "  let totalDuration = clamp(Math.ceil(masterDuration * 10) / 10, hasAvatar ? 3 : 5, 90)",
}, [
  "import { captionFontFor, DEFAULT_CAPTION_FONT, isRtlLanguage",
  "let ACTIVE_CAPTION_RTL = false",
  "text: captionUpper(text ?? ''),",
  "let totalDuration = clamp(Math.ceil(masterDuration * 10) / 10, hasAvatar ? 3 : 5, hasAvatar ? 90 : 120)",
])
// A leitura de status também desfaz a vitrine de 26/12 nos imports, no rodapé e no pedido de avaliação.
checkWindows(status, [45, 46, 61, 143, 144, 145, 173, 174, 175, 176, 177, 178, 603, 1235, 1236, 1237, 1238, 1239, 1240, 1241, 1258, 1345, 1355], {
  148: "}): Promise<{ ok: boolean; id?: string; error?: string; duplicate?: boolean; title?: string | null }> {",
  179: "  // 1ª linha do tema, sem [marcadores]. KINEO-ROTEIRO-LIMPO-0312 — e sem rótulo de estrutura (vídeo a03f5393",
  181: "  const derivedTitle = tituloDoTema(args.topic)",
  182: "  const tituloGravado = args.nomear ? args.nomear(derivedTitle, args.topic) : derivedTitle // KINEO-NOME-SEM-FALANTE-2412",
  194: "    topic: args.topic,",
  234: "    return { ok: true, id: String(id), title: tituloGravado }",
  243: "    return { ok: true, duplicate: true, id, title: tituloGravado }",
  576: "    const topicFinal = topic || topicFromClaim",
  1334: "            const safeTopic = (topic || 'your topic').replace(/[<>]/g, '')",
  1496: "                ${feedbackRowHtml(shareVideoId, process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com', 'video_ready_delivery', 'dark')}",
}, [
  "temasCandidatos?: () => Array",
  "const temaEscolhido = escolherTemaDoFilme",
  "return { ok: true, id: String(id), topic:",
  "return { ok: true, duplicate: true, id, topic:",
  "temasCandidatos: () => [",
  "if (result.topic) topicFinal = result.topic",
])

const file = 'docs/qa/affiliate-50-2610/.gitattributes'
const signature = '6d0896c6b665c761b6a231e841364c9850ee55cde62abbe99bfea01e467a0769'
const raw = read(file)
assert.equal(REBASE.sources[file].hash, signature)
for (const exact of [raw, crlf(raw)]) assert.equal(hash(bytesDoSelo2610(file, Buffer.from(exact))), signature)
for (const bad of [raw.replace('\n', '\r\n'), raw.trimEnd(), raw + ' ', raw.replace('-text', 'text')]) {
  assert.notEqual(bad, raw)
  assert.notEqual(hash(bytesDoSelo2610(file, Buffer.from(bad))), signature)
}
const binary = Buffer.from(raw)
assert.equal(bytesDoSelo2610('docs/qa/affiliate-50-2610/evidence/data', binary), binary)
console.log('OK · recibos de voz, idioma, composição, status e atributos de 26/10')

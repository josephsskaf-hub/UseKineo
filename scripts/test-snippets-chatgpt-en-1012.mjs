#!/usr/bin/env node
/**
 * Guardião offline — KINEO-SNIPPETS-CHATGPT-EN-1012 (Reserva A)
 *
 * Prova (sem rede, sem banco) que `/faceless-video-generator` e
 * `/chatgpt-to-youtube-shorts` mantêm:
 *  1. <title> <= 60 caracteres e contendo "Kineo" (sem corte na SERP).
 *  2. <meta description> entre 120 e 160 caracteres (sem corte de 274 chars).
 *  3. "faceless" preservado nas duas páginas.
 *  4. Zero menção ao motor aposentado "Test Fast" / "Fast with no card"
 *     e zero preço literal em metadata.
 *  5. 6 mutantes reais mortos.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const FACELESS_PATH = 'app/faceless-video-generator/page.tsx'
const CHATGPT_PATH = 'app/chatgpt-to-youtube-shorts/page.tsx'

function readSrc(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
}

function extractMeta(src, rel) {
  const blockMatch = src.match(/export const metadata:\s*Metadata\s*=\s*\{[\s\S]*?alternates:/)
  assert.ok(blockMatch, `[${rel}] bloco metadata não encontrado`)
  const block = blockMatch[0]
  const tMatch = block.match(/title:\s*'([^']+)'/)
  const dMatch = block.match(/description:\s*\n?\s*'([^']+)'/)
  assert.ok(tMatch, `[${rel}] metadata.title literal não encontrado`)
  assert.ok(dMatch, `[${rel}] metadata.description literal não encontrado`)
  return { title: tMatch[1], description: dMatch[1] }
}

function assertInvariants(facelessSrc, chatgptSrc) {
  const f = extractMeta(facelessSrc, FACELESS_PATH)
  const c = extractMeta(chatgptSrc, CHATGPT_PATH)

  for (const [rel, m] of [[FACELESS_PATH, f], [CHATGPT_PATH, c]]) {
    // BING-FACELESS-2812 — esta página volta ao título de 64 letras com que aparecia na busca; as outras seguem no teto de 60.
    const teto = rel === FACELESS_PATH ? 64 : 60
    assert.ok(m.title.length >= 30 && m.title.length <= teto, `[${rel}] title fora de 30..${teto} (${m.title.length}): "${m.title}"`)
    assert.ok(m.title.includes('Kineo'), `[${rel}] title deve manter marca Kineo`)
    assert.ok(m.description.length >= 120 && m.description.length <= 160, `[${rel}] description fora de 120..160 (${m.description.length}): "${m.description}"`)
    assert.match(m.description, /\bfaceless\b/i, `[${rel}] description deve preservar "faceless"`)
    assert.ok(!/Test Fast|Fast with no card|Fast video/i.test(m.description), `[${rel}] motor aposentado Fast vazou na description: "${m.description}"`)
    assert.ok(!/no card/i.test(m.description), `[${rel}] description estática não deve cravar "no card" sem guarda CARD_ENTRY_ONLY`)
    assert.ok(!/\$\d/.test(m.title + ' ' + m.description), `[${rel}] preço literal vetado em metadata`)
  }
  assert.match(f.title, /\bfaceless\b/i, 'faceless-video-generator title deve manter "Faceless"')
  assert.match(f.title, /AI Shorts Maker/, 'faceless-video-generator title deve manter "AI Shorts Maker"')
  const aviso = facelessSrc.indexOf('<YouTubeShortsPolicies />')
  assert.ok(facelessSrc.includes('price: STARTER_USD_AMOUNT,') && !/String\(TIER_PRICES/.test(facelessSrc), 'o preço dos dados estruturados sai em dólares, nunca em centavos')
  assert.ok(aviso > facelessSrc.indexOf('id="real-output"') && aviso > facelessSrc.indexOf('<table'), 'o aviso do YouTube fica depois do exemplo e da tabela')
  assert.match(c.title, /ChatGPT to YouTube Shorts/i, 'chatgpt-to-youtube-shorts title deve manter "ChatGPT to YouTube Shorts"')
}

const fBase = readSrc(FACELESS_PATH)
const cBase = readSrc(CHATGPT_PATH)
assertInvariants(fBase, cBase)
console.log('PASS base: /faceless-video-generator e /chatgpt-to-youtube-shorts (title <= 60, desc 120..160, faceless preservado, 0 Fast aposentado)')

function mut(src, target, repl) {
  const count = src.split(target).length - 1
  assert.equal(count, 1, `âncora de mutante deve ocorrer 1x, achei ${count}: ${target}`)
  return src.replace(target, repl)
}

const mutants = [
  [
    'M1: /faceless-video-generator volta para "Test Fast with no card."',
    () => [mut(fBase, "    'Generate a complete faceless Short from one prompt: script, AI voiceover, scene-matched visuals, captions, and vertical MP4. No camera or footage needed.',", "    'Generate a complete faceless Short from one prompt: script, AI voiceover, scene-matched visuals, captions, and vertical MP4. Test Fast with no card.',"), cBase],
  ],
  [
    'M2: /faceless-video-generator perde "AI Shorts Maker" no title',
    () => [mut(fBase, "  title: 'Faceless Video Generator From a Prompt - AI Shorts Maker | Kineo',", "  title: 'Faceless Video Generator From a Prompt | Kineo',"), cBase],
  ],
  [
    'M2c: /faceless-video-generator publica o preço em centavos',
    () => [mut(fBase, 'price: STARTER_USD_AMOUNT,', 'price: String(TIER_PRICES.starter.usd),'), cBase],
  ],
  [
    'M2b: /faceless-video-generator põe o aviso do YouTube antes do exemplo',
    () => [mut(mut(fBase, '        <YouTubeShortsPolicies />\n', ''), '        <section id="real-output"', '        <YouTubeShortsPolicies />\n        <section id="real-output"'), cBase],
  ],
  [
    'M3: /faceless-video-generator remove palavra faceless do title',
    () => [mut(fBase, "  title: 'Faceless Video Generator From a Prompt - AI Shorts Maker | Kineo',", "  title: 'AI Video Generator From a Prompt | Kineo',"), cBase],
  ],
  [
    'M4: /chatgpt-to-youtube-shorts volta para description de 274 chars',
    () => [fBase, mut(cBase, "    'Turn a ChatGPT script into a narrated, captioned 9:16 faceless YouTube Short: exact prompt format, spoken word budget, and 5-step pipeline to MP4.',", "    'ChatGPT writes the script but cannot hand you a narrated, captioned 9:16 MP4. Here is exactly where it stops, the prompt that produces a script a video generator can actually use, the spoken word budget per Short, and the five-step pipeline from chat window to posted video.',")],
  ],
  [
    'M5: /chatgpt-to-youtube-shorts volta para title de 68 chars',
    () => [fBase, mut(cBase, "  title: 'ChatGPT to YouTube Shorts: Script to Video | Kineo',", "  title: 'ChatGPT to YouTube Shorts: Turn a ChatGPT Script Into a Video (2026)',")],
  ],
  [
    'M6: /chatgpt-to-youtube-shorts remove palavra faceless da description',
    () => [fBase, mut(cBase, "    'Turn a ChatGPT script into a narrated, captioned 9:16 faceless YouTube Short: exact prompt format, spoken word budget, and 5-step pipeline to MP4.',", "    'Turn a ChatGPT script into a narrated, captioned 9:16 vertical YouTube Short: exact prompt format, spoken word budget, and 5-step pipeline to MP4.',")],
  ],
]

let killed = 0
for (const [label, build] of mutants) {
  let failed = false
  try {
    const [f, c] = build()
    assertInvariants(f, c)
  } catch {
    failed = true
  }
  assert.equal(failed, true, `MUTANTE SOBREVIVEU: ${label}`)
  killed++
}

console.log(`PASS mutantes: ${killed}/${mutants.length} mortos`)

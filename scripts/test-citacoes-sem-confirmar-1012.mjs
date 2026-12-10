// Guardião KINEO-CITACOES-SEM-CONFIRMAR-1012 — garante que a tag interna em português
// "[CONFIRMAR]" nunca vaze crua nas páginas de citação em inglês renderizadas por
// components/CitationAnswerPage.tsx (HTML nem JSON-LD FAQPage), e que a linha da própria
// Kineo mostre a duração real derivada de supportedDurationsFor('seedance').
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import vm from 'node:vm'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
let ts
try {
  ts = require('typescript')
} catch {
  ts = require('C:/kineo/node_modules/typescript')
}

const HELPER_PATH = resolve(root, 'lib/growth/citationConfirmarCopy.ts')
const PAGE_PATH = resolve(root, 'components/CitationAnswerPage.tsx')
const ANSWERS_PATH = resolve(root, 'lib/growth/citationAnswers.ts')
const SITEMAP_PATH = resolve(root, 'app/sitemap.ts')

const helperRaw = readFileSync(HELPER_PATH, 'utf8').replace(/\r\n/g, '\n')
const pageRaw = readFileSync(PAGE_PATH, 'utf8').replace(/\r\n/g, '\n')
const answersRaw = readFileSync(ANSWERS_PATH, 'utf8').replace(/\r\n/g, '\n')
const sitemapRaw = readFileSync(SITEMAP_PATH, 'utf8').replace(/\r\n/g, '\n')

function loadHelper(src) {
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const mod = { exports: {} }
  vm.runInNewContext(js, { module: mod, exports: mod.exports })
  return mod.exports
}

function verifyPageSource(src) {
  const withoutLineComments = src.replace(/\/\/[^\n]*/g, '')
  return (
    !withoutLineComments.includes('[CONFIRMAR]') &&
    !withoutLineComments.includes('CONFIRMAR') &&
    src.includes("from '@/lib/durationByEngine'") &&
    src.includes("supportedDurationsFor('seedance')") &&
    src.includes('Standard selectable target: up to {KINEO_MAX_SECONDS} seconds') &&
    src.includes('Global maximum across all engines: {CITATION_UNCONFIRMED_LABEL}') &&
    src.includes('acceptedAnswer: { \'@type\': \'Answer\', text: sanitizeCitationText(text) }') &&
    src.includes('{sanitizeCitationText(sentence)}') &&
    src.includes('{sanitizeCitationText(item)}') &&
    src.includes('{sanitizeCitationText(competitor.kind)}') &&
    src.includes('{sanitizeCitationText(item.answer)}')
  )
}

function verifySitemapSource(src) {
  return (
    src.includes("from '@/lib/growth/citationConfirmarCopy'") &&
    src.includes('citationConfirmarLastmodFor(path,')
  )
}

let ok = 0
let fail = 0
function check(label, cond) {
  if (cond) {
    ok++
    console.log(`PASS: ${label}`)
  } else {
    fail++
    console.error(`FAIL: ${label}`)
  }
}

const H = loadHelper(helperRaw)

// R0. Helper limpa todas as ocorrências reais de [CONFIRMAR] presentes em citationAnswers.ts
const realConfirmarLines = answersRaw
  .split('\n')
  .filter((line) => line.includes('[CONFIRMAR]'))
check(`encontrou ocorrências reais de [CONFIRMAR] em citationAnswers.ts (${realConfirmarLines.length} linhas)`, realConfirmarLines.length >= 8)

const allSanitizedClean = realConfirmarLines.every((line) => {
  const cleaned = H.sanitizeCitationText(line)
  return !cleaned.includes('[CONFIRMAR]') && !cleaned.includes('CONFIRMAR')
})
check('sanitizeCitationText remove 100% dos [CONFIRMAR] reais de citationAnswers.ts', allSanitizedClean)

// R1. Casos gramaticais em inglês
check(
  'início de frase "[CONFIRMAR] The..." vira "Not confirmed. The..."',
  H.sanitizeCitationText('[CONFIRMAR] The public fact sheet does not establish an InVideo project importer.') ===
    'Not confirmed. The public fact sheet does not establish an InVideo project importer.'
)
check(
  'meio de frase "remain [CONFIRMAR]." vira "remain not confirmed."',
  H.sanitizeCitationText('Final-runtime tolerance and the global maximum remain [CONFIRMAR].') ===
    'Final-runtime tolerance and the global maximum remain not confirmed.'
)
check(
  '"[CONFIRMAR] workflow" vira "Unconfirmed workflow"',
  H.sanitizeCitationText('[CONFIRMAR] workflow') === 'Unconfirmed workflow'
)
check(
  'texto sem [CONFIRMAR] volta intacto',
  H.sanitizeCitationText('Trial videos are watermarked.') === 'Trial videos are watermarked.'
)

// R2. CitationAnswerPage.tsx não contém nenhum [CONFIRMAR], rotula Standard selectable target alinhado ao FAQ de Horror e higieniza todos os campos
check('CitationAnswerPage.tsx livre de [CONFIRMAR], alvo Standard + máximo global alinhado ao FAQ e sanitizeCitationText em todos os pontos', verifyPageSource(pageRaw))

// R2b. lastmod das páginas de citação higienizadas avançado no sitemap sem retroceder datas mais novas
check(
  'citationConfirmarLastmodFor avança horror-story-60-seconds para 2026-12-10T18:15:00.000Z e preserva data mais nova / rotas fora da lista',
  H.citationConfirmarLastmodFor('/ai-video-generator/horror-story-60-seconds', '2026-10-08T12:00:00.000Z').toISOString() === '2026-12-10T18:15:00.000Z' &&
    H.citationConfirmarLastmodFor('/ai-video-generator/horror-story-60-seconds', '2026-12-20T00:00:00.000Z') === '2026-12-20T00:00:00.000Z' &&
    H.citationConfirmarLastmodFor('/pricing', '2026-10-01T00:00:00.000Z') === '2026-10-01T00:00:00.000Z'
)
check('app/sitemap.ts aplica citationConfirmarLastmodFor em CITATION_ANSWER_LINKS', verifySitemapSource(sitemapRaw))

// R3. Mutantes reais — cada regressão precisa falhar
const helperMutants = [
  [
    'helper deixa passar [CONFIRMAR] no meio da frase',
    ".replace(/\\bremain\\s+\\[CONFIRMAR\\]/gi, 'remain not confirmed')\n    .replace(/\\[CONFIRMAR\\]\\s+workflow\\b/g, 'Unconfirmed workflow')\n    .replace(/\\[CONFIRMAR\\]/g, CITATION_UNCONFIRMED_LABEL)",
    ".replace(/\\[CONFIRMAR\\]\\s+workflow\\b/g, 'Unconfirmed workflow')",
    (M) => M.sanitizeCitationText('Exact runtime tolerance remains [CONFIRMAR].').includes('[CONFIRMAR]'),
  ],
  [
    'helper não trata múltiplas ocorrências na mesma string',
    '.replace(/\\[CONFIRMAR\\]/g, CITATION_UNCONFIRMED_LABEL)',
    '.replace(\'[CONFIRMAR]\', CITATION_UNCONFIRMED_LABEL)',
    (M) => M.sanitizeCitationText('A: [CONFIRMAR]; B: [CONFIRMAR].').includes('[CONFIRMAR]'),
  ],
]

for (const [name, from, to, isBroken] of helperMutants) {
  const applied = helperRaw.includes(from)
  const mutated = applied ? loadHelper(helperRaw.replace(from, to)) : null
  const killed = applied && isBroken(mutated)
  check(`mutante helper "${name}" detectado e morto`, killed)
}

const pageMutants = [
  ['reintroduzir [CONFIRMAR] na linha da própria Kineo', 'Standard selectable target: up to {KINEO_MAX_SECONDS} seconds', '<span className="kc-unknown">[CONFIRMAR]</span>'],
  ['rotular alvo Standard como máximo genérico de toda a Kineo', 'Standard selectable target: up to {KINEO_MAX_SECONDS} seconds', 'Up to {KINEO_MAX_SECONDS} seconds'],
  ['remover alinhamento do máximo global com o FAQ', 'Global maximum across all engines: {CITATION_UNCONFIRMED_LABEL}. ', ''],
  ['reintroduzir [CONFIRMAR] nas células dos concorrentes', '<span className="kc-unknown">{CITATION_UNCONFIRMED_LABEL}</span>', '<span className="kc-unknown">[CONFIRMAR]</span>'],
  ['remover sanitizeCitationText do JSON-LD FAQPage', "acceptedAnswer: { '@type': 'Answer', text: sanitizeCitationText(text) }", "acceptedAnswer: { '@type': 'Answer', text }"],
  ['remover sanitizeCitationText dos itens de check', '{sanitizeCitationText(item)}', '{item}'],
]

for (const [name, from, to] of pageMutants) {
  const applied = pageRaw.includes(from)
  const killed = applied && !verifyPageSource(pageRaw.replace(from, to))
  check(`mutante página "${name}" detectado e morto`, killed)
}

const sitemapMutantFrom = 'citationConfirmarLastmodFor(path, GEO_RODADA3_STATIC_PATHS.includes(path) ? GEO_RODADA3_LAST_MODIFIED : CITATION_REVIEW_DATE)'
const sitemapMutantTo = 'GEO_RODADA3_STATIC_PATHS.includes(path) ? GEO_RODADA3_LAST_MODIFIED : CITATION_REVIEW_DATE'
check(
  'mutante sitemap "remover lastmod das páginas de citação" detectado e morto',
  sitemapRaw.includes(sitemapMutantFrom) && !verifySitemapSource(sitemapRaw.replace(sitemapMutantFrom, sitemapMutantTo))
)

console.log(`\nResumo: ${ok} PASS, ${fail} FAIL`)
if (fail > 0) process.exit(1)

// KINEO-MOTORES-LIMPOS-0212 — guardião offline da limpeza de "Seedance 1.5" e "Kling 3" como motor atual no texto público.
// Executa os módulos reais (sem rede/banco) e testa mutantes que reinjetam os nomes antigos.
// Rodar: npx tsx scripts/test-motores-limpos-0212.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { offlineModules, React, renderToStaticMarkup } from './gpt24h-offline-support.mjs'
import { moduleAt } from './gpt-5h-test-support.mjs'

process.env.KINEO_REVERSE_TRIAL_ENABLED = 'true'
globalThis.fetch = () => { throw Error('Network forbidden in test-motores-limpos-0212') }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n')
const stripComments = (src) => src
  .split('\n')
  .filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l))
  .join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/ .*$/gm, '')

const kineoFacts = await moduleAt('lib/kineoFacts.ts')

function loadAll(rep = {}) {
  const base = offlineModules({
    replacements: rep,
    mocks: {
      'lib/kineoFacts.ts': kineoFacts,
      'components/OrganicCtaLink.tsx': { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) },
    },
  })
  const buy = base('lib/growth/buyCreatorOffer.ts')
  return offlineModules({
    replacements: rep,
    mocks: {
      'lib/kineoFacts.ts': kineoFacts,
      'components/OrganicCtaLink.tsx': base('components/OrganicCtaLink.tsx'),
      'components/BuyCreatorCta.tsx': { __esModule: true, default: ({ page }) => React.createElement('a', { href: buy.buyCreatorHref(page) }, buy.buyCreatorCopy('en').button) },
    },
  })
}

// Arquivos cujo texto de motor atual NÃO pode conter literal "Seedance 1.5" nem "Kling 3" fora de fallback condicional.
const CLEAN_SOURCE_FILES = [
  'lib/growth/vsLote0112Answers.ts',
  'lib/growth/vsAlternativeAnswers.ts',
  'components/CitationAnswerPage.tsx',
  'components/CitationComparisonDecision.tsx',
  'components/Kling4PaidEnginePage.tsx',
  'app/ai-video-generator/page.tsx',
  'app/ai-video-generator/kling-4/page.tsx',
  'app/ai-video-generator/chatgpt-script-to-finished-short/page.tsx',
  'app/ai-video-generator/seedance-2-5/page.tsx',
  'app/ph/page.tsx',
  'app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx',
  'app/ai-video-with-talking-characters/page.tsx',
  'app/ai-robot-video-generator/page.tsx',
  'app/claude-connector/StudioSection.tsx',
  'app/sora-alternative/page.tsx',
  'app/omni-flash-vs-sora/page.tsx',
  'app/youtube-shorts-script-timer/page.tsx',
  'app/youtube-shorts-script-timer/ScriptTimerClient.tsx',
]

function runCheck(rep = {}) {
  const fails = []
  const fail = (tag, msg) => fails.push(`${tag}: ${msg}`)
  const load = loadAll(rep)
  const srcOf = (rel) => (rep[rel] ?? read(rel))

  // 1. Módulos executados com flags atuais (H3_TURBO_PUBLIC=true, KLING4_PAID_LIVE=true)
  const launch = load('lib/engineLaunch.ts')
  assert.equal(launch.H3_TURBO_PUBLIC, true, 'H3_TURBO_PUBLIC esperado ligado')

  const citation = load('lib/growth/citationAnswers.ts')
  if (citation.CITATION_COST_ENGINE_NAME !== 'MiniMax H3 Turbo') fail('CONST', `CITATION_COST_ENGINE_NAME=${citation.CITATION_COST_ENGINE_NAME}`)

  const checkPayload = (tag, obj) => {
    const s = JSON.stringify(obj)
    if (/Seedance 1\.5/i.test(s)) fail(tag, 'contém "Seedance 1.5" no texto renderizado')
    if (/\bKling 3\b/i.test(s)) fail(tag, 'contém "Kling 3" no texto renderizado')
  }

  const rivais = load('lib/growth/vsRivaisAnswers.ts')
  checkPayload('VS_RIVALS', { answers: rivais.VS_RIVAL_ANSWERS, rows: rivais.KINEO_ROWS, costs: rivais.KINEO_REFERENCE_COSTS, list: rivais.KINEO_ENGINE_LIST })
  if (!rivais.KINEO_REFERENCE_COSTS.includes('MiniMax H3 Turbo')) fail('VS_RIVALS', 'KINEO_REFERENCE_COSTS sem MiniMax H3 Turbo')

  const lote = load('lib/growth/vsLote0112Answers.ts')
  checkPayload('VS_LOTE_0112', lote.VS_LOTE_0112_ANSWERS)

  const alts = load('lib/growth/vsAlternativeAnswers.ts')
  checkPayload('VS_ALT', { alt: alts.VS_ALTERNATIVE_ANSWERS, novos: alts.VS_NOVOS_ANSWERS })

  checkPayload('CITATION_ANSWERS', { answers: citation.CITATION_ANSWERS, trial: citation.CITATION_TRIAL_FAQ })

  const cmp = load('lib/comparisons.ts')
  assert.ok(Array.isArray(cmp.PAIRS) && cmp.PAIRS.length > 40, 'lib/comparisons.ts PAIRS vazio')
  checkPayload('COMPARISONS_KINEO', cmp.TOOLS.kineo)
  if (!cmp.TOOLS.kineo.exportLimits.includes('MiniMax H3 Turbo')) fail('COMPARISONS_KINEO', 'exportLimits sem MiniMax H3 Turbo')
  checkPayload('COMPARISONS_ALL', cmp.PAIRS)

  const hub = load('lib/seo/citableHubPages.ts')
  const hubEngs = hub.hubEngines()
  checkPayload('HUB_ENGINES', hubEngs.map((e) => e.name))
  if (!hubEngs.some((e) => e.name === 'MiniMax H3 Turbo')) fail('HUB_ENGINES', 'hubEngines sem MiniMax H3 Turbo')

  const valor = load('lib/valorNoCheckout.ts')
  checkPayload('VALOR_CHECKOUT', valor.PLAN_FINDER_ENGINES)
  if (!valor.PLAN_FINDER_ENGINES.some((e) => e.label === 'MiniMax H3 Turbo')) fail('VALOR_CHECKOUT', 'PLAN_FINDER_ENGINES sem MiniMax H3 Turbo')

  // 2. Render HTML real de páginas /vs chave e kineo-vs-higgsfield
  for (const pageFile of [
    'app/vs/revid-alternative/page.tsx',
    'app/vs/pika-alternative/page.tsx',
    'app/vs/pictory-alternatives-cinematic-shorts/page.tsx',
    'app/vs/invideo-alternatives-faceless-shorts/page.tsx',
    'app/kineo-vs-higgsfield/page.tsx',
  ]) {
    const mod = load(pageFile)
    const html = renderToStaticMarkup(React.createElement(mod.default))
    if (/Seedance 1\.5/i.test(html)) fail('HTML', `${pageFile} ainda renderiza "Seedance 1.5"`)
    if (/\bKling 3\b/i.test(html)) fail('HTML', `${pageFile} ainda renderiza "Kling 3"`)
  }

  // 3. Verificação de fonte limpa nos demais arquivos públicos limpos (sem comentar fora)
  for (const rel of CLEAN_SOURCE_FILES) {
    const code = stripComments(srcOf(rel))
    if (/Seedance 1\.5/.test(code)) fail('SRC', `${rel} ainda tem literal "Seedance 1.5"`)
    if (/\bKling 3\b/.test(code)) fail('SRC', `${rel} ainda tem literal "Kling 3"`)
  }

  // 4. Arena: metadata + FAQ sem Seedance 1.5 nem Kling 3 (preserva selo honesto de vídeo já gravado no card)
  const arenaCode = stripComments(srcOf('app/arena/page.tsx'))
  const arenaHead = arenaCode.slice(0, arenaCode.indexOf('const FIGHTER_CARDS'))
  if (/Seedance 1\.5|\bKling 3\b/.test(arenaHead)) fail('ARENA', 'metadata/lista da arena ainda cita Seedance 1.5 ou Kling 3')
  const arenaFaq = arenaCode.slice(arenaCode.indexOf('const FAQ_JSONLD'))
  if (/Seedance 1\.5|\bKling 3\b/.test(arenaFaq)) fail('ARENA', 'FAQ da arena ainda cita Seedance 1.5 ou Kling 3')

  return fails
}

const real = runCheck()
assert.deepEqual(real, [], `Falhas no mundo real:\n${real.join('\n')}`)
console.log('ok   mundo real: 0 ocorrências de "Seedance 1.5" ou "Kling 3" como motor atual nas superfícies limpas')

const sub = (rel, from, to) => {
  const raw = read(rel)
  assert.ok(raw.includes(from), `mutante não aplicou em ${rel}: ${from}`)
  return { [rel]: raw.replace(from, to) }
}

const MUTANTS = [
  ['M1 vsRivaisAnswers volta Seedance 1.5', () => sub('lib/growth/vsRivaisAnswers.ts', '${CITATION_COST_ENGINE_NAME}', 'Seedance 1.5')],
  ['M2 vsLote0112Answers volta Seedance 1.5', () => sub('lib/growth/vsLote0112Answers.ts', '${CITATION_COST_ENGINE_NAME}', 'Seedance 1.5')],
  ['M3 vsAlternativeAnswers volta Seedance 1.5', () => sub('lib/growth/vsAlternativeAnswers.ts', '${CITATION_COST_ENGINE_NAME}', 'Seedance 1.5')],
  ['M4 comparisons.ts volta Kling 3', () => sub('lib/comparisons.ts', '${PREMIUM_FILM_ENGINE_OFFER_NAME}.', 'Kling 3.')],
  ['M5 comparisons.ts exportLimits volta Seedance', () => sub('lib/comparisons.ts', '${STANDARD_FILM_NAME} ${KINEO_SEEDANCE_COST} credits', 'Seedance 1.5 ${KINEO_SEEDANCE_COST} credits')],
  ['M6 CitationAnswerPage volta Seedance 1.5', () => sub('components/CitationAnswerPage.tsx', '{CITATION_COST_ENGINE_NAME} reference videos', 'Seedance 1.5 reference videos')],
  ['M7 CitationComparisonDecision volta Seedance 1.5', () => sub('components/CitationComparisonDecision.tsx', 'on {CITATION_COST_ENGINE_NAME}', 'on Seedance 1.5')],
  ['M8 kineo-vs-higgsfield volta Seedance 1.5', () => sub('app/kineo-vs-higgsfield/page.tsx', 'made with ${STANDARD_FILM_NAME}', 'made with Seedance 1.5')],
  ['M9 ai-video-generator hub volta Seedance 1.5', () => sub('app/ai-video-generator/page.tsx', '${STANDARD_FILM_NAME}, MiniMax H3', 'Seedance 1.5, MiniMax H3')],
  ['M10 talking-characters volta Kling 3', () => sub('app/ai-video-with-talking-characters/page.tsx', 'MiniMax H3 at ${H3_60_CREDITS}', 'Kling 3 at 150')],
  ['M11 valorNoCheckout volta Seedance 1.5', () => sub('lib/valorNoCheckout.ts', "H3_TURBO_PUBLIC ? 'MiniMax H3 Turbo' : 'Seedance 1.5'", "'Seedance 1.5'")],
  ['M12 citationAnswers trialFaq volta Seedance 1.5', () => sub('lib/growth/citationAnswers.ts', 'with ${CITATION_COST_ENGINE_NAME}.', 'with Seedance 1.5.')],
  ['M13 citableHubPages volta Seedance 1.5', () => sub('lib/seo/citableHubPages.ts', "slug === 'seedance' ? STANDARD_FILM_NAME : geo.name", 'geo.name')],
  ['M14 vsRivaisAnswers KINEO_ENGINE_LIST volta Kling 3', () => sub('lib/growth/vsRivaisAnswers.ts', 'export const KINEO_ENGINE_LIST = VIDEO_ENGINE_LIST_COPY', "export const KINEO_ENGINE_LIST = VIDEO_ENGINE_LIST_COPY.replace('Kling 4.0', 'Kling 3')")],
]

for (const [name, make] of MUTANTS) {
  const fails = runCheck(make())
  assert.ok(fails.length > 0, `mutante ${name} NÃO ficou vermelho!`)
  console.log(`ok   mutante ${name} -> vermelho (${fails[0]})`)
}

console.log(`PASS test-motores-limpos-0212: mundo real + ${MUTANTS.length}/${MUTANTS.length} mutantes vermelhos`)

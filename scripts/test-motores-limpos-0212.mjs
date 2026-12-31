// KINEO-MOTORES-LIMPOS-0212 — guardião offline da limpeza de "Seedance 1.5" e "Kling 3" como motor atual no texto público.
// Executa os módulos reais (sem rede/banco) e testa mutantes que reinjetam os nomes antigos ou quebram maker/durações/preços.
// Rodar: node scripts/test-motores-limpos-0212.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import htmlParser from 'next/dist/compiled/node-html-parser/index.js'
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
  const plain = ({ children }) => React.createElement('div', null, children)
  return offlineModules({
    replacements: rep,
    mocks: {
      'lib/kineoFacts.ts': kineoFacts,
      'components/OrganicCtaLink.tsx': base('components/OrganicCtaLink.tsx'),
      'components/BuyCreatorCta.tsx': { __esModule: true, default: ({ page }) => React.createElement('a', { href: buy.buyCreatorHref(page) }, buy.buyCreatorCopy('en').button) },
      'lib/engineBenchmarkStats.ts': { __esModule: true, getEngineBenchmarkStats: async () => ({ rows: [], totalFilms: 0, measured: true, measuredOn: '2026-12-02', windowDays: 30 }) },
      'lib/studyStats.ts': { __esModule: true, STUDY_REVALIDATE_SECONDS: 0 },
      'components/Footer.tsx': { __esModule: true, default: plain },
      'components/seo/PaginaClara.tsx': { PaginaClaraTopo: plain, PaginaClaraCards: plain, PaginaClaraVitrine: plain },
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
  'app/seedance-kling-veo-in-one-place/page.tsx',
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

async function runCheck(rep = {}) {
  const fails = []
  const fail = (tag, msg) => fails.push(`${tag}: ${msg}`)
  const load = loadAll(rep)
  const srcOf = (rel) => (rep[rel] ?? read(rel))

  // 1. Módulos executados com flags atuais (H3_TURBO_PUBLIC=true)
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

  // Item 1 (BLOQUEIA): citableHubPages.hubEngines() precisa casar MiniMax H3 Turbo com maker MiniMax (nunca ByteDance)
  const hub = load('lib/seo/citableHubPages.ts')
  const hubEngs = hub.hubEngines()
  checkPayload('HUB_ENGINES', hubEngs.map((e) => e.name))
  const stdRow = hubEngs.find((e) => e.slug === 'seedance')
  if (!stdRow || stdRow.name !== 'MiniMax H3 Turbo') fail('HUB_ENGINES', 'hubEngines sem MiniMax H3 Turbo na linha seedance')
  if (!stdRow || stdRow.maker !== 'MiniMax') fail('HUB_MAKER', `linha seedance (MiniMax H3 Turbo) com maker=${stdRow?.maker} (esperado MiniMax)`)

  // Item 6a: valorNoCheckout no navegador (sem process.env.KLING4_PAID_LIVE): Kling 4.0 usa kling4PaidCredits (45/80/150) e recusa 35/90 s
  const valor = load('lib/valorNoCheckout.ts')
  checkPayload('VALOR_CHECKOUT', valor.PLAN_FINDER_ENGINES)
  if (!valor.PLAN_FINDER_ENGINES.some((e) => e.label === 'MiniMax H3 Turbo')) fail('VALOR_CHECKOUT', 'PLAN_FINDER_ENGINES sem MiniMax H3 Turbo')
  const k4_15 = valor.recommendPlan({ perWeek: 1, seconds: 15, engine: 'cinematic' })
  const k4_30 = valor.recommendPlan({ perWeek: 1, seconds: 30, engine: 'cinematic' })
  const k4_60 = valor.recommendPlan({ perWeek: 1, seconds: 60, engine: 'cinematic' })
  if (!k4_15 || k4_15.creditsEach !== 45) fail('VALOR_K4_COST', `Kling 4.0 15 s = ${k4_15?.creditsEach} cr (esperado 45)`)
  if (!k4_30 || k4_30.creditsEach !== 80) fail('VALOR_K4_COST', `Kling 4.0 30 s = ${k4_30?.creditsEach} cr (esperado 80)`)
  if (!k4_60 || k4_60.creditsEach !== 150) fail('VALOR_K4_COST', `Kling 4.0 60 s = ${k4_60?.creditsEach} cr (esperado 150)`)
  if (valor.recommendPlan({ perWeek: 1, seconds: 35, engine: 'cinematic' }) !== null) fail('VALOR_K4_LEN', 'Kling 4.0 aceitou 35 s')
  if (valor.recommendPlan({ perWeek: 1, seconds: 90, engine: 'cinematic' }) !== null) fail('VALOR_K4_LEN', 'Kling 4.0 aceitou 90 s')

  // Item 4: lib/seo/intentPages.ts e app/ai-video-generator/for/[slug]/page.tsx (~135 páginas) sem Seedance 1.5/Kling 3 na oferta; VideoObject histórico preservado
  const intents = load('lib/seo/intentPages.ts')
  checkPayload('INTENT_PAGES', intents.INTENT_PAGES)
  const forPage = load('app/ai-video-generator/for/[slug]/page.tsx')
  for (const slug of ['instagram-reels', 'invideo-alternative', 'youtube-shorts']) {
    const meta = forPage.generateMetadata({ params: { slug } })
    if (/Seedance 1\.5|\bKling 3\b/i.test(String(meta.description ?? ''))) fail('FOR_META', `/for/${slug} meta ainda cita Seedance 1.5/Kling 3`)
    const html = renderToStaticMarkup(React.createElement(forPage.default, { params: { slug } }))
    const withoutVideoObj = html.replace(/<script type="application\/ld\+json">\[[\s\S]*?\]<\/script>/g, '')
    if (/Seedance 1\.5|\bKling 3\b/i.test(withoutVideoObj)) fail('FOR_HTML', `/for/${slug} ainda renderiza Seedance 1.5/Kling 3 fora do VideoObject histórico`)
    if (!html.includes('A short film made with Kineo on Seedance 1.5:')) fail('FOR_VIDEO_OBJ', `/for/${slug} perdeu selo histórico do VideoObject`)
  }

  // 2. Render HTML real de páginas /vs chave, kineo-vs-higgsfield e seedance-kling-veo-in-one-place (Item 3)
  for (const pageFile of [
    'app/vs/revid-alternative/page.tsx',
    'app/vs/pika-alternative/page.tsx',
    'app/vs/pictory-alternatives-cinematic-shorts/page.tsx',
    'app/vs/invideo-alternatives-faceless-shorts/page.tsx',
    'app/kineo-vs-higgsfield/page.tsx',
    'app/seedance-kling-veo-in-one-place/page.tsx',
  ]) {
    const mod = load(pageFile)
    if (mod.metadata?.description && /Seedance 1\.5|\bKling 3\b/i.test(String(mod.metadata.description))) {
      fail('META', `${pageFile} metadata.description ainda cita Seedance 1.5 ou Kling 3`)
    }
    const html = renderToStaticMarkup(React.createElement(mod.default))
    // Na página /seedance-kling-veo-in-one-place, o card de terceiros Kenerate AI cita literalmente os modelos da própria Kenerate ("Kling 3.0").
    const ownHtml = pageFile === 'app/seedance-kling-veo-in-one-place/page.tsx'
      ? html.replace(/<article[^>]*><h3[^>]*>Kenerate AI<\/h3>[\s\S]*?<\/article>/, '')
      : html
    if (/Seedance 1\.5/i.test(ownHtml)) fail('HTML', `${pageFile} ainda renderiza "Seedance 1.5"`)
    if (/\bKling 3\b/i.test(ownHtml)) fail('HTML', `${pageFile} ainda renderiza "Kling 3"`)
  }

  // The benchmark is an async server component. Read current offers from the
  // visible answer and each FAQ item. Historical measurements share the page.
  const benchmark = load('app/seedance-vs-veo-vs-kling/page.tsx')
  const comparison = htmlParser.parse(renderToStaticMarkup(await benchmark.default()))
  const standard = load('lib/seo/citacoesRotina1711.ts').STANDARD_FILM_NAME
  const expected = 'Pick ' + standard + ' for the lowest price'
  const faqItems = comparison.querySelectorAll('script[type="application/ld+json"]')
    .flatMap((script) => JSON.parse(script.textContent))
    .filter((item) => item['@type'] === 'FAQPage')
    .flatMap((item) => item.mainEntity.map((question) => question.acceptedAnswer.text))
  const visible = comparison.querySelectorAll('p').map((node) => node.textContent)
  for (const answers of [visible, faqItems]) {
    const offer = answers.find((answer) => answer.includes(expected))
    if (!offer || !offer.includes('credits on ' + standard) ||
      answers.some((answer) => /Pick Seedance 1\.5 for the lowest price|costs 35 credits on Seedance 1\.5|Seedance 1\.5 renders every scene|frequent narrated Shorts on Seedance 1\.5/i.test(answer))) {
      fail('COMPARISON_FAQ', 'current price/choice is missing or a legacy recommendation survived')
    }
  }

  // VOLTA 3: render the six pages whose tables/FAQ/CTA were refreshed, not only their source modules.
  for (const pageFile of [
    'app/arena/page.tsx',
    'app/sora-alternative/page.tsx',
    'app/omni-flash-vs-sora/page.tsx',
    'app/cheapest-ai-shorts-maker/page.tsx',
    'app/ai-video-generator/seedance-2-5/page.tsx',
    'app/youtube-shorts-script-timer/page.tsx',
  ]) {
    const mod = load(pageFile)
    const html = renderToStaticMarkup(await mod.default())
    const doc = htmlParser.parse(html)
    if (pageFile.includes('cheapest-ai-shorts-maker')) {
      const row = doc.querySelectorAll('[data-kineo="cheapest-answer-1610"] tbody tr')
        .find((r) => r.querySelector('a')?.getAttribute('href') === '/ai-video-generator/kling-4')
      const cells = row?.querySelectorAll('td').map((cell) => cell.textContent) ?? []
      const paid = load('lib/kling4PaidPricing.ts').kling4PaidCredits
      if (cells[0] !== 'Kling 4.0' || !cells[1]?.startsWith(paid(15) + ' cr') || cells[2] !== '—' || !cells[3]?.startsWith(paid(60) + ' cr')) {
        fail('COST_TABLE', 'premium label, price, link or unavailable duration is wrong')
      }
    }
    if (pageFile.includes('seedance-2-5') || pageFile.includes('youtube-shorts-script-timer')) {
      const starter = load('lib/growth/s25EnginePage.ts').s25PageFacts().seedance15
      const offer = pageFile.includes('seedance-2-5')
        ? `Standard films start at ${starter.credits} credits (${starter.seconds} seconds)`
        : standard + ' at the pace of the narrator voice'
      const faq = doc.querySelectorAll('script[type="application/ld+json"]').flatMap((node) => JSON.parse(node.textContent))
        .filter((item) => item['@type'] === 'FAQPage').flatMap((item) => item.mainEntity.map((entry) => entry.acceptedAnswer.text))
      const body = doc.querySelectorAll('p, li').map((node) => node.textContent)
      for (const values of [body, faq]) {
        if (!values.some((value) => value.includes(offer)) || values.some((value) => /choose Kling 3 \(English lines only\)|(?:Seedance 1\.5|MiniMax H3 Turbo) films start at|Seedance 1\.5 at the pace/.test(value))) {
          fail('CURRENT_OFFER', pageFile + ' named a retired engine or lost its specific answer')
        }
      }
    }
    if (!html.includes('application/ld+json') || !html.includes('FAQPage')) fail('VOLTA3_JSONLD', `${pageFile} sem FAQ JSON-LD renderizado`)
    if (!/Studio|Generate|Open|Review/i.test(html)) fail('VOLTA3_CTA', `${pageFile} sem CTA renderizado`)
    if (/costs 35 credits on Seedance 1\.5|Seedance 1\.5 renders every scene|frequent narrated Shorts.*Seedance 1\.5/i.test(html)) fail('VOLTA3_LEGACY', `${pageFile} ainda oferece Seedance 1.5 como motor atual`)
  }

  // 3. Verificação de fonte limpa nos demais arquivos públicos limpos (sem comentar fora)
  for (const rel of CLEAN_SOURCE_FILES) {
    const code = stripComments(srcOf(rel))
    if (/Seedance 1\.5/.test(code)) fail('SRC', `${rel} ainda tem literal "Seedance 1.5"`)
    if (/\bKling 3\b/.test(code)) fail('SRC', `${rel} ainda tem literal "Kling 3"`)
  }

  // 4. Item 5 & Item 9: Arena — metadata, FIGHTER_CARDS (selos históricos datados, sem "this is what your free trial renders" e sem vazamento nos demais cards) e FAQ
  const arenaCode = stripComments(srcOf('app/arena/page.tsx'))
  const iCards = arenaCode.indexOf('const FIGHTER_CARDS')
  const iFaq = arenaCode.indexOf('const FAQ_JSONLD')
  const arenaHead = arenaCode.slice(0, iCards)
  if (/Seedance 1\.5|\bKling 3\b/.test(arenaHead)) fail('ARENA', 'metadata/lista da arena ainda cita Seedance 1.5 ou Kling 3')
  const arenaCards = arenaCode.slice(iCards, iFaq)
  if (!arenaCards.includes('${FREE_FILM_ENGINE_NAME}')) fail('ARENA_FREE_FILM', 'arena não exige o nome derivado do motor do filme grátis')
  if (/this is what your free trial renders/i.test(arenaCards)) fail('ARENA_CARDS', 'card Seedance 1.5 ainda afirma "this is what your free trial renders"')
  if (!arenaCards.includes('This film was made on Seedance 1.5, the standard engine before ${STANDARD_FILM_NAME}')) fail('ARENA_CARDS', 'card Seedance 1.5 sem frase datada honesta')
  // Nenhum card fora dos selos históricos (badge KLING 3 / SEEDANCE 1.5 e suas frases "This film was made on...") pode citar Seedance 1.5 ou Kling 3
  const arenaCardsSemSelosHistoricos = arenaCards
    .replace(/badge:\s*'KLING 3'/g, '')
    .replace(/strength:\s*'This film was made on Kling 3,[^']*'/g, '')
    .replace(/badge:\s*'SEEDANCE 1\.5'/g, '')
    .replace(/`This film was made on Seedance 1\.5,[^`]*`/g, '')
    .replace(/`This example was rendered on Seedance 1\.5\.[^`]*`/g, '')
  if (/Seedance 1\.5|\bKling 3\b/i.test(arenaCardsSemSelosHistoricos)) fail('ARENA_CARDS', 'FIGHTER_CARDS cita Seedance 1.5 ou Kling 3 fora dos selos históricos')
  const arenaFaq = arenaCode.slice(iFaq)
  if (/Seedance 1\.5|\bKling 3\b/.test(arenaFaq)) fail('ARENA', 'FAQ da arena ainda cita Seedance 1.5 ou Kling 3')

  // 5. Item 6b: app/seedance-vs-veo-vs-kling/page.tsx sem Seedance 1.5 como motor atual em RETIRED_NOTICE, metadata, FAQs e "What the numbers say"
  const vsBenchCode = stripComments(srcOf('app/seedance-vs-veo-vs-kling/page.tsx'))
  if (/For new films:\s*Seedance 1\.5/.test(vsBenchCode)) fail('BENCH', 'RETIRED_NOTICE ainda indica Seedance 1.5 para novos filmes')
  if (/Seedance 1\.5 is (?:the generative engine|where generative Shorts)/.test(vsBenchCode)) fail('BENCH', 'seedance-vs-veo-vs-kling ainda coloca Seedance 1.5 no presente')
  if (/Seedance 1\.5 generates every scene with AI/.test(vsBenchCode)) fail('BENCH', 'FAQ ChatGPT ainda cita Seedance 1.5 no presente')
  if (/`Seedance 1\.5, MiniMax H3 and Kling 4\.0/.test(vsBenchCode)) fail('BENCH', 'metadata description ainda lista Seedance 1.5 como atual')

  return fails
}

const real = await runCheck()
assert.deepEqual(real, [], `Falhas no mundo real:\n${real.join('\n')}`)
console.log('ok   mundo real: 0 ocorrências de "Seedance 1.5" ou "Kling 3" como motor atual, maker MiniMax e Kling 4.0 45/80/150 conferidos')

const sub = (rel, from, to) => {
  const raw = read(rel)
  assert.ok(raw.includes(from), `mutante não aplicou em ${rel}: ${from}`)
  return { [rel]: raw.replace(from, to) }
}

const MUTANTS = [
  ['preço de entrada volta a prometer H3 Turbo', () => sub('lib/growth/s25EnginePage.ts', 'Standard films start at', 'MiniMax H3 Turbo films start at')],
  ['FAQ volta a recomendar o motor histórico', () => sub('lib/seo/geoRodada3Answers.ts', 'Pick ${cheapest.offerName}', 'Pick ${cheapest.geo.name}')],
  ['M1 vsRivaisAnswers volta Seedance 1.5', () => sub('lib/growth/vsRivaisAnswers.ts', '${CITATION_COST_ENGINE_NAME}', 'Seedance 1.5')],
  ['M2 vsLote0112Answers volta Seedance 1.5', () => sub('lib/growth/vsLote0112Answers.ts', '${CITATION_COST_ENGINE_NAME}', 'Seedance 1.5')],
  ['M3 vsAlternativeAnswers volta Seedance 1.5', () => sub('lib/growth/vsAlternativeAnswers.ts', '${CITATION_COST_ENGINE_NAME}', 'Seedance 1.5')],
  ['M4 comparisons.ts volta Kling 3', () => sub('lib/comparisons.ts', '${PREMIUM_FILM_ENGINE_OFFER_NAME}.', 'Kling 3.')],
  ['M5 comparisons.ts exportLimits volta Seedance', () => sub('lib/comparisons.ts', '${STANDARD_FILM_NAME} ${KINEO_SEEDANCE_COST} credits', 'Seedance 1.5 ${KINEO_SEEDANCE_COST} credits')],
  ['M6 CitationAnswerPage volta Seedance 1.5', () => sub('components/CitationAnswerPage.tsx', '{CITATION_COST_ENGINE_NAME} reference videos', 'Seedance 1.5 reference videos')],
  ['M7 CitationComparisonDecision volta Seedance 1.5', () => sub('components/CitationComparisonDecision.tsx', 'on {CITATION_COST_ENGINE_NAME}', 'on Seedance 1.5')],
  ['M8 kineo-vs-higgsfield volta Seedance 1.5', () => sub('app/kineo-vs-higgsfield/page.tsx', 'made with ${STANDARD_FILM_NAME}', 'made with Seedance 1.5')],
  ['M9 ai-video-generator hub volta Seedance 1.5', () => sub('app/ai-video-generator/page.tsx', '${STANDARD_FILM_NAME}, MiniMax H3', 'Seedance 1.5, MiniMax H3')],
  ['M10 talking-characters volta Kling 3', () => sub('app/ai-video-with-talking-characters/page.tsx', 'Make two cartoon characters talk to each other', 'Kling 3 at 150')],
  ['M11 valorNoCheckout volta Seedance 1.5', () => sub('lib/valorNoCheckout.ts', "H3_TURBO_PUBLIC ? 'MiniMax H3 Turbo' : 'Seedance 1.5'", "'Seedance 1.5'")],
  ['M12 citationAnswers trialFaq volta Seedance 1.5', () => sub('lib/growth/citationAnswers.ts', 'with ${CITATION_COST_ENGINE_NAME}.', 'with Seedance 1.5.')],
  ['M13 citableHubPages volta Seedance 1.5', () => sub('lib/seo/citableHubPages.ts', "slug === 'seedance' ? STANDARD_FILM_NAME : geo.name", 'geo.name')],
  ['M14 vsRivaisAnswers KINEO_ENGINE_LIST volta Kling 3', () => sub('lib/growth/vsRivaisAnswers.ts', 'export const KINEO_ENGINE_LIST = VIDEO_ENGINE_LIST_COPY', "export const KINEO_ENGINE_LIST = VIDEO_ENGINE_LIST_COPY.replace('Kling 4.0', 'Kling 3')")],
  ['M15 citableHubPages maker volta ByteDance (Item 1)', () => sub('lib/seo/citableHubPages.ts', "maker: slug === 'seedance' && H3_TURBO_PUBLIC ? 'MiniMax' : (MAKER[geo.key] ?? '')", "maker: MAKER[geo.key] ?? ''")],
  ['M16 seedance-kling-veo-in-one-place CTA volta Seedance 1.5 (Item 3)', () => sub('app/seedance-kling-veo-in-one-place/page.tsx', 'Start with {STANDARD_FILM_NAME} →', 'Start with Seedance 1.5 →')],
  ['M17 intentPages FAQ volta Seedance 1.5 (Item 4)', () => sub('lib/seo/intentPages.ts', 'Start with the free 15-second trial film on ${FREE_FILM_ENGINE_NAME}', 'Seedance 1.5: a new account trial')],
  ['M18 for/[slug] oferta volta Seedance 1.5 (Item 4)', () => sub('app/ai-video-generator/for/[slug]/page.tsx', 'const offerName = story ? STORY_VIDEO_ENGINE : OFFER_ENGINE_NAME[p.engine]', 'const offerName = story ? STORY_VIDEO_ENGINE : ENGINE_NAME[p.engine]')],
  ['M19 arena FIGHTER_CARDS volta "this is what your free trial renders" (Item 5)', () => sub('app/arena/page.tsx', '`This film was made on Seedance 1.5, the standard engine before ${STANDARD_FILM_NAME}. New standard films run on ${STANDARD_FILM_NAME}, and the free 15-second trial runs on ${FREE_FILM_ENGINE_NAME}.`', "'The workhorse — this is what your free trial renders.'")],
  ['M20 arena FIGHTER_CARDS card Kling 2.5 vaza Kling 3 (Item 9 / R2)', () => sub('app/arena/page.tsx', 'without paying the Veo or ${PREMIUM_FILM_ENGINE_OFFER_NAME} tier.', 'without paying the Veo or Kling 3 tier.')],
  ['M21 valorNoCheckout Kling 4.0 volta 38 cr em 15 s (Item 6a)', () => sub('lib/valorNoCheckout.ts', "const creditsEach = engine.quality === 'cinematic_hollywood' ? kling4PaidCredits(input.seconds) : creditCostForDuration(engine.quality, true, input.seconds, regra)", 'const creditsEach = creditCostForDuration(engine.quality, true, input.seconds)')],
  ['M22 valorNoCheckout Kling 4.0 volta aceitar 35/90 s (Item 6a)', () => sub('lib/valorNoCheckout.ts', "return engine === 'cinematic' ? KLING4_PLAN_FINDER_LENGTHS : PLAN_FINDER_LENGTHS", 'return PLAN_FINDER_LENGTHS')],
  ['M23 seedance-vs-veo-vs-kling volta Seedance 1.5 no presente (Item 6b)', () => sub('app/seedance-vs-veo-vs-kling/page.tsx', '${STANDARD_FILM_NAME} generates every scene with AI', 'Seedance 1.5 generates every scene with AI')],
]

for (const [name, make] of MUTANTS) {
  let fails
  try { fails = await runCheck(make()) } catch (e) { fails = ['exceção: ' + String(e && e.message)] }
  assert.ok(fails.length > 0, `mutante ${name} NÃO ficou vermelho!`)
  console.log(`ok   mutante ${name} -> vermelho (${fails[0]})`)
}

console.log(`PASS test-motores-limpos-0212: mundo real + ${MUTANTS.length}/${MUTANTS.length} mutantes vermelhos`)

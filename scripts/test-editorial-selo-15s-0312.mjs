import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'
import { moduleAt } from './gpt-5h-test-support.mjs'

const base = '4bcadb2b789a28c4c7a2ef1052bc00d99c603164'
const flag = 'lib/cinematic/filme15sSemH30212.ts'
const copy = 'lib/seo/standardFilmFaq0212.ts'
const surfaces = {
  connector: 'app/claude-connector/StudioSection.tsx',
  arena: 'app/arena/page.tsx',
  benchmark: 'app/seedance-vs-veo-vs-kling/page.tsx',
  omni: 'app/omni-flash-vs-sora/page.tsx',
  llms: 'app/llms.txt/route.ts',
}
const old = Object.fromEntries(Object.values(surfaces).map(file => [
  file, execFileSync('git', ['show', base + ':' + file], { encoding: 'utf8' }),
]))
const declaration = /(FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = )'(internal|off|public)'/
const facts = await moduleAt('lib/kineoFacts.ts')
const fixtureBlock = () => null
const mocks = {
  'lib/kineoFacts.ts': facts,
  'lib/studyStats.ts': { STUDY_REVALIDATE_SECONDS: 0 },
  'lib/engineBenchmarkStats.ts': { getEngineBenchmarkStats: async () => ({ rows: [], totalFilms: 0, measured: true, measuredOn: '2026-12-02', windowDays: 30 }) },
  'app/claude-connector/ConnectPanel.tsx': { CopyField: fixtureBlock },
  'components/seo/PaginaClara.tsx': { PaginaClaraTopo: fixtureBlock, PaginaClaraCards: fixtureBlock, PaginaClaraVitrine: fixtureBlock },
  'components/Footer.tsx': { __esModule: true, default: fixtureBlock },
  'components/OrganicCtaLink.tsx': { __esModule: true, default: ({children, ...props}) => React.createElement('a', props, children) },
}
function structuredData(html) {
  return Array.from(html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([^<]*)<\/script>/g), match => JSON.parse(match[1]))
}
async function mounted(mode, override = {}) {
  const release = source(flag)
  assert.match(release, declaration)
  const load = offlineModules({
    globals: { Response, fetch: () => { throw Error('Network forbidden') } },
    mocks,
    replacements: { ...override, [flag]: release.replace(declaration, (_, prefix) => prefix + "'" + mode + "'") },
  })
  assert.equal(load(flag).FILME_15S_SEM_H3_0212, mode)
  const out = {}
  for (const [key, file] of Object.entries(surfaces)) {
    const unit = load(file)
    if (key === 'llms') {
      out[key] = await unit.GET().text()
    } else {
      const html = renderToStaticMarkup(await unit.default())
      const meta = unit.generateMetadata ? await unit.generateMetadata() : unit.metadata ?? null
      out[key] = { html, faq: structuredData(html), meta: JSON.stringify(meta) }
    }
  }
  return out
}

function checkPublic(out, cost, longPrice) {
  const expected = new RegExp('15-second vertical \\(9:16\\) Standard film without a star photo costs ' + cost + ' credits')
  const chain = /Gemini Omni Flash 1\.2 first, with Kling 4\.0 as backup and MiniMax H3 Turbo as the last fallback/
  for (const key of ['connector', 'arena', 'benchmark', 'omni']) {
    assert.match(out[key].html, expected, key)
    assert.match(out[key].html, chain, key)
  }
  assert.doesNotMatch(out.connector.html, /15-second MiniMax H3 Turbo film is the cheapest/)
  assert.match(out.connector.html, new RegExp('15 s em 9:16.*' + cost + ' créditos'))
  assert.match(out.arena.html, /This example was rendered on Seedance 1\.5/)
  assert.match(out.arena.html, /This film was made on Kling 3/)
  assert.doesNotMatch(out.arena.html, /New standard films run on MiniMax H3 Turbo/)
  assert.doesNotMatch(out.benchmark.html, /MiniMax H3 Turbo generates every scene with AI|MiniMax H3 Turbo renders every scene/)
  assert.match(out.benchmark.html, /historical Standard workflow/)
  assert.match(out.omni.html, /Direct Omni Flash selection is paused in Studio/)
  assert.doesNotMatch(out.omni.html, /Do not choose Kineo expecting to generate with Omni today/)
  for (const key of ['arena','benchmark','omni']) {
    const answers = out[key].faq.flatMap(doc => doc.mainEntity ?? []).map(item => item.acceptedAnswer?.text ?? '').join('\n')
    assert.match(answers, expected, key + ' FAQ')
    assert.match(answers, chain, key + ' FAQ')
  }
  assert.match(out.llms, expected)
  assert.match(out.llms, chain)
  assert.match(out.llms, new RegExp('60-second Standard narrated film uses MiniMax H3 Turbo \\(' + longPrice + ' credits for 60 seconds\\)'))
  assert.match(out.llms, /Existing Seedance 1\.5 films retain their original engine labels/)
}

for (const mode of ['off','internal']) {
  assert.deepEqual(await mounted(mode), await mounted(mode, old), mode + ' pages and llms.txt must retain their original output')
}
const ruler = offlineModules()('lib/credits/engineCost.ts')
const shortCost = ruler.creditCostForDuration('cinematic_ai', true, 15)
const longCost = ruler.creditCostForDuration('cinematic_ai', true, 60)
checkPublic(await mounted('public'), shortCost, longCost)
for (const file of Object.values(surfaces)) {
  const mutant = await mounted('public', { [file]: old[file] })
  assert.throws(() => checkPublic(mutant, shortCost, longCost), assert.AssertionError, file)
}
const wrongPrice = source(copy).replace("creditCostForDuration('cinematic_ai', true, 15)", '999')
assert.notEqual(wrongPrice, source(copy))
const pricedMutant = await mounted('public', { [copy]: wrongPrice })
assert.throws(() => checkPublic(pricedMutant, shortCost, longCost), assert.AssertionError, 'hardcoded short-film credits')
console.log('Quatro páginas e llms.txt: OFF/internal idênticos, corpo/FAQ públicos, nomes históricos preservados e 6 mutantes mortos.')


// Guardião offline KINEO-TOPO-3-PIORES-0712 (default ON — "Liga tudo A", 07/12 16:50):
// Prova SSR real ON por padrão nas 3 páginas, preservação de texto citado/JSON-LD/meta,
// formulário único, preço derivado, cláusula de país, selo fora do vídeo, volta limpa para OFF
// (byte a byte contra ee1feb07c) e 5 mutantes de falha exata. Zero rede, zero conta, zero render pago.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const BASE_COMMIT = 'ee1feb07c00b60917d4944c0e9cb9c08af761500'
const CONFIG = 'lib/seo/topo3Piores0712.ts'
const CITA_PATHS = 'lib/seo/chatgptCita0712Paths.ts'
const HERO = 'components/seo/Topo3PioresHero0712.tsx'
const PAGES = [
  {
    key: 'cheapestAiShortsMaker',
    file: 'app/cheapest-ai-shorts-maker/page.tsx',
    campaign: 'push77_short_cost_calculator',
    citedSnippet: 'Kineo turns a single idea into a finished Short',
  },
  {
    key: 'howMuchDoYoutubeShortsPay',
    file: 'app/how-much-do-youtube-shorts-pay/page.tsx',
    campaign: 'conv3012_how-much-do-youtube-shorts-pay',
    citedSnippet: 'YouTube Shorts pay an estimated $0.03 to $0.10 per 1,000',
  },
  {
    key: 'howMuchDoInstagramReelsPay',
    file: 'app/how-much-do-instagram-reels-pay/page.tsx',
    campaign: 'conv3012_how-much-do-instagram-reels-pay',
    citedSnippet: 'Instagram does not publish a pay rate per 1,000 Reels views',
  },
]

const plain = ({ children }) => React.createElement('div', null, children)
const mocks = Object.fromEntries(
  ['Footer', 'AgencyVolumeBridge', 'ExitIntentOffer', 'StickyFreeShortCTA', 'GoogleCreatorDoor'].map((n) => [
    `components/${n}.tsx`,
    { __esModule: true, default: plain },
  ]),
)
mocks['components/OrganicCtaLink.tsx'] = {
  __esModule: true,
  default: ({ children, source: _s, placement: _p, ...rest }) => React.createElement('a', rest, children),
}
mocks['components/seo/PaginaClara.tsx'] = {
  PaginaClaraTopo: () => React.createElement('header', { 'data-pagina-clara': 'topo', className: 'kpn' }, 'Kineo Nav'),
  PaginaClaraCards: plain,
  PaginaClaraVitrine: plain,
}
mocks['app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx'] = {
  __esModule: true,
  default: () => React.createElement('div', { 'data-mock': 'short-cost-calc' }),
}
mocks['app/shorts-money-calculator/CalculatorClient.tsx'] = {
  __esModule: true,
  default: () => React.createElement('div', { 'data-mock': 'yt-calc' }),
}
mocks['lib/analytics.ts'] = { trackEvent() {}, trackClosedEvent() {}, rememberSignupCampaign() {} }
mocks['lib/supabase/client.ts'] = { createClient() { throw new Error('SSR must not request auth') } }

const cryptoLine = "import { createHash } from 'node:crypto'"
const gh = source('lib/gptHandoff.ts')
assert.ok(gh.includes(cryptoLine), 'gptHandoff crypto anchor')
const citaAllOff = source(CITA_PATHS).replace(/: true,/g, ': false,')
const baseDeps = {
  'lib/gptHandoff.ts': gh.replace(cryptoLine, "const createHash = () => { throw new Error('Hash outside SSR') }"),
  'lib/create/publicEditorRelease.ts': 'export const PUBLIC_CREATE_EDITORS = false',
}

const make = (replacements = {}) => offlineModules({ mocks, replacements: { ...baseDeps, ...replacements } })
const render = (load, file) => renderToStaticMarkup(React.createElement(load(file).default))
const schemas = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
const decode = (s) => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#x27;', "'")
const hidden = (html) =>
  new URLSearchParams([...html.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)"/g)].map((m) => [decode(m[1]), decode(m[2])]))

const baselineFiles = Object.fromEntries(
  PAGES.map((p) => [p.file, execFileSync('git', ['show', `${BASE_COMMIT}:${p.file}`], { encoding: 'utf8' })]),
)
const baseLoader = make(baselineFiles)
const baseHtml = new Map(PAGES.map((p) => [p.file, render(baseLoader, p.file)]))
const baseSchemas = new Map(PAGES.map((p) => [p.file, schemas(baseHtml.get(p.file))]))
const baseMeta = new Map(PAGES.map((p) => [p.file, JSON.parse(JSON.stringify(baseLoader(p.file).metadata))]))

function disableOne(replacements, targetKey) {
  const cfg = (replacements[CONFIG] ?? source(CONFIG)).replace(/\r\n/g, '\n')
  const target = `${targetKey}: true,`
  assert.ok(cfg.includes(target), `flag anchor ${target}`)
  return { ...replacements, [CONFIG]: cfg.replace(target, `${targetKey}: false,`), [CITA_PATHS]: citaAllOff }
}

function verify(replacements = {}) {
  const cfgSrc = replacements[CONFIG] ?? source(CONFIG)
  const heroSrc = replacements[HERO] ?? source(HERO)

  // R4a: nenhum preço em dólar literal no módulo de configuração ou hero
  assert.equal(/\$\d/.test(cfgSrc), false, 'R4 no literal dollar price in config')
  assert.equal(/\$\d/.test(heroSrc), false, 'R4 no literal dollar price in hero')

  // R1: todas as 3 chaves estão ON por padrão ("Liga tudo A", 07/12)
  const onLoader = make(replacements)
  const flags = onLoader(CONFIG).TOPO_3_PIORES_FLAGS
  for (const p of PAGES) {
    assert.equal(flags[p.key], true, `R1 default ON ${p.key}`)
  }

  // R3 + R4: com default ON, todas as 3 páginas cumprem todo contrato
  const starterMonth = onLoader('lib/marketingPrice.ts').STARTER_MONTH
  const countryClause = onLoader('lib/freeTierOffer.ts').GRANT_COUNTRY_CLAUSE

  for (const target of PAGES) {
    const htmlOn = render(onLoader, target.file)
    assert.ok(htmlOn.includes('data-pagina-clara="topo"'), `R3 house top nav ${target.key}`)
    assert.ok(htmlOn.includes('data-kineo="topo-3-piores-0712"'), `R3 hero card present ${target.key}`)
    assert.ok(htmlOn.includes('data-kineo="hero-pricing-shortcut"'), `R3 pricing shortcut ${target.key}`)
    assert.ok(htmlOn.includes('href="/pricing"'), `R3 pricing href ${target.key}`)
    assert.ok(htmlOn.includes('data-kineo="topo-3-piores-film-0712"'), `R3 house film proof ${target.key}`)
    assert.equal((htmlOn.match(/<form\b/g) || []).length, 1, `R3 single form ${target.key}`)
    assert.ok(htmlOn.includes('action="/api/citations/film-entry"'), `R3 server handoff ${target.key}`)
    assert.equal(hidden(htmlOn).get('intent_campaign'), target.campaign, `R3 campaign preserved ${target.key}`)
    assert.ok(htmlOn.includes(target.citedSnippet), `R3 cited text preserved ${target.key}`)
    assert.deepEqual(schemas(htmlOn), baseSchemas.get(target.file), `R3 JSON-LD unchanged ${target.key}`)
    assert.deepEqual(
      JSON.parse(JSON.stringify(onLoader(target.file).metadata)),
      baseMeta.get(target.file),
      `R3 metadata unchanged ${target.key}`,
    )

    const offerText = htmlOn.match(/<p class="tp0712-offer-text">[\s\S]*?<\/p>/)?.[0] ?? ''
    assert.ok(offerText.includes(starterMonth), `R4 derived starter price ${target.key}`)
    assert.ok(offerText.includes(countryClause.trim()), `R4 country clause ${target.key}`)
    assert.ok(htmlOn.includes('html[data-theme="dark"] .kpl-topo3-0712'), `R4 dark theme CSS ${target.key}`)

    const vidBlock = htmlOn.match(/<div class="tp0712-vid">[\s\S]*?<\/div>/)?.[0] ?? ''
    assert.ok(vidBlock.includes('<video'), `R4 real video rendered ${target.key}`)
    assert.equal(vidBlock.includes('tp0712-engine'), false, `R4 badge outside video ${target.key}`)
    assert.ok(htmlOn.includes('class="tp0712-engine"'), `R4 honest engine label rendered ${target.key}`)

    // R2: voltar 1 chave para OFF devolve EXATAMENTE o HTML de ee1feb07c só nessa página (isolamento)
    const offOneLoader = make(disableOne(replacements, target.key))
    assert.equal(render(offOneLoader, target.file), baseHtml.get(target.file), `R2 OFF rollback byte-identical ${target.key}`)
    for (const other of PAGES) {
      if (other.key !== target.key) {
        assert.ok(render(offOneLoader, other.file).includes('data-kineo="topo-3-piores-0712"'), `R2 isolation ${target.key} -> ${other.key}`)
      }
    }
  }
}

verify()

const sub = (file, a, b) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(a).length, 2, `unique mutant anchor in ${file}: ${a}`)
  return { [file]: s.replace(a, b) }
}

const mutants = [
  ['flag reverted OFF', () => sub(CONFIG, 'cheapestAiShortsMaker: true,', 'cheapestAiShortsMaker: false,'), 'R1 default ON cheapestAiShortsMaker'],
  ['pricing shortcut removed', () => sub(HERO, 'data-kineo="hero-pricing-shortcut"', 'data-kineo="removed"'), 'R3 pricing shortcut'],
  ['film proof removed', () => sub(HERO, 'data-kineo="topo-3-piores-film-0712"', 'data-kineo="removed"'), 'R3 house film proof'],
  [
    'badge overlaid inside video',
    () =>
      sub(
        HERO,
        `<video
              controls
              muted
              playsInline
              preload="metadata"
              src={film.previewPath}
              poster={film.posterPath}
              aria-label={film.title}
            />`,
        `<span className="tp0712-engine">{film.engineName}</span><video controls muted playsInline preload="metadata" src={film.previewPath} poster={film.posterPath} aria-label={film.title} />`,
      ),
    'R4 badge outside video',
  ],
  [
    'country clause dropped',
    () => sub(CONFIG, 'film${GRANT_COUNTRY_CLAUSE}', 'film'),
    'R4 country clause',
  ],
]

for (const [name, mutate, expectedPrefix] of mutants) {
  assert.throws(
    () => verify(mutate()),
    (err) => err?.code === 'ERR_ASSERTION' && String(err.message).startsWith(expectedPrefix),
    `mutant "${name}" must fail with "${expectedPrefix}"`,
  )
  console.log(`PASS mutant ${name} -> ${expectedPrefix}`)
}

console.log('PASS topo-3-piores-0712: 3 ON default + OFF rollback byte-exact + single form + cited/JSON-LD/meta intact + derived price + country clause + badge outside video + 5/5 mutants')
